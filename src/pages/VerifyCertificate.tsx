import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useSearchParams, Link } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Layout } from '@/components/layout/Layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Award, CheckCircle, XCircle, Search, Calendar, BookOpen, ExternalLink, AlertTriangle } from 'lucide-react';
import { toast } from 'sonner';

interface VerificationResult {
  valid: boolean;
  message?: string;
  certificate?: {
    certificate_number: string;
    course_title: string;
    issued_at: string;
    duration_hours?: number;
  };
  error?: string;
  retryAfter?: number;
}

export default function VerifyCertificate() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialNumber = searchParams.get('id') || '';
  const [certificateNumber, setCertificateNumber] = useState(initialNumber);
  const [searchQuery, setSearchQuery] = useState(initialNumber);

  const { data: result, isLoading, error, isFetched } = useQuery({
    queryKey: ['verify-certificate', searchQuery],
    queryFn: async (): Promise<VerificationResult | null> => {
      if (!searchQuery.trim()) return null;
      
      // Use the rate-limited edge function for verification
      const { data, error } = await supabase.functions.invoke('verify-certificate', {
        body: { certificateNumber: searchQuery.trim() }
      });

      if (error) {
        // Check for rate limiting
        if (error.message?.includes('429') || error.message?.includes('Rate limit')) {
          toast.error('Too many verification attempts. Please wait a minute and try again.');
          return { valid: false, error: 'Rate limit exceeded' };
        }
        throw error;
      }

      return data as VerificationResult;
    },
    enabled: searchQuery.trim().length > 0,
    retry: false, // Don't retry on rate limit errors
  });

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchQuery(certificateNumber.trim());
    if (certificateNumber.trim()) {
      setSearchParams({ id: certificateNumber.trim() });
    } else {
      setSearchParams({});
    }
  };

  const showResults = isFetched && searchQuery.trim().length > 0;
  const isRateLimited = result?.error === 'Rate limit exceeded';

  return (
    <Layout>
      <section className="py-12 bg-gradient-to-b from-background to-muted/20 min-h-screen">
        <div className="container max-w-2xl">
          {/* Header */}
          <div className="text-center mb-8">
            <div className="flex justify-center mb-4">
              <div className="p-4 rounded-full bg-primary/10">
                <Award className="h-12 w-12 text-primary" />
              </div>
            </div>
            <h1 className="text-3xl font-bold mb-2">Verify Certificate</h1>
            <p className="text-muted-foreground">
              Enter a certificate number to verify its authenticity
            </p>
          </div>

          {/* Search Form */}
          <Card className="mb-8">
            <CardContent className="pt-6">
              <form onSubmit={handleSearch} className="flex gap-2">
                <Input
                  type="text"
                  placeholder="Enter certificate number (e.g., CERT-ABC123)"
                  value={certificateNumber}
                  onChange={(e) => setCertificateNumber(e.target.value)}
                  className="flex-1"
                />
                <Button type="submit" disabled={isLoading}>
                  <Search className="h-4 w-4 mr-2" />
                  Verify
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* Loading State */}
          {isLoading && (
            <Card>
              <CardContent className="pt-6">
                <Skeleton className="h-48 w-full" />
              </CardContent>
            </Card>
          )}

          {/* Rate Limited State */}
          {showResults && !isLoading && isRateLimited && (
            <Card className="border-amber-500/50">
              <CardHeader className="pb-2">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-6 w-6 text-amber-500" />
                  <Badge variant="outline" className="text-amber-600 border-amber-500">
                    Rate Limited
                  </Badge>
                </div>
                <CardTitle className="text-xl mt-2">Too Many Requests</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="bg-amber-50 dark:bg-amber-950/20 p-4 rounded-lg">
                  <p className="text-sm text-amber-700 dark:text-amber-300">
                    You've made too many verification requests. Please wait a minute and try again.
                  </p>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Results */}
          {showResults && !isLoading && !isRateLimited && (
            <>
              {result?.valid && result.certificate ? (
                <Card className="border-emerald-500/50">
                  <CardHeader className="pb-2">
                    <div className="flex items-center gap-2">
                      <CheckCircle className="h-6 w-6 text-emerald-500" />
                      <Badge variant="outline" className="text-emerald-600 border-emerald-500">
                        Valid Certificate
                      </Badge>
                    </div>
                    <CardTitle className="text-xl mt-2">Certificate Verified</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div className="bg-emerald-50 dark:bg-emerald-950/20 p-4 rounded-lg">
                      <p className="text-sm text-emerald-700 dark:text-emerald-300">
                        This certificate is authentic and was issued by our platform.
                      </p>
                    </div>

                    <div className="space-y-4">
                      <div>
                        <p className="text-sm text-muted-foreground">Course</p>
                        <p className="font-semibold text-lg">
                          {result.certificate.course_title || 'Course'}
                        </p>
                      </div>

                      <div className="flex flex-wrap gap-6">
                        <div>
                          <p className="text-sm text-muted-foreground flex items-center gap-1">
                            <Calendar className="h-4 w-4" />
                            Issue Date
                          </p>
                          <p className="font-medium">
                            {new Date(result.certificate.issued_at).toLocaleDateString('en-US', {
                              year: 'numeric',
                              month: 'long',
                              day: 'numeric',
                            })}
                          </p>
                        </div>

                        {result.certificate.duration_hours && (
                          <div>
                            <p className="text-sm text-muted-foreground flex items-center gap-1">
                              <BookOpen className="h-4 w-4" />
                              Duration
                            </p>
                            <p className="font-medium">{result.certificate.duration_hours} hours</p>
                          </div>
                        )}
                      </div>

                      <div>
                        <p className="text-sm text-muted-foreground">Certificate ID</p>
                        <p className="font-mono text-sm">{result.certificate.certificate_number}</p>
                      </div>
                    </div>

                    <div className="pt-4 border-t">
                      <Button asChild variant="outline" className="w-full">
                        <Link to={`/certificate/${result.certificate.certificate_number}`}>
                          <ExternalLink className="h-4 w-4 mr-2" />
                          View Full Certificate
                        </Link>
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ) : (
                <Card className="border-destructive/50">
                  <CardHeader className="pb-2">
                    <div className="flex items-center gap-2">
                      <XCircle className="h-6 w-6 text-destructive" />
                      <Badge variant="outline" className="text-destructive border-destructive">
                        {result?.message === 'This certificate has been revoked' ? 'Revoked' : 'Not Found'}
                      </Badge>
                    </div>
                    <CardTitle className="text-xl mt-2">
                      {result?.message === 'This certificate has been revoked' 
                        ? 'Certificate Revoked' 
                        : 'Certificate Not Found'}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="bg-destructive/10 p-4 rounded-lg">
                      <p className="text-sm text-destructive">
                        {result?.message === 'This certificate has been revoked'
                          ? 'This certificate has been revoked and is no longer valid.'
                          : `No certificate was found with the number "${searchQuery}". Please check the number and try again.`}
                      </p>
                    </div>
                    {result?.message !== 'This certificate has been revoked' && (
                      <div className="mt-4 text-sm text-muted-foreground">
                        <p>Tips:</p>
                        <ul className="list-disc list-inside mt-2 space-y-1">
                          <li>Ensure you've entered the complete certificate number</li>
                          <li>Certificate numbers are case-sensitive</li>
                          <li>Check for any typos or extra spaces</li>
                        </ul>
                      </div>
                    )}
                  </CardContent>
                </Card>
              )}
            </>
          )}

          {/* Info Section */}
          {!showResults && !isLoading && (
            <Card>
              <CardContent className="pt-6">
                <div className="text-center text-muted-foreground">
                  <p className="mb-4">
                    Our certificates are digitally verified and tamper-proof. Each certificate has a unique identifier that can be used to confirm its authenticity.
                  </p>
                  <p className="text-sm">
                    If you have a certificate link, you can also verify it by visiting the certificate page directly.
                  </p>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </section>
    </Layout>
  );
}
