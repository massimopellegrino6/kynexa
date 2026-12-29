import React, {useState} from 'react';
import {Lock, Send} from 'lucide-react';
import {TrainerWorkspaceGuard} from '../../../components/pro/ProfessionalWorkspaceGuard';
import {useKynexa} from '../../../context/KynexaContext';
import {copy} from '../../../i18n/translations';
import type {TrainerProfile} from '../../../types/kynexa';
import {getTrainerClientRequestBuckets} from '../../../utils/professionalWorkspaceSelectors';

type RequestTab = 'direct' | 'incoming' | 'outgoing' | 'closed';

const TrainerClientRequestsContent: React.FC<{trainer: TrainerProfile}> = ({
  trainer,
}) => {
  const {
    state,
    updateIndividualRequestStatus,
    proposeColleagueReferral,
    respondColleagueReferral,
  } = useKynexa();
  const t = copy[state.language];
  const isIt = state.language === 'it';

  const [tab, setTab] = useState<RequestTab>('direct');

  const buckets = getTrainerClientRequestBuckets(
    state.individualRequests,
    trainer.id
  );
  const colleagues = state.trainers.filter((tr) =>
    trainer.colleagueIds.includes(tr.id)
  );

  const tabs: {id: RequestTab; label: string; count: number}[] = [
    {
      id: 'direct',
      label: isIt ? 'Dirette' : 'Direct',
      count: buckets.direct.length,
    },
    {
      id: 'incoming',
      label: isIt ? 'Da colleghi' : 'From colleagues',
      count: buckets.incomingReferrals.length,
    },
    {
      id: 'outgoing',
      label: isIt ? 'Proposte a colleghi' : 'Referred out',
      count: buckets.outgoingReferrals.length,
    },
    {
      id: 'closed',
      label: isIt ? 'Concluse' : 'Closed',
      count: buckets.closed.length,
    },
  ];

  return (
    <div className="space-y-6">
      <header className="pb-5 border-b border-[#CDD2D9]">
        <p className="kynexa-eyebrow text-[#963818]">
          {isIt ? 'Consenso esplicito obbligatorio' : 'Explicit consent required'}
        </p>
        <h1 className="text-2xl sm:text-3xl font-display font-bold text-[#171D26] tracking-tight mt-1">
          {isIt ? 'Richieste clienti' : 'Client requests'}
        </h1>
        <p className="text-xs sm:text-sm text-[#485361] mt-1">
          {isIt
            ? 'Gestisci le richieste individuali indirizzate al tuo profilo e i rinvii consensuali tra colleghi. Le tue richieste inviate come utente restano in Area personale.'
            : 'Manage individual requests addressed to you and consent-gated colleague referrals. Your personal sent requests stay in your Personal area.'}
        </p>
      </header>

      <div
        role="tablist"
        aria-label={isIt ? 'Categorie richieste' : 'Request categories'}
        className="flex flex-wrap gap-2"
      >
        {tabs.map((item) => (
          <button
            key={item.id}
            role="tab"
            type="button"
            aria-selected={tab === item.id}
            onClick={() => setTab(item.id)}
            className={`px-4 py-2 rounded-[10px] text-xs font-semibold cursor-pointer min-h-[40px] transition-colors ${
              tab === item.id
                ? 'bg-[#171D26] text-[#F8F8F4] dark-focus-surface'
                : 'bg-white border border-[#CDD2D9] text-[#343D49] hover:bg-[#E8EBEF]'
            }`}
          >
            {item.label} ({item.count})
          </button>
        ))}
      </div>

      {tab === 'direct' && (
        <div className="space-y-4">
          {buckets.direct.length === 0 ? (
            <div className="kynexa-card-light p-8 text-center text-xs text-[#485361]">
              {isIt
                ? 'Nessuna richiesta diretta aperta al momento.'
                : 'No open direct requests right now.'}
            </div>
          ) : (
            buckets.direct.map((req) => (
              <article
                key={req.id}
                className="kynexa-card-light p-5 space-y-3 text-xs"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-display font-bold text-[#171D26]">
                      {isIt ? req.serviceIt : req.serviceEn} · {req.city}
                    </h2>
                    <p className="text-[#485361] mt-0.5">
                      {req.dogName ? `${req.dogName} · ` : ''}
                      {req.dateWindow} · {req.language}
                    </p>
                    <p className="text-[#343D49] mt-1">
                      {isIt ? req.objectiveIt : req.objectiveEn}
                    </p>
                  </div>
                  <span className="font-bold px-2.5 py-1 rounded-[6px] bg-[#E8EBEF] text-[#171D26]">
                    {t.statuses[req.status]}
                  </span>
                </div>

                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => updateIndividualRequestStatus(req.id, 'accepted')}
                    className="px-4 py-2 rounded-[12px] bg-[#FF6B35] hover:bg-[#E65320] active:bg-[#963818] active:text-[#FFFFFF] text-[#171D26] font-bold cursor-pointer min-h-[40px] transition-colors"
                  >
                    {isIt ? 'Accetta incarico' : 'Accept request'}
                  </button>
                  <button
                    type="button"
                    onClick={() => updateIndividualRequestStatus(req.id, 'closed')}
                    className="px-4 py-2 rounded-[12px] border border-[#626D7B] bg-white hover:bg-[#E8EBEF] text-[#171D26] font-semibold cursor-pointer min-h-[40px] transition-colors"
                  >
                    {isIt ? 'Chiudi richiesta' : 'Close request'}
                  </button>
                  {req.referrals.length === 0 &&
                    colleagues.map((col) => (
                      <button
                        key={col.id}
                        type="button"
                        onClick={() =>
                          proposeColleagueReferral({
                            requestId: req.id,
                            toColleagueId: col.id,
                            reasonIt: `Agenda piena nella finestra richiesta: ${col.name} (${col.city}) segue lo stesso approccio.`,
                            reasonEn: `Schedule full in requested window: ${col.name} (${col.city}) follows the same approach.`,
                            financialDisclosureIt:
                              'Nessun compenso commerciale tra colleghi per questa segnalazione.',
                            financialDisclosureEn:
                              'No commercial referral fee between colleagues.',
                          })
                        }
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[12px] border border-[#963818]/45 bg-white hover:bg-[#FFF4EE] text-[#963818] font-semibold cursor-pointer min-h-[40px] transition-colors"
                      >
                        <Send className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>
                          {isIt
                            ? `Segnala a ${col.name}`
                            : `Refer to ${col.name}`}
                        </span>
                      </button>
                    ))}
                </div>
              </article>
            ))
          )}
        </div>
      )}

      {tab === 'incoming' && (
        <div className="space-y-4">
          {buckets.incomingReferrals.length === 0 ? (
            <div className="kynexa-card-light p-8 text-center text-xs text-[#485361]">
              {isIt
                ? 'Nessuna segnalazione ricevuta da colleghi.'
                : 'No referrals received from colleagues.'}
            </div>
          ) : (
            buckets.incomingReferrals.map(({request: req, referral: ref}) => {
              const authorized = ref.clientConsent === 'authorized';
              return (
                <article
                  key={ref.id}
                  className="kynexa-card-light p-5 space-y-3 text-xs"
                >
                  {!authorized ? (
                    <div className="flex items-start gap-2.5 text-[#343D49]">
                      <Lock className="w-4 h-4 text-[#963818] shrink-0 mt-0.5" aria-hidden="true" />
                      <div>
                        <p className="font-bold text-[#171D26]">
                          {isIt
                            ? `Segnalazione proposta da ${ref.fromTrainerName}`
                            : `Referral proposed by ${ref.fromTrainerName}`}
                        </p>
                        <p className="mt-0.5 text-[#485361]">
                          {isIt
                            ? 'In attesa di consenso del cliente. Dettagli, cane e recapiti restano nascosti.'
                            : 'Awaiting client consent. Request details, dog, and contact info stay hidden.'}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <p className="text-[#963818] font-semibold">
                            {isIt
                              ? `Segnalato da ${ref.fromTrainerName}`
                              : `Referred by ${ref.fromTrainerName}`}
                          </p>
                          <h2 className="text-sm font-display font-bold text-[#171D26] mt-0.5">
                            {isIt ? req.serviceIt : req.serviceEn} · {req.city}
                          </h2>
                          <p className="text-[#485361]">
                            {req.dogName ? `${req.dogName} · ` : ''}
                            {req.dateWindow}
                          </p>
                          <p className="text-[#343D49] mt-1">
                            {isIt
                              ? ref.financialDisclosureIt
                              : ref.financialDisclosureEn}
                          </p>
                        </div>
                        <span className="font-bold px-2.5 py-1 rounded-[6px] bg-[#E8EBEF] text-[#171D26]">
                          {t.statuses[ref.colleagueResponse]}
                        </span>
                      </div>

                      {ref.colleagueResponse === 'pending' && (
                        <div className="flex flex-wrap gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() =>
                              respondColleagueReferral(
                                req.id,
                                ref.id,
                                'accepted'
                              )
                            }
                            className="px-4 py-2 rounded-[12px] bg-[#FF6B35] hover:bg-[#E65320] text-[#171D26] font-bold cursor-pointer min-h-[40px] transition-colors"
                          >
                            {isIt ? 'Accetta segnalazione' : 'Accept referral'}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              respondColleagueReferral(
                                req.id,
                                ref.id,
                                'declined'
                              )
                            }
                            className="px-4 py-2 rounded-[12px] border border-[#626D7B] bg-white hover:bg-[#E8EBEF] text-[#171D26] font-semibold cursor-pointer min-h-[40px] transition-colors"
                          >
                            {isIt ? 'Declina' : 'Decline'}
                          </button>
                        </div>
                      )}
                    </>
                  )}
                </article>
              );
            })
          )}
        </div>
      )}

      {tab === 'outgoing' && (
        <div className="space-y-4">
          {buckets.outgoingReferrals.length === 0 ? (
            <div className="kynexa-card-light p-8 text-center text-xs text-[#485361]">
              {isIt
                ? 'Nessuna segnalazione proposta a colleghi.'
                : 'No referrals proposed to colleagues.'}
            </div>
          ) : (
            buckets.outgoingReferrals.map(({request: req, referral: ref}) => (
              <article
                key={ref.id}
                className="kynexa-card-light p-5 space-y-2 text-xs"
              >
                <p className="text-sm font-display font-bold text-[#171D26]">
                  {isIt ? req.serviceIt : req.serviceEn} → {ref.toColleagueName}{' '}
                  ({ref.toColleagueCity})
                </p>
                <p className="text-[#485361]">
                  {isIt ? 'Consenso cliente:' : 'Client consent:'}{' '}
                  <strong className="text-[#171D26]">
                    {t.statuses[ref.clientConsent]}
                  </strong>{' '}
                  · {isIt ? 'Risposta collega:' : 'Colleague response:'}{' '}
                  <strong className="text-[#171D26]">
                    {t.statuses[ref.colleagueResponse]}
                  </strong>
                </p>
                <p className="text-[#343D49]">
                  {isIt ? ref.financialDisclosureIt : ref.financialDisclosureEn}
                </p>
              </article>
            ))
          )}
        </div>
      )}

      {tab === 'closed' && (
        <div className="space-y-4">
          {buckets.closed.length === 0 ? (
            <div className="kynexa-card-light p-8 text-center text-xs text-[#485361]">
              {isIt
                ? 'Nessuna richiesta conclusa nello storico.'
                : 'No closed requests in history.'}
            </div>
          ) : (
            buckets.closed.map((req) => (
              <article
                key={req.id}
                className="kynexa-card-light p-5 flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                <div>
                  <p className="text-sm font-bold text-[#171D26]">
                    {isIt ? req.serviceIt : req.serviceEn} · {req.city}
                  </p>
                  <p className="text-[#485361]">{req.dateWindow}</p>
                </div>
                <span className="font-bold px-2.5 py-1 rounded-[6px] bg-[#E8EBEF] text-[#171D26]">
                  {t.statuses[req.status]}
                </span>
              </article>
            ))
          )}
        </div>
      )}
    </div>
  );
};

export const TrainerClientRequestsPage: React.FC = () => (
  <TrainerWorkspaceGuard>
    {(trainer) => <TrainerClientRequestsContent trainer={trainer} />}
  </TrainerWorkspaceGuard>
);
