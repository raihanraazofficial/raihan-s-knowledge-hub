import { Layout } from '@/components/layout/Layout';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Link } from 'react-router-dom';
import { Star, Download, Loader2, ShoppingCart } from 'lucide-react';
import { AnimatedSection } from '@/hooks/useScrollAnimation';
import { useCart } from '@/hooks/useCart';

export default function DigitalProducts() {
  const { addItem, isInCart } = useCart();
  const { data: products = [], isLoading } = useQuery({
    queryKey: ['all-digital-products'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('digital_resources')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  return (
    <Layout>
      <section className="py-20 bg-background">
        <div className="container">
          <AnimatedSection animation="fade-up" className="text-center mb-12">
            <div className="w-12 h-1 bg-amber-500 mx-auto mb-6" />
            <h1 className="text-4xl md:text-5xl font-bold text-foreground mb-4 font-serif">
              Digital Products
            </h1>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
              eBooks, templates, code repositories, and professional resources
            </p>
          </AnimatedSection>

          {isLoading ? (
            <div className="flex justify-center py-20">
              <Loader2 className="h-8 w-8 animate-spin text-amber-400" />
            </div>
          ) : products.length === 0 ? (
            <div className="text-center py-20">
              <p className="text-muted-foreground text-lg">No products available yet. Check back soon!</p>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
              {products.map((product, index) => (
                <AnimatedSection key={product.id} animation="fade-up" delay={index * 100}>
                  <Card className="bg-card border-border overflow-hidden hover:border-amber-500/50 transition-all duration-300 h-full flex flex-col">
                    <Link to={`/products/${product.slug}`} className="relative block group">
                      <img
                        src={product.featured_image || 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=800&h=400&fit=crop'}
                        alt={product.title}
                        className="w-full h-48 object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center">
                        <span className="text-white font-medium">View Details →</span>
                      </div>
                      {product.is_featured && (
                        <Badge className="absolute top-4 left-4 bg-emerald-500 text-white">
                          Featured
                        </Badge>
                      )}
                      {product.original_price && product.original_price > product.price && (
                        <Badge className="absolute top-4 left-4 bg-red-500 text-white" style={{ left: product.is_featured ? '100px' : '16px' }}>
                          {Math.round(((product.original_price - product.price) / product.original_price) * 100)}% OFF
                        </Badge>
                      )}
                      <Badge className="absolute top-4 right-4 bg-muted text-muted-foreground">
                        {product.resource_type || 'Digital'}
                      </Badge>
                    </Link>
                    <CardHeader className="pb-2">
                      <Link to={`/products/${product.slug}`}>
                        <h3 className="text-xl font-semibold text-foreground line-clamp-2 hover:text-amber-400 transition-colors">
                          {product.title}
                        </h3>
                      </Link>
                    </CardHeader>
                    <CardContent className="flex-1">
                      <p className="text-muted-foreground text-sm line-clamp-2 mb-4">{product.description}</p>
                      <div className="flex items-center gap-4 text-sm text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Download className="h-4 w-4" />
                          {product.reviews_count || 0} reviews
                        </span>
                        <span className="flex items-center gap-1 text-amber-400">
                          <Star className="h-4 w-4 fill-current" />
                          {product.rating || 0}
                        </span>
                      </div>
                    </CardContent>
                    <CardFooter className="pt-4 border-t border-border">
                      <div className="flex items-center justify-between w-full">
                        <div className="flex items-center gap-2">
                          <span className="text-2xl font-bold text-amber-500">৳{product.price}</span>
                          {product.original_price && product.original_price > product.price && (
                            <span className="text-sm text-muted-foreground line-through">৳{product.original_price}</span>
                          )}
                        </div>
                        <div className="flex gap-2">
                        <Button 
                            className="bg-primary hover:bg-primary/90 text-primary-foreground"
                            onClick={() => addItem({
                              id: product.id,
                              type: 'product',
                              title: product.title,
                              price: product.price,
                              originalPrice: product.original_price || undefined,
                              image: product.featured_image || undefined,
                              slug: product.slug,
                            })}
                            disabled={isInCart(product.id)}
                          >
                            <ShoppingCart className="h-4 w-4" />
                          </Button>
                          <Button asChild className="bg-amber-500 hover:bg-amber-600 text-slate-900">
                            <Link to={`/checkout/product/${product.id}`}>Buy Now</Link>
                          </Button>
                        </div>
                      </div>
                    </CardFooter>
                  </Card>
                </AnimatedSection>
              ))}
            </div>
          )}
        </div>
      </section>
    </Layout>
  );
}