import React from 'react';
import {BreederDashboard} from '../components/dashboard/BreederDashboard';
import {NonOwnerDashboard} from '../components/dashboard/NonOwnerDashboard';
import {OwnerDashboard} from '../components/dashboard/OwnerDashboard';
import {TrainerDashboard} from '../components/dashboard/TrainerDashboard';
import {useKynexa} from '../context/KynexaContext';
import {copy} from '../i18n/translations';
import {Role} from '../types/kynexa';

const ALL_ROLES: Role[] = ['owner', 'non_owner', 'trainer', 'breeder'];

export const DashboardPage: React.FC = () => {
  const {state, activeAccount, switchActiveRole, toggleCumulativeRole} = useKynexa();
  const t = copy[state.language];
  const isIt = state.language === 'it';
  const role: Role = activeAccount.activeRole;

  return (
    <div className="bg-[#F8F8F4] min-h-[calc(100vh-80px)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-[#CDD2D9]">
          <div>
            <p className="kynexa-eyebrow text-[#BD431A]">
              {activeAccount.name} · {activeAccount.city}
            </p>
            <h1 className="text-2xl sm:text-3xl font-display font-bold text-[#171D26] tracking-tight mt-1">
              {t.demoMenu.roles[role]} — {t.nav.profile}
            </h1>
            <p className="text-xs sm:text-sm text-[#485361] mt-1">
              {isIt
                ? 'Un account può cumulare più ruoli mantenendo separate le attività private da quelle professionali.'
                : 'A single account can combine multiple roles while keeping private requests separate from professional data.'}
            </p>
          </div>

          {/* Active role tabs on SAME account + cumulative toggles */}
          <div className="flex flex-col items-start lg:items-end gap-2.5">
            <div className="flex flex-wrap items-center gap-1.5 bg-white border border-[#CDD2D9] rounded-[12px] p-1">
              {activeAccount.roles.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => switchActiveRole(r)}
                  className={`px-3.5 py-1.5 rounded-[10px] text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 min-h-[36px] transition-colors ${
                    activeAccount.activeRole === r
                      ? 'bg-[#171D26] text-[#F8F8F4] dark-focus-surface'
                      : 'text-[#343D49] hover:bg-[#E8EBEF]'
                  }`}
                >
                  {t.demoMenu.roles[r]}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#485361]">
              <span>{t.demoMenu.cumulativeSection}:</span>
              {ALL_ROLES.map((r) => {
                const enabled = activeAccount.roles.includes(r);
                return (
                  <button
                    key={r}
                    type="button"
                    onClick={() => toggleCumulativeRole(r)}
                    className={`px-2.5 py-1 rounded-[6px] border cursor-pointer transition-colors ${
                      enabled
                        ? 'border-[#BD431A]/40 text-[#963818] bg-[#FFF4EE] font-semibold'
                        : 'border-[#CDD2D9] text-[#485361] bg-white hover:bg-[#E8EBEF]'
                    }`}
                  >
                    {enabled ? '✓ ' : '+ '}
                    {t.demoMenu.roles[r]}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {role === 'owner' && <OwnerDashboard />}
        {role === 'non_owner' && <NonOwnerDashboard />}
        {role === 'trainer' && <TrainerDashboard />}
        {role === 'breeder' && <BreederDashboard />}
      </div>
    </div>
  );
};
