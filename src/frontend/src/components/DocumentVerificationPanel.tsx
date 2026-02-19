import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { CheckCircle, XCircle, Trash2, RefreshCw, Loader2, Info } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { toast } from 'sonner';
import { useGetAllDocuments, useApproveDocument, useRejectDocument, useDeleteDocument, truncatePrincipal } from '../hooks/useQueries';
import type { PersistentDocumentMetadata, DocumentType } from '../backend';

export default function DocumentVerificationPanel() {
  const { data: documents, isLoading, refetch } = useGetAllDocuments();
  const approveDoc = useApproveDocument();
  const rejectDoc = useRejectDocument();
  const deleteDoc = useDeleteDocument();

  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const getDocumentTypeName = (docType: DocumentType) => {
    const typeMap: Record<string, string> = {
      driverLicense: 'Driver License',
      vehicleRegistration: 'Registration Certificate (RC)',
      driverProfilePhoto: 'Profile Photo',
      riderIDProof: 'ID Proof',
      riderProfilePhoto: 'Profile Photo',
    };
    return typeMap[docType] || docType;
  };

  const getRoleFromDocType = (docType: DocumentType): string => {
    if (docType === 'driverLicense' || docType === 'vehicleRegistration' || docType === 'driverProfilePhoto') {
      return 'driver';
    }
    return 'rider';
  };

  const filteredDocuments = documents?.filter((doc) => {
    const roleMatch = roleFilter === 'all' || getRoleFromDocType(doc.documentType) === roleFilter;
    const statusMatch = statusFilter === 'all' || doc.status === statusFilter;
    return roleMatch && statusMatch;
  }) || [];

  const handleApprove = (documentId: bigint) => {
    approveDoc.mutate(documentId, {
      onSuccess: () => {
        toast.success('Document approved successfully');
        refetch();
      },
      onError: () => {
        toast.error('Failed to approve document');
      },
    });
  };

  const handleReject = (documentId: bigint) => {
    rejectDoc.mutate(documentId, {
      onSuccess: () => {
        toast.success('Document rejected');
        refetch();
      },
      onError: () => {
        toast.error('Failed to reject document');
      },
    });
  };

  const handleDelete = (documentId: bigint) => {
    if (confirm('Are you sure you want to delete this document?')) {
      deleteDoc.mutate(documentId, {
        onSuccess: () => {
          toast.success('Document deleted successfully');
          refetch();
        },
        onError: () => {
          toast.error('Failed to delete document');
        },
      });
    }
  };

  const getStatusBadge = (status: string) => {
    const statusConfig: Record<string, { variant: 'default' | 'secondary' | 'destructive' | 'outline', label: string }> = {
      pending: { variant: 'secondary', label: 'Pending' },
      verified: { variant: 'default', label: 'Verified' },
      rejected: { variant: 'destructive', label: 'Rejected' },
    };
    const config = statusConfig[status] || statusConfig.pending;
    return <Badge variant={config.variant}>{config.label}</Badge>;
  };

  return (
    <Card className="admin-theme">
      <CardHeader>
        <div className="flex items-start justify-between">
          <div>
            <CardTitle className="text-2xl">Document Verification</CardTitle>
            <p className="text-sm text-muted-foreground mt-1">
              Review and manage uploaded documents
            </p>
          </div>
          <Button
            onClick={() => refetch()}
            variant="outline"
            size="sm"
            disabled={isLoading}
          >
            {isLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <RefreshCw className="h-4 w-4" />
            )}
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <Alert className="border-blue-600 bg-blue-50">
          <Info className="h-4 w-4 text-blue-600" />
          <AlertDescription className="text-blue-800">
            Document verification is for admin tracking purposes only. Users can book and accept rides regardless of their document verification status.
          </AlertDescription>
        </Alert>

        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1">
            <Select value={roleFilter} onValueChange={setRoleFilter}>
              <SelectTrigger>
                <SelectValue placeholder="Filter by role" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Roles</SelectItem>
                <SelectItem value="rider">Riders</SelectItem>
                <SelectItem value="driver">Drivers</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex-1">
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger>
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="verified">Verified</SelectItem>
                <SelectItem value="rejected">Rejected</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : filteredDocuments.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            No documents found matching the selected filters
          </div>
        ) : (
          <ScrollArea className="h-[600px] rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>User</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Document Type</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Upload Date</TableHead>
                  <TableHead>Preview</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredDocuments.map((doc) => (
                  <TableRow key={doc.documentId.toString()}>
                    <TableCell className="font-mono text-xs">
                      {truncatePrincipal(doc.user.toString())}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">
                        {getRoleFromDocType(doc.documentType)}
                      </Badge>
                    </TableCell>
                    <TableCell>{getDocumentTypeName(doc.documentType)}</TableCell>
                    <TableCell>{getStatusBadge(doc.status)}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {new Date(Number(doc.uploadDate) / 1000000).toLocaleDateString()}
                    </TableCell>
                    <TableCell>
                      <img
                        src={`/api/storage/${doc.storageId}`}
                        alt="Document preview"
                        className="h-12 w-12 rounded object-cover cursor-pointer hover:scale-150 transition-transform"
                        onClick={() => window.open(`/api/storage/${doc.storageId}`, '_blank')}
                      />
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        {doc.status === 'pending' && (
                          <>
                            <Button
                              size="sm"
                              variant="default"
                              onClick={() => handleApprove(doc.documentId)}
                              disabled={approveDoc.isPending}
                            >
                              <CheckCircle className="h-4 w-4" />
                            </Button>
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={() => handleReject(doc.documentId)}
                              disabled={rejectDoc.isPending}
                            >
                              <XCircle className="h-4 w-4" />
                            </Button>
                          </>
                        )}
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleDelete(doc.documentId)}
                          disabled={deleteDoc.isPending}
                        >
                          <Trash2 className="h-4 w-4" />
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
  );
}
