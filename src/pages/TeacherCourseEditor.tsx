import { useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Layout } from '@/components/layout/Layout';
import { Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

// Import the course editor content component
import CourseEditorComponent from '@/pages/admin/CourseEditor';

export default function TeacherCourseEditor() {
  const { id } = useParams();
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  // Check if user has teacher role
  const { data: hasTeacherRole, isLoading: roleLoading } = useQuery({
    queryKey: ['user-teacher-role', user?.id],
    queryFn: async () => {
      if (!user) return false;
      const { data, error } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', user.id)
        .in('role', ['teacher', 'admin']);
      if (error) throw error;
      return data && data.length > 0;
    },
    enabled: !!user,
  });

  // Check if user has access to this course (is primary teacher or co-instructor)
  const { data: hasAccess, isLoading: accessLoading } = useQuery({
    queryKey: ['course-teacher-access', id, user?.id],
    queryFn: async () => {
      if (!user || !id || id === 'new') return true; // New course = allow
      
      // Check if primary teacher
      const { data: course, error } = await supabase
        .from('courses')
        .select('teacher_id')
        .eq('id', id)
        .single();
      
      if (error) return false;
      if (course?.teacher_id === user.id) return true;
      
      // Check if co-instructor
      const { data: coInstructor } = await supabase
        .from('course_teachers')
        .select('id')
        .eq('course_id', id)
        .eq('user_id', user.id)
        .single();
      
      return !!coInstructor;
    },
    enabled: !!user && !!id && hasTeacherRole === true,
  });

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/auth', { replace: true });
    }
  }, [authLoading, user, navigate]);

  useEffect(() => {
    if (!roleLoading && hasTeacherRole === false) {
      toast({
        title: 'Access denied',
        description: 'You need teacher role to access this page.',
        variant: 'destructive',
      });
      navigate('/', { replace: true });
    }
  }, [roleLoading, hasTeacherRole, navigate, toast]);

  useEffect(() => {
    if (!accessLoading && hasAccess === false) {
      toast({
        title: 'Access denied',
        description: 'You do not have access to edit this course.',
        variant: 'destructive',
      });
      navigate('/teacher', { replace: true });
    }
  }, [accessLoading, hasAccess, navigate, toast]);

  if (authLoading || roleLoading || accessLoading) {
    return (
      <Layout>
        <div className="min-h-screen flex items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-amber-400" />
        </div>
      </Layout>
    );
  }

  if (!hasTeacherRole || !hasAccess) {
    return null;
  }

  return (
    <Layout>
      <div className="container py-8">
        <CourseEditorComponent />
      </div>
    </Layout>
  );
}
