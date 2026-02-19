import Map "mo:core/Map";
import Iter "mo:core/Iter";
import Nat "mo:core/Nat";
import Text "mo:core/Text";
import List "mo:core/List";
import Principal "mo:core/Principal";
import Runtime "mo:core/Runtime";
import Time "mo:core/Time";
import Float "mo:core/Float";
import Nat32 "mo:core/Nat32";
import Int "mo:core/Int";
import OutCall "http-outcalls/outcall";
import AccessControl "authorization/access-control";
import UserApproval "user-approval/approval";
import MixinStorage "blob-storage/Mixin";
import MixinAuthorization "authorization/MixinAuthorization";

actor {
  public type PersistentCurrency = {
    code : Text;
    symbol : Text;
    rateToINR : Float;
  };

  public type PersistentPricingModel = {
    baseFare : Float;
    costPerKm : Float;
    costPerMinute : Float;
    surgeMultiplier : Float;
  };

  public type PersistentRegion = {
    countryCode : Text;
    currency : PersistentCurrency;
    pricingModel : PersistentPricingModel;
  };

  public type PersistentUserProfile = {
    principal : Principal;
    name : Text;
    role : Text;
    rating : Float;
    totalRides : Nat;
    completedRides : Nat;
    earnings : Float;
    documentVerification : DocumentVerificationStatus;
    phoneNumber : ?Text;
    vehicleNumber : ?Text;
    contactInfo : ?Text;
  };

  public type PersistentTrip = {
    id : Nat;
    pickupLocation : Location;
    dropoffLocation : Location;
    estimate : FareEstimate;
    rider : Principal;
    driver : ?Principal;
    status : PersistentTripStatus;
    otp : ?Nat32;
    startTime : Time.Time;
    endTime : ?Time.Time;
    fare : Float;
    rating : Float;
    assignmentTime : ?Time.Time;
  };

  public type PersistentDocumentMetadata = {
    documentId : Nat;
    user : Principal;
    documentType : DocumentType;
    status : PersistentDocumentStatus;
    storageId : Text;
    uploadDate : Time.Time;
    approvalStatus : PersistentApprovalStatus;
    isNew : Bool;
    metadata : Metadata;
  };

  public type PersistentApprovalStatus = {
    #approved;
    #pending;
    #rejected;
    #partiallyApproved : [DocumentType];
  };

  public type PersistentTripStatus = {
    #requested;
    #accepted;
    #started;
    #completed;
    #cancelled;
    #expired;
  };

  public type PersistentDocumentVerificationStatus = {
    #pending : [DocumentType];
    #approved;
    #rejected;
    #partiallyApproved : [DocumentType];
  };

  public type DocumentType = {
    #riderIDProof;
    #riderProfilePhoto;
    #driverLicense;
    #vehicleRegistration;
    #driverProfilePhoto;
  };

  public type PersistentDocumentStatus = {
    #pending;
    #verified;
    #rejected;
  };

  public type PersistentOTP = {
    code : Nat32;
    phoneNumber : Text;
    expiresAt : Time.Time;
    used : Bool;
  };

  public type DriverLocation = {
    driver : Principal;
    location : Location;
    available : Bool;
    lastUpdate : Time.Time;
  };

  public type DocumentVerificationStatus = PersistentDocumentVerificationStatus;

  public type PersistentPaymentTransaction = {
    transactionId : Nat;
    tripId : Nat;
    user : Principal;
    amount : Float;
    currency : Text;
    paymentMethod : PaymentMethod;
    status : PaymentStatus;
    timestamp : Time.Time;
    conversionRate : ?Float;
  };

  public type PaymentMethod = {
    #upi;
    #crypto;
    #vcoins;
  };

  public type PaymentStatus = {
    #pending;
    #completed;
    #failed;
    #refunded;
  };

  public type RideTypePricing = {
    baseFare : Float;
    costPerKm : Float;
    costPerMinute : Float;
    surgeMultiplier : Float;
  };

  public type Region = PersistentRegion;
  public type FareEstimate = {
    distance : Float;
    duration : Float;
    currency : PersistentCurrency;
    estimatedFare : Float;
    surgeMultiplier : Float;
  };

  public type TripRequest = {
    pickupLocation : Location;
    dropoffLocation : Location;
    countryCode : Text;
    distance : Float;
    duration : Float;
    tripType : Text;
  };

  public type Location = {
    latitude : Float;
    longitude : Float;
  };

  public type APKMetadata = {
    version : Text;
    buildDate : Time.Time;
    filePath : Text;
    checksum : Text;
  };

  public type Metadata = {
    description : Text;
    tags : Text;
    category : Text;
    lastModified : Time.Time;
    createdBy : Text;
    isPublic : Bool;
  };

  public type PersistentAPKFile = {
    apkId : Nat;
    fileName : Text;
    version : Text;
    buildDate : Time.Time;
    filePath : Text;
    checksum : Text;
    active : Bool;
    uploadedBy : Principal;
    uploadDate : Time.Time;
    fileSize : ?Nat;
  };

  public type PaymentSummary = {
    totalTransactions : Nat;
    totalRevenue : Float;
    upiTransactions : Nat;
    cryptoTransactions : Nat;
    vcoinsTransactions : Nat;
    pendingAmount : Float;
    completedAmount : Float;
  };

  public type UserBalance = {
    cryptoBalance : Float;
    vcoinsBalance : Float;
  };

  /////////////////////////
  /// Utility Functions ///
  /////////////////////////

  func getUserDocumentRequirements(role : Text) : [DocumentType] {
    switch (role) {
      case ("rider") { [#riderIDProof, #riderProfilePhoto] };
      case ("driver") { [#driverLicense, #vehicleRegistration, #driverProfilePhoto] };
      case (_) { [] };
    };
  };

  func isDocumentTypeValidForRole(documentType : DocumentType, role : Text) : Bool {
    switch (role) {
      case ("rider") {
        documentType == #riderIDProof or documentType == #riderProfilePhoto;
      };
      case ("driver") {
        documentType == #driverLicense or documentType == #vehicleRegistration or documentType == #driverProfilePhoto;
      };
      case (_) { false };
    };
  };

  func updateDocumentVerificationStatus(user : Principal) : PersistentDocumentVerificationStatus {
    let userProfile = switch (userProfiles.get(user)) {
      case (null) { Runtime.trap("User profile not found") };
      case (?profile) { profile };
    };

    let userDocs = uploadedDocuments.values().toArray().filter(func(doc : PersistentDocumentMetadata) : Bool { doc.user == user });

    let requiredDocs = getUserDocumentRequirements(userProfile.role);

    var allApproved = true;
    var pendingDocs : [DocumentType] = [];
    var hasRejected = false;

    for (reqDoc in requiredDocs.vals()) {
      var found = false;
      var isApproved = false;

      for (doc in userDocs.vals()) {
        if (doc.documentType == reqDoc) {
          found := true;
          if (doc.status == #verified) {
            isApproved := true;
          } else if (doc.status == #rejected) {
            hasRejected := true;
          };
        };
      };

      if (not found or not isApproved) {
        allApproved := false;
        pendingDocs := pendingDocs.concat([reqDoc]);
      };
    };

    if (allApproved) {
      #approved;
    } else if (hasRejected) {
      #rejected;
    } else if (pendingDocs.size() > 0 and pendingDocs.size() < requiredDocs.size()) {
      #partiallyApproved(pendingDocs);
    } else {
      #pending(pendingDocs);
    };
  };

  func findNearbyDrivers(location : Location, radiusKm : Float) : [Principal] {
    let now = Time.now();
    let maxAge = 300_000_000_000;

    driverLocations.values().toArray()
      .filter(func(dl : DriverLocation) : Bool {
        dl.available and 
        (now - dl.lastUpdate) < maxAge
      })
      .map(func(dl : DriverLocation) : Principal { dl.driver });
  };

  let rideTypePricing = Map.empty<Text, Map.Map<Text, RideTypePricing>>();

  func getRideTypePricing(countryCode : Text, rideType : Text) : ?RideTypePricing {
    switch (rideTypePricing.get(countryCode)) {
      case (null) { null };
      case (?countryPrices) { countryPrices.get(rideType) };
    };
  };

  func setRideTypePricing(countryCode : Text, rideType : Text, pricing : RideTypePricing) {
    let countryPrices = switch (rideTypePricing.get(countryCode)) {
      case (null) { Map.empty<Text, RideTypePricing>() };
      case (?existing) { existing };
    };
    countryPrices.add(rideType, pricing);
    rideTypePricing.add(countryCode, countryPrices);
  };

  func calculateFare(region : Region, distance : Float, duration : Float, tripType : Text) : FareEstimate {
    let pricing : RideTypePricing = switch (getRideTypePricing(region.countryCode, tripType)) {
      case (?rideTypePricing) { rideTypePricing };
      case (null) {
        {
          baseFare = region.pricingModel.baseFare;
          costPerKm = region.pricingModel.costPerKm;
          costPerMinute = region.pricingModel.costPerMinute;
          surgeMultiplier = region.pricingModel.surgeMultiplier;
        };
      };
    };

    let baseFare = pricing.baseFare;
    let costPerKm = pricing.costPerKm;
    let costPerMinute = pricing.costPerMinute;
    let surgeMultiplier = pricing.surgeMultiplier;

    let distanceCost = costPerKm * distance;
    let timeCost = costPerMinute * duration;

    {
      distance;
      duration;
      currency = region.currency;
      estimatedFare = (baseFare + distanceCost + timeCost) * surgeMultiplier;
      surgeMultiplier;
    };
  };

  /////////////////////////////
  /// Document Management ///
  /////////////////////////////

  let currencies = Map.empty<Text, PersistentCurrency>();
  let regions = Map.empty<Text, PersistentRegion>();
  let trips = Map.empty<Nat, PersistentTrip>();
  let userProfiles = Map.empty<Principal, PersistentUserProfile>();
  let otps = Map.empty<Nat32, PersistentOTP>();
  let documentVerificationStatus = Map.empty<Principal, PersistentDocumentVerificationStatus>();
  var uploadedDocuments = Map.empty<Nat, PersistentDocumentMetadata>();
  let driverLocations = Map.empty<Principal, DriverLocation>();
  let apkFiles = Map.empty<Nat, PersistentAPKFile>();
  let paymentTransactions = Map.empty<Nat, PersistentPaymentTransaction>();
  let userBalances = Map.empty<Principal, UserBalance>();

  var nextTripId : Nat = 1_000_000_000;
  var nextMediaId : Nat = 1_000_000_000;
  var nextDocumentId : Nat = 1_000_000_000;
  var nextApkId : Nat = 1_000_000_000;
  var nextTransactionId : Nat = 1_000_000_000;

  let accessControlState = AccessControl.initState();
  let approvalState = UserApproval.initState(accessControlState);

  include MixinStorage();
  include MixinAuthorization(accessControlState);

  var customerCareNumber : Text = "9550647496";

  public shared ({ caller }) func uploadDocument(documentType : DocumentType, storageId : Text, metadata : Metadata) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only authenticated users can upload documents");
    };

    let userProfile = switch (userProfiles.get(caller)) {
      case (null) { Runtime.trap("User profile not found. Please create a profile first.") };
      case (?profile) { profile };
    };

    if (not isDocumentTypeValidForRole(documentType, userProfile.role)) {
      Runtime.trap("Unauthorized: Document type not valid for your role");
    };

    let documentId = nextDocumentId;
    nextDocumentId += 1;

    let newDocument = {
      documentId;
      user = caller;
      documentType;
      status = if (documentType == #riderProfilePhoto or documentType == #driverProfilePhoto) { #verified } else { #pending };
      storageId;
      uploadDate = Time.now();
      approvalStatus = #pending;
      isNew = true;
      metadata;
    };

    uploadedDocuments.add(documentId, newDocument);
  };

  public shared ({ caller }) func updateDocument(documentId : Nat, metadata : Metadata) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only authenticated users can update documents");
    };

    switch (uploadedDocuments.get(documentId)) {
      case (?existing) {
        if (existing.user != caller) {
          Runtime.trap("Unauthorized: Only the document owner can update the document");
        };

        let updatedDocument = {
          existing with metadata = metadata;
        };
        uploadedDocuments.add(documentId, updatedDocument);
      };
      case (null) {
        Runtime.trap("Document not found");
      };
    };
  };

  public query ({ caller }) func getDocument(documentId : Nat) : async Metadata {
    switch (uploadedDocuments.get(documentId)) {
      case (?document) {
        if (document.user != caller and not AccessControl.isAdmin(accessControlState, caller)) {
          Runtime.trap("Unauthorized: Can only view your own documents");
        };
        document.metadata;
      };
      case (null) {
        Runtime.trap("Document not found");
      };
    };
  };

  public query ({ caller }) func getVerificationStatus(user : ?Principal) : async PersistentDocumentVerificationStatus {
    let target = switch (user) {
      case (null) { caller };
      case (?u) {
        if (caller != u and not AccessControl.isAdmin(accessControlState, caller)) {
          Runtime.trap("Unauthorized: Can only view your own verification status");
        };
        u;
      };
    };
    verifyDocumentStatus(target);
  };

  func verifyDocumentStatus(user : Principal) : PersistentDocumentVerificationStatus {
    let updatedStatus = updateDocumentVerificationStatus(user);
    documentVerificationStatus.add(user, updatedStatus);
    updatedStatus;
  };

  public query ({ caller }) func getAllDocuments() : async [PersistentDocumentMetadata] {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Only admins can view all documents");
    };
    uploadedDocuments.values().toArray();
  };

  public query ({ caller }) func getUserDocuments(user : Principal) : async [PersistentDocumentMetadata] {
    if (caller != user and not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Can only view your own documents");
    };
    uploadedDocuments.values().toArray().filter(func(doc : PersistentDocumentMetadata) : Bool { doc.user == user });
  };

  public query ({ caller }) func getRiderDocuments() : async [PersistentDocumentMetadata] {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Only admins can retrieve documents");
    };
    uploadedDocuments.values().toArray().filter(func(doc : PersistentDocumentMetadata) : Bool {
      doc.documentType == #riderIDProof or doc.documentType == #riderProfilePhoto
    });
  };

  public query ({ caller }) func getDriverDocuments() : async [PersistentDocumentMetadata] {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Only admins can retrieve driver documents");
    };
    uploadedDocuments.values().toArray().filter(func(doc : PersistentDocumentMetadata) : Bool {
      doc.documentType == #driverLicense or doc.documentType == #vehicleRegistration or doc.documentType == #driverProfilePhoto
    });
  };

  public shared ({ caller }) func approveDocument(documentId : Nat) : async () {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Only admins can approve documents");
    };

    let document = switch (uploadedDocuments.get(documentId)) {
      case (null) { Runtime.trap("Document not found") };
      case (?doc) { doc };
    };

    let updatedDocument = {
      document with 
      status = #verified;
      approvalStatus = #approved;
      isNew = false;
    };

    uploadedDocuments.add(documentId, updatedDocument);
    
    ignore verifyDocumentStatus(document.user);
  };

  public shared ({ caller }) func rejectDocument(documentId : Nat) : async () {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Only admins can reject documents");
    };

    let document = switch (uploadedDocuments.get(documentId)) {
      case (null) { Runtime.trap("Document not found") };
      case (?doc) { doc };
    };

    let updatedDocument = {
      document with 
      status = #rejected;
      approvalStatus = #rejected;
      isNew = false;
    };

    uploadedDocuments.add(documentId, updatedDocument);
    
    ignore verifyDocumentStatus(document.user);
  };

  public shared ({ caller }) func deleteDocument(documentId : Nat) : async () {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Only admins can delete documents");
    };

    let document = switch (uploadedDocuments.get(documentId)) {
      case (null) { Runtime.trap("Document not found") };
      case (?doc) { doc };
    };

    uploadedDocuments.remove(documentId);
    
    ignore verifyDocumentStatus(document.user);
  };

  /////////////////////////////
  /// User Profile Management ///
  /////////////////////////////

  public query ({ caller }) func getCallerUserProfile() : async ?PersistentUserProfile {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only authenticated users can access profiles");
    };
    userProfiles.get(caller);
  };

  public query ({ caller }) func getUserProfile(user : Principal) : async ?PersistentUserProfile {
    if (caller != user and not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Can only view your own profile");
    };
    userProfiles.get(user);
  };

  public shared ({ caller }) func saveCallerUserProfile(profile : PersistentUserProfile) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only authenticated users can save profiles");
    };
    userProfiles.add(caller, profile);
  };

  public query ({ caller }) func getAllUsers() : async [PersistentUserProfile] {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Only admins can view all users");
    };
    userProfiles.values().toArray();
  };

  public query ({ caller }) func getAllDrivers() : async [PersistentUserProfile] {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Only admins can view all drivers");
    };
    userProfiles.values().toArray().filter(func(profile) { profile.role == "driver" });
  };

  public shared ({ caller }) func adminEditUserProfile(user : Principal, profile : PersistentUserProfile) : async () {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Only admins can edit user profiles");
    };
    userProfiles.add(user, profile);
  };

  public shared ({ caller }) func adminDeleteUserAccount(user : Principal) : async () {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Only admins can delete user accounts");
    };
    
    userProfiles.remove(user);
    
    let userDocs = uploadedDocuments.values().toArray().filter(func(doc : PersistentDocumentMetadata) : Bool { doc.user == user });
    for (doc in userDocs.vals()) {
      uploadedDocuments.remove(doc.documentId);
    };
    
    documentVerificationStatus.remove(user);
    userBalances.remove(user);
  };

  public shared ({ caller }) func adminSetUserApproval(user : Principal, approved : Bool) : async () {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Only admins can set user approval");
    };

    let userProfile = switch (userProfiles.get(user)) {
      case (null) { Runtime.trap("User profile not found") };
      case (?profile) { profile };
    };

    let newStatus : PersistentDocumentVerificationStatus = if (approved) {
      #approved;
    } else {
      #rejected;
    };

    let updatedProfile = {
      userProfile with documentVerification = newStatus;
    };

    userProfiles.add(user, updatedProfile);
    documentVerificationStatus.add(user, newStatus);
  };

  ///////////////////
  /// Trip Management
  ///////////////////
  public shared ({ caller }) func bookTrip(request : TripRequest) : async Nat {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only authenticated users can book trips");
    };

    let userProfile = switch (userProfiles.get(caller)) {
      case (null) { Runtime.trap("User profile not found") };
      case (?profile) { profile };
    };

    if (userProfile.role != "rider") {
      Runtime.trap("Unauthorized: Only riders can book trips");
    };

    let region = switch (regions.get(request.countryCode)) {
      case (null) { Runtime.trap("Invalid country code") };
      case (?r) { r };
    };

    let estimate = calculateFare(region, request.distance, request.duration, request.tripType);

    let tripId = nextTripId;
    nextTripId += 1;

    let nearbyDrivers = findNearbyDrivers(request.pickupLocation, 5.0);

    let newTrip : PersistentTrip = {
      id = tripId;
      pickupLocation = request.pickupLocation;
      dropoffLocation = request.dropoffLocation;
      estimate;
      rider = caller;
      driver = null;
      status = #requested;
      otp = null;
      startTime = Time.now();
      endTime = null;
      fare = estimate.estimatedFare;
      rating = 0.0;
      assignmentTime = null;
    };
    trips.add(tripId, newTrip);

    if (nearbyDrivers.size() > 0) {
      let assignedDriver = nearbyDrivers[0];
      let updatedTrip = { 
        newTrip with 
        driver = ?assignedDriver; 
        status = #accepted;
        assignmentTime = ?Time.now();
      };
      trips.add(tripId, updatedTrip);
    };

    tripId;
  };

  public shared ({ caller }) func acceptTrip(tripId : Nat) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only authenticated users can accept trips");
    };

    let userProfile = switch (userProfiles.get(caller)) {
      case (null) { Runtime.trap("User profile not found") };
      case (?profile) { profile };
    };

    if (userProfile.role != "driver") {
      Runtime.trap("Unauthorized: Only drivers can accept trips");
    };

    let trip = switch (trips.get(tripId)) {
      case (null) { Runtime.trap("Trip not found") };
      case (?t) { t };
    };

    if (trip.status != #requested) {
      Runtime.trap("Trip is not available for acceptance");
    };

    let updatedTrip = {
      trip with 
      driver = ?caller;
      status = #accepted;
      assignmentTime = ?Time.now();
    };

    trips.add(tripId, updatedTrip);
  };

  public query ({ caller }) func getTrip(tripId : Nat) : async ?PersistentTrip {
    let trip = switch (trips.get(tripId)) {
      case (null) { return null };
      case (?t) { t };
    };

    if (trip.rider == caller) {
      return ?trip;
    };

    switch (trip.driver) {
      case (?driver) {
        if (driver == caller) {
          return ?trip;
        };
      };
      case (null) {};
    };

    if (AccessControl.isAdmin(accessControlState, caller)) {
      return ?trip;
    };

    Runtime.trap("Unauthorized: Can only view your own trips");
  };

  public query ({ caller }) func getAllTrips() : async [PersistentTrip] {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Only admins can view all trips");
    };
    trips.values().toArray();
  };

  /////////////////////////////
  /// Rate Management      ///
  /////////////////////////////
  public query ({ caller }) func getRideTypePricingForCountry(countryCode : Text, rideType : Text) : async ?RideTypePricing {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only authenticated users can view pricing");
    };
    getRideTypePricing(countryCode, rideType);
  };

  public query ({ caller }) func getAllRideTypePricingForCountry(countryCode : Text) : async [(Text, RideTypePricing)] {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Only admins can view all pricing configuration");
    };
    switch (rideTypePricing.get(countryCode)) {
      case (null) { [] };
      case (?countryPrices) { countryPrices.toArray() };
    };
  };

  public shared ({ caller }) func setRideTypePricingForCountry(countryCode : Text, rideType : Text, pricing : RideTypePricing) : async () {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Only admins can set ride-type pricing");
    };
    setRideTypePricing(countryCode, rideType, pricing);
  };

  public shared ({ caller }) func deleteRideTypePricing(countryCode : Text, rideType : Text) : async () {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Only admins can delete ride-type pricing");
    };
    switch (rideTypePricing.get(countryCode)) {
      case (null) {};
      case (?countryPrices) {
        countryPrices.remove(rideType);
      };
    };
  };

  public query ({ caller }) func getRegions() : async [(Text, PersistentRegion)] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only authenticated users can view regions");
    };
    regions.toArray();
  };

  /////////////////////////////
  /// Payment Options
  /////////////////////////////
  public shared ({ caller }) func recordPayment(tripId : Nat, amount : Float, paymentMethod : PaymentMethod) : async Nat {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only authenticated users can record payments");
    };

    let trip = switch (trips.get(tripId)) {
      case (null) { Runtime.trap("Trip not found") };
      case (?t) { t };
    };

    if (trip.rider != caller) {
      Runtime.trap("Unauthorized: Can only record payment for your own trips");
    };

    let transactionId = nextTransactionId;
    nextTransactionId += 1;

    let transaction : PersistentPaymentTransaction = {
      transactionId;
      tripId;
      user = caller;
      amount;
      currency = "INR";
      paymentMethod;
      status = #completed;
      timestamp = Time.now();
      conversionRate = null;
    };

    paymentTransactions.add(transactionId, transaction);
    transactionId;
  };

  public query ({ caller }) func getPaymentSummary() : async PaymentSummary {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Only admins can view payment summary");
    };

    let allTransactions = paymentTransactions.values().toArray();
    
    var totalRevenue : Float = 0.0;
    var upiCount : Nat = 0;
    var cryptoCount : Nat = 0;
    var vcoinsCount : Nat = 0;
    var pendingAmount : Float = 0.0;
    var completedAmount : Float = 0.0;

    for (tx in allTransactions.vals()) {
      totalRevenue += tx.amount;
      
      switch (tx.paymentMethod) {
        case (#upi) { upiCount += 1 };
        case (#crypto) { cryptoCount += 1 };
        case (#vcoins) { vcoinsCount += 1 };
      };

      switch (tx.status) {
        case (#pending) { pendingAmount += tx.amount };
        case (#completed) { completedAmount += tx.amount };
        case (_) {};
      };
    };

    {
      totalTransactions = allTransactions.size();
      totalRevenue;
      upiTransactions = upiCount;
      cryptoTransactions = cryptoCount;
      vcoinsTransactions = vcoinsCount;
      pendingAmount;
      completedAmount;
    };
  };

  public query ({ caller }) func getAllPaymentTransactions() : async [PersistentPaymentTransaction] {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Only admins can view all payment transactions");
    };
    paymentTransactions.values().toArray();
  };

  public query ({ caller }) func getUserPaymentTransactions(user : Principal) : async [PersistentPaymentTransaction] {
    if (caller != user and not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Can only view your own payment transactions");
    };
    
    paymentTransactions.values().toArray().filter(func(tx : PersistentPaymentTransaction) : Bool {
      tx.user == user
    });
  };

  /////////////////////////////
  /// User Balance Management
  /////////////////////////////
  public query ({ caller }) func getUserBalance(user : ?Principal) : async UserBalance {
    let target = switch (user) {
      case (null) { caller };
      case (?u) {
        if (caller != u and not AccessControl.isAdmin(accessControlState, caller)) {
          Runtime.trap("Unauthorized: Can only view your own balance");
        };
        u;
      };
    };

    switch (userBalances.get(target)) {
      case (?balance) { balance };
      case (null) { { cryptoBalance = 0.0; vcoinsBalance = 0.0 } };
    };
  };

  public shared ({ caller }) func adminSetUserBalance(user : Principal, cryptoBalance : Float, vcoinsBalance : Float) : async () {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Only admins can set user balances");
    };

    let balance : UserBalance = {
      cryptoBalance;
      vcoinsBalance;
    };

    userBalances.add(user, balance);
  };

  public query ({ caller }) func getAllUserBalances() : async [(Principal, UserBalance)] {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Only admins can view all user balances");
    };
    userBalances.toArray();
  };

  /////////////////////////////
  /// Customer Care Configuration
  /////////////////////////////
  public query func getCustomerCareNumber() : async Text {
    customerCareNumber;
  };

  public shared ({ caller }) func updateCustomerCareNumber(newNumber : Text) : async () {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Only admins can update customer care number");
    };
    customerCareNumber := newNumber;
  };

  /////////////////////////////
  /// Approval and Role Management
  /////////////////////////////
  public query ({ caller }) func isCallerApproved() : async Bool {
    AccessControl.hasPermission(accessControlState, caller, #admin) or UserApproval.isApproved(approvalState, caller);
  };

  public shared ({ caller }) func requestApproval() : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only authenticated users can request approval");
    };
    UserApproval.requestApproval(approvalState, caller);
  };

  public shared ({ caller }) func setApproval(user : Principal, status : UserApproval.ApprovalStatus) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can perform this action");
    };
    UserApproval.setApproval(approvalState, user, status);
  };

  public query ({ caller }) func listApprovals() : async [UserApproval.UserApprovalInfo] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can perform this action");
    };
    UserApproval.listApprovals(approvalState);
  };

  /////////////////////////////
  /// APK Download Management
  /////////////////////////////
  public query ({ caller }) func getAllAPKFiles() : async [PersistentAPKFile] {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Only admins can view all APK files");
    };
    apkFiles.values().toArray();
  };

  public shared ({ caller }) func uploadAPKFile(fileName : Text, version : Text, filePath : Text, checksum : Text, fileSize : ?Nat) : async () {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Only admins can upload APK files");
    };

    let apkId = nextApkId;
    nextApkId += 1;

    let newAPKFile : PersistentAPKFile = {
      apkId;
      fileName;
      version;
      filePath;
      checksum;
      active = true;
      uploadedBy = caller;
      uploadDate = Time.now();
      buildDate = Time.now();
      fileSize;
    };
    apkFiles.add(apkId, newAPKFile);
  };

  public query func getLatestAPKMetadata() : async ?APKMetadata {
    let activeFiles = apkFiles.values().toArray().filter(func(apk) { apk.active });
    let latestApk = activeFiles.sort(
      func(a, b) { Int.compare(b.uploadDate, a.uploadDate) }
    );

    if (latestApk.size() > 0) {
      ?{
        version = latestApk[0].version;
        buildDate = latestApk[0].buildDate;
        filePath = latestApk[0].filePath;
        checksum = latestApk[0].checksum;
      };
    } else {
      null;
    };
  };

  public query func getAPKFile(apkId : Nat) : async ?PersistentAPKFile {
    apkFiles.get(apkId);
  };
};
