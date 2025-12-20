import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { 
  DollarSign, 
  TrendingUp, 
  ShoppingCart, 
  CreditCard,
  Calendar,
  BarChart3
} from 'lucide-react';
import { AdminAIInsights } from '@/components/ai/AdminAIInsights';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import { format, subDays, startOfMonth, endOfMonth, eachDayOfInterval } from 'date-fns';

const COLORS = ['#f59e0b', '#3b82f6', '#10b981', '#8b5cf6', '#ec4899'];

export default function AdminRevenue() {
  // Fetch all completed orders
  const { data: orders, isLoading: ordersLoading } = useQuery({
    queryKey: ['admin-revenue-orders'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('orders')
        .select('*')
        .eq('status', 'completed')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  // Fetch courses for product names
  const { data: courses } = useQuery({
    queryKey: ['all-courses-names'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('courses')
        .select('id, title');
      if (error) throw error;
      return data;
    },
  });

  // Fetch digital products for product names
  const { data: digitalProducts } = useQuery({
    queryKey: ['all-digital-names'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('digital_resources')
        .select('id, title');
      if (error) throw error;
      return data;
    },
  });

  // Calculate statistics
  const totalRevenue = orders?.reduce((sum, order) => sum + Number(order.amount), 0) || 0;
  const totalOrders = orders?.length || 0;
  const averageOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;
  const totalDiscount = orders?.reduce((sum, order) => sum + Number(order.discount_amount || 0), 0) || 0;

  // Revenue by day (last 30 days)
  const last30Days = eachDayOfInterval({
    start: subDays(new Date(), 29),
    end: new Date(),
  });

  const revenueByDay = last30Days.map(day => {
    const dayStr = format(day, 'yyyy-MM-dd');
    const dayOrders = orders?.filter(order => 
      format(new Date(order.created_at!), 'yyyy-MM-dd') === dayStr
    ) || [];
    return {
      date: format(day, 'MMM dd'),
      revenue: dayOrders.reduce((sum, order) => sum + Number(order.amount), 0),
      orders: dayOrders.length,
    };
  });

  // Revenue by product type
  const revenueByProductType = orders?.reduce((acc, order) => {
    const type = order.product_type === 'course' ? 'Courses' : 'Digital Products';
    acc[type] = (acc[type] || 0) + Number(order.amount);
    return acc;
  }, {} as Record<string, number>) || {};

  const productTypeData = Object.entries(revenueByProductType).map(([name, value]) => ({
    name,
    value,
  }));

  // Revenue by payment method
  const revenueByPaymentMethod = orders?.reduce((acc, order) => {
    const method = order.payment_method || 'Unknown';
    acc[method] = (acc[method] || 0) + Number(order.amount);
    return acc;
  }, {} as Record<string, number>) || {};

  const paymentMethodData = Object.entries(revenueByPaymentMethod).map(([name, value]) => ({
    name: name.charAt(0).toUpperCase() + name.slice(1),
    value,
  }));

  // Top selling products
  const productSales = orders?.reduce((acc, order) => {
    const productId = order.product_id;
    if (!acc[productId]) {
      acc[productId] = { 
        id: productId, 
        type: order.product_type,
        sales: 0, 
        revenue: 0 
      };
    }
    acc[productId].sales += 1;
    acc[productId].revenue += Number(order.amount);
    return acc;
  }, {} as Record<string, { id: string; type: string; sales: number; revenue: number }>) || {};

  const topProducts = Object.values(productSales)
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 5)
    .map(product => {
      let title = 'Unknown Product';
      if (product.type === 'course') {
        title = courses?.find(c => c.id === product.id)?.title || 'Unknown Course';
      } else {
        title = digitalProducts?.find(p => p.id === product.id)?.title || 'Unknown Product';
      }
      return { ...product, title };
    });

  // This month vs last month comparison
  const thisMonthStart = startOfMonth(new Date());
  const thisMonthEnd = endOfMonth(new Date());
  const lastMonthStart = startOfMonth(subDays(thisMonthStart, 1));
  const lastMonthEnd = endOfMonth(subDays(thisMonthStart, 1));

  const thisMonthRevenue = orders?.filter(order => {
    const date = new Date(order.created_at!);
    return date >= thisMonthStart && date <= thisMonthEnd;
  }).reduce((sum, order) => sum + Number(order.amount), 0) || 0;

  const lastMonthRevenue = orders?.filter(order => {
    const date = new Date(order.created_at!);
    return date >= lastMonthStart && date <= lastMonthEnd;
  }).reduce((sum, order) => sum + Number(order.amount), 0) || 0;

  const revenueGrowth = lastMonthRevenue > 0 
    ? ((thisMonthRevenue - lastMonthRevenue) / lastMonthRevenue * 100).toFixed(1)
    : '0';

  if (ordersLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-32" />
          ))}
        </div>
        <Skeleton className="h-80" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Revenue Analytics</h2>
        <p className="text-muted-foreground">Track sales, earnings, and payment trends</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-full bg-green-500/20">
                <DollarSign className="h-6 w-6 text-green-500" />
              </div>
              <div>
                <p className="text-2xl font-bold">৳{totalRevenue.toLocaleString()}</p>
                <p className="text-sm text-muted-foreground">Total Revenue</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-full bg-blue-500/20">
                <ShoppingCart className="h-6 w-6 text-blue-500" />
              </div>
              <div>
                <p className="text-2xl font-bold">{totalOrders}</p>
                <p className="text-sm text-muted-foreground">Total Orders</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-full bg-amber-500/20">
                <TrendingUp className="h-6 w-6 text-amber-500" />
              </div>
              <div>
                <p className="text-2xl font-bold">৳{averageOrderValue.toFixed(0)}</p>
                <p className="text-sm text-muted-foreground">Avg Order Value</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-full bg-purple-500/20">
                <CreditCard className="h-6 w-6 text-purple-500" />
              </div>
              <div className="flex items-center gap-2">
                <p className="text-2xl font-bold">
                  {Number(revenueGrowth) >= 0 ? '+' : ''}{revenueGrowth}%
                </p>
                <Badge variant={Number(revenueGrowth) >= 0 ? 'default' : 'destructive'} className="text-xs">
                  vs last month
                </Badge>
              </div>
              <p className="text-sm text-muted-foreground">Growth</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Revenue Trend Chart */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5" />
            Revenue Trend (Last 30 Days)
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={revenueByDay}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis 
                  dataKey="date" 
                  tick={{ fontSize: 12 }}
                  tickLine={false}
                  interval="preserveStartEnd"
                />
                <YAxis 
                  tick={{ fontSize: 12 }}
                  tickLine={false}
                  tickFormatter={(value) => `৳${value}`}
                />
                <Tooltip 
                  formatter={(value: number) => [`৳${value.toLocaleString()}`, 'Revenue']}
                  contentStyle={{ 
                    backgroundColor: 'hsl(var(--popover))',
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '8px'
                  }}
                />
                <Line 
                  type="monotone" 
                  dataKey="revenue" 
                  stroke="#f59e0b" 
                  strokeWidth={2}
                  dot={{ fill: '#f59e0b', strokeWidth: 2 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Revenue by Product Type */}
        <Card>
          <CardHeader>
            <CardTitle>Revenue by Product Type</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              {productTypeData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={productTypeData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={80}
                      paddingAngle={5}
                      dataKey="value"
                      label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    >
                      {productTypeData.map((_, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip 
                      formatter={(value: number) => [`৳${value.toLocaleString()}`, 'Revenue']}
                    />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-muted-foreground">
                  No data available
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Revenue by Payment Method */}
        <Card>
          <CardHeader>
            <CardTitle>Revenue by Payment Method</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              {paymentMethodData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={paymentMethodData} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis type="number" tickFormatter={(value) => `৳${value}`} />
                    <YAxis type="category" dataKey="name" width={80} />
                    <Tooltip 
                      formatter={(value: number) => [`৳${value.toLocaleString()}`, 'Revenue']}
                    />
                    <Bar dataKey="value" fill="#3b82f6" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-muted-foreground">
                  No data available
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Top Selling Products */}
      <Card>
        <CardHeader>
          <CardTitle>Top Selling Products</CardTitle>
        </CardHeader>
        <CardContent>
          {topProducts.length > 0 ? (
            <div className="space-y-4">
              {topProducts.map((product, index) => (
                <div key={product.id} className="flex items-center justify-between p-4 rounded-lg bg-muted/50">
                  <div className="flex items-center gap-4">
                    <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center font-bold text-primary">
                      {index + 1}
                    </div>
                    <div>
                      <p className="font-medium">{product.title}</p>
                      <Badge variant="outline" className="text-xs">
                        {product.type === 'course' ? 'Course' : 'Digital Product'}
                      </Badge>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-bold">৳{product.revenue.toLocaleString()}</p>
                    <p className="text-sm text-muted-foreground">{product.sales} sales</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              No sales data available yet
            </div>
          )}
        </CardContent>
      </Card>

      {/* Monthly Comparison */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              This Month
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-green-500">৳{thisMonthRevenue.toLocaleString()}</p>
            <p className="text-sm text-muted-foreground mt-1">
              {format(thisMonthStart, 'MMMM yyyy')}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              Last Month
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">৳{lastMonthRevenue.toLocaleString()}</p>
            <p className="text-sm text-muted-foreground mt-1">
              {format(lastMonthStart, 'MMMM yyyy')}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Discount Summary */}
      <Card>
        <CardHeader>
          <CardTitle>Discount Summary</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="text-center p-4 rounded-lg bg-muted/50">
              <p className="text-2xl font-bold text-red-500">৳{totalDiscount.toLocaleString()}</p>
              <p className="text-sm text-muted-foreground">Total Discounts Given</p>
            </div>
            <div className="text-center p-4 rounded-lg bg-muted/50">
              <p className="text-2xl font-bold">
                {orders?.filter(o => o.coupon_id).length || 0}
              </p>
              <p className="text-sm text-muted-foreground">Orders with Coupons</p>
            </div>
            <div className="text-center p-4 rounded-lg bg-muted/50">
              <p className="text-2xl font-bold">
                {totalOrders > 0 ? ((orders?.filter(o => o.coupon_id).length || 0) / totalOrders * 100).toFixed(1) : 0}%
              </p>
              <p className="text-sm text-muted-foreground">Coupon Usage Rate</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* AI Insights */}
      <AdminAIInsights
        analyticsType="revenue"
        data={{
          totalRevenue,
          totalOrders,
          averageOrderValue,
          totalDiscount,
          thisMonthRevenue,
          lastMonthRevenue,
          revenueGrowth,
          revenueByProductType: productTypeData,
          revenueByPaymentMethod: paymentMethodData,
          topProducts: topProducts.map(p => ({ title: p.title, revenue: p.revenue, sales: p.sales })),
          couponUsageRate: totalOrders > 0 ? ((orders?.filter(o => o.coupon_id).length || 0) / totalOrders * 100).toFixed(1) : 0,
        }}
      />
    </div>
  );
}
