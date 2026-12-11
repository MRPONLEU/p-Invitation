import React, { useRef, useState } from 'react';
import { toPng } from 'html-to-image';
import { CoupleEvent, Guest, Language } from '../../types';
import { formatImageUrl, handleImageError } from '../../utils/imageHelper';
import { Calendar, MapPin, Heart, Download, Copy, Check, X, QrCode, Loader2 } from 'lucide-react';

interface GuestNameCardModalProps {
  guest: Guest | null;
  couple: CoupleEvent;
  guestInviteUrl: string;
  socialMessage: string;
  isCopied: boolean;
  lang: Language;
  onCopy: () => void;
  onClose: () => void;
}

export const GuestNameCardModal: React.FC<GuestNameCardModalProps> = ({
  guest,
  couple,
  guestInviteUrl,
  isCopied,
  lang,
  onCopy,
  onClose
}) => {
  const [isDownloading, setIsDownloading] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);
  const coverImgRef = useRef<HTMLImageElement>(null);

  if (!guest) return null;

  const guestFullName = [guest.titleKh, guest.fullNameKh].filter(Boolean).join(' ').trim();
  const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=320x320&data=${encodeURIComponent(guestInviteUrl)}`;
  const coverSrc = formatImageUrl(couple.coverPhoto);

  const toDataUrlViaProxy = async (src: string): Promise<string | null> => {
    try {
      const res = await fetch(`/api/image-proxy?url=${encodeURIComponent(src)}`);
      if (!res.ok) return null;
      const blob = await res.blob();
      return await new Promise((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(typeof reader.result === 'string' ? reader.result : null);
        reader.onerror = () => resolve(null);
        reader.readAsDataURL(blob);
      });
    } catch {
      return null;
    }
  };

  const handleDownloadCard = async () => {
    if (!cardRef.current) return;
    setIsDownloading(true);
    const originalCoverSrc = coverImgRef.current?.src || '';
    try {
      if (document.fonts && document.fonts.ready) {
        await document.fonts.ready;
      }

      if (coverImgRef.current && originalCoverSrc && /^https?:\/\//i.test(originalCoverSrc)) {
        const proxiedDataUrl = await toDataUrlViaProxy(originalCoverSrc);
        if (proxiedDataUrl) {
          coverImgRef.current.src = proxiedDataUrl;
        }
      }

      let dataUrl = '';
      try {
        dataUrl = await toPng(cardRef.current, {
          pixelRatio: 3,
          cacheBust: true
        });
      } catch {
        dataUrl = await toPng(cardRef.current, {
          pixelRatio: 3,
          skipFonts: true
        });
      }

      const link = document.createElement('a');
      link.download = `invitation-card-${guest.code || guest.id}.png`;
      link.href = dataUrl;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } finally {
      if (coverImgRef.current && originalCoverSrc && coverImgRef.current.src !== originalCoverSrc) {
        coverImgRef.current.src = originalCoverSrc;
      }
      setIsDownloading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-3xl max-w-lg w-full p-4 sm:p-6 shadow-2xl border border-[#EAE6E1] space-y-4 font-battambang"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-[#8C6D1F] text-sm font-medium">
            <QrCode className="w-4 h-4 text-[#D4AF37]" />
            <span>{lang === 'km' ? 'កាតអញ្ជើញភ្ញៀវ (Name Card)' : 'Guest Invitation Card'}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-600 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Name Card Live Preview (White background, no border on exported PNG) */}
        <div className="rounded-2xl shadow-lg border border-gray-200 overflow-hidden">
          <div
            ref={cardRef}
            style={{ backgroundColor: '#ffffff' }}
            className="relative w-full aspect-[7/4] overflow-hidden bg-white select-none"
          >
          {/* Top-Right Angled Banner */}
          <div
            className="absolute top-0 right-0 w-[68%] h-[38%] bg-gradient-to-br from-[#D91B5C] to-[#9F1239] text-white flex flex-col justify-center items-end pr-4 sm:pr-6 pl-8"
            style={{ clipPath: 'polygon(0 0, 100% 0, 100% 100%, 16% 100%)' }}
          >
            <span className="text-[10px] sm:text-xs text-[#FDE68A]">
              {lang === 'km' ? 'សូមគោរពអញ្ជើញ' : 'Cordially Invited'}
            </span>
            <h4 className="text-sm sm:text-lg font-bold truncate max-w-full leading-tight">
              {guestFullName || (lang === 'km' ? 'ភ្ញៀវកិត្តិយស' : 'Honored Guest')}
            </h4>
            <span className="text-[9px] sm:text-[11px] text-white/90">
              {lang === 'km' ? 'សិរីមង្គលអាពាហ៍ពិពាហ៍' : 'Wedding Celebration'}
            </span>
          </div>

          {/* Top-Left Cover Photo */}
          <div className="absolute top-3 sm:top-4 left-4 sm:left-6">
            <img
              ref={coverImgRef}
              src={coverSrc}
              alt={couple.groomNameKh}
              onError={(e) => handleImageError(e)}
              className="w-16 h-16 sm:w-24 sm:h-24 rounded-full object-cover border-2 sm:border-4 border-[#D4AF37] shadow-md bg-[#FAF0D7]"
            />
          </div>

          {/* Bottom-Left Details */}
          <div className="absolute bottom-3 sm:bottom-5 left-4 sm:left-6 right-[36%] space-y-1.5 sm:space-y-2.5">
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-5 h-5 sm:w-6 sm:h-6 rounded-md bg-rose-600 text-white flex items-center justify-center shrink-0">
                <Heart className="w-3 h-3 sm:w-3.5 sm:h-3.5 fill-current" />
              </span>
              <span className="text-[11px] sm:text-sm font-semibold text-gray-900 truncate">
                {couple.groomNameKh} &amp; {couple.brideNameKh}
              </span>
            </div>

            <div className="flex items-center gap-2 min-w-0">
              <span className="w-5 h-5 sm:w-6 sm:h-6 rounded-md bg-amber-600 text-white flex items-center justify-center shrink-0">
                <Calendar className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
              </span>
              <span className="text-[10px] sm:text-xs text-gray-700 font-mono truncate">
                {couple.weddingDate || couple.weddingDateKh}
              </span>
            </div>

            <div className="flex items-center gap-2 min-w-0">
              <span className="w-5 h-5 sm:w-6 sm:h-6 rounded-md bg-emerald-600 text-white flex items-center justify-center shrink-0">
                <MapPin className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
              </span>
              <span className="text-[10px] sm:text-xs text-gray-700 truncate">
                {couple.venueNameKh}
              </span>
            </div>
          </div>

          {/* Bottom-Right QR Code */}
          <div className="absolute bottom-2.5 sm:bottom-3.5 right-3 sm:right-5 flex flex-col items-center gap-1">
            <div className="p-1.5 rounded-xl bg-white border-2 border-rose-600 shadow-sm">
              <img
                src={qrImageUrl}
                alt={guestFullName}
                crossOrigin="anonymous"
                className="w-16 h-16 sm:w-22 sm:h-22 object-contain"
              />
            </div>
            <span className="text-[9px] sm:text-[11px] font-medium text-rose-700 leading-none">
              {lang === 'km' ? 'ស្កេនដើម្បីបើកធៀប' : 'Scan to Open'}
            </span>
          </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-2 pt-1">
          <button
            type="button"
            disabled={isDownloading}
            onClick={handleDownloadCard}
            className="flex-1 py-2.5 px-4 bg-gradient-to-r from-[#FF0055] to-[#FF1B6B] hover:brightness-110 disabled:opacity-60 text-white rounded-xl text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
          >
            {isDownloading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
            <span>{lang === 'km' ? 'ទាញយកជារូបភាព (PNG)' : 'Download Image (PNG)'}</span>
          </button>

          <button
            type="button"
            onClick={onCopy}
            className="py-2.5 px-4 bg-[#FAF8F3] hover:bg-[#F3ECE0] text-[#8C6D1F] border border-[#DFBA49]/60 rounded-xl text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer"
          >
            {isCopied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
            <span>{isCopied ? (lang === 'km' ? 'បានចម្លង!' : 'Copied!') : (lang === 'km' ? 'ចម្លងសារ & Link' : 'Copy Link')}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
