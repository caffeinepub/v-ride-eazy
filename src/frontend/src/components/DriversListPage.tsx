import { useState } from 'react';
import { ArrowLeft, Eye, Loader2, Info } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useNavigate } from '@tanstack/react-router';
import { useListAllDrivers, useGetUserDocuments, truncatePrincipal } from '../hooks/useQueries';
import { formatDate, formatINR } from '../utils/adminFormat';
import type { PersistentUserProfile, PersistentDocumentMetadata } from '../backend';

export default function DriversListPage() {
  const navigate = useNavigate();
  const { data: drivers, isLoading } = useListAllDrivers();
  const [selectedDriver, setSelectedDriver] = useState<PersistentUserProfile | null>(null);
  const [viewingDocuments, setViewingDocuments] = useState(false);

  const { data: driverDocuments, isLoading: documentsLoading } = useGetUserDocuments(
    selectedDriver?.principal || null
  );

  const handleViewDocuments = (driver: PersistentUserProfile) => {
    setSelectedDriver(driver);
    setViewingDocuments(true);
  };

  const getVerificationStatusBadge = (status: PersistentUserProfile['documentVerification']) => {
    if (status.__kind__ === 'approved') {
      return <Badge variant="default">Verified</Badge>;
    } else if (status.__kind__ === 'rejected') {
      return <Badge variant="destructive">Rejected</Badge>;
    } else if (status.__kind__ === 'partiallyApproved') {
      return <Badge variant="secondary">Partial</Badge>;
    }
    return <Badge variant="outline">Pending</Badge>;
  };

  const getDocumentStatusBadge = (doc: PersistentDocumentMetadata) => {
    if (doc.status === 'verified') {
      return <Badge variant="default">Verified</Badge>;
    } else if (doc.status === 'rejected') {
      return <Badge variant="destructive">Rejected</Badge>;
    }
    return <Badge variant="secondary">Pending</Badge>;
  };

  const formatRating = (rating: number): string => {
    return rating.toFixed(1);
  };

  return (
    <div className="min-h-screen bg-background p-4 md:p-8">
      <div className="mx-auto max-w-7xl">
        <div className="mb-6 flex items-center gap-4">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate({ to: '/' })}
            className="gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Dashboard
          </Button>
        </div>

        <Card className="admin-theme">
          <CardHeader>
            <CardTitle className="text-2xl">Drivers Management</CardTitle>
            <p className="text-sm text-muted-foreground">
              View and manage all registered drivers
            </p>
          </CardHeader>
          <CardContent className="space-y-4">
            <Alert className="border-blue-600 bg-blue-50">
              <Info className="h-4 w-4 text-blue-600" />
              <AlertDescription className="text-blue-800">
                Document verification status is for tracking purposes only. Drivers can accept rides regardless of their verification status.
              </AlertDescription>
            </Alert>

            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : !drivers || drivers.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                No drivers found
              </div>
            ) : (
              <ScrollArea className="h-[600px] rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Principal</TableHead>
                      <TableHead>Phone</TableHead>
                      <TableHead>Vehicle</TableHead>
                      <TableHead>Rating</TableHead>
                      <TableHead>Earnings</TableHead>
                      <TableHead>Total Rides</TableHead>
                      <TableHead>Verification</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {drivers.map((driver) => (
                      <TableRow key={driver.principal.toString()}>
                        <TableCell className="font-medium">{driver.name}</TableCell>
                        <TableCell className="font-mono text-xs">
                          {truncatePrincipal(driver.principal)}
                        </TableCell>
                        <TableCell>{driver.phoneNumber || 'N/A'}</TableCell>
                        <TableCell className="font-mono">
                          {driver.vehicleNumber || 'N/A'}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <span className="text-yellow-500">★</span>
                            <span>{formatRating(driver.rating)}</span>
                          </div>
                        </TableCell>
                        <TableCell>{formatINR(driver.earnings)}</TableCell>
                        <TableCell>{driver.totalRides.toString()}</TableCell>
                        <TableCell>{getVerificationStatusBadge(driver.documentVerification)}</TableCell>
                        <TableCell className="text-right">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleViewDocuments(driver)}
                          >
                            <Eye className="h-4 w-4 mr-2" />
                            View Docs
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </ScrollArea>
            )}
          </CardContent>
        </Card>

        {/* Documents Dialog */}
        <Dialog open={viewingDocuments} onOpenChange={setViewingDocuments}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                Documents for {selectedDriver?.name}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              {documentsLoading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="h-8 w-8 animate-spin text-primary" />
                </div>
              ) : !driverDocuments || driverDocuments.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  No documents uploaded yet
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {driverDocuments.map((doc) => (
                    <Card key={doc.documentId.toString()}>
                      <CardHeader>
                        <div className="flex items-center justify-between">
                          <CardTitle className="text-base">
                            {doc.documentType}
                          </CardTitle>
                          {getDocumentStatusBadge(doc)}
                        </div>
                      </CardHeader>
                      <CardContent>
                        <img
                          src={`/api/storage/${doc.storageId}`}
                          alt={doc.documentType}
                          className="w-full h-48 object-cover rounded-md cursor-pointer hover:opacity-80 transition-opacity"
                          onClick={() => window.open(`/api/storage/${doc.storageId}`, '_blank')}
                        />
                        <p className="text-xs text-muted-foreground mt-2">
                          Uploaded: {formatDate(doc.uploadDate)}
                        </p>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
