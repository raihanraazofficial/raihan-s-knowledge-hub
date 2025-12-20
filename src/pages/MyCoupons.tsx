import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Layout } from '@/components/layout/Layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { Navigate, Link } from 'react-router-dom';
import { 
  Tag, 
  Trash2, 
  Copy, 
  Share2, 
  Loader2, 
  Calendar, 
  Percent, 
  DollarSign,
  Clock,
  ShoppingCart,
  Facebook,
  Twitter,
  MessageCircle
} from 'lucide-react';
import { format } from 'date-fns';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';

export default function MyCoupons() {
  const { user, loading: authLoading } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [shareDialogOpen, setShareDialogOpen] = useState(false);
  const [selectedCoupon, setSelectedCoupon] = useState<any>(null);

  // Fetch saved coupons
  const { data: savedCoupons = [], isLoading } = useQuery({
    queryKey: ['my-saved-coupons', user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from('saved_coupons')
        .select('*, coupons(*)')
        .eq('user_id', user.id)
        .order('saved_at', { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });

  // Fetch available public coupons
  const { data: availableCoupons = [] } = useQuery({
    queryKey: ['available-coupons'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('coupons')
        .select('*')
        .eq('is_active', true)
        .or('valid_until.is.null,valid_until.gt.now()')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  if (authLoading) {
    return (
      <Layout>
        <div className="container py-12 flex justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </Layout>
    );
  }

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  const removeSavedCoupon = async (couponId: string) => {
    try {
      await supabase
        .from('saved_coupons')
        .delete()
        .eq('user_id', user.id)
        .eq('coupon_id', couponId);
      
      toast({ title: 'Coupon removed' });
      queryClient.invalidateQueries({ queryKey: ['my-saved-coupons'] });
    } catch (error: any) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    }
  };

  const saveCoupon = async (couponId: string) => {
    try {
      const { error } = await supabase
        .from('saved_coupons')
        .insert({ user_id: user.id, coupon_id: couponId });
      
      if (error) {
        if (error.code === '23505') {
          toast({ title: 'Already saved', description: 'This coupon is already in your list.' });
        } else {
          throw error;
        }
      } else {
        toast({ title: 'Coupon saved!' });
        queryClient.invalidateQueries({ queryKey: ['my-saved-coupons'] });
      }
    } catch (error: any) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    }
  };

  const copyCouponCode = (code: string) => {
    navigator.clipboard.writeText(code);
    toast({ title: 'Copied!', description: 'Coupon code copied to clipboard' });
  };

  const isCouponSaved = (couponId: string) => {
    return savedCoupons.some((sc: any) => sc.coupon_id === couponId);
  };

  const generateShareUrl = (code: string) => {
    return `${window.location.origin}/cart-checkout?coupon=${code}`;
  };

  const shareOnFacebook = (code: string) => {
    const url = generateShareUrl(code);
    window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`, '_blank');
  };

  const shareOnTwitter = (code: string, discount: string) => {
    const url = generateShareUrl(code);
    const text = `Use my coupon code ${code} to get ${discount} off! 🎉`;
    window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`, '_blank');
  };

  const shareOnWhatsApp = (code: string, discount: string) => {
    const url = generateShareUrl(code);
    const text = `Hey! Use my coupon code *${code}* to get ${discount} off! 🎉\n\n${url}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
  };

  const openShareDialog = (coupon: any) => {
    setSelectedCoupon(coupon);
    setShareDialogOpen(true);
  };

  const getDiscountText = (coupon: any) => {
    return coupon.discount_type === 'percentage' 
      ? `${coupon.discount_value}%` 
      : `৳${coupon.discount_value}`;
  };

  return (
    <Layout>
      <section className="py-12 bg-gradient-to-b from-background to-muted/20 min-h-screen">
        <div className="container max-w-4xl">
          <div className="mb-8">
            <div className="flex items-center justify-between mb-2">
              <h1 className="text-3xl font-bold">My Coupons</h1>
              <Button variant="outline" asChild>
                <Link to="/customer-dashboard">← Back to My Purchases</Link>
              </Button>
            </div>
            <p className="text-muted-foreground">Manage your saved coupons and discover new deals</p>
          </div>

          {/* Saved Coupons */}
          <Card className="mb-8">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Tag className="h-5 w-5" />
                Saved Coupons ({savedCoupons.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-6 w-6 animate-spin text-primary" />
                </div>
              ) : savedCoupons.length > 0 ? (
                <div className="grid gap-4 md:grid-cols-2">
                  {savedCoupons.map((saved: any) => {
                    const coupon = saved.coupons;
                    const isExpired = coupon.valid_until && new Date(coupon.valid_until) < new Date();
                    const isExhausted = coupon.max_uses && coupon.used_count >= coupon.max_uses;
                    const isInvalid = !coupon.is_active || isExpired || isExhausted;
                    
                    return (
                      <div 
                        key={saved.id} 
                        className={`relative p-4 rounded-lg border ${
                          isInvalid 
                            ? 'bg-muted/50 border-muted opacity-60' 
                            : 'bg-gradient-to-br from-primary/5 to-primary/10 border-primary/20'
                        }`}
                      >
                        {isInvalid && (
                          <Badge variant="destructive" className="absolute -top-2 -right-2">
                            {isExpired ? 'Expired' : isExhausted ? 'Exhausted' : 'Inactive'}
                          </Badge>
                        )}
                        
                        <div className="flex items-start justify-between mb-3">
                          <div>
                            <p className="font-mono font-bold text-lg">{coupon.code}</p>
                            <div className="flex items-center gap-2 mt-1">
                              {coupon.discount_type === 'percentage' ? (
                                <Badge variant="outline" className="gap-1">
                                  <Percent className="h-3 w-3" />
                                  {coupon.discount_value}% off
                                </Badge>
                              ) : (
                                <Badge variant="outline" className="gap-1">
                                  <DollarSign className="h-3 w-3" />
                                  ৳{coupon.discount_value} off
                                </Badge>
                              )}
                            </div>
                          </div>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-destructive hover:text-destructive"
                            onClick={() => removeSavedCoupon(coupon.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>

                        {coupon.description && (
                          <p className="text-sm text-muted-foreground mb-3">{coupon.description}</p>
                        )}

                        {coupon.valid_until && (
                          <div className="flex items-center gap-1 text-xs text-muted-foreground mb-3">
                            <Clock className="h-3 w-3" />
                            Expires: {format(new Date(coupon.valid_until), 'MMM d, yyyy')}
                          </div>
                        )}

                        <div className="flex gap-2">
                          <Button 
                            size="sm" 
                            variant="outline" 
                            className="flex-1"
                            onClick={() => copyCouponCode(coupon.code)}
                          >
                            <Copy className="h-3 w-3 mr-1" />
                            Copy
                          </Button>
                          <Button 
                            size="sm" 
                            variant="outline"
                            onClick={() => openShareDialog(coupon)}
                          >
                            <Share2 className="h-3 w-3" />
                          </Button>
                          <Button 
                            size="sm" 
                            asChild
                            disabled={isInvalid}
                          >
                            <Link to={`/cart-checkout?coupon=${coupon.code}`}>
                              <ShoppingCart className="h-3 w-3 mr-1" />
                              Use
                            </Link>
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-8">
                  <Tag className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-semibold mb-2">No saved coupons</h3>
                  <p className="text-muted-foreground mb-4">
                    Save coupons during checkout to use them later
                  </p>
                  <Button asChild>
                    <Link to="/courses">Browse Courses</Link>
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Available Coupons */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-5 w-5" />
                Available Coupons
              </CardTitle>
            </CardHeader>
            <CardContent>
              {availableCoupons.length > 0 ? (
                <div className="grid gap-4 md:grid-cols-2">
                  {availableCoupons.map((coupon: any) => {
                    const isSaved = isCouponSaved(coupon.id);
                    const isExhausted = coupon.max_uses && coupon.used_count >= coupon.max_uses;
                    
                    if (isExhausted) return null;
                    
                    return (
                      <div 
                        key={coupon.id} 
                        className="p-4 rounded-lg border bg-card hover:border-primary/50 transition-colors"
                      >
                        <div className="flex items-start justify-between mb-2">
                          <p className="font-mono font-bold">{coupon.code}</p>
                          <Badge>
                            {coupon.discount_type === 'percentage' 
                              ? `${coupon.discount_value}% off` 
                              : `৳${coupon.discount_value} off`}
                          </Badge>
                        </div>
                        
                        {coupon.description && (
                          <p className="text-sm text-muted-foreground mb-3">{coupon.description}</p>
                        )}

                        {coupon.valid_until && (
                          <p className="text-xs text-muted-foreground mb-3">
                            Valid until {format(new Date(coupon.valid_until), 'MMM d, yyyy')}
                          </p>
                        )}

                        <div className="flex gap-2">
                          <Button 
                            size="sm" 
                            variant={isSaved ? 'secondary' : 'default'}
                            className="flex-1"
                            onClick={() => isSaved ? removeSavedCoupon(coupon.id) : saveCoupon(coupon.id)}
                          >
                            {isSaved ? 'Saved' : 'Save for Later'}
                          </Button>
                          <Button 
                            size="sm" 
                            variant="outline"
                            onClick={() => copyCouponCode(coupon.code)}
                          >
                            <Copy className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-center text-muted-foreground py-8">
                  No coupons available at the moment
                </p>
              )}
            </CardContent>
          </Card>

          {/* Share Dialog */}
          <Dialog open={shareDialogOpen} onOpenChange={setShareDialogOpen}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Share Coupon</DialogTitle>
              </DialogHeader>
              {selectedCoupon && (
                <div className="space-y-4">
                  <div className="p-4 bg-muted rounded-lg text-center">
                    <p className="font-mono text-2xl font-bold">{selectedCoupon.code}</p>
                    <p className="text-muted-foreground mt-1">
                      {getDiscountText(selectedCoupon)} off
                    </p>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium">Share Link</label>
                    <div className="flex gap-2">
                      <Input 
                        value={generateShareUrl(selectedCoupon.code)} 
                        readOnly 
                        className="font-mono text-sm"
                      />
                      <Button 
                        variant="outline"
                        onClick={() => {
                          navigator.clipboard.writeText(generateShareUrl(selectedCoupon.code));
                          toast({ title: 'Link copied!' });
                        }}
                      >
                        <Copy className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>

                  <div className="flex gap-3 justify-center pt-4">
                    <Button 
                      size="lg"
                      className="bg-[#1877f2] hover:bg-[#1877f2]/90"
                      onClick={() => shareOnFacebook(selectedCoupon.code)}
                    >
                      <Facebook className="h-5 w-5" />
                    </Button>
                    <Button 
                      size="lg"
                      className="bg-[#1da1f2] hover:bg-[#1da1f2]/90"
                      onClick={() => shareOnTwitter(selectedCoupon.code, getDiscountText(selectedCoupon))}
                    >
                      <Twitter className="h-5 w-5" />
                    </Button>
                    <Button 
                      size="lg"
                      className="bg-[#25d366] hover:bg-[#25d366]/90"
                      onClick={() => shareOnWhatsApp(selectedCoupon.code, getDiscountText(selectedCoupon))}
                    >
                      <MessageCircle className="h-5 w-5" />
                    </Button>
                  </div>
                </div>
              )}
            </DialogContent>
          </Dialog>
        </div>
      </section>
    </Layout>
  );
}