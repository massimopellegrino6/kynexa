import React, {useEffect, useRef, useState} from 'react';
import {createPortal} from 'react-dom';
import {
  Check,
  LogOut,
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
    isAuthenticated,
    dataSource,
    switchDemoAccount,
    logout,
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
    switchDemoAccount('acc_owner', {redirectToArea: false});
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
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[12px] text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px] ${
            darkSurface
              ? 'text-[#F8F8F4]/95 hover:text-[#FF6B35] hover:bg-[#F8F8F4]/10'
              : 'text-[#171D26] hover:text-[#BD431A] hover:bg-[#E8EBEF]'
          }`}
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-label={t.nav.demoTools}
          title={`${t.nav.demoTools} · ${activeAccount.name} (${t.demoMenu.roles[activeAccount.activeRole]})`}
        >
          <SlidersHorizontal
            className={`w-3.5 h-3.5 ${darkSurface ? 'text-[#FF6B35]' : 'text-[#BD431A]'}`}
            aria-hidden="true"
          />
          <span className="hidden xl:inline">{t.nav.demoTools}</span>
        </button>
      ) : (
        <button
          ref={triggerRef}
          type="button"
          onClick={() => setOpen(true)}
          className={
            compact
              ? 'w-full inline-flex items-center justify-between gap-2 px-4 py-2.5 rounded-[12px] border border-[#D9DEE5] bg-[#E8EBEF] text-xs font-semibold text-[#171D26] hover:bg-[#CDD2D9] cursor-pointer min-h-[44px]'
              : darkSurface
              ? 'inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[12px] border border-[#343D49] bg-[#171D26]/80 hover:bg-[#252D38] text-xs font-medium text-[#F8F8F4] transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[38px]'
              : 'inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[12px] border border-[#D9DEE5] bg-[#FFFFFF] hover:bg-[#E8EBEF] text-xs font-semibold text-[#171D26] transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[38px]'
          }
          aria-haspopup="dialog"
          aria-expanded={open}
        >
          <span className="inline-flex items-center gap-1.5">
            <SlidersHorizontal
              className={`w-3.5 h-3.5 ${darkSurface ? 'text-[#FF6B35]' : 'text-[#BD431A]'}`}
              aria-hidden="true"
            />
            <span>{t.demoMenu.button}</span>
          </span>
          <span
            className={`text-[11px] font-medium hidden xl:inline ${
              darkSurface ? 'text-[#D9DEE5]' : 'text-[#485361]'
            }`}
          >
            · {activeAccount.name.split(' ')[0]}
          </span>
        </button>
      )}

      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            data-demo-modal="true"
            className="fixed inset-0 z-[100] bg-[#0C1017]/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="demo-mode-menu-title"
            onClick={(e) => {
              if (e.target === e.currentTarget) setOpen(false);
            }}
          >
            <div className="bg-[#F8F8F4] border border-[#D9DEE5] rounded-2xl max-w-2xl w-full max-h-[calc(100dvh-2rem)] overflow-y-auto p-5 sm:p-7 shadow-2xl text-[#171D26]">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#D9DEE5]">
              <div>
                <p className="kynexa-eyebrow text-[#BD431A]">
                  {t.demoMenu.badge} ·{' '}
                  {dataSource === 'supabase_local'
                    ? 'Persistence Demo (Supabase locale)'
                    : 'Demo locale (localStorage)'}
                </p>
                <h2
                  id="demo-mode-menu-title"
                  className="text-xl font-bold text-[#171D26] mt-1"
                >
                  {activeAccount.name} · {t.demoMenu.roles[activeAccount.activeRole]}
                </h2>
                <p className="text-xs text-[#485361] mt-1">{t.demoMenu.notice}</p>
              </div>
              <button
                ref={closeButtonRef}
                type="button"
                onClick={() => setOpen(false)}
                className="p-2 text-[#485361] hover:text-[#171D26] cursor-pointer min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl hover:bg-[#E8EBEF]"
                aria-label={t.common.close}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-5 space-y-6">
              {/* 1. Switch demo account */}
              <section>
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#343D49] mb-2.5 flex items-center gap-1.5">
                  <UserCheck className="w-4 h-4 text-[#BD431A]" aria-hidden="true" />
                  <span>{t.demoMenu.accountSection}</span>
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {Object.values(state.accounts).map((acc) => {
                    const isCurrent = acc.id === activeAccount.id;
                    const orgMembership = state.organizationMemberships.find(
                      (m) => m.accountId === acc.id && m.status === 'active'
                    );
                    const orgName = orgMembership
                      ? state.adoptionOrganizations.find(
                          (o) => o.id === orgMembership.organizationId
                        )?.name
                      : undefined;
                    const roleSubtitle = orgMembership
                      ? `${
                          orgMembership.role === 'manager'
                            ? isIt
                              ? 'Referente'
                              : 'Manager'
                            : isIt
                            ? 'Volontario'
                            : 'Volunteer'
                        } · ${orgName || 'Ente'}`
                      : acc.roles.map((r) => t.demoMenu.roles[r]).join(' + ');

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
                            ? 'bg-[#171D26] border-[#171D26] text-[#F8F8F4]'
                            : 'bg-[#FFFFFF] border-[#D9DEE5] text-[#171D26] hover:border-[#BD431A]'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold truncate">{acc.name}</p>
                          <p
                            className={`text-xs truncate ${
                              isCurrent ? 'text-[#D5E86C]' : 'text-[#626D7B]'
                            }`}
                          >
                            {acc.city} · {roleSubtitle}
                          </p>
                        </div>
                        {isCurrent && (
                          <Check className="w-4 h-4 text-[#FF6B35] shrink-0" aria-hidden="true" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* 2. Switch active role on the SAME account */}
              <section>
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#343D49] mb-1">
                  {t.demoMenu.roleSection}
                </h3>
                <p className="text-xs text-[#626D7B] mb-2.5">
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
                        className={`px-4 py-2 rounded-[12px] text-xs font-semibold cursor-pointer min-h-[42px] whitespace-nowrap transition-colors ${
                          active
                            ? 'bg-[#FF6B35] text-[#171D26]'
                            : 'bg-[#FFFFFF] border border-[#D9DEE5] text-[#171D26] hover:border-[#BD431A]'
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
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#343D49] mb-2.5 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-[#BD431A]" aria-hidden="true" />
                  <span>{t.demoMenu.cumulativeSection}</span>
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {rolesList.map((role) => {
                    const enabled = activeAccount.roles.includes(role);
                    return (
                      <div
                        key={role}
                        className="flex items-center justify-between gap-3 p-2.5 rounded-xl border border-[#D9DEE5] bg-[#FFFFFF]"
                      >
                        <span className="text-xs font-semibold text-[#171D26]">
                          {t.demoMenu.roles[role]}
                        </span>
                        <button
                          type="button"
                          onClick={() => toggleCumulativeRole(role)}
                          className={`px-3.5 py-1.5 rounded-[8px] text-xs font-semibold cursor-pointer min-h-[36px] whitespace-nowrap ${
                            enabled
                              ? 'bg-[#171D26] text-[#F8F8F4]'
                              : 'bg-[#F8F8F4] border border-[#D9DEE5] text-[#171D26] hover:bg-[#E8EBEF]'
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
              <section className="pt-4 border-t border-[#D9DEE5] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
                <button
                  type="button"
                  onClick={handleLoadBolognaScenario}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-[12px] bg-[#FF6B35] hover:bg-[#E65320] active:bg-[#963818] active:text-[#FFFFFF] text-[#171D26] text-xs font-semibold cursor-pointer min-h-[44px]"
                >
                  <Sparkles className="w-4 h-4" aria-hidden="true" />
                  <span>{t.demoMenu.scenarioBtn}</span>
                </button>

                <div className="flex flex-wrap items-center gap-2">
                  {isAuthenticated && (
                    <button
                      type="button"
                      onClick={() => {
                        setOpen(false);
                        onAfterAction?.();
                        logout();
                      }}
                      className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-[12px] border border-[#D9DEE5] bg-[#FFFFFF] hover:bg-[#E8EBEF] text-[#171D26] text-xs font-semibold cursor-pointer min-h-[44px]"
                    >
                      <LogOut className="w-4 h-4 text-[#963818]" aria-hidden="true" />
                      <span>{isIt ? 'Esci' : 'Sign out'}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      resetDemo();
                      setOpen(false);
                      onAfterAction?.();
                    }}
                    className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-[12px] border border-[#626D7B] bg-[#FFFFFF] hover:bg-[#E8EBEF] text-[#171D26] text-xs font-semibold cursor-pointer min-h-[44px]"
                  >
                    <RotateCcw className="w-4 h-4 text-[#BD431A]" aria-hidden="true" />
                    <span>{t.demoMenu.reset}</span>
                  </button>
                </div>
              </section>
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  );
};
