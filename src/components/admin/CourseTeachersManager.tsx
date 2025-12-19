import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { Plus, X, UserPlus, Crown, Users } from 'lucide-react';

interface CourseTeachersManagerProps {
  courseId: string;
  primaryTeacherId: string | null;
}

export function CourseTeachersManager({ courseId, primaryTeacherId }: CourseTeachersManagerProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedTeacher, setSelectedTeacher] = useState<string>('');

  // Fetch current co-instructors
  const { data: coInstructors } = useQuery({
    queryKey: ['course-teachers', courseId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('course_teachers')
        .select('*')
        .eq('course_id', courseId);
      if (error) throw error;
      
      // Get profiles for co-instructors
      if (data && data.length > 0) {
        const userIds = data.map(t => t.user_id);
        const { data: profiles } = await supabase
          .from('profiles')
          .select('id, full_name, email, avatar_url')
          .in('id', userIds);
        
        return data.map(teacher => ({
          ...teacher,
          profile: profiles?.find(p => p.id === teacher.user_id),
        }));
      }
      return [];
    },
    enabled: !!courseId,
  });

  // Fetch available teachers
  const { data: availableTeachers } = useQuery({
    queryKey: ['available-teachers', courseId, coInstructors],
    queryFn: async () => {
      const { data: roleData } = await supabase
        .from('user_roles')
        .select('user_id')
        .in('role', ['teacher', 'admin']);
      
      if (!roleData) return [];
      
      const teacherIds = [...new Set(roleData.map(r => r.user_id))];
      const existingIds = [primaryTeacherId, ...(coInstructors?.map(c => c.user_id) || [])].filter(Boolean);
      const availableIds = teacherIds.filter(id => !existingIds.includes(id));
      
      if (availableIds.length === 0) return [];
      
      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, full_name, email')
        .in('id', availableIds);
      
      return profiles || [];
    },
    enabled: !!courseId,
  });

  // Fetch primary teacher profile
  const { data: primaryTeacher } = useQuery({
    queryKey: ['primary-teacher', primaryTeacherId],
    queryFn: async () => {
      if (!primaryTeacherId) return null;
      const { data } = await supabase
        .from('profiles')
        .select('id, full_name, email, avatar_url')
        .eq('id', primaryTeacherId)
        .single();
      return data;
    },
    enabled: !!primaryTeacherId,
  });

  // Add co-instructor mutation
  const addMutation = useMutation({
    mutationFn: async (userId: string) => {
      const { error } = await supabase
        .from('course_teachers')
        .insert({ course_id: courseId, user_id: userId, role: 'co_instructor' });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['course-teachers', courseId] });
      queryClient.invalidateQueries({ queryKey: ['available-teachers'] });
      toast({ title: 'Co-instructor added successfully' });
      setSelectedTeacher('');
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to add co-instructor', description: error.message, variant: 'destructive' });
    },
  });

  // Remove co-instructor mutation
  const removeMutation = useMutation({
    mutationFn: async (teacherId: string) => {
      const { error } = await supabase
        .from('course_teachers')
        .delete()
        .eq('id', teacherId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['course-teachers', courseId] });
      queryClient.invalidateQueries({ queryKey: ['available-teachers'] });
      toast({ title: 'Co-instructor removed' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to remove co-instructor', description: error.message, variant: 'destructive' });
    },
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Users className="h-5 w-5" />
          Course Instructors
        </CardTitle>
        <CardDescription>
          Manage primary teacher and co-instructors for this course
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Primary Teacher */}
        {primaryTeacher && (
          <div className="flex items-center gap-3 p-3 rounded-lg bg-primary/5 border border-primary/20">
            <Avatar className="h-10 w-10">
              <AvatarImage src={primaryTeacher.avatar_url || undefined} />
              <AvatarFallback>{primaryTeacher.full_name?.[0] || 'T'}</AvatarFallback>
            </Avatar>
            <div className="flex-1">
              <p className="font-medium">{primaryTeacher.full_name || 'Unknown'}</p>
              <p className="text-sm text-muted-foreground">{primaryTeacher.email}</p>
            </div>
            <Badge className="gap-1">
              <Crown className="h-3 w-3" />
              Primary
            </Badge>
          </div>
        )}

        {/* Co-instructors */}
        {coInstructors && coInstructors.length > 0 && (
          <div className="space-y-2">
            <p className="text-sm font-medium text-muted-foreground">Co-instructors</p>
            {coInstructors.map((teacher) => (
              <div key={teacher.id} className="flex items-center gap-3 p-3 rounded-lg border">
                <Avatar className="h-10 w-10">
                  <AvatarImage src={teacher.profile?.avatar_url || undefined} />
                  <AvatarFallback>{teacher.profile?.full_name?.[0] || 'T'}</AvatarFallback>
                </Avatar>
                <div className="flex-1">
                  <p className="font-medium">{teacher.profile?.full_name || 'Unknown'}</p>
                  <p className="text-sm text-muted-foreground">{teacher.profile?.email}</p>
                </div>
                <Badge variant="secondary">{teacher.role}</Badge>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => removeMutation.mutate(teacher.id)}
                  disabled={removeMutation.isPending}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>
        )}

        {/* Add Co-instructor */}
        {availableTeachers && availableTeachers.length > 0 && (
          <div className="flex gap-2">
            <Select value={selectedTeacher} onValueChange={setSelectedTeacher}>
              <SelectTrigger className="flex-1">
                <SelectValue placeholder="Select a teacher to add..." />
              </SelectTrigger>
              <SelectContent>
                {availableTeachers.map((teacher) => (
                  <SelectItem key={teacher.id} value={teacher.id}>
                    {teacher.full_name || teacher.email}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              onClick={() => selectedTeacher && addMutation.mutate(selectedTeacher)}
              disabled={!selectedTeacher || addMutation.isPending}
            >
              <UserPlus className="h-4 w-4 mr-1" />
              Add
            </Button>
          </div>
        )}

        {(!availableTeachers || availableTeachers.length === 0) && (
          <p className="text-sm text-muted-foreground text-center py-2">
            No more teachers available to add
          </p>
        )}
      </CardContent>
    </Card>
  );
}
