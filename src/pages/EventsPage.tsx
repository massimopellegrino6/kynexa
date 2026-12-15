import React, {useState} from 'react';
import {AlertTriangle, Calendar, CheckCircle2, Clock, MapPin, Users} from 'lucide-react';
import {ImageWithFallback} from '../components/ImageWithFallback';
import {useKynexa} from '../context/KynexaContext';
import {copy} from '../i18n/translations';
import {SpotType, StageProposal} from '../types/kynexa';
import {formatLocalDate} from '../utils/dateUtils';
import {
  computeProposalCapacity,
  isPromoterAccount,
  isProposalOpenForJoining,
} from '../utils/matchingUtils';

export const EventsPage: React.FC = () => {
  const {
    state,
    nav,
    activeAccount,
    joinOrConfirmProposal,
    withdrawFromProposal,
    acceptWaitlistOffer,
    declineWaitlistOffer,
    navigate,
  } = useKynexa();

  const t = copy[state.language];
  const isIt = state.language === 'it';

  const [cityFilter, setCityFilter] = useState('Tutte');
  const [statusFilter, setStatusFilter] = useState<
    'all' | 'proposed' | 'confirmed' | 'completed'
  >('all');
  const [spotSelectionByEvent, setSpotSelectionByEvent] = useState<
    Record<string, SpotType>
  >({});

  const accountDogs = state.dogs.filter(
    (d) => d.ownerAccountId === activeAccount.id && !d.archived
  );
  const [dogSelectionByEvent, setDogSelectionByEvent] = useState<
    Record<string, string>
  >({});

  const visibleProposals = state.stageProposals.filter((p) => {
    if (
      nav.detailId &&
      p.id === nav.detailId &&
      statusFilter === 'all' &&
      cityFilter === 'Tutte'
    ) {
      return true;
    }
    const cityOk =
      cityFilter === 'Tutte' ||
      p.city.toLowerCase() === cityFilter.toLowerCase();
    const statusOk = statusFilter === 'all' || p.status === statusFilter;
    return cityOk && statusOk;
  });

  const sortedProposals = [...visibleProposals].sort((a, b) => {
    if (a.id === nav.detailId) return -1;
    if (b.id === nav.detailId) return 1;
    return 0;
  });

  const renderParticipationBox = (prop: StageProposal) => {
    const isPromoter = isPromoterAccount(prop, activeAccount, state.trainers);
    const isOpen = isProposalOpenForJoining(prop);
    const myPart = prop.participations.find(
      (p) => p.accountId === activeAccount.id
    );
    const chosenSpot: SpotType =
      spotSelectionByEvent[prop.id] ||
      (accountDogs.length > 0 && activeAccount.activeRole !== 'non_owner'
        ? 'with_dog'
        : 'auditor');
    const chosenDogId = dogSelectionByEvent[prop.id] || accountDogs[0]?.id || '';

    const needsReconfirm =
      myPart &&
      (myPart.state === 'reconfirmation_needed' ||
        (myPart.state === 'adhered' &&
          myPart.lastConfirmedVersion !== prop.priceOrVenueVersion));

    const isAdheredCurrent =
      myPart &&
      myPart.state === 'adhered' &&
      myPart.lastConfirmedVersion === prop.priceOrVenueVersion;

    const isWaitlist = myPart && myPart.state === 'waitlist';
    const isWaitlistOffered = myPart && myPart.state === 'waitlist_offered';

    if (prop.status === 'completed') {
      return (
        <div className="p-3.5 rounded-2xl bg-[#E8EBEF] border border-[#CDD2D9] text-xs text-[#171D26]">
          {isIt
            ? 'Evento concluso. Le presenze sono state registrate separatamente dal docente.'
            : 'Event completed. Attendance has been logged separately by the instructor.'}
        </div>
      );
    }

    if (!isOpen) {
      return (
        <div className="p-3.5 rounded-2xl bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#B91C1C]">
          {isIt
            ? 'Iscrizioni chiuse: evento annullato, archiviato o oltre la scadenza di adesione.'
            : 'Registrations closed: event cancelled, archived, or past deadline.'}
        </div>
      );
    }

    if (isPromoter) {
      return (
        <div className="p-3.5 rounded-2xl bg-[#E8EBEF] border border-[#CDD2D9] text-xs text-[#171D26]">
          {isIt
            ? 'Sei il docente promotore di questa proposta: non puoi aderire come partecipante né contribuire alla soglia minima.'
            : 'You are the promoter of this workshop: you cannot enroll as a participant or count toward the minimum threshold.'}
        </div>
      );
    }

    return (
      <div className="mt-4 pt-4 border-t border-[#E8EBEF] space-y-3">
        {needsReconfirm && (
          <div className="p-3.5 rounded-2xl bg-[#FFFBEB] border border-[#FDE68A] text-xs text-[#171D26] flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-[#92400E] shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="font-bold text-[#92400E]">
                {isIt
                  ? 'Prezzo, sede o data modificati dal docente'
                  : 'Price, venue, or date updated by instructor'}
              </p>
              <p className="mt-0.5 text-[#343D49]">
                {isIt
                  ? 'È richiesta una tua nuova conferma esplicita alle condizioni attuali.'
                  : 'Your explicit re-confirmation is required under the updated terms.'}
              </p>
            </div>
          </div>
        )}

        {isWaitlistOffered && (
          <div className="p-3.5 rounded-2xl bg-[#EFF6FF] border border-[#BFDBFE] text-xs text-[#171D26] space-y-2.5">
            <div className="flex items-start gap-2">
              <Clock className="w-4 h-4 text-[#1D4ED8] shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="font-bold text-[#1D4ED8]">
                  {isIt
                    ? 'Si è liberato un posto dalla lista d’attesa!'
                    : 'A spot opened up from the waitlist!'}
                </p>
                {myPart.waitlistOfferExpiresAt && (
                  <p className="text-[#343D49] mt-0.5">
                    {isIt
                      ? `Offerta valida fino al ${formatLocalDate(
                          myPart.waitlistOfferExpiresAt,
                          state.language
                        )}.`
                      : `Offer expires on ${formatLocalDate(
                          myPart.waitlistOfferExpiresAt,
                          state.language
                        )}.`}
                  </p>
                )}
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => acceptWaitlistOffer(prop.id)}
                className="px-4 py-2 rounded-[12px] bg-[#FF6B35] hover:bg-[#E65320] text-[#171D26] font-bold cursor-pointer min-h-[40px] transition-colors"
              >
                {isIt ? 'Accetta posto liberato' : 'Accept offered seat'}
              </button>
              <button
                type="button"
                onClick={() => declineWaitlistOffer(prop.id)}
                className="px-4 py-2 rounded-[12px] border border-[#626D7B] bg-white hover:bg-[#E8EBEF] text-[#171D26] font-semibold cursor-pointer min-h-[40px] transition-colors"
              >
                {t.common.decline}
              </button>
            </div>
          </div>
        )}

        {isAdheredCurrent && (
          <div className="p-3.5 rounded-2xl bg-[#F0FDF4] border border-[#BBF7D0] text-xs text-[#171D26] flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#166534] shrink-0" aria-hidden="true" />
              <span className="font-semibold text-[#166534]">
                {isIt
                  ? `Adesione confermata (${
                      myPart.spotType === 'with_dog'
                        ? `${t.common.withDog} · ${myPart.dogName || ''}`
                        : t.common.auditor
                    })`
                  : `Participation confirmed (${
                      myPart.spotType === 'with_dog'
                        ? `${t.common.withDog} · ${myPart.dogName || ''}`
                        : t.common.auditor
                    })`}
              </span>
            </div>
            <button
              type="button"
              onClick={() => withdrawFromProposal(prop.id)}
              className="text-xs font-semibold text-[#B91C1C] hover:underline cursor-pointer shrink-0 min-h-[36px]"
            >
              {isIt ? 'Ritira adesione' : 'Withdraw'}
            </button>
          </div>
        )}

        {isWaitlist && (
          <div className="p-3.5 rounded-2xl bg-[#E8EBEF] border border-[#CDD2D9] text-xs flex items-center justify-between gap-2">
            <span className="font-semibold text-[#171D26]">
              {t.statuses.waitlist}
            </span>
            <button
              type="button"
              onClick={() => withdrawFromProposal(prop.id)}
              className="text-xs font-semibold text-[#B91C1C] hover:underline cursor-pointer min-h-[36px]"
            >
              {t.common.withdraw}
            </button>
          </div>
        )}

        {!isAdheredCurrent && !isWaitlist && !isWaitlistOffered && (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div>
                <label
                  htmlFor={`spot-${prop.id}`}
                  className="block text-[11px] font-semibold text-[#343D49] mb-1"
                >
                  {isIt ? 'Modalità ammessa' : 'Allowed spot type'}
                </label>
                <select
                  id={`spot-${prop.id}`}
                  value={chosenSpot}
                  onChange={(e) =>
                    setSpotSelectionByEvent((prev) => ({
                      ...prev,
                      [prop.id]: e.target.value as SpotType,
                    }))
                  }
                  className="w-full h-10 px-2.5 rounded-[8px] border border-[#626D7B] text-xs bg-white text-[#171D26]"
                >
                  {accountDogs.length > 0 && (
                    <option value="with_dog">{t.common.withDog}</option>
                  )}
                  <option value="auditor">{t.common.auditor}</option>
                </select>
              </div>

              {chosenSpot === 'with_dog' && accountDogs.length > 0 && (
                <div>
                  <label
                    htmlFor={`dog-${prop.id}`}
                    className="block text-[11px] font-semibold text-[#343D49] mb-1"
                  >
                    {isIt ? 'Cane' : 'Dog'}
                  </label>
                  <select
                    id={`dog-${prop.id}`}
                    value={chosenDogId}
                    onChange={(e) =>
                      setDogSelectionByEvent((prev) => ({
                        ...prev,
                        [prop.id]: e.target.value,
                      }))
                    }
                    className="w-full h-10 px-2.5 rounded-[8px] border border-[#626D7B] text-xs bg-white text-[#171D26]"
                  >
                    {accountDogs.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  joinOrConfirmProposal(prop.id, chosenSpot, chosenDogId)
                }
                className="flex-1 px-5 py-2.5 rounded-[12px] bg-[#FF6B35] hover:bg-[#E65320] text-[#171D26] text-xs font-bold cursor-pointer min-h-[44px] transition-colors"
              >
                {needsReconfirm
                  ? isIt
                    ? 'Conferma nuove condizioni'
                    : 'Re-confirm updated terms'
                  : isIt
                  ? 'Aderisci e conferma condizioni'
                  : 'Join & confirm terms'}
              </button>
              {needsReconfirm && (
                <button
                  type="button"
                  onClick={() => withdrawFromProposal(prop.id)}
                  className="px-4 py-2.5 rounded-[12px] border border-[#FECACA] bg-[#FEF2F2] text-xs font-semibold text-[#B91C1C] hover:bg-red-100 cursor-pointer min-h-[44px] transition-colors"
                >
                  {t.common.withdraw}
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-10 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <p className="kynexa-eyebrow text-[#BD431A]">
            {isIt ? 'Agenda e soglie reali' : 'Real thresholds & workshops'}
          </p>
          <h1 className="kynexa-h2 text-[#171D26]">{t.nav.events}</h1>
          <p className="text-base text-[#485361] max-w-2xl">
            {isIt
              ? 'Distinguiamo chiaramente tra raccolta interesse, proposte in formazione, eventi confermati al raggiungimento della soglia ed eventi conclusi.'
              : 'Clearly distinguishing collecting interest, forming proposals, threshold-confirmed events, and completed sessions.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate('requests')}
          className="px-6 py-3 rounded-[12px] bg-[#171D26] hover:bg-[#252D38] text-[#F8F8F4] text-xs font-semibold cursor-pointer min-h-[44px] self-start md:self-auto dark-focus-surface transition-colors"
        >
          {isIt ? 'Nuova richiesta di stage' : 'Request a new workshop'}
        </button>
      </div>

      {/* Filters */}
      <div className="kynexa-card-light p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              ['all', isIt ? 'Tutti gli stati' : 'All statuses'],
              ['proposed', isIt ? 'Adesioni aperte' : 'Registrations open'],
              ['confirmed', isIt ? 'Confermati' : 'Confirmed'],
              ['completed', isIt ? 'Conclusi' : 'Completed'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setStatusFilter(id)}
              className={`px-4 py-2 rounded-[12px] text-xs font-semibold cursor-pointer min-h-[38px] transition-colors ${
                statusFilter === id
                  ? 'bg-[#171D26] text-[#F8F8F4] dark-focus-surface'
                  : 'bg-[#F8F8F4] border border-[#CDD2D9] text-[#343D49] hover:bg-[#E8EBEF]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <select
          aria-label={t.home.searchCity}
          value={cityFilter}
          onChange={(e) => setCityFilter(e.target.value)}
          className="h-10 px-3 rounded-[8px] border border-[#626D7B] text-xs font-medium bg-white text-[#171D26]"
        >
          <option value="Tutte">{t.home.allCities}</option>
          <option value="Bologna">Bologna</option>
          <option value="Parigi">{isIt ? 'Parigi' : 'Paris'}</option>
          <option value="Chicago">Chicago</option>
        </select>
      </div>

      {/* Events Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {sortedProposals.map((prop) => {
          const cap = computeProposalCapacity(prop);

          return (
            <article
              key={prop.id}
              className={`bg-white rounded-2xl overflow-hidden border flex flex-col justify-between shadow-sm ${
                nav.detailId === prop.id
                  ? 'border-[#963818] ring-2 ring-[#FF6B35]'
                  : 'border-[#CDD2D9]'
              }`}
            >
              <div>
                <div className="h-52">
                  <ImageWithFallback
                    src={prop.imageUrl}
                    alt={isIt ? prop.titleIt : prop.titleEn}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-6">
                  <div className="text-xs text-[#485361] flex flex-wrap items-center gap-2">
                    <span
                      className={`font-bold px-2.5 py-0.5 rounded-[4px] border ${
                        prop.status === 'confirmed'
                          ? 'bg-[#171D26] text-[#F8F8F4] border-[#171D26]'
                          : prop.status === 'completed'
                          ? 'bg-[#E8EBEF] text-[#343D49] border-[#CDD2D9]'
                          : 'bg-[#D5E86C] text-[#171D26] border-[#D5E86C]'
                      }`}
                    >
                      {t.collectiveCard.states[cap.displayStatus]}
                    </span>
                    <span className="font-semibold text-[#BD431A]">{prop.discipline}</span>
                    <span aria-hidden="true">·</span>
                    <span>{prop.language}</span>
                    <span aria-hidden="true">·</span>
                    <span>v{prop.priceOrVenueVersion}</span>
                  </div>

                  <h2 className="text-xl font-display font-bold text-[#171D26] mt-2.5">
                    {isIt ? prop.titleIt : prop.titleEn}
                  </h2>

                  <div className="mt-3 space-y-1.5 text-xs text-[#343D49]">
                    <p className="flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-[#BD431A]" aria-hidden="true" />
                      <span className="tabular-nums">
                        {formatLocalDate(prop.date, state.language)} ({prop.timeRange}) ·{' '}
                        {isIt ? 'Chiusura:' : 'Deadline:'}{' '}
                        {formatLocalDate(prop.deadline, state.language)}
                      </span>
                    </p>
                    <p className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[#BD431A]" aria-hidden="true" />
                      <span>
                        {prop.city} — {prop.venue}
                      </span>
                    </p>
                    <p className="flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5 text-[#BD431A]" aria-hidden="true" />
                      <span>
                        <button
                          type="button"
                          onClick={() => navigate('trainer_detail', prop.trainerId)}
                          className="font-semibold text-[#BD431A] hover:underline cursor-pointer"
                        >
                          {prop.trainerName}
                        </button>{' '}
                        ·{' '}
                        <strong className="tabular-nums text-[#171D26]">
                          {prop.price} {prop.currency}
                        </strong>
                      </span>
                    </p>
                  </div>

                  <p className="text-xs text-[#485361] mt-3 leading-relaxed">
                    {isIt ? prop.notesIt : prop.notesEn}
                  </p>

                  {/* Threshold & Spots Math */}
                  <div className="mt-4 p-3.5 rounded-2xl bg-[#E8EBEF] border border-[#CDD2D9] space-y-2">
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span className="text-[#171D26]">
                        {isIt
                          ? 'Soglia minima per conferma docente'
                          : 'Minimum threshold to confirm'}
                      </span>
                      <span className="text-[#171D26] tabular-nums">
                        {cap.validAdheredCount} / {prop.minParticipants} (
                        {isIt ? 'mancanti:' : 'needed:'} {cap.missingToMin})
                      </span>
                    </div>
                    <div className="w-full h-2 bg-[#CDD2D9] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#FF6B35]"
                        style={{
                          width: `${Math.min(
                            100,
                            Math.round(
                              (cap.validAdheredCount / Math.max(1, prop.minParticipants)) * 100
                            )
                          )}%`,
                        }}
                      />
                    </div>
                    <div className="flex flex-wrap items-center justify-between text-[11px] text-[#343D49] tabular-nums">
                      <span>
                        {t.common.withDog}: {cap.dogRemaining} / {prop.maxDogSpots}{' '}
                        {t.common.spotsLeft.toLowerCase()}
                      </span>
                      <span>
                        {isIt ? 'Uditori' : 'Auditors'}: {cap.auditorRemaining} /{' '}
                        {prop.maxAuditorSpots} {t.common.spotsLeft.toLowerCase()}
                      </span>
                    </div>
                    {cap.reconfirmationNeededCount > 0 && (
                      <p className="text-[11px] font-semibold text-[#963818] tabular-nums">
                        {cap.reconfirmationNeededCount}{' '}
                        {isIt
                          ? 'partecipanti in attesa di riconferma per modifica prezzo/sede.'
                          : 'participants awaiting re-confirmation after price/venue update.'}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              <div className="px-6 pb-6">{renderParticipationBox(prop)}</div>
            </article>
          );
        })}
      </div>
    </div>
  );
};
