import { useState, useEffect, useCallback } from 'react';
import { useParams, useSearchParams, Link, useNavigate } from 'react-router-dom';
import { Layout } from '@/components/layout/Layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Loader2, Smartphone, CreditCard, CheckCircle, Tag, X, MessageCircle, Download, FileText, Truck } from 'lucide-react';
import { DeliveryLocationSelector } from '@/components/checkout/DeliveryLocationSelector';

interface Coupon {
  id: string;
  code: string;
  discount_type: string;
  discount_value: number;
  min_purchase: number | null;
  max_uses: number | null;
  used_count: number | null;
  valid_from: string | null;
  valid_until: string | null;
  is_active: boolean | null;
  applicable_courses: string[] | null;
}

interface DeliveryLocation {
  zoneType: 'inside_dhaka' | 'outside_dhaka';
  area?: string;
  division?: string;
  district?: string;
  upazila?: string;
  fullAddress: string;
}

export default function Checkout() {
  const { productType, productId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [invoiceLoading, setInvoiceLoading] = useState(false);
  const [orderComplete, setOrderComplete] = useState(false);
  const [orderNumber, setOrderNumber] = useState('');
  const [orderDate, setOrderDate] = useState('');

  const [paymentMethod, setPaymentMethod] = useState('bkash');
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [transactionId, setTransactionId] = useState('');
  const [paymentPhone, setPaymentPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [shippingAddress, setShippingAddress] = useState('');
  const [billingAddress, setBillingAddress] = useState('');
  const [sameAsShipping, setSameAsShipping] = useState(true);
  
  // Delivery location state
  const [deliveryLocation, setDeliveryLocation] = useState<DeliveryLocation | null>(null);
  const [selectedCourierId, setSelectedCourierId] = useState<string>('');
  const [selectedCourierName, setSelectedCourierName] = useState<string>('');
  const [deliveryCharge, setDeliveryCharge] = useState(0);
  
  // Coupon state
  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);
  const [couponLoading, setCouponLoading] = useState(false);

  const { data: product, isLoading: productLoading } = useQuery({
    queryKey: ['checkout-product', productType, productId],
    queryFn: async () => {
      if (productType === 'course') {
        const { data, error } = await supabase
          .from('courses')
          .select('*')
          .eq('id', productId)
          .single();
        if (error) throw error;
        return data;
      } else {
        const { data, error } = await supabase
          .from('digital_resources')
          .select('*')
          .eq('id', productId)
          .single();
        if (error) throw error;
        return data;
      }
    },
    enabled: !!productType && !!productId,
  });

  const generateOrderNumber = () => {
    const date = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const random = Math.random().toString(36).substring(2, 8).toUpperCase();
    return `ORD-${date}-${random}`;
  };

  // Calculate discounted price
  const originalPrice = product?.price || 0;
  const isPhysical = productType === 'product' && (product as any)?.is_physical === true;
  const productWeight = (product as any)?.weight_kg || 0.5;
  const insideDhakaDeliveryPerKg = (product as any)?.inside_dhaka_delivery_per_kg || 20;
  const outsideDhakaDeliveryPerKg = (product as any)?.outside_dhaka_delivery_per_kg || 40;
  const discountAmount = appliedCoupon
    ? appliedCoupon.discount_type === 'percentage'
      ? (originalPrice * appliedCoupon.discount_value) / 100
      : appliedCoupon.discount_value
    : 0;
  const subtotal = Math.max(0, originalPrice - discountAmount);
  const finalPrice = subtotal + (isPhysical ? deliveryCharge : 0);

  // Callbacks for delivery location selector
  const handleLocationChange = useCallback((location: DeliveryLocation) => {
    setDeliveryLocation(location);
  }, []);

  const handleCourierChange = useCallback((courierId: string, courierName: string) => {
    setSelectedCourierId(courierId);
    setSelectedCourierName(courierName);
  }, []);

  const handleDeliveryChargeChange = useCallback((charge: number) => {
    setDeliveryCharge(charge);
  }, []);

  const applyCoupon = async () => {
    if (!couponCode.trim()) {
      toast({ title: 'Please enter a coupon code', variant: 'destructive' });
      return;
    }

    setCouponLoading(true);
    try {
      const { data, error } = await supabase
        .from('coupons')
        .select('*')
        .eq('code', couponCode.toUpperCase())
        .eq('is_active', true)
        .maybeSingle();

      if (error) throw error;
      if (!data) {
        toast({ title: 'Invalid coupon code', variant: 'destructive' });
        return;
      }

      // Validate coupon
      const now = new Date();
      if (data.valid_from && new Date(data.valid_from) > now) {
        toast({ title: 'Coupon is not yet active', variant: 'destructive' });
        return;
      }
      if (data.valid_until && new Date(data.valid_until) < now) {
        toast({ title: 'Coupon has expired', variant: 'destructive' });
        return;
      }
      if (data.max_uses && (data.used_count || 0) >= data.max_uses) {
        toast({ title: 'Coupon usage limit reached', variant: 'destructive' });
        return;
      }
      if (data.min_purchase && originalPrice < data.min_purchase) {
        toast({ title: `Minimum purchase of ৳${data.min_purchase} required`, variant: 'destructive' });
        return;
      }
      if (data.applicable_courses && data.applicable_courses.length > 0 && productType === 'course') {
        if (!data.applicable_courses.includes(productId!)) {
          toast({ title: 'Coupon not valid for this course', variant: 'destructive' });
          return;
        }
      }

      setAppliedCoupon(data);
      toast({ title: 'Coupon applied!', description: `You saved ৳${discountAmount.toFixed(0)}` });
    } catch (error: any) {
      toast({ title: 'Error applying coupon', description: error.message, variant: 'destructive' });
    } finally {
      setCouponLoading(false);
    }
  };

  const removeCoupon = () => {
    setAppliedCoupon(null);
    setCouponCode('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!transactionId || !paymentPhone) {
      toast({
        title: 'Error',
        description: 'Please provide transaction ID and payment phone number.',
        variant: 'destructive',
      });
      return;
    }

    setLoading(true);
    const newOrderNumber = generateOrderNumber();

    try {
      const isPhysicalProduct = productType === 'product' && (product as any)?.is_physical === true;
      const fullShippingAddress = deliveryLocation 
        ? `${shippingAddress}, ${deliveryLocation.fullAddress}`
        : shippingAddress;
      
      const { error } = await supabase.from('orders').insert({
        order_number: newOrderNumber,
        user_id: user?.id || null,
        product_type: productType,
        product_id: productId,
        amount: finalPrice,
        currency: 'BDT',
        payment_method: paymentMethod,
        payment_phone: paymentPhone,
        transaction_id: transactionId,
        status: 'pending',
        customer_name: customerName,
        customer_email: customerEmail,
        customer_phone: customerPhone,
        notes: notes,
        coupon_id: appliedCoupon?.id || null,
        discount_amount: discountAmount || null,
        is_physical_product: isPhysicalProduct,
        shipping_address: fullShippingAddress || null,
        billing_address: sameAsShipping ? fullShippingAddress : billingAddress || null,
        billing_name: customerName,
        billing_phone: customerPhone,
        shipment_status: isPhysicalProduct ? 'pending' : null,
        courier_name: isPhysicalProduct ? selectedCourierName : null,
      });

      if (error) throw error;

      setOrderNumber(newOrderNumber);
      setOrderDate(new Date().toISOString());
      setOrderComplete(true);
      toast({
        title: 'Order Placed!',
        description: 'Your order has been submitted for verification.',
      });
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to place order.',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  // Generate WhatsApp URL for order notification
  const generateWhatsAppUrl = () => {
    const message = 
      `🛒 *New Order - Payment Verification Request*\n\n` +
      `📋 *Order Number:* ${orderNumber}\n` +
      `👤 *Customer Name:* ${customerName}\n` +
      `📧 *Email:* ${customerEmail}\n` +
      `📱 *Phone:* ${customerPhone}\n\n` +
      `📦 *Product:* ${product?.title || 'N/A'}\n` +
      `📂 *Type:* ${productType}\n` +
      `💰 *Amount:* ৳${finalPrice}\n` +
      `💳 *Payment Method:* ${paymentMethod.toUpperCase()}\n` +
      `🆔 *Transaction ID:* ${transactionId}\n\n` +
      `*Payment Numbers:*\n` +
      `bKash/Nagad: 01970736970 (Personal)\n` +
      `Rocket: 019707369709 (Personal)\n\n` +
      `Please verify this payment and confirm the order.`;
    return `https://wa.me/8801970736970?text=${encodeURIComponent(message)}`;
  };

  // Download invoice
  const downloadInvoice = async () => {
    setInvoiceLoading(true);
    try {
      const fullShippingAddr = deliveryLocation 
        ? `${shippingAddress}, ${deliveryLocation.fullAddress}`
        : shippingAddress;
      
      const { data, error } = await supabase.functions.invoke('generate-invoice-pdf', {
        body: {
          orderNumber,
          customerName,
          customerEmail,
          customerPhone,
          productName: product?.title || 'Product',
          productType,
          amount: finalPrice,
          originalAmount: originalPrice,
          currency: 'BDT',
          paymentMethod,
          transactionId,
          paymentPhone,
          orderDate,
          status: 'pending',
          discountAmount: discountAmount || 0,
          couponCode: appliedCoupon?.code,
          shippingAddress: fullShippingAddr,
          billingAddress: sameAsShipping ? fullShippingAddr : billingAddress,
          billingName: customerName,
          billingPhone: customerPhone,
          // Delivery info for physical products
          isPhysicalProduct: isPhysical,
          deliveryCharge: isPhysical ? deliveryCharge : 0,
          courierName: isPhysical ? selectedCourierName : null,
          deliveryZone: deliveryLocation?.zoneType === 'inside_dhaka' ? 'Inside Dhaka' : 'Outside Dhaka',
        },
      });

      if (error) throw error;

      const printWindow = window.open('', '_blank');
      if (printWindow) {
        printWindow.document.write(data.invoiceHtml);
        printWindow.document.close();
        printWindow.focus();
        setTimeout(() => printWindow.print(), 500);
      }

      toast({
        title: 'Invoice Generated',
        description: 'Print or save the invoice as PDF from the print dialog.',
      });
    } catch (error: any) {
      toast({
        title: 'Error',
        description: 'Failed to generate invoice.',
        variant: 'destructive',
      });
    } finally {
      setInvoiceLoading(false);
    }
  };

  if (orderComplete) {
    return (
      <Layout>
        <section className="py-20 bg-gradient-to-b from-slate-900 to-slate-800 min-h-screen">
          <div className="container max-w-2xl">
            <Card className="bg-slate-800/50 border-slate-700 text-center">
              <CardContent className="py-12">
                <CheckCircle className="h-20 w-20 text-emerald-500 mx-auto mb-6" />
                <h1 className="text-3xl font-bold text-white mb-4">Order Submitted!</h1>
                <p className="text-slate-300 mb-6">
                  Your order <span className="text-amber-400 font-mono">{orderNumber}</span> has been submitted for verification.
                </p>
                
                <div className="flex flex-wrap gap-3 justify-center mb-4">
                  <Button asChild className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold">
                    <a href={`https://wa.me/8801970736970?text=${encodeURIComponent(`🛒 *New Order - Payment Verification Request*\n\n📋 *Order Number:* ${orderNumber}\n👤 *Customer Name:* ${customerName}\n📧 *Email:* ${customerEmail}\n📱 *Phone:* ${customerPhone}\n\n📦 *Product:* ${product?.title || 'N/A'}\n📂 *Type:* ${productType}\n💰 *Amount:* ৳${finalPrice}\n💳 *Payment Method:* ${paymentMethod.toUpperCase()}\n🆔 *Transaction ID:* ${transactionId}\n\n*Payment Numbers:*\nbKash/Nagad: 01970736970 (Personal)\nRocket: 019707369709 (Personal)\n\nPlease verify this payment and confirm the order.`)}`} target="_blank" rel="noopener noreferrer">
                      <MessageCircle className="h-5 w-5 mr-2" />
                      Notify via WhatsApp
                    </a>
                  </Button>
                  <Button 
                    onClick={downloadInvoice}
                    disabled={invoiceLoading}
                    className="bg-amber-500 hover:bg-amber-600 text-slate-900 font-semibold"
                  >
                    {invoiceLoading ? (
                      <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                    ) : (
                      <FileText className="h-5 w-5 mr-2" />
                    )}
                    Download Invoice
                  </Button>
                </div>
                <p className="text-sm text-slate-400 mb-2">
                  WhatsApp: <a href="https://wa.me/8801970736970" target="_blank" rel="noopener noreferrer" className="text-emerald-400 hover:underline">+880 1970-736970</a>
                </p>
                <p className="text-xs text-slate-500 mb-6">
                  If the link doesn't work, message this number on WhatsApp and send your invoice
                </p>

                <div className="bg-slate-900/50 p-6 rounded-lg mb-6 text-left">
                  <h3 className="text-lg font-semibold text-white mb-3">What happens next?</h3>
                  <ol className="list-decimal list-inside text-slate-400 space-y-2">
                    <li>Send us a WhatsApp message with your order details for faster processing</li>
                    <li>We will verify your payment within 24 hours</li>
                    <li>You'll receive products via email once verified</li>
                    <li>Your invoice will update to "Payment Completed & Verified"</li>
                  </ol>
                </div>
                <div className="flex flex-wrap gap-4 justify-center">
                  <Button asChild className="bg-slate-600 hover:bg-slate-500 text-white">
                    <Link to="/">Go Home</Link>
                  </Button>
                  <Button asChild className="bg-amber-500 hover:bg-amber-600 text-slate-900">
                    <Link to="/products">Browse Products</Link>
                  </Button>
                  <Button asChild variant="outline" className="border-slate-600 text-slate-300 hover:bg-slate-700">
                    <Link to="/courses">Browse Courses</Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </section>
      </Layout>
    );
  }

  return (
    <Layout>
      <section className="py-20 bg-gradient-to-b from-slate-900 to-slate-800 min-h-screen">
        <div className="container max-w-4xl">
          <Button asChild variant="ghost" size="sm" className="text-slate-300 hover:text-white hover:bg-white/10 mb-6">
            <Link to={productType === 'course' ? '/courses' : '/products'}>
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back
            </Link>
          </Button>

          <div className="grid lg:grid-cols-3 gap-8">
            {/* Order Summary */}
            <Card className="lg:col-span-1 bg-slate-800/50 border-slate-700 h-fit">
              <CardHeader>
                <CardTitle className="text-white">Order Summary</CardTitle>
              </CardHeader>
              <CardContent>
                {productLoading ? (
                  <Loader2 className="h-6 w-6 animate-spin text-amber-400" />
                ) : product ? (
                  <div>
                    <img
                      src={product.featured_image || 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=400&h=200&fit=crop'}
                      alt={product.title}
                      className="w-full h-32 object-cover rounded-lg mb-4"
                    />
                    <h3 className="text-lg font-semibold text-white mb-2">{product.title}</h3>
                    <div className="border-t border-slate-700 pt-4 mt-4 space-y-2">
                      <div className="flex justify-between text-slate-400">
                        <span>Price</span>
                        <span>৳{originalPrice}</span>
                      </div>
                      {appliedCoupon && (
                        <div className="flex justify-between text-emerald-400">
                          <span>Discount</span>
                          <span>-৳{discountAmount.toFixed(0)}</span>
                        </div>
                      )}
                      {isPhysical && deliveryCharge > 0 && (
                        <div className="flex justify-between text-slate-400">
                          <span>Delivery ({selectedCourierName || 'TBD'})</span>
                          <span>+৳{deliveryCharge}</span>
                        </div>
                      )}
                      <div className="flex justify-between text-xl font-bold text-amber-400 pt-2 border-t border-slate-700">
                        <span>Total</span>
                        <span>৳{finalPrice}</span>
                      </div>
                    </div>

                    {/* Coupon Input */}
                    <div className="mt-4 pt-4 border-t border-slate-700">
                      <Label className="text-slate-300 text-sm">Have a coupon code?</Label>
                      {appliedCoupon ? (
                        <div className="flex items-center justify-between mt-2 bg-emerald-500/10 border border-emerald-500/20 rounded-lg px-3 py-2">
                          <div className="flex items-center gap-2">
                            <Tag className="h-4 w-4 text-emerald-400" />
                            <span className="text-emerald-400 font-mono">{appliedCoupon.code}</span>
                          </div>
                          <Button variant="ghost" size="icon" className="h-6 w-6" onClick={removeCoupon}>
                            <X className="h-4 w-4 text-slate-400" />
                          </Button>
                        </div>
                      ) : (
                        <div className="flex gap-2 mt-2">
                          <Input
                            value={couponCode}
                            onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                            placeholder="Enter code"
                            className="bg-slate-900 border-slate-700 text-white font-mono"
                          />
                          <Button 
                            variant="outline" 
                            onClick={applyCoupon} 
                            disabled={couponLoading}
                            className="border-slate-600 text-slate-300"
                          >
                            {couponLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Apply'}
                          </Button>
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <p className="text-slate-400">Product not found</p>
                )}
              </CardContent>
            </Card>

            {/* Payment Form */}
            <Card className="lg:col-span-2 bg-slate-800/50 border-slate-700">
              <CardHeader>
                <CardTitle className="text-white flex items-center gap-2">
                  <CreditCard className="h-5 w-5 text-amber-400" />
                  Payment Details
                </CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmit} className="space-y-6">
                  {/* Customer Info */}
                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label className="text-slate-300">Full Name *</Label>
                      <Input
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        placeholder="Your full name"
                        className="bg-slate-900 border-slate-700 text-white"
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label className="text-slate-300">Email *</Label>
                      <Input
                        type="email"
                        value={customerEmail}
                        onChange={(e) => setCustomerEmail(e.target.value)}
                        placeholder="your@email.com"
                        className="bg-slate-900 border-slate-700 text-white"
                        required
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label className="text-slate-300">Phone Number *</Label>
                    <Input
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="01XXXXXXXXX"
                      className="bg-slate-900 border-slate-700 text-white"
                      required
                    />
                  </div>

                  {/* Payment Method */}
                  <div className="space-y-4">
                    <Label className="text-slate-300">Payment Method *</Label>
                    <RadioGroup value={paymentMethod} onValueChange={setPaymentMethod} className="grid grid-cols-3 gap-4">
                      <div>
                        <RadioGroupItem value="bkash" id="bkash" className="peer sr-only" />
                        <Label
                          htmlFor="bkash"
                          className="flex flex-col items-center justify-center rounded-lg border-2 border-slate-700 bg-slate-900 p-4 hover:bg-slate-800 hover:border-pink-500 peer-data-[state=checked]:border-pink-500 peer-data-[state=checked]:bg-pink-500/10 cursor-pointer"
                        >
                          <Smartphone className="h-6 w-6 mb-2 text-pink-500" />
                          <span className="text-white font-medium">bKash</span>
                        </Label>
                      </div>
                      <div>
                        <RadioGroupItem value="nagad" id="nagad" className="peer sr-only" />
                        <Label
                          htmlFor="nagad"
                          className="flex flex-col items-center justify-center rounded-lg border-2 border-slate-700 bg-slate-900 p-4 hover:bg-slate-800 hover:border-orange-500 peer-data-[state=checked]:border-orange-500 peer-data-[state=checked]:bg-orange-500/10 cursor-pointer"
                        >
                          <Smartphone className="h-6 w-6 mb-2 text-orange-500" />
                          <span className="text-white font-medium">Nagad</span>
                        </Label>
                      </div>
                      <div>
                        <RadioGroupItem value="rocket" id="rocket" className="peer sr-only" />
                        <Label
                          htmlFor="rocket"
                          className="flex flex-col items-center justify-center rounded-lg border-2 border-slate-700 bg-slate-900 p-4 hover:bg-slate-800 hover:border-purple-500 peer-data-[state=checked]:border-purple-500 peer-data-[state=checked]:bg-purple-500/10 cursor-pointer"
                        >
                          <Smartphone className="h-6 w-6 mb-2 text-purple-500" />
                          <span className="text-white font-medium">Rocket</span>
                        </Label>
                      </div>
                    </RadioGroup>
                  </div>

                  {/* Payment Instructions */}
                  <div className="bg-slate-900/50 p-4 rounded-lg border border-slate-700">
                    <h4 className="text-white font-medium mb-2">Payment Instructions:</h4>
                    <ol className="list-decimal list-inside text-slate-400 space-y-1 text-sm">
                      <li>Send ৳{finalPrice} to our {paymentMethod.charAt(0).toUpperCase() + paymentMethod.slice(1)} number: 
                        <span className="text-amber-400 font-mono ml-1">
                          {paymentMethod === 'rocket' ? '019707369709 (Personal)' : '01970736970 (Personal)'}
                        </span>
                      </li>
                      <li>Use "Send Money" option</li>
                      <li>Copy the Transaction ID from your payment confirmation</li>
                      <li>Enter the Transaction ID below</li>
                    </ol>
                  </div>

                  {/* Transaction Details */}
                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label className="text-slate-300">Transaction ID *</Label>
                      <Input
                        value={transactionId}
                        onChange={(e) => setTransactionId(e.target.value)}
                        placeholder="Enter TrxID from payment"
                        className="bg-slate-900 border-slate-700 text-white font-mono"
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label className="text-slate-300">Payment Phone Number *</Label>
                      <Input
                        value={paymentPhone}
                        onChange={(e) => setPaymentPhone(e.target.value)}
                        placeholder="Phone used for payment"
                        className="bg-slate-900 border-slate-700 text-white"
                        required
                      />
                    </div>
                  </div>

                  {/* Delivery Location for Physical Products */}
                  {isPhysical && (
                    <DeliveryLocationSelector
                      productWeight={productWeight}
                      insideDhakaPerKg={insideDhakaDeliveryPerKg}
                      outsideDhakaPerKg={outsideDhakaDeliveryPerKg}
                      onLocationChange={handleLocationChange}
                      onCourierChange={handleCourierChange}
                      onDeliveryChargeChange={handleDeliveryChargeChange}
                    />
                  )}

                  {/* Shipping Address */}
                  <div className="space-y-2">
                    <Label className="text-slate-300">
                      {isPhysical ? 'Detailed Address (House, Road, etc.) *' : 'Shipping Address *'}
                    </Label>
                    <Textarea
                      value={shippingAddress}
                      onChange={(e) => {
                        setShippingAddress(e.target.value);
                        if (sameAsShipping) setBillingAddress(e.target.value);
                      }}
                      placeholder={isPhysical ? "House #, Road #, Block, etc." : "Full shipping address with city, postal code"}
                      className="bg-slate-900 border-slate-700 text-white"
                      required
                    />
                  </div>

                  {/* Billing Address */}
                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        id="sameAsShipping"
                        checked={sameAsShipping}
                        onChange={(e) => {
                          setSameAsShipping(e.target.checked);
                          if (e.target.checked) setBillingAddress(shippingAddress);
                        }}
                        className="rounded border-slate-600"
                      />
                      <Label htmlFor="sameAsShipping" className="text-slate-400 text-sm cursor-pointer">
                        Billing address same as shipping
                      </Label>
                    </div>
                    {!sameAsShipping && (
                      <Textarea
                        value={billingAddress}
                        onChange={(e) => setBillingAddress(e.target.value)}
                        placeholder="Billing address"
                        className="bg-slate-900 border-slate-700 text-white"
                        required
                      />
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label className="text-slate-300">Notes (Optional)</Label>
                    <Textarea
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Any additional information..."
                      className="bg-slate-900 border-slate-700 text-white"
                    />
                  </div>

                  <Button type="submit" className="w-full bg-amber-500 hover:bg-amber-600 text-slate-900 font-semibold py-6 text-lg" disabled={loading}>
                    {loading && <Loader2 className="mr-2 h-5 w-5 animate-spin" />}
                    Submit Order
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>
    </Layout>
  );
}