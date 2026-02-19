import { useEffect, useState } from 'react';
import { MapPin, Navigation, Clock, Route, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { useGenerateTrip, useBookRide } from '../hooks/useQueries';
import { toast } from 'sonner';
import type { Location, TripData } from './RiderView';

interface TripPanelProps {
  tripData: TripData;
  onLocationSelect: (type: 'pickup' | 'dropoff', location: Location) => void;
  onReset: () => void;
  onSimulationToggle: (isSimulating: boolean) => void;
}

export default function TripPanel({ tripData, onReset }: TripPanelProps) {
  const [countryCode, setCountryCode] = useState<string | null>(null);
  const [fareEstimate, setFareEstimate] = useState<number | null>(null);
  const [isDetectingLocation, setIsDetectingLocation] = useState(false);

  const generateTrip = useGenerateTrip();
  const bookRide = useBookRide();

  useEffect(() => {
    const detectCountry = async () => {
      setIsDetectingLocation(true);
      try {
        if (typeof window !== 'undefined' && (window as any).Capacitor?.Plugins?.Geolocation) {
          const Geolocation = (window as any).Capacitor.Plugins.Geolocation;
          
          try {
            const position = await Geolocation.getCurrentPosition({
              enableHighAccuracy: true,
              timeout: 10000,
            });

            const { latitude, longitude } = position.coords;
            await processLocationForCurrency(latitude, longitude);
          } catch (error) {
            console.error('Capacitor Geolocation error:', error);
            fallbackToBrowserGeolocation();
          }
        } else {
          fallbackToBrowserGeolocation();
        }
      } catch (error) {
        console.error('Error accessing Capacitor:', error);
        fallbackToBrowserGeolocation();
      }
    };

    const fallbackToBrowserGeolocation = () => {
      if ('geolocation' in navigator) {
        navigator.geolocation.getCurrentPosition(
          async (position) => {
            const { latitude, longitude } = position.coords;
            await processLocationForCurrency(latitude, longitude);
          },
          (error) => {
            console.error('Error getting location:', error);
            setCountryCode('US');
            setIsDetectingLocation(false);
          },
          {
            enableHighAccuracy: true,
            timeout: 10000,
            maximumAge: 0,
          }
        );
      } else {
        setCountryCode('US');
        setIsDetectingLocation(false);
      }
    };

    const processLocationForCurrency = async (latitude: number, longitude: number) => {
      try {
        const response = await fetch(
          `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`
        );
        const data = await response.json();
        const country = data.address?.country_code?.toUpperCase();
        
        if (country === 'IN') {
          setCountryCode('IN');
        } else if (country === 'US') {
          setCountryCode('US');
        } else {
          const europeanCountries = ['DE', 'FR', 'IT', 'ES', 'GB', 'NL', 'BE', 'AT', 'PT', 'GR', 'SE', 'DK', 'FI', 'NO', 'PL', 'CZ', 'HU', 'RO'];
          setCountryCode(europeanCountries.includes(country) ? 'EU' : 'US');
        }
      } catch (error) {
        console.error('Error reverse geocoding:', error);
        setCountryCode('US');
      }
      setIsDetectingLocation(false);
    };

    detectCountry();
  }, []);

  useEffect(() => {
    if (tripData.pickup && tripData.dropoff && tripData.distance > 0 && countryCode) {
      generateTrip.mutate(
        {
          countryCode,
          distance: tripData.distance,
          duration: tripData.duration,
          pickupLocation: { latitude: tripData.pickup.lat, longitude: tripData.pickup.lng },
          dropoffLocation: { latitude: tripData.dropoff.lat, longitude: tripData.dropoff.lng },
          tripType: 'standard',
        },
        {
          onSuccess: (data) => {
            if (data.fareEstimate) {
              const fareInINR = data.fareEstimate.estimatedFare * data.fareEstimate.currency.rateToINR;
              setFareEstimate(fareInINR);
            }
          },
          onError: (error) => {
            console.error('Error generating trip:', error);
            toast.error('Failed to calculate fare estimate');
          },
        }
      );
    }
  }, [tripData.pickup, tripData.dropoff, tripData.distance, tripData.duration, countryCode]);

  const handleSetPickup = () => {
    (window as any).setMapSelectionMode?.('pickup');
  };

  const handleSetDropoff = () => {
    (window as any).setMapSelectionMode?.('dropoff');
  };

  const handleBookRide = () => {
    if (!tripData.pickup || !tripData.dropoff || !countryCode) return;

    bookRide.mutate(
      {
        pickupLocation: { latitude: tripData.pickup.lat, longitude: tripData.pickup.lng },
        dropoffLocation: { latitude: tripData.dropoff.lat, longitude: tripData.dropoff.lng },
        distance: tripData.distance,
        duration: tripData.duration,
        countryCode,
      },
      {
        onSuccess: () => {
          toast.success('Ride booked! Searching for nearby drivers...');
          onReset();
        },
        onError: (error) => {
          console.error('Error booking ride:', error);
          toast.error('Failed to book ride. Please try again.');
        },
      }
    );
  };

  const canBookRide = tripData.pickup && tripData.dropoff && fareEstimate && !bookRide.isPending;
  const hasRoute = tripData.pickup && tripData.dropoff;

  return (
    <div className="flex h-full flex-col bg-muted/30 p-4 lg:p-6">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-foreground">Book Your Ride</h2>
        <p className="text-sm text-muted-foreground">Select locations to get started</p>
      </div>

      <div className="space-y-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <MapPin className="h-5 w-5 text-green-600" />
              Pickup Location
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {tripData.pickup ? (
              <div className="rounded-md bg-muted p-3">
                <p className="text-sm text-foreground">{tripData.pickup.address}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {tripData.pickup.lat.toFixed(4)}, {tripData.pickup.lng.toFixed(4)}
                </p>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">Detecting your location...</p>
            )}
            <Button onClick={handleSetPickup} variant="outline" className="w-full" size="sm">
              <MapPin className="mr-2 h-4 w-4" />
              {tripData.pickup ? 'Change Pickup' : 'Set Pickup Manually'}
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <Navigation className="h-5 w-5 text-red-600" />
              Drop-off Location
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {tripData.dropoff ? (
              <div className="rounded-md bg-muted p-3">
                <p className="text-sm text-foreground">{tripData.dropoff.address}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {tripData.dropoff.lat.toFixed(4)}, {tripData.dropoff.lng.toFixed(4)}
                </p>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">No drop-off location set</p>
            )}
            <Button
              onClick={handleSetDropoff}
              variant="outline"
              className="w-full"
              size="sm"
              disabled={!tripData.pickup}
            >
              <Navigation className="mr-2 h-4 w-4" />
              {tripData.dropoff ? 'Change Drop-off' : 'Set Drop-off'}
            </Button>
          </CardContent>
        </Card>

        {hasRoute && (
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <Route className="h-5 w-5 text-primary" />
                Trip Details
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Route className="h-4 w-4" />
                  Distance
                </div>
                <Badge variant="secondary">{tripData.distance.toFixed(2)} km</Badge>
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Clock className="h-4 w-4" />
                  Est. Duration
                </div>
                <Badge variant="secondary">{Math.round(tripData.duration)} min</Badge>
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <span className="text-lg">💰</span>
                  Est. Fare
                </div>
                {isDetectingLocation || generateTrip.isPending ? (
                  <Badge variant="secondary" className="text-base font-semibold">
                    <Loader2 className="mr-1 h-4 w-4 animate-spin" />
                    Calculating...
                  </Badge>
                ) : fareEstimate ? (
                  <Badge variant="secondary" className="text-base font-semibold">
                    ₹{fareEstimate.toFixed(2)}
                  </Badge>
                ) : (
                  <Badge variant="secondary" className="text-base font-semibold">
                    --
                  </Badge>
                )}
              </div>
              {fareEstimate && (
                <div className="mt-2 rounded-md bg-muted/50 p-2">
                  <p className="text-xs text-muted-foreground">
                    All fares displayed in Indian Rupees (INR)
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        <div className="space-y-2 pt-2">
          <Button
            onClick={handleBookRide}
            disabled={!canBookRide}
            className="w-full"
            size="lg"
          >
            {bookRide.isPending ? (
              <>
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                Booking Ride...
              </>
            ) : (
              'Book Ride'
            )}
          </Button>

          {(tripData.pickup || tripData.dropoff) && (
            <Button onClick={onReset} variant="outline" className="w-full" size="sm">
              Reset
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
