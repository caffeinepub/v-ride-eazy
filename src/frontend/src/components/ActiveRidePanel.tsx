import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { InputOTP, InputOTPGroup, InputOTPSlot } from '@/components/ui/input-otp';
import { MapPin, Navigation, Clock, DollarSign, User, Star, Loader2, Car } from 'lucide-react';
import { toast } from 'sonner';
import SlideToConfirm from './SlideToConfirm';
import RatingDialog from './RatingDialog';
import PaymentDialog from './PaymentDialog';
import { useVerifyTripOTP, useCompleteTrip, useRateDriver, useRateRider, useGetDriverInfoForTrip } from '../hooks/useQueries';
import { PersistentTripStatus } from '../backend';
import type { PersistentTrip } from '../backend';

interface ActiveRidePanelProps {
  ride: PersistentTrip;
  userRole: 'rider' | 'driver';
}

export default function ActiveRidePanel({ ride, userRole }: ActiveRidePanelProps) {
  const [otp, setOtp] = useState('');
  const [showRating, setShowRating] = useState(false);
  const [showPayment, setShowPayment] = useState(false);

  const verifyOTP = useVerifyTripOTP();
  const completeTrip = useCompleteTrip();
  const rateDriver = useRateDriver();
  const rateRider = useRateRider();
  const { data: driverInfo } = useGetDriverInfoForTrip(userRole === 'rider' ? ride.id : null);

  const isRequested = ride.status === PersistentTripStatus.requested;
  const isAccepted = ride.status === PersistentTripStatus.accepted;
  const isStarted = ride.status === PersistentTripStatus.started;
  const isCompleted = ride.status === PersistentTripStatus.completed;

  const handleVerifyOTP = () => {
    if (otp.length !== 4) {
      toast.error('Please enter a valid 4-digit OTP');
      return;
    }

    verifyOTP.mutate(
      { tripId: ride.id, otp: parseInt(otp) },
      {
        onSuccess: (isValid) => {
          if (isValid) {
            toast.success('Trip started successfully!');
            setOtp('');
          } else {
            toast.error('Invalid OTP. Please try again.');
          }
        },
        onError: () => {
          toast.error('Failed to verify OTP');
        },
      }
    );
  };

  const handleSlideComplete = () => {
    completeTrip.mutate(
      { tripId: ride.id },
      {
        onSuccess: () => {
          toast.success('Trip completed!');
          if (userRole === 'driver') {
            setShowRating(true);
          } else {
            setShowPayment(true);
          }
        },
        onError: () => {
          toast.error('Failed to complete trip');
        },
      }
    );
  };

  const handleRatingSubmit = (rating: number, comment: string) => {
    const mutation = userRole === 'rider' ? rateDriver : rateRider;
    
    mutation.mutate(
      { tripId: ride.id, rating, comment },
      {
        onSuccess: () => {
          toast.success('Rating submitted successfully!');
          setShowRating(false);
          if (userRole === 'rider') {
            setShowPayment(true);
          }
        },
        onError: () => {
          toast.error('Failed to submit rating');
        },
      }
    );
  };

  const handlePaymentComplete = () => {
    setShowPayment(false);
    toast.success('Payment processed successfully!');
  };

  const getFareInINR = () => {
    const fareInINR = ride.fare * ride.estimate.currency.rateToINR;
    return fareInINR;
  };

  const getStatusBadge = () => {
    const statusMap: Record<PersistentTripStatus, { variant: 'default' | 'secondary' | 'destructive' | 'outline', label: string }> = {
      [PersistentTripStatus.requested]: { variant: 'secondary', label: 'Finding Driver...' },
      [PersistentTripStatus.accepted]: { variant: 'default', label: 'Driver Assigned' },
      [PersistentTripStatus.started]: { variant: 'default', label: 'In Progress' },
      [PersistentTripStatus.completed]: { variant: 'outline', label: 'Completed' },
      [PersistentTripStatus.cancelled]: { variant: 'destructive', label: 'Cancelled' },
      [PersistentTripStatus.expired]: { variant: 'destructive', label: 'Expired' },
    };
    const config = statusMap[ride.status] || statusMap[PersistentTripStatus.requested];
    return <Badge variant={config.variant}>{config.label}</Badge>;
  };

  return (
    <div className="flex h-full flex-col bg-muted/30 p-4 lg:p-6">
      <div className="mb-6">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold text-foreground">Active Ride</h2>
          {getStatusBadge()}
        </div>
        <p className="text-sm text-muted-foreground">Trip #{ride.id.toString()}</p>
      </div>

      <div className="space-y-4">
        {/* Trip Details */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Trip Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-2">
              <div className="flex items-start gap-2">
                <MapPin className="h-5 w-5 text-green-600 mt-0.5" />
                <div className="flex-1">
                  <p className="text-xs text-muted-foreground">Pickup</p>
                  <p className="text-sm font-medium">
                    {ride.pickupLocation.latitude.toFixed(4)}, {ride.pickupLocation.longitude.toFixed(4)}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <Navigation className="h-5 w-5 text-red-600 mt-0.5" />
                <div className="flex-1">
                  <p className="text-xs text-muted-foreground">Drop-off</p>
                  <p className="text-sm font-medium">
                    {ride.dropoffLocation.latitude.toFixed(4)}, {ride.dropoffLocation.longitude.toFixed(4)}
                  </p>
                </div>
              </div>
            </div>
            <Separator />
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Clock className="h-4 w-4" />
                Duration
              </div>
              <Badge variant="secondary">{Math.round(ride.estimate.duration)} min</Badge>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <DollarSign className="h-4 w-4" />
                Fare
              </div>
              <Badge variant="secondary" className="text-base font-semibold">
                ₹{getFareInINR().toFixed(2)}
              </Badge>
            </div>
          </CardContent>
        </Card>

        {/* Driver Info (Rider only, when driver assigned) - Vehicle Number Only */}
        {userRole === 'rider' && (isAccepted || isStarted) && driverInfo && (
          <Card className="border-primary/50 bg-primary/5">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <Car className="h-5 w-5" />
                Driver Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Vehicle Number</span>
                <span className="text-lg font-bold tracking-wide">{driverInfo.vehicleNumber}</span>
              </div>
              <div className="rounded-md bg-muted/50 p-2">
                <p className="text-xs text-muted-foreground text-center">
                  Look for this vehicle number at your pickup location
                </p>
              </div>
            </CardContent>
          </Card>
        )}

        {/* OTP Verification (Rider only, when driver arrives) */}
        {userRole === 'rider' && isAccepted && (
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Verify Driver Arrival</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Enter the OTP shown by your driver to start the trip
              </p>
              <div className="flex justify-center">
                <InputOTP maxLength={4} value={otp} onChange={setOtp}>
                  <InputOTPGroup>
                    <InputOTPSlot index={0} />
                    <InputOTPSlot index={1} />
                    <InputOTPSlot index={2} />
                    <InputOTPSlot index={3} />
                  </InputOTPGroup>
                </InputOTP>
              </div>
              <Button
                onClick={handleVerifyOTP}
                disabled={otp.length !== 4 || verifyOTP.isPending}
                className="w-full"
              >
                {verifyOTP.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Verifying...
                  </>
                ) : (
                  'Start Trip'
                )}
              </Button>
            </CardContent>
          </Card>
        )}

        {/* OTP Display (Driver only, when accepted) */}
        {userRole === 'driver' && isAccepted && ride.otp && (
          <Card className="border-primary/50 bg-primary/5">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Trip OTP</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground mb-3">
                Show this OTP to the rider to start the trip
              </p>
              <div className="flex justify-center">
                <div className="text-4xl font-bold tracking-widest text-primary">
                  {ride.otp.toString().padStart(4, '0')}
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Trip In Progress */}
        {isStarted && (
          <Card className="border-primary/50 bg-primary/5">
            <CardContent className="pt-6">
              <div className="flex flex-col items-center justify-center gap-3 text-center">
                <div className="h-12 w-12 animate-pulse rounded-full bg-primary/20 flex items-center justify-center">
                  <Navigation className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <p className="font-medium">Trip in progress</p>
                  <p className="text-sm text-muted-foreground">
                    {userRole === 'driver' 
                      ? 'Slide to confirm when you reach the destination'
                      : 'Your driver is on the way to the destination'}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Slide to Reach (Driver only, when started) */}
        {userRole === 'driver' && isStarted && (
          <SlideToConfirm
            onConfirm={handleSlideComplete}
            disabled={completeTrip.isPending}
          />
        )}

        {/* User Info */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <User className="h-5 w-5" />
              {userRole === 'rider' ? 'Driver' : 'Rider'} Info
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">ID</span>
                <span className="text-sm font-medium">
                  {userRole === 'rider' && ride.driver
                    ? `${ride.driver.toString().slice(0, 8)}...`
                    : `${ride.rider.toString().slice(0, 8)}...`}
                </span>
              </div>
              {ride.rating > 0 && (
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Rating</span>
                  <div className="flex items-center gap-1">
                    <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                    <span className="text-sm font-medium">{ride.rating.toFixed(1)}</span>
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Rating Dialog */}
      {showRating && (
        <RatingDialog
          isOpen={showRating}
          onClose={() => setShowRating(false)}
          onSubmit={handleRatingSubmit}
          targetRole={userRole === 'rider' ? 'driver' : 'rider'}
        />
      )}

      {/* Payment Dialog */}
      {showPayment && (
        <PaymentDialog
          isOpen={showPayment}
          onClose={() => setShowPayment(false)}
          onComplete={handlePaymentComplete}
          amount={getFareInINR()}
          tripId={ride.id}
        />
      )}
    </div>
  );
}
