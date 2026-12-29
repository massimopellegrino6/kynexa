import React from 'react';
import {ArrowRight, CheckCircle2, Plus} from 'lucide-react';
import {BreederWorkspaceGuard} from '../../../components/pro/ProfessionalWorkspaceGuard';
import {useKynexa} from '../../../context/KynexaContext';
import {getBreederOverviewSummary} from '../../../utils/professionalWorkspaceSelectors';

export const BreederOverviewPage: React.FC = () => {
  const {state, navigate} = useKynexa();
  const isIt = state.language === 'it';

  return (
    <BreederWorkspaceGuard>
      {(breeder) => {
        const summary = getBreederOverviewSummary({
          breeder,
          litters: state.litters,
          applications: state.breederApplications,
          handoverInvites: state.handoverInvites,
          communities: state.litterCommunities,
          memberships: state.litterCommunityMemberships,
          dogs: state.dogs,
          accounts: state.accounts,
        });

        const metrics = [
          {
            label: isIt ? 'Cucciolate attive' : 'Active litters',
            value: summary.activeLittersCount,
            route: 'breeder_litters' as const,
          },
          {
            label: isIt ? 'Nascite attese' : 'Expected births',
            value: summary.expectedBirthsCount,
            route: 'breeder_litters' as const,
          },
          {
            label: isIt ? 'Candidature aperte' : 'Open applications',
            value: summary.openApplicationsCount,
            route: 'breeder_applications' as const,
          },
          {
            label: isIt ? 'Affidi pendenti' : 'Pending handovers',
            value: summary.pendingHandoversCount,
            route: 'breeder_handovers' as const,
          },
          {
            label: isIt ? 'Famiglie collegate' : 'Connected families',
            value: summary.connectedFamiliesCount,
            route: 'breeder_families' as const,
          },
        ];

        return (
          <div className="space-y-6">
            <header className="pb-5 border-b border-[#CDD2D9] flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <p className="kynexa-eyebrow text-[#963818]">
                  {breeder.kennelName} · {breeder.city}
                </p>
                <h1 className="text-2xl sm:text-3xl font-display font-bold text-[#171D26] tracking-tight mt-1">
                  {isIt ? 'Panoramica allevatore' : 'Breeder overview'}
                </h1>
                <p className="text-xs sm:text-sm text-[#485361] mt-1">
                  {isIt
                    ? 'Accompagna il ciclo di vita delle cucciolate e la continuità con le famiglie affidatarie.'
                    : 'Follow the lifecycle of your litters and stay connected with adopting families.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate('litter_create')}
                className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-[12px] bg-[#FF6B35] hover:bg-[#E65320] active:bg-[#963818] active:text-[#FFFFFF] text-[#171D26] text-xs font-bold cursor-pointer min-h-[42px] shrink-0 transition-colors"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>{isIt ? 'Nuova cucciolata' : 'New litter'}</span>
              </button>
            </header>

            <section
              aria-label={isIt ? 'Riepilogo allevamento' : 'Kennel summary'}
              className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3"
            >
              {metrics.map((m) => (
                <button
                  key={m.label}
                  type="button"
                  onClick={() => navigate(m.route)}
                  className="kynexa-card-light p-4 text-left hover:border-[#963818] transition-colors cursor-pointer space-y-1 min-h-[88px]"
                >
                  <p className="text-xs text-[#485361] font-medium">{m.label}</p>
                  <p className="text-2xl font-display font-bold text-[#171D26] tabular-nums">
                    {m.value}
                  </p>
                </button>
              ))}
            </section>

            <section className="kynexa-card-light p-5 sm:p-6 space-y-4">
              <h2 className="text-lg font-display font-bold text-[#171D26]">
                {isIt ? 'Operazioni da completare' : 'Pending tasks'}
              </h2>

              {summary.actions.length === 0 ? (
                <div className="flex items-start gap-2.5 p-4 rounded-xl bg-[#F8F8F4] border border-[#CDD2D9] text-xs text-[#343D49]">
                  <CheckCircle2 className="w-4 h-4 text-[#166534] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>
                    {isIt
                      ? 'Tutte le operazioni principali sono aggiornate.'
                      : 'All primary kennel operations are up to date.'}
                  </span>
                </div>
              ) : (
                <ul className="divide-y divide-[#E8EBEF]">
                  {summary.actions.map((item) => (
                    <li
                      key={item.id}
                      className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-0.5">
                        <p className="text-sm font-semibold text-[#171D26]">
                          {isIt ? item.labelIt : item.labelEn}
                        </p>
                        <p className="text-xs text-[#485361]">
                          {isIt ? item.detailIt : item.detailEn}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => navigate(item.targetRoute, item.detailId)}
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-[10px] bg-[#171D26] hover:bg-[#252D38] active:bg-[#0F141B] text-[#F8F8F4] text-xs font-semibold cursor-pointer min-h-[40px] shrink-0 transition-colors"
                      >
                        <span>{isIt ? 'Apri sezione' : 'Open'}</span>
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        );
      }}
    </BreederWorkspaceGuard>
  );
};
