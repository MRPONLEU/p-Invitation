import React, { useState } from 'react';
import { Template, CoupleEvent, Guest, GuestWish, AgendaItem, BankAccount, Language, MusicTrack } from '../../types';
import { audioSynthesizer } from '../../utils/audioSynthesizer';
import { formatImageUrl, handleImageError } from '../../utils/imageHelper';
import { TelegramIcon } from '../icons/TelegramIcon';
import { 
  Heart, 
  Palette, 
  Users, 
  MessageSquareHeart, 
  Copy, 
  Check, 
  Send, 
  Share2, 
  Eye, 
  Plus, 
  Trash2, 
  Edit3, 
  Search, 
  Filter, 
  Calendar, 
  MapPin, 
  Clock, 
  QrCode, 
  Image as ImageIcon, 
  Sparkles, 
  CheckCircle2, 
  Music, 
  Upload, 
  ExternalLink,
  Download,
  Smartphone,
  ChevronRight,
  Info,
  ShieldCheck,
  X,
  MoreVertical,
  Facebook,
  Phone,
  MessageCircle,
  Play,
  Pause,
  Volume2,
  Tag,
  Star,
  BookOpen,
  Globe,
  LayoutDashboard,
  Settings,
  KeyRound
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { getGuestInvitationUrl, getAppBaseUrl } from '../../utils/urlHelper';
import { ShareGuideModal } from '../ShareGuideModal';
import { GuestNameCardModal } from './GuestNameCardModal';
import { requestAppFullscreen } from '../../utils/fullscreen';

interface CoupleDashboardProps {
  couple: CoupleEvent;
  setCouples: React.Dispatch<React.SetStateAction<CoupleEvent[]>>;
  templates: Template[];
  musicTracks?: MusicTrack[];
  onPreviewGuest: (guestCode?: string) => void;
  lang: Language;
  activeTab?: 'overview' | 'template' | 'settings' | 'guests' | 'wishes';
  onTabChange?: (tab: 'overview' | 'template' | 'settings' | 'guests' | 'wishes') => void;
  onGoToAdmin?: () => void;
}

export const CoupleDashboard: React.FC<CoupleDashboardProps> = ({
  couple,
  setCouples,
  templates,
  musicTracks = [],
  onPreviewGuest,
  lang,
  activeTab: controlledTab,
  onTabChange,
  onGoToAdmin,
}) => {
  const [internalTab, setInternalTab] = useState<'overview' | 'template' | 'settings' | 'guests' | 'wishes'>('overview');
  const activeTab = controlledTab ?? internalTab;
  const setActiveTab = (tab: 'overview' | 'template' | 'settings' | 'guests' | 'wishes') => {
    setInternalTab(tab);
    if (onTabChange) {
      onTabChange(tab);
    }
  };
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [playingMusicTrackId, setPlayingMusicTrackId] = useState<string | null>(null);
  const [musicCategoryFilter, setMusicCategoryFilter] = useState<string>('all');
  const [musicSearchQuery, setMusicSearchQuery] = useState<string>('');

  const handleTogglePlayMusicTrack = (trackId: string, customAudioUrl?: string) => {
    if (playingMusicTrackId === trackId) {
      audioSynthesizer.stop();
      setPlayingMusicTrackId(null);
    } else {
      const track = musicTracks.find(t => t.id === trackId);
      audioSynthesizer.stop();
      audioSynthesizer.start(customAudioUrl || track?.audioUrl);
      setPlayingMusicTrackId(trackId);
    }
  };
  const [openMenuGuestId, setOpenMenuGuestId] = useState<string | null>(null);
  const [guestSearch, setGuestSearch] = useState('');
  const [guestSideFilter, setGuestSideFilter] = useState<'all' | 'groom' | 'bride' | 'mutual'>('all');
  const [guestStatusFilter, setGuestStatusFilter] = useState<'all' | 'attending' | 'pending' | 'declined'>('all');
  const [showShareGuide, setShowShareGuide] = useState(false);

  // Modal states
  const [isGuestModalOpen, setIsGuestModalOpen] = useState(false);
  const [isBatchImportModalOpen, setIsBatchImportModalOpen] = useState(false);
  const [batchNamesText, setBatchNamesText] = useState('');
  const [editingGuest, setEditingGuest] = useState<Guest | null>(null);
  const [qrGuest, setQrGuest] = useState<Guest | null>(null);
  const [selectedWish, setSelectedWish] = useState<GuestWish | null>(null);

  // New Guest Form
  const [guestForm, setGuestForm] = useState<Partial<Guest>>({
    titleKh: 'លោក',
    titleEn: 'Mr.',
    fullNameKh: '',
    fullNameEn: '',
    phone: '',
    side: 'groom',
    category: 'Friend',
    paxExpected: 2,
    tableNumber: '',
    specialNote: ''
  });

  // Current active template
  const activeTemplate = templates.find(t => t.id === couple.templateId) || templates[0];

  // Helper to format guest display name politely
  const formatGuestDisplayName = (guest?: Guest | null): string => {
    if (!guest) return 'ឯកឧត្តម លោកជំទាវ លោក លោកស្រី អ្នកនាងកញ្ញា';
    const name = guest.fullNameKh || guest.fullNameEn || 'ភ្ញៀវកិត្តិយស';
    const title = guest.titleKh || '';
    if (name.startsWith(title)) {
      return name;
    }
    return title ? `${title} ${name}` : name;
  };

  // Save notification state
  const [saveToast, setSaveToast] = useState(false);
  const [copyToastMessage, setCopyToastMessage] = useState<string | null>(null);

  // Wish deletion states
  const [deletingWishId, setDeletingWishId] = useState<string | null>(null);
  const [showClearAllWishesConfirm, setShowClearAllWishesConfirm] = useState(false);

  // Helper to delete an individual wish
  const handleDeleteWish = (wishId: string) => {
    updateCouple(prev => ({
      ...prev,
      wishes: (prev.wishes || []).filter(w => w.id !== wishId)
    }));
    setDeletingWishId(null);
  };

  // Helper to clear all wishes
  const handleClearAllWishes = () => {
    updateCouple(prev => ({
      ...prev,
      wishes: []
    }));
    setShowClearAllWishesConfirm(false);
  };

  // Helper to update current couple data
  const updateCouple = (updater: (prev: CoupleEvent) => CoupleEvent) => {
    setCouples(prev => prev.map(c => c.id === couple.id ? updater(c) : c));
    setSaveToast(true);
    setTimeout(() => setSaveToast(false), 2000);
  };

  // Copy helper with feedback
  const handleCopy = (text: string, key: string, toastLabel?: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setCopyToastMessage(toastLabel || 'បានចម្លងសារអញ្ជើញរួចរាល់! លោកអ្នកអាចចុច Paste (Ctrl+V) ក្នុង Telegram បានភ្លាមៗ');
    setTimeout(() => {
      setCopiedKey(null);
      setCopyToastMessage(null);
    }, 2800);
  };

  // Generate Shortest Personalized Invitation Link for a guest
  const getGuestInviteLink = (guestCode: string) => {
    const suffix = guestCode.includes('-') ? (guestCode.split('-').pop() || guestCode) : guestCode;
    const isSuffixUnique =
      suffix.length >= 2 &&
      (couple.guests || []).filter((g) => (g.code || '').split('-').pop() === suffix).length === 1;
    return getGuestInvitationUrl(couple.id, isSuffixUnique ? suffix : guestCode);
  };

  // Copy clean invitation link so Telegram/Messenger shows only the rich Preview Card
  const formatInvitationShareMessage = (_recipientName: string, inviteLink: string) => {
    return inviteLink;
  };

  // Generate Telegram / Social polite invite message
  const getSocialMessage = (guest: Guest) => {
    const inviteLink = getGuestInviteLink(guest.code);
    const guestTitleName = formatGuestDisplayName(guest);
    return formatInvitationShareMessage(guestTitleName, inviteLink);
  };

  // Generate Direct 1-Click Telegram Share
  const handleDirectTelegramShare = (targetGuest?: Guest | null) => {
    const guestCode = targetGuest?.code || '';
    const inviteLink = getGuestInvitationUrl(couple.id, guestCode || undefined);

    const recipientName = targetGuest ? formatGuestDisplayName(targetGuest) : 'ឯកឧត្តម លោកជំទាវ លោក លោកស្រី អ្នកនាងកញ្ញា';
    const groom = couple.groomNameKh || '';
    const bride = couple.brideNameKh || '';
    const weddingDateText = couple.weddingDateKh || couple.weddingDate || 'ថ្ងៃទី xx ខែxx ឆ្នាំ២០xx';
    const venueText = couple.venueNameKh || 'គេហដ្ឋានខាងស្រី';

    const fullMessage = formatInvitationShareMessage(recipientName, inviteLink);
    const telegramIntroText = `យើងខ្ញុំ កូនប្រុស ${groom} & កូនស្រី ${bride} មានកិត្តិយសសូមគោរពអញ្ជើញ ${recipientName} ដើម្បីចូលរួមកម្មវិធីអាពាហ៍ពិពាហ៍ របស់យើងខ្ញុំនៅ${weddingDateText} ស្ថិតនៅ${venueText}។ យើងខ្ញុំសង្ឃឹមថាលោកអ្នកនឹងអញ្ជើញចូលរួម សូមអរគុណ!\n\n👉 សូមចុចតំណភ្ជាប់ខាងក្រោមដើម្បីបើកមើលសំបុត្រអញ្ជើញឌីជីថល៖`;

    const telegramShareUrl = `https://t.me/share/url?url=${encodeURIComponent(inviteLink)}&text=${encodeURIComponent(telegramIntroText)}`;

    try {
      navigator.clipboard.writeText(fullMessage);
      setCopiedKey(targetGuest ? `tg_${targetGuest.id}` : 'master_tg');
      setCopyToastMessage(`បានចម្លងសារ និងបើក Telegram ជូន «${recipientName}» រួចរាល់!`);
      setTimeout(() => {
        setCopiedKey(null);
        setCopyToastMessage(null);
      }, 3000);
    } catch {
      // ignore
    }

    window.open(telegramShareUrl, '_blank');
  };

  // Generate Direct Telegram Share Link
  const getTelegramShareUrl = (guest: Guest) => {
    const inviteLink = getGuestInviteLink(guest.code);
    const guestTitleName = formatGuestDisplayName(guest);
    const groom = couple.groomNameKh || '';
    const bride = couple.brideNameKh || '';
    const weddingDateText = couple.weddingDateKh || couple.weddingDate || 'ថ្ងៃទី xx ខែxx ឆ្នាំ២០xx';
    const venueText = couple.venueNameKh || 'គេហដ្ឋានខាងស្រី';

    const text = `យើងខ្ញុំ កូនប្រុស ${groom} & កូនស្រី ${bride} មានកិត្តិយសសូមគោរពអញ្ជើញ ${guestTitleName} ដើម្បីចូលរួមកម្មវិធីអាពាហ៍ពិពាហ៍ របស់យើងខ្ញុំនៅ${weddingDateText} ស្ថិតនៅ${venueText}។ យើងខ្ញុំសង្ឃឹមថាលោកអ្នកនឹងអញ្ជើញចូលរួម សូមអរគុណ!\n\n👉 សូមចុចតំណភ្ជាប់ខាងក្រោមដើម្បីបើកមើលសំបុត្រអញ្ជើញឌីជីថល៖`;
    return `https://t.me/share/url?url=${encodeURIComponent(inviteLink)}&text=${encodeURIComponent(text)}`;
  };

  // Save guest (single)
  const handleSaveGuest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!guestForm.fullNameKh?.trim()) return;

    if (editingGuest) {
      updateCouple(prev => ({
        ...prev,
        guests: prev.guests.map(g => g.id === editingGuest.id ? { ...g, ...guestForm } as Guest : g)
      }));
    } else {
      const uniqueCode = `g-${Date.now().toString(36)}-${Math.floor(Math.random() * 1000)}`;
      const newGuest: Guest = {
        id: `gst_${Date.now()}`,
        code: uniqueCode,
        titleKh: guestForm.titleKh || 'លោក',
        titleEn: guestForm.titleEn || 'Mr.',
        fullNameKh: guestForm.fullNameKh,
        fullNameEn: guestForm.fullNameEn || '',
        phone: guestForm.phone || '',
        side: guestForm.side || 'groom',
        category: guestForm.category || 'Friend',
        paxExpected: Number(guestForm.paxExpected) || 1,
        tableNumber: guestForm.tableNumber || '',
        rsvpStatus: 'pending',
        specialNote: guestForm.specialNote || ''
      };

      updateCouple(prev => ({
        ...prev,
        guests: [newGuest, ...prev.guests]
      }));
    }

    setIsGuestModalOpen(false);
    setEditingGuest(null);
    setGuestForm({
      titleKh: 'លោក',
      titleEn: 'Mr.',
      fullNameKh: '',
      fullNameEn: '',
      phone: '',
      side: 'groom',
      category: 'Friend',
      paxExpected: 2,
      tableNumber: '',
      specialNote: ''
    });
  };

  // Batch import guests
  const handleBatchImport = () => {
    const lines = batchNamesText.split('\n').map(l => l.trim()).filter(Boolean);
    if (lines.length === 0) return;

    const newGuests: Guest[] = lines.map((line, idx) => {
      // Check if title is prefix
      let titleKh = 'លោក';
      let cleanName = line;
      const titles = ['ឯកឧត្តម', 'លោកជំទាវ', 'លោក', 'លោកស្រី', 'អ្នកនាង', 'កញ្ញា', 'លោកពូ', 'អ្នកមីង', 'មិត្ត'];
      for (const t of titles) {
        if (line.startsWith(t)) {
          titleKh = t;
          cleanName = line.replace(t, '').trim();
          break;
        }
      }

      return {
        id: `gst_b_${Date.now()}_${idx}`,
        code: `inv-${Date.now().toString(36)}-${idx + 1}`,
        titleKh,
        titleEn: 'Guest',
        fullNameKh: cleanName || line,
        side: 'mutual',
        category: 'Friend',
        paxExpected: 2,
        rsvpStatus: 'pending'
      };
    });

    updateCouple(prev => ({
      ...prev,
      guests: [...newGuests, ...prev.guests]
    }));

    setBatchNamesText('');
    setIsBatchImportModalOpen(false);
    try { confetti({ particleCount: 50, spread: 60, origin: { y: 0.7 } }); } catch {}
  };

  // Filtered guest list
  const guestsList = couple.guests || [];
  const filteredGuests = guestsList.filter(g => {
    const q = (guestSearch || '').toLowerCase();
    const matchSearch = (g.fullNameKh || '').toLowerCase().includes(q) ||
                        (g.fullNameEn || '').toLowerCase().includes(q) ||
                        (g.phone && g.phone.includes(guestSearch)) ||
                        (g.titleKh && g.titleKh.includes(guestSearch));
    const matchSide = guestSideFilter === 'all' || g.side === guestSideFilter;
    const matchStatus = guestStatusFilter === 'all' || g.rsvpStatus === guestStatusFilter;
    return matchSearch && matchSide && matchStatus;
  });

  // Calculate stats
  const totalGuests = guestsList.length;
  const attendingGuests = guestsList.filter(g => g.rsvpStatus === 'attending');
  const totalAttendingPax = attendingGuests.reduce((acc, g) => acc + (g.attendeesCount || g.paxExpected || 1), 0);
  const pendingCount = guestsList.filter(g => g.rsvpStatus === 'pending').length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 relative">
      
      {/* TOAST NOTIFICATION WHEN INFO IS SAVED */}
      {saveToast && (
        <div className="fixed bottom-6 right-6 z-50 bg-emerald-900/90 backdrop-blur-md text-white px-4 py-2.5 rounded-2xl shadow-xl border border-emerald-500/40 flex items-center gap-2 text-xs font-normal animate-bounce">
          <Check className="w-4 h-4 text-emerald-400" />
          <span>{lang === 'km' ? 'បានរក្សាទុកព័ត៌មានជោគជ័យ!' : 'Changes saved successfully!'}</span>
        </div>
      )}



      {/* ========================================================================= */}
      {/* PAGE: គ្រប់គ្រងទូទៅ (DEDICATED OVERVIEW DASHBOARD)                        */}
      {/* ========================================================================= */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          
          {/* Couple Bento Hero Card - Centered Badge Layout */}
          <div className="bg-white border border-[#EAE6E1] rounded-3xl shadow-xs relative overflow-hidden">
            
            {/* Top Straight Banner */}
            <div className="relative bg-gradient-to-br from-[#065F46] via-[#047857] to-[#059669] pt-5 pb-16 px-6 text-center text-white border-b-4 border-[#D4AF37]">
              <h3 className="text-lg sm:text-xl font-normal font-khmer-title text-[#FDE68A] tracking-wide">
                សិរីមង្គលអាពាហ៍ពិពាហ៍
              </h3>
              <p className="text-[11px] sm:text-xs text-white/95 uppercase tracking-[0.22em] font-serif-luxury mt-1">
                Wedding Celebration
              </p>
            </div>

            {/* Centered Overlapping Circular Photo + Name Below */}
            <div className="px-6 pb-6 -mt-12 sm:-mt-14 relative z-10 flex flex-col items-center text-center">
              <div className="relative">
                <img 
                  src={formatImageUrl(couple.coverPhoto)} 
                  alt={couple.groomNameKh} 
                  onError={(e) => handleImageError(e)}
                  className="w-24 h-24 sm:w-28 sm:h-28 rounded-full object-cover border-4 border-white ring-2 ring-[#D4AF37] shadow-lg bg-white"
                />
                <span className="absolute bottom-0.5 right-0.5 w-7 h-7 rounded-full bg-gradient-to-r from-[#D4AF37] to-[#B8962D] border-2 border-white text-white flex items-center justify-center text-xs font-normal shadow-xs">
                  💍
                </span>
              </div>

              <h2 className="text-xl sm:text-2xl font-normal text-gray-900 font-khmer-title mt-3 tracking-tight">
                {couple.groomNameKh} <span className="text-[#D4AF37]">&amp;</span> {couple.brideNameKh}
              </h2>

              <div className="flex items-center justify-center gap-2 text-xs text-gray-600 mt-1.5 font-mono">
                <Calendar className="w-3.5 h-3.5 text-[#D4AF37]" />
                <span>{couple.weddingDate}</span>
              </div>

              <p className="text-xs text-gray-500 mt-1">
                {couple.venueNameKh}
              </p>
            </div>

            {/* Quick Bento Stats Bar */}
            <div className="px-6 pb-6 grid grid-cols-2 sm:grid-cols-4 gap-3 pt-5 border-t border-gray-100">
              <button
                type="button"
                onClick={() => setActiveTab('guests')}
                className="bg-gradient-to-br from-[#1D6FF2] to-[#0A54C9] text-white p-3.5 rounded-2xl shadow-md shadow-blue-500/20 hover:brightness-105 active:scale-[0.98] transition-all cursor-pointer text-left"
              >
                <span className="text-[11px] text-blue-100 font-normal block">{lang === 'km' ? 'ភ្ញៀវសរុប' : 'Total Invited'}</span>
                <div className="text-xl font-bold mt-1">{totalGuests} <span className="text-xs font-normal text-blue-100">{lang === 'km' ? 'នាក់' : 'guests'}</span></div>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('guests')}
                className="bg-gradient-to-br from-[#059669] to-[#10B981] text-white p-3.5 rounded-2xl shadow-md shadow-emerald-500/20 hover:brightness-105 active:scale-[0.98] transition-all cursor-pointer text-left"
              >
                <span className="text-[11px] text-emerald-100 font-normal block">{lang === 'km' ? 'បានឆ្លើយតបចូលរួម' : 'Confirmed Pax'}</span>
                <div className="text-xl font-bold mt-1">{totalAttendingPax} <span className="text-xs font-normal text-emerald-100">{lang === 'km' ? 'នាក់' : 'pax'}</span></div>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('guests')}
                className="bg-gradient-to-br from-[#EA580C] to-[#F59E0B] text-white p-3.5 rounded-2xl shadow-md shadow-orange-500/20 hover:brightness-105 active:scale-[0.98] transition-all cursor-pointer text-left"
              >
                <span className="text-[11px] text-orange-100 font-normal block">{lang === 'km' ? 'រង់ចាំឆ្លើយតប' : 'Pending RSVPs'}</span>
                <div className="text-xl font-bold mt-1">{pendingCount} <span className="text-xs font-normal text-orange-100">{lang === 'km' ? 'នាក់' : 'pending'}</span></div>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('wishes')}
                className="bg-gradient-to-br from-[#7C3AED] to-[#A855F7] text-white p-3.5 rounded-2xl shadow-md shadow-purple-500/20 hover:brightness-105 active:scale-[0.98] transition-all cursor-pointer text-left"
              >
                <span className="text-[11px] text-purple-100 font-normal block">{lang === 'km' ? 'ពាក្យជូនពរ' : 'Guest Wishes'}</span>
                <div className="text-xl font-bold mt-1">{(couple.wishes || []).length} <span className="text-xs font-normal text-purple-100">{lang === 'km' ? 'សារ' : 'wishes'}</span></div>
              </button>
            </div>

          </div>

          {/* Quick Share Link & Recent RSVPs Section */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* Share Public Invitation Card */}
            <div className="bg-gradient-to-br from-[#0B132B] to-[#1C2A4A] rounded-3xl p-6 text-white shadow-md flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 text-pink-400 text-xs font-normal uppercase tracking-wider">
                  <Share2 className="w-4 h-4" />
                  <span>{lang === 'km' ? 'ចែករំលែកសំបុត្រអញ្ជើញ' : 'Share Invitation'}</span>
                </div>
                <h3 className="text-lg font-normal mt-2 text-white font-khmer-title">
                  {lang === 'km' ? 'តំណភ្ជាប់សំបុត្រមេ' : 'Master Invitation Link'}
                </h3>
                <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                  {lang === 'km' ? 'ប្រើប្រាស់តំណភ្ជាប់នេះ ដើម្បីផ្ញើជូនភ្ញៀវទូទៅ ឬបង្ហោះលើបណ្តាញសង្គម' : 'Share this public link anywhere or post to social media'}
                </p>

                <div className="mt-4 p-3 bg-black/30 rounded-xl border border-white/10 flex items-center justify-between gap-2">
                  <span className="text-xs text-slate-300 truncate font-mono">
                    {getGuestInvitationUrl(couple.id)}
                  </span>
                  <button
                    onClick={() => handleCopy(getGuestInvitationUrl(couple.id), 'public_qr_link')}
                    className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer shrink-0"
                    title="Copy Link"
                  >
                    {copiedKey === 'public_qr_link' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>

                {/* Quick Telegram Share for Master Link */}
                <div className="mt-3 flex items-center gap-2">
                  <button
                    onClick={() => handleDirectTelegramShare(null)}
                    className="flex-1 py-2 px-3 rounded-xl bg-sky-500 hover:bg-sky-600 text-white font-medium text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-xs"
                  >
                    <TelegramIcon className="w-3.5 h-3.5" />
                    <span>{lang === 'km' ? 'ផ្ញើតាម Telegram ភ្លាមៗ' : 'Share to Telegram'}</span>
                  </button>
                  <button
                    onClick={() => handleCopy(formatInvitationShareMessage('ឯកឧត្តម លោកជំទាវ លោក លោកស្រី អ្នកនាងកញ្ញា', getGuestInvitationUrl(couple.id)), 'master_msg')}
                    className="py-2 px-3 rounded-xl bg-white/10 hover:bg-white/20 text-slate-200 text-xs flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
                    title={lang === 'km' ? 'ចម្លងសារអញ្ជើញទូទៅ' : 'Copy Message'}
                  >
                    {copiedKey === 'master_msg' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{lang === 'km' ? 'ចម្លងសារ' : 'Copy Msg'}</span>
                  </button>
                </div>
              </div>

              <div className="mt-6 pt-5 border-t border-white/10 flex items-center justify-between">
                <button
                  onClick={() => {
                    requestAppFullscreen();
                    onPreviewGuest();
                  }}
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#FF1B6B] to-[#FF4585] text-white text-xs font-normal hover:brightness-110 flex items-center gap-1.5 transition-all cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>{lang === 'km' ? 'មើលធៀប' : 'Open Preview'}</span>
                </button>
                <span className="text-[11px] text-slate-400 font-medium">
                  {lang === 'km' ? 'បង្ហាញដូចទូរស័ព្ទពិត' : 'Live Phone Preview'}
                </span>
              </div>
            </div>

            {/* Recent RSVPs & Wishes Feed */}
            <div className="lg:col-span-2 bg-white border border-[#EAE6E1] rounded-3xl p-6 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between pb-3 border-b border-gray-100">
                  <div className="flex items-center gap-2">
                    <MessageSquareHeart className="w-4 h-4 text-[#FF1B6B]" />
                    <h3 className="text-sm font-normal text-gray-900">
                      {lang === 'km' ? 'សារជូនពរថ្មីៗចុងក្រោយ' : 'Recent Wishes & RSVPs'}
                    </h3>
                  </div>
                  <button
                    onClick={() => setActiveTab('wishes')}
                    className="text-xs font-normal text-[#FF1B6B] hover:underline cursor-pointer"
                  >
                    {lang === 'km' ? 'មើលទាំងអស់' : 'View All'} ({(couple.wishes || []).length})
                  </button>
                </div>

                <div className="mt-4 space-y-3">
                  {(couple.wishes || []).slice(0, 3).map((w) => (
                    <div key={w.id} className="p-3.5 bg-[#FAF9F6] rounded-2xl border border-gray-100 flex items-start gap-3 group relative">
                      <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-pink-500 to-amber-400 text-white flex items-center justify-center text-xs font-normal shrink-0">
                        {w.guestName ? w.guestName.charAt(0) : '❤️'}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <h4 className="text-xs font-normal text-gray-900 truncate">
                            {w.guestName}
                          </h4>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <span className="text-[10px] text-gray-400">{w.date}</span>
                            <button
                              type="button"
                              onClick={() => handleDeleteWish(w.id)}
                              className="text-gray-400 hover:text-rose-600 p-0.5 rounded transition-colors cursor-pointer"
                              title={lang === 'km' ? 'លុបសារ' : 'Delete'}
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                        <p className="text-xs text-gray-600 mt-0.5 line-clamp-2 leading-relaxed">
                          "{w.message}"
                        </p>
                      </div>
                    </div>
                  ))}

                  {(couple.wishes || []).length === 0 && (
                    <div className="py-8 text-center text-gray-400 text-xs">
                      <MessageSquareHeart className="w-8 h-8 mx-auto mb-2 opacity-30 text-gray-400" />
                      <p>{lang === 'km' ? 'មិនទាន់មានសារជូនពរនៅឡើយទេ' : 'No wishes received yet'}</p>
                    </div>
                  )}
                </div>
              </div>

              <div className="pt-4 mt-4 border-t border-gray-100 flex items-center justify-between text-xs text-gray-500">
                <span>{lang === 'km' ? 'ចំនួនអ្នកឆ្លើយតបចូលរួមសរុប៖' : 'Total Confirmed Attendees:'} <strong className="text-emerald-700 font-normal">{totalAttendingPax} នាក់</strong></span>
                <button 
                  onClick={() => setActiveTab('guests')}
                  className="font-normal text-[#8C6D1F] hover:underline cursor-pointer"
                >
                  {lang === 'km' ? 'ពិនិត្យបញ្ជីភ្ញៀវ' : 'Check Guest List'} &rarr;
                </button>
              </div>
            </div>

          </div>

        </div>
      )}

      {/* ========================================================================= */}
      {/* PAGE: បញ្ជីភ្ញៀវ (DEDICATED GUEST LIST PAGE)                               */}
      {/* ========================================================================= */}
      {activeTab === 'guests' && (
        <div className="space-y-6">
          
          {/* Summary Banner Card with Add Button */}
          {(() => {
            const attendingCount = filteredGuests.filter(g => g.rsvpStatus === 'attending').length;
            const pendingCount = filteredGuests.filter(g => g.rsvpStatus !== 'attending' && g.rsvpStatus !== 'declined').length;
            const attendingPct = filteredGuests.length > 0 ? Math.round((attendingCount / filteredGuests.length) * 100) : 0;
            return (
              <div className="rounded-2xl bg-gradient-to-r from-[#FF0055] via-[#FF1B6B] to-[#FF4585] p-5 sm:p-6 text-white shadow-lg shadow-pink-500/25 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm text-pink-100 font-normal">
                    {lang === 'km' ? 'ភ្ញៀវកិត្តិយសសរុប' : 'Total Guests'}
                  </p>
                  <div className="text-2xl sm:text-3xl font-bold tracking-tight mt-0.5">
                    {filteredGuests.length} {lang === 'km' ? 'នាក់' : 'Guests'}
                  </div>
                  <p className="text-xs text-pink-100/90 mt-1.5">
                    {lang === 'km'
                      ? `ចូលរួម៖ ${attendingCount} នាក់ (${attendingPct}%) • រង់ចាំ៖ ${pendingCount} នាក់`
                      : `Attending: ${attendingCount} (${attendingPct}%) • Pending: ${pendingCount}`}
                  </p>
                </div>
                <button
                  id="couple-add-single-guest-btn"
                  type="button"
                  onClick={() => {
                    setEditingGuest(null);
                    setGuestForm({
                      titleKh: 'លោក',
                      fullNameKh: '',
                      titleEn: 'Mr.',
                      fullNameEn: '',
                      phone: '',
                      side: 'groom',
                      category: 'VIP',
                      tableNumber: '',
                      paxExpected: 2
                    });
                    setIsGuestModalOpen(true);
                  }}
                  className="px-3.5 py-2.5 sm:px-4 sm:py-3 rounded-2xl bg-white/20 hover:bg-white/30 active:scale-95 border border-white/30 text-white text-xs sm:text-sm font-medium flex items-center gap-1.5 transition-all cursor-pointer shrink-0 shadow-xs"
                  title={lang === 'km' ? 'បញ្ចូលឈ្មោះភ្ញៀវ' : 'Add Guest Name'}
                >
                  <Plus className="w-4 h-4 sm:w-5 sm:h-5" />
                  <span>{lang === 'km' ? 'បន្ថែម' : 'Add'}</span>
                </button>
              </div>
            );
          })()}

          {/* Search Bar */}
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder={lang === 'km' ? 'ស្វែងរកឈ្មោះភ្ញៀវ...' : 'Search guest name...'}
              value={guestSearch}
              onChange={(e) => setGuestSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 text-xs bg-white border border-gray-200/80 rounded-2xl shadow-2xs focus:outline-none focus:ring-1 focus:ring-[#FF1B6B]"
            />
          </div>

          {/* Clean Vertical Guests List (Mobile & Desktop) */}
          <div className="bg-white border border-gray-200/80 rounded-2xl overflow-hidden shadow-xs divide-y divide-gray-100">
            {filteredGuests.length === 0 ? (
              <div className="p-8 text-center text-gray-400 text-xs">
                <Users className="w-8 h-8 mx-auto mb-2 opacity-40 text-gray-400" />
                <p>{lang === 'km' ? 'មិនមានទិន្នន័យភ្ញៀវនៅឡើយទេ' : 'No guests found'}</p>
              </div>
            ) : (
              filteredGuests.map((guest, idx) => {
                const socialMsg = getSocialMessage(guest);
                const isMsgCopied = copiedKey === `msg_${guest.id}`;

                const rowThemes = [
                  { bg: 'bg-[#2185F7]', text: 'text-[#1A6FD4]' },
                  { bg: 'bg-[#9B51E0]', text: 'text-[#8238C9]' },
                  { bg: 'bg-[#F27A1A]', text: 'text-[#C95C0A]' },
                  { bg: 'bg-[#10B981]', text: 'text-[#059669]' },
                  { bg: 'bg-[#EC4899]', text: 'text-[#DB2777]' }
                ];
                const theme = rowThemes[idx % rowThemes.length];
                const initialChar = (guest.fullNameKh || guest.titleKh || 'ភ').trim().charAt(0);
                const sideLabel = guest.side === 'groom'
                  ? (lang === 'km' ? 'ខាងប្រុស' : 'Groom Side')
                  : guest.side === 'bride'
                  ? (lang === 'km' ? 'ខាងស្រី' : 'Bride Side')
                  : (lang === 'km' ? 'ទាំងសងខាង' : 'Both Sides');

                return (
                  <div
                    key={guest.id}
                    className="px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50/80 transition-colors"
                  >
                    {/* Left: Colored Initial Circle + Guest Name & Subtitle */}
                    <div className="flex items-center gap-3.5 min-w-0 flex-1">
                      <div className={`w-11 h-11 rounded-full ${theme.bg} flex items-center justify-center text-white font-semibold text-base shrink-0 shadow-xs`}>
                        {initialChar}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className={`text-sm sm:text-[15px] font-medium truncate ${theme.text}`}>
                          {guest.titleKh ? `${guest.titleKh} ` : ''}{guest.fullNameKh}
                        </div>
                        <div className="text-xs text-gray-500 flex flex-wrap items-center gap-x-2 gap-y-1 mt-0.5">
                          <span className="truncate">
                            {guest.category} • {sideLabel} • {guest.paxExpected} {lang === 'km' ? 'នាក់' : 'pax'}
                          </span>
                          {guest.tableNumber && (
                            <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200/80 text-[10px]">
                              {lang === 'km' ? `តុ ${guest.tableNumber}` : `Table ${guest.tableNumber}`}
                            </span>
                          )}
                          {guest.rsvpStatus === 'attending' ? (
                            <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px]">
                              {lang === 'km' ? 'ចូលរួម' : 'Attending'}
                            </span>
                          ) : guest.rsvpStatus === 'declined' ? (
                            <span className="px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 text-[10px]">
                              {lang === 'km' ? 'មិនអាចចូលរួម' : 'Declined'}
                            </span>
                          ) : null}
                        </div>
                      </div>
                    </div>

                    {/* Right: Mobile Compact Actions */}
                    <div className="flex lg:hidden items-center gap-1.5 shrink-0 relative">
                      <button
                        type="button"
                        onClick={() => setQrGuest(guest)}
                        title={lang === 'km' ? 'បង្ហាញ QR Code ភ្ញៀវ' : 'Show Guest QR Code'}
                        className="p-2 rounded-xl border flex items-center justify-center transition-all cursor-pointer bg-[#FAF8F3] hover:bg-[#F3ECE0] text-[#8C6D1F] border-amber-200/80 shadow-2xs"
                      >
                        <QrCode className="w-3.5 h-3.5 text-[#8C6D1F]" />
                      </button>

                      <button
                        onClick={() => setOpenMenuGuestId(openMenuGuestId === guest.id ? null : guest.id)}
                        title={lang === 'km' ? 'ជម្រើសផ្សេងទៀត' : 'More options'}
                        className={`p-2 rounded-xl border transition-all cursor-pointer ${
                          openMenuGuestId === guest.id
                            ? 'bg-[#1A1A1A] text-white border-black'
                            : 'bg-white hover:bg-gray-100 text-gray-700 border-gray-200 shadow-2xs'
                        }`}
                      >
                        <MoreVertical className="w-4 h-4" />
                      </button>

                      {openMenuGuestId === guest.id && (
                        <>
                          <div 
                            className="fixed inset-0 z-20 cursor-default"
                            onClick={() => setOpenMenuGuestId(null)}
                          />
                          <div className="absolute right-0 top-11 w-48 bg-white border border-[#EAE6E1] rounded-2xl shadow-xl py-1.5 z-30 animate-in fade-in zoom-in-95 duration-150">
                            <button
                              onClick={() => {
                                handleCopy(socialMsg, `msg_${guest.id}`);
                                setOpenMenuGuestId(null);
                              }}
                              className="w-full px-3.5 py-2 text-left text-xs text-gray-700 hover:bg-amber-50 hover:text-[#8C6D1F] flex items-center gap-2 cursor-pointer transition-colors"
                            >
                              <Copy className="w-3.5 h-3.5 text-[#8C6D1F]" />
                              <span>{lang === 'km' ? 'ចម្លងសារ & Link' : 'Copy Message & Link'}</span>
                            </button>
                            <button
                              onClick={() => {
                                onPreviewGuest(guest.code);
                                setOpenMenuGuestId(null);
                              }}
                              className="w-full px-3.5 py-2 text-left text-xs text-gray-700 hover:bg-slate-100 flex items-center gap-2 cursor-pointer transition-colors"
                            >
                              <Eye className="w-3.5 h-3.5 text-slate-600" />
                              <span>{lang === 'km' ? 'មើលសំបុត្រអញ្ជើញ' : 'Preview Card'}</span>
                            </button>
                            <button
                              onClick={() => {
                                setEditingGuest(guest);
                                setGuestForm(guest);
                                setIsGuestModalOpen(true);
                                setOpenMenuGuestId(null);
                              }}
                              className="w-full px-3.5 py-2 text-left text-xs text-gray-700 hover:bg-slate-100 flex items-center gap-2 cursor-pointer transition-colors"
                            >
                              <Edit3 className="w-3.5 h-3.5 text-slate-600" />
                              <span>{lang === 'km' ? 'កែប្រែទិន្នន័យ' : 'Edit Guest'}</span>
                            </button>
                            <div className="my-1 border-t border-gray-100" />
                            <button
                              onClick={() => {
                                updateCouple(prev => ({
                                  ...prev,
                                  guests: prev.guests.filter(g => g.id !== guest.id)
                                }));
                                setOpenMenuGuestId(null);
                              }}
                              className="w-full px-3.5 py-2 text-left text-xs text-rose-600 hover:bg-rose-50 flex items-center gap-2 cursor-pointer transition-colors font-medium"
                            >
                              <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                              <span>{lang === 'km' ? 'លុបឈ្មោះភ្ញៀវ' : 'Delete Guest'}</span>
                            </button>
                          </div>
                        </>
                      )}
                    </div>

                    {/* Right: Desktop Actions */}
                    <div className="hidden lg:flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setQrGuest(guest)}
                        title={lang === 'km' ? 'បង្ហាញ QR Code ភ្ញៀវ' : 'Show Guest QR Code'}
                        className="w-8 h-8 rounded-xl bg-[#FAF8F3] hover:bg-[#F3ECE0] text-[#8C6D1F] border border-[#DFBA49]/60 flex items-center justify-center transition-colors cursor-pointer shadow-2xs"
                      >
                        <QrCode className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleCopy(socialMsg, `msg_${guest.id}`)}
                        title={isMsgCopied ? (lang === 'km' ? 'បានចម្លង!' : 'Copied!') : (lang === 'km' ? 'ចម្លងសារ & Link' : 'Copy Message & Link')}
                        className={`h-8 px-3 rounded-xl border flex items-center gap-1.5 font-medium text-xs transition-all cursor-pointer ${
                          isMsgCopied
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                            : 'bg-[#FAF8F3] hover:bg-[#F3ECE0] text-[#8C6D1F] border-[#DFBA49]/60 shadow-2xs'
                        }`}
                      >
                        {isMsgCopied ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                            <span>{lang === 'km' ? 'បានចម្លង' : 'Copied'}</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>{lang === 'km' ? 'ចម្លង' : 'Copy'}</span>
                          </>
                        )}
                      </button>

                      <button
                        onClick={() => {
                          requestAppFullscreen();
                          onPreviewGuest(guest.code);
                        }}
                        title="Open Live Card as Guest (Full Screen)"
                        className="w-8 h-8 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <Eye className="w-4 h-4" />
                      </button>

                      <button
                        onClick={() => {
                          setEditingGuest(guest);
                          setGuestForm(guest);
                          setIsGuestModalOpen(true);
                        }}
                        title="Edit Guest Info"
                        className="w-8 h-8 rounded-xl hover:bg-gray-100 text-slate-600 flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>

                      <button
                        onClick={() => {
                          updateCouple(prev => ({
                            ...prev,
                            guests: prev.guests.filter(g => g.id !== guest.id)
                          }));
                        }}
                        title="Delete Guest"
                        className="w-8 h-8 rounded-xl hover:bg-rose-50 text-rose-500 flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>

        </div>
      )}

      {/* TAB 2: TEMPLATE SELECTOR & CUSTOMIZER */}
      {activeTab === 'template' && (
        <div className="space-y-6">
          
          {/* Centered Clean Title: ម៉ូតសំបុត្រអញ្ជើញ */}
          <div className="text-center py-2">
            <h3 className="text-xl sm:text-2xl font-normal text-gray-900 font-khmer-title inline-flex items-center justify-center gap-2">
              <span className="w-2.5 h-6 bg-[#D4AF37] rounded-full"></span>
              <span>{lang === 'km' ? 'ម៉ូតសំបុត្រអញ្ជើញ' : 'Wedding Invitation Templates'}</span>
              <span className="w-2.5 h-6 bg-[#D4AF37] rounded-full"></span>
            </h3>
          </div>

          {/* Template Catalog Grid */}
          <div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {templates.map((tpl) => {
                const isSelected = couple.templateId === tpl.id;
                return (
                  <div
                    key={tpl.id}
                    onClick={() => updateCouple(prev => ({ ...prev, templateId: tpl.id }))}
                    className={`cursor-pointer rounded-2xl border-2 overflow-hidden transition-all duration-200 flex flex-col justify-between ${
                      isSelected
                        ? 'border-[#D4AF37] ring-4 ring-[#D4AF37]/20 shadow-md bg-amber-50/20'
                        : 'border-gray-200 hover:border-[#D4AF37]/60 bg-white'
                    }`}
                  >
                    <div className="relative w-full aspect-[16/9] overflow-hidden bg-gray-100">
                      <img 
                        src={formatImageUrl(tpl.coverImage)} 
                        alt={tpl.nameKh}
                        onError={(e) => handleImageError(e)}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform" 
                      />

                      {isSelected && (
                        <div className="absolute top-3 right-3 bg-[#D4AF37] text-white p-1.5 rounded-full shadow-md z-10">
                          <Check className="w-4 h-4 font-normal" />
                        </div>
                      )}
                    </div>

                    <div className="p-3 bg-gray-50 border-t border-gray-100 flex items-center justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <span className="text-xs font-medium text-gray-900 truncate block font-battambang" title={tpl.nameKh}>
                          {tpl.nameKh}
                        </span>
                        <span className="text-[10px] text-gray-400 font-medium">
                          {tpl.code}
                        </span>
                      </div>
                      <span className={`text-[11px] font-normal shrink-0 ${isSelected ? 'text-[#8C6D1F] font-semibold' : 'text-gray-600'}`}>
                        {isSelected ? '✓ កំពុងជ្រើសរើស' : 'ចុចជ្រើសរើស'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

        </div>
      )}



      {/* TAB: SETTINGS & MUSIC (ការកំណត់ & បទភ្លេង) */}
      {activeTab === 'settings' && (
        <div className="space-y-6">

          {/* Centered Clean Title: ការកំណត់ (Settings) */}
          <div className="text-center py-2">
            <h3 className="text-xl sm:text-2xl font-normal text-gray-900 font-khmer-title inline-flex items-center justify-center gap-2">
              <span className="w-2.5 h-6 bg-[#D4AF37] rounded-full"></span>
              <span>{lang === 'km' ? 'ការកំណត់រចនាបថ & បទភ្លេង' : 'Theme & Music Settings'}</span>
              <span className="w-2.5 h-6 bg-[#D4AF37] rounded-full"></span>
            </h3>
          </div>



          {/* Theme Customization Overrides */}
          <div className="bg-white border border-[#EAE6E1] rounded-3xl p-6 space-y-6 shadow-xs">
            <h4 className="text-base font-normal text-gray-900 font-khmer-title">
              {lang === 'km' ? 'កែសម្រួលរូបរាង & បែបផែនបន្ថែម (Visual Effects)' : 'Theme Overrides & Effects'}
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
              
              {/* Petal animation toggle */}
              <div className="p-4 rounded-2xl border border-gray-200 bg-[#FAF9F6] flex items-center justify-between">
                <div className="min-w-0 flex-1 pr-2">
                  <div className="font-medium text-xs text-gray-900 font-battambang">
                    {lang === 'km' ? 'ធ្លាក់ផ្កាកុលាប & ពន្លឺចែងចាំង' : 'Falling Petals / Sparkles'}
                  </div>
                  <div className="text-[11px] text-gray-500 font-battambang mt-0.5">
                    {lang === 'km' ? 'បែបផែនរ៉ូមែនទិកលើអេក្រង់' : 'Floating animated particles'}
                  </div>
                </div>
                <label className="relative inline-flex items-center cursor-pointer shrink-0 ml-2">
                  <input
                    type="checkbox"
                    checked={couple.customTheme.enablePetals}
                    onChange={(e) => updateCouple(prev => ({
                      ...prev,
                      customTheme: { ...prev.customTheme, enablePetals: e.target.checked }
                    }))}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-gray-200 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#D4AF37]"></div>
                </label>
              </div>

              {/* Frame Overlay toggle */}
              <div className="p-4 rounded-2xl border border-gray-200 bg-[#FAF9F6] flex items-center justify-between">
                <div className="min-w-0 flex-1 pr-2">
                  <div className="font-medium text-xs text-gray-900 font-battambang">
                    {lang === 'km' ? 'បង្ហាញស៊ុមមង្គលការ (Wedding Frame Overlay)' : 'Wedding Frame Overlay'}
                  </div>
                  <div className="text-[11px] text-gray-500 font-battambang mt-0.5">
                    {lang === 'km' ? 'បង្ហាញស៊ុមតុបតែងលើធៀប' : 'Display decorative frame on invitation'}
                  </div>
                </div>
                <label className="relative inline-flex items-center cursor-pointer shrink-0 ml-2">
                  <input
                    type="checkbox"
                    checked={couple.customTheme.showFrameOverlay !== false}
                    onChange={(e) => updateCouple(prev => ({
                      ...prev,
                      customTheme: { ...prev.customTheme, showFrameOverlay: e.target.checked }
                    }))}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-gray-200 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#D4AF37]"></div>
                </label>
              </div>

              {/* Music auto play toggle */}
              <div className="p-4 rounded-2xl border border-gray-200 bg-[#FAF9F6] flex items-center justify-between">
                <div className="min-w-0 flex-1 pr-2">
                  <div className="font-medium text-xs text-gray-900 font-battambang">
                    {lang === 'km' ? 'ចាក់ភ្លេងការស្វ័យប្រវត្តិ' : 'Background Music Player'}
                  </div>
                  <div className="text-[11px] text-gray-500 font-battambang mt-0.5">
                    {lang === 'km' ? 'ពេលភ្ញៀវបើកសំបុត្រអញ្ជើញ' : 'Play melody on open'}
                  </div>
                </div>
                <label className="relative inline-flex items-center cursor-pointer shrink-0 ml-2">
                  <input
                    type="checkbox"
                    checked={couple.customTheme.enableMusic}
                    onChange={(e) => updateCouple(prev => ({
                      ...prev,
                      customTheme: { ...prev.customTheme, enableMusic: e.target.checked }
                    }))}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-gray-200 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#D4AF37]"></div>
                </label>
              </div>

              {/* Envelope wax seal style */}
              <div className="p-4 rounded-2xl border border-gray-200 bg-[#FAF9F6] space-y-2">
                <div className="font-normal text-xs text-gray-900">
                  {lang === 'km' ? 'ម៉ូតត្រាជ័រស្រោមសំបុត្រ' : 'Wax Seal Style'}
                </div>
                <select
                  value={couple.customTheme.envelopeStyle}
                  onChange={(e) => updateCouple(prev => ({
                    ...prev,
                    customTheme: { ...prev.customTheme, envelopeStyle: e.target.value as any }
                  }))}
                  className="w-full text-xs p-1.5 border border-gray-300 rounded-lg bg-white font-battambang"
                >
                  <option value="classic-gold">Classic Gold (ត្រាមាសបុរាណ)</option>
                  <option value="royal-red">Royal Burgundy (ក្រហមរាជវាំង)</option>
                  <option value="blush-pink">Blush Rose (ផ្កាកុលាបផ្អែម)</option>
                  <option value="emerald">Emerald Green (ត្បូងមរកត)</option>
                </select>
              </div>

              {/* Khmer Font Family Selection */}
              <div className="p-4 rounded-2xl border border-gray-200 bg-[#FAF9F6] space-y-2">
                <div className="font-normal text-xs text-gray-900 flex items-center justify-between">
                  <span>{lang === 'km' ? 'ពុម្ពអក្សរខ្មែរ (Khmer Font)' : 'Khmer Font Family'}</span>
                  <span className="text-[10px] text-[#8C6D1F] bg-amber-100 px-1.5 py-0.5 rounded font-normal">ពេញនិយម</span>
                </div>
                <select
                  value={couple.customTheme.fontFamilyKhmer || 'battambang'}
                  onChange={(e) => updateCouple(prev => ({
                    ...prev,
                    customTheme: { ...prev.customTheme, fontFamilyKhmer: e.target.value as any }
                  }))}
                  className="w-full text-xs p-1.5 border border-gray-300 rounded-lg bg-white font-battambang"
                >
                  <option value="battambang">Khmer OS Battambang / បាត់ដំបង (ស្តង់ដារ និងច្បាស់ល្អ)</option>
                  <option value="moul">Font មូល (Moul - ក្បូរក្បាច់រាជវាំង)</option>
                  <option value="kantumruy">Font កន្ទុំរុយ (Kantumruy Pro - ទំនើប)</option>
                </select>
              </div>

              {/* Gallery Display Layout Selection */}
              <div className="p-4 rounded-2xl border border-gray-200 bg-[#FAF9F6] space-y-2">
                <div className="font-normal text-xs text-gray-900 flex items-center justify-between">
                  <span>{lang === 'km' ? 'ទម្រង់បង្ហាញរូបភាព (Gallery Layout)' : 'Gallery Display Layout'}</span>
                  <span className="text-[10px] text-purple-700 bg-purple-100 px-1.5 py-0.5 rounded font-normal">ថ្មី</span>
                </div>
                <select
                  value={couple.customTheme.galleryLayout || 'grid'}
                  onChange={(e) => updateCouple(prev => ({
                    ...prev,
                    customTheme: { ...prev.customTheme, galleryLayout: e.target.value as 'grid' | 'coverflow' }
                  }))}
                  className="w-full text-xs p-1.5 border border-gray-300 rounded-lg bg-white font-battambang"
                >
                  <option value="grid">តារាងក្រឡា (Grid 2 ជួរ)</option>
                  <option value="coverflow">កាតរំកិលបណ្ដាក់គ្នា (3D Coverflow)</option>
                </select>
              </div>

            </div>
          </div>

          {/* Admin Music Track Selection Library */}
          <div className="bg-white border border-[#EAE6E1] rounded-3xl p-6 space-y-5 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-gray-100">
              <div>
                <h4 className="text-base font-normal text-gray-900 font-khmer-title flex items-center gap-2">
                  <Music className="w-5 h-5 text-[#D4AF37]" />
                  {lang === 'km' ? 'ជ្រើសរើសបទចម្រៀង/ភ្លេងការ (Select Music Track)' : 'Select Background Music Track'}
                </h4>
                <p className="text-xs text-gray-500 mt-1">
                  {lang === 'km' 
                    ? 'ជ្រើសរើសបទចម្រៀងដែលបង្កើតដោយ Admin សម្រាប់ចាក់អមសំបុត្រអញ្ជើញឌីជីថលរបស់លោកអ្នក' 
                    : 'Choose from music tracks created by Admin to play on your e-invitation'}
                </p>
              </div>

              {(couple.customTheme.musicTrack || couple.customTheme.musicUrl) && (
                <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
                  <div className="px-3 py-1.5 bg-amber-50 border border-amber-200 text-amber-900 rounded-xl text-xs font-medium flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span className="truncate max-w-[200px]">
                      {lang === 'km' ? 'បទបច្ចុប្បន្ន៖ ' : 'Current: '}{couple.customTheme.musicTrack || 'Custom Audio Link'}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      audioSynthesizer.stop();
                      setPlayingMusicTrackId(null);
                      updateCouple(prev => ({
                        ...prev,
                        customTheme: {
                          ...prev.customTheme,
                          musicTrack: '',
                          musicUrl: ''
                        }
                      }));
                    }}
                    className="px-3 py-1.5 bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 rounded-xl text-xs font-medium flex items-center gap-1.5 transition-colors"
                    title={lang === 'km' ? 'ដកបទចម្រៀងចេញ / មិនប្រើភ្លេង' : 'Remove Selected Music'}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{lang === 'km' ? 'ដកបទចម្រៀងចេញ' : 'Remove Track'}</span>
                  </button>
                </div>
              )}
            </div>

            {/* Category Filter Pills & Search Bar (like Admin page) */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pt-1">
              {/* Category Pills */}
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
                {[
                  { id: 'all', labelKh: 'ទាំងអស់', labelEn: 'All Tracks' },
                  { id: 'ភ្លេងការបុរាណ', labelKh: 'ភ្លេងការបុរាណ', labelEn: 'Classical' },
                  { id: 'ភ្លេងការសម័យ', labelKh: 'ភ្លេងការសម័យ', labelEn: 'Modern' },
                  { id: 'ភ្លេងពិណពាទ្យ', labelKh: 'ភ្លេងពិណពាទ្យ', labelEn: 'Pinpeat' },
                  { id: 'Acoustic Pop', labelKh: 'Acoustic Pop', labelEn: 'Acoustic' }
                ].map((cat) => {
                  const count = cat.id === 'all' 
                    ? musicTracks.length 
                    : musicTracks.filter(t => t.category === cat.id).length;
                  const isActive = musicCategoryFilter === cat.id;

                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setMusicCategoryFilter(cat.id)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-normal transition-all shrink-0 cursor-pointer flex items-center gap-1.5 ${
                        isActive
                          ? 'bg-[#D4AF37] text-white shadow-xs'
                          : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                      }`}
                    >
                      <span>{lang === 'km' ? cat.labelKh : cat.labelEn}</span>
                      <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                        isActive ? 'bg-black/20 text-white' : 'bg-white text-gray-500'
                      }`}>
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Search Bar */}
              <div className="relative min-w-[220px]">
                <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={musicSearchQuery}
                  onChange={(e) => setMusicSearchQuery(e.target.value)}
                  placeholder={lang === 'km' ? 'ស្វែងរកបទចម្រៀង...' : 'Search music tracks...'}
                  className="w-full pl-9 pr-3 py-1.5 text-xs bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#D4AF37]"
                />
              </div>
            </div>

            {/* Music Tracks Table (Exact same structure & styling as Admin page) */}
            <div className="bg-white border border-[#EAE6E1] rounded-2xl overflow-hidden shadow-2xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#FAF8F5] border-b border-[#EAE6E1] text-[11px] font-semibold text-gray-500 uppercase tracking-wider font-battambang">
                      <th className="py-3 px-4 text-center w-12 hidden sm:table-cell">#</th>
                      <th className="py-3 px-2 sm:px-4 text-center w-12 sm:w-16">{lang === 'km' ? 'ស្ដាប់' : 'Play'}</th>
                      <th className="py-3 px-2 sm:px-4">{lang === 'km' ? 'ចំណងជើងបទចម្រៀង' : 'Song Title'}</th>
                      <th className="py-3 px-4 hidden sm:table-cell">{lang === 'km' ? 'ប្រភេទបទភ្លេង' : 'Category'}</th>
                      <th className="py-3 px-4 text-center hidden sm:table-cell">{lang === 'km' ? 'រយៈពេល' : 'Duration'}</th>
                      <th className="py-3 px-4 text-center hidden sm:table-cell">{lang === 'km' ? 'ប្រជាប្រិយភាព' : 'Popularity'}</th>
                      <th className="py-3 px-2 sm:px-4 text-right pr-3 sm:pr-6">{lang === 'km' ? 'ជ្រើសរើស' : 'Action'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F0EDE8] text-xs font-battambang">
                    {musicTracks
                      .filter(track => {
                        const matchesCat = musicCategoryFilter === 'all' || track.category === musicCategoryFilter;
                        const matchesSearch = !musicSearchQuery.trim() || 
                          track.titleKh.toLowerCase().includes(musicSearchQuery.toLowerCase()) ||
                          (track.titleEn && track.titleEn.toLowerCase().includes(musicSearchQuery.toLowerCase()));
                        return matchesCat && matchesSearch;
                      })
                      .map((track, idx) => {
                        const isSelected = couple.customTheme.musicTrack === track.titleKh || couple.customTheme.musicTrack === track.titleEn;
                        const isPlaying = playingMusicTrackId === track.id;

                        return (
                          <tr
                            key={track.id}
                            onClick={() => {
                              updateCouple(prev => ({
                                ...prev,
                                customTheme: {
                                  ...prev.customTheme,
                                  musicTrack: track.titleKh,
                                  musicUrl: track.audioUrl
                                }
                              }));
                            }}
                            className={`group hover:bg-amber-50/70 transition-colors cursor-pointer ${
                              isSelected
                                ? 'bg-amber-50/90 ring-1 ring-[#D4AF37]/40'
                                : idx % 2 === 0 ? 'bg-white' : 'bg-[#FCFBF9]'
                            }`}
                          >
                            {/* Index (Hidden on mobile) */}
                            <td className="py-3 px-4 text-center text-gray-400 font-mono text-[11px] hidden sm:table-cell">
                              {idx + 1}
                            </td>

                            {/* Play / Pause Preview Button */}
                            <td className="py-2.5 px-2 sm:py-3.5 sm:px-4 text-center">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleTogglePlayMusicTrack(track.id, track.audioUrl);
                                }}
                                className={`w-8 h-8 rounded-xl inline-flex items-center justify-center transition-all cursor-pointer shadow-xs ${
                                  isPlaying
                                    ? 'bg-[#D4AF37] text-white ring-4 ring-[#D4AF37]/20 scale-105 animate-pulse'
                                    : 'bg-amber-50 text-[#8C6D1F] hover:bg-amber-100 border border-amber-200/80 hover:scale-105'
                                }`}
                                title={isPlaying ? 'Pause Preview' : 'Play Preview'}
                              >
                                {isPlaying ? (
                                  <Pause className="w-3.5 h-3.5 fill-current" />
                                ) : (
                                  <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                                )}
                              </button>
                            </td>

                            {/* Song Title (Single-line truncated with ... on mobile) */}
                            <td className="py-2.5 px-2 sm:py-3.5 sm:px-4 min-w-0 max-w-[130px] xs:max-w-[180px] sm:max-w-none">
                              <div className="flex items-center gap-1.5 min-w-0 overflow-hidden">
                                <span className="font-battambang text-xs sm:text-sm font-medium text-gray-900 group-hover:text-[#8C6D1F] transition-colors truncate block">
                                  {track.titleKh}
                                </span>
                                {isSelected && (
                                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[9px] font-medium bg-emerald-100 text-emerald-800 border border-emerald-300 shrink-0">
                                    <Check className="w-2.5 h-2.5 text-emerald-600" />
                                    <span className="hidden sm:inline">{lang === 'km' ? 'បានជ្រើសរើស' : 'Selected'}</span>
                                  </span>
                                )}
                                {isPlaying && (
                                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[9px] font-medium bg-amber-500 text-white shrink-0">
                                    <Volume2 className="w-2.5 h-2.5 animate-bounce" />
                                    <span className="hidden sm:inline">កំពុងចាក់...</span>
                                  </span>
                                )}
                              </div>
                              {track.titleEn && (
                                <p className="text-[11px] text-gray-400 mt-0.5 truncate hidden sm:block">
                                  {track.titleEn}
                                </p>
                              )}
                            </td>

                            {/* Category (Hidden on mobile) */}
                            <td className="py-3 px-4 whitespace-nowrap hidden sm:table-cell">
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-medium bg-amber-50/80 text-[#8C6D1F] border border-amber-200/60 font-battambang">
                                <Tag className="w-3 h-3 text-[#D4AF37]" />
                                <span>{track.category}</span>
                              </span>
                            </td>

                            {/* Duration (Hidden on mobile) */}
                            <td className="py-3 px-4 text-center whitespace-nowrap hidden sm:table-cell">
                              <span className="inline-flex items-center gap-1 text-[11px] text-gray-600 font-mono bg-gray-100/80 px-2 py-0.5 rounded-md border border-gray-200/60">
                                <Clock className="w-3 h-3 text-gray-400" />
                                <span>{track.duration || '3:30'}</span>
                              </span>
                            </td>

                            {/* Popularity (Hidden on mobile) */}
                            <td className="py-3 px-4 text-center whitespace-nowrap font-battambang hidden sm:table-cell">
                              {track.isPopular ? (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-medium bg-amber-100/80 text-amber-800 border border-amber-300/60">
                                  <Star className="w-3 h-3 text-amber-600 fill-amber-500" />
                                  <span>Popular</span>
                                </span>
                              ) : (
                                <span className="text-[11px] text-gray-400 font-normal">-</span>
                              )}
                            </td>

                            {/* Select / Remove Button */}
                            <td className="py-2.5 px-2 sm:py-3.5 sm:px-4 text-right pr-3 sm:pr-6 whitespace-nowrap">
                              {isSelected ? (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    audioSynthesizer.stop();
                                    setPlayingMusicTrackId(null);
                                    updateCouple(prev => ({
                                      ...prev,
                                      customTheme: {
                                        ...prev.customTheme,
                                        musicTrack: '',
                                        musicUrl: ''
                                      }
                                    }));
                                  }}
                                  className="px-2.5 py-1.5 sm:px-3 sm:py-1.5 bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                                  title={lang === 'km' ? 'ដកបទចម្រៀងចេញ' : 'Remove Track'}
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  <span className="hidden sm:inline">{lang === 'km' ? 'ដកចេញ' : 'Remove'}</span>
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    updateCouple(prev => ({
                                      ...prev,
                                      customTheme: {
                                        ...prev.customTheme,
                                        musicTrack: track.titleKh,
                                        musicUrl: track.audioUrl
                                      }
                                    }));
                                  }}
                                  className="px-3 py-1.5 bg-amber-50 hover:bg-[#D4AF37] text-[#8C6D1F] hover:text-white border border-amber-200/80 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 transition-all cursor-pointer shadow-2xs hover:shadow-xs active:scale-95"
                                  title={lang === 'km' ? 'ជ្រើសរើសយកបទនេះ' : 'Select Track'}
                                >
                                  <Check className="w-3.5 h-3.5" />
                                  <span>{lang === 'km' ? 'ជ្រើសរើស' : 'Select'}</span>
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

        </div>
      )}

      {/* TAB 4: WISHES & RSVP GUESTBOOK */}
      {activeTab === 'wishes' && (
        <div className="space-y-6">
          {/* Summary Banner Card */}
          <div className="rounded-2xl bg-gradient-to-r from-[#7C3AED] via-[#8B5CF6] to-[#A855F7] p-5 sm:p-6 text-white shadow-lg shadow-purple-500/25 flex flex-wrap items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="text-xs sm:text-sm text-purple-100 font-normal">
                {lang === 'km' ? 'សារជូនពរសរុប' : 'Total Wishes'}
              </p>
              <div className="text-2xl sm:text-3xl font-bold tracking-tight mt-0.5">
                {(couple.wishes || []).length} {lang === 'km' ? 'សារ' : 'Wishes'}
              </div>
              <p className="text-xs text-purple-100/90 mt-1.5">
                {lang === 'km' ? 'សារជូនពរពីភ្ញៀវកិត្តិយសទាំងអស់' : 'All blessings left by invited guests'}
              </p>
            </div>
            {(couple.wishes || []).length > 0 ? (
              showClearAllWishesConfirm ? (
                <div className="flex items-center gap-2 bg-white/20 backdrop-blur-xs border border-white/30 px-3 py-2 rounded-2xl animate-in fade-in">
                  <span className="text-xs text-white font-medium">
                    {lang === 'km' ? 'លុបទាំងអស់?' : 'Delete all?'}
                  </span>
                  <button
                    type="button"
                    onClick={handleClearAllWishes}
                    className="px-2.5 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-medium transition-colors cursor-pointer"
                  >
                    {lang === 'km' ? 'លុប' : 'Yes'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowClearAllWishesConfirm(false)}
                    className="px-2.5 py-1 bg-white/20 hover:bg-white/30 text-white rounded-xl text-xs transition-colors cursor-pointer"
                  >
                    {lang === 'km' ? 'បោះបង់' : 'Cancel'}
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowClearAllWishesConfirm(true)}
                  className="px-3.5 py-2.5 sm:px-4 sm:py-3 rounded-2xl bg-white/20 hover:bg-white/30 active:scale-95 border border-white/30 text-white text-xs sm:text-sm font-medium flex items-center gap-1.5 transition-all cursor-pointer shrink-0 shadow-xs"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>{lang === 'km' ? 'លុបទាំងអស់' : 'Clear All'}</span>
                </button>
              )
            ) : (
              <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
                <MessageSquareHeart className="w-6 h-6 sm:w-7 sm:h-7 text-white" />
              </div>
            )}
          </div>

          {(couple.wishes || []).length === 0 ? (
            <div className="bg-white border border-[#EAE6E1] rounded-3xl p-12 text-center space-y-3">
              <div className="w-14 h-14 rounded-2xl bg-pink-50 text-pink-500 flex items-center justify-center mx-auto text-2xl shadow-xs">
                💌
              </div>
              <h4 className="text-base font-normal text-gray-800 font-khmer-title">
                {lang === 'km' ? 'មិនទាន់មានសារជូនពរនៅឡើយទេ' : 'No Wishes Received Yet'}
              </h4>
              <p className="text-xs text-gray-500 max-w-sm mx-auto">
                {lang === 'km' 
                  ? 'នៅពេលភ្ញៀវកិត្តិយសបើកសំបុត្រ និងបំពេញ RSVP សារជូនពររបស់ពួកគាត់នឹងបង្ហាញនៅទីនេះ។' 
                  : 'When guests open their invitation and RSVP, their blessings will appear here.'}
              </p>
            </div>
          ) : (
            <div className="bg-white border border-gray-200/80 rounded-2xl overflow-hidden shadow-xs divide-y divide-gray-100">
              {(couple.wishes || []).map((w, idx) => {
                const avatarColors = [
                  'bg-[#2185F7]',
                  'bg-[#9B51E0]',
                  'bg-[#F27A1A]',
                  'bg-[#10B981]',
                  'bg-[#EC4899]'
                ];
                const avatarBg = avatarColors[idx % avatarColors.length];
                const initialChar = (w.guestName || 'ភ').trim().charAt(0);

                return (
                  <div
                    key={w.id}
                    onClick={() => setSelectedWish(w)}
                    className="px-4 sm:px-5 py-4 hover:bg-slate-50/80 transition-colors space-y-2.5 cursor-pointer"
                  >
                    <div className="flex items-start gap-3.5">
                      {/* Left Circular Avatar with Green Dot */}
                      <div className="relative shrink-0">
                        <div className={`w-12 h-12 rounded-full ${avatarBg} text-white flex items-center justify-center font-semibold text-base shadow-xs`}>
                          {initialChar}
                        </div>
                        <span className="absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full bg-emerald-400 border-2 border-white" />
                      </div>

                      {/* Middle Name & Message */}
                      <div className="min-w-0 flex-1">
                        <h5 className="text-sm sm:text-[15px] font-semibold text-gray-900 truncate">
                          {w.guestName}
                        </h5>
                        <p className="text-xs text-gray-500 mt-0.5 leading-relaxed line-clamp-2">
                          {w.message}
                        </p>
                      </div>

                      {/* Right Time, Attendees Badge & Delete */}
                      <div className="shrink-0 flex flex-col items-end gap-1.5">
                        <span className="text-[11px] text-gray-400 whitespace-nowrap">
                          {w.date}
                        </span>
                        <div className="flex items-center gap-1.5">
                          {w.attendees > 0 && (
                            <span
                              className="min-w-[22px] h-[22px] px-1.5 rounded-full bg-[#3B82F6] text-white text-[11px] font-semibold inline-flex items-center justify-center"
                              title={lang === 'km' ? `${w.attendees} នាក់ចូលរួម` : `${w.attendees} attending`}
                            >
                              {w.attendees}
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setDeletingWishId(w.id);
                            }}
                            className="p-1 rounded-lg text-gray-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                            title={lang === 'km' ? 'លុបសារជូនពរនេះ' : 'Delete Wish'}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Inline Delete Confirmation */}
                    {deletingWishId === w.id && (
                      <div
                        onClick={(e) => e.stopPropagation()}
                        className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-center justify-between gap-2 animate-in fade-in duration-150"
                      >
                        <span className="text-xs text-rose-800 font-medium">
                          {lang === 'km' ? 'តើអ្នកប្រាកដជាចង់លុបសារនេះ?' : 'Delete this blessing message?'}
                        </span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleDeleteWish(w.id)}
                            className="px-2.5 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-medium cursor-pointer shadow-xs transition-colors"
                          >
                            {lang === 'km' ? 'លុប' : 'Delete'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingWishId(null)}
                            className="px-2 py-1 bg-white hover:bg-gray-100 text-gray-600 border border-gray-200 rounded-lg text-xs cursor-pointer transition-colors"
                          >
                            {lang === 'km' ? 'បោះបង់' : 'Cancel'}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Modal: Add or Edit Guest */}
      {isGuestModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl border border-[#EAE6E1] shadow-2xl max-w-lg w-full p-6 sm:p-7 space-y-5 animate-in fade-in zoom-in-95 duration-200">
            
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <div>
                <h3 className="text-base font-normal text-gray-900 font-khmer-title">
                  {editingGuest ? (lang === 'km' ? 'កែប្រែព័ត៌មានភ្ញៀវ' : 'Edit Guest') : (lang === 'km' ? '+ បន្ថែមភ្ញៀវម្នាក់' : '+ Add Single Guest')}
                </h3>
                <p className="text-[11px] text-gray-500">
                  {lang === 'km' ? 'កំណត់គោរមងារ និងឈ្មោះសម្រាប់បង្កើត Link ផ្ទាល់ខ្លួន' : 'Set title & name for personalized card'}
                </p>
              </div>
              <button 
                onClick={() => setIsGuestModalOpen(false)}
                className="w-7 h-7 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-gray-500 text-xs"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveGuest} className="space-y-4">
              <div className="grid grid-cols-3 gap-3">
                
                {/* Title (Khmer Honorific) */}
                <div>
                  <label className="block text-[11px] font-normal text-gray-700 mb-1">
                    {lang === 'km' ? 'គោរមងារ' : 'Title / Honorific'}
                  </label>
                  <select
                    value={guestForm.titleKh || 'លោក'}
                    onChange={(e) => setGuestForm({ ...guestForm, titleKh: e.target.value })}
                    className="w-full px-2.5 py-2 text-xs border border-gray-300 rounded-xl bg-white"
                  >
                    <option value="ឯកឧត្តម">ឯកឧត្តម</option>
                    <option value="លោកជំទាវ">លោកជំទាវ</option>
                    <option value="លោក">លោក</option>
                    <option value="លោកស្រី">លោកស្រី</option>
                    <option value="អ្នកនាង">អ្នកនាង</option>
                    <option value="កញ្ញា">កញ្ញា</option>
                    <option value="លោកពូ">លោកពូ</option>
                    <option value="អ្នកមីង">អ្នកមីង</option>
                    <option value="មិត្តភក្តិ">មិត្តភក្តិ</option>
                    <option value="បងប្រុស">បងប្រុស</option>
                    <option value="បងស្រី">បងស្រី</option>
                  </select>
                </div>

                {/* Full Name */}
                <div className="col-span-2">
                  <label className="block text-[11px] font-normal text-gray-700 mb-1">
                    {lang === 'km' ? 'ឈ្មោះពេញរបស់ភ្ញៀវ' : 'Guest Full Name'}
                  </label>
                  <input
                    type="text"
                    required
                    value={guestForm.fullNameKh || ''}
                    onChange={(e) => setGuestForm({ ...guestForm, fullNameKh: e.target.value })}
                    placeholder="e.g. សេង ប៊ុនធឿន និងលោកជំទាវ"
                    className="w-full px-3 py-2 text-xs border border-gray-300 rounded-xl focus:ring-1 focus:ring-[#D4AF37] focus:outline-none"
                  />
                </div>

                {/* Phone */}
                <div className="col-span-3 sm:col-span-1">
                  <label className="block text-[11px] font-normal text-gray-700 mb-1">
                    {lang === 'km' ? 'លេខទូរស័ព្ទ' : 'Phone'}
                  </label>
                  <input
                    type="tel"
                    value={guestForm.phone || ''}
                    onChange={(e) => setGuestForm({ ...guestForm, phone: e.target.value })}
                    placeholder="012 345 678"
                    className="w-full px-2.5 py-2 text-xs border border-gray-300 rounded-xl font-mono"
                  />
                </div>

                {/* Side */}
                <div className="col-span-3 sm:col-span-1">
                  <label className="block text-[11px] font-normal text-gray-700 mb-1">
                    {lang === 'km' ? 'ភាគី' : 'Side'}
                  </label>
                  <select
                    value={guestForm.side || 'groom'}
                    onChange={(e) => setGuestForm({ ...guestForm, side: e.target.value as any })}
                    className="w-full px-2.5 py-2 text-xs border border-gray-300 rounded-xl bg-white"
                  >
                    <option value="groom">ខាងប្រុស</option>
                    <option value="bride">ខាងស្រី</option>
                    <option value="mutual">ទាំងសងខាង</option>
                  </select>
                </div>

                {/* Category */}
                <div className="col-span-3 sm:col-span-1">
                  <label className="block text-[11px] font-normal text-gray-700 mb-1">
                    {lang === 'km' ? 'ចំណាត់ថ្នាក់' : 'Category'}
                  </label>
                  <select
                    value={guestForm.category || 'Friend'}
                    onChange={(e) => setGuestForm({ ...guestForm, category: e.target.value as any })}
                    className="w-full px-2.5 py-2 text-xs border border-gray-300 rounded-xl bg-white"
                  >
                    <option value="VIP">VIP</option>
                    <option value="Family">សាច់ញាតិ (Family)</option>
                    <option value="Friend">មិត្តភក្តិ (Friend)</option>
                    <option value="Colleague">រួមការងារ (Colleague)</option>
                  </select>
                </div>

                {/* Expected Pax */}
                <div>
                  <label className="block text-[11px] font-normal text-gray-700 mb-1">
                    {lang === 'km' ? 'ចំនួនភ្ញៀវ (Pax)' : 'Expected Pax'}
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={guestForm.paxExpected || 2}
                    onChange={(e) => setGuestForm({ ...guestForm, paxExpected: Number(e.target.value) })}
                    className="w-full px-2.5 py-2 text-xs border border-gray-300 rounded-xl"
                  />
                </div>

                {/* Table Number */}
                <div className="col-span-2">
                  <label className="block text-[11px] font-normal text-gray-700 mb-1">
                    {lang === 'km' ? 'លេខតុ (Table Number)' : 'Table Number'}
                  </label>
                  <input
                    type="text"
                    value={guestForm.tableNumber || ''}
                    onChange={(e) => setGuestForm({ ...guestForm, tableNumber: e.target.value })}
                    placeholder="e.g. VIP-01 ឬ A-05"
                    className="w-full px-2.5 py-2 text-xs border border-gray-300 rounded-xl"
                  />
                </div>

              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setIsGuestModalOpen(false)}
                  className="px-3.5 py-1.5 text-xs text-gray-600 hover:bg-gray-100 rounded-xl"
                >
                  {lang === 'km' ? 'បោះបង់' : 'Cancel'}
                </button>

                <button
                  type="submit"
                  className="px-4 py-1.5 text-xs font-normal bg-[#D4AF37] hover:bg-[#B8962D] text-white rounded-xl shadow-xs"
                >
                  {lang === 'km' ? 'រក្សាទុក' : 'Save'}
                </button>
              </div>
            </form>

          </div>
        </div>
      )}

      {/* Modal: Batch Import Guests */}
      {isBatchImportModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl border border-[#EAE6E1] shadow-2xl max-w-lg w-full p-6 sm:p-7 space-y-4 animate-in fade-in zoom-in-95 duration-200">
            
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <div>
                <h3 className="text-base font-normal text-gray-900 font-khmer-title">
                  {lang === 'km' ? 'បញ្ចូលឈ្មោះភ្ញៀវជាក្រុម (Batch Import)' : 'Batch Import Guest Names'}
                </h3>
                <p className="text-[11px] text-gray-500">
                  {lang === 'km' ? 'ចម្លង (Copy & Paste) បញ្ជីឈ្មោះភ្ញៀវម្តងមួយបន្ទាត់' : 'Paste guest list line by line'}
                </p>
              </div>
              <button 
                onClick={() => setIsBatchImportModalOpen(false)}
                className="w-7 h-7 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-gray-500 text-xs"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3">
              <textarea
                rows={7}
                value={batchNamesText}
                onChange={(e) => setBatchNamesText(e.target.value)}
                placeholder={`ឧទាហរណ៍៖
ឯកឧត្តម សេង ប៊ុនធឿន និងលោកជំទាវ
លោកជំទាវ កែវ ពិសី
លោកពូ ជា សុវណ្ណ និងអ្នកមីង
លោក រតនា ចាន់ឌី
កញ្ញា លីណា សុភ័ក្រ្ត`}
                className="w-full p-3 text-xs border border-gray-300 rounded-2xl focus:ring-1 focus:ring-[#D4AF37] focus:outline-none font-sans"
              />

              <p className="text-[11px] text-gray-500">
                {lang === 'km' 
                  ? '💡 ប្រព័ន្ធនឹងសម្គាល់គោរមងារ (ឯកឧត្តម, លោកជំទាវ, លោក, លោកស្រី...) ដោយស្វ័យប្រវត្តិតាមឈ្មោះនីមួយៗ។'
                  : '💡 System will auto-detect honorifics and generate distinct invitation codes for each line.'}
              </p>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-gray-100">
              <button
                type="button"
                onClick={() => setIsBatchImportModalOpen(false)}
                className="px-3.5 py-1.5 text-xs text-gray-600 hover:bg-gray-100 rounded-xl"
              >
                {lang === 'km' ? 'បោះបង់' : 'Cancel'}
              </button>

              <button
                type="button"
                onClick={handleBatchImport}
                disabled={!batchNamesText.trim()}
                className="px-4 py-1.5 text-xs font-normal bg-[#D4AF37] hover:bg-[#B8962D] text-white rounded-xl shadow-xs disabled:opacity-50"
              >
                {lang === 'km' ? 'បង្កើត Links ទាំងអស់' : 'Generate All Links'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Floating Copy Notification Toast */}
      {copyToastMessage && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 max-w-md w-[90%] bg-[#1A1A1A] text-white px-4 py-3 rounded-2xl shadow-2xl border border-amber-400/30 flex items-center gap-3 animate-in fade-in slide-in-from-bottom-4 duration-200">
          <div className="w-8 h-8 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
            <Check className="w-4 h-4" />
          </div>
          <div className="text-xs font-battambang leading-tight">
            <p className="font-bold text-amber-300 mb-0.5">ចម្លងសាររួចរាល់!</p>
            <p className="text-gray-300 text-[11px]">{copyToastMessage}</p>
          </div>
        </div>
      )}

      {/* Guest Wish Detail Pop-up Modal */}
      {selectedWish && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150"
          onClick={() => setSelectedWish(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-[#EAE6E1] space-y-4 font-battambang"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-full bg-gradient-to-br from-[#FF0055] to-[#FF4585] text-white flex items-center justify-center font-semibold text-base shrink-0 shadow-xs">
                  {(selectedWish.guestName || 'ភ').trim().charAt(0)}
                </div>
                <div className="min-w-0">
                  <h4 className="text-base font-semibold text-gray-900 truncate">
                    {selectedWish.guestName}
                  </h4>
                  <p className="text-xs text-gray-400">
                    {selectedWish.date}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedWish(null)}
                className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-600 flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {selectedWish.attendees > 0 && (
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/80 text-xs font-medium">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                <span>
                  {lang === 'km'
                    ? `ចូលរួម ${selectedWish.attendees} នាក់`
                    : `${selectedWish.attendees} Attending`}
                </span>
              </div>
            )}

            <div className="bg-[#FAF8F5] border border-[#EAE6E1] rounded-2xl p-4 text-sm text-gray-700 leading-relaxed whitespace-pre-wrap">
              "{selectedWish.message}"
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  const idToDelete = selectedWish.id;
                  setSelectedWish(null);
                  setDeletingWishId(idToDelete);
                }}
                className="py-2 px-3.5 bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 rounded-xl text-xs font-medium flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{lang === 'km' ? 'លុបសារ' : 'Delete'}</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedWish(null)}
                className="py-2 px-4 bg-gray-900 hover:bg-black text-white rounded-xl text-xs font-medium cursor-pointer"
              >
                {lang === 'km' ? 'បិទ' : 'Close'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Guest Name Card + QR Code Modal */}
      <GuestNameCardModal
        guest={qrGuest}
        couple={couple}
        guestInviteUrl={qrGuest ? getGuestInviteLink(qrGuest.code) : ''}
        socialMessage={qrGuest ? getSocialMessage(qrGuest) : ''}
        isCopied={qrGuest ? copiedKey === `msg_${qrGuest.id}` : false}
        lang={lang}
        onCopy={() => qrGuest && handleCopy(getSocialMessage(qrGuest), `msg_${qrGuest.id}`)}
        onClose={() => setQrGuest(null)}
      />

      {/* Share / Public Link Guide Modal */}
      <ShareGuideModal
        isOpen={showShareGuide}
        onClose={() => setShowShareGuide(false)}
        lang={lang}
      />

    </div>
  );
};
