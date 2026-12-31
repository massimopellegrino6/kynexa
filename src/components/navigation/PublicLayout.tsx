import React from 'react';
import {X} from 'lucide-react';
import {useKynexa} from '../../context/KynexaContext';
import {copy} from '../../i18n/translations';
import {DataSourceStatusBanner} from '../DataSourceStatusBanner';
import {MainFooter} from '../MainFooter';
import {MainHeader} from '../MainHeader';
import {MobileBottomNav} from './MobileBottomNav';

export const PublicLayout: React.FC<{children: React.ReactNode}> = ({
  children,
}) => {
  const {state, toast, clearToast} = useKynexa();
  const t = copy[state.language];

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F8F4] text-[#171D26]">
      <MainHeader />
      <DataSourceStatusBanner />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="dark-focus-surface fixed bottom-[76px] md:bottom-6 right-4 left-4 sm:left-auto sm:max-w-md z-50 bg-[#171D26] text-[#F8F8F4] border border-[#FF6B35]/60 rounded-2xl px-4 py-3.5 shadow-2xl flex items-start justify-between gap-3"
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

      <main className="flex-1 pb-[72px] md:pb-0">{children}</main>

      <MainFooter />

      <MobileBottomNav />
    </div>
  );
};
