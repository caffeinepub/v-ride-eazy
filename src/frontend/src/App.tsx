import { useEffect, useState, lazy, Suspense } from 'react';
import { RouterProvider, createRouter, createRootRoute, createRoute, Outlet, useRouterState } from '@tanstack/react-router';
import { Toaster } from '@/components/ui/sonner';
import Header from './components/Header';
import Footer from './components/Footer';
import { useInternetIdentity } from './hooks/useInternetIdentity';
import { useGetCallerUserProfile, useGetVerificationStatus } from './hooks/useQueries';
import { Loader2 } from 'lucide-react';

// Lazy load heavy components
const LoginPage = lazy(() => import('./components/LoginPage'));
const RiderView = lazy(() => import('./components/RiderView'));
const DriverView = lazy(() => import('./components/DriverView'));
const AdminView = lazy(() => import('./components/AdminView'));
const ProfileSetupModal = lazy(() => import('./components/ProfileSetupModal'));
const DocumentUploadModal = lazy(() => import('./components/DocumentUploadModal'));
const DriversListPage = lazy(() => import('./components/DriversListPage'));
const RidersListPage = lazy(() => import('./components/RidersListPage'));
const DocumentsVerificationPage = lazy(() => import('./components/DocumentsVerificationPage'));
const RateManagementPage = lazy(() => import('./components/RateManagementPage'));
const PaymentOptionsPage = lazy(() => import('./components/PaymentOptionsPage'));

// Lightweight loading screen component
function LoadingScreen() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-primary/10 via-background to-accent/10">
      <div className="flex flex-col items-center gap-4">
        <div className="relative">
          <div className="h-16 w-16 animate-spin rounded-full border-4 border-primary/30 border-t-primary"></div>
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="h-8 w-8 rounded-full bg-primary/20"></div>
          </div>
        </div>
        <div className="text-center">
          <h2 className="text-xl font-semibold text-foreground">V Ride Eazy</h2>
          <p className="text-sm text-muted-foreground">Loading your ride experience...</p>
        </div>
      </div>
    </div>
  );
}

// Skeleton loader for content
function ContentSkeleton() {
  return (
    <div className="flex flex-1 items-center justify-center p-4">
      <div className="w-full max-w-md space-y-4">
        <div className="h-12 w-full animate-pulse rounded-lg bg-muted"></div>
        <div className="h-32 w-full animate-pulse rounded-lg bg-muted"></div>
        <div className="h-12 w-full animate-pulse rounded-lg bg-muted"></div>
      </div>
    </div>
  );
}

function Layout() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Header />
      <main className="flex flex-1 flex-col">
        <Suspense fallback={<ContentSkeleton />}>
          <Outlet />
        </Suspense>
      </main>
      <Footer />
      <Toaster />
    </div>
  );
}

function RootComponent() {
  const { identity, isInitializing } = useInternetIdentity();
  const { data: userProfile, isLoading: profileLoading, isFetched: profileFetched } = useGetCallerUserProfile();
  const { data: verificationStatus, isLoading: verificationLoading } = useGetVerificationStatus();
  const [showProfileSetup, setShowProfileSetup] = useState(false);
  const [showDocumentUpload, setShowDocumentUpload] = useState(false);
  const [documentUploadDismissed, setDocumentUploadDismissed] = useState(false);
  const routerState = useRouterState();

  const isAuthenticated = !!identity;
  const currentPath = routerState.location.pathname;

  useEffect(() => {
    if (isAuthenticated && !profileLoading && profileFetched) {
      if (userProfile === null) {
        setShowProfileSetup(true);
        setShowDocumentUpload(false);
        setDocumentUploadDismissed(false);
      } else {
        setShowProfileSetup(false);
        
        // Only show document upload if not already dismissed in this session
        const needsDocumentUpload = Boolean(
          !documentUploadDismissed &&
          userProfile &&
          (userProfile.role === 'rider' || userProfile.role === 'driver') &&
          verificationStatus?.__kind__ === 'pending' &&
          !verificationLoading
        );
        
        setShowDocumentUpload(needsDocumentUpload);
      }
    }
  }, [isAuthenticated, userProfile, profileLoading, profileFetched, verificationStatus, verificationLoading, documentUploadDismissed]);

  const handleDocumentUploadClose = () => {
    setShowDocumentUpload(false);
    setDocumentUploadDismissed(true);
  };

  if (isInitializing || (isAuthenticated && profileLoading)) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <Suspense fallback={<LoadingScreen />}>
        <LoginPage 
          onContinueAsGuest={() => {
            console.log('Guest mode not implemented');
          }}
          onPhoneLoginSuccess={() => {
            console.log('Phone login success');
          }}
        />
      </Suspense>
    );
  }

  if (showProfileSetup) {
    return (
      <Suspense fallback={<ContentSkeleton />}>
        <ProfileSetupModal />
      </Suspense>
    );
  }

  if (showDocumentUpload && userProfile) {
    return (
      <Suspense fallback={<ContentSkeleton />}>
        <DocumentUploadModal userRole={userProfile.role} onClose={handleDocumentUploadClose} />
      </Suspense>
    );
  }

  if (!userProfile) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const role = userProfile.role.toLowerCase();

  // For admin routes, let the router handle the specific page
  if (role === 'admin' && (
    currentPath === '/admin/drivers' || 
    currentPath === '/admin/riders' || 
    currentPath === '/admin/documents' ||
    currentPath === '/admin/rates' ||
    currentPath === '/admin/payments'
  )) {
    return <Outlet />;
  }

  // Default role-based views with lazy loading
  if (role === 'admin') {
    return (
      <Suspense fallback={<ContentSkeleton />}>
        <AdminView />
      </Suspense>
    );
  } else if (role === 'driver') {
    return (
      <Suspense fallback={<ContentSkeleton />}>
        <DriverView />
      </Suspense>
    );
  } else {
    return (
      <Suspense fallback={<ContentSkeleton />}>
        <RiderView />
      </Suspense>
    );
  }
}

const rootRoute = createRootRoute({
  component: Layout,
});

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  component: RootComponent,
});

const driversListRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/admin/drivers',
  component: () => (
    <Suspense fallback={<ContentSkeleton />}>
      <DriversListPage />
    </Suspense>
  ),
});

const ridersListRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/admin/riders',
  component: () => (
    <Suspense fallback={<ContentSkeleton />}>
      <RidersListPage />
    </Suspense>
  ),
});

const documentsVerificationRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/admin/documents',
  component: () => (
    <Suspense fallback={<ContentSkeleton />}>
      <DocumentsVerificationPage />
    </Suspense>
  ),
});

const rateManagementRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/admin/rates',
  component: () => (
    <Suspense fallback={<ContentSkeleton />}>
      <RateManagementPage />
    </Suspense>
  ),
});

const paymentOptionsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/admin/payments',
  component: () => (
    <Suspense fallback={<ContentSkeleton />}>
      <PaymentOptionsPage />
    </Suspense>
  ),
});

const routeTree = rootRoute.addChildren([
  indexRoute, 
  driversListRoute, 
  ridersListRoute, 
  documentsVerificationRoute,
  rateManagementRoute,
  paymentOptionsRoute
]);

const router = createRouter({ routeTree });

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}

export default function App() {
  return <RouterProvider router={router} />;
}
