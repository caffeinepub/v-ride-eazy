import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Loader2 } from 'lucide-react';
import { SiAndroid } from 'react-icons/si';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { useGetLatestAPKMetadata } from '../hooks/useQueries';
import { toast } from 'sonner';
import { formatDate } from '../utils/adminFormat';

interface APKDownloadButtonProps {
  variant?: 'default' | 'outline' | 'secondary' | 'ghost' | 'link';
  size?: 'default' | 'sm' | 'lg' | 'icon';
  className?: string;
  showLabel?: boolean;
}

export default function APKDownloadButton({ 
  variant = 'default', 
  size = 'default',
  className = '',
  showLabel = true 
}: APKDownloadButtonProps) {
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [showInstructionsDialog, setShowInstructionsDialog] = useState(false);
  const { data: apkMetadata, isLoading } = useGetLatestAPKMetadata();

  const handleDownloadClick = () => {
    if (!apkMetadata) {
      toast.error('APK file not available. Please contact support.');
      return;
    }
    setShowConfirmDialog(true);
  };

  const handleConfirmDownload = () => {
    setShowConfirmDialog(false);
    
    if (!apkMetadata) {
      toast.error('APK file not available');
      return;
    }

    try {
      const link = document.createElement('a');
      link.href = apkMetadata.filePath;
      link.download = `VRideEazy-${apkMetadata.version}.apk`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      toast.success('APK download started!');
      
      setTimeout(() => {
        setShowInstructionsDialog(true);
      }, 1000);
    } catch (error) {
      console.error('Download error:', error);
      toast.error('Failed to download APK. Please try again.');
      setShowInstructionsDialog(true);
    }
  };

  if (isLoading) {
    return (
      <Button variant={variant} size={size} className={className} disabled>
        <Loader2 className="h-5 w-5 animate-spin" />
        {showLabel && <span className="ml-2">Loading...</span>}
      </Button>
    );
  }

  return (
    <>
      <Button 
        variant={variant} 
        size={size} 
        className={className}
        onClick={handleDownloadClick}
        disabled={!apkMetadata}
      >
        <SiAndroid className="h-5 w-5" />
        {showLabel && <span className="ml-2">Download Android APK</span>}
      </Button>

      <AlertDialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <SiAndroid className="h-6 w-6 text-green-600" />
              Download V Ride Eazy APK
            </AlertDialogTitle>
            <AlertDialogDescription className="space-y-3 text-left">
              {apkMetadata && (
                <div className="rounded-lg bg-muted p-4 space-y-2">
                  <div className="flex justify-between">
                    <span className="font-medium">Version:</span>
                    <span>{apkMetadata.version}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-medium">Build Date:</span>
                    <span>{formatDate(apkMetadata.buildDate)}</span>
                  </div>
                </div>
              )}
              <p>
                You are about to download the V Ride Eazy Android application. 
                Make sure you have enabled installation from unknown sources in your device settings.
              </p>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirmDownload}>
              Download APK
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={showInstructionsDialog} onOpenChange={setShowInstructionsDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Installation Instructions</AlertDialogTitle>
            <AlertDialogDescription className="space-y-3 text-left">
              <p className="font-medium">Follow these steps to install the APK:</p>
              <ol className="list-decimal list-inside space-y-2 text-sm">
                <li>Open your device Settings</li>
                <li>Go to Security or Privacy settings</li>
                <li>Enable "Install from Unknown Sources" or "Allow from this source"</li>
                <li>Locate the downloaded APK file in your Downloads folder</li>
                <li>Tap the APK file to begin installation</li>
                <li>Follow the on-screen prompts to complete installation</li>
              </ol>
              <p className="text-xs text-muted-foreground mt-4">
                If you encounter any issues, please contact customer support.
              </p>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction onClick={() => setShowInstructionsDialog(false)}>
              Got it
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
