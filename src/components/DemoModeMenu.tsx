import React, {useState} from 'react';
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
  onAfterAction?: () => void;
}

export const DemoModeMenu: React.FC<DemoModeMenuProps> = ({
  compact = false,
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
  const t = copy[state.language];
  const isIt = state.language === 'it';
  const rolesList: Role[] = ['owner', 'non_owner', 'trainer', 'breeder'];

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
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={
          compact
            ? 'w-full inline-flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg border border-[#DCE1D9] bg-[#F8F9F6] text-xs font-semibold text-[#101D35] hover:bg-[#EBF8F4] cursor-pointer min-h-[44px]'
            : 'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DCE1D9] bg-[#F8F9F6] hover:bg-[#EBF8F4] text-xs font-semibold text-[#101D35] transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[36px]'
        }
        aria-haspopup="dialog"
        aria-expanded={open}
      >
        <span className="inline-flex items-center gap-1.5">
          <SlidersHorizontal className="w-3.5 h-3.5 text-[#087F75]" aria-hidden="true" />
          <span>{t.demoMenu.button}</span>
        </span>
        <span className="text-[11px] font-medium text-[#087F75] hidden xl:inline">
          · {activeAccount.name.split(' ')[0]}
        </span>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 bg-[#101D35]/50 flex items-end sm:items-center justify-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="demo-mode-menu-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setOpen(false);
          }}
        >
          <div className="bg-white border border-[#DCE1D9] rounded-t-2xl sm:rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-5 sm:p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#DCE1D9]">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#087F75]">
                  {t.demoMenu.badge}
                </p>
                <h2
                  id="demo-mode-menu-title"
                  className="text-lg font-bold text-[#101D35] mt-0.5"
                >
                  {t.demoMenu.button} — {activeAccount.name}
                </h2>
                <p className="text-xs text-[#4A576D] mt-1">{t.demoMenu.notice}</p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="p-2 text-[#4A576D] hover:text-[#101D35] cursor-pointer min-h-[44px] min-w-[44px] flex items-center justify-center"
                aria-label={t.common.close}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-5 space-y-6">
              {/* 1. Switch demo account */}
              <section>
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#344259] mb-2.5 flex items-center gap-1.5">
                  <UserCheck className="w-4 h-4 text-[#087F75]" aria-hidden="true" />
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
                        className={`text-left p-3 rounded-xl border transition-colors cursor-pointer min-h-[44px] flex items-center justify-between gap-2 ${
                          isCurrent
                            ? 'bg-[#101D35] border-[#101D35] text-white'
                            : 'bg-[#F8F9F6] border-[#DCE1D9] text-[#101D35] hover:border-[#087F75]'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold truncate">{acc.name}</p>
                          <p
                            className={`text-xs truncate ${
                              isCurrent ? 'text-[#B9EFE0]' : 'text-[#4A576D]'
                            }`}
                          >
                            {acc.city} · {acc.roles.map((r) => t.demoMenu.roles[r]).join(' + ')}
                          </p>
                        </div>
                        {isCurrent && (
                          <Check className="w-4 h-4 text-[#B9EFE0] shrink-0" aria-hidden="true" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* 2. Switch active role on the SAME account */}
              <section>
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#344259] mb-1">
                  {t.demoMenu.roleSection}
                </h3>
                <p className="text-xs text-[#4A576D] mb-2.5">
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
                        className={`px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer min-h-[44px] whitespace-nowrap transition-colors ${
                          active
                            ? 'bg-[#087F75] text-white'
                            : 'bg-[#F8F9F6] border border-[#DCE1D9] text-[#101D35] hover:border-[#087F75]'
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
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#344259] mb-2.5 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-[#087F75]" aria-hidden="true" />
                  <span>{t.demoMenu.cumulativeSection}</span>
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {rolesList.map((role) => {
                    const enabled = activeAccount.roles.includes(role);
                    return (
                      <div
                        key={role}
                        className="flex items-center justify-between gap-3 p-2.5 rounded-xl border border-[#DCE1D9] bg-[#F8F9F6]"
                      >
                        <span className="text-xs font-semibold text-[#101D35]">
                          {t.demoMenu.roles[role]}
                        </span>
                        <button
                          type="button"
                          onClick={() => toggleCumulativeRole(role)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer min-h-[36px] whitespace-nowrap ${
                            enabled
                              ? 'bg-[#101D35] text-white'
                              : 'bg-white border border-[#DCE1D9] text-[#101D35] hover:bg-[#EBF8F4]'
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
              <section className="pt-4 border-t border-[#DCE1D9] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
                <button
                  type="button"
                  onClick={handleLoadBolognaScenario}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#087F75] hover:bg-[#066860] text-white text-xs font-semibold cursor-pointer min-h-[44px]"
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
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-[#DCE1D9] hover:bg-[#F8F9F6] text-[#101D35] text-xs font-semibold cursor-pointer min-h-[44px]"
                >
                  <RotateCcw className="w-4 h-4 text-[#087F75]" aria-hidden="true" />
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
