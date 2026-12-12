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
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#087F75]">
            {activeAccount.name} · {activeAccount.city}
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#101D35] mt-1">
            {t.demoMenu.roles[role]} — {t.nav.profile}
          </h1>
          <p className="text-xs text-[#4A576D] mt-1">
            {isIt
              ? 'Un account può cumulare più ruoli mantenendo separate le attività private da quelle professionali.'
              : 'A single account can combine multiple roles while keeping private requests separate from professional data.'}
          </p>
        </div>

        {/* Active role tabs on SAME account + cumulative toggles */}
        <div className="flex flex-col items-start lg:items-end gap-2">
          <div className="flex flex-wrap items-center gap-1.5 bg-white border border-[#DCE1D9] rounded-xl p-1">
            {activeAccount.roles.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => switchActiveRole(r)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 min-h-[36px] ${
                  activeAccount.activeRole === r
                    ? 'bg-[#101D35] text-white'
                    : 'text-[#344259] hover:bg-[#F8F9F6]'
                }`}
              >
                {t.demoMenu.roles[r]}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#4A576D]">
            <span>{t.demoMenu.cumulativeSection}:</span>
            {ALL_ROLES.map((r) => {
              const enabled = activeAccount.roles.includes(r);
              return (
                <button
                  key={r}
                  type="button"
                  onClick={() => toggleCumulativeRole(r)}
                  className={`px-2 py-0.5 rounded border cursor-pointer transition-colors ${
                    enabled
                      ? 'border-[#087F75] text-[#06524C] bg-[#EBF8F4] font-semibold'
                      : 'border-[#DCE1D9] text-[#4A576D] bg-white hover:bg-[#F8F9F6]'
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
  );
};
