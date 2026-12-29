import React, {useEffect, useMemo, useState} from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  MapPin,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Users,
} from 'lucide-react';
import {ImageWithFallback} from '../components/ImageWithFallback';
import {Breadcrumbs} from '../components/navigation/Breadcrumbs';
import {useKynexa} from '../context/KynexaContext';
import {copy} from '../i18n/translations';
import {SpotType, StageProposal} from '../types/kynexa';
import {formatLocalDate} from '../utils/dateUtils';
import {
  filterActivityProposals,
  filterVisibleLocalInterestClusters,
  type ActivitySpotFilter,
  type ActivityViewFilter,
} from '../utils/discoverySelectors';
import {
  buildJoinDemandPrefill,
  computeProposalCapacity,
  isPromoterAccount,
  isProposalOpenForJoining,
  resolveTargetCityForPrefill,
} from '../utils/matchingUtils';

const DISCIPLINES = [
  'Mantrailing',
  'Nosework',
  'Urban Dog',
  'Obedience',
  'Puppy Class',
];

const CITIES = ['Bologna', 'Modena', 'Reggio Emilia', 'Parma', 'Parigi', 'Chicago'];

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

  const [view, setView] = useState<ActivityViewFilter>('all');
  const [query, setQuery] = useState(nav.prefilledFilters?.query || '');
  const [discipline, setDiscipline] = useState(
    nav.prefilledFilters?.discipline || 'Tutte'
  );
  const [cityFilter, setCityFilter] = useState(
    nav.prefilledFilters?.city || 'Tutte'
  );
  const [dateFilter, setDateFilter] = useState(nav.prefilledFilters?.date || '');
  const [languageFilter, setLanguageFilter] = useState(
    nav.prefilledFilters?.language || 'Tutte'
  );
  const [spotFilter, setSpotFilter] = useState<ActivitySpotFilter>('all');
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(
    Boolean(
      nav.prefilledFilters?.date ||
        (nav.prefilledFilters?.language &&
          nav.prefilledFilters.language !== 'Tutte')
    )
  );

  const [spotSelectionByEvent, setSpotSelectionByEvent] = useState<
    Record<string, SpotType>
  >({});
  const [dogSelectionByEvent, setDogSelectionByEvent] = useState<
    Record<string, string>
  >({});

  useEffect(() => {
    if (!nav.prefilledFilters) return;
    if (nav.prefilledFilters.query !== undefined) {
      setQuery(nav.prefilledFilters.query);
    }
    if (nav.prefilledFilters.discipline) {
      setDiscipline(nav.prefilledFilters.discipline);
    }
    if (nav.prefilledFilters.city) {
      setCityFilter(nav.prefilledFilters.city);
    }
    if (nav.prefilledFilters.date !== undefined) {
      setDateFilter(nav.prefilledFilters.date);
    }
    if (nav.prefilledFilters.language) {
      setLanguageFilter(nav.prefilledFilters.language);
    }
    if (
      nav.prefilledFilters.date ||
      (nav.prefilledFilters.language && nav.prefilledFilters.language !== 'Tutte')
    ) {
      setShowAdvancedFilters(true);
    }
  }, [nav.prefilledFilters]);

  const accountDogs = state.dogs.filter(
    (d) => d.ownerAccountId === activeAccount.id && !d.archived
  );

  const filters = useMemo(
    () => ({
      view,
      query,
      discipline,
      city: cityFilter,
      date: dateFilter,
      language: languageFilter,
      spotType: spotFilter,
    }),
    [view, query, discipline, cityFilter, dateFilter, languageFilter, spotFilter]
  );

  const filteredProposals = useMemo(
    () => filterActivityProposals(state.stageProposals, filters, nav.detailId),
    [state.stageProposals, filters, nav.detailId]
  );

  const confirmedProposals = useMemo(
    () => filteredProposals.filter((p) => p.status === 'confirmed'),
    [filteredProposals]
  );

  const formingProposals = useMemo(
    () =>
      filteredProposals.filter(
        (p) => p.status === 'proposed' || p.status === 'in_formation'
      ),
    [filteredProposals]
  );

  const completedProposals = useMemo(
    () => filteredProposals.filter((p) => p.status === 'completed'),
    [filteredProposals]
  );

  const localInterestClusters = useMemo(() => {
    if (view === 'confirmed' || view === 'forming' || spotFilter !== 'all') {
      return [];
    }
    return filterVisibleLocalInterestClusters(state.stageDemands, state.trainers, {
      query,
      discipline,
      city: cityFilter,
      date: dateFilter,
      language: languageFilter,
    });
  }, [
    state.stageDemands,
    state.trainers,
    view,
    spotFilter,
    query,
    discipline,
    cityFilter,
    dateFilter,
    languageFilter,
  ]);

  const hasActiveFilters =
    Boolean(query.trim()) ||
    discipline !== 'Tutte' ||
    cityFilter !== 'Tutte' ||
    Boolean(dateFilter) ||
    languageFilter !== 'Tutte' ||
    spotFilter !== 'all';

  const resetFilters = () => {
    setQuery('');
    setDiscipline('Tutte');
    setCityFilter('Tutte');
    setDateFilter('');
    setLanguageFilter('Tutte');
    setSpotFilter('all');
    setView('all');
  };

  const openRequestWithFilters = () => {
    const resolvedCity = resolveTargetCityForPrefill(
      cityFilter === 'Tutte' ? undefined : cityFilter,
      [],
      activeAccount.city
    );
    navigate('requests', undefined, {
      requestMode: 'group',
      discipline: discipline === 'Tutte' ? 'Mantrailing' : discipline,
      city: resolvedCity,
      date: dateFilter || undefined,
      dateStart: dateFilter || undefined,
      dateEnd: dateFilter || undefined,
      language: languageFilter === 'Tutte' ? (isIt ? 'IT' : 'EN') : languageFilter,
      query: query.trim() || undefined,
    });
  };

  const cityDisplayLabel = (city: string) => {
    if (city === 'Tutte') return t.home.allCities;
    if (!isIt && city === 'Parigi') return 'Paris';
    return city;
  };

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
            ? 'Attività conclusa. Le presenze sono state registrate dal professionista.'
            : 'Activity completed. Attendance has been logged by the instructor.'}
        </div>
      );
    }

    if (!isOpen) {
      return (
        <div className="p-3.5 rounded-2xl bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#B91C1C]">
          {isIt
            ? 'Iscrizioni chiuse: attività annullata, archiviata o oltre la scadenza.'
            : 'Registrations closed: cancelled, archived, or past deadline.'}
        </div>
      );
    }

    if (isPromoter) {
      return (
        <div className="p-3.5 rounded-2xl bg-[#E8EBEF] border border-[#CDD2D9] text-xs text-[#171D26]">
          {isIt
            ? 'Sei il professionista promotore di questa attività: non puoi aderire come partecipante.'
            : 'You are the promoting instructor: you cannot enroll as a participant.'}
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
                  ? 'Prezzo, sede o data modificati dal professionista'
                  : 'Price, venue, or date updated by instructor'}
              </p>
              <p className="mt-0.5 text-[#343D49]">
                {isIt
                  ? 'È richiesta una tua nuova conferma alle condizioni attuali.'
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
                className="px-4 py-2 rounded-[12px] bg-[#FF6B35] hover:bg-[#E65320] active:bg-[#963818] active:text-[#FFFFFF] text-[#171D26] font-bold cursor-pointer min-h-[44px] transition-colors"
              >
                {isIt ? 'Accetta posto liberato' : 'Accept offered seat'}
              </button>
              <button
                type="button"
                onClick={() => declineWaitlistOffer(prop.id)}
                className="px-4 py-2 rounded-[12px] border border-[#626D7B] bg-white hover:bg-[#E8EBEF] text-[#171D26] font-semibold cursor-pointer min-h-[44px] transition-colors"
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
              className="text-xs font-semibold text-[#B91C1C] hover:underline cursor-pointer shrink-0 min-h-[40px]"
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
              className="text-xs font-semibold text-[#B91C1C] hover:underline cursor-pointer min-h-[40px]"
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
                  {isIt ? 'Modalità di partecipazione' : 'Participation type'}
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
                  className="w-full h-11 px-2.5 rounded-[8px] border border-[#626D7B] text-xs bg-white text-[#171D26]"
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
                    className="w-full h-11 px-2.5 rounded-[8px] border border-[#626D7B] text-xs bg-white text-[#171D26]"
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
                className="flex-1 px-5 py-2.5 rounded-[12px] bg-[#FF6B35] hover:bg-[#E65320] active:bg-[#963818] active:text-[#FFFFFF] text-[#171D26] text-xs font-bold cursor-pointer min-h-[44px] transition-colors"
              >
                {needsReconfirm
                  ? isIt
                    ? 'Conferma nuove condizioni'
                    : 'Re-confirm updated terms'
                  : prop.status === 'confirmed'
                  ? isIt
                    ? 'Partecipa'
                    : 'Join activity'
                  : isIt
                  ? 'Aderisci alla proposta'
                  : 'Join proposal'}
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

  const renderProposalCard = (prop: StageProposal, isForming: boolean) => {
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
          <div className="h-48 bg-[#E8EBEF]">
            <ImageWithFallback
              src={prop.imageUrl}
              alt={isIt ? prop.titleIt : prop.titleEn}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="p-5 sm:p-6">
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
                {prop.status === 'confirmed'
                  ? isIt
                    ? 'Confermato'
                    : 'Confirmed'
                  : prop.status === 'completed'
                  ? isIt
                    ? 'Concluso'
                    : 'Completed'
                  : isIt
                  ? 'In formazione'
                  : 'Forming'}
              </span>
              <span className="font-semibold text-[#BD431A]">{prop.discipline}</span>
              <span aria-hidden="true">·</span>
              <span>{prop.language}</span>
            </div>

            <h3 className="text-xl font-display font-bold text-[#171D26] mt-2.5 leading-snug">
              {isIt ? prop.titleIt : prop.titleEn}
            </h3>

            <div className="mt-3 space-y-1.5 text-xs text-[#343D49]">
              <p className="flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-[#BD431A] shrink-0" aria-hidden="true" />
                <span className="tabular-nums">
                  {formatLocalDate(prop.date, state.language)} ({prop.timeRange})
                  {isForming
                    ? ` · ${isIt ? 'Scadenza:' : 'Deadline:'} ${formatLocalDate(
                        prop.deadline,
                        state.language
                      )}`
                    : ''}
                </span>
              </p>
              <p className="flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#BD431A] shrink-0" aria-hidden="true" />
                <span>
                  {cityDisplayLabel(prop.city)} — {prop.venue}
                </span>
              </p>
              <p className="flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-[#BD431A] shrink-0" aria-hidden="true" />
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

            {/* Availability / Threshold Summary */}
            <div className="mt-4 p-3.5 rounded-2xl bg-[#E8EBEF] border border-[#CDD2D9] space-y-2">
              {isForming ? (
                <>
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="text-[#171D26]">
                      {isIt ? 'Adesioni verso la conferma' : 'Sign-ups toward confirmation'}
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
                            (cap.validAdheredCount /
                              Math.max(1, prop.minParticipants)) *
                              100
                          )
                        )}%`,
                      }}
                    />
                  </div>
                  <p className="text-[11px] text-[#343D49]">
                    {isIt
                      ? 'Non ancora confermato: verrà attivato al raggiungimento della soglia minima.'
                      : 'Not yet confirmed: activated once the minimum threshold is reached.'}
                  </p>
                </>
              ) : (
                <div className="flex items-center justify-between text-xs font-semibold text-[#171D26] tabular-nums">
                  <span>
                    {isIt ? 'Partecipanti confermati' : 'Confirmed participants'}
                  </span>
                  <span>{cap.validAdheredCount}</span>
                </div>
              )}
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
                    ? 'adesioni in attesa di riconferma dopo modifica.'
                    : 'entries awaiting re-confirmation after update.'}
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="px-5 sm:px-6 pb-5 sm:pb-6">{renderParticipationBox(prop)}</div>
      </article>
    );
  };

  const totalVisibleResults =
    confirmedProposals.length +
    formingProposals.length +
    completedProposals.length +
    localInterestClusters.length;

  const viewTabs: {id: ActivityViewFilter; label: string}[] = [
    {id: 'all', label: isIt ? 'Tutte' : 'All'},
    {id: 'confirmed', label: isIt ? 'Eventi confermati' : 'Confirmed events'},
    {id: 'forming', label: isIt ? 'In formazione' : 'Forming'},
    {id: 'local_interest', label: isIt ? 'Interesse locale' : 'Local interest'},
  ];

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-8 sm:py-10 space-y-8">
      <Breadcrumbs />

      {/* Editorial Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-2 max-w-2xl">
          <p className="kynexa-eyebrow text-[#BD431A]">
            {isIt ? 'Esperienze sul territorio' : 'Field experiences'}
          </p>
          <h1 className="kynexa-h2 text-[#171D26]">{t.nav.activities}</h1>
          <p className="text-base text-[#485361] leading-relaxed">
            {isIt
              ? 'Scopri stage, incontri e attività cinofile confermate o in formazione nella tua zona, da vivere con o senza il tuo cane.'
              : 'Discover confirmed or forming workshops and field activities near you, with or without your dog.'}
          </p>
        </div>

        <button
          type="button"
          onClick={openRequestWithFilters}
          className="px-6 py-3 rounded-[12px] bg-[#FF6B35] hover:bg-[#E65320] active:bg-[#963818] active:text-[#FFFFFF] text-[#171D26] text-sm font-bold cursor-pointer min-h-[46px] self-start md:self-auto whitespace-nowrap transition-colors"
        >
          {isIt ? "Richiedi un'attività" : 'Request an activity'}
        </button>
      </div>

      {/* Primary Search + Progressive Disclosure Filters */}
      <section
        aria-label={isIt ? 'Ricerca attività' : 'Activities search'}
        className="kynexa-card-light p-4 sm:p-6 space-y-4"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3">
          <div className="lg:col-span-5 relative">
            <Search
              className="w-4 h-4 text-[#626D7B] absolute left-3.5 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                isIt
                  ? 'Cerca disciplina, titolo o docente...'
                  : 'Search discipline, title, or instructor...'
              }
              aria-label={isIt ? 'Cerca attività' : 'Search activities'}
              className="w-full h-11 pl-10 pr-3 rounded-[8px] border border-[#626D7B] bg-white text-sm text-[#171D26] placeholder:text-[#626D7B]"
            />
          </div>

          <div className="lg:col-span-3">
            <select
              aria-label={t.home.searchDiscipline}
              value={discipline}
              onChange={(e) => setDiscipline(e.target.value)}
              className="w-full h-11 px-3 rounded-[8px] border border-[#626D7B] text-sm bg-white text-[#171D26]"
            >
              <option value="Tutte">{t.home.allDisciplines}</option>
              {DISCIPLINES.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <select
              aria-label={t.home.searchCity}
              value={cityFilter}
              onChange={(e) => setCityFilter(e.target.value)}
              className="w-full h-11 px-3 rounded-[8px] border border-[#626D7B] text-sm bg-white text-[#171D26]"
            >
              <option value="Tutte">{t.home.allCities}</option>
              {CITIES.map((c) => (
                <option key={c} value={c}>
                  {cityDisplayLabel(c)}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <button
              type="button"
              onClick={() => setShowAdvancedFilters((prev) => !prev)}
              aria-expanded={showAdvancedFilters}
              className="w-full h-11 px-3 rounded-[8px] border border-[#626D7B] bg-[#F8F8F4] hover:bg-[#E8EBEF] text-xs font-semibold text-[#171D26] inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isIt ? 'Altri filtri' : 'More filters'}</span>
              {showAdvancedFilters ? (
                <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Collapsible Secondary Filters */}
        {showAdvancedFilters && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-[#E8EBEF]">
            <div>
              <label
                htmlFor="act-date"
                className="block text-xs font-semibold text-[#343D49] mb-1"
              >
                {t.home.searchDate}
              </label>
              <input
                id="act-date"
                type="date"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className="w-full h-11 px-3 rounded-[8px] border border-[#626D7B] bg-white text-sm text-[#171D26] tabular-nums"
              />
            </div>

            <div>
              <label
                htmlFor="act-lang"
                className="block text-xs font-semibold text-[#343D49] mb-1"
              >
                {t.home.searchLanguage}
              </label>
              <select
                id="act-lang"
                value={languageFilter}
                onChange={(e) => setLanguageFilter(e.target.value)}
                className="w-full h-11 px-3 rounded-[8px] border border-[#626D7B] bg-white text-sm text-[#171D26]"
              >
                <option value="Tutte">{t.home.allLanguages}</option>
                <option value="IT">IT</option>
                <option value="EN">EN</option>
                <option value="FR">FR</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="act-spot"
                className="block text-xs font-semibold text-[#343D49] mb-1"
              >
                {isIt ? 'Partecipazione' : 'Participation'}
              </label>
              <select
                id="act-spot"
                value={spotFilter}
                onChange={(e) =>
                  setSpotFilter(e.target.value as ActivitySpotFilter)
                }
                className="w-full h-11 px-3 rounded-[8px] border border-[#626D7B] bg-white text-sm text-[#171D26]"
              >
                <option value="all">{isIt ? 'Tutte le modalità' : 'All modes'}</option>
                <option value="with_dog">{t.common.withDog}</option>
                <option value="auditor">{t.common.auditor}</option>
              </select>
            </div>
          </div>
        )}

        {/* Views Row */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#E8EBEF]">
          <div className="flex flex-wrap items-center gap-2" role="tablist">
            {viewTabs.map((tab) => {
              const active = view === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setView(tab.id)}
                  className={`px-4 py-2 rounded-[12px] text-xs font-semibold cursor-pointer min-h-[40px] whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-[#171D26] text-[#F8F8F4] dark-focus-surface'
                      : 'bg-[#F8F8F4] border border-[#CDD2D9] text-[#343D49] hover:bg-[#E8EBEF]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#BD431A] hover:underline cursor-pointer min-h-[40px]"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isIt ? 'Azzera filtri' : 'Clear filters'}</span>
            </button>
          )}
        </div>
      </section>

      {/* Empty State */}
      {totalVisibleResults === 0 ? (
        <section className="bg-[#171D26] text-[#F8F8F4] border border-[#343D49] rounded-3xl p-7 sm:p-10 dark-focus-surface">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="max-w-2xl space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#FF6B35]">
                {discipline !== 'Tutte' ? discipline : t.home.allDisciplines} ·{' '}
                {cityDisplayLabel(cityFilter)}
                {dateFilter ? ` · ${formatLocalDate(dateFilter, state.language)}` : ''}
                {languageFilter !== 'Tutte' ? ` · ${languageFilter}` : ''}
              </p>
              <h2 className="text-2xl font-display font-bold text-[#F8F8F4]">
                {isIt
                  ? "Non hai trovato l'attività che cercavi?"
                  : "Didn't find the activity you were looking for?"}
              </h2>
              <p className="text-sm text-[#D9DEE5] leading-relaxed">
                {isIt
                  ? 'Invia una richiesta con i filtri già selezionati: aggregheremo in forma anonima le persone interessate nella stessa area per attivare nuove proposte.'
                  : 'Send a request with your selected filters: we will anonymously aggregate local interest to unlock new activity proposals.'}
              </p>
            </div>

            <div className="flex flex-wrap gap-3 shrink-0">
              <button
                type="button"
                onClick={openRequestWithFilters}
                className="px-6 py-3.5 rounded-[12px] bg-[#FF6B35] hover:bg-[#E65320] active:bg-[#963818] active:text-[#FFFFFF] text-[#171D26] text-sm font-bold cursor-pointer min-h-[46px] whitespace-nowrap transition-colors"
              >
                {isIt ? 'Richiedi questa attività' : 'Request this activity'}
              </button>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="px-5 py-3.5 rounded-[12px] border border-[#F8F8F4]/70 text-[#F8F8F4] hover:bg-[#F8F8F4]/10 text-sm font-semibold cursor-pointer min-h-[46px] whitespace-nowrap transition-colors"
                >
                  {isIt ? 'Mostra tutte' : 'Show all'}
                </button>
              )}
            </div>
          </div>
        </section>
      ) : (
        <div className="space-y-10">
          {/* Confirmed Events Section */}
          {(view === 'all' || view === 'confirmed') &&
            confirmedProposals.length > 0 && (
              <section className="space-y-5">
                <div className="flex items-baseline justify-between gap-4 border-b border-[#D9DEE5] pb-2.5">
                  <h2 className="kynexa-h3 text-[#171D26]">
                    {isIt ? 'Eventi confermati' : 'Confirmed events'}
                  </h2>
                  <span className="text-xs font-semibold text-[#485361] tabular-nums">
                    {confirmedProposals.length}
                  </span>
                </div>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {confirmedProposals.map((prop) =>
                    renderProposalCard(prop, false)
                  )}
                </div>
              </section>
            )}

          {/* Forming Proposals Section */}
          {(view === 'all' || view === 'forming') &&
            formingProposals.length > 0 && (
              <section className="space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-[#D9DEE5] pb-2.5">
                  <div>
                    <h2 className="kynexa-h3 text-[#171D26]">
                      {isIt ? 'In formazione' : 'Forming'}
                    </h2>
                    <p className="text-xs text-[#485361] mt-1">
                      {isIt
                        ? 'Proposte aperte alle adesioni: confermate soltanto al raggiungimento della soglia minima.'
                        : 'Proposals open for sign-ups: confirmed only once the minimum threshold is met.'}
                    </p>
                  </div>
                  <span className="text-xs font-semibold text-[#485361] tabular-nums">
                    {formingProposals.length}
                  </span>
                </div>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {formingProposals.map((prop) =>
                    renderProposalCard(prop, true)
                  )}
                </div>
              </section>
            )}

          {/* Local Interest Clusters (strictly threshold >= 5, anonymized) */}
          {(view === 'all' || view === 'local_interest') &&
            localInterestClusters.length > 0 && (
              <section className="space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-[#D9DEE5] pb-2.5">
                  <div>
                    <h2 className="kynexa-h3 text-[#171D26]">
                      {isIt ? 'Interesse locale' : 'Local interest'}
                    </h2>
                    <p className="text-xs text-[#485361] mt-1">
                      {isIt
                        ? 'Richieste aggregate e anonime che hanno raggiunto la soglia minima di visibilità.'
                        : 'Anonymized aggregated demand that has reached the minimum visibility threshold.'}
                    </p>
                  </div>
                  <span className="text-xs font-semibold text-[#485361] tabular-nums">
                    {localInterestClusters.length}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {localInterestClusters.map((cluster) => (
                    <article
                      key={cluster.key}
                      className="kynexa-card-light p-5 sm:p-6 flex flex-col justify-between gap-4"
                    >
                      <div className="space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold uppercase tracking-wider text-[#BD431A]">
                            {cluster.discipline} · {cluster.language}
                          </span>
                          <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-[4px] bg-[#E8EBEF] text-[#343D49] border border-[#CDD2D9]">
                            {isIt ? 'Raccolta interesse' : 'Collecting interest'}
                          </span>
                        </div>

                        <h3 className="text-lg font-display font-bold text-[#171D26]">
                          {cluster.discipline} ·{' '}
                          {cityDisplayLabel(cluster.primaryCity)}
                        </h3>

                        <div className="space-y-1.5 text-xs text-[#485361]">
                          <p className="flex items-center gap-1.5">
                            <MapPin
                              className="w-3.5 h-3.5 text-[#BD431A] shrink-0"
                              aria-hidden="true"
                            />
                            <span className="truncate">
                              {cluster.cities.map(cityDisplayLabel).join(', ')}
                            </span>
                          </p>
                          <p className="flex items-center gap-1.5 tabular-nums">
                            <Calendar
                              className="w-3.5 h-3.5 text-[#BD431A] shrink-0"
                              aria-hidden="true"
                            />
                            <span>
                              {cluster.dateWindowEnd &&
                              cluster.dateWindowEnd !== cluster.dateWindowStart
                                ? `${formatLocalDate(
                                    cluster.dateWindowStart,
                                    state.language
                                  )} – ${formatLocalDate(
                                    cluster.dateWindowEnd,
                                    state.language
                                  )}`
                                : formatLocalDate(
                                    cluster.dateWindowStart,
                                    state.language
                                  )}
                            </span>
                          </p>
                          <p className="flex items-center gap-1.5 tabular-nums">
                            <Users
                              className="w-3.5 h-3.5 text-[#BD431A] shrink-0"
                              aria-hidden="true"
                            />
                            <span>
                              <strong className="text-[#171D26]">
                                {cluster.interestedCount}
                              </strong>{' '}
                              {isIt
                                ? 'persone interessate (dato aggregato)'
                                : 'interested people (aggregated)'}
                            </span>
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          navigate(
                            'requests',
                            undefined,
                            buildJoinDemandPrefill({
                              discipline: cluster.discipline,
                              explicitCityFilter: cityFilter,
                              cardCities: cluster.cities,
                              profileCity: activeAccount.city,
                              dateWindowStart: cluster.dateWindowStart,
                              dateWindowEnd: cluster.dateWindowEnd,
                              language: cluster.language,
                              targetTrainerId: cluster.targetTrainerId,
                            })
                          )
                        }
                        className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-[12px] bg-[#171D26] hover:bg-[#252D38] text-[#F8F8F4] text-xs font-semibold cursor-pointer min-h-[44px] dark-focus-surface transition-colors"
                      >
                        <span>
                          {isIt ? 'Unisciti alla richiesta' : 'Join interest'}
                        </span>
                        <ArrowRight
                          className="w-3.5 h-3.5 text-[#FF6B35]"
                          aria-hidden="true"
                        />
                      </button>
                    </article>
                  ))}
                </div>
              </section>
            )}

          {/* Completed Activities Archive (only in 'all' view) */}
          {view === 'all' && completedProposals.length > 0 && (
            <section className="space-y-5">
              <div className="flex items-baseline justify-between gap-4 border-b border-[#D9DEE5] pb-2.5">
                <h2 className="kynexa-h3 text-[#171D26]">
                  {isIt ? 'Attività concluse' : 'Completed activities'}
                </h2>
                <span className="text-xs font-semibold text-[#485361] tabular-nums">
                  {completedProposals.length}
                </span>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {completedProposals.map((prop) =>
                  renderProposalCard(prop, false)
                )}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
};
