import React, {useState} from 'react';
import {AlertTriangle, Clock, Lock} from 'lucide-react';
import {useKynexa} from '../../context/KynexaContext';
import {copy} from '../../i18n/translations';
import {formatLocalDate} from '../../utils/dateUtils';
import {isProposalOpenForJoining} from '../../utils/matchingUtils';

type NonOwnerTab = 'overview' | 'activities' | 'handovers';

export const NonOwnerDashboard: React.FC = () => {
  const {
    state,
    activeAccount,
    navigate,
    joinOrConfirmProposal,
    withdrawFromProposal,
    acceptWaitlistOffer,
    declineWaitlistOffer,
    respondApplicationAsApplicant,
    respondBreederReferralConsent,
    acceptHandoverInvite,
  } = useKynexa();

  const t = copy[state.language];
  const isIt = state.language === 'it';
  const [tab, setTab] = useState<NonOwnerTab>('overview');

  const orientation = state.orientationByAccount[activeAccount.id];
  const auditorParticipations = state.stageProposals.flatMap((prop) =>
    prop.participations
      .filter(
        (p) =>
          p.accountId === activeAccount.id &&
          p.spotType === 'auditor' &&
          p.state !== 'cancelled'
      )
      .map((p) => ({prop, part: p}))
  );
  const myApps = state.breederApplications.filter(
    (a) => a.applicantId === activeAccount.id && a.status !== 'withdrawn'
  );
  const pendingHandovers = state.handoverInvites.filter(
    (h) => h.targetAccountId === activeAccount.id
  );

  const tabs: {id: NonOwnerTab; label: string}[] = [
    {id: 'overview', label: isIt ? 'Panoramica' : 'Overview'},
    {id: 'activities', label: isIt ? 'Stage e candidature' : 'Workshops & applications'},
    {id: 'handovers', label: isIt ? 'Passaggi scheda' : 'Handover invites'},
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-1.5 border-b border-[#DCE1D9] pb-3">
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer min-h-[40px] whitespace-nowrap shrink-0 transition-colors ${
              tab === item.id
                ? 'bg-[#087F75] text-white'
                : 'bg-white border border-[#DCE1D9] text-[#344259] hover:bg-[#EBF8F4]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <section className="bg-white border border-[#DCE1D9] rounded-2xl p-5 space-y-3">
            <h2 className="text-lg font-bold text-[#101D35]">
              {isIt
                ? 'Orientamento privato prima del cane'
                : 'Private pre-dog orientation'}
            </h2>
            <p className="text-xs text-[#4A576D]">
              {orientation
                ? isIt
                  ? `Progresso salvato: ${orientation.completedDays}/${orientation.simulationDays} giorni · Fasce scoperte: ${orientation.uncoveredDays.length}`
                  : `Saved progress: ${orientation.completedDays}/${orientation.simulationDays} days · Flagged windows: ${orientation.uncoveredDays.length}`
                : isIt
                ? 'Avvia la verifica orari e impegni senza generare candidature o voti.'
                : 'Start the schedule and commitment check without scores or applications.'}
            </p>
            <p className="text-[11px] text-[#4A576D] flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-[#087F75]" aria-hidden="true" />
              <span>
                {isIt
                  ? 'Riepilogo strettamente privato: invisibile ad allevatori ed esterni.'
                  : 'Strictly private summary: hidden from breeders and third parties.'}
              </span>
            </p>
            <button
              type="button"
              onClick={() => navigate('orientation')}
              className="px-4 py-2.5 rounded-lg bg-[#101D35] text-white text-xs font-semibold cursor-pointer min-h-[44px]"
            >
              {isIt ? 'Apri orientamento e simulazione' : 'Open orientation & simulation'}
            </button>
          </section>

          <section className="bg-white border border-[#DCE1D9] rounded-2xl p-5 space-y-3">
            <h2 className="text-lg font-bold text-[#101D35]">
              {isIt ? 'Iscrizioni come uditore (senza cane)' : 'Auditor participations'} (
              {auditorParticipations.length})
            </h2>
            {auditorParticipations.length === 0 ? (
              <p className="text-xs text-[#4A576D]">
                {isIt
                  ? 'Puoi iscriverti agli stage aperti agli uditori senza creare un profilo cane.'
                  : 'You can join auditor-friendly workshops without creating a dog profile.'}
              </p>
            ) : (
              <div className="divide-y divide-[#E6EAE3]">
                {auditorParticipations.map(({prop, part}) => {
                  const needsReconfirm =
                    part.state === 'reconfirmation_needed' ||
                    (part.state === 'adhered' &&
                      part.lastConfirmedVersion !== prop.priceOrVenueVersion);
                  const isOpen = isProposalOpenForJoining(prop);
                  return (
                    <div
                      key={prop.id}
                      className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                    >
                      <div>
                        <p className="font-bold text-[#101D35]">
                          {isIt ? prop.titleIt : prop.titleEn}
                        </p>
                        <p className="text-[#4A576D]">
                          {prop.city} · {formatLocalDate(prop.date, state.language)} ·{' '}
                          <span className="font-semibold text-[#087F75]">
                            {t.statuses[part.state]}
                          </span>
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        {part.state === 'waitlist_offered' && (
                          <>
                            <button
                              type="button"
                              onClick={() => acceptWaitlistOffer(prop.id)}
                              className="px-3 py-1.5 rounded bg-[#087F75] text-white font-semibold cursor-pointer"
                            >
                              {t.common.accept}
                            </button>
                            <button
                              type="button"
                              onClick={() => declineWaitlistOffer(prop.id)}
                              className="px-3 py-1.5 rounded border border-[#DCE1D9] font-semibold cursor-pointer"
                            >
                              {t.common.decline}
                            </button>
                          </>
                        )}
                        {needsReconfirm && isOpen && (
                          <button
                            type="button"
                            onClick={() => joinOrConfirmProposal(prop.id, 'auditor')}
                            className="px-3 py-1.5 rounded bg-amber-600 text-white font-semibold cursor-pointer inline-flex items-center gap-1"
                          >
                            <AlertTriangle className="w-3 h-3" aria-hidden="true" />
                            <span>{isIt ? 'Riconferma' : 'Re-confirm'}</span>
                          </button>
                        )}
                        {isOpen && (
                          <button
                            type="button"
                            onClick={() => withdrawFromProposal(prop.id)}
                            className="text-red-700 font-semibold hover:underline cursor-pointer"
                          >
                            {t.common.withdraw}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
            <button
              type="button"
              onClick={() => navigate('events')}
              className="px-4 py-2.5 rounded-lg border border-[#DCE1D9] hover:bg-[#F8F9F6] text-xs font-semibold text-[#101D35] cursor-pointer min-h-[44px]"
            >
              {isIt ? 'Cerca stage aperti agli uditori' : 'Browse auditor workshops'}
            </button>
          </section>
        </div>
      )}

      {(tab === 'overview' || tab === 'activities') && (
        <section className="bg-white border border-[#DCE1D9] rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-[#101D35]">
                {isIt
                  ? 'Candidature presso allevamenti (es. Lagotto Emilia-Romagna)'
                  : 'Breeder applications (e.g., Lagotto Emilia-Romagna)'}
              </h2>
              <p className="text-xs text-[#4A576D]">
                {isIt
                  ? 'Nessun recapito condiviso prima dell’accettazione reciproca del colloquio.'
                  : 'No contact details shared prior to mutual interview acceptance.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('breeders')}
              className="px-4 py-2 rounded-lg bg-[#087F75] text-white text-xs font-semibold cursor-pointer min-h-[40px]"
            >
              {isIt ? '+ Candidati a un allevamento' : '+ Apply to breeder'}
            </button>
          </div>

          {myApps.length === 0 ? (
            <p className="text-xs text-[#4A576D]">
              {isIt
                ? 'Nessuna candidatura inviata. Vai in Allevamenti per candidarti per un Lagotto in Emilia-Romagna a maggio.'
                : 'No applications sent. Visit Breeders to apply for a Lagotto in Emilia-Romagna in May.'}
            </p>
          ) : (
            <div className="divide-y divide-[#E6EAE3] border-t border-[#E6EAE3]">
              {myApps.map((app) => (
                <div
                  key={app.id}
                  className="py-4 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs"
                >
                  <div className="space-y-1">
                    <p className="text-sm font-bold text-[#101D35]">
                      {app.breed} · {app.region} · {app.desiredPeriod}
                    </p>
                    <p className="text-[#4A576D]">
                      {isIt ? 'Stato:' : 'Status:'}{' '}
                      <strong className="text-[#087F75]">{t.statuses[app.status]}</strong> ·{' '}
                      {app.contactShared
                        ? isIt
                          ? 'Recapiti concordati visibili'
                          : 'Contacts shared'
                        : isIt
                        ? 'Recapiti protetti'
                        : 'Contacts hidden'}
                    </p>
                    {app.referralProposal && (
                      <p className="text-[#344259]">
                        {isIt
                          ? `Presentazione al collega ${app.referralProposal.colleagueKennelName}: `
                          : `Introduction to ${app.referralProposal.colleagueKennelName}: `}
                        <strong>{t.statuses[app.referralProposal.familyConsent]}</strong>
                      </p>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {app.status === 'interview_invited' && (
                      <button
                        type="button"
                        onClick={() =>
                          respondApplicationAsApplicant(app.id, 'accept_interview')
                        }
                        className="px-3.5 py-2 rounded-lg bg-[#087F75] text-white font-semibold cursor-pointer min-h-[40px]"
                      >
                        {isIt ? 'Accetta colloquio' : 'Accept interview'}
                      </button>
                    )}
                    {app.status === 'waitlist_offered' && (
                      <button
                        type="button"
                        onClick={() =>
                          respondApplicationAsApplicant(app.id, 'accept_waitlist')
                        }
                        className="px-3.5 py-2 rounded-lg bg-[#101D35] text-white font-semibold cursor-pointer min-h-[40px]"
                      >
                        {isIt ? 'Conferma lista d’attesa' : 'Join waitlist'}
                      </button>
                    )}
                    {app.status === 'group_meeting_invited' && (
                      <button
                        type="button"
                        onClick={() =>
                          respondApplicationAsApplicant(app.id, 'accept_group_meeting')
                        }
                        className="px-3.5 py-2 rounded-lg bg-[#087F75] text-white font-semibold cursor-pointer min-h-[40px]"
                      >
                        {isIt ? 'Partecipa incontro gruppo' : 'Join group meeting'}
                      </button>
                    )}
                    {app.referralProposal?.familyConsent === 'pending' && (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            respondBreederReferralConsent(app.id, 'authorized')
                          }
                          className="px-3.5 py-2 rounded-lg bg-[#087F75] text-white font-semibold cursor-pointer min-h-[40px]"
                        >
                          {isIt
                            ? `Autorizza ${app.referralProposal.colleagueKennelName}`
                            : `Authorize ${app.referralProposal.colleagueKennelName}`}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            respondBreederReferralConsent(app.id, 'declined')
                          }
                          className="px-3.5 py-2 rounded-lg border border-[#DCE1D9] font-semibold cursor-pointer min-h-[40px]"
                        >
                          {t.common.decline}
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => respondApplicationAsApplicant(app.id, 'withdraw')}
                      className="px-3.5 py-2 rounded-lg border border-[#DCE1D9] bg-white text-red-700 font-semibold cursor-pointer min-h-[40px]"
                    >
                      {t.common.withdraw}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {(tab === 'overview' || tab === 'handovers') && (
        <section className="bg-white border border-[#DCE1D9] rounded-2xl p-5 sm:p-6 space-y-4">
          <h2 className="text-lg font-bold text-[#101D35]">
            {isIt
              ? 'Inviti passaggio scheda cucciolo'
              : 'Puppy card handover invites'}
          </h2>
          {pendingHandovers.length === 0 ? (
            <p className="text-xs text-[#4A576D]">
              {isIt
                ? 'Nessun invito passaggio scheda ricevuto al momento.'
                : 'No puppy card handover invites received yet.'}
            </p>
          ) : (
            <div className="divide-y divide-[#E6EAE3]">
              {pendingHandovers.map((inv) => (
                <div key={inv.id} className="py-4 space-y-3 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-[#101D35]">
                        {inv.puppyName} ({inv.breed}) · {inv.breederName}
                      </p>
                      <p className="text-[#4A576D]">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-[#087F75]" aria-hidden="true" />
                          <span>
                            {isIt ? 'Monouso:' : 'Single-use:'}{' '}
                            <span className="font-mono">{inv.token}</span> ·{' '}
                            {isIt ? 'Scade:' : 'Expires:'}{' '}
                            {formatLocalDate(inv.expiresAt, state.language)} ·{' '}
                            <strong className="text-[#087F75]">
                              {t.statuses[inv.status]}
                            </strong>
                          </span>
                        </span>
                      </p>
                    </div>
                  </div>

                  {inv.status === 'pending' && (
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => acceptHandoverInvite(inv.token, true)}
                        className="px-4 py-2 rounded-lg bg-[#087F75] text-white font-semibold cursor-pointer min-h-[40px]"
                      >
                        {isIt
                          ? 'Prendi in gestione scheda + gruppo cucciolata'
                          : 'Accept puppy card + join litter group'}
                      </button>
                      <button
                        type="button"
                        onClick={() => acceptHandoverInvite(inv.token, false)}
                        className="px-4 py-2 rounded-lg border border-[#101D35] text-[#101D35] font-semibold cursor-pointer min-h-[40px]"
                      >
                        {isIt
                          ? 'Solo scheda cane (senza gruppo sociale)'
                          : 'Accept card only (no social group)'}
                      </button>
                    </div>
                  )}

                  <p className="text-[11px] text-[#4A576D]">
                    {isIt
                      ? 'Le note interne dell’allevatore restano escluse. Il link è valido 7 giorni e monouso.'
                      : 'Internal breeder notes stay excluded. Link is valid for 7 days and single-use.'}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
};
