import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ArrowLeft, Save, DollarSign, TrendingUp, Phone } from 'lucide-react';
import { useNavigate } from '@tanstack/react-router';
import { toast } from 'sonner';
import { useGetRideTypePricing, useSetRideTypePricing, useGetCustomerCareNumber } from '../hooks/useQueries';

const RIDE_TYPES = [
  { value: 'non-ac-cab', label: 'Non A/c Cab' },
  { value: 'ac-cab', label: 'A/c Cab' },
  { value: 'sedan', label: 'Sedan' },
  { value: 'premium', label: 'Premium' },
  { value: 'xl', label: 'XL' },
  { value: 'auto', label: 'Auto' },
  { value: 'auto-parcel', label: 'Auto Parcel' },
  { value: 'bike-parcel', label: 'Bike Parcel' },
];

export default function RateManagementPage() {
  const navigate = useNavigate();
  const countryCode = 'IN';
  
  const [selectedRideType, setSelectedRideType] = useState(RIDE_TYPES[0].value);
  const { data: currentPricing, isLoading: loadingPricing } = useGetRideTypePricing(countryCode, selectedRideType);
  const { data: customerCareNumber } = useGetCustomerCareNumber();
  const updatePricing = useSetRideTypePricing();
  
  const [baseFare, setBaseFare] = useState('50');
  const [costPerKm, setCostPerKm] = useState('10');
  const [costPerMinute, setCostPerMinute] = useState('2');
  const [surgeMultiplier, setSurgeMultiplier] = useState('1.0');

  useEffect(() => {
    if (currentPricing) {
      setBaseFare(currentPricing.baseFare.toString());
      setCostPerKm(currentPricing.costPerKm.toString());
      setCostPerMinute(currentPricing.costPerMinute.toString());
      setSurgeMultiplier(currentPricing.surgeMultiplier.toString());
    } else {
      setBaseFare('50');
      setCostPerKm('10');
      setCostPerMinute('2');
      setSurgeMultiplier('1.0');
    }
  }, [currentPricing, selectedRideType]);

  const sampleDistance = 10;
  const sampleDuration = 20;

  const calculateSampleFare = () => {
    const base = parseFloat(baseFare) || 0;
    const perKm = parseFloat(costPerKm) || 0;
    const perMin = parseFloat(costPerMinute) || 0;
    const surge = parseFloat(surgeMultiplier) || 1.0;
    
    const distanceCost = perKm * sampleDistance;
    const timeCost = perMin * sampleDuration;
    const totalFare = (base + distanceCost + timeCost) * surge;
    
    return totalFare.toFixed(2);
  };

  const handleSaveRates = async () => {
    try {
      const pricingModel = {
        baseFare: parseFloat(baseFare) || 0,
        costPerKm: parseFloat(costPerKm) || 0,
        costPerMinute: parseFloat(costPerMinute) || 0,
        surgeMultiplier: parseFloat(surgeMultiplier) || 1.0,
      };

      if (pricingModel.baseFare <= 0 || pricingModel.costPerKm <= 0 || 
          pricingModel.costPerMinute <= 0 || pricingModel.surgeMultiplier < 1.0) {
        toast.error('Invalid pricing values. Please check all fields.');
        return;
      }

      await updatePricing.mutateAsync({
        countryCode,
        rideType: selectedRideType,
        pricing: pricingModel,
      });

      toast.success(`Rate configuration saved for ${RIDE_TYPES.find(rt => rt.value === selectedRideType)?.label}`);
    } catch (error: any) {
      console.error('Failed to save rate configuration:', error);
      toast.error(error.message || 'Failed to save rate configuration');
    }
  };

  const selectedRideTypeLabel = RIDE_TYPES.find(rt => rt.value === selectedRideType)?.label || selectedRideType;

  return (
    <div className="admin-theme min-h-screen bg-background">
      <div className="container mx-auto p-4 lg:p-8 space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="sm" onClick={() => navigate({ to: '/' })}>
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Dashboard
            </Button>
            <div className="space-y-1">
              <h1 className="text-3xl font-bold tracking-tight text-foreground">Rate Management</h1>
              <p className="text-muted-foreground">Configure live fare rates and pricing by ride type</p>
            </div>
          </div>
          {customerCareNumber && (
            <div className="flex items-center gap-2 rounded-lg border border-border bg-card px-4 py-2.5 shadow-sm">
              <Phone className="h-4 w-4 text-primary" />
              <span className="text-sm font-medium">Support: {customerCareNumber}</span>
            </div>
          )}
        </div>

        {loadingPricing ? (
          <div className="flex items-center justify-center py-12">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          </div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="border-border bg-card shadow-sm">
              <CardHeader className="border-b border-border">
                <CardTitle className="flex items-center gap-2 text-xl">
                  <DollarSign className="h-5 w-5" />
                  Fare Configuration
                </CardTitle>
                <CardDescription>
                  {currentPricing 
                    ? `Update rates for ${selectedRideTypeLabel}`
                    : `Set initial rates for ${selectedRideTypeLabel}`}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6 pt-6">
                <div className="space-y-2">
                  <Label htmlFor="rideType">Ride Type</Label>
                  <Select value={selectedRideType} onValueChange={setSelectedRideType}>
                    <SelectTrigger id="rideType">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {RIDE_TYPES.map((rideType) => (
                        <SelectItem key={rideType.value} value={rideType.value}>
                          {rideType.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground">
                    Select the ride type to configure pricing
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="baseFare">Base Fare (₹)</Label>
                  <Input
                    id="baseFare"
                    type="number"
                    step="0.01"
                    value={baseFare}
                    onChange={(e) => setBaseFare(e.target.value)}
                    placeholder="Enter base fare"
                  />
                  <p className="text-xs text-muted-foreground">
                    Minimum charge for any trip
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="costPerKm">Cost per Kilometer (₹)</Label>
                  <Input
                    id="costPerKm"
                    type="number"
                    step="0.01"
                    value={costPerKm}
                    onChange={(e) => setCostPerKm(e.target.value)}
                    placeholder="Enter cost per km"
                  />
                  <p className="text-xs text-muted-foreground">
                    Rate charged for each kilometer traveled
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="costPerMinute">Cost per Minute (₹)</Label>
                  <Input
                    id="costPerMinute"
                    type="number"
                    step="0.01"
                    value={costPerMinute}
                    onChange={(e) => setCostPerMinute(e.target.value)}
                    placeholder="Enter cost per minute"
                  />
                  <p className="text-xs text-muted-foreground">
                    Rate charged for each minute of trip duration
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="surgeMultiplier">Surge Multiplier</Label>
                  <Input
                    id="surgeMultiplier"
                    type="number"
                    step="0.1"
                    min="1.0"
                    value={surgeMultiplier}
                    onChange={(e) => setSurgeMultiplier(e.target.value)}
                    placeholder="Enter surge multiplier"
                  />
                  <p className="text-xs text-muted-foreground">
                    Multiplier applied during peak hours (1.0 = no surge)
                  </p>
                </div>

                <Button 
                  className="w-full" 
                  onClick={handleSaveRates}
                  disabled={updatePricing.isPending}
                >
                  {updatePricing.isPending ? (
                    <>
                      <div className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-background border-t-transparent" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save className="mr-2 h-4 w-4" />
                      Save Rate Configuration
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>

            <Card className="border-border bg-card shadow-sm">
              <CardHeader className="border-b border-border">
                <CardTitle className="flex items-center gap-2 text-xl">
                  <TrendingUp className="h-5 w-5" />
                  Fare Preview
                </CardTitle>
                <CardDescription>
                  See how rate changes affect sample trip calculations for {selectedRideTypeLabel}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6 pt-6">
                <div className="rounded-lg border border-border bg-muted/50 p-4 space-y-3">
                  <h3 className="font-semibold text-sm">Sample Trip</h3>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Ride Type:</span>
                      <span className="font-medium">{selectedRideTypeLabel}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Distance:</span>
                      <span className="font-medium">{sampleDistance} km</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Duration:</span>
                      <span className="font-medium">{sampleDuration} minutes</span>
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  <h3 className="font-semibold text-sm">Fare Breakdown</h3>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Base Fare:</span>
                      <span>₹{baseFare}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Distance Cost:</span>
                      <span>₹{((parseFloat(costPerKm) || 0) * sampleDistance).toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Time Cost:</span>
                      <span>₹{((parseFloat(costPerMinute) || 0) * sampleDuration).toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Surge Multiplier:</span>
                      <span>{surgeMultiplier}x</span>
                    </div>
                    <div className="border-t border-border pt-2 flex justify-between font-bold text-base">
                      <span>Total Fare:</span>
                      <span className="text-primary">₹{calculateSampleFare()}</span>
                    </div>
                  </div>
                </div>

                <div className="rounded-lg bg-primary/10 border border-primary/20 p-4 space-y-2">
                  <h4 className="font-semibold text-sm">Rate Validation</h4>
                  <ul className="text-xs text-muted-foreground space-y-1">
                    <li>✓ Base fare must be positive</li>
                    <li>✓ Cost per km must be positive</li>
                    <li>✓ Cost per minute must be positive</li>
                    <li>✓ Surge multiplier must be ≥ 1.0</li>
                  </ul>
                </div>

                <div className="rounded-lg border border-amber-500/50 bg-amber-500/10 p-4">
                  <p className="text-xs text-amber-700 dark:text-amber-400">
                    <strong>Note:</strong> Rate changes apply immediately to new trip requests. 
                    Existing trips will use the rates at the time of booking. Each ride type has independent pricing.
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}
