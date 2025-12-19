import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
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
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { Download, Search, Eye, CheckCircle, XCircle } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { exportToCSV } from '@/lib/export';

interface Order {
  id: string;
  order_number: string;
  customer_name: string | null;
  customer_email: string | null;
  customer_phone: string | null;
  product_type: string;
  product_id: string;
  amount: number;
  currency: string | null;
  payment_method: string | null;
  payment_phone: string | null;
  transaction_id: string | null;
  status: string | null;
  notes: string | null;
  created_at: string | null;
  user_id: string | null;
  product_name?: string;
}

export default function AdminOrders() {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [detailsDialogOpen, setDetailsDialogOpen] = useState(false);
  const [adminNotes, setAdminNotes] = useState('');
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: orders, isLoading } = useQuery({
    queryKey: ['admin-orders'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('orders')
        .select('*')
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      
      // Fetch product names for each order
      const enrichedOrders = await Promise.all(
        (data || []).map(async (order: any) => {
          let productName = order.product_type;
          
          if (order.product_type === 'course') {
            const { data: course } = await supabase
              .from('courses')
              .select('title')
              .eq('id', order.product_id)
              .single();
            productName = course?.title || 'Unknown Course';
          } else if (order.product_type === 'digital') {
            const { data: resource } = await supabase
              .from('digital_resources')
              .select('title')
              .eq('id', order.product_id)
              .single();
            productName = resource?.title || 'Unknown Product';
          }
          
          return { ...order, product_name: productName } as Order;
        })
      );
      
      return enrichedOrders;
    },
  });

  const updateOrderMutation = useMutation({
    mutationFn: async ({ orderId, status, notes }: { orderId: string; status: string; notes?: string }) => {
      const updates: Record<string, unknown> = { status };
      if (notes !== undefined) updates.notes = notes;
      if (status === 'verified') {
        updates.verified_at = new Date().toISOString();
      }
      
      const { error } = await supabase
        .from('orders')
        .update(updates)
        .eq('id', orderId);
      
      if (error) throw error;

      // Get the order details for notification
      const order = orders?.find(o => o.id === orderId);
      if (order?.customer_email) {
        // Send email notification
        try {
          await supabase.functions.invoke('send-notification', {
            body: {
              type: status === 'verified' ? 'payment_verified' : 'payment_rejected',
              to: order.customer_email,
              customerName: order.customer_name || 'Customer',
              productName: order.product_name || order.product_type,
              orderNumber: order.order_number,
            },
          });

          // If verified, send invoice email
          if (status === 'verified') {
            // Generate invoice HTML
            const { data: invoiceData } = await supabase.functions.invoke('generate-invoice-pdf', {
              body: {
                orderNumber: order.order_number,
                customerName: order.customer_name || 'Customer',
                customerEmail: order.customer_email,
                customerPhone: order.customer_phone || '',
                productName: order.product_name || order.product_type,
                productType: order.product_type,
                amount: order.amount,
                currency: order.currency || 'BDT',
                paymentMethod: order.payment_method || 'Mobile Banking',
                transactionId: order.transaction_id || '',
                verifiedAt: new Date().toISOString(),
              },
            });

            // Send invoice email
            if (invoiceData?.invoiceHtml) {
              await supabase.functions.invoke('send-notification', {
                body: {
                  type: 'invoice',
                  to: order.customer_email,
                  customerName: order.customer_name || 'Customer',
                  productName: order.product_name || order.product_type,
                  orderNumber: order.order_number,
                  invoiceHtml: invoiceData.invoiceHtml,
                  amount: order.amount,
                  currency: order.currency || 'BDT',
                  paymentMethod: order.payment_method,
                  transactionId: order.transaction_id,
                },
              });
            }
          }

          // If verified and it's a course, create enrollment with proper payment status
          if (status === 'verified' && order.product_type === 'course' && order.user_id) {
            // Get course info for access duration
            const { data: courseData } = await supabase
              .from('courses')
              .select('title, price, access_duration_months')
              .eq('id', order.product_id)
              .single();

            const accessDurationMonths = (courseData as any)?.access_duration_months || 12;
            const accessExpiresAt = new Date();
            accessExpiresAt.setMonth(accessExpiresAt.getMonth() + accessDurationMonths);

            const { error: enrollError } = await supabase
              .from('enrollments')
              .upsert({
                user_id: order.user_id,
                course_id: order.product_id,
                status: 'active',
                payment_status: 'full',
                amount_paid: order.amount,
                total_amount: courseData?.price || order.amount,
                access_expires_at: accessExpiresAt.toISOString(),
              }, { onConflict: 'user_id,course_id' });
            
            if (!enrollError) {
              // Send course access notification
              await supabase.functions.invoke('send-notification', {
                body: {
                  type: 'course_access',
                  to: order.customer_email,
                  customerName: order.customer_name || 'Customer',
                  productName: order.product_name || order.product_type,
                  courseName: courseData?.title || order.product_name,
                },
              });
            }
          }
        } catch (emailError) {
          console.error('Failed to send notification:', emailError);
        }
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-orders'] });
      toast({ title: 'Order updated successfully' });
      setDetailsDialogOpen(false);
    },
    onError: (error: Error) => {
      toast({ 
        title: 'Failed to update order', 
        description: error.message,
        variant: 'destructive' 
      });
    },
  });

  const filteredOrders = orders?.filter(order => {
    const matchesSearch = 
      order.order_number.toLowerCase().includes(search.toLowerCase()) ||
      order.customer_name?.toLowerCase().includes(search.toLowerCase()) ||
      order.customer_email?.toLowerCase().includes(search.toLowerCase()) ||
      order.transaction_id?.toLowerCase().includes(search.toLowerCase()) ||
      order.product_name?.toLowerCase().includes(search.toLowerCase());
    
    const matchesStatus = statusFilter === 'all' || order.status === statusFilter;
    
    return matchesSearch && matchesStatus;
  }) || [];

  const handleExport = () => {
    const data = filteredOrders.map(order => ({
      'Order Number': order.order_number,
      'Customer Name': order.customer_name || 'N/A',
      'Customer Email': order.customer_email || 'N/A',
      'Customer Phone': order.customer_phone || 'N/A',
      'Product': order.product_name || order.product_type,
      'Product Type': order.product_type,
      'Amount': `${order.currency || 'BDT'} ${order.amount}`,
      'Payment Method': order.payment_method || 'N/A',
      'Transaction ID': order.transaction_id || 'N/A',
      'Status': order.status || 'pending',
      'Date': order.created_at ? new Date(order.created_at).toLocaleDateString() : 'N/A',
    }));
    exportToCSV(data, 'orders');
    toast({ title: 'Orders exported successfully' });
  };

  const getStatusBadge = (status: string | null) => {
    switch (status) {
      case 'verified':
        return <Badge className="bg-green-500">Verified</Badge>;
      case 'rejected':
        return <Badge variant="destructive">Rejected</Badge>;
      case 'pending':
      default:
        return <Badge variant="secondary">Pending</Badge>;
    }
  };

  const openOrderDetails = (order: Order) => {
    setSelectedOrder(order);
    setAdminNotes(order.notes || '');
    setDetailsDialogOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Order Tracking</h2>
          <p className="text-muted-foreground">Manage and verify customer orders</p>
        </div>
        <Button onClick={handleExport} variant="outline">
          <Download className="h-4 w-4 mr-2" />
          Export CSV
        </Button>
      </div>

      <div className="flex items-center gap-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search orders..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10"
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="verified">Verified</SelectItem>
            <SelectItem value="rejected">Rejected</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="border rounded-lg">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Order #</TableHead>
              <TableHead>Customer</TableHead>
              <TableHead>Product</TableHead>
              <TableHead>Amount</TableHead>
              <TableHead>Transaction ID</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Date</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>
                  {Array.from({ length: 8 }).map((_, j) => (
                    <TableCell key={j}><Skeleton className="h-4 w-20" /></TableCell>
                  ))}
                </TableRow>
              ))
            ) : filteredOrders.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                  No orders found
                </TableCell>
              </TableRow>
            ) : (
              filteredOrders.map((order) => (
                <TableRow key={order.id}>
                  <TableCell className="font-mono text-sm">{order.order_number}</TableCell>
                  <TableCell>
                    <div>
                      <div className="font-medium">{order.customer_name || 'N/A'}</div>
                      <div className="text-sm text-muted-foreground">{order.customer_email}</div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div>
                      <div className="font-medium">{order.product_name}</div>
                      <div className="text-xs text-muted-foreground capitalize">{order.product_type}</div>
                    </div>
                  </TableCell>
                  <TableCell>৳{order.amount.toLocaleString()}</TableCell>
                  <TableCell className="font-mono text-sm">{order.transaction_id || '-'}</TableCell>
                  <TableCell>{getStatusBadge(order.status)}</TableCell>
                  <TableCell>
                    {order.created_at ? new Date(order.created_at).toLocaleDateString() : 'N/A'}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => openOrderDetails(order)}
                    >
                      <Eye className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <Dialog open={detailsDialogOpen} onOpenChange={setDetailsDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Order Details - {selectedOrder?.order_number}</DialogTitle>
          </DialogHeader>
          {selectedOrder && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-muted-foreground">Customer Name</span>
                  <p className="font-medium">{selectedOrder.customer_name || 'N/A'}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Customer Email</span>
                  <p className="font-medium">{selectedOrder.customer_email || 'N/A'}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Customer Phone</span>
                  <p className="font-medium">{selectedOrder.customer_phone || 'N/A'}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Payment Method</span>
                  <p className="font-medium">{selectedOrder.payment_method || 'N/A'}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Payment Phone</span>
                  <p className="font-medium">{selectedOrder.payment_phone || 'N/A'}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Transaction ID</span>
                  <p className="font-medium font-mono">{selectedOrder.transaction_id || 'N/A'}</p>
                </div>
                <div className="col-span-2">
                  <span className="text-muted-foreground">Product</span>
                  <p className="font-medium">{selectedOrder.product_name}</p>
                  <p className="text-xs text-muted-foreground capitalize">Type: {selectedOrder.product_type}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Amount</span>
                  <p className="font-medium">৳{selectedOrder.amount.toLocaleString()}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Status</span>
                  <p>{getStatusBadge(selectedOrder.status)}</p>
                </div>
              </div>

              <div>
                <label className="text-sm text-muted-foreground">Admin Notes</label>
                <Textarea
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                  placeholder="Add notes about this order..."
                  rows={3}
                />
              </div>
            </div>
          )}
          <DialogFooter className="gap-2">
            <Button
              variant="destructive"
              onClick={() => {
                if (selectedOrder) {
                  updateOrderMutation.mutate({
                    orderId: selectedOrder.id,
                    status: 'rejected',
                    notes: adminNotes,
                  });
                }
              }}
              disabled={updateOrderMutation.isPending}
            >
              <XCircle className="h-4 w-4 mr-2" />
              Reject
            </Button>
            <Button
              onClick={() => {
                if (selectedOrder) {
                  updateOrderMutation.mutate({
                    orderId: selectedOrder.id,
                    status: 'verified',
                    notes: adminNotes,
                  });
                }
              }}
              disabled={updateOrderMutation.isPending}
            >
              <CheckCircle className="h-4 w-4 mr-2" />
              Verify & Unlock Course
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
