import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion } from 'motion/react';
import { ChevronLeft, ChevronRight, Maximize2 } from 'lucide-react';

interface GalleryCoverflowProps {
  photos: string[];
  onPhotoClick: (index: number, photo: string) => void;
  isClassicGoldTheme?: boolean;
}

const SPRING_TRANSITION = {
  type: 'spring' as const,
  stiffness: 220,
  damping: 26,
  mass: 0.85,
};

export const GalleryCoverflow: React.FC<GalleryCoverflowProps> = ({
  photos,
  onPhotoClick,
  isClassicGoldTheme = false,
}) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const touchStartXRef = useRef<number | null>(null);
  const prevOffsetsRef = useRef<Record<number, number>>({});

  const count = photos.length;

  useEffect(() => {
    if (activeIndex >= count && count > 0) {
      setActiveIndex(0);
    }
  }, [count, activeIndex]);

  const handlePrev = useCallback(() => {
    if (count <= 1) return;
    setActiveIndex((prev) => (prev - 1 + count) % count);
  }, [count]);

  const handleNext = useCallback(() => {
    if (count <= 1) return;
    setActiveIndex((prev) => (prev + 1) % count);
  }, [count]);

  // Gentle auto-advance when not interacting
  useEffect(() => {
    if (count <= 1 || isPaused) return;
    const timer = setInterval(() => {
      handleNext();
    }, 4500);
    return () => clearInterval(timer);
  }, [count, isPaused, handleNext]);

  // Preload images for stutter-free transitions
  useEffect(() => {
    photos.forEach((src) => {
      if (!src) return;
      const img = new Image();
      img.decoding = 'async';
      img.src = src;
    });
  }, [photos]);

  const handleTouchStart = (e: React.TouchEvent) => {
    setIsPaused(true);
    touchStartXRef.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartXRef.current !== null) {
      const diff = touchStartXRef.current - e.changedTouches[0].clientX;
      if (Math.abs(diff) > 35) {
        if (diff > 0) {
          handleNext();
        } else {
          handlePrev();
        }
      }
    }
    touchStartXRef.current = null;
    setTimeout(() => setIsPaused(false), 3000);
  };

  if (count === 0) return null;

  // Compute shortest circular signed offset from activeIndex
  const getOffset = (idx: number) => {
    let diff = idx - activeIndex;
    if (count > 2) {
      const half = count / 2;
      if (diff > half) diff -= count;
      if (diff < -half) diff += count;
    }
    return diff;
  };

  return (
    <div
      className="relative w-full select-none py-2"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* 3D Perspective Coverflow Stage */}
      <div
        className="relative w-full h-[270px] sm:h-[340px] flex items-center justify-center overflow-hidden"
        style={{ perspective: '1000px' }}
      >
        {photos.map((photo, idx) => {
          const offset = getOffset(idx);
          const absOffset = Math.abs(offset);
          const prevOffset = prevOffsetsRef.current[idx];
          const didWrapAround =
            prevOffset !== undefined && Math.abs(offset - prevOffset) > 3;
          prevOffsetsRef.current[idx] = offset;

          const isVisible = absOffset <= 3;

          let xPercent = '0%';
          let scale = 1;
          let zIndex = 35;
          let opacity = 1;
          let rotateY = 0;

          if (offset === 0) {
            xPercent = '0%';
            scale = 1;
            zIndex = 35;
            opacity = 1;
            rotateY = 0;
          } else if (absOffset === 1) {
            xPercent = offset < 0 ? '-48%' : '48%';
            scale = 0.88;
            zIndex = 25;
            opacity = 1;
            rotateY = offset < 0 ? 20 : -20;
          } else if (absOffset === 2) {
            xPercent = offset < 0 ? '-84%' : '84%';
            scale = 0.77;
            zIndex = 15;
            opacity = 1;
            rotateY = offset < 0 ? 24 : -24;
          } else if (absOffset === 3) {
            xPercent = offset < 0 ? '-114%' : '114%';
            scale = 0.66;
            zIndex = 5;
            opacity = 1;
            rotateY = offset < 0 ? 26 : -26;
          } else {
            xPercent = offset < 0 ? '-135%' : '135%';
            scale = 0.55;
            zIndex = 0;
            opacity = 0;
            rotateY = offset < 0 ? 28 : -28;
          }

          return (
            <motion.div
              key={`${idx}-${photo}`}
              initial={false}
              animate={{
                x: xPercent,
                scale,
                opacity,
                rotateY,
              }}
              transition={
                didWrapAround
                  ? { duration: 0 }
                  : SPRING_TRANSITION
              }
              onClick={() => {
                if (offset === 0) {
                  onPhotoClick(idx, photo);
                } else {
                  setActiveIndex(idx);
                }
              }}
              style={{
                zIndex,
                willChange: 'transform, opacity',
                backfaceVisibility: 'hidden',
              }}
              className={`absolute w-[48%] sm:w-[42%] max-w-[225px] aspect-[3/4] rounded-xl overflow-hidden cursor-pointer bg-neutral-900 ${
                offset === 0
                  ? 'border-[1.5px] border-white/90 shadow-[0_18px_38px_rgba(0,0,0,0.65)]'
                  : 'border border-white/15 shadow-[0_10px_24px_rgba(0,0,0,0.45)]'
              } ${!isVisible ? 'pointer-events-none' : ''}`}
            >
              <img
                src={photo}
                alt={`Pre-wedding ${idx + 1}`}
                draggable={false}
                decoding="async"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-center"
              />

              {/* Gradual dim on angled side cards */}
              {absOffset === 1 && (
                <div className="absolute inset-0 bg-black/15 pointer-events-none" />
              )}
              {absOffset === 2 && (
                <div className="absolute inset-0 bg-black/30 pointer-events-none" />
              )}
              {absOffset === 3 && (
                <div className="absolute inset-0 bg-black/45 pointer-events-none" />
              )}

              {/* Subtle zoom badge on center card */}
              {offset === 0 && (
                <div className="absolute bottom-2.5 right-2.5 w-7 h-7 rounded-full bg-black/45 backdrop-blur-xs border border-white/30 flex items-center justify-center text-white/90 opacity-80 hover:opacity-100 transition-opacity pointer-events-none">
                  <Maximize2 className="w-3.5 h-3.5" />
                </div>
              )}
            </motion.div>
          );
        })}

        {/* Left / Right Navigation Buttons at the edges of the photos */}
        {count > 1 && (
          <>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handlePrev();
              }}
              aria-label="Previous photo"
              className={`absolute left-1.5 sm:left-3 z-40 w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center backdrop-blur-md transition-transform duration-150 cursor-pointer active:scale-90 shadow-lg ${
                isClassicGoldTheme
                  ? 'bg-white/90 border border-[#cc9900]/50 text-[#cc9900] hover:bg-white'
                  : 'bg-black/45 border border-white/30 text-white hover:bg-black/65'
              }`}
            >
              <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleNext();
              }}
              aria-label="Next photo"
              className={`absolute right-1.5 sm:right-3 z-40 w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center backdrop-blur-md transition-transform duration-150 cursor-pointer active:scale-90 shadow-lg ${
                isClassicGoldTheme
                  ? 'bg-white/90 border border-[#cc9900]/50 text-[#cc9900] hover:bg-white'
                  : 'bg-black/45 border border-white/30 text-white hover:bg-black/65'
              }`}
            >
              <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
          </>
        )}
      </div>

      {/* Pagination Dots */}
      {count > 1 && (
        <div className="flex items-center justify-center gap-1.5 pt-3">
          {photos.map((_, idx) => {
            const isActive = idx === activeIndex;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => setActiveIndex(idx)}
                aria-label={`Go to photo ${idx + 1}`}
                className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                  isActive
                    ? `w-5 ${isClassicGoldTheme ? 'bg-[#cc9900]' : 'bg-[#D4AF37]'}`
                    : `w-1.5 ${isClassicGoldTheme ? 'bg-[#cc9900]/30 hover:bg-[#cc9900]/60' : 'bg-white/30 hover:bg-white/55'}`
                }`}
              />
            );
          })}
        </div>
      )}
    </div>
  );
};
