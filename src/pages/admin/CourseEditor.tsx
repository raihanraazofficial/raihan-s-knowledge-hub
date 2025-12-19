import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { Loader2, ArrowLeft, Save, Plus, Trash2, GripVertical, Play, Link as LinkIcon, HelpCircle, ChevronDown, ChevronUp, Award, Users, Clock } from 'lucide-react';
import { CourseStudentAnalytics } from '@/components/admin/CourseStudentAnalytics';
import { CourseAnalytics } from '@/components/admin/CourseAnalytics';
import { LessonQuizEditor } from '@/components/quiz/LessonQuizEditor';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

const courseSchema = z.object({
  title: z.string().min(1, 'Title is required').max(200),
  slug: z.string().min(1, 'Slug is required').max(200).regex(/^[a-z0-9-]+$/, 'Slug must be lowercase with hyphens only'),
  description: z.string().optional(),
  featured_image: z.string().url().optional().or(z.literal('')),
  price: z.number().min(0, 'Price must be positive'),
  original_price: z.number().min(0).optional(),
  duration_hours: z.number().min(0).optional(),
  access_duration_months: z.number().min(1).max(120).optional(),
  is_featured: z.boolean(),
  is_bestseller: z.boolean(),
});

type CourseFormData = z.infer<typeof courseSchema>;

interface Lesson {
  id: string;
  title: string;
  description: string | null;
  video_url: string | null;
  content: string | null;
  duration_minutes: number | null;
  order_index: number | null;
  is_free: boolean | null;
  quiz_time_limit_minutes: number | null;
  quiz_passing_score: number | null;
  parent_id: string | null;
  lesson_type: 'section' | 'lesson' | 'quiz';
}

interface SortableLessonCardProps {
  lesson: Lesson;
  index: number;
  onUpdate: (index: number, field: keyof Lesson, value: any) => void;
  onDelete: (id: string) => void;
  openQuizEditors: Set<string>;
  onToggleQuiz: (id: string) => void;
}

function SortableLessonCard({ 
  lesson, 
  index, 
  onUpdate, 
  onDelete, 
  openQuizEditors,
  onToggleQuiz 
}: SortableLessonCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: lesson.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <Card ref={setNodeRef} style={style}>
      <CardHeader className="py-4">
        <div className="flex items-center gap-4">
          <button
            type="button"
            className="cursor-grab active:cursor-grabbing text-muted-foreground hover:text-foreground"
            {...attributes}
            {...listeners}
          >
            <GripVertical className="h-4 w-4" />
          </button>
          <span className="text-sm font-medium text-muted-foreground">
            {index + 1}
          </span>
          <Input
            value={lesson.title}
            onChange={(e) => onUpdate(index, 'title', e.target.value)}
            className="flex-1"
            placeholder="Lesson title"
          />
          <div className="flex items-center gap-2">
            <label className="flex items-center gap-2 text-sm">
              <Switch
                checked={lesson.is_free || false}
                onCheckedChange={(checked) => onUpdate(index, 'is_free', checked)}
              />
              Free
            </label>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => onDelete(lesson.id)}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <label className="text-sm font-medium">Video URL</label>
            <div className="relative">
              <Input
                value={lesson.video_url || ''}
                onChange={(e) => onUpdate(index, 'video_url', e.target.value)}
                placeholder="YouTube or Vimeo URL"
                className="pl-9"
              />
              <Play className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            </div>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Duration (minutes)</label>
            <Input
              type="number"
              value={lesson.duration_minutes || 0}
              onChange={(e) => onUpdate(index, 'duration_minutes', parseInt(e.target.value) || 0)}
              min={0}
            />
          </div>
        </div>
        <div className="space-y-2">
          <label className="text-sm font-medium">Description</label>
          <Textarea
            value={lesson.description || ''}
            onChange={(e) => onUpdate(index, 'description', e.target.value)}
            placeholder="Lesson description"
            rows={2}
          />
        </div>
        <div className="space-y-2">
          <label className="text-sm font-medium">Content (Markdown)</label>
          <Textarea
            value={lesson.content || ''}
            onChange={(e) => onUpdate(index, 'content', e.target.value)}
            placeholder="Lesson content..."
            rows={4}
            className="font-mono text-sm"
          />
        </div>

        {/* Quiz Settings */}
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <label className="text-sm font-medium">Quiz Time Limit (minutes)</label>
            <Input
              type="number"
              value={lesson.quiz_time_limit_minutes || ''}
              onChange={(e) => onUpdate(index, 'quiz_time_limit_minutes', e.target.value ? parseInt(e.target.value) : null)}
              placeholder="No limit"
              min={1}
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Quiz Passing Score (%)</label>
            <Input
              type="number"
              value={lesson.quiz_passing_score || 70}
              onChange={(e) => onUpdate(index, 'quiz_passing_score', parseInt(e.target.value) || 70)}
              min={0}
              max={100}
            />
          </div>
        </div>

        {/* Quiz Editor - only for saved lessons */}
        {!lesson.id.startsWith('new-') && (
          <Collapsible 
            open={openQuizEditors.has(lesson.id)}
            onOpenChange={() => onToggleQuiz(lesson.id)}
          >
            <CollapsibleTrigger asChild>
              <Button 
                type="button" 
                variant="outline" 
                className="w-full justify-between"
              >
                <span className="flex items-center gap-2">
                  <HelpCircle className="h-4 w-4" />
                  Quiz Questions
                </span>
                {openQuizEditors.has(lesson.id) ? (
                  <ChevronUp className="h-4 w-4" />
                ) : (
                  <ChevronDown className="h-4 w-4" />
                )}
              </Button>
            </CollapsibleTrigger>
            <CollapsibleContent className="pt-4">
              <LessonQuizEditor lessonId={lesson.id} />
            </CollapsibleContent>
          </Collapsible>
        )}
        {lesson.id.startsWith('new-') && (
          <p className="text-sm text-muted-foreground italic">
            Save the course first to add quiz questions to this lesson.
          </p>
        )}
      </CardContent>
    </Card>
  );
}

export default function CourseEditor() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const isEditing = !!id && id !== 'new';
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [deleteLessonId, setDeleteLessonId] = useState<string | null>(null);
  const [openQuizEditors, setOpenQuizEditors] = useState<Set<string>>(new Set());
  const [selectedTemplateId, setSelectedTemplateId] = useState<string | null>(null);
  const [selectedTeacherId, setSelectedTeacherId] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const toggleQuizEditor = (lessonId: string) => {
    setOpenQuizEditors(prev => {
      const newSet = new Set(prev);
      if (newSet.has(lessonId)) {
        newSet.delete(lessonId);
      } else {
        newSet.add(lessonId);
      }
      return newSet;
    });
  };

  const handleLessonDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      const oldIndex = lessons.findIndex(l => l.id === active.id);
      const newIndex = lessons.findIndex(l => l.id === over.id);
      setLessons(arrayMove(lessons, oldIndex, newIndex));
    }
  };

  const form = useForm<CourseFormData>({
    resolver: zodResolver(courseSchema),
    defaultValues: {
      title: '',
      slug: '',
      description: '',
      featured_image: '',
      price: 0,
      original_price: 0,
      duration_hours: 0,
      access_duration_months: 12,
      is_featured: false,
      is_bestseller: false,
    },
  });

  const { data: course, isLoading: courseLoading } = useQuery({
    queryKey: ['admin-course', id],
    queryFn: async () => {
      if (!isEditing) return null;
      const { data, error } = await supabase
        .from('courses')
        .select('*')
        .eq('id', id)
        .single();
      if (error) throw error;
      return data;
    },
    enabled: isEditing,
  });

  const { data: courseLessons } = useQuery({
    queryKey: ['admin-course-lessons', id],
    queryFn: async () => {
      if (!isEditing) return [];
      const { data, error } = await supabase
        .from('course_lessons')
        .select('*')
        .eq('course_id', id)
        .order('order_index');
      if (error) throw error;
      return data;
    },
    enabled: isEditing,
  });

  const { data: certificateTemplates } = useQuery({
    queryKey: ['certificate-templates'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('certificate_templates')
        .select('id, name, primary_color, is_default')
        .order('name');
      if (error) throw error;
      return data;
    },
  });

  // Fetch teachers (users with teacher or admin role)
  const { data: teachers } = useQuery({
    queryKey: ['teachers-list'],
    queryFn: async () => {
      const { data: roleData, error: roleError } = await supabase
        .from('user_roles')
        .select('user_id, role')
        .in('role', ['teacher', 'admin']);
      if (roleError) throw roleError;
      
      // Get unique user IDs
      const uniqueUserIds = [...new Set(roleData?.map(r => r.user_id) || [])];
      
      if (uniqueUserIds.length === 0) return [];
      
      // Fetch profiles for these users
      const { data: profiles, error: profileError } = await supabase
        .from('profiles')
        .select('id, full_name, email')
        .in('id', uniqueUserIds);
      if (profileError) throw profileError;
      
      // Map roles to profiles
      return profiles?.map(profile => ({
        user_id: profile.id,
        full_name: profile.full_name,
        email: profile.email,
        roles: roleData?.filter(r => r.user_id === profile.id).map(r => r.role) || []
      })) || [];
    },
  });

  useEffect(() => {
    if (course) {
      form.reset({
        title: course.title,
        slug: course.slug,
        description: course.description || '',
        featured_image: course.featured_image || '',
        price: Number(course.price) || 0,
        original_price: Number(course.original_price) || 0,
        duration_hours: course.duration_hours || 0,
        access_duration_months: (course as any).access_duration_months || 12,
        is_featured: course.is_featured || false,
        is_bestseller: course.is_bestseller || false,
      });
      setSelectedTemplateId(course.certificate_template_id || null);
      setSelectedTeacherId((course as any).teacher_id || null);
    }
  }, [course, form]);

  useEffect(() => {
    if (courseLessons) {
      setLessons(courseLessons.map(l => ({
        ...l,
        lesson_type: (l.lesson_type || 'lesson') as 'section' | 'lesson' | 'quiz',
        parent_id: l.parent_id || null,
      })));
    }
  }, [courseLessons]);

  const saveMutation = useMutation({
    mutationFn: async (data: CourseFormData) => {
      const courseData = {
        title: data.title,
        slug: data.slug,
        description: data.description || null,
        featured_image: data.featured_image || null,
        price: data.price,
        original_price: data.original_price || null,
        duration_hours: data.duration_hours || 0,
        access_duration_months: data.access_duration_months || 12,
        is_featured: data.is_featured,
        is_bestseller: data.is_bestseller,
        certificate_template_id: selectedTemplateId || null,
        teacher_id: selectedTeacherId || null,
      };

      let courseId = id;

      if (isEditing) {
        const { error } = await supabase
          .from('courses')
          .update(courseData)
          .eq('id', id);
        if (error) throw error;
      } else {
        const { data: newCourse, error } = await supabase
          .from('courses')
          .insert([courseData])
          .select('id')
          .single();
        if (error) throw error;
        courseId = newCourse.id;
      }

      // Save lessons - fix the issue by properly awaiting and handling errors
      if (courseId && lessons.length > 0) {
        for (let i = 0; i < lessons.length; i++) {
          const lesson = lessons[i];
          const lessonData = {
            course_id: courseId,
            title: lesson.title,
            description: lesson.description,
            video_url: lesson.video_url,
            content: lesson.content,
            duration_minutes: lesson.duration_minutes || 0,
            order_index: i,
            is_free: lesson.is_free || false,
            quiz_time_limit_minutes: lesson.quiz_time_limit_minutes,
            quiz_passing_score: lesson.quiz_passing_score || 70,
          };

          if (lesson.id.startsWith('new-')) {
            // Insert new lesson
            const { error: insertError } = await supabase
              .from('course_lessons')
              .insert([{
                ...lessonData,
              }]);
            if (insertError) {
              console.error('Failed to insert lesson:', insertError);
              throw insertError;
            }
          } else {
            // Update existing lesson
            const { error: updateError } = await supabase
              .from('course_lessons')
              .update(lessonData)
              .eq('id', lesson.id);
            if (updateError) {
              console.error('Failed to update lesson:', updateError);
              throw updateError;
            }
          }
        }
      }

      return courseId;
    },
    onSuccess: (courseId) => {
      queryClient.invalidateQueries({ queryKey: ['admin-courses'] });
      queryClient.invalidateQueries({ queryKey: ['admin-course', id] });
      queryClient.invalidateQueries({ queryKey: ['admin-course-lessons', id] });
      toast({ title: `Course ${isEditing ? 'updated' : 'created'} successfully` });
      if (!isEditing && courseId) {
        navigate(`/admin/courses/${courseId}`);
      }
    },
    onError: (error: Error) => {
      toast({
        title: `Failed to ${isEditing ? 'update' : 'create'} course`,
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  const deleteLessonMutation = useMutation({
    mutationFn: async (lessonId: string) => {
      if (!lessonId.startsWith('new-')) {
        const { error } = await supabase
          .from('course_lessons')
          .delete()
          .eq('id', lessonId);
        if (error) throw error;
      }
      setLessons(lessons.filter((l) => l.id !== lessonId));
    },
    onSuccess: () => {
      toast({ title: 'Lesson deleted' });
      setDeleteLessonId(null);
    },
  });

  const generateSlug = (title: string) => {
    return title
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .trim();
  };

  const handleTitleChange = (title: string) => {
    form.setValue('title', title);
    if (!isEditing || !form.getValues('slug')) {
      form.setValue('slug', generateSlug(title));
    }
  };

  const addLesson = (type: 'section' | 'lesson' = 'lesson', parentId: string | null = null) => {
    const newLesson: Lesson = {
      id: `new-${Date.now()}`,
      title: type === 'section' ? `Section ${lessons.filter(l => l.lesson_type === 'section').length + 1}` : `Lesson ${lessons.length + 1}`,
      description: null,
      video_url: null,
      content: null,
      duration_minutes: 0,
      order_index: lessons.length,
      is_free: false,
      quiz_time_limit_minutes: null,
      quiz_passing_score: 70,
      parent_id: parentId,
      lesson_type: type,
    };
    setLessons([...lessons, newLesson]);
  };

  const updateLesson = (index: number, field: keyof Lesson, value: any) => {
    const updated = [...lessons];
    updated[index] = { ...updated[index], [field]: value };
    setLessons(updated);
  };

  if (courseLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-[600px] w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => navigate('/admin/courses')}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h2 className="text-2xl font-bold">{isEditing ? 'Edit Course' : 'New Course'}</h2>
          <p className="text-muted-foreground">
            {isEditing ? 'Update course details and lessons' : 'Create a new course'}
          </p>
        </div>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit((data) => saveMutation.mutate(data))} className="space-y-6">
          <Tabs defaultValue="details">
            <TabsList>
              <TabsTrigger value="details">Course Details</TabsTrigger>
              <TabsTrigger value="lessons">Lessons ({lessons.length})</TabsTrigger>
              {isEditing && (
                <>
                  <TabsTrigger value="students" className="gap-2">
                    <Users className="h-4 w-4" />
                    Students
                  </TabsTrigger>
                  <TabsTrigger value="analytics" className="gap-2">
                    Analytics
                  </TabsTrigger>
                </>
              )}
            </TabsList>

            <TabsContent value="details" className="space-y-6 mt-6">
              <div className="grid gap-6 lg:grid-cols-3">
                <div className="lg:col-span-2 space-y-6">
                  <Card>
                    <CardHeader>
                      <CardTitle>Basic Information</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <FormField
                        control={form.control}
                        name="title"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Title</FormLabel>
                            <FormControl>
                              <Input
                                placeholder="Course title"
                                {...field}
                                onChange={(e) => handleTitleChange(e.target.value)}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="slug"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Slug</FormLabel>
                            <FormControl>
                              <Input placeholder="course-url-slug" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="description"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Description</FormLabel>
                            <FormControl>
                              <Textarea
                                placeholder="Course description"
                                rows={6}
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="featured_image"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Featured Image URL</FormLabel>
                            <FormControl>
                              <div className="space-y-3">
                                <div className="relative">
                                  <Input
                                    placeholder="https://example.com/image.jpg"
                                    {...field}
                                    className="pl-9"
                                  />
                                  <LinkIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                </div>
                                {field.value && (
                                  <img
                                    src={field.value}
                                    alt="Preview"
                                    className="w-full h-40 object-cover rounded-lg border"
                                    onError={(e) => {
                                      e.currentTarget.style.display = 'none';
                                    }}
                                  />
                                )}
                              </div>
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </CardContent>
                  </Card>
                </div>

                <div className="space-y-6">
                  <Card>
                    <CardHeader>
                      <CardTitle>Pricing</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <FormField
                        control={form.control}
                        name="price"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Price (৳)</FormLabel>
                            <FormControl>
                              <Input
                                type="number"
                                min={0}
                                {...field}
                                onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="original_price"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Original Price (৳)</FormLabel>
                            <FormControl>
                              <Input
                                type="number"
                                min={0}
                                {...field}
                                onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                              />
                            </FormControl>
                            <FormDescription>For showing discount</FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="duration_hours"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Duration (hours)</FormLabel>
                            <FormControl>
                              <Input
                                type="number"
                                min={0}
                                {...field}
                                onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="access_duration_months"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="flex items-center gap-2">
                              <Clock className="h-4 w-4" />
                              Access Duration (months)
                            </FormLabel>
                            <FormControl>
                              <Input
                                type="number"
                                min={1}
                                max={120}
                                {...field}
                                onChange={(e) => field.onChange(parseInt(e.target.value) || 12)}
                              />
                            </FormControl>
                            <FormDescription>
                              How long students can access the course after enrollment
                            </FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle>Settings</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <FormField
                        control={form.control}
                        name="is_featured"
                        render={({ field }) => (
                          <FormItem className="flex items-center justify-between rounded-lg border p-3">
                            <div className="space-y-0.5">
                              <FormLabel>Featured</FormLabel>
                              <FormDescription>Show on homepage</FormDescription>
                            </div>
                            <FormControl>
                              <Switch
                                checked={field.value}
                                onCheckedChange={field.onChange}
                              />
                            </FormControl>
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="is_bestseller"
                        render={({ field }) => (
                          <FormItem className="flex items-center justify-between rounded-lg border p-3">
                            <div className="space-y-0.5">
                              <FormLabel>Bestseller</FormLabel>
                              <FormDescription>Mark as bestseller</FormDescription>
                            </div>
                            <FormControl>
                              <Switch
                                checked={field.value}
                                onCheckedChange={field.onChange}
                              />
                            </FormControl>
                          </FormItem>
                        )}
                      />

                      {/* Certificate Template Selection */}
                      <div className="space-y-2 rounded-lg border p-3">
                        <div className="flex items-center gap-2">
                          <Award className="h-4 w-4 text-muted-foreground" />
                          <label className="text-sm font-medium">Certificate Template</label>
                        </div>
                        <Select
                          value={selectedTemplateId || 'default'}
                          onValueChange={(value) => setSelectedTemplateId(value === 'default' ? null : value)}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Use default template" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="default">Use default template</SelectItem>
                            {certificateTemplates?.map((template) => (
                              <SelectItem key={template.id} value={template.id}>
                                <div className="flex items-center gap-2">
                                  <div 
                                    className="w-3 h-3 rounded-full" 
                                    style={{ backgroundColor: template.primary_color }}
                                  />
                                  {template.name}
                                  {template.is_default && ' (default)'}
                                </div>
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <p className="text-xs text-muted-foreground">
                          Choose a template for course certificates
                        </p>
                      </div>

                      {/* Teacher Assignment */}
                      <div className="space-y-2 rounded-lg border p-3">
                        <div className="flex items-center gap-2">
                          <Users className="h-4 w-4 text-muted-foreground" />
                          <label className="text-sm font-medium">Assigned Teacher</label>
                        </div>
                        <Select
                          value={selectedTeacherId || 'none'}
                          onValueChange={(value) => setSelectedTeacherId(value === 'none' ? null : value)}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="No teacher assigned" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="none">No teacher assigned</SelectItem>
                            {teachers?.map((teacher: any) => (
                              <SelectItem key={teacher.user_id} value={teacher.user_id}>
                                <div className="flex items-center gap-2">
                                  {teacher.full_name || teacher.email || 'Unknown'}
                                  <span className="text-xs text-muted-foreground">
                                    ({teacher.roles?.join(', ')})
                                  </span>
                                </div>
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <p className="text-xs text-muted-foreground">
                          Assign a teacher to manage this course
                        </p>
                      </div>
                      <Button type="submit" className="w-full" disabled={saveMutation.isPending}>
                        {saveMutation.isPending ? (
                          <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Saving...
                          </>
                        ) : (
                          <>
                            <Save className="mr-2 h-4 w-4" />
                            {isEditing ? 'Update Course' : 'Create Course'}
                          </>
                        )}
                      </Button>
                    </CardContent>
                  </Card>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="lessons" className="space-y-6 mt-6">
              <div className="flex justify-between items-center flex-wrap gap-2">
                <p className="text-muted-foreground">
                  Add and organize lessons for this course
                </p>
                <div className="flex gap-2">
                  <Button type="button" variant="outline" onClick={() => addLesson('section')}>
                    <Plus className="h-4 w-4 mr-2" />
                    Add Section
                  </Button>
                  <Button type="button" onClick={() => addLesson('lesson')}>
                    <Plus className="h-4 w-4 mr-2" />
                    Add Lesson
                  </Button>
                </div>
              </div>

              {lessons.length === 0 ? (
                <Card>
                  <CardContent className="py-12 text-center">
                    <p className="text-muted-foreground">No lessons yet. Add your first lesson.</p>
                  </CardContent>
                </Card>
              ) : (
                <DndContext
                  sensors={sensors}
                  collisionDetection={closestCenter}
                  onDragEnd={handleLessonDragEnd}
                >
                  <SortableContext items={lessons.map(l => l.id)} strategy={verticalListSortingStrategy}>
                    <div className="space-y-4">
                      {lessons.map((lesson, index) => (
                        <SortableLessonCard
                          key={lesson.id}
                          lesson={lesson}
                          index={index}
                          onUpdate={updateLesson}
                          onDelete={setDeleteLessonId}
                          openQuizEditors={openQuizEditors}
                          onToggleQuiz={toggleQuizEditor}
                        />
                      ))}
                    </div>
                  </SortableContext>
                </DndContext>
              )}

              <Button type="submit" disabled={saveMutation.isPending}>
                {saveMutation.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="mr-2 h-4 w-4" />
                    Save Course & Lessons
                  </>
                )}
              </Button>
            </TabsContent>

            {isEditing && (
              <>
                <TabsContent value="students" className="mt-6">
                  <CourseStudentAnalytics courseId={id} />
                </TabsContent>
                <TabsContent value="analytics" className="mt-6">
                  <CourseAnalytics courseId={id} />
                </TabsContent>
              </>
            )}
          </Tabs>
        </form>
      </Form>

      <AlertDialog open={!!deleteLessonId} onOpenChange={() => setDeleteLessonId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Lesson</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this lesson? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteLessonId && deleteLessonMutation.mutate(deleteLessonId)}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
