import { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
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
import { useCart } from '@/hooks/useCart';
import { supabase } from '@/integrations/supabase/client';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Loader2, Smartphone, CreditCard, CheckCircle, Trash2, Tag, X, MessageCircle, Bookmark, BookmarkCheck, Sparkles, Package, MapPin, Home, Building, Gift } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

export default function CartCheckout() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { toast } = useToast();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { items, removeItem, clearCart, totalPrice } = useCart();
  const [loading, setLoading] = useState(false);
  const [orderComplete, setOrderComplete] = useState(false);
  const [orderNumber, setOrderNumber] = useState('');
  const [whatsappUrl, setWhatsappUrl] = useState('');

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
  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(null);

  // Coupon state
  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<any>(null);
  const [discountAmount, setDiscountAmount] = useState(0);
  const [couponLoading, setCouponLoading] = useState(false);
  const [eligibleItemIds, setEligibleItemIds] = useState<Set<string>>(new Set());

  const finalPrice = Math.max(0, totalPrice - discountAmount);

  // Fetch saved coupons for the user
  const { data: savedCoupons = [] } = useQuery({
    queryKey: ['saved-coupons', user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from('saved_coupons')
        .select('*, coupons(*)')
        .eq('user_id', user.id);
      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });

  // Fetch saved addresses for the user
  const { data: savedAddresses = [] } = useQuery({
    queryKey: ['user-addresses', user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from('user_addresses')
        .select('*')
        .eq('user_id', user.id)
        .order('is_default', { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });

  // Auto-fill from selected address
  const handleAddressSelect = (addressId: string) => {
    const address = savedAddresses.find((a: any) => a.id === addressId);
    if (address) {
      setSelectedAddressId(addressId);
      setCustomerName(address.full_name);
      setCustomerPhone(address.phone);
      const fullAddress = `${address.address_line1}${address.address_line2 ? ', ' + address.address_line2 : ''}, ${address.city}${address.postal_code ? ' - ' + address.postal_code : ''}, ${address.country}`;
      setShippingAddress(fullAddress);
      if (sameAsShipping) {
        setBillingAddress(fullAddress);
      }
    }
  };

  // Auto-apply coupon from URL parameter
  useEffect(() => {
    const urlCoupon = searchParams.get('coupon');
    if (urlCoupon && !appliedCoupon && items.length > 0) {
      setCouponCode(urlCoupon.toUpperCase());
      // Trigger apply after setting the code
      setTimeout(() => {
        const applyBtn = document.getElementById('apply-coupon-btn');
        if (applyBtn) applyBtn.click();
      }, 500);
    }
  }, [searchParams, items.length]);

  // Helper to check item eligibility
  const checkItemEligibility = (coupon: any) => {
    const eligible = new Set<string>();
    
    if (!coupon) {
      setEligibleItemIds(eligible);
      return;
    }

    const courseItems = items.filter(item => item.type === 'course');
    const productItems = items.filter(item => item.type === 'product');

    // Check product type restrictions
    if (coupon.product_type === 'course') {
      courseItems.forEach(item => eligible.add(item.id));
    } else if (coupon.product_type === 'product') {
      productItems.forEach(item => eligible.add(item.id));
    } else if (coupon.applicable_courses?.length > 0) {
      courseItems.filter(item => coupon.applicable_courses.includes(item.id))
        .forEach(item => eligible.add(item.id));
    } else if (coupon.applicable_products?.length > 0) {
      productItems.filter(item => coupon.applicable_products.includes(item.id))
        .forEach(item => eligible.add(item.id));
    } else {
      // All items eligible
      items.forEach(item => eligible.add(item.id));
    }

    setEligibleItemIds(eligible);
  };

  // Save coupon for later
  const saveCoupon = async (couponId: string) => {
    if (!user) {
      toast({ title: 'Sign in required', description: 'Please sign in to save coupons.', variant: 'destructive' });
      return;
    }

    try {
      const { error } = await supabase
        .from('saved_coupons')
        .insert({ user_id: user.id, coupon_id: couponId });
      
      if (error) {
        if (error.code === '23505') {
          toast({ title: 'Already saved', description: 'This coupon is already in your saved list.' });
        } else {
          throw error;
        }
      } else {
        toast({ title: 'Coupon saved!', description: 'You can use it later from your saved coupons.' });
        queryClient.invalidateQueries({ queryKey: ['saved-coupons'] });
      }
    } catch (error: any) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    }
  };

  // Remove saved coupon
  const removeSavedCoupon = async (couponId: string) => {
    if (!user) return;

    try {
      await supabase
        .from('saved_coupons')
        .delete()
        .eq('user_id', user.id)
        .eq('coupon_id', couponId);
      
      toast({ title: 'Coupon removed from saved' });
      queryClient.invalidateQueries({ queryKey: ['saved-coupons'] });
    } catch (error: any) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    }
  };

  const isCouponSaved = (couponId: string) => {
    return savedCoupons.some((sc: any) => sc.coupon_id === couponId);
  };

  const applyCoupon = async () => {
    if (!couponCode.trim()) return;
    
    setCouponLoading(true);
    try {
      const { data: coupon, error } = await supabase
        .from('coupons')
        .select('*')
        .eq('code', couponCode.toUpperCase())
        .eq('is_active', true)
        .maybeSingle();

      if (error) throw error;
      if (!coupon) {
        toast({ title: 'Invalid coupon', description: 'This coupon code is not valid.', variant: 'destructive' });
        return;
      }

      // Check validity dates
      const now = new Date();
      if (coupon.valid_from && new Date(coupon.valid_from) > now) {
        toast({ title: 'Coupon not active', description: 'This coupon is not yet active.', variant: 'destructive' });
        return;
      }
      if (coupon.valid_until && new Date(coupon.valid_until) < now) {
        toast({ title: 'Coupon expired', description: 'This coupon has expired.', variant: 'destructive' });
        return;
      }

      // Check usage limit
      if (coupon.max_uses && coupon.used_count >= coupon.max_uses) {
        toast({ title: 'Coupon exhausted', description: 'This coupon has reached its usage limit.', variant: 'destructive' });
        return;
      }

      // Check minimum purchase
      if (coupon.min_purchase && totalPrice < coupon.min_purchase) {
        toast({ title: 'Minimum not met', description: `Minimum purchase of ৳${coupon.min_purchase} required.`, variant: 'destructive' });
        return;
      }

      // Check if coupon applies to specific courses
      const courseItems = items.filter(item => item.type === 'course');
      const productItems = items.filter(item => item.type === 'product');
      
      // Check product type restriction
      if (coupon.product_type === 'course' && courseItems.length === 0) {
        toast({ title: 'Not applicable', description: 'This coupon only applies to courses.', variant: 'destructive' });
        return;
      }
      if (coupon.product_type === 'product' && productItems.length === 0) {
        toast({ title: 'Not applicable', description: 'This coupon only applies to products.', variant: 'destructive' });
        return;
      }

      // Check if coupon is for specific courses
      if (coupon.applicable_courses && coupon.applicable_courses.length > 0) {
        const applicableCourseIds = coupon.applicable_courses as string[];
        const eligibleItems = courseItems.filter(item => applicableCourseIds.includes(item.id));
        
        if (eligibleItems.length === 0) {
          toast({ title: 'Not applicable', description: 'This coupon does not apply to any courses in your cart.', variant: 'destructive' });
          return;
        }
        
        // Calculate discount only for eligible courses
        const eligibleTotal = eligibleItems.reduce((sum, item) => sum + item.price, 0);
        let discount = 0;
        if (coupon.discount_type === 'percentage') {
          discount = (eligibleTotal * coupon.discount_value) / 100;
        } else {
          discount = Math.min(coupon.discount_value, eligibleTotal);
        }
        
        setAppliedCoupon(coupon);
        setDiscountAmount(discount);
        checkItemEligibility(coupon);
        toast({ title: 'Coupon applied!', description: `You saved ৳${discount.toFixed(0)} on eligible courses` });
        return;
      }

      // Check if coupon is for specific products
      if (coupon.applicable_products && coupon.applicable_products.length > 0) {
        const applicableProductIds = coupon.applicable_products as string[];
        const eligibleItems = productItems.filter(item => applicableProductIds.includes(item.id));
        
        if (eligibleItems.length === 0) {
          toast({ title: 'Not applicable', description: 'This coupon does not apply to any products in your cart.', variant: 'destructive' });
          return;
        }
        
        // Calculate discount only for eligible products
        const eligibleTotal = eligibleItems.reduce((sum, item) => sum + item.price, 0);
        let discount = 0;
        if (coupon.discount_type === 'percentage') {
          discount = (eligibleTotal * coupon.discount_value) / 100;
        } else {
          discount = Math.min(coupon.discount_value, eligibleTotal);
        }
        
        setAppliedCoupon(coupon);
        setDiscountAmount(discount);
        checkItemEligibility(coupon);
        toast({ title: 'Coupon applied!', description: `You saved ৳${discount.toFixed(0)} on eligible products` });
        return;
      }

      // Calculate discount for all items (no specific restrictions)
      let discount = 0;
      if (coupon.discount_type === 'percentage') {
        discount = (totalPrice * coupon.discount_value) / 100;
      } else {
        discount = coupon.discount_value;
      }
      discount = Math.min(discount, totalPrice);

      setAppliedCoupon(coupon);
      setDiscountAmount(discount);
      checkItemEligibility(coupon);
      toast({ title: 'Coupon applied!', description: `You saved ৳${discount.toFixed(0)}` });
    } catch (error: any) {
      toast({ title: 'Error', description: error.message || 'Failed to apply coupon.', variant: 'destructive' });
    } finally {
      setCouponLoading(false);
    }
  };

  const removeCoupon = () => {
    setAppliedCoupon(null);
    setDiscountAmount(0);
    setCouponCode('');
    setEligibleItemIds(new Set());
    toast({ title: 'Coupon removed' });
  };

  const PAYMENT_NUMBERS = {
    bkash: '01970736970 (Personal)',
    nagad: '01970736970 (Personal)',
    rocket: '019707369709 (Personal)',
  };

  const generateOrderNumber = () => {
    const date = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const random = Math.random().toString(36).substring(2, 8).toUpperCase();
    return `ORD-${date}-${random}`;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (items.length === 0) {
      toast({ title: 'Cart is empty', variant: 'destructive' });
      return;
    }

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
      let orderId: string | null = null;
      
      // Create orders for each item in cart
      for (const item of items) {
        // Check if item is a physical product
        let isPhysical = false;
        if (item.type === 'product') {
          const { data: productData } = await supabase
            .from('digital_resources')
            .select('is_physical')
            .eq('id', item.id)
            .single();
          isPhysical = productData?.is_physical || false;
        }

        const { data: orderData, error } = await supabase.from('orders').insert({
          order_number: newOrderNumber,
          user_id: user?.id || null,
          product_type: item.type,
          product_id: item.id,
          amount: item.price,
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
          is_physical_product: isPhysical,
          shipping_address: shippingAddress,
          billing_address: sameAsShipping ? shippingAddress : billingAddress,
          billing_name: customerName,
          billing_phone: customerPhone,
          shipment_status: isPhysical ? 'pending' : null,
        }).select('id').single();

        if (error) throw error;
        if (!orderId && orderData) orderId = orderData.id;
      }

      // Handle referral if coupon is a referral coupon
      if (appliedCoupon?.is_referral_coupon && appliedCoupon?.referrer_id && user?.id && orderId) {
        // Update the referral to completed status
        const { data: referralData } = await supabase
          .from('referrals')
          .update({
            status: 'completed',
            referred_id: user.id,
            referred_order_id: orderId,
            completed_at: new Date().toISOString(),
          })
          .eq('referrer_id', appliedCoupon.referrer_id)
          .eq('referral_code', appliedCoupon.code)
          .eq('status', 'pending')
          .select()
          .single();

        // Award points to referrer
        if (referralData) {
          const rewardPoints = referralData.reward_points || 100;
          
          // Check if referrer has points record
          const { data: existingPoints } = await supabase
            .from('user_points')
            .select('*')
            .eq('user_id', appliedCoupon.referrer_id)
            .single();

          if (existingPoints) {
            await supabase
              .from('user_points')
              .update({ 
                total_points: existingPoints.total_points + rewardPoints,
                updated_at: new Date().toISOString()
              })
              .eq('user_id', appliedCoupon.referrer_id);
          } else {
            await supabase
              .from('user_points')
              .insert({ user_id: appliedCoupon.referrer_id, total_points: rewardPoints });
          }

          // Record points history
          await supabase
            .from('points_history')
            .insert({
              user_id: appliedCoupon.referrer_id,
              points: rewardPoints,
              action_type: 'referral_reward',
              description: `Referral reward for order ${newOrderNumber}`,
              reference_id: orderId,
            });

          // Mark referral reward as claimed
          await supabase
            .from('referrals')
            .update({ reward_claimed: true })
            .eq('id', referralData.id);
        }
      }

      // Send notification via edge function
      const productTitles = items.map(i => i.title).join(', ');
      const { data: notificationData } = await supabase.functions.invoke('order-notification', {
        body: {
          orderId: newOrderNumber,
          orderNumber: newOrderNumber,
          customerName,
          customerEmail,
          customerPhone,
          productTitle: productTitles,
          productType: items.length > 1 ? 'multiple' : items[0].type,
          amount: finalPrice,
          paymentMethod,
          transactionId,
        },
      });

      setOrderNumber(newOrderNumber);
      setWhatsappUrl(notificationData?.whatsappUrl || '');
      setOrderComplete(true);
      clearCart();
      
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
                
                <div className="mb-4">
                  <Button asChild className="bg-emerald-500 hover:bg-emerald-600 text-white">
                    <a href={`https://wa.me/8801970736970?text=${encodeURIComponent(`🛒 *Order Verification Request*\n\n📋 *Order Number:* ${orderNumber}\n👤 *Name:* ${customerName}\n📧 *Email:* ${customerEmail}\n📱 *Phone:* ${customerPhone}\n\nPlease verify this payment.`)}`} target="_blank" rel="noopener noreferrer">
                      <MessageCircle className="h-5 w-5 mr-2" />
                      Notify via WhatsApp
                    </a>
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
                  </ol>
                </div>
                <div className="flex gap-4 justify-center">
                  <Button asChild className="bg-slate-600 hover:bg-slate-500 text-white">
                    <Link to="/">Go Home</Link>
                  </Button>
                  <Button asChild className="bg-amber-500 hover:bg-amber-600 text-slate-900">
                    <Link to="/products">Browse Products</Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </section>
      </Layout>
    );
  }

  if (items.length === 0) {
    return (
      <Layout>
        <section className="py-20 bg-gradient-to-b from-slate-900 to-slate-800 min-h-screen">
          <div className="container max-w-2xl text-center">
            <h1 className="text-3xl font-bold text-white mb-4">Your Cart is Empty</h1>
            <p className="text-slate-400 mb-6">Add some courses or products to your cart.</p>
            <div className="flex gap-4 justify-center">
              <Button asChild className="bg-amber-500 hover:bg-amber-600 text-slate-900">
                <Link to="/courses">Browse Courses</Link>
              </Button>
              <Button asChild variant="outline" className="border-slate-600 text-slate-300 hover:bg-slate-700">
                <Link to="/products">Browse Products</Link>
              </Button>
            </div>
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
            <Link to="/courses">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Continue Shopping
            </Link>
          </Button>

          <div className="grid lg:grid-cols-3 gap-8">
            {/* Cart Items */}
            <Card className="lg:col-span-1 bg-slate-800/50 border-slate-700 h-fit">
              <CardHeader>
                <CardTitle className="text-white">Cart Items ({items.length})</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {items.map(item => {
                  const isEligible = eligibleItemIds.has(item.id);
                  const showEligibility = appliedCoupon && eligibleItemIds.size > 0;
                  
                  return (
                    <div 
                      key={item.id} 
                      className={`flex gap-3 p-3 rounded-lg relative ${
                        showEligibility 
                          ? isEligible 
                            ? 'bg-emerald-500/10 border border-emerald-500/30' 
                            : 'bg-slate-900/50 opacity-60'
                          : 'bg-slate-900/50'
                      }`}
                    >
                      {showEligibility && isEligible && (
                        <div className="absolute -top-2 -right-2">
                          <Badge className="bg-emerald-500 text-white text-xs px-2 py-0.5">
                            <Sparkles className="h-3 w-3 mr-1" />
                            Eligible
                          </Badge>
                        </div>
                      )}
                      <img
                        src={item.image || 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=100&h=100&fit=crop'}
                        alt={item.title}
                        className="w-16 h-16 object-cover rounded"
                      />
                      <div className="flex-1 min-w-0">
                        <h4 className="text-sm font-medium text-white line-clamp-2">{item.title}</h4>
                        <Badge variant="outline" className="mt-1 text-xs border-slate-600 text-slate-400">
                          {item.type === 'course' ? 'Course' : 'Product'}
                        </Badge>
                        <p className="text-amber-400 font-bold mt-1">৳{item.price}</p>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-red-400 hover:text-red-300"
                        onClick={() => removeItem(item.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  );
                })}

                {/* Coupon Section */}
                <div className="border-t border-slate-700 pt-4 space-y-3">
                  <Label className="text-slate-300 flex items-center gap-2">
                    <Tag className="h-4 w-4" />
                    Apply Coupon
                  </Label>
                  {appliedCoupon ? (
                    <div className="flex items-center justify-between p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-lg">
                      <div>
                        <span className="text-emerald-400 font-medium">{appliedCoupon.code}</span>
                        <p className="text-sm text-slate-400">
                          {appliedCoupon.discount_type === 'percentage' 
                            ? `${appliedCoupon.discount_value}% off` 
                            : `৳${appliedCoupon.discount_value} off`}
                        </p>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-red-400 hover:text-red-300"
                        onClick={removeCoupon}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  ) : (
                    <div className="flex gap-2">
                      <Input
                        value={couponCode}
                        onChange={(e) => setCouponCode(e.target.value)}
                        placeholder="Enter coupon code"
                        className="bg-slate-900 border-slate-700 text-white uppercase"
                      />
                      <Button
                        id="apply-coupon-btn"
                        type="button"
                        onClick={applyCoupon}
                        disabled={couponLoading || !couponCode.trim()}
                        className="bg-amber-500 hover:bg-amber-600 text-slate-900"
                      >
                        {couponLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Apply'}
                      </Button>
                    </div>
                  )}

                  {/* Saved Coupons */}
                  {user && savedCoupons.length > 0 && !appliedCoupon && (
                    <div className="mt-3 space-y-2">
                      <Label className="text-slate-400 text-xs flex items-center gap-1">
                        <Bookmark className="h-3 w-3" />
                        Saved Coupons
                      </Label>
                      {savedCoupons.map((saved: any) => (
                        <div 
                          key={saved.id} 
                          className="flex items-center justify-between p-2 bg-slate-900/50 rounded border border-slate-700 hover:border-amber-500/50 cursor-pointer transition-colors"
                          onClick={() => {
                            setCouponCode(saved.coupons.code);
                          }}
                        >
                          <div className="flex items-center gap-2">
                            <Tag className="h-3 w-3 text-amber-400" />
                            <span className="text-amber-400 font-mono text-sm">{saved.coupons.code}</span>
                            <span className="text-xs text-slate-500">
                              {saved.coupons.discount_type === 'percentage' 
                                ? `${saved.coupons.discount_value}%` 
                                : `৳${saved.coupons.discount_value}`}
                            </span>
                          </div>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6 text-slate-400 hover:text-red-400"
                            onClick={(e) => {
                              e.stopPropagation();
                              removeSavedCoupon(saved.coupon_id);
                            }}
                          >
                            <X className="h-3 w-3" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Save coupon button */}
                  {appliedCoupon && user && !isCouponSaved(appliedCoupon.id) && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="w-full mt-2 text-slate-400 hover:text-amber-400"
                      onClick={() => saveCoupon(appliedCoupon.id)}
                    >
                      <Bookmark className="h-4 w-4 mr-2" />
                      Save coupon for later
                    </Button>
                  )}
                  {appliedCoupon && user && isCouponSaved(appliedCoupon.id) && (
                    <div className="flex items-center justify-center gap-1 mt-2 text-xs text-emerald-400">
                      <BookmarkCheck className="h-3 w-3" />
                      Coupon saved
                    </div>
                  )}
                </div>

                <div className="border-t border-slate-700 pt-4 space-y-2">
                  <div className="flex justify-between text-slate-400">
                    <span>Subtotal</span>
                    <span>৳{totalPrice}</span>
                  </div>
                  {discountAmount > 0 && (
                    <div className="flex justify-between text-emerald-400">
                      <span>Discount</span>
                      <span>-৳{discountAmount.toFixed(0)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-xl font-bold">
                    <span className="text-white">Total</span>
                    <span className="text-amber-400">৳{finalPrice.toFixed(0)}</span>
                  </div>
                </div>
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
                  {/* Saved Addresses Selector */}
                  {user && savedAddresses.length > 0 && (
                    <div className="space-y-2">
                      <Label className="text-slate-300 flex items-center gap-2">
                        <MapPin className="h-4 w-4" />
                        Use Saved Address
                      </Label>
                      <Select value={selectedAddressId || ''} onValueChange={handleAddressSelect}>
                        <SelectTrigger className="bg-slate-900 border-slate-700 text-white">
                          <SelectValue placeholder="Select a saved address..." />
                        </SelectTrigger>
                        <SelectContent>
                          {savedAddresses.map((addr: any) => (
                            <SelectItem key={addr.id} value={addr.id}>
                              <div className="flex items-center gap-2">
                                {addr.label === 'home' && <Home className="h-3 w-3" />}
                                {addr.label === 'office' && <Building className="h-3 w-3" />}
                                {addr.label === 'gift' && <Gift className="h-3 w-3" />}
                                <span className="capitalize">{addr.label}</span> - {addr.full_name}, {addr.city}
                                {addr.is_default && ' ⭐'}
                              </div>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}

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

                  {/* Shipping Address - Always Required */}
                  <div className="space-y-2">
                    <Label className="text-slate-300 flex items-center gap-2">
                      <Package className="h-4 w-4" />
                      Shipping Address *
                    </Label>
                    <Textarea
                      value={shippingAddress}
                      onChange={(e) => {
                        setShippingAddress(e.target.value);
                        if (sameAsShipping) setBillingAddress(e.target.value);
                      }}
                      placeholder="Full address with house/building, street, area, city, postal code..."
                      className="bg-slate-900 border-slate-700 text-white"
                      rows={3}
                      required
                    />
                  </div>

                  {/* Billing Address */}
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        id="same_as_shipping"
                        checked={sameAsShipping}
                        onChange={(e) => {
                          setSameAsShipping(e.target.checked);
                          if (e.target.checked) setBillingAddress(shippingAddress);
                        }}
                        className="rounded"
                      />
                      <Label htmlFor="same_as_shipping" className="text-slate-300 cursor-pointer">
                        Billing address same as shipping
                      </Label>
                    </div>
                    {!sameAsShipping && (
                      <Textarea
                        value={billingAddress}
                        onChange={(e) => setBillingAddress(e.target.value)}
                        placeholder="Billing address..."
                        className="bg-slate-900 border-slate-700 text-white"
                        rows={3}
                        required={!sameAsShipping}
                      />
                    )}
                  </div>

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

                  <div className="bg-slate-900/50 p-4 rounded-lg border border-slate-700">
                    <h4 className="text-white font-medium mb-2">Payment Instructions:</h4>
                    <ol className="list-decimal list-inside text-slate-400 space-y-1 text-sm">
                      <li>Send ৳{finalPrice} to our {paymentMethod.charAt(0).toUpperCase() + paymentMethod.slice(1)} number: <span className="text-amber-400 font-mono">{PAYMENT_NUMBERS[paymentMethod as keyof typeof PAYMENT_NUMBERS]}</span></li>
                      <li>Use "Send Money" option</li>
                      <li>Copy the Transaction ID from your payment confirmation</li>
                      <li>Enter the Transaction ID below</li>
                    </ol>
                  </div>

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