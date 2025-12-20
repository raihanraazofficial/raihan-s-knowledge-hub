import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Layout } from '@/components/layout/Layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Link, Navigate } from 'react-router-dom';
import { useToast } from '@/hooks/use-toast';
import {
  Package,
  Download,
  ShoppingBag,
  Clock,
  CheckCircle,
  FileText,
  Receipt,
  User,
  Loader2,
} from 'lucide-react';
import { format } from 'date-fns';
import { StudentProfileEditor } from '@/components/student/StudentProfileEditor';

interface Order {
  id: string;
  order_number: string;
  amount: number;
  status: string;
  product_type: string;
  product_id: string;
  created_at: string;
  verified_at: string | null;
  customer_name: string | null;
  customer_email: string | null;
  customer_phone: string | null;
  payment_method: string | null;
  transaction_id: string | null;
  payment_phone: string | null;
  discount_amount: number | null;
  shipping_address: string | null;
  billing_address: string | null;
  billing_name: string | null;
  billing_phone: string | null;
  digital_resources?: {
    title: string;
    slug: string;
    resource_type: string;
  };
  courses?: {
    title: string;
    slug: string;
  };
}

export default function CustomerDashboard() {
  const { user, loading: authLoading } = useAuth();
  const { toast } = useToast();
  const [downloadingInvoice, setDownloadingInvoice] = useState<string | null>(null);

  const { data: orders, isLoading } = useQuery({
    queryKey: ['customer-orders', user?.id],
    queryFn: async () => {
      if (!user) return [];
      
      const { data, error } = await supabase
        .from('orders')
        .select(`
          id,
          order_number,
          amount,
          status,
          product_type,
          product_id,
          created_at,
          verified_at,
          customer_name,
          customer_email,
          customer_phone,
          payment_method,
          transaction_id,
          payment_phone,
          discount_amount
        `)
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Enrich with product details
      const enrichedOrders = await Promise.all(
        (data || []).map(async (order) => {
          if (order.product_type === 'digital' || order.product_type === 'product') {
            const { data: product } = await supabase
              .from('digital_resources')
              .select('title, slug, resource_type')
              .eq('id', order.product_id)
              .single();
            return { ...order, digital_resources: product };
          } else if (order.product_type === 'course') {
            const { data: course } = await supabase
              .from('courses')
              .select('title, slug')
              .eq('id', order.product_id)
              .single();
            return { ...order, courses: course };
          }
          return order;
        })
      );

      return enrichedOrders as Order[];
    },
    enabled: !!user,
  });

  // Download invoice function
  const downloadInvoice = async (order: Order) => {
    setDownloadingInvoice(order.id);
    try {
      const productName = order.courses?.title || order.digital_resources?.title || 'Product';
      
      const { data, error } = await supabase.functions.invoke('generate-invoice-pdf', {
        body: {
          orderNumber: order.order_number,
          customerName: order.customer_name || 'Customer',
          customerEmail: order.customer_email || '',
          customerPhone: order.customer_phone || '',
          productName,
          productType: order.product_type,
          amount: order.amount,
          currency: 'BDT',
          paymentMethod: order.payment_method || 'N/A',
          transactionId: order.transaction_id || 'Pending',
          paymentPhone: order.payment_phone,
          orderDate: order.created_at,
          status: order.status === 'verified' ? 'verified' : 'pending',
          verifiedAt: order.verified_at,
          discountAmount: order.discount_amount,
          shippingAddress: order.shipping_address,
          billingAddress: order.billing_address,
          billingName: order.billing_name,
          billingPhone: order.billing_phone,
        },
      });

      if (error) throw error;

      // Open invoice HTML in new window for printing/saving as PDF
      const printWindow = window.open('', '_blank');
      if (printWindow) {
        printWindow.document.write(data.invoiceHtml);
        printWindow.document.close();
        printWindow.focus();
        // Trigger print dialog after a short delay
        setTimeout(() => {
          printWindow.print();
        }, 500);
      }

      toast({
        title: 'Invoice Generated',
        description: 'Print or save the invoice as PDF from the print dialog.',
      });
    } catch (error: any) {
      console.error('Error generating invoice:', error);
      toast({
        title: 'Error',
        description: 'Failed to generate invoice. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setDownloadingInvoice(null);
    }
  };

  if (authLoading) {
    return (
      <Layout>
        <div className="container py-12">
          <Skeleton className="h-8 w-48 mb-8" />
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-40" />
            ))}
          </div>
        </div>
      </Layout>
    );
  }

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  const completedOrders = orders?.filter(o => o.status === 'verified') || [];
  const pendingOrders = orders?.filter(o => o.status === 'pending') || [];
  const digitalPurchases = completedOrders.filter(o => o.product_type === 'digital');

  return (
    <Layout>
      <section className="py-12 bg-gradient-to-b from-background to-muted/20 min-h-screen">
        <div className="container">
          <div className="mb-8">
            <h1 className="text-3xl font-bold mb-2">My Purchases</h1>
            <p className="text-muted-foreground">View your orders and download digital products</p>
          </div>

          {/* Stats Cards */}
          <div className="grid gap-4 md:grid-cols-4 mb-8">
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-4">
                  <div className="p-3 rounded-full bg-primary/10">
                    <ShoppingBag className="h-6 w-6 text-primary" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">{orders?.length || 0}</p>
                    <p className="text-sm text-muted-foreground">Total Orders</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-4">
                  <div className="p-3 rounded-full bg-emerald-500/10">
                    <CheckCircle className="h-6 w-6 text-emerald-500" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">{completedOrders.length}</p>
                    <p className="text-sm text-muted-foreground">Completed</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-4">
                  <div className="p-3 rounded-full bg-amber-500/10">
                    <Clock className="h-6 w-6 text-amber-500" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">{pendingOrders.length}</p>
                    <p className="text-sm text-muted-foreground">Pending</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-4">
                  <div className="p-3 rounded-full bg-purple-500/10">
                    <Package className="h-6 w-6 text-purple-500" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">{digitalPurchases.length}</p>
                    <p className="text-sm text-muted-foreground">Digital Products</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <Tabs defaultValue="purchases" className="space-y-6">
            <TabsList className="flex-wrap">
              <TabsTrigger value="purchases" className="gap-2">
                <Package className="h-4 w-4" />
                My Purchases
              </TabsTrigger>
              <TabsTrigger value="orders" className="gap-2">
                <Receipt className="h-4 w-4" />
                Order History
              </TabsTrigger>
              <TabsTrigger value="coupons" className="gap-2">
                <FileText className="h-4 w-4" />
                My Coupons
              </TabsTrigger>
              <TabsTrigger value="referrals" className="gap-2">
                <User className="h-4 w-4" />
                Referrals
              </TabsTrigger>
              <TabsTrigger value="profile" className="gap-2">
                <User className="h-4 w-4" />
                Profile
              </TabsTrigger>
            </TabsList>

            <TabsContent value="purchases" className="space-y-6">
              <h2 className="text-xl font-semibold">Digital Products</h2>
              
              {digitalPurchases.length > 0 ? (
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {digitalPurchases.map((order) => (
                    <Card key={order.id} className="overflow-hidden">
                      <CardContent className="pt-6">
                        <div className="flex items-start gap-4">
                          <div className="p-3 rounded-full bg-gradient-to-br from-primary to-primary/60">
                            <FileText className="h-6 w-6 text-primary-foreground" />
                          </div>
                          <div className="flex-1">
                            <h3 className="font-semibold">
                              {order.digital_resources?.title || 'Digital Product'}
                            </h3>
                            <Badge variant="secondary" className="mt-1">
                              {order.digital_resources?.resource_type || 'Digital'}
                            </Badge>
                            <p className="text-sm text-muted-foreground mt-2">
                              Purchased: {format(new Date(order.created_at), 'MMM d, yyyy')}
                            </p>
                            <Button size="sm" className="mt-3 w-full">
                              <Download className="h-4 w-4 mr-2" />
                              Download
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : (
                <Card>
                  <CardContent className="py-12 text-center">
                    <Package className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                    <h3 className="text-lg font-semibold mb-2">No purchases yet</h3>
                    <p className="text-muted-foreground mb-4">
                      Browse our digital products to get started
                    </p>
                    <Button asChild>
                      <Link to="/products">Browse Products</Link>
                    </Button>
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            <TabsContent value="orders" className="space-y-6">
              <h2 className="text-xl font-semibold">Order History</h2>
              
              {isLoading ? (
                <div className="space-y-4">
                  {[1, 2, 3].map((i) => (
                    <Skeleton key={i} className="h-20" />
                  ))}
                </div>
              ) : orders && orders.length > 0 ? (
                <div className="space-y-4">
                  {orders.map((order) => {
                    const productName = order.courses?.title || order.digital_resources?.title || 'Product';
                    return (
                      <Card key={order.id}>
                        <CardContent className="py-4">
                          <div className="flex items-center justify-between flex-wrap gap-4">
                            <div className="flex items-center gap-4">
                              <div className="p-2 rounded-full bg-muted">
                                {order.product_type === 'course' ? (
                                  <FileText className="h-5 w-5 text-muted-foreground" />
                                ) : (
                                  <Package className="h-5 w-5 text-muted-foreground" />
                                )}
                              </div>
                              <div>
                                <p className="font-medium">Order #{order.order_number}</p>
                                <p className="text-sm text-muted-foreground">
                                  {productName}
                                </p>
                                <p className="text-xs text-muted-foreground">
                                  {format(new Date(order.created_at), 'MMM d, yyyy h:mm a')}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-4">
                              <div className="text-right">
                                <p className="font-semibold">৳{order.amount.toLocaleString()}</p>
                                <Badge 
                                  variant={order.status === 'verified' ? 'default' : 'secondary'}
                                  className={order.status === 'verified' ? 'bg-emerald-500' : 'bg-amber-500'}
                                >
                                  {order.status === 'verified' ? 'Payment Completed & Verified' : 'Pending Payment'}
                                </Badge>
                              </div>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => downloadInvoice(order)}
                                disabled={downloadingInvoice === order.id}
                              >
                                {downloadingInvoice === order.id ? (
                                  <Loader2 className="h-4 w-4 animate-spin" />
                                ) : (
                                  <>
                                    <Download className="h-4 w-4 mr-1" />
                                    Invoice
                                  </>
                                )}
                              </Button>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              ) : (
                <Card>
                  <CardContent className="py-12 text-center">
                    <Receipt className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                    <h3 className="text-lg font-semibold mb-2">No orders yet</h3>
                    <p className="text-muted-foreground">Your order history will appear here</p>
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            <TabsContent value="coupons">
              <Card>
                <CardContent className="py-12 text-center">
                  <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-semibold mb-2">Manage Your Coupons</h3>
                  <p className="text-muted-foreground mb-4">
                    View saved coupons, discover new deals, and share with friends
                  </p>
                  <Button asChild>
                    <Link to="/my-coupons">Go to My Coupons</Link>
                  </Button>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="referrals">
              <Card>
                <CardContent className="py-12 text-center">
                  <User className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-semibold mb-2">Referral Program</h3>
                  <p className="text-muted-foreground mb-4">
                    Invite friends and earn rewards when they make a purchase!
                  </p>
                  <Button asChild>
                    <Link to="/referrals">Go to Referrals</Link>
                  </Button>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="profile">
              <StudentProfileEditor />
            </TabsContent>
          </Tabs>
        </div>
      </section>
    </Layout>
  );
}
