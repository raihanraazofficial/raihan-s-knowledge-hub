import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Upload, Users, FileText, AlertCircle } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';

interface BulkEnrollDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  courses: Array<{ id: string; title: string; price: number }>;
}

interface EnrollResult {
  email: string;
  success: boolean;
  error?: string;
}

export function BulkEnrollDialog({
  open,
  onOpenChange,
  courses,
}: BulkEnrollDialogProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedCourse, setSelectedCourse] = useState('');
  const [emailList, setEmailList] = useState('');
  const [paymentType, setPaymentType] = useState<'full' | 'partial' | 'free'>('free');
  const [results, setResults] = useState<EnrollResult[]>([]);

  const parseEmails = (text: string): string[] => {
    // Support comma, semicolon, newline, and space separated emails
    const emails = text
      .split(/[,;\n\s]+/)
      .map(email => email.trim().toLowerCase())
      .filter(email => email.includes('@'));
    return [...new Set(emails)]; // Remove duplicates
  };

  const handleCSVUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      // Extract emails from CSV - assumes email is in first column or any column containing @
      const lines = text.split('\n');
      const emails: string[] = [];
      
      lines.forEach(line => {
        const cells = line.split(',');
        cells.forEach(cell => {
          const trimmed = cell.trim().replace(/"/g, '');
          if (trimmed.includes('@')) {
            emails.push(trimmed.toLowerCase());
          }
        });
      });

      setEmailList(prev => {
        const existing = prev ? prev + '\n' : '';
        return existing + emails.join('\n');
      });
    };
    reader.readAsText(file);
  };

  const enrollMutation = useMutation({
    mutationFn: async () => {
      const emails = parseEmails(emailList);
      if (emails.length === 0) throw new Error('No valid emails found');

      const course = courses.find(c => c.id === selectedCourse);
      if (!course) throw new Error('Please select a course');

      const results: EnrollResult[] = [];

      for (const email of emails) {
        try {
          // Find user by email
          const { data: profile } = await supabase
            .from('profiles')
            .select('id')
            .eq('email', email)
            .single();

          if (!profile) {
            results.push({ email, success: false, error: 'User not found' });
            continue;
          }

          // Check if already enrolled
          const { data: existing } = await supabase
            .from('enrollments')
            .select('id')
            .eq('user_id', profile.id)
            .eq('course_id', selectedCourse)
            .single();

          if (existing) {
            results.push({ email, success: false, error: 'Already enrolled' });
            continue;
          }

          // Create enrollment
          const enrollmentData: any = {
            user_id: profile.id,
            course_id: selectedCourse,
            status: 'active',
            payment_status: paymentType === 'free' ? 'free' : paymentType,
            payment_type: paymentType === 'free' ? 'free' : paymentType,
            total_amount: course.price,
            amount_paid: paymentType === 'free' || paymentType === 'full' ? course.price : 0,
          };

          const { error } = await supabase
            .from('enrollments')
            .insert(enrollmentData);

          if (error) {
            results.push({ email, success: false, error: error.message });
          } else {
            results.push({ email, success: true });
          }
        } catch (error: any) {
          results.push({ email, success: false, error: error.message });
        }
      }

      return results;
    },
    onSuccess: (results) => {
      setResults(results);
      queryClient.invalidateQueries({ queryKey: ['teacher-enrollment-stats'] });
      queryClient.invalidateQueries({ queryKey: ['teacher-stats'] });
      
      const successCount = results.filter(r => r.success).length;
      const failCount = results.filter(r => !r.success).length;
      
      toast({
        title: 'Bulk enrollment completed',
        description: `${successCount} enrolled, ${failCount} failed`,
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Bulk enrollment failed',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  const resetDialog = () => {
    setEmailList('');
    setResults([]);
    setSelectedCourse('');
  };

  return (
    <Dialog open={open} onOpenChange={(open) => {
      if (!open) resetDialog();
      onOpenChange(open);
    }}>
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Bulk Student Enrollment
          </DialogTitle>
          <DialogDescription>
            Enroll multiple students at once using email addresses
          </DialogDescription>
        </DialogHeader>

        {results.length > 0 ? (
          <div className="space-y-4">
            <h3 className="font-medium">Enrollment Results</h3>
            <div className="max-h-[300px] overflow-y-auto border rounded-lg">
              <table className="w-full text-sm">
                <thead className="bg-muted sticky top-0">
                  <tr>
                    <th className="text-left p-2">Email</th>
                    <th className="text-left p-2">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {results.map((result, i) => (
                    <tr key={i} className="border-t">
                      <td className="p-2">{result.email}</td>
                      <td className="p-2">
                        {result.success ? (
                          <span className="text-green-600">✓ Enrolled</span>
                        ) : (
                          <span className="text-destructive">✗ {result.error}</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <DialogFooter>
              <Button onClick={() => onOpenChange(false)}>Close</Button>
            </DialogFooter>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Select Course</Label>
              <Select value={selectedCourse} onValueChange={setSelectedCourse}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a course..." />
                </SelectTrigger>
                <SelectContent>
                  {courses.map(course => (
                    <SelectItem key={course.id} value={course.id}>
                      {course.title} (৳{course.price})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Payment Type</Label>
              <Select value={paymentType} onValueChange={(v: 'full' | 'partial' | 'free') => setPaymentType(v)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="free">Free Access</SelectItem>
                  <SelectItem value="full">Full Payment</SelectItem>
                  <SelectItem value="partial">Partial Payment (Pending)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <Tabs defaultValue="paste">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="paste">
                  <FileText className="h-4 w-4 mr-2" />
                  Paste Emails
                </TabsTrigger>
                <TabsTrigger value="upload">
                  <Upload className="h-4 w-4 mr-2" />
                  Upload CSV
                </TabsTrigger>
              </TabsList>
              <TabsContent value="paste" className="space-y-2">
                <Label htmlFor="emails">Email Addresses</Label>
                <Textarea
                  id="emails"
                  value={emailList}
                  onChange={(e) => setEmailList(e.target.value)}
                  placeholder="Enter email addresses (one per line, or comma/semicolon separated)"
                  rows={6}
                />
                <p className="text-xs text-muted-foreground">
                  Found {parseEmails(emailList).length} unique email(s)
                </p>
              </TabsContent>
              <TabsContent value="upload" className="space-y-2">
                <Label htmlFor="csv">Upload CSV File</Label>
                <Input
                  id="csv"
                  type="file"
                  accept=".csv,.txt"
                  onChange={handleCSVUpload}
                />
                <p className="text-xs text-muted-foreground">
                  Upload a CSV file with email addresses. Emails can be in any column.
                </p>
                {emailList && (
                  <Alert>
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>
                      Found {parseEmails(emailList).length} email(s) from uploaded file
                    </AlertDescription>
                  </Alert>
                )}
              </TabsContent>
            </Tabs>

            <DialogFooter>
              <Button variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button
                onClick={() => enrollMutation.mutate()}
                disabled={enrollMutation.isPending || !selectedCourse || parseEmails(emailList).length === 0}
              >
                {enrollMutation.isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Enrolling...
                  </>
                ) : (
                  <>
                    <Users className="h-4 w-4 mr-2" />
                    Enroll {parseEmails(emailList).length} Students
                  </>
                )}
              </Button>
            </DialogFooter>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
