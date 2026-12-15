import React from 'react';
import {CalendarDays, Compass, Home, MessageSquarePlus, User, X} from 'lucide-react';
import {useKynexa} from '../context/KynexaContext';
import {copy} from '../i18n/translations';
import {MainFooter} from './MainFooter';
import {MainHeader} from './MainHeader';

export const Layout: React.FC<{children: React.ReactNode}> = ({children}) => {
  const {state, nav, toast, clearToast, navigate} = useKynexa();
  const t = copy[state.language];

  const mobileTabs = [
    {
      id: 'home',
      active: nav.route === 'home',
      label: t.nav.home,
      icon: <Home className="w-5 h-5" />,
      onClick: () => navigate('home'),
    },
    {
      id: 'explore',
      active:
        nav.route === 'explore' ||
        nav.route === 'trainer_detail' ||
        nav.route === 'dog_detail' ||
        nav.route === 'breeders' ||
        nav.route === 'breeder_detail',
      label: t.nav.explore,
      icon: <Compass className="w-5 h-5" />,
      onClick: () => navigate('explore', undefined, {tab: 'all'}),
    },
    {
      id: 'requests',
      active: nav.route === 'requests',
      label: t.nav.requestShort,
      icon: <MessageSquarePlus className="w-5 h-5" />,
      onClick: () => navigate('requests'),
    },
    {
      id: 'events',
      active: nav.route === 'events',
      label: t.nav.events,
      icon: <CalendarDays className="w-5 h-5" />,
      onClick: () => navigate('events'),
    },
    {
      id: 'dashboard',
      active: nav.route === 'dashboard',
      label: t.nav.profile,
      icon: <User className="w-5 h-5" />,
      onClick: () => navigate('dashboard'),
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F8F4] text-[#171D26]">
      <MainHeader />

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="dark-focus-surface fixed bottom-20 md:bottom-6 right-4 left-4 sm:left-auto sm:max-w-md z-50 bg-[#171D26] text-[#F8F8F4] border border-[#FF6B35]/60 rounded-2xl px-4 py-3.5 shadow-2xl flex items-start justify-between gap-3"
        >
          <p className="text-sm leading-snug">{toast.text}</p>
          <button
            type="button"
            onClick={clearToast}
            className="p-1 text-[#D5E86C] hover:text-[#F8F8F4] cursor-pointer shrink-0 min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg"
            aria-label={t.common.close}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 pb-16 md:pb-0">{children}</main>

      <MainFooter />

      {/* Mobile Bottom Tab Bar with safe-area padding */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#F8F8F4]/96 backdrop-blur-md border-t border-[#D9DEE5] pb-[env(safe-area-inset-bottom)]"
        aria-label="Mobile navigation"
      >
        <div className="h-14 grid grid-cols-5 items-center">
          {mobileTabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={tab.onClick}
              className={`flex flex-col items-center justify-center h-full min-h-[44px] text-[11px] font-medium transition-colors cursor-pointer ${
                tab.active
                  ? 'text-[#BD431A] font-bold'
                  : 'text-[#626D7B] hover:text-[#171D26]'
              }`}
            >
              {tab.icon}
              <span className="mt-0.5 truncate max-w-[68px]">{tab.label}</span>
            </button>
          ))}
        </div>
      </nav>
    </div>
  );
};
