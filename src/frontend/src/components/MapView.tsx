import { useEffect, useRef, useState, lazy, Suspense } from 'react';
import { toast } from 'sonner';
import type { Location, TripData } from './RiderView';

interface MapViewProps {
  tripData: TripData;
  onLocationSelect: (type: 'pickup' | 'dropoff', location: Location) => void;
  onRouteCalculated: (distance: number, duration: number) => void;
  onSimulationToggle: (isSimulating: boolean) => void;
  activeRide?: any;
  onAutoLocationDetected?: (location: Location) => void;
}

interface MapTile {
  x: number;
  y: number;
  z: number;
  img: HTMLImageElement;
  loaded: boolean;
}

// Skeleton loader for map
function MapSkeleton() {
  return (
    <div className="relative h-full w-full animate-pulse bg-muted">
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="text-center">
          <div className="h-12 w-12 animate-spin rounded-full border-4 border-primary/30 border-t-primary"></div>
          <p className="mt-4 text-sm text-muted-foreground">Loading map...</p>
        </div>
      </div>
    </div>
  );
}

// Lazy load the actual map component
function MapViewComponent({
  tripData,
  onLocationSelect,
  onRouteCalculated,
  activeRide,
  onAutoLocationDetected,
}: MapViewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [selectionMode, setSelectionMode] = useState<'pickup' | 'dropoff' | null>(null);
  const [mapCenter, setMapCenter] = useState({ lat: 40.7128, lng: -74.006 });
  const [zoom, setZoom] = useState(13);
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const tilesRef = useRef<Map<string, MapTile>>(new Map());
  const animationFrameRef = useRef<number | null>(null);
  const driverPositionRef = useRef(0);
  const hasAutoDetectedRef = useRef(false);

  // Convert lat/lng to pixel coordinates
  const latLngToPixel = (lat: number, lng: number, zoom: number) => {
    const scale = 256 * Math.pow(2, zoom);
    const x = ((lng + 180) / 360) * scale;
    const y =
      ((1 -
        Math.log(Math.tan((lat * Math.PI) / 180) + 1 / Math.cos((lat * Math.PI) / 180)) / Math.PI) /
        2) *
      scale;
    return { x, y };
  };

  // Convert pixel coordinates to lat/lng
  const pixelToLatLng = (x: number, y: number, zoom: number) => {
    const scale = 256 * Math.pow(2, zoom);
    const lng = (x / scale) * 360 - 180;
    const n = Math.PI - (2 * Math.PI * y) / scale;
    const lat = (180 / Math.PI) * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n)));
    return { lat, lng };
  };

  // Load and cache map tiles
  const loadTile = (x: number, y: number, z: number): Promise<MapTile> => {
    const key = `${z}-${x}-${y}`;
    const cached = tilesRef.current.get(key);
    if (cached?.loaded) return Promise.resolve(cached);

    return new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        const tile = { x, y, z, img, loaded: true };
        tilesRef.current.set(key, tile);
        resolve(tile);
      };
      img.onerror = () => {
        resolve({ x, y, z, img, loaded: false });
      };
      img.src = `https://tile.openstreetmap.org/${z}/${x}/${y}.png`;
    });
  };

  // Draw the map
  const drawMap = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;

    // Clear canvas
    ctx.fillStyle = 'oklch(0.9 0.01 264)';
    ctx.fillRect(0, 0, width, height);

    // Calculate center pixel
    const centerPixel = latLngToPixel(mapCenter.lat, mapCenter.lng, zoom);
    const centerX = width / 2 + offset.x;
    const centerY = height / 2 + offset.y;

    // Calculate which tiles to load
    const tileSize = 256;
    const numTilesX = Math.ceil(width / tileSize) + 2;
    const numTilesY = Math.ceil(height / tileSize) + 2;

    const centerTileX = Math.floor(centerPixel.x / tileSize);
    const centerTileY = Math.floor(centerPixel.y / tileSize);

    const offsetX = centerX - (centerPixel.x % tileSize);
    const offsetY = centerY - (centerPixel.y % tileSize);

    // Load and draw tiles
    const promises: Promise<MapTile>[] = [];
    for (let dy = -Math.floor(numTilesY / 2); dy <= Math.ceil(numTilesY / 2); dy++) {
      for (let dx = -Math.floor(numTilesX / 2); dx <= Math.ceil(numTilesX / 2); dx++) {
        const tileX = centerTileX + dx;
        const tileY = centerTileY + dy;
        const maxTile = Math.pow(2, zoom);

        if (tileX >= 0 && tileX < maxTile && tileY >= 0 && tileY < maxTile) {
          promises.push(loadTile(tileX, tileY, zoom));
        }
      }
    }

    const tiles = await Promise.all(promises);
    tiles.forEach((tile) => {
      if (tile.loaded) {
        const x = offsetX + (tile.x - centerTileX) * tileSize;
        const y = offsetY + (tile.y - centerTileY) * tileSize;
        ctx.drawImage(tile.img, x, y, tileSize, tileSize);
      }
    });

    // Draw active ride or trip data
    const pickup = activeRide ? { lat: activeRide.pickupLocation.latitude, lng: activeRide.pickupLocation.longitude } : tripData.pickup;
    const dropoff = activeRide ? { lat: activeRide.dropoffLocation.latitude, lng: activeRide.dropoffLocation.longitude } : tripData.dropoff;

    if (pickup && dropoff) {
      const pickupPixel = latLngToPixel(pickup.lat, pickup.lng, zoom);
      const dropoffPixel = latLngToPixel(dropoff.lat, dropoff.lng, zoom);

      const pickupX = centerX + (pickupPixel.x - centerPixel.x);
      const pickupY = centerY + (pickupPixel.y - centerPixel.y);
      const dropoffX = centerX + (dropoffPixel.x - centerPixel.x);
      const dropoffY = centerY + (dropoffPixel.y - centerPixel.y);

      // Draw route line
      ctx.strokeStyle = 'oklch(0.646 0.222 41.116)';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(pickupX, pickupY);
      ctx.lineTo(dropoffX, dropoffY);
      ctx.stroke();

      // Draw pickup marker
      const pickupImg = new Image();
      pickupImg.src = '/assets/generated/pickup-pin-transparent.dim_32x32.png';
      if (pickupImg.complete) {
        ctx.drawImage(pickupImg, pickupX - 16, pickupY - 32, 32, 32);
      }

      // Draw dropoff marker
      const dropoffImg = new Image();
      dropoffImg.src = '/assets/generated/dropoff-pin-transparent.dim_32x32.png';
      if (dropoffImg.complete) {
        ctx.drawImage(dropoffImg, dropoffX - 16, dropoffY - 32, 32, 32);
      }

      // Draw driver if active ride with started status
      if (activeRide && activeRide.status === 'started') {
        const progress = driverPositionRef.current;
        const driverX = pickupX + (dropoffX - pickupX) * progress;
        const driverY = pickupY + (dropoffY - pickupY) * progress;

        const driverImg = new Image();
        driverImg.src = '/assets/generated/taxi-icon-transparent.dim_64x64.png';
        if (driverImg.complete) {
          ctx.drawImage(driverImg, driverX - 24, driverY - 24, 48, 48);
        }
      }
    }
  };

  // Handle canvas click
  const handleCanvasClick = async (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!selectionMode || !canvasRef.current) return;

    const rect = canvasRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const width = canvasRef.current.width;
    const height = canvasRef.current.height;

    const centerPixel = latLngToPixel(mapCenter.lat, mapCenter.lng, zoom);
    const centerX = width / 2 + offset.x;
    const centerY = height / 2 + offset.y;

    const clickPixelX = centerPixel.x + (x - centerX);
    const clickPixelY = centerPixel.y + (y - centerY);

    const { lat, lng } = pixelToLatLng(clickPixelX, clickPixelY, zoom);
    const address = await reverseGeocode(lat, lng);

    onLocationSelect(selectionMode, { lat, lng, address });
    setSelectionMode(null);
    toast.success(`${selectionMode === 'pickup' ? 'Pickup' : 'Drop-off'} location set`);
  };

  // Handle mouse events for dragging
  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (selectionMode) return;
    setIsDragging(true);
    setDragStart({ x: e.clientX - offset.x, y: e.clientY - offset.y });
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDragging) return;
    setOffset({
      x: e.clientX - dragStart.x,
      y: e.clientY - dragStart.y,
    });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  // Handle zoom
  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? -1 : 1;
    setZoom((prev) => Math.max(3, Math.min(18, prev + delta)));
  };

  // Auto-detect device location on mount
  useEffect(() => {
    if (hasAutoDetectedRef.current || tripData.pickup) return;

    const detectLocation = async () => {
      try {
        // Check if Capacitor is available (mobile environment)
        if (typeof window !== 'undefined' && (window as any).Capacitor?.Plugins?.Geolocation) {
          const Geolocation = (window as any).Capacitor.Plugins.Geolocation;
          
          try {
            const position = await Geolocation.getCurrentPosition({
              enableHighAccuracy: true,
              timeout: 10000,
            });

            const lat = position.coords.latitude;
            const lng = position.coords.longitude;
            const address = await reverseGeocode(lat, lng);

            const location: Location = { lat, lng, address };
            
            setMapCenter({ lat, lng });
            hasAutoDetectedRef.current = true;
            
            if (onAutoLocationDetected) {
              onAutoLocationDetected(location);
            }
            
            toast.success('Location detected automatically');
          } catch (error: any) {
            console.error('Capacitor Geolocation error:', error);
            // Fall back to browser geolocation
            fallbackToBrowserGeolocation();
          }
        } else {
          // Use browser geolocation for web
          fallbackToBrowserGeolocation();
        }
      } catch (error) {
        console.error('Error accessing Capacitor:', error);
        fallbackToBrowserGeolocation();
      }
    };

    const fallbackToBrowserGeolocation = () => {
      if ('geolocation' in navigator) {
        navigator.geolocation.getCurrentPosition(
          async (position) => {
            const lat = position.coords.latitude;
            const lng = position.coords.longitude;
            const address = await reverseGeocode(lat, lng);

            const location: Location = { lat, lng, address };
            
            setMapCenter({ lat, lng });
            hasAutoDetectedRef.current = true;
            
            if (onAutoLocationDetected) {
              onAutoLocationDetected(location);
            }
            
            toast.success('Location detected automatically');
          },
          (error) => {
            console.error('Browser geolocation error:', error);
            if (error.code === error.PERMISSION_DENIED) {
              toast.error('Location permission denied. Please enable location access.');
            } else if (error.code === error.POSITION_UNAVAILABLE) {
              toast.error('Location information unavailable.');
            } else if (error.code === error.TIMEOUT) {
              toast.error('Location request timed out.');
            }
          },
          {
            enableHighAccuracy: true,
            timeout: 10000,
            maximumAge: 0,
          }
        );
      } else {
        console.log('Geolocation not supported');
      }
    };

    detectLocation();
  }, [tripData.pickup, onAutoLocationDetected]);

  // Calculate route when both locations are set
  useEffect(() => {
    if (tripData.pickup && tripData.dropoff) {
      const distance = calculateDistance(tripData.pickup, tripData.dropoff);
      const duration = distance * 2;
      onRouteCalculated(distance, duration);

      const centerLat = (tripData.pickup.lat + tripData.dropoff.lat) / 2;
      const centerLng = (tripData.pickup.lng + tripData.dropoff.lng) / 2;
      setMapCenter({ lat: centerLat, lng: centerLng });
    }
  }, [tripData.pickup, tripData.dropoff, onRouteCalculated]);

  // Animation loop for active ride
  useEffect(() => {
    if (!activeRide || activeRide.status !== 'started') {
      driverPositionRef.current = 0;
      return;
    }

    const animate = () => {
      if (!activeRide || activeRide.status !== 'started') return;

      driverPositionRef.current += 0.005;

      if (driverPositionRef.current >= 1) {
        driverPositionRef.current = 1;
      }

      drawMap();
      animationFrameRef.current = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [activeRide]);

  // Redraw map when dependencies change
  useEffect(() => {
    drawMap();
  }, [mapCenter, zoom, offset, tripData.pickup, tripData.dropoff, activeRide]);

  // Handle canvas resize
  useEffect(() => {
    const handleResize = () => {
      if (canvasRef.current && containerRef.current) {
        canvasRef.current.width = containerRef.current.clientWidth;
        canvasRef.current.height = containerRef.current.clientHeight;
        drawMap();
      }
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Expose selection mode setter
  useEffect(() => {
    (window as any).setMapSelectionMode = setSelectionMode;
  }, []);

  return (
    <div ref={containerRef} className="relative h-full w-full">
      <canvas
        ref={canvasRef}
        onClick={handleCanvasClick}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onWheel={handleWheel}
        className="h-full w-full cursor-pointer"
        style={{ cursor: selectionMode ? 'crosshair' : isDragging ? 'grabbing' : 'grab' }}
      />
      {selectionMode && (
        <div className="absolute left-1/2 top-4 z-[1000] -translate-x-1/2 rounded-lg bg-card px-4 py-2 shadow-lg">
          <p className="text-sm font-medium">
            Click on the map to set {selectionMode === 'pickup' ? 'pickup' : 'drop-off'} location
          </p>
        </div>
      )}
      <div className="absolute bottom-4 right-4 flex flex-col gap-2">
        <button
          onClick={() => setZoom((prev) => Math.min(18, prev + 1))}
          className="flex h-10 w-10 items-center justify-center rounded-lg bg-card shadow-lg hover:bg-accent"
        >
          <span className="text-xl font-bold">+</span>
        </button>
        <button
          onClick={() => setZoom((prev) => Math.max(3, prev - 1))}
          className="flex h-10 w-10 items-center justify-center rounded-lg bg-card shadow-lg hover:bg-accent"
        >
          <span className="text-xl font-bold">−</span>
        </button>
      </div>
    </div>
  );
}

// Export with lazy loading wrapper
export default function MapView(props: MapViewProps) {
  return (
    <Suspense fallback={<MapSkeleton />}>
      <MapViewComponent {...props} />
    </Suspense>
  );
}

async function reverseGeocode(lat: number, lng: number): Promise<string> {
  try {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`
    );
    const data = await response.json();
    return data.display_name || `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
  } catch {
    return `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
  }
}

function calculateDistance(loc1: Location, loc2: Location): number {
  const R = 6371;
  const dLat = ((loc2.lat - loc1.lat) * Math.PI) / 180;
  const dLng = ((loc2.lng - loc1.lng) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((loc1.lat * Math.PI) / 180) *
      Math.cos((loc2.lat * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}
