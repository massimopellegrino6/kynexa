import React from 'react';
import {HandoverInvitePanel} from '../../../components/pro/HandoverInvitePanel';
import {BreederWorkspaceGuard} from '../../../components/pro/ProfessionalWorkspaceGuard';
import {useKynexa} from '../../../context/KynexaContext';
import {copy} from '../../../i18n/translations';
import {formatLocalDate} from '../../../utils/dateUtils';
import {
  getBreederHandoverInvites,
  getBreederLitters,
} from '../../../utils/professionalWorkspaceSelectors';

export const BreederHandoversPage: React.FC = () => {
  const {state, nav, revokeHandoverInvite} = useKynexa();
  const t = copy[state.language];
  const isIt = state.language === 'it';

  return (
    <BreederWorkspaceGuard>
      {(breeder) => {
        const brLitters = getBreederLitters(state.litters, breeder.id);
        const brHandovers = getBreederHandoverInvites(
          state.handoverInvites,
          breeder.id
        );

        return (
          <div className="space-y-6">
            <header className="pb-5 border-b border-[#CDD2D9]">
              <p className="kynexa-eyebrow text-[#963818]">
                {breeder.kennelName}
              </p>
              <h1 className="text-2xl sm:text-3xl font-display font-bold text-[#171D26] tracking-tight mt-1">
                {isIt ? 'Affidi e passaggi scheda' : 'Handovers'}
              </h1>
              <p className="text-xs sm:text-sm text-[#485361] mt-1">
                {isIt
                  ? 'Seleziona una qualsiasi cucciolata autorizzata, un cucciolo effettivamente trasferibile e la famiglia destinataria. Gli inviti sono monouso, validi 7 giorni e revocabili; le note interne restano escluse.'
                  : 'Select any authorized litter, an eligible puppy, and the recipient family. Invites are single-use, valid for 7 days, and revocable; internal notes stay excluded.'}
              </p>
            </header>

            <section className="kynexa-card-light p-5 sm:p-6 space-y-4">
              <h2 className="text-base font-display font-bold text-[#171D26]">
                {isIt ? 'Nuovo invito di affido' : 'New handover invite'}
              </h2>
              <HandoverInvitePanel
                breeder={breeder}
                litters={brLitters}
                initialLitterId={nav.prefilledFilters?.handoverLitterId}
                initialPuppyId={nav.prefilledFilters?.handoverPuppyId}
              />
            </section>

            <section className="kynexa-card-light p-5 sm:p-6 space-y-4">
              <h2 className="text-base font-display font-bold text-[#171D26]">
                {isIt
                  ? `Inviti emessi (${brHandovers.length})`
                  : `Issued invites (${brHandovers.length})`}
              </h2>

              {brHandovers.length === 0 ? (
                <p className="text-xs text-[#485361]">
                  {isIt
                    ? 'Nessun invito di affido registrato per questo allevamento.'
                    : 'No handover invites recorded for this kennel.'}
                </p>
              ) : (
                <div className="divide-y divide-[#E8EBEF]">
                  {brHandovers.map((inv) => {
                    const recipient = state.accounts[inv.targetAccountId];
                    const litter = state.litters.find(
                      (l) => l.id === inv.litterId
                    );
                    return (
                      <div
                        key={inv.id}
                        className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                      >
                        <div className="space-y-0.5">
                          <p className="font-bold text-[#171D26]">
                            {inv.puppyName}{' '}
                            {litter
                              ? `· ${isIt ? litter.titleIt : litter.titleEn}`
                              : ''}
                          </p>
                          <p className="text-[#485361]">
                            {isIt ? 'Destinatario:' : 'Recipient:'}{' '}
                            <strong className="text-[#171D26]">
                              {recipient?.name || inv.targetAccountId}
                            </strong>{' '}
                            · {isIt ? 'Scade:' : 'Expires:'}{' '}
                            <span className="tabular-nums">
                              {formatLocalDate(inv.expiresAt, state.language)}
                            </span>
                          </p>
                          <p className="text-[11px] text-[#626D7B]">
                            {isIt ? 'Stato:' : 'Status:'}{' '}
                            <strong className="text-[#963818]">
                              {t.statuses[inv.status]}
                            </strong>{' '}
                            · {isIt ? 'Community:' : 'Community:'}{' '}
                            {inv.groupLitterInviteStatus}
                          </p>
                        </div>

                        {inv.status === 'pending' && (
                          <button
                            type="button"
                            onClick={() => revokeHandoverInvite(inv.id)}
                            className="px-3.5 py-2 rounded-[10px] border border-[#FECACA] bg-[#FEF2F2] hover:bg-[#FEE2E2] text-[#991B1B] font-semibold cursor-pointer min-h-[38px] self-start sm:self-center transition-colors"
                          >
                            {isIt ? 'Revoca invito' : 'Revoke invite'}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        );
      }}
    </BreederWorkspaceGuard>
  );
};
