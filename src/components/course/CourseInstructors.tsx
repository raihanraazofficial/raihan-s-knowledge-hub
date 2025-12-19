import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { User } from 'lucide-react';

interface CourseInstructorsProps {
  teacherId: string | null;
  courseId: string;
}

export function CourseInstructors({ teacherId, courseId }: CourseInstructorsProps) {
  // Fetch primary teacher profile using public_profiles view
  const { data: primaryTeacher, isLoading: primaryLoading } = useQuery({
    queryKey: ['course-primary-teacher', teacherId],
    queryFn: async () => {
      if (!teacherId) return null;
      const { data, error } = await supabase
        .from('public_profiles')
        .select('*')
        .eq('id', teacherId)
        .maybeSingle();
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
        .from('public_profiles')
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
      <div className="mt-6 pt-6 border-t border-slate-700">
        <Skeleton className="h-16 w-full bg-slate-700" />
      </div>
    );
  }

  // Combine and deduplicate instructors (primary teacher might also be in course_teachers)
  const primaryInstructor = primaryTeacher ? { ...primaryTeacher, role: 'primary' } : null;
  const coInstructorIds = new Set(coInstructors.map(c => c.id));
  
  const allInstructors = [
    ...(primaryInstructor && !coInstructorIds.has(primaryInstructor.id) ? [primaryInstructor] : []),
    ...coInstructors.map(c => c.id === teacherId ? { ...c, role: 'primary' } : c)
  ];

  if (allInstructors.length === 0) return null;

  return (
    <div className="mt-6 pt-6 border-t border-slate-700">
      <h4 className="text-white font-semibold flex items-center gap-2 mb-4">
        <User className="h-4 w-4 text-amber-400" />
        Instructors
      </h4>
      <div className="space-y-3">
        {allInstructors.map((instructor) => (
          <div key={instructor.id} className="flex items-center gap-3">
            <Avatar className="h-10 w-10">
              <AvatarImage src={instructor.avatar_url || undefined} />
              <AvatarFallback className="bg-amber-500/20 text-amber-400 text-sm">
                {instructor.full_name?.charAt(0) || 'I'}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-medium text-white text-sm">{instructor.full_name || 'Instructor'}</span>
                {instructor.role === 'primary' && (
                  <Badge className="bg-amber-500 text-slate-900 text-xs">Lead</Badge>
                )}
              </div>
              {instructor.bio && (
                <p className="text-xs text-slate-400 truncate">{instructor.bio}</p>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
