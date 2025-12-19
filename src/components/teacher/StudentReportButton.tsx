import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { FileText, Download, Loader2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface StudentReportButtonProps {
  studentId: string;
  courseId: string;
  studentName: string;
  courseName: string;
}

export function StudentReportButton({ 
  studentId, 
  courseId, 
  studentName,
  courseName 
}: StudentReportButtonProps) {
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const generateReport = async () => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('generate-student-report', {
        body: { studentId, courseId },
      });

      if (error) throw error;

      if (data?.reportHtml) {
        // Create a blob from the HTML
        const blob = new Blob([data.reportHtml], { type: 'text/html' });
        const url = URL.createObjectURL(blob);
        
        // Create download link
        const a = document.createElement('a');
        a.href = url;
        a.download = `${studentName.replace(/\s+/g, '_')}_${courseName.replace(/\s+/g, '_')}_Report.html`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);

        toast({ title: 'Report downloaded successfully' });
      }
    } catch (error: any) {
      console.error('Error generating report:', error);
      toast({
        title: 'Failed to generate report',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={generateReport}
      disabled={isLoading}
    >
      {isLoading ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : (
        <Download className="h-4 w-4" />
      )}
    </Button>
  );
}
