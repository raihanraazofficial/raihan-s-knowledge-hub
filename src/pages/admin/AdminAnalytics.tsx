import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { QuizAnalytics } from '@/components/quiz/QuizAnalytics';
import { StudentProgressTracking } from '@/components/admin/StudentProgressTracking';
import { Skeleton } from '@/components/ui/skeleton';
import { AdminAIInsights } from '@/components/ai/AdminAIInsights';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
} from 'recharts';

const COLORS = ['hsl(var(--primary))', 'hsl(var(--secondary))', 'hsl(var(--accent))', 'hsl(var(--muted))'];

export default function AdminAnalytics() {
  const { data: analyticsData, isLoading } = useQuery({
    queryKey: ['admin-analytics'],
    queryFn: async () => {
      const [ordersRes, enrollmentsRes, usersRes] = await Promise.all([
        supabase.from('orders').select('amount, status, created_at, product_type'),
        supabase.from('enrollments').select('enrolled_at, status'),
        supabase.from('profiles').select('created_at'),
      ]);

      const orders = ordersRes.data || [];
      const enrollments = enrollmentsRes.data || [];
      const users = usersRes.data || [];

      // Monthly revenue data
      const monthlyRevenue = getMonthlyData(
        orders.filter(o => o.status === 'verified'),
        'created_at',
        (items) => items.reduce((sum, o) => sum + Number(o.amount), 0)
      );

      // Monthly enrollments
      const monthlyEnrollments = getMonthlyData(
        enrollments,
        'enrolled_at',
        (items) => items.length
      );

      // Monthly user growth
      const monthlyUsers = getMonthlyData(
        users,
        'created_at',
        (items) => items.length
      );

      // Order status distribution
      const ordersByStatus = [
        { name: 'Verified', value: orders.filter(o => o.status === 'verified').length },
        { name: 'Pending', value: orders.filter(o => o.status === 'pending').length },
        { name: 'Rejected', value: orders.filter(o => o.status === 'rejected').length },
      ];

      // Revenue by product type
      const revenueByType = orders
        .filter(o => o.status === 'verified')
        .reduce((acc, order) => {
          const type = order.product_type || 'other';
          acc[type] = (acc[type] || 0) + Number(order.amount);
          return acc;
        }, {} as Record<string, number>);

      const revenueByTypeData = Object.entries(revenueByType).map(([name, value]) => ({
        name: name.charAt(0).toUpperCase() + name.slice(1),
        value,
      }));

      return {
        monthlyRevenue,
        monthlyEnrollments,
        monthlyUsers,
        ordersByStatus,
        revenueByTypeData,
      };
    },
  });

  function getMonthlyData<T>(
    data: T[],
    dateField: keyof T,
    aggregator: (items: T[]) => number
  ) {
    const months: Record<string, T[]> = {};
    const now = new Date();
    
    // Initialize last 6 months
    for (let i = 5; i >= 0; i--) {
      const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = date.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
      months[key] = [];
    }

    // Populate data
    data.forEach(item => {
      const dateValue = item[dateField];
      if (dateValue) {
        const date = new Date(dateValue as string);
        const key = date.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
        if (months[key]) {
          months[key].push(item);
        }
      }
    });

    return Object.entries(months).map(([month, items]) => ({
      month,
      value: aggregator(items),
    }));
  }

  const chartConfig = {
    value: {
      label: 'Value',
      color: 'hsl(var(--primary))',
    },
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Analytics</h2>
        <p className="text-muted-foreground">Track your business performance</p>
      </div>

      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="students">Student Progress</TabsTrigger>
          <TabsTrigger value="quizzes">Quiz Performance</TabsTrigger>
        </TabsList>

        <TabsContent value="overview">
          {/* AI Insights for Overview */}
          {analyticsData && (
            <AdminAIInsights
              analyticsType="revenue"
              data={{
                monthlyRevenue: analyticsData.monthlyRevenue,
                monthlyEnrollments: analyticsData.monthlyEnrollments,
                monthlyUsers: analyticsData.monthlyUsers,
                ordersByStatus: analyticsData.ordersByStatus,
                revenueByType: analyticsData.revenueByTypeData,
              }}
              className="mb-6"
            />
          )}
          
          <div className="grid gap-6 md:grid-cols-2">
        {/* Revenue Chart */}
        <Card>
          <CardHeader>
            <CardTitle>Monthly Revenue</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-[300px] w-full" />
            ) : (
              <ChartContainer config={chartConfig} className="h-[300px]">
                <BarChart data={analyticsData?.monthlyRevenue}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis dataKey="month" className="text-xs" />
                  <YAxis className="text-xs" />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Bar 
                    dataKey="value" 
                    fill="hsl(var(--primary))" 
                    radius={[4, 4, 0, 0]}
                    name="Revenue (৳)"
                  />
                </BarChart>
              </ChartContainer>
            )}
          </CardContent>
        </Card>

        {/* User Growth Chart */}
        <Card>
          <CardHeader>
            <CardTitle>User Growth</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-[300px] w-full" />
            ) : (
              <ChartContainer config={chartConfig} className="h-[300px]">
                <LineChart data={analyticsData?.monthlyUsers}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis dataKey="month" className="text-xs" />
                  <YAxis className="text-xs" />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Line 
                    type="monotone" 
                    dataKey="value" 
                    stroke="hsl(var(--primary))" 
                    strokeWidth={2}
                    dot={{ fill: 'hsl(var(--primary))' }}
                    name="New Users"
                  />
                </LineChart>
              </ChartContainer>
            )}
          </CardContent>
        </Card>

        {/* Enrollments Chart */}
        <Card>
          <CardHeader>
            <CardTitle>Monthly Enrollments</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-[300px] w-full" />
            ) : (
              <ChartContainer config={chartConfig} className="h-[300px]">
                <BarChart data={analyticsData?.monthlyEnrollments}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis dataKey="month" className="text-xs" />
                  <YAxis className="text-xs" />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Bar 
                    dataKey="value" 
                    fill="hsl(var(--secondary))" 
                    radius={[4, 4, 0, 0]}
                    name="Enrollments"
                  />
                </BarChart>
              </ChartContainer>
            )}
          </CardContent>
        </Card>

        {/* Order Status Distribution */}
        <Card>
          <CardHeader>
            <CardTitle>Order Status Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-[300px] w-full" />
            ) : (
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={analyticsData?.ordersByStatus}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={100}
                      paddingAngle={5}
                      dataKey="value"
                      label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    >
                      {analyticsData?.ordersByStatus.map((_, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <ChartTooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Revenue by Product Type */}
        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle>Revenue by Product Type</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-[300px] w-full" />
            ) : (
              <ChartContainer config={chartConfig} className="h-[300px]">
                <BarChart data={analyticsData?.revenueByTypeData} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis type="number" className="text-xs" />
                  <YAxis dataKey="name" type="category" className="text-xs" width={80} />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Bar 
                    dataKey="value" 
                    fill="hsl(var(--primary))" 
                    radius={[0, 4, 4, 0]}
                    name="Revenue (৳)"
                  />
                </BarChart>
              </ChartContainer>
            )}
          </CardContent>
        </Card>
        </div>
        </TabsContent>

        <TabsContent value="students">
          <StudentProgressTracking />
        </TabsContent>

        <TabsContent value="quizzes">
          <QuizAnalytics />
        </TabsContent>
      </Tabs>
    </div>
  );
}
