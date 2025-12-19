import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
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
import { X, UserPlus, Crown, Users, Eye, Edit, Shield } from 'lucide-react';

const PERMISSION_LEVELS = [
  { value: 'view_only', label: 'View Only', icon: Eye, description: 'Can view course content and student progress' },
  { value: 'can_edit', label: 'Can Edit', icon: Edit, description: 'Can edit lessons and course content' },
  { value: 'full_access', label: 'Full Access', icon: Shield, description: 'Full editing access including certificates' },
] as const;

interface CourseTeachersManagerProps {
  courseId: string;
  primaryTeacherId: string | null;
  courseName: string;
}

export function CourseTeachersManager({ courseId, primaryTeacherId, courseName }: CourseTeachersManagerProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedTeacher, setSelectedTeacher] = useState<string>('');
  const [selectedPermission, setSelectedPermission] = useState<string>('view_only');

  // Get current user's profile for notification
  const { data: currentUserProfile } = useQuery({
    queryKey: ['current-user-profile', user?.id],
    queryFn: async () => {
      if (!user) return null;
      const { data } = await supabase
        .from('profiles')
        .select('full_name')
        .eq('id', user.id)
        .single();
      return data;
    },
    enabled: !!user,
  });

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

  // Send notification helper
  const sendNotification = async (coInstructorId: string, action: 'added' | 'removed', permissionLevel?: string) => {
    try {
      await supabase.functions.invoke('notify-co-instructor', {
        body: {
          coInstructorId,
          courseId,
          courseName,
          action,
          permissionLevel,
          addedByName: currentUserProfile?.full_name || 'Course Administrator',
        },
      });
    } catch (error) {
      console.error('Failed to send notification:', error);
    }
  };

  // Add co-instructor mutation
  const addMutation = useMutation({
    mutationFn: async ({ userId, permissionLevel }: { userId: string; permissionLevel: string }) => {
      const { error } = await supabase
        .from('course_teachers')
        .insert({ 
          course_id: courseId, 
          user_id: userId, 
          role: 'co_instructor',
          permission_level: permissionLevel,
        });
      if (error) throw error;
      return { userId, permissionLevel };
    },
    onSuccess: ({ userId, permissionLevel }) => {
      queryClient.invalidateQueries({ queryKey: ['course-teachers', courseId] });
      queryClient.invalidateQueries({ queryKey: ['available-teachers'] });
      toast({ title: 'Co-instructor added successfully' });
      setSelectedTeacher('');
      setSelectedPermission('view_only');
      sendNotification(userId, 'added', permissionLevel);
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to add co-instructor', description: error.message, variant: 'destructive' });
    },
  });

  // Update permission mutation
  const updatePermissionMutation = useMutation({
    mutationFn: async ({ teacherId, permissionLevel }: { teacherId: string; permissionLevel: string }) => {
      const { error } = await supabase
        .from('course_teachers')
        .update({ permission_level: permissionLevel })
        .eq('id', teacherId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['course-teachers', courseId] });
      toast({ title: 'Permission updated' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to update permission', description: error.message, variant: 'destructive' });
    },
  });

  // Remove co-instructor mutation
  const removeMutation = useMutation({
    mutationFn: async ({ teacherId, userId }: { teacherId: string; userId: string }) => {
      const { error } = await supabase
        .from('course_teachers')
        .delete()
        .eq('id', teacherId);
      if (error) throw error;
      return userId;
    },
    onSuccess: (userId) => {
      queryClient.invalidateQueries({ queryKey: ['course-teachers', courseId] });
      queryClient.invalidateQueries({ queryKey: ['available-teachers'] });
      toast({ title: 'Co-instructor removed' });
      sendNotification(userId, 'removed');
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to remove co-instructor', description: error.message, variant: 'destructive' });
    },
  });

  const getPermissionIcon = (level: string) => {
    const perm = PERMISSION_LEVELS.find(p => p.value === level);
    if (!perm) return null;
    const Icon = perm.icon;
    return <Icon className="h-3 w-3" />;
  };

  const getPermissionLabel = (level: string) => {
    return PERMISSION_LEVELS.find(p => p.value === level)?.label || level;
  };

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
                <Select 
                  value={teacher.permission_level} 
                  onValueChange={(value) => updatePermissionMutation.mutate({ teacherId: teacher.id, permissionLevel: value })}
                >
                  <SelectTrigger className="w-[140px]">
                    <SelectValue>
                      <span className="flex items-center gap-1">
                        {getPermissionIcon(teacher.permission_level)}
                        {getPermissionLabel(teacher.permission_level)}
                      </span>
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {PERMISSION_LEVELS.map((perm) => (
                      <SelectItem key={perm.value} value={perm.value}>
                        <div className="flex items-center gap-2">
                          <perm.icon className="h-4 w-4" />
                          <div>
                            <p>{perm.label}</p>
                            <p className="text-xs text-muted-foreground">{perm.description}</p>
                          </div>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => removeMutation.mutate({ teacherId: teacher.id, userId: teacher.user_id })}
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
          <div className="space-y-2">
            <p className="text-sm font-medium text-muted-foreground">Add Co-instructor</p>
            <div className="flex gap-2">
              <Select value={selectedTeacher} onValueChange={setSelectedTeacher}>
                <SelectTrigger className="flex-1">
                  <SelectValue placeholder="Select a teacher..." />
                </SelectTrigger>
                <SelectContent>
                  {availableTeachers.map((teacher) => (
                    <SelectItem key={teacher.id} value={teacher.id}>
                      {teacher.full_name || teacher.email}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={selectedPermission} onValueChange={setSelectedPermission}>
                <SelectTrigger className="w-[140px]">
                  <SelectValue placeholder="Permission..." />
                </SelectTrigger>
                <SelectContent>
                  {PERMISSION_LEVELS.map((perm) => (
                    <SelectItem key={perm.value} value={perm.value}>
                      <div className="flex items-center gap-2">
                        <perm.icon className="h-4 w-4" />
                        <span>{perm.label}</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button
                onClick={() => selectedTeacher && addMutation.mutate({ userId: selectedTeacher, permissionLevel: selectedPermission })}
                disabled={!selectedTeacher || addMutation.isPending}
              >
                <UserPlus className="h-4 w-4 mr-1" />
                Add
              </Button>
            </div>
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