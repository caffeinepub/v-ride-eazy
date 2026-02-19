import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Eye, Edit, CheckCircle, XCircle, Trash2, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { useListAllDrivers, useAdminEditUserProfile, useAdminDeleteUserAccount, useAdminSetUserApproval } from '../hooks/useQueries';
import type { PersistentUserProfile } from '../backend';

export default function DriversListPanel() {
  const { data: drivers, isLoading } = useListAllDrivers();
  const editProfile = useAdminEditUserProfile();
  const deleteAccount = useAdminDeleteUserAccount();
  const setApproval = useAdminSetUserApproval();

  const [viewDriver, setViewDriver] = useState<PersistentUserProfile | null>(null);
  const [editDriver, setEditDriver] = useState<PersistentUserProfile | null>(null);
  const [deleteDriver, setDeleteDriver] = useState<PersistentUserProfile | null>(null);
  const [editedName, setEditedName] = useState('');
  const [editedVehicleNumber, setEditedVehicleNumber] = useState('');
  const [editedContactInfo, setEditedContactInfo] = useState('');

  const handleView = (driver: PersistentUserProfile) => {
    setViewDriver(driver);
  };

  const handleEdit = (driver: PersistentUserProfile) => {
    setEditDriver(driver);
    setEditedName(driver.name);
    setEditedVehicleNumber(driver.vehicleNumber || '');
    setEditedContactInfo(driver.contactInfo || '');
  };

  const handleSaveEdit = async () => {
    if (!editDriver) return;

    try {
      await editProfile.mutateAsync({
        user: editDriver.principal,
        profile: {
          ...editDriver,
          name: editedName,
          vehicleNumber: editedVehicleNumber || undefined,
          contactInfo: editedContactInfo || undefined,
        },
      });
      toast.success('Driver profile updated successfully');
      setEditDriver(null);
    } catch (error: any) {
      toast.error(error.message || 'Failed to update driver profile');
    }
  };

  const handleDelete = (driver: PersistentUserProfile) => {
    setDeleteDriver(driver);
  };

  const handleConfirmDelete = async () => {
    if (!deleteDriver) return;

    try {
      await deleteAccount.mutateAsync(deleteDriver.principal);
      toast.success('Driver account deleted successfully');
      setDeleteDriver(null);
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete driver account');
    }
  };

  const handleApprove = async (driver: PersistentUserProfile) => {
    try {
      await setApproval.mutateAsync({ user: driver.principal, approved: true });
      toast.success('Driver approved successfully');
    } catch (error: any) {
      toast.error(error.message || 'Failed to approve driver');
    }
  };

  const handleReject = async (driver: PersistentUserProfile) => {
    try {
      await setApproval.mutateAsync({ user: driver.principal, approved: false });
      toast.success('Driver rejected successfully');
    } catch (error: any) {
      toast.error(error.message || 'Failed to reject driver');
    }
  };

  const getVerificationBadge = (status: PersistentUserProfile['documentVerification']) => {
    if (status.__kind__ === 'approved') {
      return <Badge variant="default">Approved</Badge>;
    } else if (status.__kind__ === 'rejected') {
      return <Badge variant="destructive">Rejected</Badge>;
    } else if (status.__kind__ === 'partiallyApproved') {
      return <Badge variant="secondary">Partially Approved</Badge>;
    } else {
      return <Badge variant="outline">Pending</Badge>;
    }
  };

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>All Drivers</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : !drivers || drivers.length === 0 ? (
            <div className="py-8 text-center text-muted-foreground">
              No drivers found
            </div>
          ) : (
            <ScrollArea className="h-[500px]">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Principal ID</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Vehicle</TableHead>
                    <TableHead>Verification</TableHead>
                    <TableHead>Rating</TableHead>
                    <TableHead>Completed Rides</TableHead>
                    <TableHead>Earnings (INR)</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {drivers.map((driver) => (
                    <TableRow key={driver.principal.toString()}>
                      <TableCell className="font-mono text-xs">
                        {driver.principal.toString().slice(0, 12)}...
                      </TableCell>
                      <TableCell>{driver.name}</TableCell>
                      <TableCell>{driver.vehicleNumber || 'N/A'}</TableCell>
                      <TableCell>{getVerificationBadge(driver.documentVerification)}</TableCell>
                      <TableCell>{driver.rating.toFixed(1)}</TableCell>
                      <TableCell>{Number(driver.completedRides)}</TableCell>
                      <TableCell>₹{driver.earnings.toFixed(2)}</TableCell>
                      <TableCell>
                        <div className="flex gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleView(driver)}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleEdit(driver)}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          {driver.documentVerification.__kind__ !== 'approved' && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleApprove(driver)}
                              disabled={setApproval.isPending}
                            >
                              <CheckCircle className="h-4 w-4 text-green-600" />
                            </Button>
                          )}
                          {driver.documentVerification.__kind__ !== 'rejected' && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleReject(driver)}
                              disabled={setApproval.isPending}
                            >
                              <XCircle className="h-4 w-4 text-red-600" />
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDelete(driver)}
                          >
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </ScrollArea>
          )}
        </CardContent>
      </Card>

      {/* View Driver Dialog */}
      <Dialog open={!!viewDriver} onOpenChange={() => setViewDriver(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Driver Details</DialogTitle>
            <DialogDescription>View complete driver information</DialogDescription>
          </DialogHeader>
          {viewDriver && (
            <div className="space-y-4">
              <div>
                <Label>Principal ID</Label>
                <p className="text-sm font-mono break-all">{viewDriver.principal.toString()}</p>
              </div>
              <div>
                <Label>Name</Label>
                <p className="text-sm">{viewDriver.name}</p>
              </div>
              <div>
                <Label>Phone Number</Label>
                <p className="text-sm">{viewDriver.phoneNumber || 'N/A'}</p>
              </div>
              <div>
                <Label>Vehicle Number</Label>
                <p className="text-sm">{viewDriver.vehicleNumber || 'N/A'}</p>
              </div>
              <div>
                <Label>Contact Info</Label>
                <p className="text-sm">{viewDriver.contactInfo || 'N/A'}</p>
              </div>
              <div>
                <Label>Rating</Label>
                <p className="text-sm">{viewDriver.rating.toFixed(1)} / 5.0</p>
              </div>
              <div>
                <Label>Total Rides</Label>
                <p className="text-sm">{Number(viewDriver.totalRides)}</p>
              </div>
              <div>
                <Label>Completed Rides</Label>
                <p className="text-sm">{Number(viewDriver.completedRides)}</p>
              </div>
              <div>
                <Label>Earnings</Label>
                <p className="text-sm">₹{viewDriver.earnings.toFixed(2)}</p>
              </div>
              <div>
                <Label>Verification Status</Label>
                <div className="mt-1">{getVerificationBadge(viewDriver.documentVerification)}</div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button onClick={() => setViewDriver(null)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Driver Dialog */}
      <Dialog open={!!editDriver} onOpenChange={() => setEditDriver(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Driver Profile</DialogTitle>
            <DialogDescription>Update driver information</DialogDescription>
          </DialogHeader>
          {editDriver && (
            <div className="space-y-4">
              <div>
                <Label htmlFor="edit-name">Name</Label>
                <Input
                  id="edit-name"
                  value={editedName}
                  onChange={(e) => setEditedName(e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="edit-vehicle">Vehicle Number</Label>
                <Input
                  id="edit-vehicle"
                  value={editedVehicleNumber}
                  onChange={(e) => setEditedVehicleNumber(e.target.value)}
                  placeholder="Required for drivers"
                />
              </div>
              <div>
                <Label htmlFor="edit-contact">Contact Info</Label>
                <Input
                  id="edit-contact"
                  value={editedContactInfo}
                  onChange={(e) => setEditedContactInfo(e.target.value)}
                  placeholder="Phone or email"
                />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditDriver(null)}>
              Cancel
            </Button>
            <Button onClick={handleSaveEdit} disabled={editProfile.isPending}>
              {editProfile.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                'Save Changes'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={!!deleteDriver} onOpenChange={() => setDeleteDriver(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Driver Account</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this driver account? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          {deleteDriver && (
            <div className="space-y-2">
              <p className="text-sm">
                <strong>Name:</strong> {deleteDriver.name}
              </p>
              <p className="text-sm">
                <strong>Vehicle:</strong> {deleteDriver.vehicleNumber || 'N/A'}
              </p>
              <p className="text-sm font-mono break-all">
                <strong>Principal:</strong> {deleteDriver.principal.toString()}
              </p>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteDriver(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleConfirmDelete}
              disabled={deleteAccount.isPending}
            >
              {deleteAccount.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Deleting...
                </>
              ) : (
                'Delete Account'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
