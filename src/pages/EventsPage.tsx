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
        <div className="p-3.5 rounded-2xl bg-[#FCF7EF] border border-[#DFD3C3] text-xs text-[#34291E]">
          {isIt
            ? 'Evento concluso. Le presenze sono state registrate separatamente dal docente.'
            : 'Event completed. Attendance has been logged separately by the instructor.'}
        </div>
      );
    }

    if (!isOpen) {
      return (
        <div className="p-3.5 rounded-2xl bg-[#FCECE9] border border-[#E5B5AE] text-xs text-[#7E2318]">
          {isIt
            ? 'Iscrizioni chiuse: evento annullato, archiviato o oltre la scadenza di adesione.'
            : 'Registrations closed: event cancelled, archived, or past deadline.'}
        </div>
      );
    }

    if (isPromoter) {
      return (
        <div className="p-3.5 rounded-2xl bg-[#FCF7EF] border border-[#DFD3C3] text-xs text-[#34291E]">
          {isIt
            ? 'Sei il docente promotore di questa proposta: non puoi aderire come partecipante né contribuire alla soglia minima.'
            : 'You are the promoter of this workshop: you cannot enroll as a participant or count toward the minimum threshold.'}
        </div>
      );
    }

    return (
      <div className="mt-4 pt-4 border-t border-[#EFE5D6] space-y-3">
        {needsReconfirm && (
          <div className="p-3.5 rounded-2xl bg-[#FFF3E0] border border-[#FFB563] text-xs text-[#21160F] flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-[#A74717] shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="font-bold">
                {isIt
                  ? 'Prezzo, sede o data modificati dal docente'
                  : 'Price, venue, or date updated by instructor'}
              </p>
              <p className="mt-0.5 text-[#34291E]">
                {isIt
                  ? 'È richiesta una tua nuova conferma esplicita alle condizioni attuali.'
                  : 'Your explicit re-confirmation is required under the updated terms.'}
              </p>
            </div>
          </div>
        )}

        {isWaitlistOffered && (
          <div className="p-3.5 rounded-2xl bg-[#FFF9EF] border border-[#FFB563] text-xs text-[#21160F] space-y-2.5">
            <div className="flex items-start gap-2">
              <Clock className="w-4 h-4 text-[#A74717] shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="font-bold">
                  {isIt
                    ? 'Si è liberato un posto dalla lista d’attesa!'
                    : 'A spot opened up from the waitlist!'}
                </p>
                {myPart.waitlistOfferExpiresAt && (
                  <p className="text-[#705F50] mt-0.5">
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
                className="px-4 py-2 rounded-full bg-[#FFB563] hover:bg-[#FFD49A] text-[#21160F] font-bold cursor-pointer min-h-[40px]"
              >
                {isIt ? 'Accetta posto liberato' : 'Accept offered seat'}
              </button>
              <button
                type="button"
                onClick={() => declineWaitlistOffer(prop.id)}
                className="px-4 py-2 rounded-full border border-[#DFD3C3] bg-white text-[#21160F] font-semibold cursor-pointer min-h-[40px]"
              >
                {t.common.decline}
              </button>
            </div>
          </div>
        )}

        {isAdheredCurrent && (
          <div className="p-3.5 rounded-2xl bg-[#FFF9EF] border border-[#FFB563] text-xs text-[#21160F] flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#A74717] shrink-0" aria-hidden="true" />
              <span className="font-semibold">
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
              className="text-xs font-semibold text-red-700 hover:underline cursor-pointer shrink-0 min-h-[36px]"
            >
              {isIt ? 'Ritira adesione' : 'Withdraw'}
            </button>
          </div>
        )}

        {isWaitlist && (
          <div className="p-3.5 rounded-2xl bg-[#FCF7EF] border border-[#DFD3C3] text-xs flex items-center justify-between gap-2">
            <span className="font-semibold text-[#21160F]">
              {t.statuses.waitlist}
            </span>
            <button
              type="button"
              onClick={() => withdrawFromProposal(prop.id)}
              className="text-xs font-semibold text-red-700 hover:underline cursor-pointer min-h-[36px]"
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
                  className="block text-[11px] font-semibold text-[#705F50] mb-1"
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
                  className="w-full h-10 px-2.5 rounded-xl border border-[#DFD3C3] text-xs bg-[#FCF7EF]"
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
                    className="block text-[11px] font-semibold text-[#705F50] mb-1"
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
                    className="w-full h-10 px-2.5 rounded-xl border border-[#DFD3C3] text-xs bg-[#FCF7EF]"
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
                className="flex-1 px-5 py-2.5 rounded-full bg-[#FFB563] hover:bg-[#FFD49A] text-[#21160F] text-xs font-bold cursor-pointer min-h-[44px] transition-colors"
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
                  className="px-4 py-2.5 rounded-full border border-[#DFD3C3] text-xs font-semibold text-red-700 hover:bg-red-50 cursor-pointer min-h-[44px]"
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
          <p className="kynexa-eyebrow text-[#A74717]">
            {isIt ? 'Agenda e soglie reali' : 'Real thresholds & workshops'}
          </p>
          <h1 className="kynexa-h2 text-[#21160F]">{t.nav.events}</h1>
          <p className="text-base text-[#705F50] max-w-2xl">
            {isIt
              ? 'Distinguiamo chiaramente tra raccolta interesse, proposte in formazione, eventi confermati al raggiungimento della soglia ed eventi conclusi.'
              : 'Clearly distinguishing collecting interest, forming proposals, threshold-confirmed events, and completed sessions.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate('requests')}
          className="px-6 py-3 rounded-full bg-[#21160F] hover:bg-[#34291E] text-[#FCF7EF] text-xs font-semibold cursor-pointer min-h-[44px] self-start md:self-auto"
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
              className={`px-4 py-2 rounded-full text-xs font-semibold cursor-pointer min-h-[38px] transition-colors ${
                statusFilter === id
                  ? 'bg-[#21160F] text-[#FCF7EF]'
                  : 'bg-[#FCF7EF] border border-[#DFD3C3] text-[#34291E] hover:bg-[#EFE5D6]'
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
          className="h-10 px-3 rounded-xl border border-[#DFD3C3] text-xs font-medium bg-[#FCF7EF]"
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
              className={`bg-white rounded-[20px] overflow-hidden border flex flex-col justify-between shadow-sm ${
                nav.detailId === prop.id
                  ? 'border-[#A74717] ring-2 ring-[#FFB563]'
                  : 'border-[#DFD3C3]'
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
                  <div className="text-xs text-[#705F50] flex flex-wrap items-center gap-2">
                    <span
                      className={`font-bold px-2.5 py-0.5 rounded-full ${
                        prop.status === 'confirmed'
                          ? 'bg-[#21160F] text-[#FCF7EF]'
                          : prop.status === 'completed'
                          ? 'bg-[#EFE5D6] text-[#34291E]'
                          : 'bg-[#FFF3E0] text-[#7D360F]'
                      }`}
                    >
                      {t.collectiveCard.states[cap.displayStatus]}
                    </span>
                    <span className="font-semibold text-[#A74717]">{prop.discipline}</span>
                    <span aria-hidden="true">·</span>
                    <span>{prop.language}</span>
                    <span aria-hidden="true">·</span>
                    <span>v{prop.priceOrVenueVersion}</span>
                  </div>

                  <h2 className="text-xl font-bold text-[#21160F] mt-2.5">
                    {isIt ? prop.titleIt : prop.titleEn}
                  </h2>

                  <div className="mt-3 space-y-1.5 text-xs text-[#34291E]">
                    <p className="flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-[#A74717]" aria-hidden="true" />
                      <span className="tabular-nums">
                        {formatLocalDate(prop.date, state.language)} ({prop.timeRange}) ·{' '}
                        {isIt ? 'Chiusura:' : 'Deadline:'}{' '}
                        {formatLocalDate(prop.deadline, state.language)}
                      </span>
                    </p>
                    <p className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[#A74717]" aria-hidden="true" />
                      <span>
                        {prop.city} — {prop.venue}
                      </span>
                    </p>
                    <p className="flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5 text-[#A74717]" aria-hidden="true" />
                      <span>
                        <button
                          type="button"
                          onClick={() => navigate('trainer_detail', prop.trainerId)}
                          className="font-semibold text-[#A74717] hover:underline cursor-pointer"
                        >
                          {prop.trainerName}
                        </button>{' '}
                        ·{' '}
                        <strong className="tabular-nums">
                          {prop.price} {prop.currency}
                        </strong>
                      </span>
                    </p>
                  </div>

                  <p className="text-xs text-[#705F50] mt-3 leading-relaxed">
                    {isIt ? prop.notesIt : prop.notesEn}
                  </p>

                  {/* Threshold & Spots Math */}
                  <div className="mt-4 p-3.5 rounded-2xl bg-[#FCF7EF] border border-[#EFE5D6] space-y-2">
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span className="text-[#34291E]">
                        {isIt
                          ? 'Soglia minima per conferma docente'
                          : 'Minimum threshold to confirm'}
                      </span>
                      <span className="text-[#21160F] tabular-nums">
                        {cap.validAdheredCount} / {prop.minParticipants} (
                        {isIt ? 'mancanti:' : 'needed:'} {cap.missingToMin})
                      </span>
                    </div>
                    <div className="w-full h-2 bg-[#EFE5D6] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#A74717]"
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
                    <div className="flex flex-wrap items-center justify-between text-[11px] text-[#705F50] tabular-nums">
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
                      <p className="text-[11px] font-semibold text-[#A74717] tabular-nums">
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
