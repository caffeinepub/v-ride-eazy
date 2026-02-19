import { useState } from 'react';
import { Car, Phone, Shield, UserCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useInternetIdentity } from '../hooks/useInternetIdentity';
import { toast } from 'sonner';
import PhoneLoginPage from './PhoneLoginPage';
import APKDownloadButton from './APKDownloadButton';

interface LoginPageProps {
  onContinueAsGuest: () => void;
  onPhoneLoginSuccess: () => void;
}

export default function LoginPage({ onContinueAsGuest, onPhoneLoginSuccess }: LoginPageProps) {
  const { login, loginStatus } = useInternetIdentity();
  const [showPhoneLogin, setShowPhoneLogin] = useState(false);

  const isLoggingIn = loginStatus === 'logging-in';

  const handleInternetIdentityLogin = async () => {
    try {
      await login();
    } catch (error: any) {
      console.error('Login error:', error);
      toast.error('Failed to login. Please try again.');
    }
  };

  // Show phone login page if user selected that option
  if (showPhoneLogin) {
    return (
      <PhoneLoginPage
        onBack={() => setShowPhoneLogin(false)}
        onLoginSuccess={onPhoneLoginSuccess}
      />
    );
  }

  return (
    <div className="flex flex-1 items-center justify-center bg-gradient-to-br from-primary/10 via-background to-accent/10 p-4">
      <Card className="w-full max-w-md shadow-xl">
        <CardHeader className="space-y-3 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-primary to-accent">
            <Car className="h-8 w-8 text-primary-foreground" />
          </div>
          <CardTitle className="text-2xl font-bold">V Ride Eazy – Your Ride, Your Way</CardTitle>
          <CardDescription className="text-base">
            Book your ride with ease. Choose your preferred login method or continue as a guest.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Button
            onClick={() => setShowPhoneLogin(true)}
            disabled={isLoggingIn}
            className="w-full"
            size="lg"
          >
            <Phone className="mr-2 h-5 w-5" />
            Login with Phone Number
          </Button>

          <Button
            onClick={handleInternetIdentityLogin}
            disabled={isLoggingIn}
            variant="outline"
            className="w-full"
            size="lg"
          >
            {isLoggingIn ? (
              <>
                <div className="mr-2 h-5 w-5 animate-spin rounded-full border-2 border-current border-t-transparent" />
                Logging in...
              </>
            ) : (
              <>
                <Shield className="mr-2 h-5 w-5" />
                Login with Internet Identity
              </>
            )}
          </Button>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-card px-2 text-muted-foreground">Or</span>
            </div>
          </div>

          <Button
            onClick={onContinueAsGuest}
            variant="outline"
            className="w-full"
            size="lg"
            disabled={isLoggingIn}
          >
            <UserCircle className="mr-2 h-5 w-5" />
            Continue as Guest
          </Button>

          <div className="rounded-lg bg-muted p-4 text-center space-y-3">
            <p className="text-sm text-muted-foreground">
              Authenticated users can save trips, view history, and access role-based features.
            </p>
            <div className="pt-2 border-t border-border">
              <p className="text-xs text-muted-foreground mb-2">Download our mobile app:</p>
              <APKDownloadButton variant="outline" size="sm" className="w-full" />
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
