import { useState, useRef, useEffect } from 'react';
import { ChevronRight } from 'lucide-react';

interface SlideToConfirmProps {
  onConfirm: () => void;
  disabled?: boolean;
}

export default function SlideToConfirm({ onConfirm, disabled = false }: SlideToConfirmProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [position, setPosition] = useState(0);
  const [isConfirmed, setIsConfirmed] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLDivElement>(null);

  const buttonWidth = 60;
  const threshold = 0.85;

  useEffect(() => {
    if (isConfirmed) {
      const timer = setTimeout(() => {
        setIsConfirmed(false);
        setPosition(0);
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [isConfirmed]);

  const handleStart = (clientX: number) => {
    if (disabled || isConfirmed) return;
    setIsDragging(true);
  };

  const handleMove = (clientX: number) => {
    if (!isDragging || !containerRef.current || disabled || isConfirmed) return;

    const containerRect = containerRef.current.getBoundingClientRect();
    const maxDistance = containerRect.width - buttonWidth;
    const newPosition = Math.max(0, Math.min(clientX - containerRect.left - buttonWidth / 2, maxDistance));

    setPosition(newPosition);
  };

  const handleEnd = () => {
    if (!containerRef.current || disabled || isConfirmed) return;

    const containerRect = containerRef.current.getBoundingClientRect();
    const maxDistance = containerRect.width - buttonWidth;

    if (position / maxDistance >= threshold) {
      setPosition(maxDistance);
      setIsConfirmed(true);
      onConfirm();
    } else {
      setPosition(0);
    }

    setIsDragging(false);
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    handleStart(e.clientX);
  };

  const handleMouseMove = (e: MouseEvent) => {
    handleMove(e.clientX);
  };

  const handleMouseUp = () => {
    handleEnd();
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    handleStart(e.touches[0].clientX);
  };

  const handleTouchMove = (e: TouchEvent) => {
    handleMove(e.touches[0].clientX);
  };

  const handleTouchEnd = () => {
    handleEnd();
  };

  useEffect(() => {
    if (isDragging) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
      window.addEventListener('touchmove', handleTouchMove);
      window.addEventListener('touchend', handleTouchEnd);

      return () => {
        window.removeEventListener('mousemove', handleMouseMove);
        window.removeEventListener('mouseup', handleMouseUp);
        window.removeEventListener('touchmove', handleTouchMove);
        window.removeEventListener('touchend', handleTouchEnd);
      };
    }
  }, [isDragging, position]);

  const progress = containerRef.current
    ? position / (containerRef.current.getBoundingClientRect().width - buttonWidth)
    : 0;

  return (
    <div
      ref={containerRef}
      className={`relative h-16 w-full overflow-hidden rounded-full bg-gradient-to-r from-primary/20 to-primary/40 ${
        disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
      }`}
    >
      <div
        className="absolute inset-0 bg-primary transition-all duration-300"
        style={{ width: `${Math.max(buttonWidth, position + buttonWidth)}px` }}
      />
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <span
          className="text-sm font-semibold text-foreground transition-opacity duration-300"
          style={{ opacity: isConfirmed ? 0 : 1 - progress }}
        >
          {isConfirmed ? 'Confirmed!' : 'Slide to Reach Destination'}
        </span>
      </div>
      <div
        ref={buttonRef}
        className={`absolute top-2 flex h-12 w-12 items-center justify-center rounded-full bg-background shadow-lg transition-transform ${
          isDragging ? 'scale-110' : 'scale-100'
        } ${disabled ? 'cursor-not-allowed' : 'cursor-grab active:cursor-grabbing'}`}
        style={{ left: `${position + 4}px` }}
        onMouseDown={handleMouseDown}
        onTouchStart={handleTouchStart}
      >
        <ChevronRight className="h-6 w-6 text-primary" />
      </div>
    </div>
  );
}
