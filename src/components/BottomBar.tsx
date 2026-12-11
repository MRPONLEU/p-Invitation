import React from 'react';
import {
  Menu,
  Users,
  Palette,
  LayoutGrid,
  MessageSquareHeart
} from 'lucide-react';
import { Language } from '../types';

interface BottomBarProps {
  currentView: 'admin' | 'couple';
  adminActiveSection: 'overview' | 'templates' | 'couples' | 'footer' | 'music';
  activeCoupleTab: 'overview' | 'template' | 'settings' | 'guests' | 'wishes';
  lang: Language;
  onOpenMenu: () => void;
  onSelectAdminSection: (section: 'overview' | 'templates' | 'couples' | 'footer' | 'music') => void;
  onSelectCoupleTab: (tab: 'overview' | 'template' | 'settings' | 'guests' | 'wishes') => void;
}

export const BottomBar: React.FC<BottomBarProps> = ({
  currentView,
  adminActiveSection,
  activeCoupleTab,
  lang,
  onOpenMenu,
  onSelectAdminSection,
  onSelectCoupleTab
}) => {
  const items =
    currentView === 'admin'
      ? [
          {
            key: 'overview',
            label: lang === 'km' ? 'ទំព័រដើម' : 'Home',
            icon: LayoutGrid,
            active: adminActiveSection === 'overview',
            onClick: () => onSelectAdminSection('overview')
          },
          {
            key: 'templates',
            label: lang === 'km' ? 'រចនាប័ទ្ម' : 'Templates',
            icon: Palette,
            active: adminActiveSection === 'templates',
            onClick: () => onSelectAdminSection('templates')
          },
          {
            key: 'couples',
            label: lang === 'km' ? 'គូស្នេហ៍' : 'Couples',
            icon: Users,
            active: adminActiveSection === 'couples',
            onClick: () => onSelectAdminSection('couples')
          },
          {
            key: 'menu',
            label: lang === 'km' ? 'ម៉ឺនុយ' : 'Menu',
            icon: Menu,
            active: false,
            onClick: onOpenMenu
          }
        ]
      : [
          {
            key: 'overview',
            label: lang === 'km' ? 'ទំព័រដើម' : 'Home',
            icon: LayoutGrid,
            active: activeCoupleTab === 'overview',
            onClick: () => onSelectCoupleTab('overview')
          },
          {
            key: 'guests',
            label: lang === 'km' ? 'បញ្ជីភ្ញៀវ' : 'Guests',
            icon: Users,
            active: activeCoupleTab === 'guests',
            onClick: () => onSelectCoupleTab('guests')
          },
          {
            key: 'wishes',
            label: lang === 'km' ? 'សារជូនពរ' : 'Wishes',
            icon: MessageSquareHeart,
            active: activeCoupleTab === 'wishes',
            onClick: () => onSelectCoupleTab('wishes')
          },
          {
            key: 'menu',
            label: lang === 'km' ? 'ម៉ឺនុយ' : 'Menu',
            icon: Menu,
            active: false,
            onClick: onOpenMenu
          }
        ];

  return (
    <nav
      aria-label="Bottom Navigation"
      className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-gray-200/80 shadow-[0_-4px_20px_rgba(0,0,0,0.06)] font-battambang pb-[env(safe-area-inset-bottom)]"
    >
      <div className="grid grid-cols-4 h-16 max-w-xl mx-auto">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.key}
              type="button"
              onClick={item.onClick}
              className={`flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer select-none ${
                item.active
                  ? 'text-[#1D6FF2] font-medium'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Icon className="w-5 h-5 stroke-[1.9]" />
              <span className="text-[11px] leading-none">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
