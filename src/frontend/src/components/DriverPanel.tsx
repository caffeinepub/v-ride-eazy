import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Car, DollarSign, Star, TrendingUp, Bell, BellOff } from 'lucide-react';
import { useState } from 'react';
import { useGetCallerUserProfile } from '../hooks/useQueries';
import { toast } from 'sonner';

export default function DriverPanel() {
  const [isOnline, setIsOnline] = useState(false);
  const { data: userProfile } = useGetCallerUserProfile();

  const handleToggleOnline = () => {
    setIsOnline(!isOnline);
    toast.success(isOnline ? 'You are now offline' : 'You are now online and ready to accept rides');
  };

  return (
    <div className="flex h-full flex-col bg-muted/30 p-4 lg:p-6">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-foreground">Driver Dashboard</h2>
        <p className="text-sm text-muted-foreground">Manage your rides and earnings</p>
      </div>

      <div className="space-y-4">
        {/* Online Status */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center justify-between text-base">
              <span>Status</span>
              <Badge variant={isOnline ? 'default' : 'secondary'}>
                {isOnline ? 'Online' : 'Offline'}
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Button
              onClick={handleToggleOnline}
              className="w-full"
              variant={isOnline ? 'destructive' : 'default'}
            >
              {isOnline ? (
                <>
                  <BellOff className="mr-2 h-4 w-4" />
                  Go Offline
                </>
              ) : (
                <>
                  <Bell className="mr-2 h-4 w-4" />
                  Go Online
                </>
              )}
            </Button>
            <p className="mt-2 text-xs text-muted-foreground text-center">
              {isOnline
                ? 'You will receive ride requests from nearby riders'
                : 'Go online to start accepting ride requests'}
            </p>
          </CardContent>
        </Card>

        {/* Driver Stats */}
        {userProfile && (
          <>
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Star className="h-5 w-5 text-yellow-500" />
                  Your Rating
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">{userProfile.rating.toFixed(1)}</div>
                <p className="text-sm text-muted-foreground">
                  Based on {Number(userProfile.completedRides)} completed rides
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <DollarSign className="h-5 w-5 text-green-600" />
                  Total Earnings
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">${userProfile.earnings.toFixed(2)}</div>
                <p className="text-sm text-muted-foreground">
                  From {Number(userProfile.completedRides)} completed rides
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Car className="h-5 w-5 text-primary" />
                  Total Rides
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">{Number(userProfile.totalRides)}</div>
                <div className="mt-2 flex items-center gap-2 text-sm text-muted-foreground">
                  <TrendingUp className="h-4 w-4" />
                  {Number(userProfile.completedRides)} completed
                </div>
              </CardContent>
            </Card>
          </>
        )}

        {/* Waiting for Rides */}
        {isOnline && (
          <Card className="border-primary/50 bg-primary/5">
            <CardContent className="pt-6">
              <div className="flex flex-col items-center justify-center gap-3 text-center">
                <div className="h-12 w-12 animate-pulse rounded-full bg-primary/20 flex items-center justify-center">
                  <Bell className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <p className="font-medium">Waiting for ride requests...</p>
                  <p className="text-sm text-muted-foreground">
                    You'll be notified when a rider nearby needs a ride
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
