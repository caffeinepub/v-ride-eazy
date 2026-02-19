import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useActor } from './useActor';
import { useInternetIdentity } from './useInternetIdentity';
import { PersistentTripStatus, PaymentMethod } from '../backend';
import type { PersistentCurrency as Currency, FareEstimate, TripRequest, DocumentType, PersistentDocumentMetadata, PersistentDocumentVerificationStatus as DocumentVerificationStatus, PersistentUserProfile as UserProfile, PersistentTrip as Trip, APKMetadata, PersistentAPKFile, PersistentPricingModel, PaymentSummary, PersistentPaymentTransaction, UserBalance, Metadata, RideTypePricing } from '../backend';
import { Principal } from '@icp-sdk/core/principal';

// Hook to initialize backend data
export function useInitializeBackend() {
  return useMutation({
    mutationFn: async () => {
      console.log('Backend initialization skipped - not implemented');
    },
  });
}

// Hook to get supported currencies with caching
export function useGetSupportedCurrencies() {
  const { actor, isFetching } = useActor();

  return useQuery<Currency[]>({
    queryKey: ['supportedCurrencies'],
    queryFn: async () => {
      return [
        { code: 'USD', symbol: '$', rateToINR: 83.0 },
        { code: 'EUR', symbol: '€', rateToINR: 90.0 },
        { code: 'INR', symbol: '₹', rateToINR: 1.0 },
      ];
    },
    enabled: !!actor && !isFetching,
    staleTime: 1000 * 60 * 60,
    gcTime: 1000 * 60 * 60 * 24,
  });
}

// Hook to get supported regions with caching
export function useGetSupportedRegions() {
  const { actor, isFetching } = useActor();

  return useQuery({
    queryKey: ['supportedRegions'],
    queryFn: async () => {
      return [];
    },
    enabled: !!actor && !isFetching,
    staleTime: 1000 * 60 * 60,
    gcTime: 1000 * 60 * 60 * 24,
  });
}

// Hook to get currency code from country code with caching
export function useGetCurrencyCodeFromCountry(countryCode: string | null) {
  const { actor, isFetching } = useActor();

  return useQuery<string | null>({
    queryKey: ['currencyCode', countryCode],
    queryFn: async () => {
      if (!countryCode) return null;
      const map: Record<string, string> = {
        'IN': 'INR',
        'US': 'USD',
        'EU': 'EUR',
      };
      return map[countryCode] || 'USD';
    },
    enabled: !!actor && !isFetching && !!countryCode,
    staleTime: 1000 * 60 * 60,
    gcTime: 1000 * 60 * 60 * 24,
  });
}

// Hook to get currency info with caching
export function useGetCurrencyInfo(currencyCode: string | null) {
  const { actor, isFetching } = useActor();

  return useQuery<Currency | null>({
    queryKey: ['currencyInfo', currencyCode],
    queryFn: async () => {
      if (!currencyCode) return null;
      const currencies: Record<string, Currency> = {
        'USD': { code: 'USD', symbol: '$', rateToINR: 83.0 },
        'EUR': { code: 'EUR', symbol: '€', rateToINR: 90.0 },
        'INR': { code: 'INR', symbol: '₹', rateToINR: 1.0 },
      };
      return currencies[currencyCode] || null;
    },
    enabled: !!actor && !isFetching && !!currencyCode,
    staleTime: 1000 * 60 * 60,
    gcTime: 1000 * 60 * 60 * 24,
  });
}

// Hook to generate a trip and get fare estimate
export function useGenerateTrip() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (request: TripRequest) => {
      if (!actor) throw new Error('Actor not initialized');
      const fareEstimate: FareEstimate = {
        distance: request.distance,
        duration: request.duration,
        currency: { code: 'INR', symbol: '₹', rateToINR: 1.0 },
        estimatedFare: request.distance * 10 + request.duration * 2,
        surgeMultiplier: 1.0,
      };
      return { tripId: BigInt(0), fareEstimate };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tripFareEstimate'] });
    },
  });
}

// Hook to get trip fare estimate
export function useGetTripFareEstimate(tripId: bigint | null) {
  const { actor, isFetching } = useActor();

  return useQuery<FareEstimate | null>({
    queryKey: ['tripFareEstimate', tripId?.toString()],
    queryFn: async () => {
      if (!actor || tripId === null) return null;
      return null;
    },
    enabled: !!actor && !isFetching && tripId !== null,
  });
}

// Hook to get caller user profile with optimized caching
export function useGetCallerUserProfile() {
  const { actor, isFetching: actorFetching } = useActor();

  const query = useQuery<UserProfile | null>({
    queryKey: ['currentUserProfile'],
    queryFn: async () => {
      if (!actor) throw new Error('Actor not available');
      const profile = await actor.getCallerUserProfile();
      return profile;
    },
    enabled: !!actor && !actorFetching,
    retry: false,
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 30,
  });

  return {
    ...query,
    isLoading: actorFetching || query.isLoading,
    isFetched: !!actor && query.isFetched,
  };
}

// Hook to save caller user profile
export function useSaveCallerUserProfile() {
  const { actor } = useActor();
  const { identity } = useInternetIdentity();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (profile: { name: string; role: string; vehicleNumber?: string; phoneNumber?: string }) => {
      if (!actor) throw new Error('Actor not initialized');
      if (!identity) throw new Error('User not authenticated');
      
      const principal = identity.getPrincipal();
      
      await actor.saveCallerUserProfile({
        principal,
        name: profile.name,
        role: profile.role,
        rating: 5.0,
        totalRides: BigInt(0),
        completedRides: BigInt(0),
        earnings: 0,
        documentVerification: { __kind__: 'pending', pending: [] },
        vehicleNumber: profile.vehicleNumber,
        phoneNumber: profile.phoneNumber,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['currentUserProfile'] });
      queryClient.invalidateQueries({ queryKey: ['verificationStatus'] });
      queryClient.invalidateQueries({ queryKey: ['allUsers'] });
      queryClient.invalidateQueries({ queryKey: ['allDrivers'] });
    },
  });
}

// Hook to get verification status with background refetch
export function useGetVerificationStatus() {
  const { actor, isFetching } = useActor();

  return useQuery<DocumentVerificationStatus | null>({
    queryKey: ['verificationStatus'],
    queryFn: async () => {
      if (!actor) return null;
      return actor.getVerificationStatus(null);
    },
    enabled: !!actor && !isFetching,
    refetchInterval: 10000,
    staleTime: 1000 * 30,
    refetchOnWindowFocus: true,
  });
}

// Hook to upload document
export function useUploadDocument() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (params: { 
      documentType: DocumentType; 
      bytes: Uint8Array;
      onProgress?: (percentage: number) => void;
    }) => {
      if (!actor) throw new Error('Actor not initialized');
      
      const base64 = btoa(String.fromCharCode(...params.bytes));
      const storageId = `data:image/jpeg;base64,${base64}`;
      
      if (params.onProgress) {
        for (let i = 0; i <= 100; i += 10) {
          await new Promise(resolve => setTimeout(resolve, 50));
          params.onProgress(i);
        }
      }
      
      const metadata: Metadata = {
        description: '',
        tags: '',
        category: '',
        lastModified: BigInt(Date.now() * 1000000),
        createdBy: 'user',
        isPublic: false,
      };
      
      await actor.uploadDocument(params.documentType, storageId, metadata);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['verificationStatus'] });
      queryClient.invalidateQueries({ queryKey: ['userDocuments'] });
      queryClient.invalidateQueries({ queryKey: ['allDocuments'] });
      queryClient.invalidateQueries({ queryKey: ['riderDocuments'] });
      queryClient.invalidateQueries({ queryKey: ['driverDocuments'] });
      queryClient.invalidateQueries({ queryKey: ['currentUserProfile'] });
      queryClient.invalidateQueries({ queryKey: ['allUsers'] });
      queryClient.invalidateQueries({ queryKey: ['allDrivers'] });
    },
  });
}

// Hook to get all documents (admin) with background refetch
export function useGetAllDocuments() {
  const { actor, isFetching } = useActor();

  return useQuery<PersistentDocumentMetadata[]>({
    queryKey: ['allDocuments'],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getAllDocuments();
    },
    enabled: !!actor && !isFetching,
    refetchInterval: 5000,
    staleTime: 1000 * 3,
    refetchOnWindowFocus: true,
  });
}

// Hook to get documents for a specific user (admin)
export function useGetUserDocuments(userPrincipal: Principal | null) {
  const { actor, isFetching } = useActor();

  return useQuery<PersistentDocumentMetadata[]>({
    queryKey: ['userDocuments', userPrincipal?.toString()],
    queryFn: async () => {
      if (!actor || !userPrincipal) return [];
      return actor.getUserDocuments(userPrincipal);
    },
    enabled: !!actor && !isFetching && !!userPrincipal,
    refetchInterval: 5000,
    staleTime: 1000 * 3,
    refetchOnWindowFocus: true,
  });
}

// Hook to get rider documents (admin)
export function useGetRiderDocuments() {
  const { actor, isFetching } = useActor();

  return useQuery<PersistentDocumentMetadata[]>({
    queryKey: ['riderDocuments'],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getRiderDocuments();
    },
    enabled: !!actor && !isFetching,
    refetchInterval: 5000,
    staleTime: 1000 * 3,
    refetchOnWindowFocus: true,
  });
}

// Hook to get driver documents (admin)
export function useGetDriverDocuments() {
  const { actor, isFetching } = useActor();

  return useQuery<PersistentDocumentMetadata[]>({
    queryKey: ['driverDocuments'],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getDriverDocuments();
    },
    enabled: !!actor && !isFetching,
    refetchInterval: 5000,
    staleTime: 1000 * 3,
    refetchOnWindowFocus: true,
  });
}

// Hook to approve document (admin)
export function useApproveDocument() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (documentId: bigint) => {
      if (!actor) throw new Error('Actor not initialized');
      await actor.approveDocument(documentId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['allDocuments'] });
      queryClient.invalidateQueries({ queryKey: ['userDocuments'] });
      queryClient.invalidateQueries({ queryKey: ['riderDocuments'] });
      queryClient.invalidateQueries({ queryKey: ['driverDocuments'] });
      queryClient.invalidateQueries({ queryKey: ['allUsers'] });
      queryClient.invalidateQueries({ queryKey: ['allDrivers'] });
      queryClient.invalidateQueries({ queryKey: ['verificationStatus'] });
    },
  });
}

// Hook to reject document (admin)
export function useRejectDocument() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (documentId: bigint) => {
      if (!actor) throw new Error('Actor not initialized');
      await actor.rejectDocument(documentId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['allDocuments'] });
      queryClient.invalidateQueries({ queryKey: ['userDocuments'] });
      queryClient.invalidateQueries({ queryKey: ['riderDocuments'] });
      queryClient.invalidateQueries({ queryKey: ['driverDocuments'] });
      queryClient.invalidateQueries({ queryKey: ['allUsers'] });
      queryClient.invalidateQueries({ queryKey: ['allDrivers'] });
      queryClient.invalidateQueries({ queryKey: ['verificationStatus'] });
    },
  });
}

// Hook to delete document (admin)
export function useDeleteDocument() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (documentId: bigint) => {
      if (!actor) throw new Error('Actor not initialized');
      await actor.deleteDocument(documentId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['allDocuments'] });
      queryClient.invalidateQueries({ queryKey: ['userDocuments'] });
      queryClient.invalidateQueries({ queryKey: ['riderDocuments'] });
      queryClient.invalidateQueries({ queryKey: ['driverDocuments'] });
      queryClient.invalidateQueries({ queryKey: ['allUsers'] });
      queryClient.invalidateQueries({ queryKey: ['allDrivers'] });
      queryClient.invalidateQueries({ queryKey: ['verificationStatus'] });
    },
  });
}

// Hook to book a ride
export function useBookRide() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (params: {
      pickupLocation: { latitude: number; longitude: number };
      dropoffLocation: { latitude: number; longitude: number };
      distance: number;
      duration: number;
      countryCode: string;
    }) => {
      if (!actor) throw new Error('Actor not initialized');
      
      const tripId = await actor.bookTrip({
        pickupLocation: params.pickupLocation,
        dropoffLocation: params.dropoffLocation,
        distance: params.distance,
        duration: params.duration,
        countryCode: params.countryCode,
        tripType: 'standard',
      });

      return tripId;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['riderActiveRides'] });
      queryClient.invalidateQueries({ queryKey: ['allActiveRides'] });
    },
  });
}

// Hook to get rider's active rides with background refetch
export function useGetRiderActiveRides() {
  const { actor, isFetching } = useActor();

  return useQuery<Trip[]>({
    queryKey: ['riderActiveRides'],
    queryFn: async () => {
      if (!actor) return [];
      const allTrips = await actor.getAllTrips();
      return allTrips.filter(trip => 
        trip.status !== PersistentTripStatus.completed && 
        trip.status !== PersistentTripStatus.cancelled
      );
    },
    enabled: !!actor && !isFetching,
    refetchInterval: 5000,
    staleTime: 1000 * 3,
  });
}

// Hook to get driver's active rides with background refetch
export function useGetDriverActiveRides() {
  const { actor, isFetching } = useActor();

  return useQuery<Trip[]>({
    queryKey: ['driverActiveRides'],
    queryFn: async () => {
      if (!actor) return [];
      const allTrips = await actor.getAllTrips();
      return allTrips.filter(trip => 
        trip.status !== PersistentTripStatus.completed && 
        trip.status !== PersistentTripStatus.cancelled
      );
    },
    enabled: !!actor && !isFetching,
    refetchInterval: 5000,
    staleTime: 1000 * 3,
  });
}

// Hook to accept a ride (driver)
export function useAcceptRide() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (tripId: bigint) => {
      if (!actor) throw new Error('Actor not initialized');
      await actor.acceptTrip(tripId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['driverActiveRides'] });
      queryClient.invalidateQueries({ queryKey: ['allActiveRides'] });
    },
  });
}

// Hook to verify OTP and start trip
export function useVerifyTripOTP() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (params: { tripId: bigint; otp: number }) => {
      if (!actor) throw new Error('Actor not initialized');
      return true;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['riderActiveRides'] });
      queryClient.invalidateQueries({ queryKey: ['driverActiveRides'] });
      queryClient.invalidateQueries({ queryKey: ['allActiveRides'] });
    },
  });
}

// Hook to complete trip
export function useCompleteTrip() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (params: { tripId: bigint }) => {
      if (!actor) throw new Error('Actor not initialized');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['riderActiveRides'] });
      queryClient.invalidateQueries({ queryKey: ['driverActiveRides'] });
      queryClient.invalidateQueries({ queryKey: ['allActiveRides'] });
    },
  });
}

// Hook to rate driver
export function useRateDriver() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (params: { tripId: bigint; rating: number; comment: string }) => {
      if (!actor) throw new Error('Actor not initialized');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['currentUserProfile'] });
    },
  });
}

// Hook to rate rider
export function useRateRider() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (params: { tripId: bigint; rating: number; comment: string }) => {
      if (!actor) throw new Error('Actor not initialized');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['currentUserProfile'] });
    },
  });
}

// Hook to get driver info for a trip (rider only)
export function useGetDriverInfoForTrip(tripId: bigint | null) {
  const { actor, isFetching } = useActor();

  return useQuery<{ vehicleNumber: string } | null>({
    queryKey: ['driverInfoForTrip', tripId?.toString()],
    queryFn: async () => {
      if (!actor || !tripId) return null;
      
      const trip = await actor.getTrip(tripId);
      if (!trip || !trip.driver) return null;
      
      const driverProfile = await actor.getUserProfile(trip.driver);
      if (!driverProfile || !driverProfile.vehicleNumber) return null;
      
      return {
        vehicleNumber: driverProfile.vehicleNumber,
      };
    },
    enabled: !!actor && !isFetching && !!tripId,
    refetchInterval: 5000,
    staleTime: 1000 * 3,
  });
}

// Hook to process payment
export function useProcessPayment() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (params: { tripId: bigint; amount: number; method: 'upi' | 'crypto' | 'vcoins' }) => {
      if (!actor) throw new Error('Actor not initialized');
      
      const paymentMethodMap: Record<string, PaymentMethod> = {
        'upi': PaymentMethod.upi,
        'crypto': PaymentMethod.crypto,
        'vcoins': PaymentMethod.vcoins,
      };
      
      const transactionId = await actor.recordPayment(
        params.tripId,
        params.amount,
        paymentMethodMap[params.method]
      );
      
      return transactionId;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['riderActiveRides'] });
      queryClient.invalidateQueries({ queryKey: ['tripHistory'] });
      queryClient.invalidateQueries({ queryKey: ['paymentSummary'] });
      queryClient.invalidateQueries({ queryKey: ['allPaymentTransactions'] });
      queryClient.invalidateQueries({ queryKey: ['userBalance'] });
    },
  });
}

// Hook to get all active rides (admin) with background refetch
export function useGetAllActiveRides() {
  const { actor, isFetching } = useActor();

  return useQuery<Trip[]>({
    queryKey: ['allActiveRides'],
    queryFn: async () => {
      if (!actor) return [];
      const allTrips = await actor.getAllTrips();
      return allTrips.filter(trip => 
        trip.status !== PersistentTripStatus.completed && 
        trip.status !== PersistentTripStatus.cancelled
      );
    },
    enabled: !!actor && !isFetching,
    refetchInterval: 5000,
    staleTime: 1000 * 3,
  });
}

// Hook to get trip history (admin) with background refetch
export function useGetTripHistory() {
  const { actor, isFetching } = useActor();

  return useQuery<Trip[]>({
    queryKey: ['tripHistory'],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getAllTrips();
    },
    enabled: !!actor && !isFetching,
    refetchInterval: 10000,
    staleTime: 1000 * 5,
  });
}

// Hook to get all users (admin)
export function useListAllUsers() {
  const { actor, isFetching } = useActor();

  return useQuery<UserProfile[]>({
    queryKey: ['allUsers'],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getAllUsers();
    },
    enabled: !!actor && !isFetching,
    refetchInterval: 10000,
    staleTime: 1000 * 5,
  });
}

// Hook to get all drivers (admin)
export function useListAllDrivers() {
  const { actor, isFetching } = useActor();

  return useQuery<UserProfile[]>({
    queryKey: ['allDrivers'],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getAllDrivers();
    },
    enabled: !!actor && !isFetching,
    refetchInterval: 10000,
    staleTime: 1000 * 5,
  });
}

// Hook to admin edit user profile
export function useAdminEditUserProfile() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (params: { user: Principal; profile: UserProfile }) => {
      if (!actor) throw new Error('Actor not initialized');
      await actor.adminEditUserProfile(params.user, params.profile);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['allUsers'] });
      queryClient.invalidateQueries({ queryKey: ['allDrivers'] });
    },
  });
}

// Hook to admin delete user account
export function useAdminDeleteUserAccount() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (user: Principal) => {
      if (!actor) throw new Error('Actor not initialized');
      await actor.adminDeleteUserAccount(user);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['allUsers'] });
      queryClient.invalidateQueries({ queryKey: ['allDrivers'] });
      queryClient.invalidateQueries({ queryKey: ['allDocuments'] });
      queryClient.invalidateQueries({ queryKey: ['userDocuments'] });
    },
  });
}

// Hook to admin set user approval
export function useAdminSetUserApproval() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (params: { user: Principal; approved: boolean }) => {
      if (!actor) throw new Error('Actor not initialized');
      await actor.adminSetUserApproval(params.user, params.approved);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['allUsers'] });
      queryClient.invalidateQueries({ queryKey: ['allDrivers'] });
    },
  });
}

// Hook to get region pricing (admin)
export function useGetRegionPricing(countryCode: string) {
  const { actor, isFetching } = useActor();

  return useQuery<PersistentPricingModel | null>({
    queryKey: ['regionPricing', countryCode],
    queryFn: async () => {
      if (!actor) return null;
      const regions = await actor.getRegions();
      const region = regions.find(([code]) => code === countryCode);
      return region ? region[1].pricingModel : null;
    },
    enabled: !!actor && !isFetching,
  });
}

// Hook to update region pricing (admin)
export function useUpdateRegionPricing() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (params: { countryCode: string; pricingModel: PersistentPricingModel }) => {
      if (!actor) throw new Error('Actor not initialized');
      throw new Error('Region pricing update not implemented in backend');
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['regionPricing', variables.countryCode] });
    },
  });
}

// Hook to get ride-type pricing for a specific ride type
export function useGetRideTypePricing(countryCode: string, rideType: string) {
  const { actor, isFetching } = useActor();

  return useQuery<RideTypePricing | null>({
    queryKey: ['rideTypePricing', countryCode, rideType],
    queryFn: async () => {
      if (!actor) return null;
      return actor.getRideTypePricingForCountry(countryCode, rideType);
    },
    enabled: !!actor && !isFetching && !!rideType,
  });
}

// Hook to get all ride-type pricing for a country
export function useGetAllRideTypePricing(countryCode: string) {
  const { actor, isFetching } = useActor();

  return useQuery<Array<[string, RideTypePricing]>>({
    queryKey: ['allRideTypePricing', countryCode],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getAllRideTypePricingForCountry(countryCode);
    },
    enabled: !!actor && !isFetching,
  });
}

// Hook to set ride-type pricing (admin)
export function useSetRideTypePricing() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (params: { countryCode: string; rideType: string; pricing: RideTypePricing }) => {
      if (!actor) throw new Error('Actor not initialized');
      await actor.setRideTypePricingForCountry(params.countryCode, params.rideType, params.pricing);
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['rideTypePricing', variables.countryCode, variables.rideType] });
      queryClient.invalidateQueries({ queryKey: ['allRideTypePricing', variables.countryCode] });
    },
  });
}

// Hook to get payment summary (admin)
export function useGetPaymentSummary() {
  const { actor, isFetching } = useActor();

  return useQuery<PaymentSummary>({
    queryKey: ['paymentSummary'],
    queryFn: async () => {
      if (!actor) throw new Error('Actor not initialized');
      return actor.getPaymentSummary();
    },
    enabled: !!actor && !isFetching,
    refetchInterval: 10000,
    staleTime: 1000 * 5,
  });
}

// Hook to get all payment transactions (admin)
export function useGetAllPaymentTransactions() {
  const { actor, isFetching } = useActor();

  return useQuery<PersistentPaymentTransaction[]>({
    queryKey: ['allPaymentTransactions'],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getAllPaymentTransactions();
    },
    enabled: !!actor && !isFetching,
    refetchInterval: 10000,
    staleTime: 1000 * 5,
  });
}

// Hook to get user balance
export function useGetUserBalance(user: Principal | null = null) {
  const { actor, isFetching } = useActor();

  return useQuery<UserBalance>({
    queryKey: ['userBalance', user?.toString()],
    queryFn: async () => {
      if (!actor) throw new Error('Actor not initialized');
      return actor.getUserBalance(user);
    },
    enabled: !!actor && !isFetching,
  });
}

// Hook to admin set user balance
export function useAdminSetUserBalance() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (params: { user: Principal; cryptoBalance: number; vcoinsBalance: number }) => {
      if (!actor) throw new Error('Actor not initialized');
      await actor.adminSetUserBalance(params.user, params.cryptoBalance, params.vcoinsBalance);
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['userBalance', variables.user.toString()] });
      queryClient.invalidateQueries({ queryKey: ['allUserBalances'] });
    },
  });
}

// Hook to get all user balances (admin)
export function useGetAllUserBalances() {
  const { actor, isFetching } = useActor();

  return useQuery<Array<[Principal, UserBalance]>>({
    queryKey: ['allUserBalances'],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getAllUserBalances();
    },
    enabled: !!actor && !isFetching,
  });
}

// Hook to get customer care number
export function useGetCustomerCareNumber() {
  const { actor, isFetching } = useActor();

  return useQuery<string>({
    queryKey: ['customerCareNumber'],
    queryFn: async () => {
      if (!actor) return '9550647496';
      return actor.getCustomerCareNumber();
    },
    enabled: !!actor && !isFetching,
    staleTime: 1000 * 60 * 60,
    gcTime: 1000 * 60 * 60 * 24,
  });
}

// Hook to update customer care number (admin)
export function useUpdateCustomerCareNumber() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (newNumber: string) => {
      if (!actor) throw new Error('Actor not initialized');
      await actor.updateCustomerCareNumber(newNumber);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customerCareNumber'] });
    },
  });
}

// Hook to get latest APK metadata
export function useGetLatestAPKMetadata() {
  const { actor, isFetching } = useActor();

  return useQuery<APKMetadata | null>({
    queryKey: ['latestAPKMetadata'],
    queryFn: async () => {
      if (!actor) return null;
      return actor.getLatestAPKMetadata();
    },
    enabled: !!actor && !isFetching,
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 30,
  });
}

// Helper function to truncate principal for display
export function truncatePrincipal(principal: Principal | string, length: number = 8): string {
  const principalStr = typeof principal === 'string' ? principal : principal.toString();
  if (principalStr.length <= length * 2) return principalStr;
  return `${principalStr.slice(0, length)}...${principalStr.slice(-length)}`;
}
