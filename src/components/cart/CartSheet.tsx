import { Link } from 'react-router-dom';
import { useCart } from '@/hooks/useCart';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { ShoppingCart, Trash2, X } from 'lucide-react';

export function CartSheet() {
  const { items, removeItem, totalPrice, itemCount, clearCart } = useCart();

  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="relative text-amber-400 hover:text-amber-300 hover:bg-amber-500/20">
          <ShoppingCart className="h-5 w-5" />
          {itemCount > 0 && (
            <Badge className="absolute -top-1 -right-1 h-5 w-5 p-0 flex items-center justify-center bg-amber-500 text-slate-900 text-xs font-bold">
              {itemCount}
            </Badge>
          )}
        </Button>
      </SheetTrigger>
      <SheetContent className="w-full sm:max-w-lg">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            <ShoppingCart className="h-5 w-5" />
            Shopping Cart ({itemCount})
          </SheetTitle>
        </SheetHeader>

        {items.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 text-muted-foreground">
            <ShoppingCart className="h-12 w-12 mb-4 opacity-50" />
            <p>Your cart is empty</p>
            <div className="flex gap-2 mt-2">
              <Link to="/courses">
                <Button className="bg-primary hover:bg-primary/90 text-primary-foreground">Browse Courses</Button>
              </Link>
              <Link to="/digital-products">
                <Button variant="outline">Browse Products</Button>
              </Link>
            </div>
          </div>
        ) : (
          <>
            <ScrollArea className="flex-1 mt-4 -mx-6 px-6" style={{ height: 'calc(100vh - 250px)' }}>
              <div className="space-y-4">
                {items.map(item => (
                  <div key={item.id} className="flex gap-4 p-3 bg-muted/50 rounded-lg">
                    <img
                      src={item.image || 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=100&h=100&fit=crop'}
                      alt={item.title}
                      className="w-16 h-16 object-cover rounded"
                    />
                    <div className="flex-1 min-w-0">
                      <h4 className="font-medium text-sm line-clamp-2">{item.title}</h4>
                      <Badge variant="outline" className="mt-1 text-xs">
                        {item.type === 'course' ? 'Course' : 'Product'}
                      </Badge>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-amber-500 font-bold">৳{item.price}</span>
                        {item.originalPrice && item.originalPrice > item.price && (
                          <span className="text-xs text-muted-foreground line-through">৳{item.originalPrice}</span>
                        )}
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-destructive"
                      onClick={() => removeItem(item.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
            </ScrollArea>

            <div className="border-t pt-4 mt-4 space-y-4">
              <div className="flex justify-between items-center text-lg font-bold">
                <span>Total</span>
                <span className="text-amber-500">৳{totalPrice}</span>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" className="flex-1" onClick={clearCart}>
                  <X className="h-4 w-4 mr-2" />
                  Clear Cart
                </Button>
                <Button asChild className="flex-1 bg-amber-500 hover:bg-amber-600 text-slate-900">
                  <Link to="/cart-checkout">Checkout</Link>
                </Button>
              </div>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}