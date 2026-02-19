import { useState, useEffect } from 'react';
import { Home, User, DollarSign, CreditCard, Gift, Wrench, TrendingUp, Users, HelpCircle, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface BottomNavigationProps {
  activeSection?: string;
  onSectionChange?: (section: string) => void;
}

const navigationItems = [
  { id: 'home', label: 'Home', icon: Home, iconAsset: '/assets/generated/home-icon-3d.dim_32x32.png' },
  { id: 'profile', label: 'My Profile', icon: User, iconAsset: '/assets/generated/profile-icon-3d.dim_32x32.png' },
  { id: 'earnings', label: 'Earnings', icon: DollarSign, iconAsset: '/assets/generated/earnings-icon-3d.dim_32x32.png' },
  { id: 'recharge', label: 'Recharge', icon: CreditCard, iconAsset: '/assets/generated/wallet-icon-3d.dim_32x32.png' },
  { id: 'rewards', label: 'Rewards', icon: Gift, iconAsset: '/assets/generated/rewards-icon-3d.dim_32x32.png' },
  { id: 'service', label: 'Service', icon: Wrench, iconAsset: '/assets/generated/service-icon-3d.dim_32x32.png' },
  { id: 'demand', label: 'Demand', icon: TrendingUp, iconAsset: '/assets/generated/demand-icon-3d.dim_32x32.png' },
  { id: 'refer', label: 'Refer', icon: Users, iconAsset: '/assets/generated/refer-icon-3d.dim_32x32.png' },
  { id: 'help', label: 'Help', icon: HelpCircle, iconAsset: '/assets/generated/help-icon-3d.dim_32x32.png' },
  { id: 'sos', label: 'SOS', icon: AlertTriangle, iconAsset: '/assets/generated/sos-icon-3d.dim_32x32.png' },
];

export default function BottomNavigation({ activeSection = 'home', onSectionChange }: BottomNavigationProps) {
  const [isVisible, setIsVisible] = useState(true);
  const [lastScrollY, setLastScrollY] = useState(0);
  const [lastTouchY, setLastTouchY] = useState(0);

  useEffect(() => {
    let scrollTimeout: NodeJS.Timeout;
    let touchTimeout: NodeJS.Timeout;

    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      
      // Show on scroll up, hide on scroll down
      if (currentScrollY < lastScrollY || currentScrollY < 50) {
        setIsVisible(true);
      } else if (currentScrollY > lastScrollY && currentScrollY > 100) {
        setIsVisible(false);
      }
      
      setLastScrollY(currentScrollY);

      // Auto-show after scroll stops
      clearTimeout(scrollTimeout);
      scrollTimeout = setTimeout(() => {
        setIsVisible(true);
      }, 1500);
    };

    const handleTouchStart = (e: TouchEvent) => {
      setLastTouchY(e.touches[0].clientY);
      setIsVisible(true);
    };

    const handleTouchMove = (e: TouchEvent) => {
      const currentTouchY = e.touches[0].clientY;
      const touchDiff = lastTouchY - currentTouchY;

      // Show on swipe up, hide on swipe down
      if (touchDiff < -30) {
        setIsVisible(true);
      } else if (touchDiff > 30) {
        setIsVisible(false);
      }
    };

    const handleTouchEnd = () => {
      // Auto-show after touch ends
      clearTimeout(touchTimeout);
      touchTimeout = setTimeout(() => {
        setIsVisible(true);
      }, 1500);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('touchstart', handleTouchStart, { passive: true });
    window.addEventListener('touchmove', handleTouchMove, { passive: true });
    window.addEventListener('touchend', handleTouchEnd, { passive: true });

    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleTouchEnd);
      clearTimeout(scrollTimeout);
      clearTimeout(touchTimeout);
    };
  }, [lastScrollY, lastTouchY]);

  return (
    <nav 
      className={cn(
        'fixed bottom-0 left-0 right-0 z-50 border-t-2 border-border/30 bg-white shadow-[0_-6px_24px_rgba(0,0,0,0.18)] transition-transform duration-300 ease-in-out',
        isVisible ? 'translate-y-0' : 'translate-y-full'
      )}
    >
      <div className="mx-auto max-w-7xl">
        <div className="grid grid-cols-5 gap-2 px-3 py-3.5 sm:grid-cols-10 sm:gap-3">
          {navigationItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            
            return (
              <Button
                key={item.id}
                variant="ghost"
                size="sm"
                onClick={() => onSectionChange?.(item.id)}
                className={cn(
                  'nav-button-3d flex h-auto flex-col items-center justify-center gap-2 px-1.5 py-3.5 text-xs transition-all duration-200',
                  isActive 
                    ? 'nav-button-3d-active bg-gradient-to-br from-primary/25 via-primary/15 to-primary/10 shadow-[0_6px_16px_rgba(139,92,246,0.4),0_2px_8px_rgba(139,92,246,0.3),inset_0_-3px_6px_rgba(0,0,0,0.15),inset_0_1px_3px_rgba(255,255,255,0.6)] border-2 border-primary/40' 
                    : 'bg-gradient-to-br from-white via-gray-50 to-gray-100 shadow-[0_4px_12px_rgba(0,0,0,0.12),0_2px_6px_rgba(0,0,0,0.08),inset_0_2px_4px_rgba(255,255,255,0.9),inset_0_-1px_3px_rgba(0,0,0,0.08)] hover:shadow-[0_6px_16px_rgba(0,0,0,0.18),0_3px_8px_rgba(0,0,0,0.12)] active:shadow-[inset_0_3px_6px_rgba(0,0,0,0.2)] hover:from-primary/8 hover:via-primary/5 hover:to-primary/3 border border-gray-300/60'
                )}
              >
                <div className="relative h-12 w-12 flex items-center justify-center">
                  <img 
                    src={item.iconAsset} 
                    alt={item.label}
                    className={cn(
                      'h-11 w-11 object-contain transition-all duration-200 drop-shadow-[0_3px_6px_rgba(0,0,0,0.25)]',
                      isActive 
                        ? 'opacity-100 scale-115 brightness-115 contrast-115 saturate-125 filter drop-shadow-[0_4px_8px_rgba(139,92,246,0.4)]' 
                        : 'opacity-95 scale-100 brightness-105 contrast-105 saturate-110 hover:brightness-115 hover:scale-110 hover:drop-shadow-[0_4px_8px_rgba(0,0,0,0.3)]'
                    )}
                    onError={(e) => {
                      e.currentTarget.style.display = 'none';
                      const iconElement = e.currentTarget.nextElementSibling as HTMLElement;
                      if (iconElement) {
                        iconElement.classList.remove('hidden');
                      }
                    }}
                  />
                  <Icon 
                    className={cn(
                      'hidden h-11 w-11 drop-shadow-[0_3px_6px_rgba(0,0,0,0.25)]', 
                      isActive && 'text-primary brightness-115 contrast-115'
                    )} 
                  />
                </div>
                <span className={cn(
                  'line-clamp-1 text-[10px] font-bold leading-tight tracking-wide drop-shadow-[0_1px_3px_rgba(0,0,0,0.15)]',
                  isActive 
                    ? 'text-primary brightness-115 contrast-120 saturate-125' 
                    : 'text-gray-800 brightness-105 contrast-110'
                )}>
                  {item.label}
                </span>
              </Button>
            );
          })}
        </div>
      </div>
    </nav>
  );
}

