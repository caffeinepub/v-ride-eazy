import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { TrendingUp, MapPin } from 'lucide-react';

export default function DemandSection() {
  const hotspots = [
    { id: 1, location: 'Connaught Place', demand: 'High', surge: '1.5x' },
    { id: 2, location: 'Nehru Place', demand: 'Medium', surge: '1.2x' },
    { id: 3, location: 'Karol Bagh', demand: 'High', surge: '1.8x' },
  ];

  return (
    <div className="container mx-auto max-w-4xl p-6 space-y-6">
      <h1 className="text-3xl font-bold">Demand Planner</h1>
      
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5" />
            High Demand Areas
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {hotspots.map((spot) => (
            <div
              key={spot.id}
              className="flex items-center justify-between border-b pb-4 last:border-0 last:pb-0"
            >
              <div className="flex items-center gap-3">
                <MapPin className="h-5 w-5 text-primary" />
                <div>
                  <h3 className="font-semibold">{spot.location}</h3>
                  <p className="text-sm text-muted-foreground">Demand: {spot.demand}</p>
                </div>
              </div>
              <div className="text-right">
                <div className="font-bold text-primary">{spot.surge}</div>
                <p className="text-xs text-muted-foreground">Surge</p>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
