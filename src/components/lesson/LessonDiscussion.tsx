import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { MessageSquare, Send, Reply, CheckCircle2 } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';

interface LessonDiscussionProps {
  lessonId: string;
}

interface Discussion {
  id: string;
  content: string;
  is_answer: boolean;
  upvotes: number;
  created_at: string;
  user_id: string;
  parent_id: string | null;
  profiles?: {
    full_name: string | null;
    avatar_url: string | null;
  };
  replies?: Discussion[];
}

export function LessonDiscussion({ lessonId }: LessonDiscussionProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [newPost, setNewPost] = useState('');
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [replyContent, setReplyContent] = useState('');

  const { data: discussions, isLoading } = useQuery({
    queryKey: ['lesson-discussions', lessonId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('lesson_discussions')
        .select(`
          id, content, is_answer, upvotes, created_at, user_id, parent_id,
          profiles:user_id (full_name, avatar_url)
        `)
        .eq('lesson_id', lessonId)
        .order('created_at', { ascending: true });
      
      if (error) throw error;

      // Organize into threads
      const topLevel: Discussion[] = [];
      const replies: Record<string, Discussion[]> = {};

      (data || []).forEach((item: any) => {
        if (item.parent_id) {
          if (!replies[item.parent_id]) replies[item.parent_id] = [];
          replies[item.parent_id].push(item);
        } else {
          topLevel.push({ ...item, replies: [] });
        }
      });

      topLevel.forEach((post) => {
        post.replies = replies[post.id] || [];
      });

      return topLevel;
    },
  });

  const postMutation = useMutation({
    mutationFn: async ({ content, parentId }: { content: string; parentId?: string }) => {
      if (!user) throw new Error('Not logged in');
      
      // Insert discussion
      const { data: newPost, error } = await supabase
        .from('lesson_discussions')
        .insert({
          lesson_id: lessonId,
          user_id: user.id,
          content,
          parent_id: parentId || null,
        })
        .select('id')
        .single();
      if (error) throw error;

      // If this is a reply, send email notification to the parent post author
      if (parentId) {
        const parentPost = discussions?.find(d => d.id === parentId);
        if (parentPost && parentPost.user_id !== user.id) {
          // Get parent user's email
          const { data: parentProfile } = await supabase
            .from('profiles')
            .select('email, full_name')
            .eq('id', parentPost.user_id)
            .single();

          if (parentProfile?.email) {
            // Get current user's name
            const { data: currentProfile } = await supabase
              .from('profiles')
              .select('full_name')
              .eq('id', user.id)
              .single();

            // Send notification
            await supabase.functions.invoke('send-notification', {
              body: {
                type: 'discussion_reply',
                to: parentProfile.email,
                customerName: parentProfile.full_name || 'Student',
                productName: 'Lesson Discussion',
                lessonTitle: 'Course Lesson',
                commentAuthor: currentProfile?.full_name || 'A student',
                commentContent: content.substring(0, 200),
              }
            });
          }
        }
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['lesson-discussions', lessonId] });
      setNewPost('');
      setReplyContent('');
      setReplyingTo(null);
      toast({ title: 'Posted successfully' });
    },
    onError: (error: Error) => {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    },
  });

  const handleSubmitPost = () => {
    if (!newPost.trim()) return;
    postMutation.mutate({ content: newPost });
  };

  const handleSubmitReply = (parentId: string) => {
    if (!replyContent.trim()) return;
    postMutation.mutate({ content: replyContent, parentId });
  };

  const renderPost = (post: Discussion, isReply = false) => (
    <div key={post.id} className={`${isReply ? 'ml-12 mt-3' : ''}`}>
      <Card className={isReply ? 'border-l-2 border-l-primary/30' : ''}>
        <CardContent className="pt-4">
          <div className="flex gap-3">
            <Avatar className="h-8 w-8">
              <AvatarImage src={post.profiles?.avatar_url || undefined} />
              <AvatarFallback className="text-xs">
                {post.profiles?.full_name?.charAt(0) || 'U'}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <span className="font-medium text-sm">{post.profiles?.full_name || 'Anonymous'}</span>
                {post.is_answer && (
                  <Badge className="bg-green-500 text-xs">
                    <CheckCircle2 className="h-3 w-3 mr-1" />
                    Answer
                  </Badge>
                )}
                <span className="text-xs text-muted-foreground">
                  {new Date(post.created_at).toLocaleDateString()}
                </span>
              </div>
              <p className="mt-2 text-sm">{post.content}</p>
              {!isReply && (
                <div className="mt-3 flex items-center gap-4">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 text-xs"
                    onClick={() => setReplyingTo(replyingTo === post.id ? null : post.id)}
                  >
                    <Reply className="h-3 w-3 mr-1" />
                    Reply ({post.replies?.length || 0})
                  </Button>
                </div>
              )}
            </div>
          </div>

          {/* Reply Form */}
          {replyingTo === post.id && (
            <div className="mt-4 ml-11 flex gap-2">
              <Textarea
                value={replyContent}
                onChange={(e) => setReplyContent(e.target.value)}
                placeholder="Write a reply..."
                rows={2}
                className="text-sm"
              />
              <Button
                size="sm"
                onClick={() => handleSubmitReply(post.id)}
                disabled={postMutation.isPending}
              >
                <Send className="h-3 w-3" />
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Replies */}
      {post.replies?.map((reply) => renderPost(reply, true))}
    </div>
  );

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MessageSquare className="h-5 w-5" />
            Discussion ({discussions?.length || 0})
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex gap-3">
            <Avatar className="h-8 w-8">
              <AvatarFallback className="text-xs">
                {user?.email?.charAt(0)?.toUpperCase() || 'U'}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 flex gap-2">
              <Textarea
                value={newPost}
                onChange={(e) => setNewPost(e.target.value)}
                placeholder="Ask a question or share something..."
                rows={2}
              />
              <Button
                onClick={handleSubmitPost}
                disabled={!newPost.trim() || postMutation.isPending}
              >
                <Send className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Discussion Posts */}
      <div className="space-y-4">
        {isLoading ? (
          Array.from({ length: 3 }).map((_, i) => (
            <Card key={i}>
              <CardContent className="pt-4">
                <div className="flex gap-3">
                  <Skeleton className="h-8 w-8 rounded-full" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-32" />
                    <Skeleton className="h-12 w-full" />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        ) : discussions?.length === 0 ? (
          <Card>
            <CardContent className="py-8 text-center text-muted-foreground">
              No discussions yet. Start a conversation!
            </CardContent>
          </Card>
        ) : (
          discussions?.map((post) => renderPost(post))
        )}
      </div>
    </div>
  );
}
