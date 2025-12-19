import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Layout } from '@/components/layout/Layout';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Award, CheckCircle, Calendar, BookOpen, Share2, Download } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

export default function Certificate() {
  const { certificateNumber } = useParams();
  const { toast } = useToast();

  const { data: certificate, isLoading, error } = useQuery({
    queryKey: ['certificate', certificateNumber],
    queryFn: async () => {
      const { data: cert, error: certError } = await supabase
        .from('certificates')
        .select(`
          *,
          courses (
            title,
            slug,
            duration_hours
          )
        `)
        .eq('certificate_number', certificateNumber)
        .single();
      if (certError) throw certError;

      // Fetch user profile separately
      let profile = null;
      if (cert.user_id) {
        const { data: profileData } = await supabase
          .from('profiles')
          .select('full_name, email')
          .eq('id', cert.user_id)
          .single();
        profile = profileData;
      }

      return { ...cert, profile };
    },
  });

  const handleShare = async () => {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({
          title: `Certificate - ${certificate?.courses?.title}`,
          text: `I have successfully completed the course "${certificate?.courses?.title}"!`,
          url,
        });
      } catch {
        // User cancelled sharing
      }
    } else {
      await navigator.clipboard.writeText(url);
      toast({ title: 'Link copied to clipboard!' });
    }
  };

  if (isLoading) {
    return (
      <Layout>
        <div className="container max-w-4xl py-12">
          <Skeleton className="h-[600px] w-full" />
        </div>
      </Layout>
    );
  }

  if (error || !certificate) {
    return (
      <Layout>
        <section className="py-20 bg-gradient-to-b from-background to-muted/20 min-h-screen">
          <div className="container max-w-2xl text-center">
            <div className="p-8 rounded-full bg-destructive/10 w-fit mx-auto mb-6">
              <Award className="h-16 w-16 text-destructive" />
            </div>
            <h1 className="text-3xl font-bold mb-4">Certificate Not Found</h1>
            <p className="text-muted-foreground mb-6">
              The certificate you're looking for doesn't exist or may have been removed.
            </p>
            <Button asChild>
              <Link to="/courses">Browse Courses</Link>
            </Button>
          </div>
        </section>
      </Layout>
    );
  }

  const recipientName = certificate.profile?.full_name || 'Student';
  const courseName = certificate.courses?.title || 'Course';
  const issueDate = new Date(certificate.issued_at).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <Layout>
      <section className="py-12 bg-gradient-to-b from-background to-muted/20 min-h-screen">
        <div className="container max-w-4xl">
          {/* Verification Badge */}
          <div className="flex items-center justify-center gap-2 mb-8">
            <Badge variant="outline" className="gap-2 px-4 py-2">
              <CheckCircle className="h-4 w-4 text-emerald-500" />
              Verified Certificate
            </Badge>
          </div>

          {/* Certificate Card */}
          <Card className="overflow-hidden border-4 border-amber-400/50 shadow-2xl">
            <CardContent className="p-0">
              {/* Certificate Header */}
              <div className="bg-gradient-to-r from-amber-500 via-amber-400 to-amber-500 p-8 text-center">
                <div className="flex justify-center mb-4">
                  <div className="p-4 rounded-full bg-white/20 backdrop-blur">
                    <Award className="h-12 w-12 text-white" />
                  </div>
                </div>
                <h1 className="text-3xl md:text-4xl font-bold text-white mb-2">
                  Certificate of Completion
                </h1>
                <p className="text-amber-100">This certifies that</p>
              </div>

              {/* Certificate Body */}
              <div className="p-8 md:p-12 text-center bg-gradient-to-b from-background to-muted/20">
                <h2 className="text-4xl md:text-5xl font-serif font-bold text-primary mb-6">
                  {recipientName}
                </h2>

                <p className="text-lg text-muted-foreground mb-4">
                  has successfully completed the course
                </p>

                <h3 className="text-2xl md:text-3xl font-semibold mb-8">
                  {courseName}
                </h3>

                <div className="flex flex-wrap justify-center gap-6 mb-8">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Calendar className="h-5 w-5" />
                    <span>Issued: {issueDate}</span>
                  </div>
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <BookOpen className="h-5 w-5" />
                    <span>{certificate.courses?.duration_hours || 0} hours of content</span>
                  </div>
                </div>

                {/* Certificate Number */}
                <div className="inline-block border-t border-b py-4 px-8">
                  <p className="text-sm text-muted-foreground">Certificate ID</p>
                  <p className="font-mono text-lg font-semibold">{certificate.certificate_number}</p>
                </div>

                {/* Decorative Elements */}
                <div className="mt-8 flex justify-center">
                  <div className="w-24 h-1 bg-gradient-to-r from-transparent via-amber-400 to-transparent" />
                </div>
              </div>

              {/* Certificate Footer */}
              <div className="bg-muted/50 p-6 flex flex-wrap items-center justify-center gap-4">
                <Button onClick={handleShare} variant="outline" className="gap-2">
                  <Share2 className="h-4 w-4" />
                  Share Certificate
                </Button>
                <Button 
                  variant="outline" 
                  className="gap-2" 
                  onClick={() => {
                    const pdfUrl = `https://fwtmnqbugpqgbpetmgyg.supabase.co/functions/v1/generate-certificate-pdf?certificate_number=${certificate.certificate_number}`;
                    window.open(pdfUrl, '_blank');
                  }}
                >
                  <Download className="h-4 w-4" />
                  Download PDF
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Verification Info */}
          <Card className="mt-8">
            <CardContent className="pt-6">
              <div className="flex items-start gap-4">
                <CheckCircle className="h-6 w-6 text-emerald-500 flex-shrink-0" />
                <div>
                  <h3 className="font-semibold mb-2">Verification</h3>
                  <p className="text-sm text-muted-foreground">
                    This certificate can be verified by visiting{' '}
                    <Link to={`/verify-certificate?id=${certificate.certificate_number}`} className="text-primary underline">
                      our verification page
                    </Link>{' '}
                    or searching for the certificate ID <span className="font-mono">{certificate.certificate_number}</span>.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>
    </Layout>
  );
}
