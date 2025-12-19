import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Download, Loader2, FileArchive } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface BulkReportExportProps {
  courseId: string;
  courseName: string;
  studentCount: number;
}

export function BulkReportExport({ courseId, courseName, studentCount }: BulkReportExportProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const { toast } = useToast();

  const generateBulkReports = async () => {
    setIsLoading(true);
    setProgress(0);
    
    try {
      // Get all enrolled students for this course
      const { data: enrollments, error: enrollError } = await supabase
        .from('student_course_analytics')
        .select('user_id, student_name, student_email')
        .eq('course_id', courseId);

      if (enrollError) throw enrollError;
      if (!enrollments || enrollments.length === 0) {
        toast({ title: 'No students enrolled in this course', variant: 'destructive' });
        return;
      }

      const reports: { studentName: string; html: string }[] = [];
      
      for (let i = 0; i < enrollments.length; i++) {
        const enrollment = enrollments[i];
        setProgress(Math.round(((i + 1) / enrollments.length) * 100));
        
        const { data, error } = await supabase.functions.invoke('generate-student-report', {
          body: { studentId: enrollment.user_id, courseId },
        });

        if (!error && data?.reportHtml) {
          reports.push({
            studentName: enrollment.student_name || 'Unknown',
            html: data.reportHtml,
          });
        }
      }

      if (reports.length === 0) {
        toast({ title: 'Failed to generate any reports', variant: 'destructive' });
        return;
      }

      // Create a combined HTML document with all reports
      const combinedHtml = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>${courseName} - All Student Reports</title>
  <style>
    @media print {
      .report-page { page-break-after: always; }
      .report-page:last-child { page-break-after: avoid; }
    }
    body { font-family: Arial, sans-serif; margin: 0; padding: 20px; }
    .report-page { margin-bottom: 40px; border-bottom: 2px solid #ccc; padding-bottom: 40px; }
    .toc { margin-bottom: 40px; page-break-after: always; }
    .toc h1 { color: #333; }
    .toc ul { list-style: none; padding: 0; }
    .toc li { padding: 8px 0; border-bottom: 1px solid #eee; }
    .toc a { color: #0066cc; text-decoration: none; }
  </style>
</head>
<body>
  <div class="toc">
    <h1>${courseName} - Student Reports</h1>
    <p>Generated on: ${new Date().toLocaleDateString()}</p>
    <p>Total Students: ${reports.length}</p>
    <h2>Table of Contents</h2>
    <ul>
      ${reports.map((r, i) => `<li>${i + 1}. ${r.studentName}</li>`).join('')}
    </ul>
  </div>
  ${reports.map((r) => `<div class="report-page">${r.html}</div>`).join('\n')}
</body>
</html>`;

      // Download the combined report
      const blob = new Blob([combinedHtml], { type: 'text/html' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${courseName.replace(/\s+/g, '_')}_All_Student_Reports.html`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      toast({ title: `Downloaded reports for ${reports.length} students` });
    } catch (error: any) {
      console.error('Error generating bulk reports:', error);
      toast({
        title: 'Failed to generate reports',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
      setProgress(0);
    }
  };

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={generateBulkReports}
      disabled={isLoading || studentCount === 0}
      className="gap-2"
    >
      {isLoading ? (
        <>
          <Loader2 className="h-4 w-4 animate-spin" />
          {progress}%
        </>
      ) : (
        <>
          <FileArchive className="h-4 w-4" />
          Export All Reports
        </>
      )}
    </Button>
  );
}
