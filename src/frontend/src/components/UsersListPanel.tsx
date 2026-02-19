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
import { useListAllUsers, useAdminEditUserProfile, useAdminDeleteUserAccount, useAdminSetUserApproval } from '../hooks/useQueries';
import type { PersistentUserProfile } from '../backend';

export default function UsersListPanel() {
  const { data: users, isLoading } = useListAllUsers();
  const editProfile = useAdminEditUserProfile();
  const deleteAccount = useAdminDeleteUserAccount();
  const setApproval = useAdminSetUserApproval();

  const [viewUser, setViewUser] = useState<PersistentUserProfile | null>(null);
  const [editUser, setEditUser] = useState<PersistentUserProfile | null>(null);
  const [deleteUser, setDeleteUser] = useState<PersistentUserProfile | null>(null);
  const [editedName, setEditedName] = useState('');
  const [editedVehicleNumber, setEditedVehicleNumber] = useState('');
  const [editedContactInfo, setEditedContactInfo] = useState('');

  const handleView = (user: PersistentUserProfile) => {
    setViewUser(user);
  };

  const handleEdit = (user: PersistentUserProfile) => {
    setEditUser(user);
    setEditedName(user.name);
    setEditedVehicleNumber(user.vehicleNumber || '');
    setEditedContactInfo(user.contactInfo || '');
  };

  const handleSaveEdit = async () => {
    if (!editUser) return;

    try {
      await editProfile.mutateAsync({
        user: editUser.principal,
        profile: {
          ...editUser,
          name: editedName,
          vehicleNumber: editedVehicleNumber || undefined,
          contactInfo: editedContactInfo || undefined,
        },
      });
      toast.success('User profile updated successfully');
      setEditUser(null);
    } catch (error: any) {
      toast.error(error.message || 'Failed to update user profile');
    }
  };

  const handleDelete = (user: PersistentUserProfile) => {
    setDeleteUser(user);
  };

  const handleConfirmDelete = async () => {
    if (!deleteUser) return;

    try {
      await deleteAccount.mutateAsync(deleteUser.principal);
      toast.success('User account deleted successfully');
      setDeleteUser(null);
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete user account');
    }
  };

  const handleApprove = async (user: PersistentUserProfile) => {
    try {
      await setApproval.mutateAsync({ user: user.principal, approved: true });
      toast.success('User approved successfully');
    } catch (error: any) {
      toast.error(error.message || 'Failed to approve user');
    }
  };

  const handleReject = async (user: PersistentUserProfile) => {
    try {
      await setApproval.mutateAsync({ user: user.principal, approved: false });
      toast.success('User rejected successfully');
    } catch (error: any) {
      toast.error(error.message || 'Failed to reject user');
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
          <CardTitle>All Users</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : !users || users.length === 0 ? (
            <div className="py-8 text-center text-muted-foreground">
              No users found
            </div>
          ) : (
            <ScrollArea className="h-[500px]">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Principal ID</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>Verification</TableHead>
                    <TableHead>Rating</TableHead>
                    <TableHead>Total Rides</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {users.map((user) => (
                    <TableRow key={user.principal.toString()}>
                      <TableCell className="font-mono text-xs">
                        {user.principal.toString().slice(0, 12)}...
                      </TableCell>
                      <TableCell>{user.name}</TableCell>
                      <TableCell>
                        <Badge variant="secondary">{user.role}</Badge>
                      </TableCell>
                      <TableCell>{getVerificationBadge(user.documentVerification)}</TableCell>
                      <TableCell>{user.rating.toFixed(1)}</TableCell>
                      <TableCell>{Number(user.totalRides)}</TableCell>
                      <TableCell>
                        <div className="flex gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleView(user)}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleEdit(user)}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          {user.documentVerification.__kind__ !== 'approved' && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleApprove(user)}
                              disabled={setApproval.isPending}
                            >
                              <CheckCircle className="h-4 w-4 text-green-600" />
                            </Button>
                          )}
                          {user.documentVerification.__kind__ !== 'rejected' && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleReject(user)}
                              disabled={setApproval.isPending}
                            >
                              <XCircle className="h-4 w-4 text-red-600" />
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDelete(user)}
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

      {/* View User Dialog */}
      <Dialog open={!!viewUser} onOpenChange={() => setViewUser(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>User Details</DialogTitle>
            <DialogDescription>View complete user information</DialogDescription>
          </DialogHeader>
          {viewUser && (
            <div className="space-y-4">
              <div>
                <Label>Principal ID</Label>
                <p className="text-sm font-mono break-all">{viewUser.principal.toString()}</p>
              </div>
              <div>
                <Label>Name</Label>
                <p className="text-sm">{viewUser.name}</p>
              </div>
              <div>
                <Label>Role</Label>
                <p className="text-sm">{viewUser.role}</p>
              </div>
              <div>
                <Label>Phone Number</Label>
                <p className="text-sm">{viewUser.phoneNumber || 'N/A'}</p>
              </div>
              <div>
                <Label>Vehicle Number</Label>
                <p className="text-sm">{viewUser.vehicleNumber || 'N/A'}</p>
              </div>
              <div>
                <Label>Contact Info</Label>
                <p className="text-sm">{viewUser.contactInfo || 'N/A'}</p>
              </div>
              <div>
                <Label>Rating</Label>
                <p className="text-sm">{viewUser.rating.toFixed(1)} / 5.0</p>
              </div>
              <div>
                <Label>Total Rides</Label>
                <p className="text-sm">{Number(viewUser.totalRides)}</p>
              </div>
              <div>
                <Label>Completed Rides</Label>
                <p className="text-sm">{Number(viewUser.completedRides)}</p>
              </div>
              <div>
                <Label>Earnings</Label>
                <p className="text-sm">₹{viewUser.earnings.toFixed(2)}</p>
              </div>
              <div>
                <Label>Verification Status</Label>
                <div className="mt-1">{getVerificationBadge(viewUser.documentVerification)}</div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button onClick={() => setViewUser(null)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit User Dialog */}
      <Dialog open={!!editUser} onOpenChange={() => setEditUser(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit User Profile</DialogTitle>
            <DialogDescription>Update user information</DialogDescription>
          </DialogHeader>
          {editUser && (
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
                  placeholder="Optional"
                />
              </div>
              <div>
                <Label htmlFor="edit-contact">Contact Info</Label>
                <Input
                  id="edit-contact"
                  value={editedContactInfo}
                  onChange={(e) => setEditedContactInfo(e.target.value)}
                  placeholder="Optional"
                />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditUser(null)}>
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
      <Dialog open={!!deleteUser} onOpenChange={() => setDeleteUser(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete User Account</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this user account? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          {deleteUser && (
            <div className="space-y-2">
              <p className="text-sm">
                <strong>Name:</strong> {deleteUser.name}
              </p>
              <p className="text-sm">
                <strong>Role:</strong> {deleteUser.role}
              </p>
              <p className="text-sm font-mono break-all">
                <strong>Principal:</strong> {deleteUser.principal.toString()}
              </p>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteUser(null)}>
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
