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
    <div className="bg-[#FCF7EF] min-h-[calc(100vh-80px)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-[#DFD3C3]">
          <div>
            <p className="kynexa-eyebrow text-[#A74717]">
              {activeAccount.name} · {activeAccount.city}
            </p>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#21160F] tracking-tight mt-1">
              {t.demoMenu.roles[role]} — {t.nav.profile}
            </h1>
            <p className="text-xs sm:text-sm text-[#705F50] mt-1">
              {isIt
                ? 'Un account può cumulare più ruoli mantenendo separate le attività private da quelle professionali.'
                : 'A single account can combine multiple roles while keeping private requests separate from professional data.'}
            </p>
          </div>

          {/* Active role tabs on SAME account + cumulative toggles */}
          <div className="flex flex-col items-start lg:items-end gap-2.5">
            <div className="flex flex-wrap items-center gap-1.5 bg-white border border-[#DFD3C3] rounded-full p-1">
              {activeAccount.roles.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => switchActiveRole(r)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 min-h-[36px] transition-colors ${
                    activeAccount.activeRole === r
                      ? 'bg-[#21160F] text-[#FCF7EF]'
                      : 'text-[#34291E] hover:bg-[#EFE5D6]'
                  }`}
                >
                  {t.demoMenu.roles[r]}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#705F50]">
              <span>{t.demoMenu.cumulativeSection}:</span>
              {ALL_ROLES.map((r) => {
                const enabled = activeAccount.roles.includes(r);
                return (
                  <button
                    key={r}
                    type="button"
                    onClick={() => toggleCumulativeRole(r)}
                    className={`px-2.5 py-1 rounded-full border cursor-pointer transition-colors ${
                      enabled
                        ? 'border-[#A74717]/40 text-[#A74717] bg-[#FFF2DF] font-semibold'
                        : 'border-[#DFD3C3] text-[#705F50] bg-white hover:bg-[#EFE5D6]'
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
