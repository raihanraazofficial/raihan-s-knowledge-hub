import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';

export function useWishlist(courseId?: string) {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch all wishlist items for the user
  const { data: wishlistItems = [], isLoading } = useQuery({
    queryKey: ['wishlist', user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from('wishlist')
        .select('*, courses(*)')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });

  // Check if a specific course is in wishlist
  const isInWishlist = courseId 
    ? wishlistItems.some(item => item.course_id === courseId)
    : false;

  // Add to wishlist mutation
  const addToWishlist = useMutation({
    mutationFn: async (courseIdToAdd: string) => {
      if (!user) throw new Error('Must be logged in');
      const { error } = await supabase
        .from('wishlist')
        .insert({ user_id: user.id, course_id: courseIdToAdd });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['wishlist'] });
      toast({ title: 'Added to wishlist' });
    },
    onError: () => {
      toast({ title: 'Failed to add to wishlist', variant: 'destructive' });
    },
  });

  // Remove from wishlist mutation
  const removeFromWishlist = useMutation({
    mutationFn: async (courseIdToRemove: string) => {
      if (!user) throw new Error('Must be logged in');
      const { error } = await supabase
        .from('wishlist')
        .delete()
        .eq('user_id', user.id)
        .eq('course_id', courseIdToRemove);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['wishlist'] });
      toast({ title: 'Removed from wishlist' });
    },
    onError: () => {
      toast({ title: 'Failed to remove from wishlist', variant: 'destructive' });
    },
  });

  const toggleWishlist = (courseIdToToggle: string) => {
    if (!user) {
      toast({ title: 'Please log in to save courses', variant: 'destructive' });
      return;
    }
    const isCurrentlyInWishlist = wishlistItems.some(item => item.course_id === courseIdToToggle);
    if (isCurrentlyInWishlist) {
      removeFromWishlist.mutate(courseIdToToggle);
    } else {
      addToWishlist.mutate(courseIdToToggle);
    }
  };

  return {
    wishlistItems,
    isLoading,
    isInWishlist,
    toggleWishlist,
    addToWishlist: addToWishlist.mutate,
    removeFromWishlist: removeFromWishlist.mutate,
    isPending: addToWishlist.isPending || removeFromWishlist.isPending,
  };
}
