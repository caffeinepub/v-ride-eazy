import { useState } from 'react';
import MapView from './MapView';
import TripPanel from './TripPanel';
import ActiveRidePanel from './ActiveRidePanel';
import BottomNavigation from './BottomNavigation';
import ProfileSection from './sections/ProfileSection';
import EarningsSection from './sections/EarningsSection';
import RechargeSection from './sections/RechargeSection';
import RewardsSection from './sections/RewardsSection';
import ServiceSection from './sections/ServiceSection';
import DemandSection from './sections/DemandSection';
import ReferSection from './sections/ReferSection';
import HelpSection from './sections/HelpSection';
import SOSSection from './sections/SOSSection';
import { useGetRiderActiveRides } from '../hooks/useQueries';

export interface Location {
  lat: number;
  lng: number;
  address: string;
}

export interface TripData {
  pickup: Location | null;
  dropoff: Location | null;
  distance: number;
  duration: number;
  isSimulating: boolean;
}

export default function RiderView() {
  const [tripData, setTripData] = useState<TripData>({
    pickup: null,
    dropoff: null,
    distance: 0,
    duration: 0,
    isSimulating: false,
  });
  const [activeSection, setActiveSection] = useState('home');

  const { data: activeRides } = useGetRiderActiveRides();
  const hasActiveRide = activeRides && activeRides.length > 0;

  const handleLocationSelect = (type: 'pickup' | 'dropoff', location: Location) => {
    setTripData((prev) => ({
      ...prev,
      [type]: location,
    }));
  };

  const handleRouteCalculated = (distance: number, duration: number) => {
    setTripData((prev) => ({
      ...prev,
      distance,
      duration,
    }));
  };

  const handleSimulationToggle = (isSimulating: boolean) => {
    setTripData((prev) => ({
      ...prev,
      isSimulating,
    }));
  };

  const handleReset = () => {
    setTripData({
      pickup: null,
      dropoff: null,
      distance: 0,
      duration: 0,
      isSimulating: false,
    });
  };

  const handleAutoLocationDetected = (location: Location) => {
    setTripData((prev) => ({
      ...prev,
      pickup: location,
    }));
  };

  const renderContent = () => {
    if (activeSection !== 'home') {
      return (
        <div className="flex-1 overflow-y-auto pb-20">
          {activeSection === 'profile' && <ProfileSection />}
          {activeSection === 'earnings' && <EarningsSection />}
          {activeSection === 'recharge' && <RechargeSection />}
          {activeSection === 'rewards' && <RewardsSection />}
          {activeSection === 'service' && <ServiceSection />}
          {activeSection === 'demand' && <DemandSection />}
          {activeSection === 'refer' && <ReferSection />}
          {activeSection === 'help' && <HelpSection />}
          {activeSection === 'sos' && <SOSSection />}
        </div>
      );
    }

    return (
      <div className="flex flex-1 flex-col lg:flex-row pb-20">
        <div className="order-2 lg:order-1 lg:w-2/5 xl:w-1/3">
          {hasActiveRide ? (
            <ActiveRidePanel ride={activeRides[0]} userRole="rider" />
          ) : (
            <TripPanel
              tripData={tripData}
              onLocationSelect={handleLocationSelect}
              onReset={handleReset}
              onSimulationToggle={handleSimulationToggle}
            />
          )}
        </div>
        <div className="order-1 h-[50vh] lg:order-2 lg:h-auto lg:flex-1">
          <MapView
            tripData={tripData}
            onLocationSelect={handleLocationSelect}
            onRouteCalculated={handleRouteCalculated}
            onSimulationToggle={handleSimulationToggle}
            activeRide={hasActiveRide ? activeRides[0] : null}
            onAutoLocationDetected={handleAutoLocationDetected}
          />
        </div>
      </div>
    );
  };

  return (
    <div className="flex flex-1 flex-col">
      {renderContent()}
      <BottomNavigation activeSection={activeSection} onSectionChange={setActiveSection} />
    </div>
  );
}
