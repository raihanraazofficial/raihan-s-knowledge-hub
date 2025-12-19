import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Search,
  Users,
  Award,
  BookOpen,
  CheckCircle,
  Clock,
  CreditCard,
  TrendingUp,
  Eye,
  Mail,
  Send,
  Loader2,
} from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';
import { Textarea } from '@/components/ui/textarea';

interface StudentAnalytics {
  enrollment_id: string;
  user_id: string;
  course_id: string;
  enrollment_status: string;
  payment_status: string;
  payment_type: string;
  amount_paid: number;
  total_amount: number;
  enrolled_at: string;
  completed_at: string | null;
  access_expires_at: string | null;
  student_name: string;
  student_email: string;
  course_title: string;
  course_price: number;
  access_duration_months: number;
  lessons_completed: number;
  total_lessons: number;
  progress_percent: number;
  quiz_attempts: number;
  quizzes_passed: number;
  avg_quiz_score: number;
  certificate_number: string | null;
  certificate_issued_at: string | null;
}

interface CourseStudentAnalyticsProps {
  courseId?: string;
}

export function CourseStudentAnalytics({ courseId }: CourseStudentAnalyticsProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [paymentFilter, setPaymentFilter] = useState<string>('all');
  const [selectedStudent, setSelectedStudent] = useState<StudentAnalytics | null>(null);
  const [selectedStudents, setSelectedStudents] = useState<Set<string>>(new Set());
  const [showBulkEmailDialog, setShowBulkEmailDialog] = useState(false);
  const [bulkEmailType, setBulkEmailType] = useState<string>('access_expiring');
  const [isSendingBulkEmail, setIsSendingBulkEmail] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: analytics, isLoading } = useQuery({
    queryKey: ['student-course-analytics', courseId],
    queryFn: async () => {
      let query = supabase
        .from('student_course_analytics')
        .select('*')
        .order('enrolled_at', { ascending: false });

      if (courseId) {
        query = query.eq('course_id', courseId);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data as StudentAnalytics[];
    },
  });

  const updatePaymentMutation = useMutation({
    mutationFn: async ({ 
      enrollmentId, 
      paymentStatus, 
      amountPaid,
      sendNotification,
      studentEmail,
      studentName,
      courseName,
      totalAmount
    }: { 
      enrollmentId: string; 
      paymentStatus: string; 
      amountPaid: number;
      sendNotification?: boolean;
      studentEmail?: string;
      studentName?: string;
      courseName?: string;
      totalAmount?: number;
    }) => {
      const { error } = await supabase
        .from('enrollments')
        .update({ 
          payment_status: paymentStatus,
          amount_paid: amountPaid,
          status: paymentStatus === 'full' ? 'active' : 'pending',
        })
        .eq('id', enrollmentId);
      if (error) throw error;

      // Send email notification if requested
      if (sendNotification && studentEmail) {
        try {
          await supabase.functions.invoke('send-notification', {
            body: {
              type: 'payment_updated',
              to: studentEmail,
              customerName: studentName || 'Student',
              productName: courseName || 'Course',
              courseName: courseName,
              paymentStatus: paymentStatus,
              amountPaid: amountPaid,
              totalAmount: totalAmount,
            },
          });
        } catch (emailError) {
          console.error('Failed to send notification:', emailError);
        }
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['student-course-analytics'] });
      toast({ title: 'Payment status updated' });
      setSelectedStudent(null);
    },
  });

  const sendExpirationNotification = async (student: StudentAnalytics, isExpired: boolean) => {
    if (!student.student_email) {
      toast({ title: 'No email address', description: 'Student has no email address', variant: 'destructive' });
      return;
    }

    try {
      const daysRemaining = student.access_expires_at 
        ? Math.ceil((new Date(student.access_expires_at).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
        : 0;

      await supabase.functions.invoke('send-notification', {
        body: {
          type: isExpired ? 'access_expired' : 'access_expiring',
          to: student.student_email,
          customerName: student.student_name || 'Student',
          productName: student.course_title,
          courseName: student.course_title,
          expiresAt: student.access_expires_at,
          daysRemaining: Math.max(0, daysRemaining),
        },
      });

      toast({ title: 'Notification sent', description: `Email sent to ${student.student_email}` });
    } catch (error) {
      console.error('Failed to send notification:', error);
      toast({ title: 'Failed to send notification', variant: 'destructive' });
    }
  };

  const toggleStudentSelection = (enrollmentId: string) => {
    setSelectedStudents(prev => {
      const newSet = new Set(prev);
      if (newSet.has(enrollmentId)) {
        newSet.delete(enrollmentId);
      } else {
        newSet.add(enrollmentId);
      }
      return newSet;
    });
  };

  const toggleAllStudents = () => {
    if (selectedStudents.size === filteredAnalytics?.length) {
      setSelectedStudents(new Set());
    } else {
      setSelectedStudents(new Set(filteredAnalytics?.map(s => s.enrollment_id) || []));
    }
  };

  const sendBulkEmail = async () => {
    if (selectedStudents.size === 0) {
      toast({ title: 'No students selected', variant: 'destructive' });
      return;
    }

    setIsSendingBulkEmail(true);
    const studentsToEmail = analytics?.filter(s => selectedStudents.has(s.enrollment_id) && s.student_email) || [];
    
    let successCount = 0;
    let errorCount = 0;

    for (const student of studentsToEmail) {
      try {
        const daysRemaining = student.access_expires_at 
          ? Math.ceil((new Date(student.access_expires_at).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
          : 0;

        await supabase.functions.invoke('send-notification', {
          body: {
            type: bulkEmailType,
            to: student.student_email,
            customerName: student.student_name || 'Student',
            productName: student.course_title,
            courseName: student.course_title,
            paymentStatus: student.payment_status,
            amountPaid: student.amount_paid,
            totalAmount: student.total_amount || student.course_price,
            expiresAt: student.access_expires_at,
            daysRemaining: Math.max(0, daysRemaining),
          },
        });
        successCount++;
      } catch (error) {
        console.error(`Failed to send email to ${student.student_email}:`, error);
        errorCount++;
      }
    }

    setIsSendingBulkEmail(false);
    setShowBulkEmailDialog(false);
    setSelectedStudents(new Set());
    
    toast({ 
      title: 'Bulk emails sent', 
      description: `${successCount} sent, ${errorCount} failed` 
    });
  };

  const filteredAnalytics = analytics?.filter((item) => {
    const matchesSearch = 
      item.student_name?.toLowerCase().includes(search.toLowerCase()) ||
      item.student_email?.toLowerCase().includes(search.toLowerCase()) ||
      item.course_title?.toLowerCase().includes(search.toLowerCase());
    
    const matchesStatus = statusFilter === 'all' || item.enrollment_status === statusFilter;
    const matchesPayment = paymentFilter === 'all' || item.payment_status === paymentFilter;

    return matchesSearch && matchesStatus && matchesPayment;
  });

  // Summary stats
  const totalStudents = analytics?.length || 0;
  const completedStudents = analytics?.filter(a => a.enrollment_status === 'completed').length || 0;
  const certifiedStudents = analytics?.filter(a => a.certificate_number).length || 0;
  const totalRevenue = analytics?.reduce((sum, a) => sum + Number(a.amount_paid || 0), 0) || 0;
  const avgProgress = analytics?.length 
    ? Math.round(analytics.reduce((sum, a) => sum + Number(a.progress_percent || 0), 0) / analytics.length)
    : 0;

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid gap-4 md:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
        <Skeleton className="h-[400px]" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid gap-4 md:grid-cols-5">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-full bg-primary/10">
                <Users className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">{totalStudents}</p>
                <p className="text-xs text-muted-foreground">Total Students</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-full bg-emerald-500/10">
                <CheckCircle className="h-5 w-5 text-emerald-500" />
              </div>
              <div>
                <p className="text-2xl font-bold">{completedStudents}</p>
                <p className="text-xs text-muted-foreground">Completed</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-full bg-amber-500/10">
                <Award className="h-5 w-5 text-amber-500" />
              </div>
              <div>
                <p className="text-2xl font-bold">{certifiedStudents}</p>
                <p className="text-xs text-muted-foreground">Certified</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-full bg-blue-500/10">
                <TrendingUp className="h-5 w-5 text-blue-500" />
              </div>
              <div>
                <p className="text-2xl font-bold">{avgProgress}%</p>
                <p className="text-xs text-muted-foreground">Avg Progress</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-full bg-purple-500/10">
                <CreditCard className="h-5 w-5 text-purple-500" />
              </div>
              <div>
                <p className="text-2xl font-bold">৳{totalRevenue.toLocaleString()}</p>
                <p className="text-xs text-muted-foreground">Total Revenue</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-4">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search students..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[150px]">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="completed">Completed</SelectItem>
            <SelectItem value="expired">Expired</SelectItem>
          </SelectContent>
        </Select>
        <Select value={paymentFilter} onValueChange={setPaymentFilter}>
          <SelectTrigger className="w-[150px]">
            <SelectValue placeholder="Payment" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Payments</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="partial">Partial</SelectItem>
            <SelectItem value="full">Full</SelectItem>
          </SelectContent>
        </Select>
        
        {/* Bulk Email Button */}
        {selectedStudents.size > 0 && (
          <Button onClick={() => setShowBulkEmailDialog(true)} className="ml-auto">
            <Mail className="h-4 w-4 mr-2" />
            Email {selectedStudents.size} Student{selectedStudents.size > 1 ? 's' : ''}
          </Button>
        )}
      </div>

      {/* Students Table */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Student Enrollments</CardTitle>
          {filteredAnalytics && filteredAnalytics.length > 0 && (
            <Button variant="outline" size="sm" onClick={toggleAllStudents}>
              {selectedStudents.size === filteredAnalytics.length ? 'Deselect All' : 'Select All'}
            </Button>
          )}
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[50px]">
                  <Checkbox
                    checked={filteredAnalytics?.length ? selectedStudents.size === filteredAnalytics.length : false}
                    onCheckedChange={toggleAllStudents}
                  />
                </TableHead>
                <TableHead>Student</TableHead>
                {!courseId && <TableHead>Course</TableHead>}
                <TableHead>Progress</TableHead>
                <TableHead>Quizzes</TableHead>
                <TableHead>Payment</TableHead>
                <TableHead>Certificate</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-[80px]">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredAnalytics?.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={courseId ? 8 : 9} className="text-center py-8 text-muted-foreground">
                    No students found
                  </TableCell>
                </TableRow>
              ) : (
                filteredAnalytics?.map((student) => (
                  <TableRow key={student.enrollment_id}>
                    <TableCell>
                      <Checkbox
                        checked={selectedStudents.has(student.enrollment_id)}
                        onCheckedChange={() => toggleStudentSelection(student.enrollment_id)}
                      />
                    </TableCell>
                    <TableCell>
                      <div>
                        <p className="font-medium">{student.student_name || 'Unknown'}</p>
                        <p className="text-xs text-muted-foreground">{student.student_email}</p>
                      </div>
                    </TableCell>
                    {!courseId && (
                      <TableCell>
                        <p className="text-sm line-clamp-1">{student.course_title}</p>
                      </TableCell>
                    )}
                    <TableCell>
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <Progress value={Number(student.progress_percent)} className="w-16 h-2" />
                          <span className="text-xs font-medium">{student.progress_percent}%</span>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {student.lessons_completed}/{student.total_lessons} lessons
                        </p>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="text-sm">
                        <p>{student.quizzes_passed} passed</p>
                        <p className="text-xs text-muted-foreground">
                          Avg: {student.avg_quiz_score}%
                        </p>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div>
                        <Badge 
                          variant={
                            student.payment_status === 'full' ? 'default' : 
                            student.payment_status === 'partial' ? 'secondary' : 
                            'outline'
                          }
                        >
                          {student.payment_status}
                        </Badge>
                        <p className="text-xs text-muted-foreground mt-1">
                          ৳{Number(student.amount_paid).toLocaleString()} / ৳{Number(student.total_amount || student.course_price).toLocaleString()}
                        </p>
                      </div>
                    </TableCell>
                    <TableCell>
                      {student.certificate_number ? (
                        <div>
                          <Badge variant="default" className="bg-amber-500">
                            <Award className="h-3 w-3 mr-1" />
                            Certified
                          </Badge>
                          <p className="text-xs text-muted-foreground mt-1">
                            {new Date(student.certificate_issued_at!).toLocaleDateString()}
                          </p>
                        </div>
                      ) : (
                        <span className="text-xs text-muted-foreground">-</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge 
                        variant={
                          student.enrollment_status === 'completed' ? 'default' : 
                          student.enrollment_status === 'active' ? 'secondary' : 
                          'outline'
                        }
                      >
                        {student.enrollment_status}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setSelectedStudent(student)}
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Student Detail Dialog */}
      <Dialog open={!!selectedStudent} onOpenChange={() => setSelectedStudent(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Student Details</DialogTitle>
            <DialogDescription>
              View and manage student enrollment
            </DialogDescription>
          </DialogHeader>
          {selectedStudent && (
            <div className="space-y-6">
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <p className="text-sm text-muted-foreground">Student</p>
                  <p className="font-medium">{selectedStudent.student_name}</p>
                  <p className="text-sm text-muted-foreground">{selectedStudent.student_email}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Course</p>
                  <p className="font-medium">{selectedStudent.course_title}</p>
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-3">
                <div className="p-4 rounded-lg bg-muted">
                  <p className="text-sm text-muted-foreground">Progress</p>
                  <p className="text-2xl font-bold">{selectedStudent.progress_percent}%</p>
                  <p className="text-xs text-muted-foreground">
                    {selectedStudent.lessons_completed}/{selectedStudent.total_lessons} lessons
                  </p>
                </div>
                <div className="p-4 rounded-lg bg-muted">
                  <p className="text-sm text-muted-foreground">Quiz Performance</p>
                  <p className="text-2xl font-bold">{selectedStudent.avg_quiz_score}%</p>
                  <p className="text-xs text-muted-foreground">
                    {selectedStudent.quiz_attempts} attempts, {selectedStudent.quizzes_passed} passed
                  </p>
                </div>
                <div className="p-4 rounded-lg bg-muted">
                  <p className="text-sm text-muted-foreground">Enrolled</p>
                  <p className="text-lg font-medium">
                    {new Date(selectedStudent.enrolled_at).toLocaleDateString()}
                  </p>
                  {selectedStudent.access_expires_at && (
                    <p className="text-xs text-muted-foreground">
                      Expires: {new Date(selectedStudent.access_expires_at).toLocaleDateString()}
                    </p>
                  )}
                </div>
              </div>

              {/* Payment Management */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Payment Management</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid gap-4 md:grid-cols-2">
                    <div>
                      <label className="text-sm font-medium">Payment Status</label>
                      <Select 
                        value={selectedStudent.payment_status}
                        onValueChange={(value) => {
                          updatePaymentMutation.mutate({
                            enrollmentId: selectedStudent.enrollment_id,
                            paymentStatus: value,
                            amountPaid: value === 'full' 
                              ? Number(selectedStudent.total_amount || selectedStudent.course_price)
                              : Number(selectedStudent.amount_paid),
                          });
                        }}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="pending">Pending</SelectItem>
                          <SelectItem value="partial">Partial</SelectItem>
                          <SelectItem value="full">Full</SelectItem>
                          <SelectItem value="refunded">Refunded</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <label className="text-sm font-medium">Amount Paid (৳)</label>
                      <div className="flex gap-2">
                        <Input
                          type="number"
                          value={selectedStudent.amount_paid}
                          onChange={(e) => setSelectedStudent({
                            ...selectedStudent,
                            amount_paid: Number(e.target.value),
                          })}
                        />
                        <Button 
                          onClick={() => {
                            updatePaymentMutation.mutate({
                              enrollmentId: selectedStudent.enrollment_id,
                              paymentStatus: selectedStudent.payment_status,
                              amountPaid: Number(selectedStudent.amount_paid),
                            });
                          }}
                          disabled={updatePaymentMutation.isPending}
                        >
                          Update
                        </Button>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 pt-2">
                    <input 
                      type="checkbox" 
                      id="sendNotification" 
                      className="h-4 w-4 rounded border-input"
                    />
                    <label htmlFor="sendNotification" className="text-sm text-muted-foreground">
                      Send email notification to student
                    </label>
                  </div>
                  <div className="text-sm text-muted-foreground">
                    Course Price: ৳{Number(selectedStudent.course_price).toLocaleString()}
                  </div>
                </CardContent>
              </Card>

              {/* Access Expiration */}
              {selectedStudent.access_expires_at && (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg flex items-center gap-2">
                      <Clock className="h-5 w-5 text-amber-500" />
                      Access Expiration
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-muted-foreground">Expires On</p>
                        <p className="font-medium">
                          {new Date(selectedStudent.access_expires_at).toLocaleDateString('en-US', {
                            weekday: 'long',
                            year: 'numeric',
                            month: 'long',
                            day: 'numeric',
                          })}
                        </p>
                        {(() => {
                          const daysRemaining = Math.ceil(
                            (new Date(selectedStudent.access_expires_at).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
                          );
                          return daysRemaining > 0 ? (
                            <p className={`text-sm ${daysRemaining <= 7 ? 'text-amber-500' : 'text-muted-foreground'}`}>
                              {daysRemaining} days remaining
                            </p>
                          ) : (
                            <p className="text-sm text-destructive">Access expired</p>
                          );
                        })()}
                      </div>
                      <div className="flex gap-2">
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => sendExpirationNotification(selectedStudent, false)}
                        >
                          <Mail className="h-4 w-4 mr-2" />
                          Send Reminder
                        </Button>
                        {new Date(selectedStudent.access_expires_at) < new Date() && (
                          <Button 
                            variant="destructive" 
                            size="sm"
                            onClick={() => sendExpirationNotification(selectedStudent, true)}
                          >
                            <Mail className="h-4 w-4 mr-2" />
                            Send Expired Notice
                          </Button>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Certificate Info */}
              {selectedStudent.certificate_number && (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg flex items-center gap-2">
                      <Award className="h-5 w-5 text-amber-500" />
                      Certificate
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-mono">{selectedStudent.certificate_number}</p>
                        <p className="text-sm text-muted-foreground">
                          Issued: {new Date(selectedStudent.certificate_issued_at!).toLocaleDateString()}
                        </p>
                      </div>
                      <Button variant="outline" asChild>
                        <a 
                          href={`/certificate/${selectedStudent.certificate_number}`} 
                          target="_blank" 
                          rel="noopener noreferrer"
                        >
                          View Certificate
                        </a>
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Bulk Email Dialog */}
      <Dialog open={showBulkEmailDialog} onOpenChange={setShowBulkEmailDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Send Bulk Email</DialogTitle>
            <DialogDescription>
              Send notification emails to {selectedStudents.size} selected student{selectedStudents.size > 1 ? 's' : ''}.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Email Type</label>
              <Select value={bulkEmailType} onValueChange={setBulkEmailType}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="access_expiring">Access Expiring Reminder</SelectItem>
                  <SelectItem value="access_expired">Access Expired Notice</SelectItem>
                  <SelectItem value="payment_updated">Payment Status Update</SelectItem>
                  <SelectItem value="course_access">Course Access Granted</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div className="text-sm text-muted-foreground">
              <p className="font-medium mb-2">Selected students:</p>
              <div className="max-h-32 overflow-y-auto space-y-1 bg-muted rounded-md p-2">
                {analytics?.filter(s => selectedStudents.has(s.enrollment_id)).map(s => (
                  <p key={s.enrollment_id} className="text-xs">
                    {s.student_name || 'Unknown'} - {s.student_email}
                  </p>
                ))}
              </div>
            </div>

            <div className="flex gap-2 justify-end pt-4">
              <Button variant="outline" onClick={() => setShowBulkEmailDialog(false)}>
                Cancel
              </Button>
              <Button onClick={sendBulkEmail} disabled={isSendingBulkEmail}>
                {isSendingBulkEmail ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Sending...
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4 mr-2" />
                    Send Emails
                  </>
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
