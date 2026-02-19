import { useState } from 'react';
import { Car, ArrowLeft, Phone, Lock, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { InputOTP, InputOTPGroup, InputOTPSlot } from '@/components/ui/input-otp';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { toast } from 'sonner';

interface PhoneLoginPageProps {
  onBack: () => void;
  onLoginSuccess: () => void;
}

export default function PhoneLoginPage({ onBack, onLoginSuccess }: PhoneLoginPageProps) {
  const [phoneNumber, setPhoneNumber] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [generatedOTP, setGeneratedOTP] = useState<number | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);

  const handleSendOTP = async () => {
    // Validate phone number (10 digits for Indian numbers)
    if (phoneNumber.length !== 10 || !/^\d+$/.test(phoneNumber)) {
      toast.error('Please enter a valid 10-digit phone number');
      return;
    }

    setIsGenerating(true);
    try {
      // Mock OTP generation since backend doesn't have this method
      const mockOTP = Math.floor(100000 + Math.random() * 900000);
      setGeneratedOTP(mockOTP);
      setOtpSent(true);
      toast.success('OTP generated successfully!');
    } catch (error: any) {
      console.error('OTP generation error:', error);
      toast.error('Failed to generate OTP. Please try again.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleVerifyOTP = async () => {
    if (otp.length !== 6) {
      toast.error('Please enter the complete 6-digit OTP');
      return;
    }

    setIsVerifying(true);
    try {
      const otpCode = parseInt(otp, 10);
      
      // Mock verification - check if OTP matches
      if (otpCode === generatedOTP) {
        toast.success('Login successful!');
        onLoginSuccess();
      } else {
        toast.error('Invalid OTP. Please try again.');
        setOtp('');
      }
    } catch (error: any) {
      console.error('OTP verification error:', error);
      toast.error('Failed to verify OTP. Please try again.');
      setOtp('');
    } finally {
      setIsVerifying(false);
    }
  };

  const handleResendOTP = async () => {
    setOtp('');
    setGeneratedOTP(null);
    await handleSendOTP();
  };

  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-br from-primary/10 via-background to-accent/10">
      {/* Header */}
      <header className="border-b bg-card/80 shadow-sm backdrop-blur-sm">
        <div className="container mx-auto flex h-16 items-center px-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-to-br from-primary to-accent">
              <Car className="h-6 w-6 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-foreground">V Cabs</h1>
              <p className="text-xs text-muted-foreground">Your Ride, Your Way</p>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex flex-1 items-center justify-center p-4">
        <Card className="w-full max-w-md shadow-xl">
          <CardHeader className="space-y-3">
            <Button
              variant="ghost"
              size="sm"
              onClick={onBack}
              className="w-fit"
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back
            </Button>
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-primary to-accent">
              {otpSent ? (
                <Lock className="h-8 w-8 text-primary-foreground" />
              ) : (
                <Phone className="h-8 w-8 text-primary-foreground" />
              )}
            </div>
            <CardTitle className="text-center text-2xl font-bold">
              {otpSent ? 'Enter OTP' : 'Login with Phone Number'}
            </CardTitle>
            <CardDescription className="text-center text-base">
              {otpSent
                ? `We've generated a 6-digit OTP for +91 ${phoneNumber}`
                : 'Enter your phone number to receive a one-time password'}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {!otpSent ? (
              <>
                <div className="space-y-2">
                  <Label htmlFor="phone">Phone Number</Label>
                  <div className="flex gap-2">
                    <div className="flex h-10 w-16 items-center justify-center rounded-md border border-input bg-muted px-3 text-sm">
                      +91
                    </div>
                    <Input
                      id="phone"
                      type="tel"
                      placeholder="9876543210"
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value.replace(/\D/g, '').slice(0, 10))}
                      maxLength={10}
                      className="flex-1"
                      disabled={isGenerating}
                    />
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Enter your 10-digit Indian mobile number
                  </p>
                </div>

                <Button
                  onClick={handleSendOTP}
                  disabled={isGenerating || phoneNumber.length !== 10}
                  className="w-full"
                  size="lg"
                >
                  {isGenerating ? (
                    <>
                      <div className="mr-2 h-5 w-5 animate-spin rounded-full border-2 border-current border-t-transparent" />
                      Generating OTP...
                    </>
                  ) : (
                    <>
                      <Phone className="mr-2 h-5 w-5" />
                      Generate OTP
                    </>
                  )}
                </Button>
              </>
            ) : (
              <>
                {generatedOTP && (
                  <Alert className="border-primary/50 bg-primary/5">
                    <AlertCircle className="h-4 w-4 text-primary" />
                    <AlertTitle className="text-primary">Testing Mode - OTP Display</AlertTitle>
                    <AlertDescription className="text-sm">
                      <p className="mb-2">Since SMS service is not configured, your OTP is displayed below:</p>
                      <div className="rounded-md bg-background p-3 text-center">
                        <span className="text-2xl font-bold tracking-wider text-primary">
                          {generatedOTP.toString().padStart(6, '0')}
                        </span>
                      </div>
                      <p className="mt-2 text-xs text-muted-foreground">
                        In production, this OTP would be sent via SMS to your phone.
                      </p>
                    </AlertDescription>
                  </Alert>
                )}

                <div className="space-y-2">
                  <Label htmlFor="otp" className="text-center block">Enter 6-Digit OTP</Label>
                  <div className="flex justify-center">
                    <InputOTP
                      maxLength={6}
                      value={otp}
                      onChange={setOtp}
                      disabled={isVerifying}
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

                <Button
                  onClick={handleVerifyOTP}
                  disabled={isVerifying || otp.length !== 6}
                  className="w-full"
                  size="lg"
                >
                  {isVerifying ? (
                    <>
                      <div className="mr-2 h-5 w-5 animate-spin rounded-full border-2 border-current border-t-transparent" />
                      Verifying...
                    </>
                  ) : (
                    <>
                      <Lock className="mr-2 h-5 w-5" />
                      Verify & Login
                    </>
                  )}
                </Button>

                <div className="text-center">
                  <Button
                    variant="link"
                    onClick={handleResendOTP}
                    disabled={isGenerating}
                    className="text-sm"
                  >
                    Didn't receive OTP? Generate New Code
                  </Button>
                </div>

                <Button
                  variant="outline"
                  onClick={() => {
                    setOtpSent(false);
                    setOtp('');
                    setGeneratedOTP(null);
                  }}
                  className="w-full"
                  disabled={isVerifying}
                >
                  Change Phone Number
                </Button>
              </>
            )}

            <div className="rounded-lg bg-muted p-4 text-center">
              <p className="text-sm text-muted-foreground">
                By continuing, you agree to our Terms of Service and Privacy Policy.
              </p>
            </div>
          </CardContent>
        </Card>
      </main>

      {/* Footer */}
      <footer className="border-t bg-card/80 py-4 backdrop-blur-sm">
        <div className="container mx-auto px-4 text-center text-sm text-muted-foreground">
          <p>© 2025. Built with love using <a href="https://caffeine.ai" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">caffeine.ai</a></p>
        </div>
      </footer>
    </div>
  );
}
