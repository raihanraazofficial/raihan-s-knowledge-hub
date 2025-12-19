import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { InputOTP, InputOTPGroup, InputOTPSlot } from '@/components/ui/input-otp';
import { useToast } from '@/hooks/use-toast';
import { Shield, ShieldCheck, ShieldOff, Loader2, Copy, QrCode, AlertTriangle } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';

interface TwoFAStatus {
  isEnabled: boolean;
  hasSecret: boolean;
}

export default function AdminSettings() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [status, setStatus] = useState<TwoFAStatus | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);
  const [setupMode, setSetupMode] = useState(false);
  const [qrCodeUrl, setQrCodeUrl] = useState<string | null>(null);
  const [secretKey, setSecretKey] = useState<string | null>(null);
  const [verificationCode, setVerificationCode] = useState('');
  const [backupCodes, setBackupCodes] = useState<string[] | null>(null);
  const [disableCode, setDisableCode] = useState('');
  const [showDisable, setShowDisable] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (user?.id) {
      fetchStatus();
    }
  }, [user?.id]);

  const fetchStatus = async () => {
    try {
      const { data, error } = await supabase
        .from('user_2fa')
        .select('is_enabled, totp_secret')
        .eq('user_id', user!.id)
        .maybeSingle();

      if (error) throw error;

      setStatus({
        isEnabled: data?.is_enabled || false,
        hasSecret: !!data?.totp_secret,
      });
    } catch (err) {
      console.error('Error fetching 2FA status:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const generateSecret = async () => {
    setIsProcessing(true);
    setError(null);

    try {
      const { data, error } = await supabase.functions.invoke('totp-2fa', {
        body: { action: 'generate' }
      });

      if (error) throw error;

      setQrCodeUrl(data.otpauthUrl);
      setSecretKey(data.secret);
      setSetupMode(true);
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to generate 2FA secret';
      setError(errorMessage);
    } finally {
      setIsProcessing(false);
    }
  };

  const enable2FA = async () => {
    if (verificationCode.length !== 6) return;

    setIsProcessing(true);
    setError(null);

    try {
      const { data, error } = await supabase.functions.invoke('totp-2fa', {
        body: { action: 'enable', code: verificationCode }
      });

      if (error) throw error;

      if (data.enabled) {
        setBackupCodes(data.backupCodes);
        setStatus({ isEnabled: true, hasSecret: true });
        setSetupMode(false);
        toast({
          title: '2FA Enabled',
          description: 'Two-factor authentication has been enabled for your account.',
        });
      } else {
        setError(data.error || 'Invalid verification code');
      }
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to enable 2FA';
      setError(errorMessage);
    } finally {
      setIsProcessing(false);
      setVerificationCode('');
    }
  };

  const disable2FA = async () => {
    if (disableCode.length !== 6) return;

    setIsProcessing(true);
    setError(null);

    try {
      const { data, error } = await supabase.functions.invoke('totp-2fa', {
        body: { action: 'disable', code: disableCode }
      });

      if (error) throw error;

      if (data.disabled) {
        setStatus({ isEnabled: false, hasSecret: false });
        setShowDisable(false);
        setBackupCodes(null);
        toast({
          title: '2FA Disabled',
          description: 'Two-factor authentication has been disabled.',
        });
      } else {
        setError(data.error || 'Invalid verification code');
      }
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to disable 2FA';
      setError(errorMessage);
    } finally {
      setIsProcessing(false);
      setDisableCode('');
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({ title: 'Copied to clipboard' });
  };

  const generateQRCodeImage = (url: string) => {
    return `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(url)}`;
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-64 w-full max-w-md" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Security Settings</h2>
        <p className="text-muted-foreground">Manage your account security</p>
      </div>

      {/* 2FA Status Card */}
      <Card className="max-w-lg">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Shield className="h-5 w-5" />
              <CardTitle>Two-Factor Authentication</CardTitle>
            </div>
            <Badge variant={status?.isEnabled ? 'default' : 'secondary'}>
              {status?.isEnabled ? 'Enabled' : 'Disabled'}
            </Badge>
          </div>
          <CardDescription>
            Add an extra layer of security to your admin account using TOTP
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {error && (
            <Alert variant="destructive">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {backupCodes && (
            <Alert>
              <ShieldCheck className="h-4 w-4" />
              <AlertDescription>
                <div className="space-y-2">
                  <p className="font-medium">Save your backup codes!</p>
                  <p className="text-sm">These codes can be used if you lose access to your authenticator app. Each code can only be used once.</p>
                  <div className="grid grid-cols-2 gap-2 mt-3 p-3 bg-muted rounded-md font-mono text-sm">
                    {backupCodes.map((code, i) => (
                      <span key={i}>{code}</span>
                    ))}
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => copyToClipboard(backupCodes.join('\n'))}
                  >
                    <Copy className="h-4 w-4 mr-2" />
                    Copy All Codes
                  </Button>
                </div>
              </AlertDescription>
            </Alert>
          )}

          {setupMode ? (
            <div className="space-y-4">
              <div className="text-center space-y-4">
                <p className="text-sm text-muted-foreground">
                  Scan this QR code with your authenticator app (Google Authenticator, Authy, etc.)
                </p>
                {qrCodeUrl && (
                  <div className="flex justify-center">
                    <img
                      src={generateQRCodeImage(qrCodeUrl)}
                      alt="2FA QR Code"
                      className="rounded-lg border"
                    />
                  </div>
                )}
                {secretKey && (
                  <div className="space-y-2">
                    <p className="text-xs text-muted-foreground">Or enter this key manually:</p>
                    <div className="flex items-center justify-center gap-2">
                      <code className="bg-muted px-3 py-1 rounded text-sm font-mono">
                        {secretKey}
                      </code>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => copyToClipboard(secretKey)}
                      >
                        <Copy className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <p className="text-sm font-medium text-center">Enter verification code:</p>
                <div className="flex justify-center">
                  <InputOTP
                    maxLength={6}
                    value={verificationCode}
                    onChange={setVerificationCode}
                    disabled={isProcessing}
                  >
                    <InputOTPGroup>
                      <InputOTPSlot index={0} />
                      <InputOTPSlot index={1} />
                      <InputOTPSlot index={2} />
                      <InputOTPSlot index={3} />
                      <InputOTPSlot index={4} />
                      <InputOTPSlot index={5} />
                    </InputOTPGroup>
                  </InputOTP>
                </div>
              </div>

              <div className="flex gap-2">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => {
                    setSetupMode(false);
                    setQrCodeUrl(null);
                    setSecretKey(null);
                    setVerificationCode('');
                    setError(null);
                  }}
                  disabled={isProcessing}
                >
                  Cancel
                </Button>
                <Button
                  className="flex-1"
                  onClick={enable2FA}
                  disabled={isProcessing || verificationCode.length !== 6}
                >
                  {isProcessing ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Verifying...
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="mr-2 h-4 w-4" />
                      Enable 2FA
                    </>
                  )}
                </Button>
              </div>
            </div>
          ) : showDisable ? (
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground text-center">
                Enter your 2FA code to disable two-factor authentication
              </p>
              <div className="flex justify-center">
                <InputOTP
                  maxLength={6}
                  value={disableCode}
                  onChange={setDisableCode}
                  disabled={isProcessing}
                >
                  <InputOTPGroup>
                    <InputOTPSlot index={0} />
                    <InputOTPSlot index={1} />
                    <InputOTPSlot index={2} />
                    <InputOTPSlot index={3} />
                    <InputOTPSlot index={4} />
                    <InputOTPSlot index={5} />
                  </InputOTPGroup>
                </InputOTP>
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => {
                    setShowDisable(false);
                    setDisableCode('');
                    setError(null);
                  }}
                  disabled={isProcessing}
                >
                  Cancel
                </Button>
                <Button
                  variant="destructive"
                  className="flex-1"
                  onClick={disable2FA}
                  disabled={isProcessing || disableCode.length !== 6}
                >
                  {isProcessing ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Disabling...
                    </>
                  ) : (
                    <>
                      <ShieldOff className="mr-2 h-4 w-4" />
                      Disable 2FA
                    </>
                  )}
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {status?.isEnabled ? (
                <>
                  <div className="flex items-center gap-2 text-green-600">
                    <ShieldCheck className="h-5 w-5" />
                    <span>Your account is protected with 2FA</span>
                  </div>
                  <Button
                    variant="outline"
                    className="w-full"
                    onClick={() => setShowDisable(true)}
                  >
                    <ShieldOff className="mr-2 h-4 w-4" />
                    Disable 2FA
                  </Button>
                </>
              ) : (
                <>
                  <p className="text-sm text-muted-foreground">
                    Protect your admin account by requiring a verification code in addition to your password.
                  </p>
                  <Button
                    className="w-full"
                    onClick={generateSecret}
                    disabled={isProcessing}
                  >
                    {isProcessing ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Setting up...
                      </>
                    ) : (
                      <>
                        <QrCode className="mr-2 h-4 w-4" />
                        Set Up 2FA
                      </>
                    )}
                  </Button>
                </>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
