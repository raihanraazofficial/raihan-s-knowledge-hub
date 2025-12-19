import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { User } from 'lucide-react';

interface CourseInstructorsProps {
  teacherId: string | null;
  courseId: string;
}

export function CourseInstructors({ teacherId, courseId }: CourseInstructorsProps) {
  // Fetch primary teacher profile
  const { data: primaryTeacher, isLoading: primaryLoading } = useQuery({
    queryKey: ['course-primary-teacher', teacherId],
    queryFn: async () => {
      if (!teacherId) return null;
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', teacherId)
        .single();
      if (error) throw error;
      return data;
    },
    enabled: !!teacherId,
  });

  // Fetch co-instructors
  const { data: coInstructors = [], isLoading: coLoading } = useQuery({
    queryKey: ['course-co-instructors', courseId],
    queryFn: async () => {
      const { data: courseTeachers, error } = await supabase
        .from('course_teachers')
        .select('user_id, role')
        .eq('course_id', courseId);
      if (error) throw error;
      
      if (!courseTeachers || courseTeachers.length === 0) return [];
      
      const userIds = courseTeachers.map(ct => ct.user_id);
      const { data: profiles } = await supabase
        .from('profiles')
        .select('*')
        .in('id', userIds);
      
      return (profiles || []).map(profile => ({
        ...profile,
        role: courseTeachers.find(ct => ct.user_id === profile.id)?.role || 'co_instructor'
      }));
    },
  });

  const isLoading = primaryLoading || coLoading;

  if (isLoading) {
    return (
      <Card className="bg-slate-800/50 border-slate-700">
        <CardHeader>
          <CardTitle className="text-white">Instructors</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <Skeleton className="h-20 w-full bg-slate-700" />
          </div>
        </CardContent>
      </Card>
    );
  }

  const allInstructors = [
    ...(primaryTeacher ? [{ ...primaryTeacher, role: 'primary' }] : []),
    ...coInstructors
  ];

  if (allInstructors.length === 0) return null;

  return (
    <Card className="bg-slate-800/50 border-slate-700 relative z-0">
      <CardHeader>
        <CardTitle className="text-white flex items-center gap-2">
          <User className="h-5 w-5 text-amber-400" />
          Instructors
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {allInstructors.map((instructor) => (
          <div key={instructor.id} className="flex items-start gap-4 p-4 bg-slate-800/50 rounded-lg">
            <Avatar className="h-14 w-14">
              <AvatarImage src={instructor.avatar_url || undefined} />
              <AvatarFallback className="bg-amber-500/20 text-amber-400">
                {instructor.full_name?.charAt(0) || 'I'}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <h4 className="font-semibold text-white">{instructor.full_name || 'Instructor'}</h4>
                {instructor.role === 'primary' && (
                  <Badge className="bg-amber-500 text-slate-900 text-xs">Lead</Badge>
                )}
              </div>
              {instructor.bio && (
                <p className="text-sm text-slate-400 line-clamp-2">{instructor.bio}</p>
              )}
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
