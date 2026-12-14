import React from 'react';
import {ArrowRight, ArrowUpRight} from 'lucide-react';
import {useKynexa} from '../../context/KynexaContext';
import {copy} from '../../i18n/translations';
import {TopographicPattern} from '../TopographicPattern';

export const ProfessionalCTA: React.FC = () => {
  const {state, activeAccount, navigate, switchDemoAccount, switchActiveRole} =
    useKynexa();
  const t = copy[state.language].home.v2.proCta;

  const handleEnterAsPro = () => {
    if (activeAccount.activeRole === 'trainer') {
      navigate('dashboard');
      return;
    }
    if (activeAccount.roles.includes('trainer')) {
      switchActiveRole('trainer');
      navigate('dashboard');
      return;
    }
    switchDemoAccount('acc_trainer');
    navigate('dashboard');
  };

  return (
    <section className="relative bg-[#2A1D15] text-[#FFFCF7] py-16 sm:py-20 overflow-hidden border-t border-[#FFB347]/15">
      <TopographicPattern position="bottom-right" variant="dark" />

      <div className="relative z-10 max-w-[1440px] mx-auto px-4 sm:px-8 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
        <div className="max-w-2xl space-y-3">
          <p className="kynexa-eyebrow text-[#FFB347]">{t.eyebrow}</p>
          <h2 className="kynexa-section-title text-[#FFFCF7]">{t.title}</h2>
          <p className="text-base text-[#E5D9CA] leading-relaxed">{t.body}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={handleEnterAsPro}
            className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full bg-[#FFB347] hover:bg-[#FFA424] text-[#211710] text-sm font-bold cursor-pointer min-h-[48px] transition-colors whitespace-nowrap"
          >
            <span>{t.ctaPrimary}</span>
            <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => navigate('requests')}
            className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full border border-[#FFFCF7]/30 hover:bg-[#FFFCF7]/10 text-[#FFFCF7] text-sm font-semibold cursor-pointer min-h-[48px] transition-colors whitespace-nowrap"
          >
            <span>{t.ctaSecondary}</span>
            <ArrowRight className="w-4 h-4 text-[#FFB347]" aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  );
};
