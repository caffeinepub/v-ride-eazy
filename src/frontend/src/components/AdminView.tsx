import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Car, DollarSign, Star, MapPin, Clock, Users, FileText, ArrowRight, Settings, CreditCard, Phone } from 'lucide-react';
import { useGetAllActiveRides, useGetTripHistory, useGetCustomerCareNumber } from '../hooks/useQueries';
import { useNavigate } from '@tanstack/react-router';
import APKDownloadButton from './APKDownloadButton';
import { truncatePrincipal, formatDate, formatINR, convertToINR, formatCoordinates } from '../utils/adminFormat';

export default function AdminView() {
  const navigate = useNavigate();
  const { data: activeRides, isLoading: activeLoading } = useGetAllActiveRides();
  const { data: tripHistory, isLoading: historyLoading } = useGetTripHistory();
  const { data: customerCareNumber } = useGetCustomerCareNumber();

  const getStatusBadge = (status: string) => {
    const statusMap: Record<string, { variant: 'default' | 'secondary' | 'destructive' | 'outline', label: string }> = {
      requested: { variant: 'secondary', label: 'Requested' },
      accepted: { variant: 'default', label: 'Accepted' },
      started: { variant: 'default', label: 'In Progress' },
      completed: { variant: 'outline', label: 'Completed' },
      cancelled: { variant: 'destructive', label: 'Cancelled' },
      expired: { variant: 'destructive', label: 'Expired' },
    };
    const config = statusMap[status] || statusMap.requested;
    return <Badge variant={config.variant}>{config.label}</Badge>;
  };

  const stats = {
    activeRides: activeRides?.length || 0,
    totalRevenue: tripHistory?.reduce((sum, trip) => sum + convertToINR(trip.fare, trip.estimate.currency.rateToINR), 0) || 0,
    avgRating: tripHistory?.length ? (tripHistory.reduce((sum, trip) => sum + trip.rating, 0) / tripHistory.length) : 0,
    completedToday: tripHistory?.filter(trip => {
      const today = new Date().setHours(0, 0, 0, 0);
      const tripDate = new Date(Number(trip.startTime) / 1000000).setHours(0, 0, 0, 0);
      return tripDate === today && trip.status === 'completed';
    }).length || 0,
  };

  const quickNavCards = [
    { title: 'Drivers List', icon: Car, path: '/admin/drivers', desc: 'Manage all drivers' },
    { title: 'Riders List', icon: Users, path: '/admin/riders', desc: 'Manage all riders' },
    { title: 'Documents', icon: FileText, path: '/admin/documents', desc: 'Review documents' },
    { title: 'Rate Management', icon: Settings, path: '/admin/rates', desc: 'Configure fares' },
    { title: 'Payment Options', icon: CreditCard, path: '/admin/payments', desc: 'View transactions' },
  ];

  return (
    <div className="admin-theme min-h-screen bg-background">
      <div className="container mx-auto p-4 lg:p-8 space-y-8">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1">
            <h1 className="text-4xl font-bold tracking-tight text-foreground">Admin Dashboard</h1>
            <p className="text-lg text-muted-foreground">Monitor rides, drivers, and platform performance</p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            {customerCareNumber && (
              <div className="flex items-center gap-2 rounded-lg border border-border bg-card px-4 py-2.5 shadow-sm">
                <Phone className="h-4 w-4 text-primary" />
                <span className="text-sm font-medium text-foreground">Support: {customerCareNumber}</span>
              </div>
            )}
            <APKDownloadButton variant="default" size="default" />
          </div>
        </div>

        {/* Quick Navigation Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {quickNavCards.map((card) => (
            <Card
              key={card.path}
              className="group cursor-pointer border-border bg-card transition-all hover:shadow-lg hover:border-primary/50 hover:-translate-y-0.5"
              onClick={() => navigate({ to: card.path })}
            >
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                <CardTitle className="text-sm font-semibold text-foreground">{card.title}</CardTitle>
                <card.icon className="h-5 w-5 text-muted-foreground group-hover:text-primary transition-colors" />
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between">
                  <p className="text-xs text-muted-foreground">{card.desc}</p>
                  <ArrowRight className="h-4 w-4 text-primary opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* KPI Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card className="border-border bg-card shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Active Rides</CardTitle>
              <Car className="h-5 w-5 text-primary" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-foreground">{stats.activeRides}</div>
              <p className="text-xs text-muted-foreground mt-1">Currently in progress</p>
            </CardContent>
          </Card>

          <Card className="border-border bg-card shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Total Revenue</CardTitle>
              <DollarSign className="h-5 w-5 text-primary" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-foreground">{formatINR(stats.totalRevenue)}</div>
              <p className="text-xs text-muted-foreground mt-1">All-time earnings (INR)</p>
            </CardContent>
          </Card>

          <Card className="border-border bg-card shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Average Rating</CardTitle>
              <Star className="h-5 w-5 text-primary" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-foreground">{stats.avgRating.toFixed(1)}</div>
              <p className="text-xs text-muted-foreground mt-1">Platform rating</p>
            </CardContent>
          </Card>

          <Card className="border-border bg-card shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Completed Today</CardTitle>
              <Clock className="h-5 w-5 text-primary" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-foreground">{stats.completedToday}</div>
              <p className="text-xs text-muted-foreground mt-1">Trips completed</p>
            </CardContent>
          </Card>
        </div>

        {/* Active Rides Table */}
        <Card className="border-border bg-card shadow-sm">
          <CardHeader className="border-b border-border">
            <CardTitle className="text-xl font-semibold text-foreground">Active Rides</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {activeLoading ? (
              <div className="flex items-center justify-center py-12">
                <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
              </div>
            ) : !activeRides || activeRides.length === 0 ? (
              <div className="py-12 text-center text-muted-foreground">
                No active rides at the moment
              </div>
            ) : (
              <div className="overflow-x-auto">
                <ScrollArea className="h-[400px]">
                  <Table>
                    <TableHeader>
                      <TableRow className="border-border hover:bg-transparent">
                        <TableHead className="font-semibold">Trip ID</TableHead>
                        <TableHead className="font-semibold">Rider</TableHead>
                        <TableHead className="font-semibold">Driver</TableHead>
                        <TableHead className="font-semibold">Status</TableHead>
                        <TableHead className="font-semibold">Pickup</TableHead>
                        <TableHead className="font-semibold">Dropoff</TableHead>
                        <TableHead className="font-semibold text-right">Fare (INR)</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {activeRides.map((ride) => (
                        <TableRow key={ride.id.toString()} className="border-border">
                          <TableCell className="font-mono text-sm font-medium">#{ride.id.toString()}</TableCell>
                          <TableCell className="font-mono text-xs text-muted-foreground">
                            {truncatePrincipal(ride.rider)}
                          </TableCell>
                          <TableCell className="font-mono text-xs text-muted-foreground">
                            {ride.driver ? truncatePrincipal(ride.driver) : (
                              <span className="text-destructive">Unassigned</span>
                            )}
                          </TableCell>
                          <TableCell>{getStatusBadge(ride.status)}</TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                              <MapPin className="h-3.5 w-3.5 flex-shrink-0" />
                              <span className="font-mono">{formatCoordinates(ride.pickupLocation.latitude, ride.pickupLocation.longitude)}</span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                              <MapPin className="h-3.5 w-3.5 flex-shrink-0" />
                              <span className="font-mono">{formatCoordinates(ride.dropoffLocation.latitude, ride.dropoffLocation.longitude)}</span>
                            </div>
                          </TableCell>
                          <TableCell className="text-right font-semibold">
                            {formatINR(convertToINR(ride.fare, ride.estimate.currency.rateToINR))}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </ScrollArea>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent Trip History Table */}
        <Card className="border-border bg-card shadow-sm">
          <CardHeader className="border-b border-border">
            <CardTitle className="text-xl font-semibold text-foreground">Recent Trip History</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {historyLoading ? (
              <div className="flex items-center justify-center py-12">
                <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
              </div>
            ) : !tripHistory || tripHistory.length === 0 ? (
              <div className="py-12 text-center text-muted-foreground">
                No trip history available
              </div>
            ) : (
              <div className="overflow-x-auto">
                <ScrollArea className="h-[400px]">
                  <Table>
                    <TableHeader>
                      <TableRow className="border-border hover:bg-transparent">
                        <TableHead className="font-semibold">Trip ID</TableHead>
                        <TableHead className="font-semibold">Date</TableHead>
                        <TableHead className="font-semibold">Status</TableHead>
                        <TableHead className="font-semibold text-right">Distance</TableHead>
                        <TableHead className="font-semibold text-right">Duration</TableHead>
                        <TableHead className="font-semibold text-right">Fare (INR)</TableHead>
                        <TableHead className="font-semibold text-right">Rating</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {tripHistory.slice(0, 20).map((trip) => (
                        <TableRow key={trip.id.toString()} className="border-border">
                          <TableCell className="font-mono text-sm font-medium">#{trip.id.toString()}</TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                              <Clock className="h-3.5 w-3.5 flex-shrink-0" />
                              {formatDate(trip.startTime)}
                            </div>
                          </TableCell>
                          <TableCell>{getStatusBadge(trip.status)}</TableCell>
                          <TableCell className="text-right font-mono text-sm">{trip.estimate.distance.toFixed(2)} km</TableCell>
                          <TableCell className="text-right font-mono text-sm">{Math.round(trip.estimate.duration)} min</TableCell>
                          <TableCell className="text-right font-semibold">
                            {formatINR(convertToINR(trip.fare, trip.estimate.currency.rateToINR))}
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-1">
                              <Star className="h-3.5 w-3.5 fill-yellow-500 text-yellow-500" />
                              <span className="font-medium text-sm">{trip.rating > 0 ? trip.rating.toFixed(1) : 'N/A'}</span>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </ScrollArea>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
