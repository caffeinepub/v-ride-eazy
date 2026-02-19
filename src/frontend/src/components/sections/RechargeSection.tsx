import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { CreditCard, Wallet } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

export default function RechargeSection() {
  const [amount, setAmount] = useState('');

  const handleRecharge = () => {
    if (!amount || parseFloat(amount) <= 0) {
      toast.error('Please enter a valid amount');
      return;
    }
    toast.success(`Recharge of ₹${amount} initiated successfully`);
    setAmount('');
  };

  return (
    <div className="container mx-auto max-w-4xl p-6 space-y-6">
      <h1 className="text-3xl font-bold">Recharge Subscription</h1>
      
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Wallet className="h-5 w-5" />
            Wallet Balance
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-3xl font-bold text-primary">₹0.00</div>
          <p className="text-sm text-muted-foreground mt-1">Available balance</p>
        </CardContent>
      </Card>
      
      <Card>
        <CardHeader>
          <CardTitle>Add Money</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="amount">Amount (₹)</Label>
            <Input
              id="amount"
              type="number"
              placeholder="Enter amount"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </div>
          
          <div className="grid grid-cols-3 gap-2">
            {['100', '500', '1000'].map((preset) => (
              <Button
                key={preset}
                variant="outline"
                onClick={() => setAmount(preset)}
              >
                ₹{preset}
              </Button>
            ))}
          </div>
          
          <Button className="w-full" onClick={handleRecharge}>
            <CreditCard className="mr-2 h-4 w-4" />
            Recharge Now
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
