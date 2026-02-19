import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { CreditCard, Wallet, Coins, Loader2 } from 'lucide-react';
import { useProcessPayment, useGetUserBalance } from '../hooks/useQueries';
import { toast } from 'sonner';

interface PaymentDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onComplete: () => void;
  amount: number;
  tripId: bigint;
}

export default function PaymentDialog({
  isOpen,
  onClose,
  onComplete,
  amount,
  tripId,
}: PaymentDialogProps) {
  const [paymentMethod, setPaymentMethod] = useState<'upi' | 'crypto' | 'vcoins'>('upi');
  const processPayment = useProcessPayment();
  const { data: userBalance } = useGetUserBalance();

  const handlePayment = () => {
    processPayment.mutate(
      { tripId, amount, method: paymentMethod },
      {
        onSuccess: () => {
          toast.success('Payment processed successfully!');
          onComplete();
        },
        onError: (error: any) => {
          toast.error(error.message || 'Payment processing failed');
        },
      }
    );
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Complete Payment</DialogTitle>
          <DialogDescription>
            Choose your preferred payment method to complete the trip
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Amount */}
          <div className="rounded-lg bg-muted p-4 text-center">
            <p className="text-sm text-muted-foreground">Total Amount</p>
            <p className="text-3xl font-bold">
              ₹{amount.toFixed(2)}
            </p>
            <p className="text-xs text-muted-foreground mt-1">Indian Rupees (INR)</p>
          </div>

          {/* User Balances */}
          {userBalance && (
            <div className="rounded-lg border bg-card p-3 space-y-2">
              <p className="text-sm font-medium">Your Balances</p>
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div>
                  <p className="text-muted-foreground">Crypto Balance</p>
                  <p className="font-semibold">₹{userBalance.cryptoBalance.toFixed(2)}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">V Coins Balance</p>
                  <p className="font-semibold">₹{userBalance.vcoinsBalance.toFixed(2)}</p>
                </div>
              </div>
            </div>
          )}

          {/* Payment Methods */}
          <RadioGroup value={paymentMethod} onValueChange={(value: any) => setPaymentMethod(value)}>
            <div className="space-y-3">
              <div className="flex items-center space-x-3 rounded-lg border p-4 hover:bg-accent cursor-pointer">
                <RadioGroupItem value="upi" id="upi" />
                <Label htmlFor="upi" className="flex flex-1 items-center gap-3 cursor-pointer">
                  <CreditCard className="h-5 w-5 text-primary" />
                  <div>
                    <p className="font-medium">UPI Payment</p>
                    <p className="text-xs text-muted-foreground">Pay using UPI apps</p>
                  </div>
                </Label>
              </div>

              <div className="flex items-center space-x-3 rounded-lg border p-4 hover:bg-accent cursor-pointer">
                <RadioGroupItem value="crypto" id="crypto" />
                <Label htmlFor="crypto" className="flex flex-1 items-center gap-3 cursor-pointer">
                  <Wallet className="h-5 w-5 text-primary" />
                  <div>
                    <p className="font-medium">Crypto Payment</p>
                    <p className="text-xs text-muted-foreground">Pay with cryptocurrency</p>
                  </div>
                </Label>
              </div>

              <div className="flex items-center space-x-3 rounded-lg border p-4 hover:bg-accent cursor-pointer">
                <RadioGroupItem value="vcoins" id="vcoins" />
                <Label htmlFor="vcoins" className="flex flex-1 items-center gap-3 cursor-pointer">
                  <Coins className="h-5 w-5 text-primary" />
                  <div>
                    <p className="font-medium">V Coins</p>
                    <p className="text-xs text-muted-foreground">Use your V Coins balance</p>
                  </div>
                </Label>
              </div>
            </div>
          </RadioGroup>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={processPayment.isPending}>
            Cancel
          </Button>
          <Button onClick={handlePayment} disabled={processPayment.isPending}>
            {processPayment.isPending ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Processing...
              </>
            ) : (
              `Pay ₹${amount.toFixed(2)}`
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
