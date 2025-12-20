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
import { Download, Search, Eye, CheckCircle, XCircle, Truck, Package, MapPin, Trash2, RotateCcw, RefreshCw } from 'lucide-react';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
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
  is_physical_product?: boolean;
  shipment_status?: string;
  courier_name?: string;
  tracking_number?: string;
  shipping_address?: string;
  shipment_notes?: string;
  shipped_at?: string;
  delivered_at?: string;
  billing_address?: string;
  billing_name?: string;
  billing_phone?: string;
  is_replacement?: boolean;
  replaced_at?: string;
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
          } else if (order.product_type === 'digital' || order.product_type === 'product') {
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
                shippingAddress: order.shipping_address,
                billingAddress: order.billing_address,
                billingName: order.billing_name,
                billingPhone: order.billing_phone,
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

          // If verified and it's a product, update sales data
          if (status === 'verified' && (order.product_type === 'product' || order.product_type === 'digital')) {
            // Update sales_count in digital_resources
            const { data: productData } = await supabase
              .from('digital_resources')
              .select('sales_count, stock_quantity, is_physical, download_url')
              .eq('id', order.product_id)
              .single();

            if (productData) {
              const updateData: Record<string, unknown> = {
                sales_count: (productData.sales_count || 0) + 1,
              };
              
              // Reduce stock for physical products
              if (productData.is_physical && productData.stock_quantity !== null) {
                updateData.stock_quantity = Math.max(0, (productData.stock_quantity || 0) - 1);
              }

              await supabase
                .from('digital_resources')
                .update(updateData)
                .eq('id', order.product_id);

              // Add product_sales record
              await supabase.from('product_sales').insert({
                product_id: order.product_id,
                order_id: order.id,
                quantity: 1,
                unit_price: order.amount,
                total_price: order.amount,
                customer_name: order.customer_name,
                customer_email: order.customer_email,
              });

              // Add inventory log for physical products
              if (productData.is_physical) {
                await supabase.from('inventory_logs').insert({
                  product_id: order.product_id,
                  change_type: 'sale',
                  quantity_change: -1,
                  previous_quantity: productData.stock_quantity || 0,
                  new_quantity: Math.max(0, (productData.stock_quantity || 0) - 1),
                  notes: `Order ${order.order_number}`,
                });
              }

              // Send digital product access email for non-physical products
              if (!productData.is_physical && order.customer_email) {
                await supabase.functions.invoke('send-notification', {
                  body: {
                    type: 'digital_product_access',
                    to: order.customer_email,
                    customerName: order.customer_name || 'Customer',
                    productName: order.product_name || order.product_type,
                    orderNumber: order.order_number,
                    downloadUrl: productData.download_url || null,
                  },
                });
              }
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

  const deleteOrderMutation = useMutation({
    mutationFn: async (orderId: string) => {
      const { error } = await supabase
        .from('orders')
        .delete()
        .eq('id', orderId);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-orders'] });
      toast({ title: 'Order deleted successfully' });
      setDetailsDialogOpen(false);
    },
    onError: (error: any) => {
      toast({
        title: 'Error deleting order',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  const returnProductMutation = useMutation({
    mutationFn: async (order: Order) => {
      // Only for verified physical product orders
      if (order.status !== 'verified' || !order.is_physical_product) {
        throw new Error('Can only return verified physical products');
      }

      // 1. Update order status to returned
      await supabase
        .from('orders')
        .update({ 
          status: 'returned',
          shipment_status: 'returned',
        })
        .eq('id', order.id);

      // 2. Get product data and restore stock
      const { data: productData } = await supabase
        .from('digital_resources')
        .select('stock_quantity, sales_count')
        .eq('id', order.product_id)
        .single();

      if (productData) {
        await supabase
          .from('digital_resources')
          .update({
            stock_quantity: (productData.stock_quantity || 0) + 1,
            sales_count: Math.max(0, (productData.sales_count || 0) - 1),
          })
          .eq('id', order.product_id);

        // 3. Add inventory log
        await supabase.from('inventory_logs').insert({
          product_id: order.product_id,
          change_type: 'return',
          quantity_change: 1,
          previous_quantity: productData.stock_quantity || 0,
          new_quantity: (productData.stock_quantity || 0) + 1,
          notes: `Return for order ${order.order_number}`,
        });
      }

      // 4. Send return notification email
      if (order.customer_email) {
        try {
          await supabase.functions.invoke('send-notification', {
            body: {
              type: 'order_returned',
              to: order.customer_email,
              customerName: order.customer_name || 'Customer',
              productName: order.product_name || 'Product',
              orderNumber: order.order_number,
            },
          });
        } catch (e) {
          console.error('Failed to send return email:', e);
        }
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-orders'] });
      toast({ title: 'Product returned successfully', description: 'Stock and sales have been updated.' });
      setDetailsDialogOpen(false);
    },
    onError: (error: any) => {
      toast({
        title: 'Return failed',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  const replaceProductMutation = useMutation({
    mutationFn: async (order: Order) => {
      // Only for returned physical product orders
      if (order.status !== 'returned' || !order.is_physical_product) {
        throw new Error('Can only replace returned physical products');
      }

      // 1. Get product data and reduce stock for replacement
      const { data: productData } = await supabase
        .from('digital_resources')
        .select('stock_quantity, title')
        .eq('id', order.product_id)
        .single();

      if (!productData || (productData.stock_quantity || 0) < 1) {
        throw new Error('Product out of stock, cannot process replacement');
      }

      // 2. Update order status back to verified with fresh shipment details and mark as replacement
      await supabase
        .from('orders')
        .update({ 
          status: 'verified',
          shipment_status: 'processing',
          shipped_at: null,
          delivered_at: null,
          tracking_number: null,
          courier_name: null,
          shipment_notes: `Replacement for returned order. Original return processed.`,
          is_replacement: true,
          replaced_at: new Date().toISOString(),
        })
        .eq('id', order.id);

      // 3. Reduce stock for replacement
      await supabase
        .from('digital_resources')
        .update({
          stock_quantity: (productData.stock_quantity || 0) - 1,
        })
        .eq('id', order.product_id);

      // 4. Add inventory log for replacement
      await supabase.from('inventory_logs').insert({
        product_id: order.product_id,
        change_type: 'replacement',
        quantity_change: -1,
        previous_quantity: productData.stock_quantity || 0,
        new_quantity: (productData.stock_quantity || 0) - 1,
        notes: `Replacement for order ${order.order_number}`,
      });

      // 5. Add shipment tracking entry
      await supabase.from('shipment_tracking').insert({
        order_id: order.id,
        status: 'processing',
        notes: 'Replacement product being processed',
      });

      // 6. Send replacement notification email
      if (order.customer_email) {
        try {
          await supabase.functions.invoke('send-notification', {
            body: {
              type: 'order_replacement',
              to: order.customer_email,
              customerName: order.customer_name || 'Customer',
              productName: order.product_name || productData.title || 'Product',
              orderNumber: order.order_number,
            },
          });
        } catch (e) {
          console.error('Failed to send replacement email:', e);
        }
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-orders'] });
      toast({ title: 'Replacement processed', description: 'Order is now ready for re-shipment.' });
      setDetailsDialogOpen(false);
    },
    onError: (error: any) => {
      toast({
        title: 'Replacement failed',
        description: error.message,
        variant: 'destructive',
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
      case 'returned':
        return <Badge className="bg-amber-500">Returned</Badge>;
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
            <SelectItem value="returned">Returned</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="border rounded-lg overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Order #</TableHead>
              <TableHead>Customer</TableHead>
              <TableHead>Product</TableHead>
              <TableHead>Amount</TableHead>
              <TableHead>Transaction ID</TableHead>
              <TableHead>Payment Status</TableHead>
              <TableHead>Shipment</TableHead>
              <TableHead>Date</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>
                  {Array.from({ length: 9 }).map((_, j) => (
                    <TableCell key={j}><Skeleton className="h-4 w-20" /></TableCell>
                  ))}
                </TableRow>
              ))
            ) : filteredOrders.length === 0 ? (
              <TableRow>
                <TableCell colSpan={9} className="text-center py-8 text-muted-foreground">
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
                      <div className="text-xs text-muted-foreground capitalize flex items-center gap-1">
                        {order.product_type}
                        {order.is_physical_product && (
                          <Badge variant="outline" className="text-xs px-1 py-0">
                            <Package className="h-3 w-3 mr-1" />
                            Physical
                          </Badge>
                        )}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>৳{order.amount.toLocaleString()}</TableCell>
                  <TableCell className="font-mono text-sm">{order.transaction_id || '-'}</TableCell>
                  <TableCell>{getStatusBadge(order.status)}</TableCell>
                  <TableCell>
                    {order.is_physical_product ? (
                      <Badge 
                        variant={order.shipment_status === 'delivered' ? 'default' : 'outline'}
                        className={
                          order.shipment_status === 'delivered' ? 'bg-emerald-500' :
                          order.shipment_status === 'shipped' || order.shipment_status === 'in_transit' ? 'border-blue-500 text-blue-500' :
                          order.shipment_status === 'processing' ? 'border-amber-500 text-amber-500' :
                          ''
                        }
                      >
                        <Truck className="h-3 w-3 mr-1" />
                        {order.shipment_status === 'pending' && 'Pending'}
                        {order.shipment_status === 'processing' && 'Processing'}
                        {order.shipment_status === 'shipped' && 'Shipped'}
                        {order.shipment_status === 'in_transit' && 'In Transit'}
                        {order.shipment_status === 'delivered' && 'Delivered'}
                        {!order.shipment_status && 'Pending'}
                      </Badge>
                    ) : (
                      <span className="text-muted-foreground text-xs">Digital</span>
                    )}
                  </TableCell>
                  <TableCell>
                    {order.created_at ? new Date(order.created_at).toLocaleDateString() : 'N/A'}
                  </TableCell>
                  <TableCell className="text-right space-x-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => openOrderDetails(order)}
                    >
                      <Eye className="h-4 w-4" />
                    </Button>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive">
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Delete Order?</AlertDialogTitle>
                          <AlertDialogDescription>
                            Are you sure you want to delete order {order.order_number}? This action cannot be undone.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                            onClick={() => deleteOrderMutation.mutate(order.id)}
                          >
                            Delete
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <Dialog open={detailsDialogOpen} onOpenChange={setDetailsDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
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

              {/* Shipment Tracking Section for Physical Products */}
              {selectedOrder.is_physical_product && selectedOrder.status === 'verified' && (
                <div className="border rounded-lg p-4 space-y-4 bg-muted/30">
                  <h4 className="font-semibold flex items-center gap-2">
                    <Truck className="h-4 w-4" />
                    Shipment Tracking
                  </h4>
                  
                  {/* Shipment Status Timeline */}
                  <div className="flex items-center justify-between">
                    {['pending', 'processing', 'shipped', 'in_transit', 'delivered'].map((step, idx) => {
                      const currentIdx = ['pending', 'processing', 'shipped', 'in_transit', 'delivered'].indexOf(selectedOrder.shipment_status || 'pending');
                      const isActive = idx <= currentIdx;
                      const labels = ['Order Received', 'Processing', 'Shipped', 'In Transit', 'Delivered'];
                      return (
                        <div key={step} className="flex flex-col items-center flex-1">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center ${isActive ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}>
                            {idx === 0 && <Package className="h-4 w-4" />}
                            {idx === 1 && <Package className="h-4 w-4" />}
                            {idx === 2 && <Truck className="h-4 w-4" />}
                            {idx === 3 && <MapPin className="h-4 w-4" />}
                            {idx === 4 && <CheckCircle className="h-4 w-4" />}
                          </div>
                          <span className={`text-xs mt-1 ${isActive ? 'font-medium' : 'text-muted-foreground'}`}>{labels[idx]}</span>
                        </div>
                      );
                    })}
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-sm text-muted-foreground">Shipment Status</label>
                      <Select
                        value={selectedOrder.shipment_status || 'pending'}
                        onValueChange={async (value) => {
                          const updates: Record<string, unknown> = { shipment_status: value };
                          if (value === 'shipped') updates.shipped_at = new Date().toISOString();
                          if (value === 'delivered') updates.delivered_at = new Date().toISOString();
                          
                          await supabase.from('orders').update(updates).eq('id', selectedOrder.id);
                          
                          // Log tracking update
                          await supabase.from('shipment_tracking').insert({
                            order_id: selectedOrder.id,
                            status: value,
                            notes: `Status updated to ${value}`,
                          });

                          // Send email notification for status change
                          if (selectedOrder.customer_email && value !== 'pending') {
                            const notificationType = value === 'processing' ? 'shipment_processing' :
                                                     value === 'shipped' ? 'shipment_shipped' :
                                                     value === 'in_transit' ? 'shipment_in_transit' :
                                                     value === 'delivered' ? 'shipment_delivered' : null;
                            
                            if (notificationType) {
                              try {
                                await supabase.functions.invoke('send-notification', {
                                  body: {
                                    type: notificationType,
                                    to: selectedOrder.customer_email,
                                    customerName: selectedOrder.customer_name || 'Customer',
                                    productName: selectedOrder.product_name || 'Product',
                                    orderNumber: selectedOrder.order_number,
                                    trackingNumber: selectedOrder.tracking_number,
                                    courierName: selectedOrder.courier_name,
                                    shippingAddress: selectedOrder.shipping_address,
                                  },
                                });
                                toast({ title: 'Shipment status updated & email sent' });
                              } catch (emailError) {
                                console.error('Failed to send email:', emailError);
                                toast({ title: 'Status updated (email failed)', variant: 'destructive' });
                              }
                            }
                          } else {
                            toast({ title: 'Shipment status updated' });
                          }
                          
                          queryClient.invalidateQueries({ queryKey: ['admin-orders'] });
                        }}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="pending">Order Received</SelectItem>
                          <SelectItem value="processing">Processing</SelectItem>
                          <SelectItem value="shipped">Handed to Courier</SelectItem>
                          <SelectItem value="in_transit">In Transit</SelectItem>
                          <SelectItem value="delivered">Delivered</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm text-muted-foreground">Courier Name</label>
                      <Input
                        value={selectedOrder.courier_name || ''}
                        onChange={async (e) => {
                          await supabase.from('orders').update({ courier_name: e.target.value }).eq('id', selectedOrder.id);
                        }}
                        onBlur={() => queryClient.invalidateQueries({ queryKey: ['admin-orders'] })}
                        placeholder="e.g., Pathao, Redx, Steadfast"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm text-muted-foreground">Tracking Number</label>
                      <Input
                        value={selectedOrder.tracking_number || ''}
                        onChange={async (e) => {
                          await supabase.from('orders').update({ tracking_number: e.target.value }).eq('id', selectedOrder.id);
                        }}
                        onBlur={() => queryClient.invalidateQueries({ queryKey: ['admin-orders'] })}
                        placeholder="Courier tracking ID"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm text-muted-foreground">Shipping Address</label>
                      <Input
                        value={selectedOrder.shipping_address || ''}
                        onChange={async (e) => {
                          await supabase.from('orders').update({ shipping_address: e.target.value }).eq('id', selectedOrder.id);
                        }}
                        onBlur={() => queryClient.invalidateQueries({ queryKey: ['admin-orders'] })}
                        placeholder="Delivery address"
                      />
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <label className="text-sm text-muted-foreground">Shipment Notes / Location Update</label>
                    <Textarea
                      value={selectedOrder.shipment_notes || ''}
                      onChange={async (e) => {
                        await supabase.from('orders').update({ shipment_notes: e.target.value }).eq('id', selectedOrder.id);
                      }}
                      onBlur={() => queryClient.invalidateQueries({ queryKey: ['admin-orders'] })}
                      placeholder="e.g., Package at Dhaka hub, Out for delivery..."
                      rows={2}
                    />
                  </div>

                  {(selectedOrder.shipped_at || selectedOrder.delivered_at) && (
                    <div className="flex gap-4 text-sm">
                      {selectedOrder.shipped_at && (
                        <div>
                          <span className="text-muted-foreground">Shipped:</span>{' '}
                          <span className="font-medium">{new Date(selectedOrder.shipped_at).toLocaleString()}</span>
                        </div>
                      )}
                      {selectedOrder.delivered_at && (
                        <div>
                          <span className="text-muted-foreground">Delivered:</span>{' '}
                          <span className="font-medium text-emerald-600">{new Date(selectedOrder.delivered_at).toLocaleString()}</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* For returned orders that need replacement - show full shipment flow */}
              {selectedOrder.is_physical_product && selectedOrder.status === 'returned' && (
                <div className="border rounded-lg p-4 space-y-4 bg-amber-500/10 border-amber-500">
                  <h4 className="font-semibold flex items-center gap-2 text-amber-600">
                    <RotateCcw className="h-4 w-4" />
                    Product Returned
                  </h4>
                  <p className="text-sm text-muted-foreground">
                    This product has been returned. Stock has been restored. You can send a replacement product to the customer.
                  </p>
                  <div className="flex items-center justify-between">
                    {['pending', 'processing', 'shipped', 'in_transit', 'delivered', 'returned'].map((step, idx) => {
                      const isReturned = step === 'returned';
                      const labels = ['Ordered', 'Processed', 'Shipped', 'Transit', 'Delivered', 'Returned'];
                      return (
                        <div key={step} className="flex flex-col items-center flex-1">
                          <div className={`w-7 h-7 rounded-full flex items-center justify-center ${isReturned ? 'bg-amber-500 text-white' : 'bg-muted'}`}>
                            {idx === 5 && <RotateCcw className="h-3 w-3" />}
                            {idx < 5 && <CheckCircle className="h-3 w-3" />}
                          </div>
                          <span className={`text-[10px] mt-1 ${isReturned ? 'font-bold text-amber-600' : 'text-muted-foreground'}`}>{labels[idx]}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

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
            {selectedOrder?.status === 'pending' && (
              <>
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
                  Verify & Approve
                </Button>
              </>
            )}
            {selectedOrder?.status === 'verified' && selectedOrder?.is_physical_product && (
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="outline" className="border-amber-500 text-amber-600 hover:bg-amber-50">
                    <RotateCcw className="h-4 w-4 mr-2" />
                    Process Return
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Process Product Return?</AlertDialogTitle>
                    <AlertDialogDescription>
                      This will mark order {selectedOrder?.order_number} as returned, restore stock (+1), and decrease sales count (-1). An email notification will be sent to the customer.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction
                      className="bg-amber-500 text-white hover:bg-amber-600"
                      onClick={() => selectedOrder && returnProductMutation.mutate(selectedOrder)}
                    >
                      <RotateCcw className="h-4 w-4 mr-2" />
                      Confirm Return
                    </AlertDialogAction>
                  </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
            )}
            {selectedOrder?.status === 'returned' && selectedOrder?.is_physical_product && (
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="outline" className="border-blue-500 text-blue-600 hover:bg-blue-50">
                    <RefreshCw className="h-4 w-4 mr-2" />
                    Send Replacement
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Send Replacement Product?</AlertDialogTitle>
                    <AlertDialogDescription>
                      This will process a replacement for order {selectedOrder?.order_number}. Stock will be reduced by 1 and shipment status reset to "Processing". The customer will receive an email notification.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction
                      className="bg-blue-500 text-white hover:bg-blue-600"
                      onClick={() => selectedOrder && replaceProductMutation.mutate(selectedOrder)}
                    >
                      <RefreshCw className="h-4 w-4 mr-2" />
                      Confirm Replacement
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            )}
            {selectedOrder?.status !== 'pending' && (
              <Button variant="outline" onClick={() => setDetailsDialogOpen(false)}>
                Close
              </Button>
            )}
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="destructive" size="sm">
                  <Trash2 className="h-4 w-4 mr-2" />
                  Delete Order
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete Order?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Are you sure you want to delete order {selectedOrder?.order_number}? This action cannot be undone.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                    onClick={() => selectedOrder && deleteOrderMutation.mutate(selectedOrder.id)}
                  >
                    Delete
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
