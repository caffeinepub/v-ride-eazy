import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Wrench, Calendar, CheckCircle } from 'lucide-react';

export default function ServiceSection() {
  const services = [
    { id: 1, name: 'Vehicle Inspection', date: '2025-02-15', status: 'completed' },
    { id: 2, name: 'Insurance Renewal', date: '2025-03-01', status: 'upcoming' },
    { id: 3, name: 'Permit Verification', date: '2025-04-10', status: 'upcoming' },
  ];

  return (
    <div className="container mx-auto max-w-4xl p-6 space-y-6">
      <h1 className="text-3xl font-bold">Service Manager</h1>
      
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Wrench className="h-5 w-5" />
            Service Schedule
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {services.map((service) => (
            <div
              key={service.id}
              className="flex items-center justify-between border-b pb-4 last:border-0 last:pb-0"
            >
              <div className="flex items-center gap-3">
                {service.status === 'completed' ? (
                  <CheckCircle className="h-5 w-5 text-green-600" />
                ) : (
                  <Calendar className="h-5 w-5 text-primary" />
                )}
                <div>
                  <h3 className="font-semibold">{service.name}</h3>
                  <p className="text-sm text-muted-foreground">{service.date}</p>
                </div>
              </div>
              <Button
                variant={service.status === 'completed' ? 'outline' : 'default'}
                size="sm"
              >
                {service.status === 'completed' ? 'View' : 'Schedule'}
              </Button>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
