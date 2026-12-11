import React, { useEffect, useRef, useState } from 'react';
import { Language } from '../../types';
import { Crop, RotateCcw, Check, X, ZoomIn, Loader2, Move } from 'lucide-react';

export type CropAspectMode = '9:16' | 'gallery-wide' | 'gallery-narrow' | 'gallery-full';

const ASPECT_CONFIG: Record<
  CropAspectMode,
  {
    frameClass: string;
    targetW: number;
    targetH: number;
    titleKm: string;
    titleEn: string;
    descKm: string;
    descEn: string;
  }
> = {
  '9:16': {
    frameClass: 'w-[225px] sm:w-[248px] aspect-[9/16]',
    targetW: 540,
    targetH: 960,
    titleKm: 'កាត់រូបសម្រាប់ Slideshow (9:16)',
    titleEn: 'Crop for Slideshow (9:16)',
    descKm: 'អូសរូបភាពដើម្បីតម្រឹមកូនកម្លោះក្រមុំឱ្យចំកណ្ដាលស៊ុម 9:16 សម្រាប់ Slideshow',
    descEn: 'Drag and zoom to center the couple inside the 9:16 Slideshow frame'
  },
  'gallery-wide': {
    frameClass: 'w-[290px] sm:w-[320px] aspect-[6/5]',
    targetW: 720,
    targetH: 600,
    titleKm: 'កាត់រូបសម្រាប់វិចិត្រសាល (ប្រអប់ធំ)',
    titleEn: 'Crop for Gallery (Wide Slot)',
    descKm: 'អូសរូបភាពដើម្បីតម្រឹមកូនកម្លោះក្រមុំឱ្យចំកណ្ដាលប្រអប់ធំក្នុងវិចិត្រសាល',
    descEn: 'Drag and zoom to center the couple inside the wide Gallery slot'
  },
  'gallery-narrow': {
    frameClass: 'w-[240px] sm:w-[264px] aspect-[3/4]',
    targetW: 540,
    targetH: 720,
    titleKm: 'កាត់រូបសម្រាប់វិចិត្រសាល (ប្រអប់តូច)',
    titleEn: 'Crop for Gallery (Portrait Slot)',
    descKm: 'អូសរូបភាពដើម្បីតម្រឹមកូនកម្លោះក្រមុំឱ្យចំកណ្ដាលប្រអប់តូចក្នុងវិចិត្រសាល',
    descEn: 'Drag and zoom to center the couple inside the portrait Gallery slot'
  },
  'gallery-full': {
    frameClass: 'w-[300px] sm:w-[340px] aspect-[16/10]',
    targetW: 800,
    targetH: 500,
    titleKm: 'កាត់រូបសម្រាប់វិចិត្រសាល (លាតពេញ)',
    titleEn: 'Crop for Gallery (Full Width)',
    descKm: 'អូសរូបភាពដើម្បីតម្រឹមកូនកម្លោះក្រមុំឱ្យចំកណ្ដាលប្រអប់លាតពេញក្នុងវិចិត្រសាល',
    descEn: 'Drag and zoom to center the couple inside the full-width Gallery slot'
  }
};

interface ImageCrop916ModalProps {
  isOpen: boolean;
  imageUrl: string;
  aspectMode?: CropAspectMode;
  lang: Language;
  onSave: (croppedDataUrl: string) => void;
  onClose: () => void;
}

export const ImageCrop916Modal: React.FC<ImageCrop916ModalProps> = ({
  isOpen,
  imageUrl,
  aspectMode = '9:16',
  lang,
  onSave,
  onClose
}) => {
  const cfg = ASPECT_CONFIG[aspectMode] || ASPECT_CONFIG['9:16'];
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [naturalSize, setNaturalSize] = useState({ w: 0, h: 0 });
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const dragStartRef = useRef<{ x: number; y: number; origX: number; origY: number } | null>(null);
  const frameRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
      setZoom(1);
      setOffset({ x: 0, y: 0 });
      setErrorMsg(null);
    }
  }, [isOpen, imageUrl, aspectMode]);

  if (!isOpen || !imageUrl) return null;

  const getFrameDims = () => {
    const rect = frameRef.current?.getBoundingClientRect();
    return {
      fw: rect?.width || 252,
      fh: rect?.height || 448
    };
  };

  const clampOffset = (nx: number, ny: number, z: number) => {
    if (!naturalSize.w || !naturalSize.h) return { x: nx, y: ny };
    const { fw, fh } = getFrameDims();
    const baseScale = Math.max(fw / naturalSize.w, fh / naturalSize.h);
    const dispW = naturalSize.w * baseScale * z;
    const dispH = naturalSize.h * baseScale * z;
    const maxX = Math.max(0, (dispW - fw) / 2);
    const maxY = Math.max(0, (dispH - fh) / 2);
    return {
      x: Math.min(maxX, Math.max(-maxX, nx)),
      y: Math.min(maxY, Math.max(-maxY, ny))
    };
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      origX: offset.x,
      origY: offset.y
    };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDragging || !dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    setOffset(clampOffset(dragStartRef.current.origX + dx, dragStartRef.current.origY + dy, zoom));
  };

  const handlePointerUp = () => {
    setIsDragging(false);
    dragStartRef.current = null;
  };

  const handleZoomChange = (newZoom: number) => {
    setZoom(newZoom);
    setOffset((prev) => clampOffset(prev.x, prev.y, newZoom));
  };

  const loadForCanvas = async (src: string): Promise<HTMLImageElement> => {
    const loadImg = (url: string, withCors: boolean) =>
      new Promise<HTMLImageElement>((resolve, reject) => {
        const img = new Image();
        if (withCors) img.crossOrigin = 'anonymous';
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error('Failed to load image'));
        img.src = url;
      });

    if (src.startsWith('data:') || src.startsWith('/')) {
      return await loadImg(src, false);
    }

    // Use local/vercel image proxy so canvas export never hits CORS taint
    const proxied = `/api/image-proxy?url=${encodeURIComponent(src)}`;
    try {
      return await loadImg(proxied, true);
    } catch {
      return await loadImg(src, true);
    }
  };

  const handleSaveCrop = async () => {
    setIsSaving(true);
    setErrorMsg(null);
    try {
      const img = await loadForCanvas(imageUrl);
      const { fw, fh } = getFrameDims();

      const targetW = cfg.targetW;
      const targetH = cfg.targetH;
      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas unavailable');

      const baseScale = Math.max(fw / img.naturalWidth, fh / img.naturalHeight);
      const totalScale = baseScale * zoom;
      const dispW = img.naturalWidth * totalScale;
      const dispH = img.naturalHeight * totalScale;

      // Top-left of image relative to frame
      const imgLeftInFrame = (fw - dispW) / 2 + offset.x;
      const imgTopInFrame = (fh - dispH) / 2 + offset.y;

      // Map frame [0, fw] x [0, fh] into source image coordinates
      const sx = -imgLeftInFrame / totalScale;
      const sy = -imgTopInFrame / totalScale;
      const sw = fw / totalScale;
      const sh = fh / totalScale;

      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, targetW, targetH);
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, targetW, targetH);

      const croppedDataUrl = canvas.toDataURL('image/jpeg', 0.86);
      onSave(croppedDataUrl);
      onClose();
    } catch {
      setErrorMsg(
        lang === 'km'
          ? 'មិនអាចកាត់រូបភាពនេះបានទេ (សូមពិនិត្យ Link រូបភាព ឬសាកល្បង Upload ផ្ទាល់)'
          : 'Could not crop this image (CORS or broken URL).'
      );
    } finally {
      setIsSaving(false);
    }
  };

  const { fw, fh } = getFrameDims();
  const baseScale = naturalSize.w && naturalSize.h
    ? Math.max(fw / naturalSize.w, fh / naturalSize.h)
    : 1;
  const imgDisplayW = naturalSize.w ? naturalSize.w * baseScale * zoom : undefined;
  const imgDisplayH = naturalSize.h ? naturalSize.h * baseScale * zoom : undefined;

  return (
    <div
      className="fixed inset-0 z-[70] bg-black/75 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-3xl max-w-md w-full p-5 shadow-2xl border border-[#EAE6E1] space-y-4 font-battambang"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-gray-900 text-sm font-medium">
            <Crop className="w-4 h-4 text-[#D4AF37]" />
            <span>{lang === 'km' ? cfg.titleKm : cfg.titleEn}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-600 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-[11px] text-gray-500 flex items-center gap-1.5">
          <Move className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
          <span>{lang === 'km' ? cfg.descKm : cfg.descEn}</span>
        </p>

        {/* Interactive Crop Frame */}
        <div className="flex justify-center">
          <div
            ref={frameRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className={`relative ${cfg.frameClass} rounded-2xl overflow-hidden bg-black border-2 border-[#D4AF37] shadow-lg cursor-grab active:cursor-grabbing touch-none select-none`}
          >
            <img
              src={imageUrl}
              alt="Crop preview"
              draggable={false}
              onLoad={(e) => {
                const el = e.currentTarget;
                setNaturalSize({ w: el.naturalWidth, h: el.naturalHeight });
              }}
              style={
                imgDisplayW && imgDisplayH
                  ? {
                      width: `${imgDisplayW}px`,
                      height: `${imgDisplayH}px`,
                      maxWidth: 'none',
                      position: 'absolute',
                      left: `calc(50% + ${offset.x}px)`,
                      top: `calc(50% + ${offset.y}px)`,
                      transform: 'translate(-50%, -50%)'
                    }
                  : {
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover'
                    }
              }
            />

            {/* Rule-of-thirds & center crosshair guides */}
            <div className="absolute inset-0 pointer-events-none">
              <div className="absolute left-1/3 top-0 bottom-0 w-px bg-white/20" />
              <div className="absolute left-2/3 top-0 bottom-0 w-px bg-white/20" />
              <div className="absolute top-1/3 left-0 right-0 h-px bg-white/20" />
              <div className="absolute top-2/3 left-0 right-0 h-px bg-white/20" />
              <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-5 h-5 rounded-full border border-amber-300/80" />
            </div>
          </div>
        </div>

        {/* Zoom Control */}
        <div className="flex items-center gap-3 px-1">
          <ZoomIn className="w-4 h-4 text-gray-500 shrink-0" />
          <input
            type="range"
            min={1}
            max={2.5}
            step={0.05}
            value={zoom}
            onChange={(e) => handleZoomChange(parseFloat(e.target.value))}
            className="flex-1 accent-[#D4AF37] cursor-pointer"
          />
          <button
            type="button"
            onClick={() => {
              setZoom(1);
              setOffset({ x: 0, y: 0 });
            }}
            className="px-2.5 py-1 text-[11px] bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg flex items-center gap-1 cursor-pointer shrink-0"
            title={lang === 'km' ? 'ដាក់កណ្ដាល' : 'Reset'}
          >
            <RotateCcw className="w-3 h-3" />
            <span>{lang === 'km' ? 'កណ្ដាល' : 'Center'}</span>
          </button>
        </div>

        {errorMsg && (
          <p className="text-xs text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
            {errorMsg}
          </p>
        )}

        {/* Footer Actions */}
        <div className="flex gap-2 pt-1">
          <button
            type="button"
            disabled={isSaving}
            onClick={handleSaveCrop}
            className="flex-1 py-2.5 px-4 bg-gradient-to-r from-[#D4AF37] to-[#B8962D] hover:brightness-110 disabled:opacity-60 text-white rounded-xl text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
          >
            {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
            <span>{lang === 'km' ? 'រក្សាទុកការកាត់រូប' : 'Save Crop'}</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="py-2.5 px-4 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-xs font-normal cursor-pointer"
          >
            {lang === 'km' ? 'បោះបង់' : 'Cancel'}
          </button>
        </div>
      </div>
    </div>
  );
};
