import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Layout } from '@/components/layout/Layout';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Award, CheckCircle, Calendar, BookOpen, Share2, Download, GraduationCap } from 'lucide-react';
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
        <div className="container max-w-5xl py-12">
          <Skeleton className="h-[700px] w-full" />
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
        <div className="container max-w-5xl">
          {/* Verification Badge */}
          <div className="flex items-center justify-center gap-2 mb-8">
            <Badge variant="outline" className="gap-2 px-4 py-2 bg-emerald-50 dark:bg-emerald-900/20 border-emerald-300">
              <CheckCircle className="h-4 w-4 text-emerald-500" />
              Verified Certificate
            </Badge>
          </div>

          {/* Certificate Card - Professional Design */}
          <Card className="overflow-hidden shadow-2xl bg-gradient-to-br from-blue-50 via-white to-blue-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900">
            <CardContent className="p-0">
              {/* Outer decorative border */}
              <div className="p-3 md:p-4">
                <div className="border-4 border-primary/30 p-2 md:p-3">
                  <div className="border-2 border-primary/20 p-4 md:p-8">
                    
                    {/* Corner Decorations */}
                    <div className="relative">
                      {/* Top corners */}
                      <div className="absolute -top-2 -left-2 w-12 h-12 border-t-4 border-l-4 border-primary/40 rounded-tl-lg"></div>
                      <div className="absolute -top-2 -right-2 w-12 h-12 border-t-4 border-r-4 border-primary/40 rounded-tr-lg"></div>
                      {/* Bottom corners */}
                      <div className="absolute -bottom-2 -left-2 w-12 h-12 border-b-4 border-l-4 border-primary/40 rounded-bl-lg"></div>
                      <div className="absolute -bottom-2 -right-2 w-12 h-12 border-b-4 border-r-4 border-primary/40 rounded-br-lg"></div>
                      
                      {/* Certificate Content */}
                      <div className="py-6 md:py-10">
                        {/* Header with Logo */}
                        <div className="text-center mb-6 md:mb-8">
                          <div className="flex items-center justify-center gap-3 mb-4">
                            <div className="p-3 rounded-full bg-primary/10 border-2 border-primary/30">
                              <GraduationCap className="h-8 w-8 md:h-10 md:w-10 text-primary" />
                            </div>
                          </div>
                          <h1 className="text-xl md:text-2xl font-bold text-primary tracking-wide">
                            Raihan Raaz Academy
                          </h1>
                          <p className="text-xs text-muted-foreground italic mt-1">Inspiring Excellence</p>
                        </div>

                        {/* Decorative Divider */}
                        <div className="flex items-center justify-center gap-2 mb-6 md:mb-8">
                          <div className="h-px w-16 md:w-24 bg-gradient-to-r from-transparent to-primary/40"></div>
                          <div className="text-primary/60">✦</div>
                          <div className="h-px w-16 md:w-24 bg-gradient-to-l from-transparent to-primary/40"></div>
                        </div>

                        {/* Certificate Title */}
                        <div className="text-center mb-6 md:mb-8">
                          <h2 className="text-4xl md:text-5xl lg:text-6xl font-serif font-bold text-primary tracking-wider uppercase">
                            Certificate
                          </h2>
                          <p className="text-xl md:text-2xl text-primary/70 font-serif tracking-widest uppercase mt-2">
                            of Completion
                          </p>
                        </div>

                        {/* Decorative Scroll */}
                        <div className="flex justify-center mb-6 md:mb-8">
                          <div className="flex items-center gap-1">
                            <div className="w-8 md:w-12 h-px bg-primary/30"></div>
                            <div className="w-2 h-2 rounded-full bg-primary/40"></div>
                            <div className="w-16 md:w-24 h-px bg-primary/30"></div>
                            <div className="w-2 h-2 rounded-full bg-primary/40"></div>
                            <div className="w-8 md:w-12 h-px bg-primary/30"></div>
                          </div>
                        </div>

                        {/* Presentation Text */}
                        <div className="text-center mb-4">
                          <p className="text-lg md:text-xl text-muted-foreground italic font-serif">
                            This Certificate is Proudly Presented to
                          </p>
                        </div>

                        {/* Recipient Name */}
                        <div className="text-center mb-6 md:mb-8">
                          <h3 className="text-3xl md:text-4xl lg:text-5xl font-serif font-bold text-primary italic py-4 border-b-2 border-primary/20 inline-block px-8">
                            {recipientName}
                          </h3>
                        </div>

                        {/* Completion Text */}
                        <div className="text-center mb-6 md:mb-8 max-w-2xl mx-auto">
                          <p className="text-base md:text-lg text-muted-foreground mb-3">
                            For successfully completing
                          </p>
                          <h4 className="text-xl md:text-2xl font-semibold text-foreground mb-4">
                            {courseName}
                          </h4>
                          <div className="flex items-center justify-center gap-2 text-muted-foreground">
                            <Calendar className="h-4 w-4" />
                            <p className="text-sm md:text-base">
                              Date of Issue: {issueDate}
                            </p>
                          </div>
                        </div>

                        {/* Decorative Divider */}
                        <div className="flex items-center justify-center gap-2 mb-8">
                          <div className="h-px w-20 md:w-32 bg-gradient-to-r from-transparent to-primary/30"></div>
                          <div className="w-3 h-3 rotate-45 border border-primary/40"></div>
                          <div className="h-px w-20 md:w-32 bg-gradient-to-l from-transparent to-primary/30"></div>
                        </div>

                        {/* Signatures Section */}
                        <div className="grid grid-cols-2 gap-8 md:gap-16 max-w-2xl mx-auto mb-8">
                          <div className="text-center">
                            <div className="border-b-2 border-primary/30 mb-2 h-12 flex items-end justify-center pb-1">
                              <span className="font-serif italic text-primary/60 text-sm">Signature</span>
                            </div>
                            <p className="font-semibold text-foreground text-sm md:text-base">Md. Raihan Raaz</p>
                            <p className="text-xs md:text-sm text-primary">Founder & Lead Instructor</p>
                            <p className="text-xs text-muted-foreground">Raihan Raaz Academy</p>
                          </div>
                          <div className="text-center">
                            <div className="border-b-2 border-primary/30 mb-2 h-12 flex items-end justify-center pb-1">
                              <span className="font-serif italic text-primary/60 text-sm">Signature</span>
                            </div>
                            <p className="font-semibold text-foreground text-sm md:text-base">Academic Director</p>
                            <p className="text-xs md:text-sm text-primary">Program Coordinator</p>
                            <p className="text-xs text-muted-foreground">Raihan Raaz Academy</p>
                          </div>
                        </div>

                        {/* Certificate ID */}
                        <div className="text-center pt-4 border-t border-primary/20">
                          <div className="inline-flex items-center gap-2 bg-primary/5 px-6 py-3 rounded-lg border border-primary/20">
                            <Award className="h-5 w-5 text-primary" />
                            <div>
                              <p className="text-xs text-muted-foreground">Certificate ID</p>
                              <p className="font-mono text-sm md:text-base font-semibold text-foreground">{certificate.certificate_number}</p>
                            </div>
                          </div>
                        </div>

                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Certificate Footer - Actions */}
              <div className="bg-muted/50 p-6 flex flex-wrap items-center justify-center gap-4 border-t">
                <Button onClick={handleShare} variant="outline" className="gap-2">
                  <Share2 className="h-4 w-4" />
                  Share Certificate
                </Button>
                <Button 
                  variant="default" 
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
                    or searching for the certificate ID <span className="font-mono bg-muted px-2 py-0.5 rounded">{certificate.certificate_number}</span>.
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
