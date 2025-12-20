import { useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Shield, ShieldCheck, ShieldOff, Loader2, Copy, CheckCircle } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';

export function TwoFactorSetup() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isSettingUp, setIsSettingUp] = useState(false);
  const [setupData, setSetupData] = useState<{ secret: string; otpAuthUrl: string; backupCodes: string[] } | null>(null);
  const [verificationCode, setVerificationCode] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [disabling, setDisabling] = useState(false);
  const [copiedCodes, setCopiedCodes] = useState(false);

  const { data: twoFAStatus, isLoading } = useQuery({
    queryKey: ['2fa-status', user?.id],
    queryFn: async () => {
      if (!user) return { enabled: false };
      const { data, error } = await supabase.functions.invoke('totp-2fa', {
        body: { action: 'check', userId: user.id },
      });
      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });

  const startSetup = async () => {
    if (!user) return;
    setIsSettingUp(true);
    try {
      const { data, error } = await supabase.functions.invoke('totp-2fa', {
        body: { action: 'setup', userId: user.id },
      });
      if (error) throw error;
      setSetupData(data);
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to start 2FA setup',
        variant: 'destructive',
      });
    } finally {
      setIsSettingUp(false);
    }
  };

  const verifyAndEnable = async () => {
    if (!user || !verificationCode) return;
    setVerifying(true);
    try {
      const { data, error } = await supabase.functions.invoke('totp-2fa', {
        body: { action: 'verify-setup', userId: user.id, token: verificationCode },
      });
      if (error) throw error;
      if (!data.success) {
        throw new Error(data.error || 'Invalid code');
      }
      toast({ title: 'Two-factor authentication enabled!' });
      setSetupData(null);
      setVerificationCode('');
      queryClient.invalidateQueries({ queryKey: ['2fa-status'] });
    } catch (error: any) {
      toast({
        title: 'Verification Failed',
        description: error.message || 'Invalid verification code',
        variant: 'destructive',
      });
    } finally {
      setVerifying(false);
    }
  };

  const disable2FA = async () => {
    if (!user) return;
    setDisabling(true);
    try {
      const { error } = await supabase.functions.invoke('totp-2fa', {
        body: { action: 'disable', userId: user.id },
      });
      if (error) throw error;
      toast({ title: 'Two-factor authentication disabled' });
      queryClient.invalidateQueries({ queryKey: ['2fa-status'] });
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to disable 2FA',
        variant: 'destructive',
      });
    } finally {
      setDisabling(false);
    }
  };

  const copyBackupCodes = () => {
    if (setupData?.backupCodes) {
      navigator.clipboard.writeText(setupData.backupCodes.join('\n'));
      setCopiedCodes(true);
      toast({ title: 'Backup codes copied!' });
      setTimeout(() => setCopiedCodes(false), 2000);
    }
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-6 flex justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Shield className="h-5 w-5" />
          Two-Factor Authentication
        </CardTitle>
        <CardDescription>
          Add an extra layer of security to your account using authenticator apps
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {twoFAStatus?.enabled ? (
          <div className="space-y-4">
            <Alert className="border-emerald-500/50 bg-emerald-500/10">
              <ShieldCheck className="h-4 w-4 text-emerald-500" />
              <AlertDescription className="text-emerald-500">
                Two-factor authentication is enabled on your account
              </AlertDescription>
            </Alert>
            <div className="flex gap-2 flex-wrap">
              <Button variant="outline" onClick={startSetup}>
                <Shield className="h-4 w-4 mr-2" />
                Regenerate Backup Codes
              </Button>
              <Button variant="destructive" onClick={disable2FA} disabled={disabling}>
                {disabling ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <ShieldOff className="h-4 w-4 mr-2" />}
                Disable 2FA
              </Button>
            </div>
          </div>
        ) : setupData ? (
          <div className="space-y-6">
            <div className="space-y-2">
              <Label>1. Scan QR Code or Enter Secret Key</Label>
              <div className="flex flex-col items-center gap-4 p-4 bg-muted rounded-lg">
                <img
                  src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(setupData.otpAuthUrl)}`}
                  alt="2FA QR Code"
                  className="w-48 h-48"
                />
                <div className="text-center">
                  <p className="text-xs text-muted-foreground mb-1">Or enter this code manually:</p>
                  <code className="text-sm font-mono bg-background px-2 py-1 rounded break-all">
                    {setupData.secret}
                  </code>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <Label>2. Save Backup Codes</Label>
              <Alert>
                <AlertDescription>
                  Save these codes in a secure place. You can use them to access your account if you lose your authenticator device.
                </AlertDescription>
              </Alert>
              <div className="grid grid-cols-2 gap-2 p-4 bg-muted rounded-lg font-mono text-sm">
                {setupData.backupCodes.map((code, i) => (
                  <span key={i} className="px-2 py-1 bg-background rounded">{code}</span>
                ))}
              </div>
              <Button variant="outline" size="sm" onClick={copyBackupCodes}>
                {copiedCodes ? <CheckCircle className="h-4 w-4 mr-2" /> : <Copy className="h-4 w-4 mr-2" />}
                Copy Backup Codes
              </Button>
            </div>

            <div className="space-y-2">
              <Label htmlFor="verification-code">3. Enter Verification Code</Label>
              <div className="flex gap-2">
                <Input
                  id="verification-code"
                  placeholder="000000"
                  value={verificationCode}
                  onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  maxLength={6}
                  className="font-mono text-center text-lg tracking-widest"
                />
                <Button onClick={verifyAndEnable} disabled={verifying || verificationCode.length !== 6}>
                  {verifying ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Verify & Enable'}
                </Button>
              </div>
            </div>

            <Button variant="ghost" onClick={() => setSetupData(null)}>
              Cancel Setup
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Use an authenticator app like Google Authenticator, Authy, or 1Password to generate verification codes.
            </p>
            <Button onClick={startSetup} disabled={isSettingUp}>
              {isSettingUp ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Shield className="h-4 w-4 mr-2" />}
              Set Up Two-Factor Authentication
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
