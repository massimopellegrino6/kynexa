import React, {useEffect, useRef, useState} from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Award,
  CheckCircle2,
  HeartHandshake,
  X,
} from 'lucide-react';
import {useKynexa} from '../../context/KynexaContext';
import {copy} from '../../i18n/translations';
import {TopographicPattern} from '../TopographicPattern';

type ProModalMode = 'confirm_role_switch' | 'onboarding_preview' | null;

export const ProfessionalCTA: React.FC = () => {
  const {state, activeAccount, navigate, switchDemoAccount, switchActiveRole} =
    useKynexa();
  const t = copy[state.language].home.v2.proCta;
  const common = copy[state.language].common;

  const [modalMode, setModalMode] = useState<ProModalMode>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  const closeModal = () => {
    setModalMode(null);
    window.setTimeout(() => {
      triggerRef.current?.focus();
    }, 0);
  };

  useEffect(() => {
    if (!modalMode) return;
    closeBtnRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeModal();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [modalMode]);

  const handleEnterAsPro = () => {
    if (activeAccount.activeRole === 'trainer') {
      navigate('trainer_workspace');
      return;
    }
    if (activeAccount.roles.includes('trainer')) {
      setModalMode('confirm_role_switch');
      return;
    }
    setModalMode('onboarding_preview');
  };

  const confirmRoleSwitch = () => {
    setModalMode(null);
    switchActiveRole('trainer');
    navigate('trainer_workspace');
  };

  const handleExplicitDemoExplore = () => {
    setModalMode(null);
    switchDemoAccount('acc_trainer');
    navigate('trainer_workspace');
  };

  return (
    <section className="dark-focus-surface relative bg-[#171D26] text-[#F8F8F4] py-14 sm:py-18 overflow-hidden border-t border-[#252D38]">
      <TopographicPattern position="bottom-right" variant="dark" />

      <div className="relative z-10 max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-[5%] flex flex-col lg:flex-row lg:items-center justify-between gap-7 sm:gap-8">
        <div className="max-w-2xl space-y-3">
          <p className="kynexa-eyebrow text-[#FF6B35]">{t.eyebrow}</p>
          <h2 className="kynexa-section-title text-[#F8F8F4]">{t.title}</h2>
          <p className="text-base text-[#E8EBEF] leading-relaxed">{t.body}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            ref={triggerRef}
            type="button"
            onClick={handleEnterAsPro}
            className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-[12px] bg-[#FF6B35] hover:bg-[#E65320] active:bg-[#963818] active:text-[#FFFFFF] text-[#FFFFFF] text-sm font-semibold cursor-pointer min-h-[48px] transition-colors whitespace-nowrap"
          >
            <span>{t.ctaPrimary}</span>
            <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => navigate('requests')}
            className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-[12px] border border-[#F8F8F4]/35 hover:bg-[#252D38] text-[#F8F8F4] text-sm font-semibold cursor-pointer min-h-[48px] transition-colors whitespace-nowrap"
          >
            <span>{t.ctaSecondary}</span>
            <ArrowRight className="w-4 h-4 text-[#FF6B35]" aria-hidden="true" />
          </button>
        </div>
      </div>

      {modalMode === 'confirm_role_switch' && (
        <div
          className="fixed inset-0 z-50 bg-[#0C1017]/70 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pro-switch-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeModal();
          }}
        >
          <div className="bg-[#FFFFFF] border border-[#D9DEE5] rounded-t-2xl sm:rounded-2xl max-w-md w-full p-6 sm:p-7 shadow-2xl text-[#171D26] space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="kynexa-eyebrow text-[#BD431A]">{t.eyebrow}</p>
                <h3
                  id="pro-switch-title"
                  className="text-xl font-bold text-[#171D26] mt-1"
                >
                  {t.switchRoleTitle}
                </h3>
              </div>
              <button
                ref={closeBtnRef}
                type="button"
                onClick={closeModal}
                className="p-2 text-[#485361] hover:text-[#171D26] cursor-pointer min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl hover:bg-[#E8EBEF]"
                aria-label={common.close}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-sm text-[#485361] leading-relaxed">
              {t.switchRoleBody}
            </p>

            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={closeModal}
                className="px-5 py-2.5 rounded-[12px] border border-[#626D7B] hover:bg-[#E8EBEF] text-xs font-semibold text-[#171D26] cursor-pointer min-h-[44px]"
              >
                {common.cancel}
              </button>
              <button
                type="button"
                onClick={confirmRoleSwitch}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-[12px] bg-[#FF6B35] hover:bg-[#E65320] active:bg-[#963818] active:text-[#FFFFFF] text-[#FFFFFF] text-xs font-semibold cursor-pointer min-h-[44px]"
              >
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                <span>{t.switchRoleConfirm}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {modalMode === 'onboarding_preview' && (
        <div
          className="fixed inset-0 z-50 bg-[#0C1017]/70 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pro-onboarding-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeModal();
          }}
        >
          <div className="bg-[#FFFFFF] border border-[#D9DEE5] rounded-t-2xl sm:rounded-2xl max-w-xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-7 shadow-2xl text-[#171D26] space-y-5">
            <div className="flex items-start justify-between gap-4 pb-3 border-b border-[#D9DEE5]">
              <div>
                <p className="kynexa-eyebrow text-[#BD431A]">{t.eyebrow}</p>
                <h3
                  id="pro-onboarding-title"
                  className="text-2xl font-bold text-[#171D26] mt-1 tracking-tight"
                >
                  {t.modalTitle}
                </h3>
                <p className="text-sm text-[#485361] mt-1">{t.modalDesc}</p>
              </div>
              <button
                ref={closeBtnRef}
                type="button"
                onClick={closeModal}
                className="p-2 text-[#485361] hover:text-[#171D26] cursor-pointer min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl hover:bg-[#E8EBEF] shrink-0"
                aria-label={common.close}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-2xl border border-[#D9DEE5] bg-[#F8F8F4] p-4 space-y-2">
                <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-[#E8EBEF] text-[#BD431A]">
                  <Award className="w-4 h-4" aria-hidden="true" />
                </span>
                <h4 className="text-base font-semibold text-[#171D26]">
                  {t.roleTrainerTitle}
                </h4>
                <p className="text-xs text-[#485361] leading-relaxed">
                  {t.roleTrainerDesc}
                </p>
              </div>

              <div className="rounded-2xl border border-[#D9DEE5] bg-[#F8F8F4] p-4 space-y-2 flex flex-col justify-between">
                <div className="space-y-2">
                  <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-[#E8EBEF] text-[#BD431A]">
                    <HeartHandshake className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <h4 className="text-base font-semibold text-[#171D26]">
                    {t.roleBreederTitle}
                  </h4>
                  <p className="text-xs text-[#485361] leading-relaxed">
                    {t.roleBreederDesc}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setModalMode(null);
                    navigate('breeders');
                  }}
                  className="text-left text-xs font-semibold text-[#BD431A] hover:underline cursor-pointer pt-2"
                >
                  {t.roleBreederCta} →
                </button>
              </div>
            </div>

            <div className="rounded-xl bg-[#E8EBEF] border border-[#D9DEE5] p-4">
              <p className="text-xs text-[#343D49] leading-relaxed">
                {t.onboardingNote}
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 pt-1">
              <button
                type="button"
                onClick={handleExplicitDemoExplore}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-[12px] bg-[#171D26] hover:bg-[#252D38] text-[#F8F8F4] text-xs font-semibold cursor-pointer min-h-[44px]"
              >
                <span>{t.exploreDemoCta}</span>
                <ArrowRight
                  className="w-3.5 h-3.5 text-[#FF6B35]"
                  aria-hidden="true"
                />
              </button>

              <button
                type="button"
                onClick={closeModal}
                className="px-5 py-2.5 rounded-[12px] border border-[#626D7B] hover:bg-[#E8EBEF] text-xs font-semibold text-[#171D26] cursor-pointer min-h-[44px]"
              >
                {common.close}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
