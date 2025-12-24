import { useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { Layout } from '@/components/layout/Layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useCart } from '@/hooks/useCart';
import { useToast } from '@/hooks/use-toast';
import {
  ArrowLeft, Loader2, Star, ShoppingCart, Download, Package,
  Truck, Shield, CheckCircle, Tag, Box, Scale, Heart, Share2, FileText, Info
} from 'lucide-react';
import { MarkdownRenderer } from '@/components/blog/MarkdownRenderer';
import { AnimatedSection } from '@/hooks/useScrollAnimation';
import { ProductShare } from '@/components/product/ProductShare';
import { ProductReviews } from '@/components/product/ProductReviews';
import { AIInsights } from '@/components/ai/AIInsights';
import SEOHead from '@/components/SEOHead';

export default function ProductDetail() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { addItem, isInCart } = useCart();
  const [selectedImage, setSelectedImage] = useState(0);

  // Fetch product details
  const { data: product, isLoading } = useQuery({
    queryKey: ['product', slug],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('digital_resources')
        .select('*')
        .eq('slug', slug)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!slug,
  });

  // Fetch related products
  const { data: relatedProducts = [] } = useQuery({
    queryKey: ['related-products', product?.category],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('digital_resources')
        .select('*')
        .eq('category', product?.category)
        .neq('id', product?.id)
        .limit(4);
      if (error) throw error;
      return data;
    },
    enabled: !!product?.category,
  });

  if (isLoading) {
    return (
      <Layout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <Loader2 className="h-12 w-12 animate-spin text-primary" />
        </div>
      </Layout>
    );
  }

  if (!product) {
    return (
      <Layout>
        <div className="container py-20 text-center">
          <h1 className="text-3xl font-bold mb-4">Product Not Found</h1>
          <p className="text-muted-foreground mb-6">This product is currently unavailable.</p>
          <Button asChild>
            <Link to="/products">
              <ArrowLeft className="mr-2 h-4 w-4" /> Back to Products
            </Link>
          </Button>
        </div>
      </Layout>
    );
  }

  const discount = product.original_price 
    ? Math.round(((product.original_price - product.price) / product.original_price) * 100) 
    : 0;

  const handleAddToCart = () => {
    addItem({
      id: product.id,
      type: 'product',
      title: product.title,
      price: product.price,
      originalPrice: product.original_price || undefined,
      image: product.featured_image || undefined,
      slug: product.slug,
    });
    toast({
      title: "Added to Cart",
      description: `${product.title} has been added to your cart.`,
    });
  };

  return (
    <Layout>
      <SEOHead 
        title={product.title}
        description={product.description || `Buy ${product.title} from Raihan Raaz`}
        image={product.featured_image || undefined}
        url={`/products/${product.slug}`}
        type="product"
        keywords={product.tags || ['Product', 'Digital Resource', 'Raihan Raaz']}
      />
      
      {/* Breadcrumb */}
      <div className="bg-muted/30 py-4">
        <div className="container">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Link to="/" className="hover:text-primary transition-colors">Home</Link>
            <span>/</span>
            <Link to="/products" className="hover:text-primary transition-colors">Products</Link>
            <span>/</span>
            <span className="text-foreground font-medium truncate">{product.title}</span>
          </div>
        </div>
      </div>

      <section className="py-8 md:py-12">
        <div className="container">
          <div className="grid lg:grid-cols-2 gap-8 lg:gap-12">
            {/* Product Image */}
            <AnimatedSection animation="slide-right">
              <div className="space-y-4">
                <div className="relative aspect-square rounded-2xl overflow-hidden bg-muted">
                  <img
                    src={product.featured_image || 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=800&h=800&fit=crop'}
                    alt={product.title}
                    className="w-full h-full object-cover"
                  />
                  {product.is_featured && (
                    <Badge className="absolute top-4 left-4 bg-emerald-500 text-white">
                      Featured
                    </Badge>
                  )}
                  {discount > 0 && (
                    <Badge className="absolute top-4 right-4 bg-rose-500 text-white text-lg px-3 py-1">
                      {discount}% OFF
                    </Badge>
                  )}
                </div>
              </div>
            </AnimatedSection>

            {/* Product Info */}
            <AnimatedSection animation="slide-left">
              <div className="space-y-6">
                {/* Category & Type */}
                <div className="flex flex-wrap gap-2">
                  {product.category && (
                    <Badge variant="secondary">{product.category}</Badge>
                  )}
                  <Badge variant="outline">
                    {product.is_physical ? 'Physical Product' : 'Digital Product'}
                  </Badge>
                  {product.resource_type && (
                    <Badge variant="outline">{product.resource_type}</Badge>
                  )}
                </div>

                {/* Title */}
                <h1 className="text-3xl md:text-4xl font-bold">{product.title}</h1>

                {/* Rating & Sales */}
                <div className="flex items-center gap-6 text-sm">
                  <div className="flex items-center gap-1">
                    <Star className="h-5 w-5 fill-amber-400 text-amber-400" />
                    <span className="font-medium">{product.rating || 0}</span>
                    <span className="text-muted-foreground">({product.reviews_count || 0} reviews)</span>
                  </div>
                  <div className="flex items-center gap-1 text-muted-foreground">
                    <Download className="h-4 w-4" />
                    <span>{product.sales_count || 0} sales</span>
                  </div>
                  <div className="flex items-center gap-2 ml-auto">
                    <ProductShare productTitle={product.title} productSlug={product.slug} />
                  </div>
                </div>

                {/* Price */}
                <div className="flex items-baseline gap-3">
                  <span className="text-4xl font-bold text-primary">৳{product.price}</span>
                  {product.original_price && product.original_price > product.price && (
                    <span className="text-xl text-muted-foreground line-through">৳{product.original_price}</span>
                  )}
                </div>

                {/* Description */}
                <p className="text-muted-foreground leading-relaxed">
                  {product.description}
                </p>

                {/* Stock Info for Physical Products */}
                {product.is_physical && (
                  <div className="flex items-center gap-2 p-3 bg-muted/50 rounded-lg">
                    <Package className="h-5 w-5 text-primary" />
                    <span>
                      Stock: {product.stock_quantity && product.stock_quantity > 0 ? (
                        <span className="text-emerald-600 font-medium">{product.stock_quantity} in stock</span>
                      ) : (
                        <span className="text-rose-500 font-medium">Out of stock</span>
                      )}
                    </span>
                  </div>
                )}

                {/* Action Buttons */}
                <div className="flex flex-col sm:flex-row gap-4">
                  <Button
                    size="lg"
                    className="flex-1"
                    onClick={handleAddToCart}
                    disabled={isInCart(product.id) || (product.is_physical && (!product.stock_quantity || product.stock_quantity <= 0))}
                  >
                    {isInCart(product.id) ? (
                      <>
                        <CheckCircle className="mr-2 h-5 w-5" /> In Cart
                      </>
                    ) : (
                      <>
                        <ShoppingCart className="mr-2 h-5 w-5" /> Add to Cart
                      </>
                    )}
                  </Button>
                  <Button
                    size="lg"
                    variant="default"
                    className="flex-1 bg-primary hover:bg-primary/90"
                    asChild
                    disabled={product.is_physical && (!product.stock_quantity || product.stock_quantity <= 0)}
                  >
                    <Link to={`/checkout/product/${product.id}`}>
                      Buy Now
                    </Link>
                  </Button>
                </div>

                <Separator />

                {/* Product Details */}
                <div className="grid grid-cols-2 gap-4">
                  {product.sku && (
                    <div className="flex items-center gap-2">
                      <Tag className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm">SKU: {product.sku}</span>
                    </div>
                  )}
                  {product.weight_kg && (
                    <div className="flex items-center gap-2">
                      <Scale className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm">Weight: {product.weight_kg} kg</span>
                    </div>
                  )}
                  {product.dimensions && (
                    <div className="flex items-center gap-2">
                      <Box className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm">Dimensions: {product.dimensions}</span>
                    </div>
                  )}
                </div>

                {/* Tags */}
                {product.tags && product.tags.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {product.tags.map((tag: string, index: number) => (
                      <Badge key={index} variant="outline" className="text-xs">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                )}

                {/* Trust Badges */}
                <div className="grid grid-cols-3 gap-4 pt-4">
                  <div className="text-center p-3 bg-muted/30 rounded-lg">
                    <Shield className="h-6 w-6 mx-auto mb-2 text-emerald-500" />
                    <p className="text-xs font-medium">Secure Payment</p>
                  </div>
                  <div className="text-center p-3 bg-muted/30 rounded-lg">
                    <Truck className="h-6 w-6 mx-auto mb-2 text-blue-500" />
                    <p className="text-xs font-medium">Fast Delivery</p>
                  </div>
                  <div className="text-center p-3 bg-muted/30 rounded-lg">
                    <CheckCircle className="h-6 w-6 mx-auto mb-2 text-amber-500" />
                    <p className="text-xs font-medium">Guarantee</p>
                  </div>
                </div>
              </div>
            </AnimatedSection>
          </div>
        </div>
      </section>

      {/* Product Details Tabs */}
      <section className="py-12">
        <div className="container">
          <Tabs defaultValue="description" className="w-full">
            <TabsList className="grid w-full md:w-auto md:inline-grid grid-cols-3 gap-2">
              <TabsTrigger value="description" className="gap-2">
                <FileText className="h-4 w-4" /> Description
              </TabsTrigger>
              <TabsTrigger value="details" className="gap-2">
                <Info className="h-4 w-4" /> Details
              </TabsTrigger>
              <TabsTrigger value="reviews" className="gap-2">
                <Star className="h-4 w-4" /> Reviews
              </TabsTrigger>
            </TabsList>
            
            <TabsContent value="description" className="mt-6">
              <Card>
                <CardContent className="p-6 prose prose-slate dark:prose-invert max-w-none">
                  {product.description ? (
                    <MarkdownRenderer content={product.description} />
                  ) : (
                    <p className="text-muted-foreground">Detailed description will be added soon.</p>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
            
            <TabsContent value="details" className="mt-6">
              <Card>
                <CardContent className="p-6">
                  <div className="grid md:grid-cols-2 gap-6">
                    <div className="space-y-4">
                      <h3 className="font-semibold text-lg mb-4">Product Information</h3>
                      <div className="space-y-3">
                        {product.sku && (
                          <div className="flex justify-between py-2 border-b">
                            <span className="text-muted-foreground">SKU</span>
                            <span className="font-medium">{product.sku}</span>
                          </div>
                        )}
                        <div className="flex justify-between py-2 border-b">
                          <span className="text-muted-foreground">Category</span>
                          <span className="font-medium">{product.category || 'General'}</span>
                        </div>
                        <div className="flex justify-between py-2 border-b">
                          <span className="text-muted-foreground">Type</span>
                          <span className="font-medium">{product.is_physical ? 'Physical' : 'Digital'}</span>
                        </div>
                        {product.weight_kg && (
                          <div className="flex justify-between py-2 border-b">
                            <span className="text-muted-foreground">Weight</span>
                            <span className="font-medium">{product.weight_kg} kg</span>
                          </div>
                        )}
                        {product.dimensions && (
                          <div className="flex justify-between py-2 border-b">
                            <span className="text-muted-foreground">Dimensions</span>
                            <span className="font-medium">{product.dimensions}</span>
                          </div>
                        )}
                        {product.is_physical && (
                          <div className="flex justify-between py-2 border-b">
                            <span className="text-muted-foreground">Stock</span>
                            <span className={`font-medium ${(product.stock_quantity || 0) > 0 ? 'text-emerald-600' : 'text-rose-500'}`}>
                              {(product.stock_quantity || 0) > 0 ? `${product.stock_quantity} in stock` : 'Out of stock'}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                    
                    <div className="space-y-4">
                      <h3 className="font-semibold text-lg mb-4">Delivery & Payment</h3>
                      <div className="space-y-3">
                        <div className="flex items-start gap-3 p-3 bg-muted/30 rounded-lg">
                          <Truck className="h-5 w-5 text-blue-500 mt-0.5" />
                          <div>
                            <p className="font-medium">Delivery</p>
                            <p className="text-sm text-muted-foreground">
                              {product.is_physical ? 'Inside Dhaka 2-3 days, Outside 3-5 days' : 'Instant Download'}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-start gap-3 p-3 bg-muted/30 rounded-lg">
                          <Shield className="h-5 w-5 text-emerald-500 mt-0.5" />
                          <div>
                            <p className="font-medium">Payment</p>
                            <p className="text-sm text-muted-foreground">bKash, Nagad, Rocket, Bank Transfer</p>
                          </div>
                        </div>
                        <div className="flex items-start gap-3 p-3 bg-muted/30 rounded-lg">
                          <CheckCircle className="h-5 w-5 text-amber-500 mt-0.5" />
                          <div>
                            <p className="font-medium">Guarantee</p>
                            <p className="text-sm text-muted-foreground">100% Original Product</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
            
            <TabsContent value="reviews" className="mt-6">
              <ProductReviews productId={product.id} />
            </TabsContent>
          </Tabs>

          {/* AI Insights */}
          <AIInsights
            type="product"
            title={product.title}
            description={product.description || ''}
            extraContext={`Price: ৳${product.price}, Category: ${product.category || 'General'}, Type: ${product.is_physical ? 'Physical' : 'Digital'}, Rating: ${product.rating || 0}, Sales: ${product.sales_count || 0}, Stock: ${product.stock_quantity || 'N/A'}`}
            className="mt-8"
          />
        </div>
      </section>

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <section className="py-12 bg-muted/20">
          <div className="container">
            <h2 className="text-2xl font-bold mb-8">Related Products</h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {relatedProducts.map((relatedProduct) => (
                <Card key={relatedProduct.id} className="overflow-hidden hover:shadow-lg transition-shadow">
                  <Link to={`/products/${relatedProduct.slug}`}>
                    <div className="aspect-video relative">
                      <img
                        src={relatedProduct.featured_image || 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=400&h=225&fit=crop'}
                        alt={relatedProduct.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <CardContent className="p-4">
                      <h3 className="font-semibold line-clamp-2 mb-2">{relatedProduct.title}</h3>
                      <div className="flex items-center justify-between">
                        <span className="text-lg font-bold text-primary">৳{relatedProduct.price}</span>
                        <div className="flex items-center gap-1">
                          <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                          <span className="text-sm">{relatedProduct.rating || 0}</span>
                        </div>
                      </div>
                    </CardContent>
                  </Link>
                </Card>
              ))}
            </div>
          </div>
        </section>
      )}
    </Layout>
  );
}
