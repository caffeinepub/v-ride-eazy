import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { User, Phone, Car, Star } from 'lucide-react';
import { useGetCallerUserProfile } from '../../hooks/useQueries';

export default function ProfileSection() {
  const { data: profile, isLoading } = useGetCallerUserProfile();

  if (isLoading) {
    return (
      <div className="flex h-full items-center justify-center p-8">
        <div className="text-center">Loading profile...</div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="flex h-full items-center justify-center p-8">
        <div className="text-center text-muted-foreground">No profile found</div>
      </div>
    );
  }

  return (
    <div className="container mx-auto max-w-4xl p-6 space-y-6">
      <h1 className="text-3xl font-bold">My Profile</h1>
      
      <Card>
        <CardHeader>
          <div className="flex items-center gap-4">
            <Avatar className="h-20 w-20">
              <AvatarFallback className="text-2xl">
                {profile.name.charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1">
              <CardTitle className="text-2xl">{profile.name}</CardTitle>
              <Badge variant="outline" className="mt-2 capitalize">
                {profile.role}
              </Badge>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="flex items-center gap-3 rounded-lg border p-4">
              <User className="h-5 w-5 text-muted-foreground" />
              <div>
                <p className="text-sm text-muted-foreground">Name</p>
                <p className="font-medium">{profile.name}</p>
              </div>
            </div>
            
            {profile.phoneNumber && (
              <div className="flex items-center gap-3 rounded-lg border p-4">
                <Phone className="h-5 w-5 text-muted-foreground" />
                <div>
                  <p className="text-sm text-muted-foreground">Phone</p>
                  <p className="font-medium">{profile.phoneNumber}</p>
                </div>
              </div>
            )}
            
            {profile.vehicleNumber && (
              <div className="flex items-center gap-3 rounded-lg border p-4">
                <Car className="h-5 w-5 text-muted-foreground" />
                <div>
                  <p className="text-sm text-muted-foreground">Vehicle Number</p>
                  <p className="font-medium">{profile.vehicleNumber}</p>
                </div>
              </div>
            )}
            
            <div className="flex items-center gap-3 rounded-lg border p-4">
              <Star className="h-5 w-5 text-yellow-500" />
              <div>
                <p className="text-sm text-muted-foreground">Rating</p>
                <p className="font-medium">{profile.rating.toFixed(1)} / 5.0</p>
              </div>
            </div>
          </div>
          
          <div className="grid gap-4 md:grid-cols-2 pt-4">
            <div className="rounded-lg border p-4">
              <p className="text-sm text-muted-foreground">Total Rides</p>
              <p className="text-2xl font-bold">{profile.totalRides.toString()}</p>
            </div>
            
            <div className="rounded-lg border p-4">
              <p className="text-sm text-muted-foreground">Completed Rides</p>
              <p className="text-2xl font-bold">{profile.completedRides.toString()}</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
