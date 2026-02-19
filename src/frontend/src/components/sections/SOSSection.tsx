import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { AlertTriangle, Phone, MapPin, Shield } from 'lucide-react';
import { toast } from 'sonner';

export default function SOSSection() {
  const handleEmergencyCall = () => {
    toast.success('Connecting to emergency services...');
  };

  const handleShareLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        () => {
          toast.success('Location shared with emergency contacts');
        },
        () => {
          toast.error('Unable to access location');
        }
      );
    }
  };

  return (
    <div className="container mx-auto max-w-4xl p-6 space-y-6">
      <div className="flex items-center gap-3">
        <AlertTriangle className="h-8 w-8 text-red-600" />
        <h1 className="text-3xl font-bold text-red-600">Emergency SOS</h1>
      </div>
      
      <Card className="border-red-600">
        <CardHeader>
          <CardTitle className="text-red-600">Emergency Actions</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Button
            className="w-full h-16 text-lg bg-red-600 hover:bg-red-700"
            onClick={handleEmergencyCall}
          >
            <Phone className="mr-2 h-6 w-6" />
            Call Emergency Services
          </Button>
          
          <Button
            className="w-full h-16 text-lg"
            variant="outline"
            onClick={handleShareLocation}
          >
            <MapPin className="mr-2 h-6 w-6" />
            Share Live Location
          </Button>
        </CardContent>
      </Card>
      
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            Safety Features
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-start gap-3 pb-3 border-b">
            <div className="rounded-full bg-primary/10 p-2">
              <Phone className="h-4 w-4 text-primary" />
            </div>
            <div>
              <h3 className="font-semibold">24/7 Support</h3>
              <p className="text-sm text-muted-foreground">
                Our support team is available round the clock
              </p>
            </div>
          </div>
          
          <div className="flex items-start gap-3 pb-3 border-b">
            <div className="rounded-full bg-primary/10 p-2">
              <MapPin className="h-4 w-4 text-primary" />
            </div>
            <div>
              <h3 className="font-semibold">Live Tracking</h3>
              <p className="text-sm text-muted-foreground">
                Share your ride with trusted contacts
              </p>
            </div>
          </div>
          
          <div className="flex items-start gap-3">
            <div className="rounded-full bg-primary/10 p-2">
              <Shield className="h-4 w-4 text-primary" />
            </div>
            <div>
              <h3 className="font-semibold">Verified Drivers</h3>
              <p className="text-sm text-muted-foreground">
                All drivers are background checked
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
      
      <div className="rounded-lg bg-yellow-50 border border-yellow-200 p-4">
        <p className="text-sm text-yellow-800">
          <strong>Important:</strong> In case of a real emergency, please call local emergency services directly at 112 (India).
        </p>
      </div>
    </div>
  );
}
