import React, {useState} from 'react';
import {ChevronDown, ChevronUp, Users} from 'lucide-react';
import {TrainerWorkspaceGuard} from '../../../components/pro/ProfessionalWorkspaceGuard';
import {useKynexa} from '../../../context/KynexaContext';
import {copy} from '../../../i18n/translations';
import type {StageProposal, TrainerProfile} from '../../../types/kynexa';
import {formatLocalDate} from '../../../utils/dateUtils';
import {computeProposalCapacity} from '../../../utils/matchingUtils';
import {getTrainerProposalBuckets} from '../../../utils/professionalWorkspaceSelectors';

type EventBucketTab = 'in_formation' | 'confirmed' | 'completed' | 'cancelled';

const TrainerEventsContent: React.FC<{trainer: TrainerProfile}> = ({
  trainer,
}) => {
  const {
    state,
    simulateCompatibleAdherents,
    updateProposalConditions,
    confirmProposalAsTrainer,
    cancelProposalAsTrainer,
    markProposalCompleted,
    toggleParticipationAttendance,
    toggleParticipationPayment,
    navigate,
  } = useKynexa();
  const t = copy[state.language];
  const isIt = state.language === 'it';

  const [tab, setTab] = useState<EventBucketTab>('in_formation');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [editPriceMap, setEditPriceMap] = useState<Record<string, number>>({});
  const [editVenueMap, setEditVenueMap] = useState<Record<string, string>>({});

  const buckets = getTrainerProposalBuckets(state.stageProposals, trainer.id);

  const listMap: Record<EventBucketTab, StageProposal[]> = {
    in_formation: buckets.inFormation,
    confirmed: buckets.confirmed,
    completed: buckets.completed,
    cancelled: buckets.cancelled,
  };

  const tabs: {id: EventBucketTab; label: string; count: number}[] = [
    {
      id: 'in_formation',
      label: isIt ? 'In formazione' : 'In formation',
      count: buckets.inFormation.length,
    },
    {
      id: 'confirmed',
      label: isIt ? 'Confermati' : 'Confirmed',
      count: buckets.confirmed.length,
    },
    {
      id: 'completed',
      label: isIt ? 'Completati' : 'Completed',
      count: buckets.completed.length,
    },
    {
      id: 'cancelled',
      label: isIt ? 'Cancellati' : 'Cancelled',
      count: buckets.cancelled.length,
    },
  ];

  const activeList = listMap[tab];

  return (
    <div className="space-y-6">
      <header className="pb-5 border-b border-[#CDD2D9] flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="kynexa-eyebrow text-[#963818]">
            {trainer.name}
          </p>
          <h1 className="text-2xl sm:text-3xl font-display font-bold text-[#171D26] tracking-tight mt-1">
            {isIt ? 'I miei eventi' : 'My events'}
          </h1>
          <p className="text-xs sm:text-sm text-[#485361] mt-1">
            {isIt
              ? 'Proposte e stage organizzati dal tuo profilo professionale. Le tue partecipazioni personali restano in Area personale.'
              : 'Workshops organized by your professional profile. Personal participations stay in your Personal area.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate('trainer_opportunities')}
          className="px-4 py-2.5 rounded-[12px] bg-[#171D26] hover:bg-[#252D38] active:bg-[#0F141B] text-[#F8F8F4] text-xs font-semibold cursor-pointer min-h-[40px] shrink-0 transition-colors"
        >
          {isIt ? 'Nuova da opportunità' : 'New from opportunities'}
        </button>
      </header>

      <div
        role="tablist"
        aria-label={isIt ? 'Stato eventi' : 'Event status'}
        className="flex flex-wrap gap-2"
      >
        {tabs.map((item) => (
          <button
            key={item.id}
            role="tab"
            type="button"
            aria-selected={tab === item.id}
            onClick={() => {
              setTab(item.id);
              setExpandedId(null);
            }}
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

      {activeList.length === 0 ? (
        <div className="kynexa-card-light p-8 text-center text-xs text-[#485361]">
          {isIt
            ? 'Nessun evento presente in questa categoria.'
            : 'No events in this status category.'}
        </div>
      ) : (
        <div className="space-y-4">
          {activeList.map((prop) => {
            const cap = computeProposalCapacity(prop);
            const isExpanded = expandedId === prop.id;
            const currentEditPrice = editPriceMap[prop.id] ?? prop.price;
            const currentEditVenue = editVenueMap[prop.id] ?? prop.venue;

            return (
              <article
                key={prop.id}
                className="kynexa-card-light p-5 space-y-4"
              >
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="text-xs font-bold text-[#963818]">
                      {t.collectiveCard.states[cap.displayStatus]} · {prop.city} ·{' '}
                      <span className="tabular-nums">
                        {formatLocalDate(prop.date, state.language)}
                      </span>{' '}
                      · v{prop.priceOrVenueVersion}
                    </div>
                    <h2 className="text-base font-display font-bold text-[#171D26]">
                      {isIt ? prop.titleIt : prop.titleEn}
                    </h2>
                    <p className="text-xs text-[#485361] tabular-nums">
                      {prop.venue} ·{' '}
                      <strong className="text-[#171D26]">
                        {prop.price} {prop.currency}
                      </strong>{' '}
                      · {cap.validAdheredCount}/{prop.minParticipants}{' '}
                      {isIt ? 'adesioni' : 'confirmed'} · {t.common.withDog}:{' '}
                      {cap.dogRemaining}/{prop.maxDogSpots} ·{' '}
                      {isIt ? 'Uditori' : 'Auditors'}: {cap.auditorRemaining}/
                      {prop.maxAuditorSpots}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {prop.status === 'proposed' && (
                      <button
                        type="button"
                        disabled={!cap.thresholdReached}
                        onClick={() => confirmProposalAsTrainer(prop.id)}
                        className="px-4 py-2 rounded-[12px] bg-[#FF6B35] hover:bg-[#E65320] active:bg-[#963818] active:text-[#FFFFFF] disabled:bg-[#E8EBEF] disabled:text-[#626D7B] text-[#171D26] text-xs font-bold cursor-pointer disabled:cursor-not-allowed min-h-[40px] transition-colors"
                      >
                        {cap.thresholdReached
                          ? isIt
                            ? 'Conferma stage'
                            : 'Confirm workshop'
                          : isIt
                          ? `Soglia (${cap.validAdheredCount}/${prop.minParticipants})`
                          : `Threshold (${cap.validAdheredCount}/${prop.minParticipants})`}
                      </button>
                    )}

                    {prop.status === 'confirmed' && (
                      <button
                        type="button"
                        onClick={() => markProposalCompleted(prop.id)}
                        className="px-4 py-2 rounded-[12px] bg-[#171D26] hover:bg-[#252D38] text-[#F8F8F4] text-xs font-bold cursor-pointer min-h-[40px] dark-focus-surface transition-colors"
                      >
                        {isIt
                          ? 'Segna svolto (49 € pilota)'
                          : 'Mark completed (€49 pilot)'}
                      </button>
                    )}

                    <button
                      type="button"
                      aria-expanded={isExpanded}
                      onClick={() =>
                        setExpandedId(isExpanded ? null : prop.id)
                      }
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[12px] border border-[#626D7B] bg-white hover:bg-[#E8EBEF] text-xs font-semibold text-[#171D26] cursor-pointer min-h-[40px] transition-colors"
                    >
                      <Users className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>
                        {isExpanded
                          ? isIt
                            ? 'Nascondi gestione'
                            : 'Hide controls'
                          : isIt
                          ? 'Gestisci evento'
                          : 'Manage event'}
                      </span>
                      {isExpanded ? (
                        <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Progressive disclosure: controls and participant roster only for active expanded event */}
                {isExpanded && (
                  <div className="pt-4 border-t border-[#E8EBEF] space-y-5">
                    {prop.status !== 'completed' &&
                      prop.status !== 'cancelled' &&
                      prop.status !== 'archived' && (
                        <div className="space-y-3">
                          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
                            <div className="sm:col-span-5">
                              <label className="block text-[11px] font-semibold text-[#343D49] mb-1">
                                {isIt ? 'Modifica sede' : 'Edit venue'}
                              </label>
                              <input
                                type="text"
                                value={currentEditVenue}
                                onChange={(e) =>
                                  setEditVenueMap((prev) => ({
                                    ...prev,
                                    [prop.id]: e.target.value,
                                  }))
                                }
                                className="w-full h-9 px-3 rounded-[8px] border border-[#626D7B] bg-white text-xs text-[#171D26]"
                              />
                            </div>
                            <div className="sm:col-span-3">
                              <label className="block text-[11px] font-semibold text-[#343D49] mb-1">
                                {isIt ? 'Modifica prezzo' : 'Edit price'}
                              </label>
                              <input
                                type="number"
                                value={currentEditPrice}
                                onChange={(e) =>
                                  setEditPriceMap((prev) => ({
                                    ...prev,
                                    [prop.id]: Number(e.target.value),
                                  }))
                                }
                                className="w-full h-9 px-3 rounded-[8px] border border-[#626D7B] bg-white text-xs text-[#171D26] tabular-nums"
                              />
                            </div>
                            <div className="sm:col-span-4">
                              <button
                                type="button"
                                onClick={() =>
                                  updateProposalConditions(prop.id, {
                                    price: currentEditPrice,
                                    venue: currentEditVenue,
                                  })
                                }
                                className="w-full h-9 px-3 rounded-[10px] border border-[#626D7B] bg-white hover:bg-[#E8EBEF] text-xs font-semibold text-[#171D26] cursor-pointer transition-colors"
                              >
                                {isIt
                                  ? 'Aggiorna condizioni'
                                  : 'Update terms'}
                              </button>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 pt-1">
                            {prop.status === 'proposed' && (
                              <button
                                type="button"
                                onClick={() =>
                                  simulateCompatibleAdherents(prop.id, 7)
                                }
                                className="px-3 py-1.5 rounded-[10px] border border-[#CDD2D9] bg-[#F8F8F4] hover:bg-[#E8EBEF] text-[11px] font-semibold text-[#343D49] cursor-pointer min-h-[36px]"
                              >
                                {isIt
                                  ? 'Demo: simula compatibili'
                                  : 'Demo: simulate compatible'}
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => cancelProposalAsTrainer(prop.id)}
                              className="px-3 py-1.5 rounded-[10px] border border-[#FECACA] bg-[#FEF2F2] hover:bg-[#FEE2E2] text-[11px] font-semibold text-[#991B1B] cursor-pointer min-h-[36px]"
                            >
                              {isIt ? 'Annulla proposta' : 'Cancel proposal'}
                            </button>
                          </div>
                        </div>
                      )}

                    <div className="space-y-2">
                      <p className="text-xs font-bold text-[#171D26]">
                        {isIt
                          ? `Partecipanti (${prop.participations.length}) · lista d'attesa: ${cap.waitlistCount}`
                          : `Participants (${prop.participations.length}) · waitlist: ${cap.waitlistCount}`}
                      </p>

                      {prop.participations.length === 0 ? (
                        <p className="text-xs text-[#485361]">
                          {isIt
                            ? 'Nessun partecipante registrato al momento.'
                            : 'No participants registered yet.'}
                        </p>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                          {prop.participations.map((part) => (
                            <div
                              key={part.id}
                              className="p-3 rounded-xl bg-[#F8F8F4] border border-[#CDD2D9] flex flex-wrap items-center justify-between gap-2 text-[11px]"
                            >
                              <div className="min-w-0">
                                <p className="font-semibold text-[#171D26] truncate">
                                  {part.displayName} (
                                  {part.spotType === 'with_dog'
                                    ? t.common.withDog
                                    : t.common.auditor}
                                  )
                                </p>
                                <p className="text-[#963818] font-medium">
                                  {t.statuses[part.state]}
                                </p>
                              </div>
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() =>
                                    toggleParticipationPayment(
                                      prop.id,
                                      part.accountId
                                    )
                                  }
                                  className={`px-2.5 py-1 rounded-[8px] border cursor-pointer min-h-[32px] transition-colors ${
                                    part.organizerPaymentDeclared
                                      ? 'bg-[#F0FDF4] border-[#BBF7D0] text-[#166534] font-semibold'
                                      : 'bg-white border-[#626D7B] text-[#343D49]'
                                  }`}
                                >
                                  {part.organizerPaymentDeclared
                                    ? isIt
                                      ? 'Dichiarato'
                                      : 'Declared'
                                    : isIt
                                    ? 'Segna quota'
                                    : 'Mark paid'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    toggleParticipationAttendance(
                                      prop.id,
                                      part.accountId,
                                      part.attendance === 'present'
                                        ? 'absent'
                                        : 'present'
                                    )
                                  }
                                  className={`px-2.5 py-1 rounded-[8px] border cursor-pointer min-h-[32px] transition-colors ${
                                    part.attendance === 'present'
                                      ? 'bg-[#171D26] border-[#171D26] text-[#F8F8F4] font-semibold'
                                      : 'bg-white border-[#626D7B] text-[#343D49]'
                                  }`}
                                >
                                  {part.attendance === 'present'
                                    ? isIt
                                      ? 'Presente'
                                      : 'Present'
                                    : isIt
                                    ? 'Presenza'
                                    : 'Attendance'}
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};

export const TrainerEventsPage: React.FC = () => (
  <TrainerWorkspaceGuard>
    {(trainer) => <TrainerEventsContent trainer={trainer} />}
  </TrainerWorkspaceGuard>
);
