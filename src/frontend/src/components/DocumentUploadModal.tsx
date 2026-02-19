import { useState } from 'react';
import { FileText, Upload, Loader2, CheckCircle2, AlertCircle, X } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useUploadDocument } from '../hooks/useQueries';
import { DocumentType } from '../backend';
import { toast } from 'sonner';

interface DocumentUploadModalProps {
  userRole: string;
  onClose?: () => void;
}

interface DocumentSide {
  file: File | null;
  preview: string | null;
  uploading: boolean;
  uploaded: boolean;
  progress: number;
}

interface DocumentUpload {
  type: DocumentType;
  label: string;
  requiresBothSides: boolean;
  front: DocumentSide;
  back: DocumentSide;
}

export default function DocumentUploadModal({ userRole, onClose }: DocumentUploadModalProps) {
  const uploadDocument = useUploadDocument();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isOpen, setIsOpen] = useState(true);
  const [hasSubmitted, setHasSubmitted] = useState(false);

  const getRequiredDocuments = (): DocumentUpload[] => {
    if (userRole === 'rider') {
      return [
        {
          type: DocumentType.riderIDProof,
          label: 'Government-Issued Photo ID (Driving License, Voter ID, or Aadhaar Card)',
          requiresBothSides: true,
          front: { file: null, preview: null, uploading: false, uploaded: false, progress: 0 },
          back: { file: null, preview: null, uploading: false, uploaded: false, progress: 0 },
        },
      ];
    } else if (userRole === 'driver') {
      return [
        {
          type: DocumentType.driverLicense,
          label: 'Government Photo ID',
          requiresBothSides: true,
          front: { file: null, preview: null, uploading: false, uploaded: false, progress: 0 },
          back: { file: null, preview: null, uploading: false, uploaded: false, progress: 0 },
        },
        {
          type: DocumentType.vehicleRegistration,
          label: 'Registration Certificate',
          requiresBothSides: true,
          front: { file: null, preview: null, uploading: false, uploaded: false, progress: 0 },
          back: { file: null, preview: null, uploading: false, uploaded: false, progress: 0 },
        },
        {
          type: DocumentType.driverProfilePhoto,
          label: 'Permit',
          requiresBothSides: true,
          front: { file: null, preview: null, uploading: false, uploaded: false, progress: 0 },
          back: { file: null, preview: null, uploading: false, uploaded: false, progress: 0 },
        },
        {
          type: DocumentType.riderIDProof,
          label: 'Insurance',
          requiresBothSides: true,
          front: { file: null, preview: null, uploading: false, uploaded: false, progress: 0 },
          back: { file: null, preview: null, uploading: false, uploaded: false, progress: 0 },
        },
        {
          type: DocumentType.riderProfilePhoto,
          label: 'Fitness Certificate',
          requiresBothSides: true,
          front: { file: null, preview: null, uploading: false, uploaded: false, progress: 0 },
          back: { file: null, preview: null, uploading: false, uploaded: false, progress: 0 },
        },
      ];
    }
    return [];
  };

  const [documents, setDocuments] = useState<DocumentUpload[]>(getRequiredDocuments());

  const handleFileSelect = (docIndex: number, side: 'front' | 'back', file: File) => {
    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file');
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      setDocuments((prev) => {
        const updated = [...prev];
        updated[docIndex] = {
          ...updated[docIndex],
          [side]: {
            ...updated[docIndex][side],
            file,
            preview: e.target?.result as string,
          },
        };
        return updated;
      });
    };
    reader.readAsDataURL(file);
  };

  const handleUpload = async (docIndex: number, side: 'front' | 'back') => {
    const doc = documents[docIndex];
    const sideData = doc[side];
    
    if (!sideData.file) return;

    setDocuments((prev) => {
      const updated = [...prev];
      updated[docIndex] = {
        ...updated[docIndex],
        [side]: { ...updated[docIndex][side], uploading: true, progress: 0 },
      };
      return updated;
    });

    try {
      const arrayBuffer = await sideData.file.arrayBuffer();
      const bytes = new Uint8Array(arrayBuffer);
      
      await uploadDocument.mutateAsync({
        documentType: doc.type,
        bytes,
        onProgress: (percentage) => {
          setDocuments((prev) => {
            const updated = [...prev];
            updated[docIndex] = {
              ...updated[docIndex],
              [side]: { ...updated[docIndex][side], progress: percentage },
            };
            return updated;
          });
        },
      });

      setDocuments((prev) => {
        const updated = [...prev];
        updated[docIndex] = {
          ...updated[docIndex],
          [side]: { ...updated[docIndex][side], uploading: false, uploaded: true, progress: 100 },
        };
        return updated;
      });

      toast.success(`${doc.label} (${side}) uploaded successfully`);
    } catch (error) {
      console.error('Upload error:', error);
      setDocuments((prev) => {
        const updated = [...prev];
        updated[docIndex] = {
          ...updated[docIndex],
          [side]: { ...updated[docIndex][side], uploading: false, progress: 0 },
        };
        return updated;
      });
      toast.error(`Failed to upload ${doc.label} (${side})`);
    }
  };

  const allUploaded = documents.every((doc) => 
    doc.front.uploaded && doc.back.uploaded
  );

  const handleSubmit = async () => {
    if (!allUploaded) {
      toast.error('Please upload all required documents before submitting');
      return;
    }

    if (hasSubmitted) {
      return;
    }

    setIsSubmitting(true);
    setHasSubmitted(true);
    
    try {
      // Brief delay for submission processing
      await new Promise(resolve => setTimeout(resolve, 500));
      
      // Show success feedback
      toast.success('Documents submitted successfully! Your documents are now pending admin verification.');
      
      // Wait for toast to be visible
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Close the modal and notify parent
      setIsOpen(false);
      if (onClose) {
        onClose();
      }
    } catch (error) {
      console.error('Submission error:', error);
      toast.error('Failed to submit documents. Please try again.');
      setHasSubmitted(false);
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    if (isSubmitting || hasSubmitted) {
      return;
    }
    setIsOpen(false);
    if (onClose) {
      onClose();
    }
  };

  const handleOpenChange = (open: boolean) => {
    if (!open && !isSubmitting && !hasSubmitted) {
      handleClose();
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <button
          onClick={handleClose}
          disabled={isSubmitting || hasSubmitted}
          className="absolute right-4 top-4 rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 z-50"
          aria-label="Close"
        >
          <X className="h-4 w-4" />
          <span className="sr-only">Close</span>
        </button>
        
        <DialogHeader>
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-primary to-accent">
            <FileText className="h-6 w-6 text-primary-foreground" />
          </div>
          <DialogTitle className="text-center text-xl">Upload Required Documents</DialogTitle>
          <DialogDescription className="text-center">
            Please upload both front and back images for each document. All documents will be reviewed by our admin team.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {documents.map((doc, docIndex) => (
            <div key={`${doc.type}-${docIndex}`} className="space-y-4 rounded-lg border p-4">
              <div className="flex items-center justify-between">
                <Label className="text-base font-semibold">{doc.label}</Label>
                {doc.front.uploaded && doc.back.uploaded && (
                  <CheckCircle2 className="h-5 w-5 text-green-600" />
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Front Side */}
                <div className="space-y-3">
                  <Label className="text-sm font-medium text-muted-foreground">Front Side</Label>
                  
                  {doc.front.preview && (
                    <div className="relative h-40 w-full overflow-hidden rounded-md border">
                      <img
                        src={doc.front.preview}
                        alt={`${doc.label} - Front`}
                        className="h-full w-full object-cover"
                      />
                    </div>
                  )}

                  <div className="flex items-center gap-2">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleFileSelect(docIndex, 'front', file);
                      }}
                      disabled={doc.front.uploading || doc.front.uploaded}
                      className="hidden"
                      id={`file-${docIndex}-front`}
                    />
                    <Label
                      htmlFor={`file-${docIndex}-front`}
                      className={`flex-1 cursor-pointer rounded-md border-2 border-dashed p-4 text-center transition-colors hover:border-primary ${
                        doc.front.uploading || doc.front.uploaded ? 'cursor-not-allowed opacity-50' : ''
                      }`}
                    >
                      <Upload className="mx-auto mb-2 h-6 w-6 text-muted-foreground" />
                      <span className="text-sm text-muted-foreground">
                        {doc.front.file ? doc.front.file.name : 'Click to select front'}
                      </span>
                    </Label>
                  </div>

                  {doc.front.file && !doc.front.uploaded && (
                    <Button
                      onClick={() => handleUpload(docIndex, 'front')}
                      disabled={doc.front.uploading}
                      className="w-full"
                      size="sm"
                    >
                      {doc.front.uploading ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Uploading...
                        </>
                      ) : (
                        'Upload Front'
                      )}
                    </Button>
                  )}

                  {doc.front.uploading && (
                    <div className="space-y-2">
                      <Progress value={doc.front.progress} />
                      <p className="text-center text-xs text-muted-foreground">
                        {doc.front.progress}% uploaded
                      </p>
                    </div>
                  )}
                </div>

                {/* Back Side */}
                <div className="space-y-3">
                  <Label className="text-sm font-medium text-muted-foreground">Back Side</Label>
                  
                  {doc.back.preview && (
                    <div className="relative h-40 w-full overflow-hidden rounded-md border">
                      <img
                        src={doc.back.preview}
                        alt={`${doc.label} - Back`}
                        className="h-full w-full object-cover"
                      />
                    </div>
                  )}

                  <div className="flex items-center gap-2">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleFileSelect(docIndex, 'back', file);
                      }}
                      disabled={doc.back.uploading || doc.back.uploaded}
                      className="hidden"
                      id={`file-${docIndex}-back`}
                    />
                    <Label
                      htmlFor={`file-${docIndex}-back`}
                      className={`flex-1 cursor-pointer rounded-md border-2 border-dashed p-4 text-center transition-colors hover:border-primary ${
                        doc.back.uploading || doc.back.uploaded ? 'cursor-not-allowed opacity-50' : ''
                      }`}
                    >
                      <Upload className="mx-auto mb-2 h-6 w-6 text-muted-foreground" />
                      <span className="text-sm text-muted-foreground">
                        {doc.back.file ? doc.back.file.name : 'Click to select back'}
                      </span>
                    </Label>
                  </div>

                  {doc.back.file && !doc.back.uploaded && (
                    <Button
                      onClick={() => handleUpload(docIndex, 'back')}
                      disabled={doc.back.uploading}
                      className="w-full"
                      size="sm"
                    >
                      {doc.back.uploading ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Uploading...
                        </>
                      ) : (
                        'Upload Back'
                      )}
                    </Button>
                  )}

                  {doc.back.uploading && (
                    <div className="space-y-2">
                      <Progress value={doc.back.progress} />
                      <p className="text-center text-xs text-muted-foreground">
                        {doc.back.progress}% uploaded
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>

        {allUploaded && !hasSubmitted && (
          <Alert className="border-green-600 bg-green-50">
            <CheckCircle2 className="h-4 w-4 text-green-600" />
            <AlertDescription className="text-green-800">
              All documents uploaded successfully! Click Submit to finalize your submission.
            </AlertDescription>
          </Alert>
        )}

        {!allUploaded && !hasSubmitted && (
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              Please upload both front and back images for all required documents to proceed.
            </AlertDescription>
          </Alert>
        )}

        <DialogFooter className="flex gap-2 sm:gap-2">
          <Button
            onClick={handleClose}
            variant="outline"
            disabled={isSubmitting || hasSubmitted}
            className="flex-1"
            size="lg"
          >
            Close
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={!allUploaded || isSubmitting || hasSubmitted}
            className="flex-1"
            size="lg"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Submitting...
              </>
            ) : (
              <>
                <CheckCircle2 className="mr-2 h-4 w-4" />
                Submit Documents
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
