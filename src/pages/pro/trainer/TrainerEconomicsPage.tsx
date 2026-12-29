import React from 'react';
import {TrainerWorkspaceGuard} from '../../../components/pro/ProfessionalWorkspaceGuard';
import {useKynexa} from '../../../context/KynexaContext';
import {computeTrainerEconomics} from '../../../utils/economicsUtils';
import {
  computeTrainerUnpaidSummary,
  getTrainerProposalBuckets,
} from '../../../utils/professionalWorkspaceSelectors';

export const TrainerEconomicsPage: React.FC = () => {
  const {state} = useKynexa();
  const isIt = state.language === 'it';

  return (
    <TrainerWorkspaceGuard>
      {(trainer) => {
        const buckets = getTrainerProposalBuckets(
          state.stageProposals,
          trainer.id
        );
        const econ = computeTrainerEconomics(buckets.all, state.pilotFeeEur);
        const unpaid = computeTrainerUnpaidSummary(buckets.all);

        return (
          <div className="space-y-6">
            <header className="pb-5 border-b border-[#CDD2D9]">
              <p className="kynexa-eyebrow text-[#963818]">
                {isIt
                  ? 'Modello pilota · nessun incasso automatico'
                  : 'Pilot model · no automated billing'}
              </p>
              <h1 className="text-2xl sm:text-3xl font-display font-bold text-[#171D26] tracking-tight mt-1">
                {isIt ? 'Economia' : 'Economics'}
              </h1>
              <p className="text-xs sm:text-sm text-[#485361] mt-1">
                {isIt
                  ? 'Separazione chiara tra volume teorico stimato, quote dichiarate dall’organizzatore, partecipazioni non saldate e corrispettivo pilota di 49 € sugli eventi svolti.'
                  : 'Clear separation between estimated theoretical volume, organizer-declared payments, unpaid participations, and the €49 pilot fee on completed events.'}
              </p>
            </header>

            <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="kynexa-card-light p-5">
                <dt className="text-xs text-[#485361]">
                  {isIt ? 'Entrate teoriche previste' : 'Theoretical volume'}
                </dt>
                <dd className="text-2xl font-display font-bold text-[#171D26] tabular-nums mt-1">
                  {econ.potentialSalesVolume} €
                </dd>
                <p className="text-[11px] text-[#626D7B] mt-1">
                  {isIt
                    ? 'Non corrisponde a somme effettivamente incassate.'
                    : 'Does not represent settled payments.'}
                </p>
              </div>

              <div className="kynexa-card-light p-5">
                <dt className="text-xs text-[#485361]">
                  {isIt ? 'Entrate dichiarate' : 'Declared revenue'}
                </dt>
                <dd className="text-2xl font-display font-bold text-[#171D26] tabular-nums mt-1">
                  {econ.declaredRevenue} €
                </dd>
                <p className="text-[11px] text-[#626D7B] mt-1 tabular-nums">
                  {econ.declaredPaymentsCount}{' '}
                  {isIt ? 'quote dichiarate' : 'declared payments'}
                </p>
              </div>

              <div className="kynexa-card-light p-5">
                <dt className="text-xs text-[#485361]">
                  {isIt ? 'Partecipazioni non saldate' : 'Unpaid participations'}
                </dt>
                <dd className="text-2xl font-display font-bold text-[#963818] tabular-nums mt-1">
                  {unpaid.unpaidValidAdhesionsCount}
                </dd>
                <p className="text-[11px] text-[#626D7B] mt-1 tabular-nums">
                  {unpaid.unpaidEstimatedVolume} €{' '}
                  {isIt ? 'non ancora dichiarati' : 'not yet declared'}
                </p>
              </div>

              <div className="kynexa-card-light p-5">
                <dt className="text-xs text-[#485361]">
                  {isIt ? 'Adesioni confermate' : 'Confirmed adhesions'}
                </dt>
                <dd className="text-2xl font-display font-bold text-[#171D26] tabular-nums mt-1">
                  {econ.confirmedAdhesionsCount}
                </dd>
              </div>

              <div className="kynexa-card-light p-5">
                <dt className="text-xs text-[#485361]">
                  {isIt ? 'Presenze registrate' : 'Recorded attendance'}
                </dt>
                <dd className="text-2xl font-display font-bold text-[#171D26] tabular-nums mt-1">
                  {econ.recordedAttendanceCount}
                </dd>
              </div>

              <div className="rounded-2xl p-5 bg-[#171D26] border border-[#343D49] text-[#F8F8F4] dark-focus-surface">
                <dt className="text-xs font-semibold text-[#D5E86C]">
                  {isIt
                    ? `Corrispettivo pilota (${state.pilotFeeEur} € × ${econ.completedEventsCount} svolti)`
                    : `Pilot fee (€${state.pilotFeeEur} × ${econ.completedEventsCount} completed)`}
                </dt>
                <dd className="text-2xl font-display font-bold text-[#F8F8F4] tabular-nums mt-1">
                  {econ.platformPilotCost} €
                </dd>
              </div>
            </dl>
          </div>
        );
      }}
    </TrainerWorkspaceGuard>
  );
};
