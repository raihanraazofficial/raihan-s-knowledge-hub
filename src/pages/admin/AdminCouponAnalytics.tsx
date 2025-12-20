import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Loader2, Tag, TrendingUp, Users, DollarSign, Calendar, BarChart3 } from 'lucide-react';
import { format } from 'date-fns';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend
} from 'recharts';

export default function AdminCouponAnalytics() {
  // Fetch all coupons with usage data
  const { data: coupons = [], isLoading: couponsLoading } = useQuery({
    queryKey: ['admin-coupons-analytics'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('coupons')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  // Fetch coupon usage records
  const { data: usageData = [], isLoading: usageLoading } = useQuery({
    queryKey: ['admin-coupon-usage'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('coupon_usage')
        .select('*, coupons(code, discount_type, discount_value)')
        .order('used_at', { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  // Fetch orders with coupons
  const { data: ordersWithCoupons = [] } = useQuery({
    queryKey: ['admin-orders-coupons'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('orders')
        .select('*, coupons(code, discount_type, discount_value)')
        .not('coupon_id', 'is', null)
        .order('created_at', { ascending: false })
        .limit(100);
      if (error) throw error;
      return data;
    },
  });

  // Fetch saved coupons count
  const { data: savedCouponsCount = 0 } = useQuery({
    queryKey: ['admin-saved-coupons-count'],
    queryFn: async () => {
      const { count, error } = await supabase
        .from('saved_coupons')
        .select('*', { count: 'exact', head: true });
      if (error) throw error;
      return count || 0;
    },
  });

  const isLoading = couponsLoading || usageLoading;

  // Calculate statistics
  const totalCoupons = coupons.length;
  const activeCoupons = coupons.filter(c => c.is_active).length;
  const totalUsages = coupons.reduce((sum, c) => sum + (c.used_count || 0), 0);
  const totalDiscountGiven = ordersWithCoupons.reduce((sum, o) => sum + (o.discount_amount || 0), 0);

  // Prepare chart data
  const couponUsageData = coupons
    .filter(c => (c.used_count || 0) > 0)
    .map(c => ({
      name: c.code,
      uses: c.used_count || 0,
      maxUses: c.max_uses || 0,
    }))
    .slice(0, 10);

  const discountTypeData = [
    { name: 'Percentage', value: coupons.filter(c => c.discount_type === 'percentage').length },
    { name: 'Fixed', value: coupons.filter(c => c.discount_type === 'fixed').length },
  ].filter(d => d.value > 0);

  const COLORS = ['#f59e0b', '#10b981', '#3b82f6', '#8b5cf6'];

  if (isLoading) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Coupon Analytics</h1>
        <p className="text-muted-foreground">Track coupon usage and performance</p>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-full bg-primary/10">
                <Tag className="h-6 w-6 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">{totalCoupons}</p>
                <p className="text-sm text-muted-foreground">Total Coupons</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-full bg-emerald-500/10">
                <TrendingUp className="h-6 w-6 text-emerald-500" />
              </div>
              <div>
                <p className="text-2xl font-bold">{activeCoupons}</p>
                <p className="text-sm text-muted-foreground">Active Coupons</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-full bg-purple-500/10">
                <Users className="h-6 w-6 text-purple-500" />
              </div>
              <div>
                <p className="text-2xl font-bold">{totalUsages}</p>
                <p className="text-sm text-muted-foreground">Total Redemptions</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-full bg-amber-500/10">
                <DollarSign className="h-6 w-6 text-amber-500" />
              </div>
              <div>
                <p className="text-2xl font-bold">৳{totalDiscountGiven.toLocaleString()}</p>
                <p className="text-sm text-muted-foreground">Total Discounts Given</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Saved Coupons Stat */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-full bg-blue-500/10">
                <BarChart3 className="h-6 w-6 text-blue-500" />
              </div>
              <div>
                <p className="text-2xl font-bold">{savedCouponsCount}</p>
                <p className="text-sm text-muted-foreground">Coupons Saved by Users</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Charts Row */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Top Used Coupons */}
        <Card>
          <CardHeader>
            <CardTitle>Top Used Coupons</CardTitle>
          </CardHeader>
          <CardContent>
            {couponUsageData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={couponUsageData}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis dataKey="name" className="text-xs" />
                  <YAxis />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: 'hsl(var(--card))', 
                      border: '1px solid hsl(var(--border))' 
                    }} 
                  />
                  <Bar dataKey="uses" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-center text-muted-foreground py-12">No coupon usage data yet</p>
            )}
          </CardContent>
        </Card>

        {/* Discount Type Distribution */}
        <Card>
          <CardHeader>
            <CardTitle>Discount Type Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            {discountTypeData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={discountTypeData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                    outerRadius={100}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {discountTypeData.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-center text-muted-foreground py-12">No data available</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Coupon Performance Table */}
      <Card>
        <CardHeader>
          <CardTitle>Coupon Performance</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Code</TableHead>
                <TableHead>Discount</TableHead>
                <TableHead>Used / Max</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Valid Until</TableHead>
                <TableHead>Usage Rate</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {coupons.slice(0, 15).map((coupon) => {
                const usageRate = coupon.max_uses 
                  ? ((coupon.used_count || 0) / coupon.max_uses * 100).toFixed(0) 
                  : 'N/A';
                return (
                  <TableRow key={coupon.id}>
                    <TableCell className="font-mono font-bold">{coupon.code}</TableCell>
                    <TableCell>
                      {coupon.discount_type === 'percentage' 
                        ? `${coupon.discount_value}%` 
                        : `৳${coupon.discount_value}`}
                    </TableCell>
                    <TableCell>
                      {coupon.used_count || 0} / {coupon.max_uses || '∞'}
                    </TableCell>
                    <TableCell>
                      <Badge variant={coupon.is_active ? 'default' : 'secondary'}>
                        {coupon.is_active ? 'Active' : 'Inactive'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {coupon.valid_until 
                        ? format(new Date(coupon.valid_until), 'MMM d, yyyy') 
                        : 'No expiry'}
                    </TableCell>
                    <TableCell>
                      {usageRate !== 'N/A' ? (
                        <div className="flex items-center gap-2">
                          <div className="w-16 h-2 bg-muted rounded-full overflow-hidden">
                            <div 
                              className="h-full bg-primary rounded-full" 
                              style={{ width: `${Math.min(100, Number(usageRate))}%` }} 
                            />
                          </div>
                          <span className="text-sm text-muted-foreground">{usageRate}%</span>
                        </div>
                      ) : (
                        <span className="text-muted-foreground">Unlimited</span>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Recent Coupon Usage */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            Recent Redemptions
          </CardTitle>
        </CardHeader>
        <CardContent>
          {ordersWithCoupons.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Order</TableHead>
                  <TableHead>Coupon</TableHead>
                  <TableHead>Discount</TableHead>
                  <TableHead>Order Amount</TableHead>
                  <TableHead>Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {ordersWithCoupons.slice(0, 10).map((order: any) => (
                  <TableRow key={order.id}>
                    <TableCell className="font-mono">{order.order_number}</TableCell>
                    <TableCell>
                      <Badge variant="outline">{order.coupons?.code}</Badge>
                    </TableCell>
                    <TableCell className="text-emerald-500">
                      -৳{order.discount_amount || 0}
                    </TableCell>
                    <TableCell>৳{order.amount}</TableCell>
                    <TableCell className="text-muted-foreground">
                      {format(new Date(order.created_at), 'MMM d, yyyy HH:mm')}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <p className="text-center text-muted-foreground py-8">No orders with coupons yet</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}