import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Award, Download, Loader2, Share2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface CertificateDisplayProps {
  certificate: {
    id: string;
    certificate_number: string;
    student_name: string | null;
    course_title: string | null;
    completion_date: string | null;
    issued_at: string | null;
    pdf_url: string | null;
  };
}

export function CertificateDisplay({ certificate }: CertificateDisplayProps) {
  const formattedDate = certificate.completion_date 
    ? new Date(certificate.completion_date).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : 'N/A';

  const handleShare = async () => {
    const shareUrl = `${window.location.origin}/certificate/${certificate.certificate_number}`;
    if (navigator.share) {
      await navigator.share({
        title: 'My Certificate',
        text: `I just earned a certificate for completing ${certificate.course_title}!`,
        url: shareUrl,
      });
    } else {
      await navigator.clipboard.writeText(shareUrl);
    }
  };

  return (
    <Card className="overflow-hidden">
      <div className="bg-gradient-to-br from-primary/10 via-primary/5 to-background p-8">
        <div className="text-center space-y-6">
          {/* Certificate Header */}
          <div className="flex justify-center">
            <div className="p-4 rounded-full bg-primary/10">
              <Award className="h-12 w-12 text-primary" />
            </div>
          </div>

          <div className="space-y-2">
            <Badge variant="outline" className="text-xs tracking-widest">
              CERTIFICATE OF COMPLETION
            </Badge>
            <h2 className="text-3xl font-serif font-bold text-foreground">
              {certificate.course_title || 'Course Certificate'}
            </h2>
          </div>

          {/* Certificate Body */}
          <div className="py-6 space-y-4">
            <p className="text-muted-foreground">This certifies that</p>
            <p className="text-2xl font-semibold text-foreground">
              {certificate.student_name || 'Student'}
            </p>
            <p className="text-muted-foreground">
              has successfully completed all requirements for this course
            </p>
          </div>

          {/* Certificate Footer */}
          <div className="pt-6 border-t border-border/50 space-y-4">
            <div className="flex justify-center gap-8 text-sm text-muted-foreground">
              <div>
                <p className="font-medium text-foreground">Date</p>
                <p>{formattedDate}</p>
              </div>
              <div>
                <p className="font-medium text-foreground">Certificate ID</p>
                <p className="font-mono text-xs">{certificate.certificate_number}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <CardContent className="p-4 border-t">
        <div className="flex justify-center gap-2">
          <Button variant="outline" size="sm" onClick={handleShare}>
            <Share2 className="h-4 w-4 mr-2" />
            Share
          </Button>
          {certificate.pdf_url && (
            <Button variant="outline" size="sm" asChild>
              <a href={certificate.pdf_url} target="_blank" rel="noopener noreferrer">
                <Download className="h-4 w-4 mr-2" />
                Download PDF
              </a>
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

interface CertificateGeneratorProps {
  userId: string;
  courseId: string;
  courseTitle: string;
  onGenerated?: () => void;
}

export function CertificateGenerator({ userId, courseId, courseTitle, onGenerated }: CertificateGeneratorProps) {
  const { toast } = useToast();

  const generateMutation = useMutation({
    mutationFn: async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error('Not authenticated');

      const response = await fetch(
        `https://fwtmnqbugpqgbpetmgyg.supabase.co/functions/v1/generate-certificate`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${session.access_token}`,
          },
          body: JSON.stringify({ userId, courseId }),
        }
      );

      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.error || 'Failed to generate certificate');
      }

      return data;
    },
    onSuccess: (data) => {
      toast({
        title: '🎉 Certificate Generated!',
        description: 'Your certificate has been created successfully.',
      });
      onGenerated?.();
    },
    onError: (error: Error) => {
      toast({
        title: 'Cannot generate certificate',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  return (
    <Card className="p-6 text-center space-y-4">
      <div className="flex justify-center">
        <div className="p-4 rounded-full bg-primary/10">
          <Award className="h-10 w-10 text-primary" />
        </div>
      </div>
      <div>
        <h3 className="text-lg font-semibold">Ready for Your Certificate?</h3>
        <p className="text-sm text-muted-foreground mt-1">
          Complete all lessons and pass all quizzes to earn your certificate for "{courseTitle}"
        </p>
      </div>
      <Button 
        onClick={() => generateMutation.mutate()}
        disabled={generateMutation.isPending}
      >
        {generateMutation.isPending ? (
          <>
            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            Generating...
          </>
        ) : (
          <>
            <Award className="h-4 w-4 mr-2" />
            Generate Certificate
          </>
        )}
      </Button>
    </Card>
  );
}
