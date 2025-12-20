import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import {
  Plus,
  Search,
  Edit,
  Trash2,
  Star,
  Package,
  AlertTriangle,
  TrendingUp,
  TrendingDown,
  BarChart3,
  RefreshCw,
} from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { MarkdownEditor } from '@/components/blog/MarkdownEditor';
import { Switch } from '@/components/ui/switch';
import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

interface Product {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  price: number;
  original_price: number | null;
  cost_price: number | null;
  featured_image: string | null;
  resource_type: string | null;
  is_featured: boolean | null;
  rating: number | null;
  reviews_count: number | null;
  sku: string | null;
  stock_quantity: number | null;
  low_stock_threshold: number | null;
  is_physical: boolean | null;
  category: string | null;
  sales_count: number | null;
  tags: string[] | null;
  weight_kg: number | null;
  inside_dhaka_delivery_per_kg: number | null;
  outside_dhaka_delivery_per_kg: number | null;
  download_url: string | null;
}

export default function AdminProducts() {
  const [search, setSearch] = useState('');
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [restockDialogOpen, setRestockDialogOpen] = useState(false);
  const [restockProduct, setRestockProduct] = useState<Product | null>(null);
  const [restockQuantity, setRestockQuantity] = useState(0);
  const [editProduct, setEditProduct] = useState<Partial<Product> | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: products, isLoading } = useQuery({
    queryKey: ['admin-products'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('digital_resources')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data as Product[];
    },
  });

  // Fetch product analytics
  const { data: analytics } = useQuery({
    queryKey: ['product-analytics'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('product_sales')
        .select('*, digital_resources(title)')
        .order('sold_at', { ascending: false })
        .limit(100);
      if (error) throw error;
      return data;
    },
  });

  const saveMutation = useMutation({
    mutationFn: async (product: Partial<Product>) => {
      if (product.id) {
        const { error } = await supabase
          .from('digital_resources')
          .update({
            title: product.title,
            slug: product.slug,
            description: product.description,
            price: product.price,
            original_price: product.original_price,
            cost_price: product.cost_price,
            featured_image: product.featured_image,
            resource_type: product.resource_type,
            is_featured: product.is_featured,
            sku: product.sku,
            stock_quantity: product.stock_quantity,
            low_stock_threshold: product.low_stock_threshold,
            is_physical: product.is_physical,
            category: product.category,
            tags: product.tags,
            weight_kg: product.weight_kg,
            inside_dhaka_delivery_per_kg: product.inside_dhaka_delivery_per_kg,
            outside_dhaka_delivery_per_kg: product.outside_dhaka_delivery_per_kg,
            download_url: product.download_url,
          })
          .eq('id', product.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('digital_resources')
          .insert([{
            title: product.title,
            slug: product.slug,
            description: product.description,
            price: product.price || 0,
            original_price: product.original_price,
            cost_price: product.cost_price || 0,
            featured_image: product.featured_image,
            resource_type: product.resource_type || 'digital',
            is_featured: product.is_featured || false,
            sku: product.sku,
            stock_quantity: product.stock_quantity || 0,
            low_stock_threshold: product.low_stock_threshold || 5,
            is_physical: product.is_physical || false,
            category: product.category,
            tags: product.tags,
            weight_kg: product.weight_kg || 0,
            inside_dhaka_delivery_per_kg: product.inside_dhaka_delivery_per_kg || 0,
            outside_dhaka_delivery_per_kg: product.outside_dhaka_delivery_per_kg || 0,
            download_url: product.download_url || null,
          }]);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-products'] });
      toast({ title: `Product ${editProduct?.id ? 'updated' : 'created'} successfully` });
      setEditDialogOpen(false);
      setEditProduct(null);
    },
    onError: (error: Error) => {
      toast({
        title: 'Failed to save product',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  const restockMutation = useMutation({
    mutationFn: async ({ productId, quantity }: { productId: string; quantity: number }) => {
      const product = products?.find(p => p.id === productId);
      if (!product) throw new Error('Product not found');
      
      const newQuantity = (product.stock_quantity || 0) + quantity;
      
      const { error } = await supabase
        .from('digital_resources')
        .update({ stock_quantity: newQuantity })
        .eq('id', productId);
      if (error) throw error;

      // Log the restock
      await supabase.from('inventory_logs').insert({
        product_id: productId,
        change_type: 'restock',
        quantity_change: quantity,
        previous_quantity: product.stock_quantity || 0,
        new_quantity: newQuantity,
        notes: `Restocked ${quantity} units`,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-products'] });
      toast({ title: 'Product restocked successfully' });
      setRestockDialogOpen(false);
      setRestockProduct(null);
      setRestockQuantity(0);
    },
    onError: (error: Error) => {
      toast({
        title: 'Failed to restock',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('digital_resources').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-products'] });
      toast({ title: 'Product deleted successfully' });
      setDeleteId(null);
    },
    onError: (error: Error) => {
      toast({
        title: 'Failed to delete product',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  const filteredProducts = products?.filter(
    (product) =>
      product.title.toLowerCase().includes(search.toLowerCase()) ||
      product.slug.toLowerCase().includes(search.toLowerCase()) ||
      product.sku?.toLowerCase().includes(search.toLowerCase())
  );

  const lowStockProducts = products?.filter(
    p => p.is_physical && (p.stock_quantity || 0) <= (p.low_stock_threshold || 5)
  ) || [];

  const totalStock = products?.reduce((sum, p) => sum + (p.stock_quantity || 0), 0) || 0;
  const totalSales = products?.reduce((sum, p) => sum + (p.sales_count || 0), 0) || 0;
  const totalRevenue = analytics?.reduce((sum, s) => sum + (s.total_price || 0), 0) || 0;

  const openNewProduct = () => {
    setEditProduct({
      title: '',
      slug: '',
      description: '',
      price: 0,
      original_price: 0,
      cost_price: 0,
      featured_image: '',
      resource_type: 'digital',
      is_featured: false,
      sku: '',
      stock_quantity: 0,
      low_stock_threshold: 5,
      is_physical: false,
      category: '',
      tags: [],
      weight_kg: 0,
      inside_dhaka_delivery_per_kg: 20,
      outside_dhaka_delivery_per_kg: 40,
      download_url: '',
    });
    setEditDialogOpen(true);
  };

  const openEditProduct = (product: Product) => {
    setEditProduct(product);
    setEditDialogOpen(true);
  };

  const openRestockDialog = (product: Product) => {
    setRestockProduct(product);
    setRestockQuantity(0);
    setRestockDialogOpen(true);
  };

  const generateSlug = (title: string) => {
    return title
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .trim();
  };

  const generateSku = () => {
    return `SKU-${Date.now().toString(36).toUpperCase()}`;
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-[400px] w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Product Management</h2>
          <p className="text-muted-foreground">Manage products, inventory & analytics</p>
        </div>
        <Button onClick={openNewProduct}>
          <Plus className="h-4 w-4 mr-2" />
          New Product
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Products</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{products?.length || 0}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Stock</CardTitle>
            <BarChart3 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalStock}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Sales</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalSales}</div>
          </CardContent>
        </Card>
        <Card className={lowStockProducts.length > 0 ? 'border-destructive' : ''}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Low Stock</CardTitle>
            <AlertTriangle className={`h-4 w-4 ${lowStockProducts.length > 0 ? 'text-destructive' : 'text-muted-foreground'}`} />
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${lowStockProducts.length > 0 ? 'text-destructive' : ''}`}>
              {lowStockProducts.length}
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="products">
        <TabsList>
          <TabsTrigger value="products">Products</TabsTrigger>
          <TabsTrigger value="inventory">Inventory</TabsTrigger>
          <TabsTrigger value="analytics">Analytics</TabsTrigger>
        </TabsList>

        <TabsContent value="products" className="space-y-4">
          <div className="flex items-center gap-4">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search products..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
              />
            </div>
          </div>

          <div className="border rounded-lg">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Product</TableHead>
                  <TableHead>SKU</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Price</TableHead>
                  <TableHead>Stock</TableHead>
                  <TableHead>Sales</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="w-[120px]">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredProducts?.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                      No products found
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredProducts?.map((product) => (
                    <TableRow key={product.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          {product.featured_image ? (
                            <img
                              src={product.featured_image}
                              alt={product.title}
                              className="w-12 h-12 object-cover rounded"
                            />
                          ) : (
                            <div className="w-12 h-12 bg-muted rounded flex items-center justify-center">
                              <Package className="h-4 w-4 text-muted-foreground" />
                            </div>
                          )}
                          <div>
                            <p className="font-medium">{product.title}</p>
                            <p className="text-sm text-muted-foreground">{product.category || 'Uncategorized'}</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <code className="text-xs">{product.sku || '-'}</code>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">
                          {product.is_physical ? 'Physical' : 'Digital'}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div>
                          <p className="font-medium">৳{product.price}</p>
                          {product.original_price && product.original_price > product.price && (
                            <p className="text-sm text-muted-foreground line-through">
                              ৳{product.original_price}
                            </p>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        {product.is_physical ? (
                          <div className="flex items-center gap-2">
                            <span className={
                              (product.stock_quantity || 0) <= (product.low_stock_threshold || 5)
                                ? 'text-destructive font-medium'
                                : ''
                            }>
                              {product.stock_quantity || 0}
                            </span>
                            {(product.stock_quantity || 0) <= (product.low_stock_threshold || 5) && (
                              <AlertTriangle className="h-4 w-4 text-destructive" />
                            )}
                          </div>
                        ) : (
                          <span className="text-muted-foreground">∞</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <span>{product.sales_count || 0}</span>
                          {(product.sales_count || 0) > 10 && (
                            <TrendingUp className="h-4 w-4 text-emerald-500" />
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-1">
                          {product.is_featured && <Badge>Featured</Badge>}
                          {product.is_physical && (product.stock_quantity || 0) === 0 && (
                            <Badge variant="destructive">Out of Stock</Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          {product.is_physical && (
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => openRestockDialog(product)}
                              title="Restock"
                            >
                              <RefreshCw className="h-4 w-4" />
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => openEditProduct(product)}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => setDeleteId(product.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </TabsContent>

        <TabsContent value="inventory" className="space-y-4">
          <h3 className="text-lg font-semibold">Low Stock Alert</h3>
          {lowStockProducts.length === 0 ? (
            <Card>
              <CardContent className="py-8 text-center text-muted-foreground">
                All products are well stocked!
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4">
              {lowStockProducts.map(product => (
                <Card key={product.id} className="border-destructive/50">
                  <CardContent className="flex items-center justify-between py-4">
                    <div className="flex items-center gap-4">
                      {product.featured_image ? (
                        <img src={product.featured_image} alt="" className="w-12 h-12 object-cover rounded" />
                      ) : (
                        <div className="w-12 h-12 bg-muted rounded flex items-center justify-center">
                          <Package className="h-4 w-4" />
                        </div>
                      )}
                      <div>
                        <p className="font-medium">{product.title}</p>
                        <p className="text-sm text-muted-foreground">SKU: {product.sku || 'N/A'}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <p className="text-destructive font-bold">{product.stock_quantity} left</p>
                        <p className="text-sm text-muted-foreground">Threshold: {product.low_stock_threshold}</p>
                      </div>
                      <Button onClick={() => openRestockDialog(product)}>
                        <RefreshCw className="h-4 w-4 mr-2" />
                        Restock
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="analytics" className="space-y-4">
          {/* Breakeven Analysis Section */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="h-5 w-5" />
                Breakeven Point Analysis
              </CardTitle>
              <p className="text-sm text-muted-foreground">
                <strong>Formula:</strong> Breakeven Units = Total Investment ÷ Sale Price
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                Total Investment = Stock Quantity × Cost Per Unit
              </p>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Product</TableHead>
                    <TableHead>Stock</TableHead>
                    <TableHead>Cost/Unit</TableHead>
                    <TableHead>Total Investment</TableHead>
                    <TableHead>Sale Price</TableHead>
                    <TableHead>Profit/Unit</TableHead>
                    <TableHead>Margin %</TableHead>
                    <TableHead>Breakeven Units</TableHead>
                    <TableHead>Units Sold</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Net Profit/Loss</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {products
                    ?.sort((a, b) => ((b.sales_count || 0) * (b.price - (b.cost_price || 0))) - ((a.sales_count || 0) * (a.price - (a.cost_price || 0))))
                    .map(product => {
                      const costPrice = product.cost_price || 0;
                      const stockQuantity = product.stock_quantity || 0;
                      const totalInvestment = stockQuantity * costPrice;
                      const profitPerUnit = product.price - costPrice;
                      const marginPercent = product.price > 0 ? ((profitPerUnit / product.price) * 100).toFixed(1) : 0;
                      const unitsSold = product.sales_count || 0;
                      
                      // Auto-calculate Breakeven: Total Investment / Sale Price
                      let breakevenUnits: number = 0;
                      let breakevenDisplay = '-';
                      
                      if (product.price <= 0) {
                        breakevenUnits = Infinity;
                        breakevenDisplay = '∞ (no price)';
                      } else if (totalInvestment === 0) {
                        breakevenUnits = 0;
                        breakevenDisplay = '0 (no investment)';
                      } else {
                        breakevenUnits = Math.ceil(totalInvestment / product.price);
                        breakevenDisplay = breakevenUnits.toString();
                      }
                      
                      const totalRevenue = unitsSold * product.price;
                      const totalCostOfSold = unitsSold * costPrice;
                      const netProfit = totalRevenue - totalInvestment;
                      
                      // Status: Loss, At Breakeven, Profitable
                      const isProfitable = profitPerUnit > 0 && unitsSold >= breakevenUnits;
                      const isAtLoss = netProfit < 0;
                      const unitsToBreakeven = breakevenUnits - unitsSold;
                      
                      return (
                        <TableRow key={product.id} className={isAtLoss ? 'bg-destructive/5' : isProfitable && unitsSold > 0 ? 'bg-emerald-500/5' : ''}>
                          <TableCell className="font-medium">{product.title}</TableCell>
                          <TableCell>{stockQuantity}</TableCell>
                          <TableCell>৳{costPrice.toLocaleString()}</TableCell>
                          <TableCell className="font-bold">৳{totalInvestment.toLocaleString()}</TableCell>
                          <TableCell>৳{product.price.toLocaleString()}</TableCell>
                          <TableCell className={profitPerUnit > 0 ? 'text-emerald-600' : 'text-destructive'}>
                            ৳{profitPerUnit.toLocaleString()}
                          </TableCell>
                          <TableCell>
                            <Badge variant={Number(marginPercent) >= 30 ? 'default' : Number(marginPercent) >= 15 ? 'outline' : 'destructive'}>
                              {marginPercent}%
                            </Badge>
                          </TableCell>
                          <TableCell className="font-mono text-sm font-bold">
                            {breakevenDisplay}
                          </TableCell>
                          <TableCell className="font-bold">{unitsSold}</TableCell>
                          <TableCell>
                            {profitPerUnit <= 0 ? (
                              <Badge variant="destructive">No Margin</Badge>
                            ) : totalInvestment === 0 ? (
                              <Badge variant="outline" className="text-muted-foreground">No stock</Badge>
                            ) : isProfitable ? (
                              <Badge className="bg-emerald-500">Profitable</Badge>
                            ) : unitsToBreakeven > 0 ? (
                              <Badge variant="outline" className="text-amber-600 border-amber-500">
                                {unitsToBreakeven} more to breakeven
                              </Badge>
                            ) : (
                              <Badge variant="outline" className="text-muted-foreground">No sales yet</Badge>
                            )}
                          </TableCell>
                          <TableCell className={netProfit >= 0 ? 'text-emerald-600 font-bold' : 'text-destructive font-bold'}>
                            {netProfit >= 0 ? '+' : ''}৳{netProfit.toLocaleString()}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          {/* Loss Products Alert */}
          {/* Breakeven Analysis for All Products */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="h-5 w-5" />
                Breakeven Analysis
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {products
                  ?.filter(p => (p.cost_price || 0) > 0)
                  .sort((a, b) => {
                    // Sort by: not yet breakeven first, then by amount to recover
                    const aInvestment = ((a.stock_quantity || 0) + (a.sales_count || 0)) * (a.cost_price || 0);
                    const aRevenue = (a.sales_count || 0) * a.price;
                    const bInvestment = ((b.stock_quantity || 0) + (b.sales_count || 0)) * (b.cost_price || 0);
                    const bRevenue = (b.sales_count || 0) * b.price;
                    const aStatus = aRevenue >= aInvestment ? 1 : 0;
                    const bStatus = bRevenue >= bInvestment ? 1 : 0;
                    if (aStatus !== bStatus) return aStatus - bStatus;
                    return (bInvestment - bRevenue) - (aInvestment - aRevenue);
                  })
                  .map(p => {
                    const totalUnitsPurchased = (p.stock_quantity || 0) + (p.sales_count || 0);
                    const totalInvestment = totalUnitsPurchased * (p.cost_price || 0);
                    const totalRevenue = (p.sales_count || 0) * p.price;
                    const netAmount = totalRevenue - totalInvestment;
                    
                    // Need units = (Total Investment / Sale Price) - Units Sold
                    const unitsToBreakeven = p.price > 0 
                      ? Math.ceil(totalInvestment / p.price) - (p.sales_count || 0)
                      : 0;
                    
                    const hasPassedBreakeven = totalRevenue > totalInvestment;
                    const isAtBreakeven = totalRevenue === totalInvestment;
                    const isNotYetBreakeven = totalRevenue < totalInvestment;
                    
                    return (
                      <div 
                        key={p.id} 
                        className={`flex items-center justify-between p-3 rounded-lg ${
                          hasPassedBreakeven 
                            ? 'bg-emerald-500/10 border border-emerald-500/20' 
                            : isAtBreakeven 
                              ? 'bg-amber-500/10 border border-amber-500/20'
                              : 'bg-destructive/10 border border-destructive/20'
                        }`}
                      >
                        <div>
                          <p className="font-medium">{p.title}</p>
                          <p className="text-sm text-muted-foreground">
                            Investment: ৳{totalInvestment.toLocaleString()} | Sold: {p.sales_count || 0}
                            {isNotYetBreakeven && unitsToBreakeven > 0 && (
                              <span className="text-destructive"> | Need {unitsToBreakeven} more units</span>
                            )}
                          </p>
                        </div>
                        <div className="text-right">
                          {hasPassedBreakeven ? (
                            <>
                              <p className="text-emerald-600 font-bold flex items-center gap-1 justify-end">
                                <TrendingUp className="h-4 w-4" />
                                Net Profit: ৳{netAmount.toLocaleString()}
                              </p>
                              <p className="text-xs text-emerald-600">Passed breakeven</p>
                            </>
                          ) : isAtBreakeven ? (
                            <>
                              <p className="text-amber-600 font-bold">No Loss</p>
                              <p className="text-xs text-amber-600">At breakeven point</p>
                            </>
                          ) : (
                            <>
                              <p className="text-destructive font-bold flex items-center gap-1 justify-end">
                                <TrendingDown className="h-4 w-4" />
                                Net Loss: ৳{Math.abs(netAmount).toLocaleString()}
                              </p>
                              <p className="text-xs text-destructive">৳{Math.abs(netAmount).toLocaleString()} to recover</p>
                            </>
                          )}
                          <p className="text-xs text-muted-foreground mt-1">Revenue: ৳{totalRevenue.toLocaleString()}</p>
                        </div>
                      </div>
                    );
                  })}
                {(!products || products.filter(p => (p.cost_price || 0) > 0).length === 0) && (
                  <p className="text-center text-muted-foreground py-4">No products with cost price set</p>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Summary Cards */}
          <div className="grid md:grid-cols-4 gap-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-emerald-600">
                  ৳{products?.reduce((sum, p) => sum + ((p.sales_count || 0) * p.price), 0).toLocaleString()}
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Total Cost</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-amber-600">
                  ৳{products?.reduce((sum, p) => sum + ((p.sales_count || 0) * (p.cost_price || 0)), 0).toLocaleString()}
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Total Profit</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-emerald-600">
                  ৳{products?.reduce((sum, p) => sum + ((p.sales_count || 0) * (p.price - (p.cost_price || 0))), 0).toLocaleString()}
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Avg Margin</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {((products?.reduce((sum, p) => sum + (p.price > 0 ? ((p.price - (p.cost_price || 0)) / p.price) * 100 : 0), 0) || 0) / (products?.length || 1)).toFixed(1)}%
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5 text-emerald-500" />
                  Most Profitable Products
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {products
                    ?.sort((a, b) => ((b.sales_count || 0) * (b.price - (b.cost_price || 0))) - ((a.sales_count || 0) * (a.price - (a.cost_price || 0))))
                    .slice(0, 5)
                    .map((product, idx) => {
                      const profit = (product.sales_count || 0) * (product.price - (product.cost_price || 0));
                      return (
                        <div key={product.id} className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <span className="text-lg font-bold text-muted-foreground">#{idx + 1}</span>
                            <div>
                              <p className="font-medium">{product.title}</p>
                              <p className="text-sm text-muted-foreground">{product.sales_count || 0} sales</p>
                            </div>
                          </div>
                          <p className="font-medium text-emerald-600">৳{profit.toLocaleString()}</p>
                        </div>
                      );
                    })}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingDown className="h-5 w-5 text-amber-500" />
                  Low Margin Products
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {products
                    ?.filter(p => p.price > 0)
                    .sort((a, b) => {
                      const marginA = (a.price - (a.cost_price || 0)) / a.price;
                      const marginB = (b.price - (b.cost_price || 0)) / b.price;
                      return marginA - marginB;
                    })
                    .slice(0, 5)
                    .map((product, idx) => {
                      const margin = ((product.price - (product.cost_price || 0)) / product.price * 100).toFixed(1);
                      return (
                        <div key={product.id} className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <span className="text-lg font-bold text-muted-foreground">#{idx + 1}</span>
                            <div>
                              <p className="font-medium">{product.title}</p>
                              <p className="text-sm text-muted-foreground">Cost: ৳{product.cost_price || 0}</p>
                            </div>
                          </div>
                          <Badge variant={Number(margin) < 15 ? 'destructive' : 'outline'}>{margin}% margin</Badge>
                        </div>
                      );
                    })}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>

      {/* Edit/Create Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editProduct?.id ? 'Edit Product' : 'New Product'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Title</Label>
                <Input
                  value={editProduct?.title || ''}
                  onChange={(e) => {
                    const title = e.target.value;
                    setEditProduct({
                      ...editProduct,
                      title,
                      slug: editProduct?.slug || generateSlug(title),
                    });
                  }}
                  placeholder="Product title"
                />
              </div>
              <div className="space-y-2">
                <Label>SKU</Label>
                <div className="flex gap-2">
                  <Input
                    value={editProduct?.sku || ''}
                    onChange={(e) => setEditProduct({ ...editProduct, sku: e.target.value })}
                    placeholder="SKU-XXXXX"
                  />
                  <Button type="button" variant="outline" onClick={() => setEditProduct({ ...editProduct, sku: generateSku() })}>
                    Generate
                  </Button>
                </div>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Slug</Label>
              <Input
                value={editProduct?.slug || ''}
                onChange={(e) => setEditProduct({ ...editProduct, slug: e.target.value })}
                placeholder="product-slug"
              />
            </div>
            <div className="space-y-2">
              <Label>Description (Markdown supported)</Label>
              <MarkdownEditor
                value={editProduct?.description || ''}
                onChange={(value) => setEditProduct({ ...editProduct, description: value })}
                placeholder="Write product description using Markdown..."
                className="min-h-[300px]"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Selling Price (৳)</Label>
                <Input
                  type="number"
                  value={editProduct?.price || 0}
                  onChange={(e) => setEditProduct({ ...editProduct, price: parseFloat(e.target.value) || 0 })}
                />
              </div>
              <div className="space-y-2">
                <Label>Cost Price (৳)</Label>
                <Input
                  type="number"
                  value={editProduct?.cost_price || 0}
                  onChange={(e) => setEditProduct({ ...editProduct, cost_price: parseFloat(e.target.value) || 0 })}
                  placeholder="Your cost"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Original Price (৳) <span className="text-muted-foreground text-xs">for discount display</span></Label>
                <Input
                  type="number"
                  value={editProduct?.original_price || 0}
                  onChange={(e) => setEditProduct({ ...editProduct, original_price: parseFloat(e.target.value) || 0 })}
                />
              </div>
              <div className="space-y-2">
                <Label>Category</Label>
                <Input
                  value={editProduct?.category || ''}
                  onChange={(e) => setEditProduct({ ...editProduct, category: e.target.value })}
                  placeholder="e.g., Electronics"
                />
              </div>
            </div>
            {/* Profit Preview */}
            {editProduct?.price && editProduct?.cost_price !== undefined && (
              <div className="p-4 bg-muted rounded-lg">
                <div className="grid grid-cols-3 gap-4 text-center">
                  <div>
                    <p className="text-sm text-muted-foreground">Profit/Unit</p>
                    <p className={`font-bold ${(editProduct.price - (editProduct.cost_price || 0)) > 0 ? 'text-emerald-600' : 'text-destructive'}`}>
                      ৳{(editProduct.price - (editProduct.cost_price || 0)).toLocaleString()}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Margin</p>
                    <p className="font-bold">
                      {editProduct.price > 0 ? (((editProduct.price - (editProduct.cost_price || 0)) / editProduct.price) * 100).toFixed(1) : 0}%
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Discount</p>
                    <p className="font-bold">
                      {editProduct.original_price && editProduct.original_price > editProduct.price 
                        ? `${Math.round((1 - editProduct.price / editProduct.original_price) * 100)}% off`
                        : 'None'}
                    </p>
                  </div>
                </div>
              </div>
            )}
            <div className="space-y-2">
              <Label>Featured Image URL</Label>
              <Input
                value={editProduct?.featured_image || ''}
                onChange={(e) => setEditProduct({ ...editProduct, featured_image: e.target.value })}
                placeholder="https://..."
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Resource Type</Label>
                <Select
                  value={editProduct?.resource_type || 'digital'}
                  onValueChange={(v) => setEditProduct({ ...editProduct, resource_type: v })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="digital">Digital</SelectItem>
                    <SelectItem value="ebook">eBook</SelectItem>
                    <SelectItem value="template">Template</SelectItem>
                    <SelectItem value="software">Software</SelectItem>
                    <SelectItem value="course">Course Material</SelectItem>
                    <SelectItem value="physical">Physical Product</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Tags (comma separated)</Label>
                <Input
                  value={editProduct?.tags?.join(', ') || ''}
                  onChange={(e) => setEditProduct({ 
                    ...editProduct, 
                    tags: e.target.value.split(',').map(t => t.trim()).filter(Boolean) 
                  })}
                  placeholder="tag1, tag2, tag3"
                />
              </div>
            </div>
            
            <div className="flex items-center justify-between p-4 bg-muted rounded-lg">
              <div>
                <Label>Physical Product</Label>
                <p className="text-sm text-muted-foreground">Enable inventory tracking</p>
              </div>
              <Switch
                checked={editProduct?.is_physical || false}
                onCheckedChange={(checked) => setEditProduct({ ...editProduct, is_physical: checked })}
              />
            </div>

            {/* Download URL for Digital Products */}
            {!editProduct?.is_physical && (
              <div className="space-y-2 p-4 border rounded-lg bg-purple-500/5 border-purple-500/20">
                <Label className="text-purple-400">Download URL (for digital products)</Label>
                <Input
                  value={editProduct?.download_url || ''}
                  onChange={(e) => setEditProduct({ ...editProduct, download_url: e.target.value })}
                  placeholder="https://drive.google.com/... or https://your-storage.com/file.pdf"
                  className="bg-background"
                />
                <p className="text-xs text-muted-foreground">
                  This link will be sent to customers after payment verification and shown in their dashboard.
                </p>
              </div>
            )}

            {editProduct?.is_physical && (
              <div className="space-y-4 p-4 border rounded-lg">
                <div className="grid grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label>Stock Quantity</Label>
                    <Input
                      type="number"
                      value={editProduct?.stock_quantity || 0}
                      onChange={(e) => setEditProduct({ ...editProduct, stock_quantity: parseInt(e.target.value) || 0 })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Low Stock Threshold</Label>
                    <Input
                      type="number"
                      value={editProduct?.low_stock_threshold || 5}
                      onChange={(e) => setEditProduct({ ...editProduct, low_stock_threshold: parseInt(e.target.value) || 5 })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Weight (kg)</Label>
                    <Input
                      type="number"
                      step="0.1"
                      min="0"
                      value={editProduct?.weight_kg || 0}
                      onChange={(e) => setEditProduct({ ...editProduct, weight_kg: parseFloat(e.target.value) || 0 })}
                      placeholder="e.g., 0.5"
                    />
                  </div>
                </div>
                
                {/* Delivery Charges */}
                <div className="pt-3 border-t">
                  <Label className="text-sm font-medium mb-3 block">Delivery Charges (per kg)</Label>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label className="text-muted-foreground text-sm">Inside Dhaka (৳/kg)</Label>
                      <Input
                        type="number"
                        step="1"
                        min="0"
                        value={editProduct?.inside_dhaka_delivery_per_kg || 0}
                        onChange={(e) => setEditProduct({ ...editProduct, inside_dhaka_delivery_per_kg: parseFloat(e.target.value) || 0 })}
                        placeholder="e.g., 20"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label className="text-muted-foreground text-sm">Outside Dhaka (৳/kg)</Label>
                      <Input
                        type="number"
                        step="1"
                        min="0"
                        value={editProduct?.outside_dhaka_delivery_per_kg || 0}
                        onChange={(e) => setEditProduct({ ...editProduct, outside_dhaka_delivery_per_kg: parseFloat(e.target.value) || 0 })}
                        placeholder="e.g., 40"
                      />
                    </div>
                  </div>
                  {editProduct?.weight_kg && editProduct.weight_kg > 0 && (
                    <div className="mt-3 p-3 bg-muted rounded-lg text-sm">
                      <p className="text-muted-foreground">Estimated Delivery Charge for {editProduct.weight_kg}kg:</p>
                      <div className="flex gap-4 mt-1 font-medium">
                        <span>Inside Dhaka: ৳{Math.round((editProduct.weight_kg || 0) * (editProduct.inside_dhaka_delivery_per_kg || 0))}</span>
                        <span>Outside Dhaka: ৳{Math.round((editProduct.weight_kg || 0) * (editProduct.outside_dhaka_delivery_per_kg || 0))}</span>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            <div className="flex items-center justify-between">
              <Label>Featured</Label>
              <Switch
                checked={editProduct?.is_featured || false}
                onCheckedChange={(checked) => setEditProduct({ ...editProduct, is_featured: checked })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditDialogOpen(false)}>Cancel</Button>
            <Button onClick={() => editProduct && saveMutation.mutate(editProduct)} disabled={saveMutation.isPending}>
              {saveMutation.isPending ? 'Saving...' : 'Save'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Restock Dialog */}
      <Dialog open={restockDialogOpen} onOpenChange={setRestockDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Restock Product</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p>
              Current stock for <strong>{restockProduct?.title}</strong>: {restockProduct?.stock_quantity || 0} units
            </p>
            <div className="space-y-2">
              <Label>Add Quantity</Label>
              <Input
                type="number"
                value={restockQuantity}
                onChange={(e) => setRestockQuantity(parseInt(e.target.value) || 0)}
                min={0}
              />
            </div>
            <p className="text-sm text-muted-foreground">
              New stock will be: {(restockProduct?.stock_quantity || 0) + restockQuantity} units
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRestockDialogOpen(false)}>Cancel</Button>
            <Button 
              onClick={() => restockProduct && restockMutation.mutate({ productId: restockProduct.id, quantity: restockQuantity })}
              disabled={restockMutation.isPending || restockQuantity <= 0}
            >
              {restockMutation.isPending ? 'Restocking...' : 'Restock'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Dialog */}
      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Product</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this product? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteId && deleteMutation.mutate(deleteId)}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
