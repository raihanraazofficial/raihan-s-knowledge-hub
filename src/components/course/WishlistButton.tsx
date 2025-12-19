import { Heart } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useWishlist } from '@/hooks/useWishlist';
import { cn } from '@/lib/utils';

interface WishlistButtonProps {
  courseId: string;
  variant?: 'icon' | 'full';
  className?: string;
}

export function WishlistButton({ courseId, variant = 'icon', className }: WishlistButtonProps) {
  const { isInWishlist, toggleWishlist, isPending } = useWishlist(courseId);

  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    toggleWishlist(courseId);
  };

  if (variant === 'full') {
    return (
      <Button
        variant="outline"
        onClick={handleClick}
        disabled={isPending}
        className={cn(
          'border-slate-600 hover:border-amber-500/50',
          isInWishlist && 'border-red-500 text-red-500 hover:border-red-400',
          className
        )}
      >
        <Heart className={cn('h-4 w-4 mr-2', isInWishlist && 'fill-current')} />
        {isInWishlist ? 'Saved' : 'Save'}
      </Button>
    );
  }

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={handleClick}
      disabled={isPending}
      className={cn(
        'h-9 w-9 hover:bg-slate-700',
        isInWishlist && 'text-red-500',
        className
      )}
    >
      <Heart className={cn('h-5 w-5', isInWishlist && 'fill-current')} />
    </Button>
  );
}
