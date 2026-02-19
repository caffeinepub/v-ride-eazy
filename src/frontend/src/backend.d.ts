import type { Principal } from "@icp-sdk/core/principal";
export interface Some<T> {
    __kind__: "Some";
    value: T;
}
export interface None {
    __kind__: "None";
}
export type Option<T> = Some<T> | None;
export interface Location {
    latitude: number;
    longitude: number;
}
export type Time = bigint;
export interface PersistentTrip {
    id: bigint;
    otp?: number;
    startTime: Time;
    status: PersistentTripStatus;
    dropoffLocation: Location;
    endTime?: Time;
    assignmentTime?: Time;
    fare: number;
    estimate: FareEstimate;
    rating: number;
    driver?: Principal;
    rider: Principal;
    pickupLocation: Location;
}
export interface TripRequest {
    duration: number;
    tripType: string;
    dropoffLocation: Location;
    distance: number;
    countryCode: string;
    pickupLocation: Location;
}
export interface PaymentSummary {
    vcoinsTransactions: bigint;
    completedAmount: number;
    upiTransactions: bigint;
    totalRevenue: number;
    cryptoTransactions: bigint;
    pendingAmount: number;
    totalTransactions: bigint;
}
export type PersistentDocumentVerificationStatus = {
    __kind__: "pending";
    pending: Array<DocumentType>;
} | {
    __kind__: "partiallyApproved";
    partiallyApproved: Array<DocumentType>;
} | {
    __kind__: "approved";
    approved: null;
} | {
    __kind__: "rejected";
    rejected: null;
};
export interface APKMetadata {
    filePath: string;
    version: string;
    checksum: string;
    buildDate: Time;
}
export interface PersistentUserProfile {
    completedRides: bigint;
    principal: Principal;
    contactInfo?: string;
    vehicleNumber?: string;
    name: string;
    role: string;
    earnings: number;
    documentVerification: DocumentVerificationStatus;
    rating: number;
    phoneNumber?: string;
    totalRides: bigint;
}
export interface UserBalance {
    vcoinsBalance: number;
    cryptoBalance: number;
}
export type DocumentVerificationStatus = {
    __kind__: "pending";
    pending: Array<DocumentType>;
} | {
    __kind__: "partiallyApproved";
    partiallyApproved: Array<DocumentType>;
} | {
    __kind__: "approved";
    approved: null;
} | {
    __kind__: "rejected";
    rejected: null;
};
export interface RideTypePricing {
    costPerMinute: number;
    surgeMultiplier: number;
    costPerKm: number;
    baseFare: number;
}
export interface PersistentPaymentTransaction {
    status: PaymentStatus;
    paymentMethod: PaymentMethod;
    tripId: bigint;
    user: Principal;
    currency: string;
    timestamp: Time;
    conversionRate?: number;
    amount: number;
    transactionId: bigint;
}
export interface PersistentPricingModel {
    costPerMinute: number;
    surgeMultiplier: number;
    costPerKm: number;
    baseFare: number;
}
export interface UserApprovalInfo {
    status: ApprovalStatus;
    principal: Principal;
}
export interface PersistentDocumentMetadata {
    status: PersistentDocumentStatus;
    documentType: DocumentType;
    metadata: Metadata;
    user: Principal;
    storageId: string;
    approvalStatus: PersistentApprovalStatus;
    documentId: bigint;
    isNew: boolean;
    uploadDate: Time;
}
export interface PersistentCurrency {
    code: string;
    rateToINR: number;
    symbol: string;
}
export interface PersistentAPKFile {
    active: boolean;
    apkId: bigint;
    fileName: string;
    filePath: string;
    fileSize?: bigint;
    version: string;
    checksum: string;
    uploadDate: Time;
    buildDate: Time;
    uploadedBy: Principal;
}
export interface Metadata {
    createdBy: string;
    tags: string;
    description: string;
    lastModified: Time;
    category: string;
    isPublic: boolean;
}
export interface PersistentRegion {
    countryCode: string;
    currency: PersistentCurrency;
    pricingModel: PersistentPricingModel;
}
export interface FareEstimate {
    duration: number;
    surgeMultiplier: number;
    distance: number;
    currency: PersistentCurrency;
    estimatedFare: number;
}
export type PersistentApprovalStatus = {
    __kind__: "pending";
    pending: null;
} | {
    __kind__: "partiallyApproved";
    partiallyApproved: Array<DocumentType>;
} | {
    __kind__: "approved";
    approved: null;
} | {
    __kind__: "rejected";
    rejected: null;
};
export enum ApprovalStatus {
    pending = "pending",
    approved = "approved",
    rejected = "rejected"
}
export enum DocumentType {
    riderProfilePhoto = "riderProfilePhoto",
    driverLicense = "driverLicense",
    riderIDProof = "riderIDProof",
    vehicleRegistration = "vehicleRegistration",
    driverProfilePhoto = "driverProfilePhoto"
}
export enum PaymentMethod {
    upi = "upi",
    vcoins = "vcoins",
    crypto = "crypto"
}
export enum PaymentStatus {
    pending = "pending",
    completed = "completed",
    refunded = "refunded",
    failed = "failed"
}
export enum PersistentDocumentStatus {
    verified = "verified",
    pending = "pending",
    rejected = "rejected"
}
export enum PersistentTripStatus {
    requested = "requested",
    cancelled = "cancelled",
    expired = "expired",
    started = "started",
    completed = "completed",
    accepted = "accepted"
}
export enum UserRole {
    admin = "admin",
    user = "user",
    guest = "guest"
}
export interface backendInterface {
    acceptTrip(tripId: bigint): Promise<void>;
    adminDeleteUserAccount(user: Principal): Promise<void>;
    adminEditUserProfile(user: Principal, profile: PersistentUserProfile): Promise<void>;
    adminSetUserApproval(user: Principal, approved: boolean): Promise<void>;
    adminSetUserBalance(user: Principal, cryptoBalance: number, vcoinsBalance: number): Promise<void>;
    approveDocument(documentId: bigint): Promise<void>;
    assignCallerUserRole(user: Principal, role: UserRole): Promise<void>;
    /**
     * / Trip Management
     */
    bookTrip(request: TripRequest): Promise<bigint>;
    deleteDocument(documentId: bigint): Promise<void>;
    deleteRideTypePricing(countryCode: string, rideType: string): Promise<void>;
    getAPKFile(apkId: bigint): Promise<PersistentAPKFile | null>;
    /**
     * / APK Download Management
     */
    getAllAPKFiles(): Promise<Array<PersistentAPKFile>>;
    getAllDocuments(): Promise<Array<PersistentDocumentMetadata>>;
    getAllDrivers(): Promise<Array<PersistentUserProfile>>;
    getAllPaymentTransactions(): Promise<Array<PersistentPaymentTransaction>>;
    getAllRideTypePricingForCountry(countryCode: string): Promise<Array<[string, RideTypePricing]>>;
    getAllTrips(): Promise<Array<PersistentTrip>>;
    getAllUserBalances(): Promise<Array<[Principal, UserBalance]>>;
    getAllUsers(): Promise<Array<PersistentUserProfile>>;
    /**
     * / User Profile Management ///
     */
    getCallerUserProfile(): Promise<PersistentUserProfile | null>;
    getCallerUserRole(): Promise<UserRole>;
    /**
     * / Customer Care Configuration
     */
    getCustomerCareNumber(): Promise<string>;
    getDocument(documentId: bigint): Promise<Metadata>;
    getDriverDocuments(): Promise<Array<PersistentDocumentMetadata>>;
    getLatestAPKMetadata(): Promise<APKMetadata | null>;
    getPaymentSummary(): Promise<PaymentSummary>;
    getRegions(): Promise<Array<[string, PersistentRegion]>>;
    /**
     * / Rate Management      ///
     */
    getRideTypePricingForCountry(countryCode: string, rideType: string): Promise<RideTypePricing | null>;
    getRiderDocuments(): Promise<Array<PersistentDocumentMetadata>>;
    getTrip(tripId: bigint): Promise<PersistentTrip | null>;
    /**
     * / User Balance Management
     */
    getUserBalance(user: Principal | null): Promise<UserBalance>;
    getUserDocuments(user: Principal): Promise<Array<PersistentDocumentMetadata>>;
    getUserPaymentTransactions(user: Principal): Promise<Array<PersistentPaymentTransaction>>;
    getUserProfile(user: Principal): Promise<PersistentUserProfile | null>;
    getVerificationStatus(user: Principal | null): Promise<PersistentDocumentVerificationStatus>;
    isCallerAdmin(): Promise<boolean>;
    /**
     * / Approval and Role Management
     */
    isCallerApproved(): Promise<boolean>;
    listApprovals(): Promise<Array<UserApprovalInfo>>;
    /**
     * / Payment Options
     */
    recordPayment(tripId: bigint, amount: number, paymentMethod: PaymentMethod): Promise<bigint>;
    rejectDocument(documentId: bigint): Promise<void>;
    requestApproval(): Promise<void>;
    saveCallerUserProfile(profile: PersistentUserProfile): Promise<void>;
    setApproval(user: Principal, status: ApprovalStatus): Promise<void>;
    setRideTypePricingForCountry(countryCode: string, rideType: string, pricing: RideTypePricing): Promise<void>;
    updateCustomerCareNumber(newNumber: string): Promise<void>;
    updateDocument(documentId: bigint, metadata: Metadata): Promise<void>;
    uploadAPKFile(fileName: string, version: string, filePath: string, checksum: string, fileSize: bigint | null): Promise<void>;
    uploadDocument(documentType: DocumentType, storageId: string, metadata: Metadata): Promise<void>;
}
