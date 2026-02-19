import { Heart } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="border-t bg-card py-4">
      <div className="container mx-auto px-4 text-center text-sm text-muted-foreground">
        <p className="flex items-center justify-center gap-1">
          © 2025. Built with <Heart className="h-4 w-4 fill-red-500 text-red-500" /> using V Space One
        </p>
      </div>
    </footer>
  );
}
