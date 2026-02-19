import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Users, Copy, Share2 } from 'lucide-react';
import { toast } from 'sonner';

export default function ReferSection() {
  const referralCode = 'VRIDE2025';

  const handleCopy = () => {
    navigator.clipboard.writeText(referralCode);
    toast.success('Referral code copied to clipboard');
  };

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: 'Join V Ride Eazy',
        text: `Use my referral code ${referralCode} to get bonus rewards!`,
      });
    } else {
      toast.info('Sharing not supported on this device');
    }
  };

  return (
    <div className="container mx-auto max-w-4xl p-6 space-y-6">
      <h1 className="text-3xl font-bold">Refer & Earn</h1>
      
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Your Referral Code
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-2">
            <Input value={referralCode} readOnly className="font-mono text-lg" />
            <Button onClick={handleCopy} variant="outline">
              <Copy className="h-4 w-4" />
            </Button>
            <Button onClick={handleShare}>
              <Share2 className="h-4 w-4" />
            </Button>
          </div>
          
          <div className="rounded-lg bg-primary/10 p-4">
            <h3 className="font-semibold mb-2">How it works</h3>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>• Share your referral code with friends</li>
              <li>• They sign up using your code</li>
              <li>• You both get ₹100 bonus credits</li>
            </ul>
          </div>
        </CardContent>
      </Card>
      
      <Card>
        <CardHeader>
          <CardTitle>Referral Stats</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-4">
            <div className="text-center p-4 border rounded-lg">
              <div className="text-3xl font-bold text-primary">0</div>
              <p className="text-sm text-muted-foreground mt-1">Total Referrals</p>
            </div>
            <div className="text-center p-4 border rounded-lg">
              <div className="text-3xl font-bold text-primary">₹0</div>
              <p className="text-sm text-muted-foreground mt-1">Earned</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
