import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import { useNavigate } from '@tanstack/react-router';
import DocumentVerificationPanel from './DocumentVerificationPanel';

export default function DocumentsVerificationPage() {
  const navigate = useNavigate();

  return (
    <div className="admin-theme min-h-screen bg-background">
      <div className="container mx-auto p-4 lg:p-8 space-y-6">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="sm" onClick={() => navigate({ to: '/' })}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Dashboard
          </Button>
          <div className="space-y-1">
            <h1 className="text-3xl font-bold tracking-tight text-foreground">Document Verification</h1>
            <p className="text-muted-foreground">Review and approve uploaded documents</p>
          </div>
        </div>

        <DocumentVerificationPanel />
      </div>
    </div>
  );
}
