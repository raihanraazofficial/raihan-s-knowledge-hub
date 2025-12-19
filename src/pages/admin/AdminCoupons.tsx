import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useToast } from '@/hooks/use-toast';
import { Plus, Edit, Trash2, Copy, Ticket, Percent, DollarSign } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { ScrollArea } from '@/components/ui/scroll-area';

interface Coupon {
  id: string;
  code: string;
  description: string | null;
  discount_type: string;
  discount_value: number;
  min_purchase: number | null;
  max_uses: number | null;
  used_count: number;
  valid_from: string | null;
  valid_until: string | null;
  is_active: boolean;
  applicable_courses: string[];
  applicable_products: string[];
  product_type: string;
  created_at: string;
}

interface Course {
  id: string;
  title: string;
}

interface DigitalProduct {
  id: string;
  title: string;
}

export default function AdminCoupons() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingCoupon, setEditingCoupon] = useState<Coupon | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [code, setCode] = useState('');
  const [description, setDescription] = useState('');
  const [discountType, setDiscountType] = useState<'percentage' | 'fixed'>('percentage');
  const [discountValue, setDiscountValue] = useState('');
  const [minPurchase, setMinPurchase] = useState('');
  const [maxUses, setMaxUses] = useState('');
  const [validFrom, setValidFrom] = useState('');
  const [validUntil, setValidUntil] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [productType, setProductType] = useState<'all' | 'course' | 'digital'>('all');
  const [selectedCourses, setSelectedCourses] = useState<string[]>([]);
  const [selectedProducts, setSelectedProducts] = useState<string[]>([]);

  const { data: coupons, isLoading } = useQuery({
    queryKey: ['admin-coupons'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('coupons')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data as Coupon[];
    },
  });

  const { data: courses } = useQuery({
    queryKey: ['all-courses'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('courses')
        .select('id, title')
        .order('title');
      if (error) throw error;
      return data as Course[];
    },
  });

  const { data: digitalProducts } = useQuery({
    queryKey: ['all-digital-products'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('digital_resources')
        .select('id, title')
        .order('title');
      if (error) throw error;
      return data as DigitalProduct[];
    },
  });

  const saveMutation = useMutation({
    mutationFn: async (couponData: {
      code: string;
      description: string | null;
      discount_type: string;
      discount_value: number;
      min_purchase: number | null;
      max_uses: number | null;
      valid_from: string | null;
      valid_until: string | null;
      is_active: boolean;
      product_type: string;
      applicable_courses: string[];
      applicable_products: string[];
    }) => {
      if (editingCoupon) {
        const { error } = await supabase
          .from('coupons')
          .update(couponData)
          .eq('id', editingCoupon.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('coupons').insert([couponData]);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-coupons'] });
      toast({ title: editingCoupon ? 'Coupon updated' : 'Coupon created' });
      handleCloseDialog();
    },
    onError: (error: Error) => {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('coupons').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-coupons'] });
      toast({ title: 'Coupon deleted' });
    },
    onError: (error: Error) => {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    },
  });

  const handleCloseDialog = () => {
    setDialogOpen(false);
    setEditingCoupon(null);
    setCode('');
    setDescription('');
    setDiscountType('percentage');
    setDiscountValue('');
    setMinPurchase('');
    setMaxUses('');
    setValidFrom('');
    setValidUntil('');
    setIsActive(true);
    setProductType('all');
    setSelectedCourses([]);
    setSelectedProducts([]);
  };

  const handleEdit = (coupon: Coupon) => {
    setEditingCoupon(coupon);
    setCode(coupon.code);
    setDescription(coupon.description || '');
    setDiscountType(coupon.discount_type as 'percentage' | 'fixed');
    setDiscountValue(coupon.discount_value.toString());
    setMinPurchase(coupon.min_purchase?.toString() || '');
    setMaxUses(coupon.max_uses?.toString() || '');
    setValidFrom(coupon.valid_from?.split('T')[0] || '');
    setValidUntil(coupon.valid_until?.split('T')[0] || '');
    setProductType((coupon.product_type as 'all' | 'course' | 'digital') || 'all');
    setSelectedCourses(coupon.applicable_courses || []);
    setSelectedProducts(coupon.applicable_products || []);
    setIsActive(coupon.is_active);
    setDialogOpen(true);
  };

  const handleSubmit = () => {
    if (!code || !discountValue) {
      toast({ title: 'Error', description: 'Code and discount value are required', variant: 'destructive' });
      return;
    }

    saveMutation.mutate({
      code: code.toUpperCase(),
      description: description || null,
      discount_type: discountType,
      discount_value: parseFloat(discountValue),
      min_purchase: minPurchase ? parseFloat(minPurchase) : null,
      max_uses: maxUses ? parseInt(maxUses) : null,
      valid_from: validFrom || null,
      valid_until: validUntil || null,
      is_active: isActive,
      product_type: productType,
      applicable_courses: productType === 'course' || productType === 'all' ? selectedCourses : [],
      applicable_products: productType === 'digital' || productType === 'all' ? selectedProducts : [],
    });
  };

  const generateCode = () => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let result = '';
    for (let i = 0; i < 8; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setCode(result);
  };

  const copyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    toast({ title: 'Code copied to clipboard' });
  };

  const getStatusBadge = (coupon: Coupon) => {
    if (!coupon.is_active) return <Badge variant="secondary">Inactive</Badge>;
    if (coupon.valid_until && new Date(coupon.valid_until) < new Date()) {
      return <Badge variant="destructive">Expired</Badge>;
    }
    if (coupon.max_uses && coupon.used_count >= coupon.max_uses) {
      return <Badge variant="secondary">Used Up</Badge>;
    }
    return <Badge className="bg-green-500">Active</Badge>;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Coupon Management</h2>
          <p className="text-muted-foreground">Create and manage discount coupons</p>
        </div>
        <Button onClick={() => setDialogOpen(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Create Coupon
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <Ticket className="h-8 w-8 text-primary" />
              <div>
                <p className="text-2xl font-bold">{coupons?.length || 0}</p>
                <p className="text-sm text-muted-foreground">Total Coupons</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="h-8 w-8 rounded-full bg-green-500/20 flex items-center justify-center">
                <div className="h-3 w-3 bg-green-500 rounded-full" />
              </div>
              <div>
                <p className="text-2xl font-bold">
                  {coupons?.filter(c => c.is_active && (!c.valid_until || new Date(c.valid_until) > new Date())).length || 0}
                </p>
                <p className="text-sm text-muted-foreground">Active</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <Percent className="h-8 w-8 text-amber-500" />
              <div>
                <p className="text-2xl font-bold">{coupons?.filter(c => c.discount_type === 'percentage').length || 0}</p>
                <p className="text-sm text-muted-foreground">% Discounts</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <DollarSign className="h-8 w-8 text-blue-500" />
              <div>
                <p className="text-2xl font-bold">{coupons?.reduce((acc, c) => acc + c.used_count, 0) || 0}</p>
                <p className="text-sm text-muted-foreground">Times Used</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Coupons Table */}
      <Card>
        <CardContent className="pt-6">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Code</TableHead>
                <TableHead>Discount</TableHead>
                <TableHead>Usage</TableHead>
                <TableHead>Valid Period</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>
                    {Array.from({ length: 6 }).map((_, j) => (
                      <TableCell key={j}><Skeleton className="h-4 w-20" /></TableCell>
                    ))}
                  </TableRow>
                ))
              ) : coupons?.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                    No coupons created yet
                  </TableCell>
                </TableRow>
              ) : (
                coupons?.map((coupon) => (
                  <TableRow key={coupon.id}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <code className="bg-muted px-2 py-1 rounded text-sm font-mono">{coupon.code}</code>
                        <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => copyCode(coupon.code)}>
                          <Copy className="h-3 w-3" />
                        </Button>
                      </div>
                      {coupon.description && (
                        <p className="text-xs text-muted-foreground mt-1">{coupon.description}</p>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        {coupon.discount_type === 'percentage' ? (
                          <><Percent className="h-4 w-4" />{coupon.discount_value}%</>
                        ) : (
                          <>৳{coupon.discount_value}</>
                        )}
                      </div>
                      {coupon.min_purchase && (
                        <p className="text-xs text-muted-foreground">Min: ৳{coupon.min_purchase}</p>
                      )}
                    </TableCell>
                    <TableCell>
                      {coupon.used_count} / {coupon.max_uses || '∞'}
                    </TableCell>
                    <TableCell>
                      <div className="text-sm">
                        {coupon.valid_from && <p>From: {new Date(coupon.valid_from).toLocaleDateString()}</p>}
                        {coupon.valid_until && <p>Until: {new Date(coupon.valid_until).toLocaleDateString()}</p>}
                        {!coupon.valid_from && !coupon.valid_until && <span className="text-muted-foreground">No limit</span>}
                      </div>
                    </TableCell>
                    <TableCell>{getStatusBadge(coupon)}</TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="icon" onClick={() => handleEdit(coupon)}>
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        onClick={() => deleteMutation.mutate(coupon.id)}
                        disabled={deleteMutation.isPending}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Create/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="w-[95vw] max-w-2xl max-h-[90vh] overflow-hidden flex flex-col p-0">
          <DialogHeader className="px-6 pt-6 pb-4 border-b flex-shrink-0">
            <DialogTitle>{editingCoupon ? 'Edit Coupon' : 'Create Coupon'}</DialogTitle>
          </DialogHeader>
          <div className="flex-1 overflow-y-auto px-6 py-4">
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Coupon Code *</Label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <Input
                    value={code}
                    onChange={(e) => setCode(e.target.value.toUpperCase())}
                    placeholder="SUMMER2024"
                    className="font-mono flex-1"
                  />
                  <Button type="button" variant="outline" onClick={generateCode} className="w-full sm:w-auto">
                    Generate
                  </Button>
                </div>
              </div>

              <div className="space-y-2">
                <Label>Description</Label>
                <Textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Summer sale discount"
                  rows={2}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Discount Type *</Label>
                  <Select value={discountType} onValueChange={(v) => setDiscountType(v as 'percentage' | 'fixed')}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="percentage">Percentage (%)</SelectItem>
                      <SelectItem value="fixed">Fixed Amount (৳)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Discount Value *</Label>
                  <Input
                    type="number"
                    value={discountValue}
                    onChange={(e) => setDiscountValue(e.target.value)}
                    placeholder={discountType === 'percentage' ? '10' : '500'}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Min Purchase (৳)</Label>
                  <Input
                    type="number"
                    value={minPurchase}
                    onChange={(e) => setMinPurchase(e.target.value)}
                    placeholder="1000"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Max Uses</Label>
                  <Input
                    type="number"
                    value={maxUses}
                    onChange={(e) => setMaxUses(e.target.value)}
                    placeholder="100"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Valid From</Label>
                  <Input
                    type="date"
                    value={validFrom}
                    onChange={(e) => setValidFrom(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Valid Until</Label>
                  <Input
                    type="date"
                    value={validUntil}
                    onChange={(e) => setValidUntil(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label>Applicable To</Label>
                <Select value={productType} onValueChange={(v) => setProductType(v as 'all' | 'course' | 'digital')}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Products</SelectItem>
                    <SelectItem value="course">Courses Only</SelectItem>
                    <SelectItem value="digital">Digital Products Only</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {(productType === 'all' || productType === 'course') && courses && courses.length > 0 && (
                <div className="space-y-2">
                  <Label>Specific Courses (leave empty for all)</Label>
                  <div className="max-h-32 overflow-y-auto border rounded-md p-2 space-y-1">
                    {courses.map((course) => (
                      <div key={course.id} className="flex items-center gap-2 py-1">
                        <Checkbox
                          id={`course-${course.id}`}
                          checked={selectedCourses.includes(course.id)}
                          onCheckedChange={(checked) => {
                            if (checked) {
                              setSelectedCourses([...selectedCourses, course.id]);
                            } else {
                              setSelectedCourses(selectedCourses.filter(id => id !== course.id));
                            }
                          }}
                        />
                        <label htmlFor={`course-${course.id}`} className="text-sm cursor-pointer flex-1">
                          {course.title}
                        </label>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {(productType === 'all' || productType === 'digital') && digitalProducts && digitalProducts.length > 0 && (
                <div className="space-y-2">
                  <Label>Specific Digital Products (leave empty for all)</Label>
                  <div className="max-h-32 overflow-y-auto border rounded-md p-2 space-y-1">
                    {digitalProducts.map((product) => (
                      <div key={product.id} className="flex items-center gap-2 py-1">
                        <Checkbox
                          id={`product-${product.id}`}
                          checked={selectedProducts.includes(product.id)}
                          onCheckedChange={(checked) => {
                            if (checked) {
                              setSelectedProducts([...selectedProducts, product.id]);
                            } else {
                              setSelectedProducts(selectedProducts.filter(id => id !== product.id));
                            }
                          }}
                        />
                        <label htmlFor={`product-${product.id}`} className="text-sm cursor-pointer flex-1">
                          {product.title}
                        </label>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex items-center gap-2 pt-2">
                <Switch checked={isActive} onCheckedChange={setIsActive} />
                <Label>Active</Label>
              </div>
            </div>
          </div>
          <DialogFooter className="px-6 py-4 border-t flex-shrink-0 gap-2 sm:gap-0">
            <Button variant="outline" onClick={handleCloseDialog} className="w-full sm:w-auto">
              Cancel
            </Button>
            <Button onClick={handleSubmit} disabled={saveMutation.isPending} className="w-full sm:w-auto">
              {editingCoupon ? 'Update' : 'Create'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
