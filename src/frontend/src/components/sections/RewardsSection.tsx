import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Gift, Trophy, Star } from 'lucide-react';

export default function RewardsSection() {
  const rewards = [
    { id: 1, title: 'First Ride Bonus', points: 100, status: 'claimed', icon: Star },
    { id: 2, title: '10 Rides Milestone', points: 500, status: 'available', icon: Trophy },
    { id: 3, title: 'Monthly Champion', points: 1000, status: 'locked', icon: Gift },
  ];

  return (
    <div className="container mx-auto max-w-4xl p-6 space-y-6">
      <h1 className="text-3xl font-bold">Rewards</h1>
      
      <Card>
        <CardHeader>
          <CardTitle>Your Reward Points</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-4xl font-bold text-primary">100</div>
          <p className="text-sm text-muted-foreground mt-1">Total points earned</p>
        </CardContent>
      </Card>
      
      <div className="space-y-4">
        <h2 className="text-xl font-semibold">Available Rewards</h2>
        {rewards.map((reward) => {
          const Icon = reward.icon;
          return (
            <Card key={reward.id}>
              <CardContent className="flex items-center justify-between p-6">
                <div className="flex items-center gap-4">
                  <div className="rounded-full bg-primary/10 p-3">
                    <Icon className="h-6 w-6 text-primary" />
                  </div>
                  <div>
                    <h3 className="font-semibold">{reward.title}</h3>
                    <p className="text-sm text-muted-foreground">{reward.points} points</p>
                  </div>
                </div>
                <Badge
                  variant={
                    reward.status === 'claimed'
                      ? 'secondary'
                      : reward.status === 'available'
                      ? 'default'
                      : 'outline'
                  }
                >
                  {reward.status}
                </Badge>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
