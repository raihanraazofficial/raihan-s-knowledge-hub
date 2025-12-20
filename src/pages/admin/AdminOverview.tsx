import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Users, ShoppingCart, BookOpen, DollarSign, TrendingUp, TrendingDown } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { AdminAIInsights } from '@/components/ai/AdminAIInsights';

export default function AdminOverview() {
  const { data: stats, isLoading } = useQuery({
    queryKey: ['admin-overview-stats'],
    queryFn: async () => {
      const [usersRes, ordersRes, coursesRes, enrollmentsRes] = await Promise.all([
        supabase.from('profiles').select('id', { count: 'exact', head: true }),
        supabase.from('orders').select('id, amount, status, created_at'),
        supabase.from('courses').select('id', { count: 'exact', head: true }),
        supabase.from('enrollments').select('id', { count: 'exact', head: true }),
      ]);

      const orders = ordersRes.data || [];
      const totalRevenue = orders
        .filter(o => o.status === 'verified')
        .reduce((sum, o) => sum + Number(o.amount), 0);
      
      const pendingOrders = orders.filter(o => o.status === 'pending').length;

      // Calculate this month's stats
      const now = new Date();
      const thisMonth = orders.filter(o => {
        const orderDate = new Date(o.created_at);
        return orderDate.getMonth() === now.getMonth() && 
               orderDate.getFullYear() === now.getFullYear();
      });
      const thisMonthRevenue = thisMonth
        .filter(o => o.status === 'verified')
        .reduce((sum, o) => sum + Number(o.amount), 0);

      return {
        totalUsers: usersRes.count || 0,
        totalOrders: orders.length,
        pendingOrders,
        totalCourses: coursesRes.count || 0,
        totalEnrollments: enrollmentsRes.count || 0,
        totalRevenue,
        thisMonthRevenue,
      };
    },
  });

  const statCards = [
    {
      title: 'Total Users',
      value: stats?.totalUsers || 0,
      icon: Users,
      change: '+12%',
      trend: 'up',
    },
    {
      title: 'Total Revenue',
      value: `৳${(stats?.totalRevenue || 0).toLocaleString()}`,
      icon: DollarSign,
      change: '+8%',
      trend: 'up',
    },
    {
      title: 'Total Orders',
      value: stats?.totalOrders || 0,
      icon: ShoppingCart,
      subtext: `${stats?.pendingOrders || 0} pending`,
    },
    {
      title: 'Enrollments',
      value: stats?.totalEnrollments || 0,
      icon: BookOpen,
      change: '+5%',
      trend: 'up',
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Overview</h2>
        <p className="text-muted-foreground">Welcome to your admin dashboard</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {statCards.map((stat) => (
          <Card key={stat.title}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{stat.title}</CardTitle>
              <stat.icon className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <Skeleton className="h-8 w-24" />
              ) : (
                <>
                  <div className="text-2xl font-bold">{stat.value}</div>
                  {stat.change && (
                    <p className={`text-xs flex items-center gap-1 ${
                      stat.trend === 'up' ? 'text-green-600' : 'text-red-600'
                    }`}>
                      {stat.trend === 'up' ? (
                        <TrendingUp className="h-3 w-3" />
                      ) : (
                        <TrendingDown className="h-3 w-3" />
                      )}
                      {stat.change} from last month
                    </p>
                  )}
                  {stat.subtext && (
                    <p className="text-xs text-muted-foreground">{stat.subtext}</p>
                  )}
                </>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>This Month's Revenue</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-12 w-32" />
            ) : (
              <div className="text-3xl font-bold text-primary">
                ৳{(stats?.thisMonthRevenue || 0).toLocaleString()}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Active Courses</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-12 w-32" />
            ) : (
              <div className="text-3xl font-bold text-primary">
                {stats?.totalCourses || 0}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* AI Insights */}
      {stats && (
        <AdminAIInsights
          analyticsType="overview"
          data={{
            totalUsers: stats.totalUsers,
            totalRevenue: stats.totalRevenue,
            thisMonthRevenue: stats.thisMonthRevenue,
            totalOrders: stats.totalOrders,
            pendingOrders: stats.pendingOrders,
            totalEnrollments: stats.totalEnrollments,
            totalCourses: stats.totalCourses,
          }}
        />
      )}
    </div>
  );
}
