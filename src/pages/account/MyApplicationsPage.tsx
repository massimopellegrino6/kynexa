import React, {useEffect, useMemo, useState} from 'react';
import {Clock, HeartHandshake, Lock} from 'lucide-react';
import {PersonalApplicationCard} from '../../components/account/PersonalApplicationCard';
import {useKynexa} from '../../context/KynexaContext';
import {copy} from '../../i18n/translations';
import {formatLocalDate} from '../../utils/dateUtils';
import {
  getAccountApplications,
  getAccountHandoverInvites,
} from '../../utils/personalWorkspaceSelectors';

export const MyApplicationsPage: React.FC = () => {
  const {
    state,
    nav,
    activeAccount,
    navigate,
    acceptHandoverInvite,
    toggleLitterGroupMembership,
  } = useKynexa();
  const t = copy[state.language];
  const isIt = state.language === 'it';

  const initialSection: 'applications' | 'handovers' =
    nav.prefilledFilters?.personalSection === 'handovers'
      ? 'handovers'
      : 'applications';
  const [section, setSection] = useState<'applications' | 'handovers'>(
    initialSection
  );

  useEffect(() => {
    if (
      nav.prefilledFilters?.personalSection === 'applications' ||
      nav.prefilledFilters?.personalSection === 'handovers'
    ) {
      setSection(nav.prefilledFilters.personalSection);
    }
  }, [nav.prefilledFilters?.personalSection]);

  const applications = useMemo(
    () => getAccountApplications(state.breederApplications, activeAccount.id),
    [state.breederApplications, activeAccount.id]
  );

  const handovers = useMemo(
    () => getAccountHandoverInvites(state.handoverInvites, activeAccount.id),
    [state.handoverInvites, activeAccount.id]
  );

  const switchSection = (next: 'applications' | 'handovers') => {
    setSection(next);
    navigate('my_applications', undefined, {personalSection: next});
  };

  return (
    <div className="space-y-6">
      <header className="pb-5 border-b border-[#CDD2D9] flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <p className="kynexa-eyebrow text-[#963818]">
            {isIt ? 'Area personale' : 'Personal area'}
          </p>
          <h1 className="text-2xl sm:text-3xl font-display font-bold text-[#171D26] tracking-tight">
            {isIt ? 'Le mie candidature' : 'My applications'}
          </h1>
          <p className="text-sm text-[#485361] max-w-2xl">
            {isIt
              ? 'Candidature inviate come famiglia o futuro proprietario e inviti di affido ricevuti. Le candidature ricevute come allevatore restano nell’Area allevatore.'
              : 'Applications sent as a family or prospective owner, plus received puppy handover invites. Applications received as a breeder remain in the Breeder workspace.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate('litters')}
          className="px-4 py-2.5 rounded-[12px] border border-[#626D7B] bg-white hover:bg-[#E8EBEF] text-[#171D26] text-xs font-semibold cursor-pointer min-h-[42px] self-start sm:self-auto shrink-0 transition-colors"
        >
          {isIt ? 'Esplora cucciolate' : 'Browse litters'}
        </button>
      </header>

      <div
        role="tablist"
        aria-label={isIt ? 'Sezione candidature' : 'Applications section'}
        className="inline-flex flex-wrap gap-1.5 bg-white border border-[#CDD2D9] rounded-[12px] p-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={section === 'applications'}
          onClick={() => switchSection('applications')}
          className={`px-4 py-2 rounded-[10px] text-xs font-semibold cursor-pointer min-h-[40px] transition-colors ${
            section === 'applications'
              ? 'bg-[#171D26] text-[#F8F8F4]'
              : 'text-[#343D49] hover:bg-[#E8EBEF]'
          }`}
        >
          {isIt ? 'Candidature inviate' : 'Sent applications'} (
          {applications.active.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={section === 'handovers'}
          onClick={() => switchSection('handovers')}
          className={`px-4 py-2 rounded-[10px] text-xs font-semibold cursor-pointer min-h-[40px] transition-colors ${
            section === 'handovers'
              ? 'bg-[#171D26] text-[#F8F8F4]'
              : 'text-[#343D49] hover:bg-[#E8EBEF]'
          }`}
        >
          {isIt ? 'Inviti di affido' : 'Handover invites'} (
          {handovers.pending.length})
        </button>
      </div>

      {section === 'applications' ? (
        <div className="space-y-8">
          {applications.active.length === 0 ? (
            <div className="kynexa-card-light p-6 sm:p-8 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-[#E8EBEF] flex items-center justify-center mx-auto">
                <HeartHandshake className="w-6 h-6 text-[#963818]" aria-hidden="true" />
              </div>
              <h2 className="text-base font-display font-bold text-[#171D26]">
                {isIt
                  ? 'Nessuna candidatura attiva'
                  : 'No active applications'}
              </h2>
              <p className="text-sm text-[#485361] max-w-md mx-auto">
                {isIt
                  ? 'Puoi candidarti a una cucciolata specifica oppure inviare una candidatura generale a un allevatore verificato.'
                  : 'Apply to a specific litter or submit a general kennel application.'}
              </p>
              <div className="flex flex-wrap justify-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => navigate('litters')}
                  className="px-4 py-2.5 rounded-[10px] bg-[#171D26] hover:bg-[#252D38] text-[#F8F8F4] text-xs font-semibold cursor-pointer min-h-[40px] transition-colors"
                >
                  {isIt ? 'Vedi cucciolate' : 'View litters'}
                </button>
                <button
                  type="button"
                  onClick={() => navigate('breeders')}
                  className="px-4 py-2.5 rounded-[10px] border border-[#626D7B] bg-white hover:bg-[#E8EBEF] text-[#171D26] text-xs font-semibold cursor-pointer min-h-[40px] transition-colors"
                >
                  {isIt ? 'Vedi allevatori' : 'View breeders'}
                </button>
              </div>
            </div>
          ) : (
            <>
              {applications.litterSpecific.length > 0 && (
                <section className="space-y-3">
                  <h2 className="text-lg font-display font-bold text-[#171D26]">
                    {isIt
                      ? 'Candidature specifiche a cucciolate'
                      : 'Litter-specific applications'}{' '}
                    ({applications.litterSpecific.length})
                  </h2>
                  <div className="space-y-4">
                    {applications.litterSpecific.map((app) => (
                      <PersonalApplicationCard key={app.id} application={app} />
                    ))}
                  </div>
                </section>
              )}

              {applications.general.length > 0 && (
                <section className="space-y-3">
                  <h2 className="text-lg font-display font-bold text-[#171D26]">
                    {isIt
                      ? 'Candidature generali a un allevamento'
                      : 'General kennel applications'}{' '}
                    ({applications.general.length})
                  </h2>
                  <div className="space-y-4">
                    {applications.general.map((app) => (
                      <PersonalApplicationCard key={app.id} application={app} />
                    ))}
                  </div>
                </section>
              )}
            </>
          )}

          {applications.history.length > 0 && (
            <section className="space-y-3 pt-4 border-t border-[#D9DEE5]">
              <h2 className="text-base font-display font-bold text-[#485361]">
                {isIt ? 'Storico candidature' : 'Application history'} (
                {applications.history.length})
              </h2>
              <div className="space-y-3">
                {applications.history.map((app) => (
                  <PersonalApplicationCard key={app.id} application={app} />
                ))}
              </div>
            </section>
          )}
        </div>
      ) : (
        <section className="space-y-4">
          <div className="p-3.5 rounded-xl bg-[#E8EBEF] border border-[#CDD2D9] text-xs text-[#171D26] flex items-start gap-2.5">
            <Lock className="w-4 h-4 text-[#963818] shrink-0 mt-0.5" aria-hidden="true" />
            <p>
              {isIt
                ? 'Ogni invito di affido è strettamente monouso, ha una scadenza e trasferisce esclusivamente la scheda del cucciolo al destinatario autorizzato. Le note private dell’allevatore restano escluse.'
                : 'Each handover invite is strictly single-use, time-limited, and transfers only the puppy profile to the authorized recipient. Internal breeder notes stay excluded.'}
            </p>
          </div>

          {handovers.all.length === 0 ? (
            <div className="kynexa-card-light p-6 sm:p-8 text-center space-y-2">
              <h2 className="text-base font-display font-bold text-[#171D26]">
                {isIt
                  ? 'Nessun invito di affido ricevuto'
                  : 'No handover invites received'}
              </h2>
              <p className="text-sm text-[#485361]">
                {isIt
                  ? 'Quando un allevatore ti invierà il passaggio scheda del cucciolo, lo troverai qui.'
                  : 'When a breeder sends you a puppy card handover, it will appear here.'}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {handovers.all.map(({invite, effectiveStatus, isActionable}) => (
                <article
                  key={invite.id}
                  className="bg-white border border-[#D9DEE5] rounded-2xl p-5 space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-1">
                      <h3 className="text-base font-display font-bold text-[#171D26]">
                        {invite.puppyName} ({invite.breed})
                      </h3>
                      <p className="text-xs text-[#485361]">
                        {isIt ? 'Da:' : 'From:'} {invite.breederName} ·{' '}
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-[#963818]" aria-hidden="true" />
                          <span>
                            {isIt ? 'Scade:' : 'Expires:'}{' '}
                            {formatLocalDate(invite.expiresAt, state.language)}
                          </span>
                        </span>
                      </p>
                    </div>

                    <span className="text-xs font-semibold px-2.5 py-1 rounded-[4px] bg-[#E8EBEF] text-[#171D26] border border-[#CDD2D9]">
                      {t.statuses[effectiveStatus]}
                    </span>
                  </div>

                  {isActionable && (
                    <div className="pt-2 border-t border-[#E8EBEF] flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => acceptHandoverInvite(invite.token, true)}
                        className="px-4 py-2 rounded-[10px] bg-[#FF6B35] hover:bg-[#E65320] text-[#171D26] text-xs font-bold cursor-pointer min-h-[40px] transition-colors"
                      >
                        {isIt
                          ? 'Accetta scheda + gruppo cucciolata'
                          : 'Accept card + litter group'}
                      </button>
                      <button
                        type="button"
                        onClick={() => acceptHandoverInvite(invite.token, false)}
                        className="px-4 py-2 rounded-[10px] border border-[#626D7B] bg-white hover:bg-[#E8EBEF] text-[#171D26] text-xs font-semibold cursor-pointer min-h-[40px] transition-colors"
                      >
                        {isIt
                          ? 'Solo scheda cane (senza gruppo)'
                          : 'Card only (no group)'}
                      </button>
                    </div>
                  )}

                  {effectiveStatus === 'accepted' && (
                    <div className="pt-2 border-t border-[#E8EBEF] flex flex-wrap items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          toggleLitterGroupMembership(
                            invite.id,
                            invite.groupLitterInviteStatus !== 'joined'
                          )
                        }
                        className="px-4 py-2 rounded-[10px] border border-[#626D7B] bg-white hover:bg-[#E8EBEF] text-[#171D26] text-xs font-semibold cursor-pointer min-h-[38px] transition-colors"
                      >
                        {invite.groupLitterInviteStatus === 'joined'
                          ? isIt
                            ? 'Esci dal gruppo (la scheda resta tua)'
                            : 'Leave litter group (card stays yours)'
                          : isIt
                          ? 'Entra nel gruppo cucciolata'
                          : 'Join litter group'}
                      </button>
                      <button
                        type="button"
                        onClick={() => navigate('my_dogs')}
                        className="text-xs font-semibold text-[#963818] hover:underline cursor-pointer min-h-[38px]"
                      >
                        {isIt ? 'Vai a I miei cani →' : 'Go to My dogs →'}
                      </button>
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
};
