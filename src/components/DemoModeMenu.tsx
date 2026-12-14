import React, {useEffect, useRef, useState} from 'react';
import {
  Check,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  UserCheck,
  X,
} from 'lucide-react';
import {useKynexa} from '../context/KynexaContext';
import {copy} from '../i18n/translations';
import {Role} from '../types/kynexa';

interface DemoModeMenuProps {
  compact?: boolean;
  darkSurface?: boolean;
  triggerStyle?: 'default' | 'header_link';
  onAfterAction?: () => void;
}

export const DemoModeMenu: React.FC<DemoModeMenuProps> = ({
  compact = false,
  darkSurface = false,
  triggerStyle = 'default',
  onAfterAction,
}) => {
  const {
    state,
    activeAccount,
    switchDemoAccount,
    switchActiveRole,
    toggleCumulativeRole,
    resetDemo,
    navigate,
  } = useKynexa();

  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const t = copy[state.language];
  const isIt = state.language === 'it';
  const rolesList: Role[] = ['owner', 'non_owner', 'trainer', 'breeder'];

  useEffect(() => {
    if (!open) return;
    const prevFocus = document.activeElement as HTMLElement | null;
    closeButtonRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      if (triggerRef.current && document.contains(triggerRef.current)) {
        triggerRef.current.focus();
      } else if (prevFocus && document.contains(prevFocus)) {
        prevFocus.focus();
      }
    };
  }, [open]);

  const handleLoadBolognaScenario = () => {
    switchDemoAccount('acc_owner');
    setOpen(false);
    onAfterAction?.();
    navigate('requests', undefined, {
      discipline: 'Mantrailing',
      city: 'Bologna',
      date: '2027-05-15',
      language: 'IT',
      query: '',
    });
  };

  return (
    <>
      {triggerStyle === 'header_link' ? (
        <button
          ref={triggerRef}
          type="button"
          onClick={() => setOpen(true)}
          className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px] ${
            darkSurface
              ? 'text-[#FFFCF7]/95 hover:text-[#FFB347] hover:bg-[#FFFCF7]/10'
              : 'text-[#241A15] hover:text-[#9E4702] hover:bg-[#F3EBDD]'
          }`}
          aria-haspopup="dialog"
          aria-expanded={open}
          title={`${t.nav.signIn} · ${activeAccount.name} (${t.demoMenu.roles[activeAccount.activeRole]})`}
        >
          <span>{t.nav.signIn}</span>
        </button>
      ) : (
        <button
          ref={triggerRef}
          type="button"
          onClick={() => setOpen(true)}
          className={
            compact
              ? 'w-full inline-flex items-center justify-between gap-2 px-4 py-2.5 rounded-full border border-[#E9DFD2] bg-[#F3EBDD]/70 text-xs font-semibold text-[#241A15] hover:bg-[#F3EBDD] cursor-pointer min-h-[44px]'
              : darkSurface
              ? 'inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[#FFD49A]/30 bg-[#211710]/55 hover:bg-[#34291E] text-xs font-medium text-[#FFFCF7] transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[38px]'
              : 'inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[#E9DFD2] bg-[#FFFCF7] hover:bg-[#F3EBDD] text-xs font-semibold text-[#241A15] transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[38px]'
          }
          aria-haspopup="dialog"
          aria-expanded={open}
        >
          <span className="inline-flex items-center gap-1.5">
            <SlidersHorizontal
              className={`w-3.5 h-3.5 ${darkSurface ? 'text-[#FFB347]' : 'text-[#9E4702]'}`}
              aria-hidden="true"
            />
            <span>{t.demoMenu.button}</span>
          </span>
          <span
            className={`text-[11px] font-medium hidden xl:inline ${
              darkSurface ? 'text-[#FFD49A]' : 'text-[#5A4C42]'
            }`}
          >
            · {activeAccount.name.split(' ')[0]}
          </span>
        </button>
      )}

      {open && (
        <div
          className="fixed inset-0 z-50 bg-[#211710]/70 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="demo-mode-menu-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setOpen(false);
          }}
        >
          <div className="bg-[#FAF7F1] border border-[#E9DFD2] rounded-t-2xl sm:rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-5 sm:p-7 shadow-2xl text-[#241A15]">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#E9DFD2]">
              <div>
                <p className="kynexa-eyebrow text-[#9E4702]">
                  {t.demoMenu.badge}
                </p>
                <h2
                  id="demo-mode-menu-title"
                  className="text-xl font-extrabold text-[#241A15] mt-1"
                >
                  {activeAccount.name} · {t.demoMenu.roles[activeAccount.activeRole]}
                </h2>
                <p className="text-xs text-[#5A4C42] mt-1">{t.demoMenu.notice}</p>
              </div>
              <button
                ref={closeButtonRef}
                type="button"
                onClick={() => setOpen(false)}
                className="p-2 text-[#5A4C42] hover:text-[#241A15] cursor-pointer min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full hover:bg-[#F3EBDD]"
                aria-label={t.common.close}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-5 space-y-6">
              {/* 1. Switch demo account */}
              <section>
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#34291E] mb-2.5 flex items-center gap-1.5">
                  <UserCheck className="w-4 h-4 text-[#A74717]" aria-hidden="true" />
                  <span>{t.demoMenu.accountSection}</span>
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {Object.values(state.accounts).map((acc) => {
                    const isCurrent = acc.id === activeAccount.id;
                    return (
                      <button
                        key={acc.id}
                        type="button"
                        onClick={() => {
                          switchDemoAccount(acc.id);
                          setOpen(false);
                          onAfterAction?.();
                        }}
                        className={`text-left p-3.5 rounded-xl border transition-colors cursor-pointer min-h-[44px] flex items-center justify-between gap-2 ${
                          isCurrent
                            ? 'bg-[#21160F] border-[#21160F] text-[#FCF7EF]'
                            : 'bg-white border-[#DFD3C3] text-[#21160F] hover:border-[#A74717]'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold truncate">{acc.name}</p>
                          <p
                            className={`text-xs truncate ${
                              isCurrent ? 'text-[#FFD49A]' : 'text-[#705F50]'
                            }`}
                          >
                            {acc.city} · {acc.roles.map((r) => t.demoMenu.roles[r]).join(' + ')}
                          </p>
                        </div>
                        {isCurrent && (
                          <Check className="w-4 h-4 text-[#FFB563] shrink-0" aria-hidden="true" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* 2. Switch active role on the SAME account */}
              <section>
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#34291E] mb-1">
                  {t.demoMenu.roleSection}
                </h3>
                <p className="text-xs text-[#705F50] mb-2.5">
                  {isIt
                    ? `Cambia la vista operativa restando sull'account ${activeAccount.name}.`
                    : `Switch operational view while staying logged in as ${activeAccount.name}.`}
                </p>
                <div className="flex flex-wrap gap-2">
                  {activeAccount.roles.map((role) => {
                    const active = activeAccount.activeRole === role;
                    return (
                      <button
                        key={role}
                        type="button"
                        onClick={() => {
                          switchActiveRole(role);
                          setOpen(false);
                          onAfterAction?.();
                          navigate('dashboard');
                        }}
                        className={`px-4 py-2 rounded-full text-xs font-semibold cursor-pointer min-h-[42px] whitespace-nowrap transition-colors ${
                          active
                            ? 'bg-[#FFB563] text-[#21160F]'
                            : 'bg-white border border-[#DFD3C3] text-[#21160F] hover:border-[#A74717]'
                        }`}
                      >
                        {t.demoMenu.roles[role]}
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* 3. Cumulative roles on same account */}
              <section>
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#34291E] mb-2.5 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-[#A74717]" aria-hidden="true" />
                  <span>{t.demoMenu.cumulativeSection}</span>
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {rolesList.map((role) => {
                    const enabled = activeAccount.roles.includes(role);
                    return (
                      <div
                        key={role}
                        className="flex items-center justify-between gap-3 p-2.5 rounded-xl border border-[#DFD3C3] bg-white"
                      >
                        <span className="text-xs font-semibold text-[#21160F]">
                          {t.demoMenu.roles[role]}
                        </span>
                        <button
                          type="button"
                          onClick={() => toggleCumulativeRole(role)}
                          className={`px-3.5 py-1.5 rounded-full text-xs font-semibold cursor-pointer min-h-[36px] whitespace-nowrap ${
                            enabled
                              ? 'bg-[#21160F] text-[#FCF7EF]'
                              : 'bg-[#FCF7EF] border border-[#DFD3C3] text-[#21160F] hover:bg-[#EFE5D6]'
                          }`}
                        >
                          {enabled
                            ? isIt
                              ? 'Abilitato'
                              : 'Enabled'
                            : isIt
                            ? 'Abilita'
                            : 'Enable'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Actions: Demo Scenario & Reset */}
              <section className="pt-4 border-t border-[#DFD3C3] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
                <button
                  type="button"
                  onClick={handleLoadBolognaScenario}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-[#FFB563] hover:bg-[#FFD49A] text-[#21160F] text-xs font-bold cursor-pointer min-h-[44px]"
                >
                  <Sparkles className="w-4 h-4" aria-hidden="true" />
                  <span>{t.demoMenu.scenarioBtn}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    resetDemo();
                    setOpen(false);
                    onAfterAction?.();
                  }}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full border border-[#DFD3C3] bg-white hover:bg-[#EFE5D6] text-[#21160F] text-xs font-semibold cursor-pointer min-h-[44px]"
                >
                  <RotateCcw className="w-4 h-4 text-[#A74717]" aria-hidden="true" />
                  <span>{t.demoMenu.reset}</span>
                </button>
              </section>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
