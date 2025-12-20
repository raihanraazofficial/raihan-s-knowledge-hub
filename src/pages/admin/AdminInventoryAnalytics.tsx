import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { 
  Package, 
  TrendingUp, 
  TrendingDown, 
  AlertTriangle,
  BarChart3,
  DollarSign,
  ShoppingCart
} from 'lucide-react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart';
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

const COLORS = ['hsl(var(--chart-1))', 'hsl(var(--chart-2))', 'hsl(var(--chart-3))', 'hsl(var(--chart-4))', 'hsl(var(--chart-5))'];

export default function AdminInventoryAnalytics() {
  const { data: products, isLoading } = useQuery({
    queryKey: ['inventory-analytics-products'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('digital_resources')
        .select('*')
        .order('sales_count', { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const { data: salesData } = useQuery({
    queryKey: ['inventory-sales-data'],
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

  const { data: inventoryLogs } = useQuery({
    queryKey: ['inventory-logs'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('inventory_logs')
        .select('*, digital_resources(title)')
        .order('created_at', { ascending: false })
        .limit(50);
      if (error) throw error;
      return data;
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-64" />
        <div className="grid grid-cols-4 gap-4">
          {[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-32" />)}
        </div>
      </div>
    );
  }

  const totalProducts = products?.length || 0;
  const totalStock = products?.reduce((sum, p) => sum + (p.stock_quantity || 0), 0) || 0;
  const totalSales = products?.reduce((sum, p) => sum + (p.sales_count || 0), 0) || 0;
  const totalRevenue = products?.reduce((sum, p) => sum + ((p.sales_count || 0) * p.price), 0) || 0;
  const totalCost = products?.reduce((sum, p) => sum + ((p.sales_count || 0) * (p.cost_price || 0)), 0) || 0;
  const totalProfit = totalRevenue - totalCost;
  const avgMargin = products?.length 
    ? (products.reduce((sum, p) => sum + (p.price > 0 ? ((p.price - (p.cost_price || 0)) / p.price) * 100 : 0), 0) / products.length) 
    : 0;
  const lowStockProducts = products?.filter(p => p.is_physical && (p.stock_quantity || 0) <= (p.low_stock_threshold || 5)) || [];
  const outOfStockProducts = products?.filter(p => p.is_physical && (p.stock_quantity || 0) === 0) || [];

  // Best and worst selling
  const bestSelling = products?.slice(0, 5) || [];
  const worstSelling = [...(products || [])].sort((a, b) => (a.sales_count || 0) - (b.sales_count || 0)).slice(0, 5);

  // Most profitable
  const mostProfitable = [...(products || [])]
    .sort((a, b) => ((b.sales_count || 0) * (b.price - (b.cost_price || 0))) - ((a.sales_count || 0) * (a.price - (a.cost_price || 0))))
    .slice(0, 5);

  // Category breakdown
  const categoryData = products?.reduce((acc, p) => {
    const cat = p.category || 'Uncategorized';
    if (!acc[cat]) acc[cat] = { name: cat, value: 0, revenue: 0, cost: 0, profit: 0 };
    acc[cat].value += p.sales_count || 0;
    acc[cat].revenue += (p.sales_count || 0) * p.price;
    acc[cat].cost += (p.sales_count || 0) * (p.cost_price || 0);
    acc[cat].profit += (p.sales_count || 0) * (p.price - (p.cost_price || 0));
    return acc;
  }, {} as Record<string, { name: string; value: number; revenue: number; cost: number; profit: number }>);
  const categoryChartData = Object.values(categoryData || {});

  // Sales by product for bar chart
  const salesBarData = bestSelling.map(p => ({
    name: p.title.substring(0, 20) + (p.title.length > 20 ? '...' : ''),
    sales: p.sales_count || 0,
    revenue: (p.sales_count || 0) * p.price,
    profit: (p.sales_count || 0) * (p.price - (p.cost_price || 0)),
  }));

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Inventory Analytics</h2>
        <p className="text-muted-foreground">Track inventory, sales performance, and product insights</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Products</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalProducts}</div>
            <p className="text-xs text-muted-foreground">{products?.filter(p => p.is_physical).length} physical</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-emerald-600">৳{totalRevenue.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">from {totalSales} units sold</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Cost</CardTitle>
            <ShoppingCart className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-amber-600">৳{totalCost.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">cost of goods sold</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Profit</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${totalProfit >= 0 ? 'text-emerald-600' : 'text-destructive'}`}>
              ৳{totalProfit.toLocaleString()}
            </div>
            <p className="text-xs text-muted-foreground">avg margin: {avgMargin.toFixed(1)}%</p>
          </CardContent>
        </Card>
      </div>

      {/* Inventory Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Stock</CardTitle>
            <BarChart3 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalStock.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">units in inventory</p>
          </CardContent>
        </Card>
        <Card className={lowStockProducts.length > 0 ? 'border-amber-500' : ''}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Low Stock</CardTitle>
            <AlertTriangle className={`h-4 w-4 ${lowStockProducts.length > 0 ? 'text-amber-500' : 'text-muted-foreground'}`} />
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${lowStockProducts.length > 0 ? 'text-amber-500' : ''}`}>
              {lowStockProducts.length}
            </div>
            <p className="text-xs text-muted-foreground">products need restock</p>
          </CardContent>
        </Card>
        <Card className={outOfStockProducts.length > 0 ? 'border-destructive' : ''}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Out of Stock</CardTitle>
            <AlertTriangle className={`h-4 w-4 ${outOfStockProducts.length > 0 ? 'text-destructive' : 'text-muted-foreground'}`} />
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${outOfStockProducts.length > 0 ? 'text-destructive' : ''}`}>
              {outOfStockProducts.length}
            </div>
            <p className="text-xs text-muted-foreground">products unavailable</p>
          </CardContent>
        </Card>
      </div>

      {/* Alerts */}
      {(lowStockProducts.length > 0 || outOfStockProducts.length > 0) && (
        <div className="grid md:grid-cols-2 gap-4">
          {outOfStockProducts.length > 0 && (
            <Card className="border-destructive">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-destructive">
                  <AlertTriangle className="h-5 w-5" />
                  Out of Stock ({outOfStockProducts.length})
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {outOfStockProducts.slice(0, 5).map(p => (
                    <div key={p.id} className="flex items-center justify-between">
                      <span className="font-medium">{p.title}</span>
                      <Badge variant="destructive">0 units</Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
          {lowStockProducts.length > 0 && (
            <Card className="border-amber-500">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-amber-500">
                  <AlertTriangle className="h-5 w-5" />
                  Low Stock ({lowStockProducts.length})
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {lowStockProducts.slice(0, 5).map(p => (
                    <div key={p.id} className="flex items-center justify-between">
                      <span className="font-medium">{p.title}</span>
                      <Badge variant="outline" className="text-amber-500">{p.stock_quantity} left</Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* Charts */}
      <div className="grid md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-emerald-500" />
              Top Selling Products
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ChartContainer config={{}} className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={salesBarData} layout="vertical">
                  <XAxis type="number" />
                  <YAxis dataKey="name" type="category" width={100} tick={{ fontSize: 12 }} />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Bar dataKey="sales" fill="hsl(var(--chart-1))" radius={4} />
                </BarChart>
              </ResponsiveContainer>
            </ChartContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Sales by Category</CardTitle>
          </CardHeader>
          <CardContent>
            <ChartContainer config={{}} className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryChartData}
                    cx="50%"
                    cy="50%"
                    outerRadius={100}
                    dataKey="value"
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  >
                    {categoryChartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <ChartTooltip content={<ChartTooltipContent />} />
                </PieChart>
              </ResponsiveContainer>
            </ChartContainer>
          </CardContent>
        </Card>
      </div>

      {/* Best vs Most Profitable */}
      <div className="grid md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-emerald-500" />
              Best Selling Products
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>#</TableHead>
                  <TableHead>Product</TableHead>
                  <TableHead>Sales</TableHead>
                  <TableHead>Revenue</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {bestSelling.map((p, idx) => (
                  <TableRow key={p.id}>
                    <TableCell className="font-bold">{idx + 1}</TableCell>
                    <TableCell>{p.title}</TableCell>
                    <TableCell>{p.sales_count || 0}</TableCell>
                    <TableCell>৳{((p.sales_count || 0) * p.price).toLocaleString()}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <DollarSign className="h-5 w-5 text-emerald-500" />
              Most Profitable Products
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>#</TableHead>
                  <TableHead>Product</TableHead>
                  <TableHead>Margin</TableHead>
                  <TableHead>Total Profit</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {mostProfitable.map((p, idx) => {
                  const profit = (p.sales_count || 0) * (p.price - (p.cost_price || 0));
                  const margin = p.price > 0 ? ((p.price - (p.cost_price || 0)) / p.price * 100).toFixed(1) : 0;
                  return (
                    <TableRow key={p.id}>
                      <TableCell className="font-bold">{idx + 1}</TableCell>
                      <TableCell>{p.title}</TableCell>
                      <TableCell>
                        <Badge variant={Number(margin) >= 30 ? 'default' : 'outline'}>{margin}%</Badge>
                      </TableCell>
                      <TableCell className="text-emerald-600 font-medium">৳{profit.toLocaleString()}</TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>

      {/* Category Profit Breakdown */}
      <Card>
        <CardHeader>
          <CardTitle>Profit by Category</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Category</TableHead>
                <TableHead>Units Sold</TableHead>
                <TableHead>Revenue</TableHead>
                <TableHead>Cost</TableHead>
                <TableHead>Profit</TableHead>
                <TableHead>Margin</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {categoryChartData
                .sort((a, b) => b.profit - a.profit)
                .map(cat => (
                  <TableRow key={cat.name}>
                    <TableCell className="font-medium">{cat.name}</TableCell>
                    <TableCell>{cat.value}</TableCell>
                    <TableCell>৳{cat.revenue.toLocaleString()}</TableCell>
                    <TableCell>৳{cat.cost.toLocaleString()}</TableCell>
                    <TableCell className={cat.profit >= 0 ? 'text-emerald-600 font-bold' : 'text-destructive font-bold'}>
                      ৳{cat.profit.toLocaleString()}
                    </TableCell>
                    <TableCell>
                      <Badge variant={cat.revenue > 0 && (cat.profit / cat.revenue * 100) >= 30 ? 'default' : 'outline'}>
                        {cat.revenue > 0 ? (cat.profit / cat.revenue * 100).toFixed(1) : 0}%
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Worst Selling */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingDown className="h-5 w-5 text-amber-500" />
            Worst Selling Products
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>#</TableHead>
                <TableHead>Product</TableHead>
                <TableHead>Sales</TableHead>
                <TableHead>Suggestion</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {worstSelling.map((p, idx) => (
                <TableRow key={p.id}>
                  <TableCell className="font-bold">{idx + 1}</TableCell>
                  <TableCell>{p.title}</TableCell>
                  <TableCell>{p.sales_count || 0}</TableCell>
                  <TableCell>
                    <Badge variant="outline">Needs promotion</Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Recent Inventory Activity */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Inventory Activity</CardTitle>
        </CardHeader>
        <CardContent>
          {inventoryLogs && inventoryLogs.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Product</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Change</TableHead>
                  <TableHead>Stock</TableHead>
                  <TableHead>Notes</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {inventoryLogs.map((log: any) => (
                  <TableRow key={log.id}>
                    <TableCell>{new Date(log.created_at).toLocaleDateString()}</TableCell>
                    <TableCell>{log.digital_resources?.title || 'Unknown'}</TableCell>
                    <TableCell>
                      <Badge variant={log.change_type === 'sale' ? 'destructive' : 'default'}>
                        {log.change_type}
                      </Badge>
                    </TableCell>
                    <TableCell className={log.quantity_change > 0 ? 'text-emerald-500' : 'text-destructive'}>
                      {log.quantity_change > 0 ? '+' : ''}{log.quantity_change}
                    </TableCell>
                    <TableCell>{log.previous_quantity} → {log.new_quantity}</TableCell>
                    <TableCell className="text-muted-foreground">{log.notes || '-'}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <p className="text-center text-muted-foreground py-8">No inventory activity yet</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
