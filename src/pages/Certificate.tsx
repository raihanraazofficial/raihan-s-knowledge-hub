import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Layout } from '@/components/layout/Layout';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Award, CheckCircle, Calendar, BookOpen, Share2, Download, GraduationCap, QrCode } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useEffect, useState } from 'react';
import QRCode from 'qrcode';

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
            duration_hours,
            teacher_id,
            founder_signature_url,
            teacher_signature_url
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

      // Fetch teacher profile if exists
      let teacherProfile = null;
      if (cert.courses?.teacher_id) {
        const { data: teacherData } = await supabase
          .from('profiles')
          .select('full_name')
          .eq('id', cert.courses.teacher_id)
          .single();
        teacherProfile = teacherData;
      }

      return { ...cert, profile, teacherProfile };
    },
  });

  const [qrCodeUrl, setQrCodeUrl] = useState<string>('');

  // Generate QR code when certificate loads
  useEffect(() => {
    if (certificate?.certificate_number) {
      const verifyUrl = `https://www.raihanraaz.me/verify-certificate?id=${certificate.certificate_number}`;
      QRCode.toDataURL(verifyUrl, {
        width: 120,
        margin: 1,
        color: { dark: '#215a8c', light: '#ffffff' }
      }).then(setQrCodeUrl).catch(console.error);
    }
  }, [certificate?.certificate_number]);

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
  const teacherName = certificate.teacherProfile?.full_name || null;
  const founderSignature = certificate.courses?.founder_signature_url || null;
  const teacherSignature = certificate.courses?.teacher_signature_url || null;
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
              {/* Outer decorative border with ornate pattern */}
              <div className="p-2 md:p-3 bg-gradient-to-br from-primary/5 to-primary/10">
                {/* Ornate outer border */}
                <div 
                  className="p-1 md:p-2"
                  style={{
                    background: `
                      repeating-linear-gradient(
                        0deg,
                        hsl(var(--primary) / 0.3) 0px,
                        hsl(var(--primary) / 0.3) 2px,
                        transparent 2px,
                        transparent 8px
                      ),
                      repeating-linear-gradient(
                        90deg,
                        hsl(var(--primary) / 0.3) 0px,
                        hsl(var(--primary) / 0.3) 2px,
                        transparent 2px,
                        transparent 8px
                      )
                    `
                  }}
                >
                  <div className="bg-gradient-to-br from-blue-50 via-white to-blue-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900 p-2 md:p-3">
                    {/* Inner decorative border */}
                    <div className="border-4 border-double border-primary/40 p-2 md:p-3">
                      <div className="border border-primary/20 p-4 md:p-8 relative">
                        
                        {/* Ornate Corner Decorations */}
                        <div className="absolute top-0 left-0 w-16 h-16 md:w-24 md:h-24">
                          <svg viewBox="0 0 100 100" className="w-full h-full text-primary/40">
                            <path d="M0,0 L40,0 L40,5 L5,5 L5,40 L0,40 Z" fill="currentColor"/>
                            <path d="M15,15 C15,15 25,15 25,25 C25,35 15,35 15,25" stroke="currentColor" strokeWidth="2" fill="none"/>
                            <circle cx="35" cy="10" r="3" fill="currentColor"/>
                            <circle cx="10" cy="35" r="3" fill="currentColor"/>
                          </svg>
                        </div>
                        <div className="absolute top-0 right-0 w-16 h-16 md:w-24 md:h-24 rotate-90">
                          <svg viewBox="0 0 100 100" className="w-full h-full text-primary/40">
                            <path d="M0,0 L40,0 L40,5 L5,5 L5,40 L0,40 Z" fill="currentColor"/>
                            <path d="M15,15 C15,15 25,15 25,25 C25,35 15,35 15,25" stroke="currentColor" strokeWidth="2" fill="none"/>
                            <circle cx="35" cy="10" r="3" fill="currentColor"/>
                            <circle cx="10" cy="35" r="3" fill="currentColor"/>
                          </svg>
                        </div>
                        <div className="absolute bottom-0 left-0 w-16 h-16 md:w-24 md:h-24 -rotate-90">
                          <svg viewBox="0 0 100 100" className="w-full h-full text-primary/40">
                            <path d="M0,0 L40,0 L40,5 L5,5 L5,40 L0,40 Z" fill="currentColor"/>
                            <path d="M15,15 C15,15 25,15 25,25 C25,35 15,35 15,25" stroke="currentColor" strokeWidth="2" fill="none"/>
                            <circle cx="35" cy="10" r="3" fill="currentColor"/>
                            <circle cx="10" cy="35" r="3" fill="currentColor"/>
                          </svg>
                        </div>
                        <div className="absolute bottom-0 right-0 w-16 h-16 md:w-24 md:h-24 rotate-180">
                          <svg viewBox="0 0 100 100" className="w-full h-full text-primary/40">
                            <path d="M0,0 L40,0 L40,5 L5,5 L5,40 L0,40 Z" fill="currentColor"/>
                            <path d="M15,15 C15,15 25,15 25,25 C25,35 15,35 15,25" stroke="currentColor" strokeWidth="2" fill="none"/>
                            <circle cx="35" cy="10" r="3" fill="currentColor"/>
                            <circle cx="10" cy="35" r="3" fill="currentColor"/>
                          </svg>
                        </div>

                        {/* Top center ornament */}
                        <div className="absolute -top-1 left-1/2 -translate-x-1/2">
                          <svg viewBox="0 0 120 30" className="w-24 md:w-32 h-6 md:h-8 text-primary/50">
                            <path d="M60,25 C40,25 30,15 10,15 M60,25 C80,25 90,15 110,15" stroke="currentColor" strokeWidth="2" fill="none"/>
                            <circle cx="60" cy="20" r="4" fill="currentColor"/>
                            <circle cx="40" cy="22" r="2" fill="currentColor"/>
                            <circle cx="80" cy="22" r="2" fill="currentColor"/>
                          </svg>
                        </div>

                        {/* Bottom center ornament */}
                        <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 rotate-180">
                          <svg viewBox="0 0 120 30" className="w-24 md:w-32 h-6 md:h-8 text-primary/50">
                            <path d="M60,25 C40,25 30,15 10,15 M60,25 C80,25 90,15 110,15" stroke="currentColor" strokeWidth="2" fill="none"/>
                            <circle cx="60" cy="20" r="4" fill="currentColor"/>
                            <circle cx="40" cy="22" r="2" fill="currentColor"/>
                            <circle cx="80" cy="22" r="2" fill="currentColor"/>
                          </svg>
                        </div>
                        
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
                              RR Academy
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
                        <div className="flex items-center justify-center gap-2 mb-6">
                          <div className="h-px w-20 md:w-32 bg-gradient-to-r from-transparent to-primary/30"></div>
                          <div className="w-3 h-3 rotate-45 border border-primary/40"></div>
                          <div className="h-px w-20 md:w-32 bg-gradient-to-l from-transparent to-primary/30"></div>
                        </div>

                        {/* Certificate ID - Before Signatures */}
                        <div className="text-center mb-8">
                          <div className="inline-flex items-center gap-2 bg-primary/5 px-6 py-3 rounded-lg border border-primary/20">
                            <Award className="h-5 w-5 text-primary" />
                            <div>
                              <p className="text-xs text-muted-foreground">Certificate ID</p>
                              <p className="font-mono text-sm md:text-base font-semibold text-foreground">{certificate.certificate_number}</p>
                            </div>
                          </div>
                        </div>

                        {/* Signatures Section */}
                        <div className="grid grid-cols-2 gap-8 md:gap-16 max-w-2xl mx-auto pt-6 border-t border-primary/20">
                          {/* Founder Signature */}
                          <div className="text-center">
                            <div className="border-b-2 border-primary/30 mb-2 h-16 flex items-end justify-center pb-1">
                              {founderSignature ? (
                                <img src={founderSignature} alt="Founder signature" className="h-14 object-contain" />
                              ) : (
                                <span className="font-serif italic text-primary/60 text-sm">Signature</span>
                              )}
                            </div>
                            <p className="font-semibold text-foreground text-sm md:text-base">Raihan Uddin</p>
                            <p className="text-xs md:text-sm text-primary">Founder & Lead Instructor</p>
                            <p className="text-xs text-muted-foreground">RR Academy</p>
                          </div>
                          
                          {/* Course Teacher Signature */}
                          <div className="text-center">
                            <div className="border-b-2 border-primary/30 mb-2 h-16 flex items-end justify-center pb-1">
                              {teacherSignature ? (
                                <img src={teacherSignature} alt="Teacher signature" className="h-14 object-contain" />
                              ) : (
                                <span className="font-serif italic text-primary/60 text-sm">Signature</span>
                              )}
                            </div>
                            <p className="font-semibold text-foreground text-sm md:text-base">{teacherName || 'Course Instructor'}</p>
                            <p className="text-xs md:text-sm text-primary">Course Teacher</p>
                            <p className="text-xs text-muted-foreground">RR Academy</p>
                          </div>
                        </div>

                        {/* QR Code for Verification */}
                        {qrCodeUrl && (
                          <div className="text-center mt-6 pt-6 border-t border-primary/20">
                            <div className="inline-flex flex-col items-center gap-2">
                              <img src={qrCodeUrl} alt="Verification QR Code" className="w-20 h-20 md:w-24 md:h-24" />
                              <p className="text-xs text-muted-foreground flex items-center gap-1">
                                <QrCode className="h-3 w-3" />
                                Scan to Verify
                              </p>
                            </div>
                          </div>
                        )}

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
