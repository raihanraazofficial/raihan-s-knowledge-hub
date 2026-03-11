import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { AlertTriangle, LogOut, RefreshCw } from 'lucide-react';

export function SessionConflict() {
  const { signOut, checkSessionValidity, isSessionValid } = useAuth();

  if (isSessionValid) return null;

  const handleSignOut = async () => {
    await signOut();
    window.location.href = '/auth';
  };

  const handleRefresh = async () => {
    const valid = await checkSessionValidity();
    if (valid) {
      window.location.reload();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm">
      <Card className="max-w-md mx-4 border-destructive">
        <CardHeader className="text-center">
          <div className="w-16 h-16 rounded-full bg-destructive/20 flex items-center justify-center mx-auto mb-4">
            <AlertTriangle className="h-8 w-8 text-destructive" />
          </div>
          <CardTitle className="text-xl">Session Expired</CardTitle>
          <CardDescription>
            Your account has been logged in from too many devices. Only 5 active sessions are allowed for student accounts.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <Button 
            onClick={handleSignOut}
            className="w-full"
            variant="destructive"
          >
            <LogOut className="mr-2 h-4 w-4" />
            Sign Out
          </Button>
          <Button 
            onClick={handleRefresh}
            className="w-full"
            variant="outline"
          >
            <RefreshCw className="mr-2 h-4 w-4" />
            Check Again
          </Button>
          <p className="text-xs text-muted-foreground text-center">
            If this was you logging in from another device, please sign out here and continue there.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}