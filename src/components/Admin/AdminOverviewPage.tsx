import React from 'react';
import { Template, CoupleEvent, Language } from '../../types';
import { Sparkles, Users, Palette, Plus, HeartHandshake, TrendingUp, Share2, ArrowRight, ExternalLink, ShieldCheck } from 'lucide-react';
import { AUTHORIZED_ADMIN_EMAIL } from '../../lib/adminAuth';

interface AdminOverviewPageProps {
  templates: Template[];
  couples: CoupleEvent[];
  lang: Language;
  onNavigateToTemplates: () => void;
  onNavigateToCouples: () => void;
  onOpenNewTemplate: () => void;
  onOpenNewCouple: () => void;
  onSelectCouple: (id: string) => void;
  onPreviewCouple: (id: string) => void;
}

export const AdminOverviewPage: React.FC<AdminOverviewPageProps> = ({
  templates,
  couples,
  lang,
  onNavigateToTemplates,
  onNavigateToCouples,
  onOpenNewTemplate,
  onOpenNewCouple,
  onSelectCouple,
  onPreviewCouple,
}) => {
  const totalGuests = (couples || []).reduce((acc, c) => acc + (c.guests?.length || 0), 0);
  const totalRsvpConfirmed = (couples || []).reduce((acc, c) => acc + (c.guests ? c.guests.filter(g => g.rsvpStatus === 'attending').length : 0), 0);

  return (
    <div className="space-y-8 animate-in fade-in duration-200">
      
      {/* Bento Grid Top Section: Overview & Quick Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
        
        {/* Metric 1: Main Platform Summary Banner (Bento 6-col) */}
        <div className="md:col-span-6 bg-gradient-to-br from-[#1A1A1A] via-[#2A2A2A] to-[#171717] rounded-3xl p-6 sm:p-7 text-white relative overflow-hidden shadow-lg border border-gray-800 flex flex-col justify-between">
          <div className="relative z-10">
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <span className="bg-[#D4AF37]/20 text-[#DFBA49] text-xs font-normal px-2.5 py-1 rounded-full border border-[#D4AF37]/30 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                {lang === 'km' ? 'ប្រព័ន្ធគ្រប់គ្រងសំបុត្រអញ្ជើញ VIP' : 'VIP E-Invitation Master Platform'}
              </span>
              <span className="bg-emerald-500/15 text-emerald-300 text-xs font-normal px-2.5 py-1 rounded-full border border-emerald-500/30 flex items-center gap-1.5 font-mono">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                {AUTHORIZED_ADMIN_EMAIL}
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-normal tracking-tight font-khmer-title leading-snug">
              {lang === 'km' ? 'ផ្ទាំងបញ្ជា និងគ្រប់គ្រងទូទៅ' : 'Admin Operations Hub'}
            </h2>
            <p className="text-sm text-gray-300 mt-2 max-w-md">
              {lang === 'km' 
                ? 'បង្កើត និងកែសម្រួលគំរូកាត (Template) បង្កើតគណនីគូស្នេហ៍ និងចម្លង Link អញ្ជើញភ្ញៀវម្នាក់ៗបានភ្លាមៗ។'
                : 'Create customized templates, provision bride & groom accounts, and instantly generate personalized guest invitation links.'}
            </p>
          </div>

          <div className="relative z-10 pt-6 flex flex-wrap gap-3">
            <button
              onClick={onOpenNewTemplate}
              className="bg-gradient-to-r from-[#D4AF37] to-[#B8962D] text-white px-4 py-2.5 rounded-xl text-xs font-normal hover:brightness-110 shadow-sm flex items-center gap-2 transition-transform active:scale-95 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{lang === 'km' ? 'បង្កើតគំរូ Templet ថ្មី' : 'Create New Template'}</span>
            </button>

            <button
              onClick={onOpenNewCouple}
              className="bg-white/10 hover:bg-white/20 text-white border border-white/20 px-4 py-2.5 rounded-xl text-xs font-normal backdrop-blur-xs flex items-center gap-2 transition-transform active:scale-95 cursor-pointer"
            >
              <HeartHandshake className="w-4 h-4 text-pink-400" />
              <span>{lang === 'km' ? '+ បង្កើតគណនីគូស្វាមីភរិយា' : '+ New Couple Account'}</span>
            </button>
          </div>

          {/* Decorative Pattern Background */}
          <div className="absolute right-0 bottom-0 translate-x-6 translate-y-6 opacity-10 pointer-events-none">
            <div className="w-48 h-48 rounded-full border-8 border-[#D4AF37]"></div>
          </div>
        </div>

        {/* Metric 2: Couples Stats (Pink Gradient Card) */}
        <div 
          onClick={onNavigateToCouples}
          className="md:col-span-3 rounded-2xl bg-gradient-to-r from-[#FF0055] via-[#FF1B6B] to-[#FF4585] p-5 sm:p-6 text-white shadow-lg shadow-pink-500/25 flex items-center justify-between gap-4 cursor-pointer hover:brightness-105 transition-all group"
        >
          <div className="min-w-0">
            <p className="text-xs sm:text-sm text-pink-100 font-normal">
              {lang === 'km' ? 'គូស្នេហ៍ក្នុងប្រព័ន្ធ' : 'Active Couples'}
            </p>
            <div className="text-2xl sm:text-3xl font-bold tracking-tight mt-0.5">
              {couples.length} {lang === 'km' ? 'គូ' : 'Couples'}
            </div>
            <p className="text-xs text-pink-100/90 mt-1.5">
              {lang === 'km' ? `ភ្ញៀវសរុប៖ ${totalGuests} នាក់` : `Total Guests: ${totalGuests}`}
            </p>
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpenNewCouple();
            }}
            className="px-3.5 py-2.5 rounded-2xl bg-white/20 hover:bg-white/30 active:scale-95 border border-white/30 text-white text-xs font-medium flex items-center gap-1.5 transition-all cursor-pointer shrink-0 shadow-xs"
          >
            <Plus className="w-4 h-4" />
            <span>{lang === 'km' ? 'បន្ថែម' : 'Add'}</span>
          </button>
        </div>

        {/* Metric 3: Template Count & RSVPs (Purple Gradient Card) */}
        <div 
          onClick={onNavigateToTemplates}
          className="md:col-span-3 rounded-2xl bg-gradient-to-r from-[#7C3AED] via-[#8B5CF6] to-[#A855F7] p-5 sm:p-6 text-white shadow-lg shadow-purple-500/25 flex items-center justify-between gap-4 cursor-pointer hover:brightness-105 transition-all group"
        >
          <div className="min-w-0">
            <p className="text-xs sm:text-sm text-purple-100 font-normal">
              {lang === 'km' ? 'គំរូរចនាប័ទ្ម' : 'Template Styles'}
            </p>
            <div className="text-2xl sm:text-3xl font-bold tracking-tight mt-0.5">
              {templates.length} {lang === 'km' ? 'ម៉ូត' : 'Templates'}
            </div>
            <p className="text-xs text-purple-100/90 mt-1.5">
              {lang === 'km' ? `ឆ្លើយតបចូលរួម៖ ${totalRsvpConfirmed} នាក់` : `Confirmed: ${totalRsvpConfirmed}`}
            </p>
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpenNewTemplate();
            }}
            className="px-3.5 py-2.5 rounded-2xl bg-white/20 hover:bg-white/30 active:scale-95 border border-white/30 text-white text-xs font-medium flex items-center gap-1.5 transition-all cursor-pointer shrink-0 shadow-xs"
          >
            <Plus className="w-4 h-4" />
            <span>{lang === 'km' ? 'បន្ថែម' : 'Add'}</span>
          </button>
        </div>

      </div>

      {/* Quick Navigation Cards to Separate Pages */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2">
        
        {/* Templates Page Quick Card (Blue Gradient) */}
        <div
          onClick={onNavigateToTemplates}
          className="rounded-2xl bg-gradient-to-r from-[#1D6FF2] via-[#1363DF] to-[#0A54C9] p-5 sm:p-6 text-white shadow-lg shadow-blue-500/20 flex items-center justify-between gap-4 cursor-pointer hover:brightness-105 transition-all"
        >
          <div className="min-w-0 space-y-1">
            <div className="flex items-center gap-2 text-blue-100 text-xs">
              <Palette className="w-4 h-4" />
              <span>{lang === 'km' ? 'បណ្ណាល័យគំរូរចនា' : 'Template Catalog'}</span>
            </div>
            <h3 className="text-lg sm:text-xl font-normal tracking-tight">
              {lang === 'km' ? 'ម៉ូតសំបុត្រ' : 'Templates Page'}
            </h3>
            <p className="text-xs text-blue-100/90 line-clamp-2">
              {lang === 'km' ? 'គ្រប់គ្រងម៉ូតសំបុត្រទាំងអស់ កែពណ៌ ភ្លេងការ និងក្បាច់រចនា' : 'Manage all templates, color themes, and aesthetics.'}
            </p>
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onNavigateToTemplates();
            }}
            className="px-3.5 py-2.5 rounded-2xl bg-white/20 hover:bg-white/30 active:scale-95 border border-white/30 text-white text-xs font-medium flex items-center gap-1.5 transition-all cursor-pointer shrink-0 shadow-xs"
          >
            <span>{lang === 'km' ? 'ចូលមើល' : 'Open'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {/* Couples Page Quick Card (Emerald/Teal Gradient) */}
        <div
          onClick={onNavigateToCouples}
          className="rounded-2xl bg-gradient-to-r from-[#059669] via-[#10B981] to-[#14B8A6] p-5 sm:p-6 text-white shadow-lg shadow-emerald-500/20 flex items-center justify-between gap-4 cursor-pointer hover:brightness-105 transition-all"
        >
          <div className="min-w-0 space-y-1">
            <div className="flex items-center gap-2 text-emerald-100 text-xs">
              <Users className="w-4 h-4" />
              <span>{lang === 'km' ? 'បញ្ជីគូស្វាមីភរិយា' : 'Couple Accounts'}</span>
            </div>
            <h3 className="text-lg sm:text-xl font-normal tracking-tight">
              {lang === 'km' ? 'គូស្វាមីភរិយា' : 'Couples Page'}
            </h3>
            <p className="text-xs text-emerald-100/90 line-clamp-2">
              {lang === 'km' ? 'បញ្ជីឈ្មោះគូស្នេហ៍ ចម្លងតំណភ្ជាប់ផ្ញើជូន និងគ្រប់គ្រងមង្គលការ' : 'View registered couples, copy links and manage details.'}
            </p>
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onNavigateToCouples();
            }}
            className="px-3.5 py-2.5 rounded-2xl bg-white/20 hover:bg-white/30 active:scale-95 border border-white/30 text-white text-xs font-medium flex items-center gap-1.5 transition-all cursor-pointer shrink-0 shadow-xs"
          >
            <span>{lang === 'km' ? 'ចូលមើល' : 'Open'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

      </div>

    </div>
  );
};
