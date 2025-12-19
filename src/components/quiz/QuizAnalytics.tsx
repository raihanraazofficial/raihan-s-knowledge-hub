import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import { Users, Target, TrendingUp, Award, AlertTriangle } from 'lucide-react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useState } from 'react';

const COLORS = ['hsl(var(--primary))', 'hsl(var(--muted))', 'hsl(142 76% 36%)', 'hsl(0 84% 60%)'];

interface QuizAnalyticsProps {
  courseId?: string;
  lessonId?: string;
}

export function QuizAnalytics({ courseId, lessonId }: QuizAnalyticsProps) {
  const [selectedCourse, setSelectedCourse] = useState<string>(courseId || 'all');

  // Fetch courses for filter
  const { data: courses } = useQuery({
    queryKey: ['admin-courses-list'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('courses')
        .select('id, title')
        .order('title');
      if (error) throw error;
      return data;
    },
  });

  // Fetch quiz attempts with course/lesson info
  const { data: attempts, isLoading: attemptsLoading } = useQuery({
    queryKey: ['quiz-analytics-attempts', selectedCourse],
    queryFn: async () => {
      let query = supabase
        .from('quiz_attempts')
        .select(`
          *,
          course_lessons!inner (
            id,
            title,
            course_id,
            courses!inner (
              id,
              title
            )
          )
        `)
        .order('created_at', { ascending: false });

      if (selectedCourse && selectedCourse !== 'all') {
        query = query.eq('course_lessons.course_id', selectedCourse);
      }
      
      if (lessonId) {
        query = query.eq('lesson_id', lessonId);
      }

      const { data, error } = await query.limit(500);
      if (error) throw error;
      return data;
    },
  });

  // Fetch quiz questions for difficulty analysis
  const { data: questions } = useQuery({
    queryKey: ['quiz-analytics-questions', selectedCourse],
    queryFn: async () => {
      let query = supabase
        .from('quiz_questions')
        .select(`
          *,
          course_lessons!inner (
            id,
            title,
            course_id
          )
        `);

      if (selectedCourse && selectedCourse !== 'all') {
        query = query.eq('course_lessons.course_id', selectedCourse);
      }

      if (lessonId) {
        query = query.eq('lesson_id', lessonId);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
  });

  // Calculate stats
  const stats = {
    totalAttempts: attempts?.length || 0,
    uniqueStudents: new Set(attempts?.map(a => a.user_id)).size,
    avgScore: attempts?.length 
      ? Math.round(attempts.reduce((sum, a) => sum + a.score, 0) / attempts.length) 
      : 0,
    passRate: attempts?.length 
      ? Math.round((attempts.filter(a => a.passed).length / attempts.length) * 100) 
      : 0,
  };

  // Score distribution for chart
  const scoreDistribution = [
    { range: '0-20%', count: attempts?.filter(a => a.score <= 20).length || 0 },
    { range: '21-40%', count: attempts?.filter(a => a.score > 20 && a.score <= 40).length || 0 },
    { range: '41-60%', count: attempts?.filter(a => a.score > 40 && a.score <= 60).length || 0 },
    { range: '61-80%', count: attempts?.filter(a => a.score > 60 && a.score <= 80).length || 0 },
    { range: '81-100%', count: attempts?.filter(a => a.score > 80).length || 0 },
  ];

  // Pass/fail pie chart data
  const passFailData = [
    { name: 'Passed', value: attempts?.filter(a => a.passed).length || 0 },
    { name: 'Failed', value: attempts?.filter(a => !a.passed).length || 0 },
  ];

  // Calculate question difficulty
  const questionDifficulty = questions?.map(q => {
    const questionAttempts = attempts?.filter(a => {
      const answers = a.answers as any[];
      return answers?.some(ans => ans.questionId === q.id);
    }) || [];
    
    const correctCount = questionAttempts.filter(a => {
      const answers = a.answers as any[];
      const answer = answers?.find(ans => ans.questionId === q.id);
      return answer?.correct;
    }).length;

    const totalResponses = questionAttempts.length;
    const correctRate = totalResponses > 0 ? Math.round((correctCount / totalResponses) * 100) : 0;

    return {
      id: q.id,
      question: q.question.substring(0, 50) + (q.question.length > 50 ? '...' : ''),
      lessonTitle: (q.course_lessons as any)?.title || 'Unknown',
      totalResponses,
      correctRate,
      difficulty: correctRate >= 80 ? 'Easy' : correctRate >= 50 ? 'Medium' : 'Hard',
    };
  }).sort((a, b) => a.correctRate - b.correctRate) || [];

  // Hardest questions (lowest correct rate)
  const hardestQuestions = questionDifficulty.filter(q => q.totalResponses >= 3).slice(0, 5);

  if (attemptsLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-24 w-full" />
        <div className="grid gap-4 md:grid-cols-4">
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Filter */}
      {!lessonId && (
        <div className="flex items-center gap-4">
          <Select value={selectedCourse} onValueChange={setSelectedCourse}>
            <SelectTrigger className="w-[250px]">
              <SelectValue placeholder="All Courses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Courses</SelectItem>
              {courses?.map(course => (
                <SelectItem key={course.id} value={course.id}>{course.title}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Attempts</CardTitle>
            <Target className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalAttempts}</div>
            <p className="text-xs text-muted-foreground">Quiz submissions</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Unique Students</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.uniqueStudents}</div>
            <p className="text-xs text-muted-foreground">Students attempted</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Average Score</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.avgScore}%</div>
            <Progress value={stats.avgScore} className="mt-2 h-2" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pass Rate</CardTitle>
            <Award className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.passRate}%</div>
            <Progress value={stats.passRate} className="mt-2 h-2" />
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Score Distribution</CardTitle>
            <CardDescription>How students are performing</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={scoreDistribution}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                <XAxis dataKey="range" className="text-xs" />
                <YAxis className="text-xs" />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'hsl(var(--card))',
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '8px',
                  }}
                />
                <Bar dataKey="count" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Pass/Fail Ratio</CardTitle>
            <CardDescription>Overall quiz completion status</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={passFailData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                  outerRadius={100}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {passFailData.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={index === 0 ? 'hsl(142 76% 36%)' : 'hsl(0 84% 60%)'} />
                  ))}
                </Pie>
                <Legend />
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Hardest Questions */}
      {hardestQuestions.length > 0 && (
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-amber-500" />
              <CardTitle>Challenging Questions</CardTitle>
            </div>
            <CardDescription>Questions with lowest correct rates (min 3 responses)</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Question</TableHead>
                  <TableHead>Lesson</TableHead>
                  <TableHead className="text-right">Responses</TableHead>
                  <TableHead className="text-right">Correct Rate</TableHead>
                  <TableHead>Difficulty</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {hardestQuestions.map((q) => (
                  <TableRow key={q.id}>
                    <TableCell className="max-w-xs truncate">{q.question}</TableCell>
                    <TableCell>{q.lessonTitle}</TableCell>
                    <TableCell className="text-right">{q.totalResponses}</TableCell>
                    <TableCell className="text-right">{q.correctRate}%</TableCell>
                    <TableCell>
                      <Badge 
                        variant={q.difficulty === 'Easy' ? 'secondary' : q.difficulty === 'Medium' ? 'outline' : 'destructive'}
                      >
                        {q.difficulty}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* Recent Attempts */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Quiz Attempts</CardTitle>
          <CardDescription>Latest 10 quiz submissions</CardDescription>
        </CardHeader>
        <CardContent>
          {attempts && attempts.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Course</TableHead>
                  <TableHead>Lesson</TableHead>
                  <TableHead className="text-right">Score</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {attempts.slice(0, 10).map((attempt) => (
                  <TableRow key={attempt.id}>
                    <TableCell>{(attempt.course_lessons as any)?.courses?.title || 'Unknown'}</TableCell>
                    <TableCell>{(attempt.course_lessons as any)?.title || 'Unknown'}</TableCell>
                    <TableCell className="text-right">{attempt.score}%</TableCell>
                    <TableCell>
                      <Badge variant={attempt.passed ? 'default' : 'destructive'}>
                        {attempt.passed ? 'Passed' : 'Failed'}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right text-muted-foreground">
                      {new Date(attempt.created_at || '').toLocaleDateString()}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              No quiz attempts yet
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
