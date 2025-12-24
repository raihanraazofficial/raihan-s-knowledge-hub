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
            teacher_signature_url,
            certificate_template_id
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

      // Fetch certificate template if exists
      let template = null;
      if (cert.courses?.certificate_template_id) {
        const { data: templateData } = await supabase
          .from('certificate_templates')
          .select('*')
          .eq('id', cert.courses.certificate_template_id)
          .single();
        template = templateData;
      } else {
        // Get default template
        const { data: defaultTemplate } = await supabase
          .from('certificate_templates')
          .select('*')
          .eq('is_default', true)
          .single();
        template = defaultTemplate;
      }

      return { ...cert, profile, teacherProfile, template };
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

  // Template settings with fallbacks
  const template = certificate.template;
  const primaryColor = template?.primary_color || '#d97706';
  const secondaryColor = template?.secondary_color || '#f59e0b';
  const accentColor = template?.accent_color || '#fef3c7';
  const textColor = template?.text_color || '#1c1917';
  const logoUrl = template?.logo_url || null;
  const headerFont = template?.header_font || 'Cinzel';
  const bodyFont = template?.body_font || 'Cormorant Garamond';
  const nameFont = template?.name_font || 'Great Vibes';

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
          <Card className="overflow-hidden shadow-2xl bg-gradient-to-br from-amber-50 via-white to-amber-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900">
            <CardContent className="p-0">
              {/* Outer decorative border with gold pattern */}
              <div className="p-3 md:p-4 bg-gradient-to-br from-amber-100/50 to-amber-200/30 dark:from-amber-900/20 dark:to-amber-800/10">
                {/* Gold ornate outer border */}
                <div 
                  className="p-2 md:p-3"
                  style={{
                    background: `
                      repeating-linear-gradient(
                        0deg,
                        hsl(45, 80%, 50%, 0.4) 0px,
                        hsl(45, 80%, 50%, 0.4) 2px,
                        transparent 2px,
                        transparent 10px
                      ),
                      repeating-linear-gradient(
                        90deg,
                        hsl(45, 80%, 50%, 0.4) 0px,
                        hsl(45, 80%, 50%, 0.4) 2px,
                        transparent 2px,
                        transparent 10px
                      )
                    `
                  }}
                >
                  <div className="bg-gradient-to-br from-amber-50 via-white to-amber-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900 p-3 md:p-4">
                    {/* Inner gold border */}
                    <div className="border-4 border-double border-amber-500/60 dark:border-amber-600/40 p-3 md:p-4">
                      <div className="border-2 border-amber-400/40 dark:border-amber-700/30 p-6 md:p-10 relative">
                        
                        {/* Ornate Corner Decorations - Gold */}
                        <div className="absolute top-2 left-2 w-20 h-20 md:w-28 md:h-28">
                          <svg viewBox="0 0 100 100" className="w-full h-full text-amber-500/60 dark:text-amber-600/50">
                            <path d="M0,0 L50,0 L50,8 L8,8 L8,50 L0,50 Z" fill="currentColor"/>
                            <path d="M20,20 C20,20 35,20 35,35 C35,50 20,50 20,35" stroke="currentColor" strokeWidth="3" fill="none"/>
                            <circle cx="45" cy="12" r="4" fill="currentColor"/>
                            <circle cx="12" cy="45" r="4" fill="currentColor"/>
                            <path d="M5,5 L15,5 L15,15 L5,15 Z" fill="currentColor" opacity="0.5"/>
                          </svg>
                        </div>
                        <div className="absolute top-2 right-2 w-20 h-20 md:w-28 md:h-28 rotate-90">
                          <svg viewBox="0 0 100 100" className="w-full h-full text-amber-500/60 dark:text-amber-600/50">
                            <path d="M0,0 L50,0 L50,8 L8,8 L8,50 L0,50 Z" fill="currentColor"/>
                            <path d="M20,20 C20,20 35,20 35,35 C35,50 20,50 20,35" stroke="currentColor" strokeWidth="3" fill="none"/>
                            <circle cx="45" cy="12" r="4" fill="currentColor"/>
                            <circle cx="12" cy="45" r="4" fill="currentColor"/>
                            <path d="M5,5 L15,5 L15,15 L5,15 Z" fill="currentColor" opacity="0.5"/>
                          </svg>
                        </div>
                        <div className="absolute bottom-2 left-2 w-20 h-20 md:w-28 md:h-28 -rotate-90">
                          <svg viewBox="0 0 100 100" className="w-full h-full text-amber-500/60 dark:text-amber-600/50">
                            <path d="M0,0 L50,0 L50,8 L8,8 L8,50 L0,50 Z" fill="currentColor"/>
                            <path d="M20,20 C20,20 35,20 35,35 C35,50 20,50 20,35" stroke="currentColor" strokeWidth="3" fill="none"/>
                            <circle cx="45" cy="12" r="4" fill="currentColor"/>
                            <circle cx="12" cy="45" r="4" fill="currentColor"/>
                            <path d="M5,5 L15,5 L15,15 L5,15 Z" fill="currentColor" opacity="0.5"/>
                          </svg>
                        </div>
                        <div className="absolute bottom-2 right-2 w-20 h-20 md:w-28 md:h-28 rotate-180">
                          <svg viewBox="0 0 100 100" className="w-full h-full text-amber-500/60 dark:text-amber-600/50">
                            <path d="M0,0 L50,0 L50,8 L8,8 L8,50 L0,50 Z" fill="currentColor"/>
                            <path d="M20,20 C20,20 35,20 35,35 C35,50 20,50 20,35" stroke="currentColor" strokeWidth="3" fill="none"/>
                            <circle cx="45" cy="12" r="4" fill="currentColor"/>
                            <circle cx="12" cy="45" r="4" fill="currentColor"/>
                            <path d="M5,5 L15,5 L15,15 L5,15 Z" fill="currentColor" opacity="0.5"/>
                          </svg>
                        </div>

                        {/* Top center ornament */}
                        <div className="absolute -top-1 left-1/2 -translate-x-1/2">
                          <svg viewBox="0 0 160 40" className="w-32 md:w-44 h-8 md:h-10 text-amber-500/70 dark:text-amber-600/60">
                            <path d="M80,35 C55,35 40,20 10,20 M80,35 C105,35 120,20 150,20" stroke="currentColor" strokeWidth="2.5" fill="none"/>
                            <circle cx="80" cy="28" r="6" fill="currentColor"/>
                            <circle cx="55" cy="32" r="3" fill="currentColor"/>
                            <circle cx="105" cy="32" r="3" fill="currentColor"/>
                            <circle cx="35" cy="25" r="2" fill="currentColor"/>
                            <circle cx="125" cy="25" r="2" fill="currentColor"/>
                          </svg>
                        </div>

                        {/* Bottom center ornament */}
                        <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 rotate-180">
                          <svg viewBox="0 0 160 40" className="w-32 md:w-44 h-8 md:h-10 text-amber-500/70 dark:text-amber-600/60">
                            <path d="M80,35 C55,35 40,20 10,20 M80,35 C105,35 120,20 150,20" stroke="currentColor" strokeWidth="2.5" fill="none"/>
                            <circle cx="80" cy="28" r="6" fill="currentColor"/>
                            <circle cx="55" cy="32" r="3" fill="currentColor"/>
                            <circle cx="105" cy="32" r="3" fill="currentColor"/>
                            <circle cx="35" cy="25" r="2" fill="currentColor"/>
                            <circle cx="125" cy="25" r="2" fill="currentColor"/>
                          </svg>
                        </div>
                        
                        {/* Certificate Content */}
                        <div className="py-8 md:py-12">
                          {/* Header with Logo & Academy Name */}
                          <div className="text-center mb-8 md:mb-10">
                            <div className="flex items-center justify-center gap-4 mb-4">
                              {logoUrl ? (
                                <img 
                                  src={logoUrl} 
                                  alt="Logo" 
                                  className="h-14 w-14 md:h-20 md:w-20 object-contain rounded-full border-2 shadow-lg"
                                  style={{ borderColor: primaryColor }}
                                />
                              ) : (
                                <div 
                                  className="p-4 rounded-full shadow-lg"
                                  style={{ 
                                    background: `linear-gradient(135deg, ${accentColor}, ${secondaryColor}20)`,
                                    borderWidth: '2px',
                                    borderColor: `${primaryColor}80`
                                  }}
                                >
                                  <GraduationCap className="h-10 w-10 md:h-14 md:w-14" style={{ color: primaryColor }} />
                                </div>
                              )}
                            </div>
                            {/* RR ACADEMY - Stylish Font */}
                            <h1 
                              className="text-3xl md:text-4xl lg:text-5xl font-bold tracking-[0.2em] md:tracking-[0.3em] uppercase"
                              style={{ 
                                fontFamily: `'${headerFont}', 'Playfair Display', serif`,
                                color: primaryColor,
                                textShadow: `1px 1px 2px ${primaryColor}30`
                              }}
                            >
                              RR Academy
                            </h1>
                            <p 
                              className="text-sm md:text-base mt-2 italic"
                              style={{ 
                                fontFamily: "'Great Vibes', 'Dancing Script', cursive",
                                color: secondaryColor
                              }}
                            >
                              Excellence in Education
                            </p>
                          </div>

                          {/* Decorative Gold Divider */}
                          <div className="flex items-center justify-center gap-3 mb-8 md:mb-10">
                            <div className="h-0.5 w-20 md:w-32" style={{ background: `linear-gradient(to right, transparent, ${secondaryColor})` }}></div>
                            <div style={{ color: secondaryColor }} className="text-2xl">❧</div>
                            <div className="h-0.5 w-20 md:w-32" style={{ background: `linear-gradient(to left, transparent, ${secondaryColor})` }}></div>
                          </div>

                          {/* CERTIFICATE - Stylish Font */}
                          <div className="text-center mb-8 md:mb-10">
                            <h2 
                              className="text-5xl md:text-6xl lg:text-7xl font-bold tracking-[0.15em] uppercase"
                              style={{ 
                                fontFamily: `'${headerFont}', 'Playfair Display', serif`,
                                color: primaryColor,
                                textShadow: `2px 2px 4px ${primaryColor}20`
                              }}
                            >
                              Certificate
                            </h2>
                            <p 
                              className="text-2xl md:text-3xl tracking-[0.25em] uppercase mt-2"
                              style={{ 
                                fontFamily: `'${bodyFont}', 'Playfair Display', serif`,
                                color: secondaryColor
                              }}
                            >
                              of Completion
                            </p>
                          </div>

                          {/* Decorative Scroll Pattern */}
                          <div className="flex justify-center mb-8 md:mb-10">
                            <div className="flex items-center gap-2">
                              <div className="w-10 md:w-16 h-0.5 bg-gradient-to-r from-transparent to-amber-400/60"></div>
                              <div className="w-2 h-2 rounded-full bg-amber-500/70"></div>
                              <div className="w-20 md:w-32 h-0.5 bg-amber-400/50"></div>
                              <div className="w-3 h-3 rotate-45 border-2 border-amber-500/60 bg-amber-100 dark:bg-amber-900/30"></div>
                              <div className="w-20 md:w-32 h-0.5 bg-amber-400/50"></div>
                              <div className="w-2 h-2 rounded-full bg-amber-500/70"></div>
                              <div className="w-10 md:w-16 h-0.5 bg-gradient-to-l from-transparent to-amber-400/60"></div>
                            </div>
                          </div>

                          {/* Presentation Text */}
                          <div className="text-center mb-4">
                            <p 
                              className="text-lg md:text-xl text-muted-foreground italic"
                              style={{ fontFamily: `'${bodyFont}', 'Lora', serif` }}
                            >
                              This Certificate is Proudly Presented to
                            </p>
                          </div>

                          {/* Recipient Name - Script Font */}
                          <div className="text-center mb-8 md:mb-10">
                            <h3 
                              className="text-4xl md:text-5xl lg:text-6xl py-4 inline-block px-8"
                              style={{ 
                                fontFamily: `'${nameFont}', 'Dancing Script', cursive`,
                                color: primaryColor,
                                borderBottom: `3px solid ${secondaryColor}`,
                                textShadow: `1px 1px 3px ${primaryColor}20`
                              }}
                            >
                              {recipientName}
                            </h3>
                          </div>

                          {/* Completion Text */}
                          <div className="text-center mb-8 md:mb-10 max-w-2xl mx-auto">
                            <p 
                              className="text-base md:text-lg text-muted-foreground mb-4"
                              style={{ fontFamily: `'${bodyFont}', 'Lora', serif` }}
                            >
                              For successfully completing the course
                            </p>
                            {/* Course Name - Elegant Serif */}
                            <h4 
                              className="text-2xl md:text-3xl font-bold mb-5"
                              style={{ 
                                fontFamily: "'Playfair Display', 'Merriweather', serif",
                                color: 'hsl(var(--foreground))'
                              }}
                            >
                              "{courseName}"
                            </h4>
                            <div className="flex items-center justify-center gap-2 text-muted-foreground">
                              <Calendar className="h-4 w-4" />
                              <p 
                                className="text-sm md:text-base"
                                style={{ fontFamily: `'${bodyFont}', 'Lora', serif` }}
                              >
                                Date of Issue: <span className="font-semibold">{issueDate}</span>
                              </p>
                            </div>
                          </div>

                          {/* Decorative Divider */}
                          <div className="flex items-center justify-center gap-3 mb-8">
                            <div className="h-px w-24 md:w-40" style={{ background: `linear-gradient(to right, transparent, ${secondaryColor}60)` }}></div>
                            <div className="w-4 h-4 rotate-45" style={{ borderWidth: '1px', borderColor: `${secondaryColor}60` }}></div>
                            <div className="h-px w-24 md:w-40" style={{ background: `linear-gradient(to left, transparent, ${secondaryColor}60)` }}></div>
                          </div>

                          {/* Certificate ID - Before Signatures */}
                          <div className="text-center mb-10">
                            <div 
                              className="inline-flex items-center gap-3 px-8 py-4 rounded-xl border-2 shadow-inner"
                              style={{ 
                                background: `linear-gradient(to right, ${accentColor}40, ${accentColor}80)`,
                                borderColor: `${secondaryColor}50`
                              }}
                            >
                              <Award className="h-6 w-6" style={{ color: primaryColor }} />
                              <div>
                                <p className="text-xs text-muted-foreground uppercase tracking-wider">Certificate ID</p>
                                <p 
                                  className="font-mono text-base md:text-lg font-bold text-foreground"
                                  style={{ letterSpacing: '0.05em' }}
                                >
                                  {certificate.certificate_number}
                                </p>
                              </div>
                            </div>
                          </div>

                          {/* Signatures & QR Code Section - 3 columns */}
                          <div 
                            className="grid grid-cols-3 gap-6 md:gap-10 max-w-3xl mx-auto pt-8 border-t-2"
                            style={{ borderColor: `${secondaryColor}40` }}
                          >
                            {/* Founder Signature */}
                            <div className="text-center">
                              {/* Signature image */}
                              <div className="h-14 flex items-center justify-center">
                                {founderSignature ? (
                                  <img 
                                    src={founderSignature} 
                                    alt="Founder signature" 
                                    className="h-12 object-contain"
                                    style={{ mixBlendMode: 'multiply' }}
                                  />
                                ) : (
                                  <span 
                                    className="text-amber-500/40 text-xl"
                                    style={{ fontFamily: "'Pinyon Script', 'Great Vibes', cursive" }}
                                  >
                                    Signature
                                  </span>
                                )}
                              </div>
                              
                              {/* Line BELOW signature, ABOVE name */}
                              <div className="border-t-2 border-amber-500/60 w-full mt-1 mb-2"></div>
                              
                              {/* Name */}
                              <p 
                                className="font-bold text-foreground text-sm md:text-base"
                                style={{ fontFamily: "'Playfair Display', serif" }}
                              >
                                Raihan Uddin
                              </p>
                              
                              <p 
                                className="text-xs text-amber-600 dark:text-amber-500"
                                style={{ fontFamily: "'Cormorant Garamond', serif" }}
                              >
                                Founder & Lead Instructor
                              </p>
                              <p className="text-xs text-muted-foreground">RR Academy</p>
                            </div>
                            
                            {/* Course Teacher Signature */}
                            <div className="text-center">
                              {/* Signature image */}
                              <div className="h-14 flex items-center justify-center">
                                {teacherSignature ? (
                                  <img 
                                    src={teacherSignature} 
                                    alt="Teacher signature" 
                                    className="h-12 object-contain"
                                    style={{ mixBlendMode: 'multiply' }}
                                  />
                                ) : (
                                  <span 
                                    className="text-amber-500/40 text-xl"
                                    style={{ fontFamily: "'Pinyon Script', 'Great Vibes', cursive" }}
                                  >
                                    Signature
                                  </span>
                                )}
                              </div>
                              
                              {/* Line BELOW signature, ABOVE name */}
                              <div className="border-t-2 border-amber-500/60 w-full mt-1 mb-2"></div>
                              
                              {/* Name */}
                              <p 
                                className="font-bold text-foreground text-sm md:text-base"
                                style={{ fontFamily: "'Playfair Display', serif" }}
                              >
                                {teacherName || 'Course Instructor'}
                              </p>
                              
                              <p 
                                className="text-xs text-amber-600 dark:text-amber-500"
                                style={{ fontFamily: "'Cormorant Garamond', serif" }}
                              >
                                Course Teacher
                              </p>
                              <p className="text-xs text-muted-foreground">RR Academy</p>
                            </div>

                            {/* QR Code - Right side */}
                            <div className="flex flex-col items-center justify-center">
                              {qrCodeUrl && (
                                <div className="bg-white p-2 rounded-lg shadow-lg border-2 border-amber-200">
                                  <img src={qrCodeUrl} alt="Verify QR Code" className="w-16 h-16 md:w-20 md:h-20" />
                                </div>
                              )}
                              <p className="mt-2 text-[10px] text-muted-foreground flex items-center gap-1">
                                <QrCode className="h-3 w-3" /> Scan to verify
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Action Buttons */}
          <div className="flex flex-wrap justify-center gap-4 mt-8">
            <Button onClick={handleShare} variant="outline" className="gap-2">
              <Share2 className="h-4 w-4" />
              Share Certificate
            </Button>
            <Button 
              asChild
              className="gap-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white"
            >
              <a 
                href={`https://fwtmnqbugpqgbpetmgyg.supabase.co/functions/v1/generate-certificate-pdf?certificate_number=${certificate.certificate_number}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Download className="h-4 w-4" />
                Download PDF
              </a>
            </Button>
            {certificate.courses?.slug && (
              <Button asChild variant="outline" className="gap-2">
                <Link to={`/courses/${certificate.courses.slug}`}>
                  <BookOpen className="h-4 w-4" />
                  View Course
                </Link>
              </Button>
            )}
          </div>

          {/* Verification Information */}
          <div className="mt-8 text-center">
            <p className="text-sm text-muted-foreground">
              This certificate can be verified at{' '}
              <Link to={`/verify-certificate?id=${certificate.certificate_number}`} className="text-primary hover:underline font-medium">
                raihanraaz.me/verify-certificate
              </Link>
            </p>
          </div>
        </div>
      </section>
    </Layout>
  );
}
