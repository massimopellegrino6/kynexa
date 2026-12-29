import React from 'react';
import {ArrowRight, CheckCircle2} from 'lucide-react';
import {TrainerWorkspaceGuard} from '../../../components/pro/ProfessionalWorkspaceGuard';
import {useKynexa} from '../../../context/KynexaContext';
import {getTrainerOverviewSummary} from '../../../utils/professionalWorkspaceSelectors';

export const TrainerOverviewPage: React.FC = () => {
  const {state, navigate} = useKynexa();
  const isIt = state.language === 'it';

  return (
    <TrainerWorkspaceGuard>
      {(trainer) => {
        const summary = getTrainerOverviewSummary({
          trainer,
          demands: state.stageDemands,
          trainers: state.trainers,
          proposals: state.stageProposals,
          individualRequests: state.individualRequests,
        });

        const metrics = [
          {
            label: isIt ? 'Richieste dirette' : 'Direct requests',
            value: summary.directRequestsCount,
            route: 'trainer_requests' as const,
          },
          {
            label: isIt ? 'Proposte in formazione' : 'In formation',
            value: summary.proposalsInFormationCount,
            route: 'trainer_events' as const,
          },
          {
            label: isIt ? 'Eventi confermati' : 'Confirmed events',
            value: summary.upcomingConfirmedCount,
            route: 'trainer_events' as const,
          },
          {
            label: isIt ? 'Opportunità locali (5+)' : 'Opportunities (5+)',
            value: summary.opportunitiesCount,
            route: 'trainer_opportunities' as const,
          },
        ];

        return (
          <div className="space-y-6">
            <header className="pb-5 border-b border-[#CDD2D9]">
              <p className="kynexa-eyebrow text-[#963818]">
                {trainer.name} · {trainer.city}
              </p>
              <h1 className="text-2xl sm:text-3xl font-display font-bold text-[#171D26] tracking-tight mt-1">
                {isIt ? 'Panoramica addestratore' : 'Trainer overview'}
              </h1>
              <p className="text-xs sm:text-sm text-[#485361] mt-1">
                {isIt
                  ? 'Le attività professionali che richiedono attenzione oggi, collegate alle rispettive sezioni operative.'
                  : 'Professional tasks requiring attention today, linked to their dedicated sections.'}
              </p>
            </header>

            <section
              aria-label={isIt ? 'Riepilogo operativo' : 'Operational summary'}
              className="grid grid-cols-2 lg:grid-cols-4 gap-3"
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
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-lg font-display font-bold text-[#171D26]">
                  {isIt ? 'Azioni consigliate' : 'Pending actions'}
                </h2>
                {summary.awaitingConsentIncomingCount > 0 && (
                  <span className="text-xs text-[#485361]">
                    {isIt
                      ? `${summary.awaitingConsentIncomingCount} rinvii in attesa di consenso cliente`
                      : `${summary.awaitingConsentIncomingCount} referrals awaiting client consent`}
                  </span>
                )}
              </div>

              {summary.actions.length === 0 ? (
                <div className="flex items-start gap-2.5 p-4 rounded-xl bg-[#F8F8F4] border border-[#CDD2D9] text-xs text-[#343D49]">
                  <CheckCircle2 className="w-4 h-4 text-[#166534] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>
                    {isIt
                      ? 'Nessuna operazione urgente al momento. Puoi esplorare le opportunità locali o aggiornare la disponibilità.'
                      : 'No urgent actions right now. You can review local opportunities or update your availability.'}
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
    </TrainerWorkspaceGuard>
  );
};
