import React, {useEffect, useState} from 'react';
import {Lock, PauseCircle, PlayCircle, Sparkles, Trash2, UserCheck} from 'lucide-react';
import {useKynexa} from '../context/KynexaContext';
import {copy} from '../i18n/translations';
import {SpotType} from '../types/kynexa';
import {addDaysToIsoDate, formatLocalDate, getCurrentIsoDate} from '../utils/dateUtils';
import {
  ANONYMIZATION_MIN_THRESHOLD,
  normalizeLanguageKey,
  resolveTargetCityForPrefill,
} from '../utils/matchingUtils';

const AVAILABLE_CITIES = [
  'Bologna',
  'Modena',
  'Reggio Emilia',
  'Parma',
  'Parigi',
  'Chicago',
];

export const RequestsPage: React.FC = () => {
  const {
    state,
    nav,
    activeAccount,
    submitStageDemand,
    updateDemandStatus,
    getAggregatedStats,
    submitIndividualRequest,
    updateIndividualRequestStatus,
    respondClientReferralConsent,
    navigate,
  } = useKynexa();

  const t = copy[state.language];
  const isIt = state.language === 'it';
  const defaultFutureDate = addDaysToIsoDate(getCurrentIsoDate(), 30);

  const [mode, setMode] = useState<'group' | 'individual'>(
    nav.prefilledFilters?.requestMode || 'group'
  );

  // Group Stage Demand state
  const [discipline, setDiscipline] = useState(
    nav.prefilledFilters?.discipline && nav.prefilledFilters.discipline !== 'Tutte'
      ? nav.prefilledFilters.discipline
      : 'Mantrailing'
  );
  const [targetTrainerId, setTargetTrainerId] = useState(
    nav.prefilledFilters?.targetTrainerId || ''
  );
  const initialResolvedCity = resolveTargetCityForPrefill(
    nav.prefilledFilters?.city,
    nav.prefilledFilters?.city ? [nav.prefilledFilters.city] : [],
    activeAccount.city
  );
  const initialDateStart =
    nav.prefilledFilters?.dateStart ||
    nav.prefilledFilters?.date ||
    defaultFutureDate;
  const initialDateEnd =
    nav.prefilledFilters?.dateEnd ||
    nav.prefilledFilters?.dateStart ||
    nav.prefilledFilters?.date ||
    defaultFutureDate;

  const [selectedCities, setSelectedCities] = useState<string[]>(
    initialResolvedCity ? [initialResolvedCity] : []
  );
  const [cityError, setCityError] = useState(false);
  const [language, setLanguage] = useState(
    nav.prefilledFilters?.language && nav.prefilledFilters.language !== 'Tutte'
      ? normalizeLanguageKey(nav.prefilledFilters.language)
      : state.language === 'it'
      ? 'IT'
      : 'EN'
  );
  const [dateStart, setDateStart] = useState(initialDateStart);
  const [dateEnd, setDateEnd] = useState(
    initialDateEnd >= initialDateStart ? initialDateEnd : initialDateStart
  );
  const [spotType, setSpotType] = useState<SpotType>(
    activeAccount.activeRole === 'non_owner' ? 'auditor' : 'with_dog'
  );

  const accountDogs = state.dogs.filter(
    (d) => d.ownerAccountId === activeAccount.id && !d.archived
  );
  const [selectedDogId, setSelectedDogId] = useState(accountDogs[0]?.id || '');
  const [privateBudget, setPrivateBudget] = useState(120);

  // Individual Expert Request state
  const [indService, setIndService] = useState(
    isIt
      ? 'Valutazione individuale sul campo nella mia città'
      : '1-on-1 field evaluation in my city'
  );
  const [indObjective, setIndObjective] = useState(
    isIt
      ? 'Valutazione su pista urbana e gestione delle distrazioni.'
      : 'Urban scent evaluation and distraction handling.'
  );
  const [indCity, setIndCity] = useState(
    nav.prefilledFilters?.city && nav.prefilledFilters.city !== 'Tutte'
      ? nav.prefilledFilters.city
      : activeAccount.city || ''
  );
  const [indDistance, setIndDistance] = useState(25);
  const [indDateWindow, setIndDateWindow] = useState(
    isIt ? 'Maggio 2027' : 'May 2027'
  );
  const [indSpendRange, setIndSpendRange] = useState('80–120 €');
  const [indTrainerId, setIndTrainerId] = useState(
    nav.prefilledFilters?.targetTrainerId || 'tr_salvatore'
  );

  useEffect(() => {
    if (nav.prefilledFilters) {
      if (nav.prefilledFilters.requestMode) {
        setMode(nav.prefilledFilters.requestMode);
      }
      setTargetTrainerId(nav.prefilledFilters.targetTrainerId || '');
      if (nav.prefilledFilters.targetTrainerId) {
        setIndTrainerId(nav.prefilledFilters.targetTrainerId);
      }
      if (
        nav.prefilledFilters.discipline &&
        nav.prefilledFilters.discipline !== 'Tutte'
      ) {
        setDiscipline(nav.prefilledFilters.discipline);
      }
      const nextCity = resolveTargetCityForPrefill(
        nav.prefilledFilters.city,
        nav.prefilledFilters.city ? [nav.prefilledFilters.city] : [],
        activeAccount.city
      );
      setSelectedCities(nextCity ? [nextCity] : []);
      setIndCity(nextCity);
      setCityError(false);

      const nextStart =
        nav.prefilledFilters.dateStart || nav.prefilledFilters.date;
      const nextEnd =
        nav.prefilledFilters.dateEnd ||
        nav.prefilledFilters.dateStart ||
        nav.prefilledFilters.date;
      if (nextStart) {
        setDateStart(nextStart);
        setDateEnd(nextEnd && nextEnd >= nextStart ? nextEnd : nextStart);
      }
      if (
        nav.prefilledFilters.language &&
        nav.prefilledFilters.language !== 'Tutte'
      ) {
        setLanguage(normalizeLanguageKey(nav.prefilledFilters.language));
      }
    }
  }, [nav.prefilledFilters, activeAccount.city]);

  useEffect(() => {
    if (accountDogs.length === 0) {
      setSpotType('auditor');
      setSelectedDogId('');
    } else if (!selectedDogId || !accountDogs.some((d) => d.id === selectedDogId)) {
      setSelectedDogId(accountDogs[0].id);
    }
  }, [activeAccount.id, accountDogs.length]);

  const toggleCity = (city: string) => {
    setCityError(false);
    setSelectedCities((prev) =>
      prev.includes(city)
        ? prev.length > 1
          ? prev.filter((c) => c !== city)
          : prev
        : [...prev, city]
    );
  };

  const fillAnakinCase = () => {
    setMode('group');
    setDiscipline('Mantrailing');
    setTargetTrainerId('tr_salvatore');
    setSelectedCities(['Bologna']);
    setCityError(false);
    setLanguage('IT');
    setDateStart('2027-05-15');
    setDateEnd('2027-05-15');
    setSpotType(accountDogs.length > 0 ? 'with_dog' : 'auditor');
    if (accountDogs[0]) setSelectedDogId(accountDogs[0].id);
    setPrivateBudget(120);
  };

  const primaryCity = selectedCities[0] || '';
  const liveStats = getAggregatedStats(
    discipline,
    primaryCity,
    dateStart,
    privateBudget,
    language,
    targetTrainerId || undefined
  );

  const handleGroupSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedCities.length === 0) {
      setCityError(true);
      return;
    }
    submitStageDemand({
      discipline,
      targetTrainerId: targetTrainerId || undefined,
      cities: selectedCities,
      language,
      dateWindowStart: dateStart,
      dateWindowEnd: dateEnd,
      spotType,
      dogId: spotType === 'with_dog' ? selectedDogId : undefined,
      privateMaxBudgetEur: privateBudget,
    });
  };

  const handleIndividualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitIndividualRequest({
      serviceIt: indService,
      serviceEn: indService,
      objectiveIt: indObjective,
      objectiveEn: indObjective,
      dogId: accountDogs[0]?.id,
      city: indCity,
      maxDistanceKm: indDistance,
      dateWindow: indDateWindow,
      language,
      privateSpendRange: indSpendRange,
      targetTrainerId: indTrainerId,
    });
  };

  const myDemands = state.stageDemands.filter(
    (d) => d.requesterId === activeAccount.id
  );
  const myIndRequests = state.individualRequests.filter(
    (r) => r.requesterId === activeAccount.id
  );

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-10 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <p className="kynexa-eyebrow text-[#BD431A]">
            {isIt ? 'Domanda territoriale attiva' : 'Active territorial demand'}
          </p>
          <h1 className="kynexa-h2 text-[#171D26]">{t.nav.publishRequest}</h1>
          <p className="text-base text-[#485361] max-w-2xl">
            {isIt
              ? 'Parti da una domanda concreta: unisci richieste compatibili per uno stage nella tua città oppure chiedi un esperto per un incarico individuale.'
              : 'Start from concrete local demand: combine compatible requests for a workshop in your city or request a 1-on-1 specialist.'}
          </p>
        </div>

        <button
          type="button"
          onClick={fillAnakinCase}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-[12px] bg-[#FF6B35] text-[#171D26] hover:bg-[#E65320] text-xs font-bold cursor-pointer min-h-[44px] self-start md:self-auto shadow-sm transition-colors"
        >
          <Sparkles className="w-3.5 h-3.5 text-[#171D26]" aria-hidden="true" />
          <span>
            {isIt
              ? 'Precompila scenario demo: Anakin (Bologna · 15 mag 2027)'
              : 'Load demo scenario: Anakin (Bologna · May 15, 2027)'}
          </span>
        </button>
      </div>

      {/* Mode Switcher */}
      <div className="inline-flex flex-wrap bg-white border border-[#CDD2D9] rounded-[12px] p-1 gap-1 shadow-xs">
        <button
          type="button"
          onClick={() => setMode('group')}
          className={`px-5 py-2 rounded-[10px] text-xs sm:text-sm font-semibold cursor-pointer min-h-[42px] transition-colors ${
            mode === 'group'
              ? 'bg-[#171D26] text-[#F8F8F4] dark-focus-surface'
              : 'text-[#343D49] hover:bg-[#E8EBEF]'
          }`}
        >
          {isIt ? 'Richiedi stage di gruppo' : 'Request group workshop'}
        </button>
        <button
          type="button"
          onClick={() => setMode('individual')}
          className={`px-5 py-2 rounded-[10px] text-xs sm:text-sm font-semibold cursor-pointer min-h-[42px] transition-colors ${
            mode === 'individual'
              ? 'bg-[#171D26] text-[#F8F8F4] dark-focus-surface'
              : 'text-[#343D49] hover:bg-[#E8EBEF]'
          }`}
        >
          {isIt ? 'Chiedi esperto nella tua città' : 'Request expert in your city'}
        </button>
      </div>

      {mode === 'group' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Guided Group Demand Form */}
          <form
            onSubmit={handleGroupSubmit}
            className="lg:col-span-7 kynexa-card-light p-6 sm:p-8 space-y-6"
          >
            <div className="flex items-center justify-between gap-2 pb-4 border-b border-[#E8EBEF]">
              <div>
                <p className="kynexa-eyebrow text-[#BD431A]">
                  {isIt ? 'Passo 1 · 2 · 3' : 'Step 1 · 2 · 3'}
                </p>
                <h2 className="text-xl font-display font-bold text-[#171D26] mt-1">
                  {isIt
                    ? 'Nuova richiesta di stage territoriale'
                    : 'New local workshop demand'}
                </h2>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="req-disc"
                  className="block text-xs font-semibold text-[#171D26] mb-1.5"
                >
                  {t.home.searchDiscipline}
                </label>
                <select
                  id="req-disc"
                  value={discipline}
                  onChange={(e) => setDiscipline(e.target.value)}
                  className="w-full h-11 px-3 rounded-[8px] border border-[#626D7B] text-sm bg-white text-[#171D26]"
                >
                  <option value="Mantrailing">Mantrailing</option>
                  <option value="Nosework">Nosework</option>
                  <option value="Urban Dog">Urban Dog</option>
                  <option value="Obedience">Obedience</option>
                  <option value="Puppy Class">Puppy Class</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="req-trainer"
                  className="block text-xs font-semibold text-[#171D26] mb-1.5"
                >
                  {isIt ? 'Docente desiderato (facoltativo)' : 'Preferred trainer (optional)'}
                </label>
                <select
                  id="req-trainer"
                  value={targetTrainerId}
                  onChange={(e) => setTargetTrainerId(e.target.value)}
                  className="w-full h-11 px-3 rounded-[8px] border border-[#626D7B] text-sm bg-white text-[#171D26]"
                >
                  <option value="">
                    {isIt ? 'Aperto a docenti verificati' : 'Open to verified trainers'}
                  </option>
                  {state.trainers.map((tr) => (
                    <option key={tr.id} value={tr.id}>
                      {tr.name} ({tr.city})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <span className="block text-xs font-semibold text-[#171D26] mb-2">
                {isIt
                  ? 'Città raggiungibili (puoi includere aree vicine, es. Reggio Emilia)'
                  : 'Reachable cities (include nearby cities)'}
              </span>
              <div className="flex flex-wrap gap-2">
                {Array.from(new Set([...AVAILABLE_CITIES, ...selectedCities])).map((c) => {
                  const active = selectedCities.includes(c);
                  return (
                    <button
                      key={c}
                      type="button"
                      onClick={() => toggleCity(c)}
                      className={`px-3.5 py-2 rounded-[10px] text-xs font-semibold border cursor-pointer min-h-[40px] transition-colors ${
                        active
                          ? 'bg-[#171D26] text-[#F8F8F4] border-[#171D26] dark-focus-surface'
                          : 'bg-[#F8F8F4] text-[#343D49] border-[#CDD2D9] hover:bg-[#E8EBEF]'
                      }`}
                    >
                      {c}
                    </button>
                  );
                })}
              </div>
              {cityError && (
                <p className="text-xs font-semibold text-[#B91C1C] mt-1.5" role="alert">
                  {isIt
                    ? 'Seleziona almeno una città prima di inviare la richiesta.'
                    : 'Please select at least one city before submitting.'}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label
                  htmlFor="req-date-start"
                  className="block text-xs font-semibold text-[#171D26] mb-1.5"
                >
                  {isIt ? 'Data disponibile (dal)' : 'Available from'}
                </label>
                <input
                  id="req-date-start"
                  type="date"
                  required
                  value={dateStart}
                  onChange={(e) => {
                    setDateStart(e.target.value);
                    if (e.target.value > dateEnd) setDateEnd(e.target.value);
                  }}
                  className="w-full h-11 px-3 rounded-[8px] border border-[#626D7B] text-sm bg-white text-[#171D26] tabular-nums"
                />
              </div>
              <div>
                <label
                  htmlFor="req-date-end"
                  className="block text-xs font-semibold text-[#171D26] mb-1.5"
                >
                  {isIt ? 'Fino al' : 'Until'}
                </label>
                <input
                  id="req-date-end"
                  type="date"
                  required
                  value={dateEnd}
                  onChange={(e) => setDateEnd(e.target.value)}
                  className="w-full h-11 px-3 rounded-[8px] border border-[#626D7B] text-sm bg-white text-[#171D26] tabular-nums"
                />
              </div>
              <div>
                <label
                  htmlFor="req-lang"
                  className="block text-xs font-semibold text-[#171D26] mb-1.5"
                >
                  {t.home.searchLanguage}
                </label>
                <select
                  id="req-lang"
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  className="w-full h-11 px-3 rounded-[8px] border border-[#626D7B] text-sm bg-white text-[#171D26]"
                >
                  <option value="IT">Italiano (IT)</option>
                  <option value="EN">English (EN)</option>
                  <option value="FR">Français (FR)</option>
                </select>
              </div>
            </div>

            {/* Spot Type & Dog Selector */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-[#E8EBEF]">
              <div>
                <span className="block text-xs font-semibold text-[#171D26] mb-2">
                  {isIt ? 'Tipo di partecipazione' : 'Participation type'}
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={accountDogs.length === 0}
                    onClick={() => setSpotType('with_dog')}
                    className={`px-3 py-2.5 rounded-[12px] text-xs font-semibold border cursor-pointer min-h-[44px] disabled:opacity-45 disabled:cursor-not-allowed transition-colors ${
                      spotType === 'with_dog'
                        ? 'bg-[#171D26] text-[#F8F8F4] border-[#171D26] dark-focus-surface'
                        : 'bg-[#F8F8F4] text-[#343D49] border-[#CDD2D9] hover:bg-[#E8EBEF]'
                    }`}
                  >
                    {t.common.withDog}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSpotType('auditor')}
                    className={`px-3 py-2.5 rounded-[12px] text-xs font-semibold border cursor-pointer min-h-[44px] transition-colors ${
                      spotType === 'auditor'
                        ? 'bg-[#171D26] text-[#F8F8F4] border-[#171D26] dark-focus-surface'
                        : 'bg-[#F8F8F4] text-[#343D49] border-[#CDD2D9] hover:bg-[#E8EBEF]'
                    }`}
                  >
                    {t.common.auditor}
                  </button>
                </div>
                {accountDogs.length === 0 && (
                  <p className="text-[11px] text-[#485361] mt-1.5">
                    {isIt
                      ? 'Senza un cane registrato partecipi automaticamente da uditore.'
                      : 'Without a registered dog you automatically join as an auditor.'}
                  </p>
                )}
              </div>

              {spotType === 'with_dog' && accountDogs.length > 0 && (
                <div>
                  <label
                    htmlFor="req-dog"
                    className="block text-xs font-semibold text-[#171D26] mb-1.5"
                  >
                    {isIt ? 'Cane partecipante' : 'Participating dog'}
                  </label>
                  <select
                    id="req-dog"
                    value={selectedDogId}
                    onChange={(e) => setSelectedDogId(e.target.value)}
                    className="w-full h-11 px-3 rounded-[8px] border border-[#626D7B] text-sm bg-white text-[#171D26]"
                  >
                    {accountDogs.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name} ({isIt ? d.breedIt : d.breedEn})
                      </option>
                    ))}
                  </select>
                  <p className="text-[11px] text-[#485361] mt-1.5">
                    {isIt
                      ? 'Condivide solo esperienza e disponibilità; diario privato escluso.'
                      : 'Shares only experience & availability; private diary stays excluded.'}
                  </p>
                </div>
              )}
            </div>

            {/* Private Budget */}
            <div className="bg-[#E8EBEF] border border-[#CDD2D9] rounded-2xl p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="req-budget"
                  className="text-xs font-bold text-[#171D26] flex items-center gap-1.5"
                >
                  <Lock className="w-3.5 h-3.5 text-[#963818]" aria-hidden="true" />
                  <span>
                    {isIt
                      ? 'Budget massimo privato (€)'
                      : 'Private maximum budget (€)'}
                  </span>
                </label>
                <span className="text-lg font-extrabold text-[#963818] tabular-nums">
                  {privateBudget} €
                </span>
              </div>
              <input
                id="req-budget"
                type="range"
                min={50}
                max={220}
                step={5}
                value={privateBudget}
                onChange={(e) => setPrivateBudget(Number(e.target.value))}
                className="w-full mt-2 accent-[#963818]"
              />
              <p className="text-xs text-[#343D49] mt-1.5">{t.common.privateNotice}</p>
            </div>

            <button
              type="submit"
              className="w-full px-6 py-3.5 rounded-[12px] bg-[#FF6B35] hover:bg-[#E65320] text-[#171D26] text-sm font-bold cursor-pointer min-h-[48px] transition-colors"
            >
              {isIt ? 'Pubblica richiesta attiva (60 gg)' : 'Submit active demand (60 days)'}
            </button>
          </form>

          {/* Live Compatibility Preview */}
          <aside className="lg:col-span-5 space-y-5">
            <div className="bg-[#171D26] text-[#F8F8F4] border border-[#343D49] rounded-2xl p-6 space-y-4 dark-focus-surface">
              <p className="kynexa-eyebrow text-[#FF6B35]">
                {isIt ? 'Stima compatibilità in tempo reale' : 'Live compatibility preview'}
              </p>
              <h3 className="text-xl font-display font-bold text-[#F8F8F4]">
                {discipline} ·{' '}
                {primaryCity || (isIt ? 'Seleziona città' : 'Select city')}
              </h3>
              <p className="text-xs text-[#D9DEE5] leading-relaxed">
                {isIt
                  ? 'Cambiando città, data o budget massimo, il conteggio aggregato si aggiorna subito senza esporre dati individuali.'
                  : 'Changing city, date, or max budget updates the aggregated match count without exposing individual data.'}
              </p>

              <dl className="mt-4 space-y-3 border-t border-[#343D49] pt-4">
                <div className="flex items-center justify-between text-sm">
                  <dt className="text-[#D9DEE5]">
                    {isIt ? 'Interessati nell’area' : 'Interested in area'}
                  </dt>
                  <dd className="font-bold text-[#F8F8F4] tabular-nums">
                    {liveStats.visibleToTrainer && liveStats.totalInterested !== null
                      ? liveStats.totalInterested
                      : isIt
                      ? `Sotto soglia (< ${ANONYMIZATION_MIN_THRESHOLD})`
                      : `Below threshold (< ${ANONYMIZATION_MIN_THRESHOLD})`}
                  </dd>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <dt className="text-[#D9DEE5]">
                    {isIt
                      ? `Compatibili con la data (${formatLocalDate(dateStart, state.language)})`
                      : `Compatible with date (${formatLocalDate(dateStart, state.language)})`}
                  </dt>
                  <dd className="font-bold text-[#F8F8F4] tabular-nums">
                    {liveStats.dateSegmentVisible && liveStats.dateCompatible !== null
                      ? liveStats.dateCompatible
                      : isIt
                      ? `Sotto soglia (< ${ANONYMIZATION_MIN_THRESHOLD})`
                      : `Below threshold (< ${ANONYMIZATION_MIN_THRESHOLD})`}
                  </dd>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <dt className="text-[#D9DEE5]">
                    {isIt
                      ? `Accettano almeno ${privateBudget} €`
                      : `Accept at least €${privateBudget}`}
                  </dt>
                  <dd className="font-bold text-[#D5E86C] tabular-nums">
                    {liveStats.priceSegmentVisible &&
                    liveStats.priceAndDateCompatible !== null
                      ? liveStats.priceAndDateCompatible
                      : isIt
                      ? `Sotto soglia (< ${ANONYMIZATION_MIN_THRESHOLD})`
                      : `Below threshold (< ${ANONYMIZATION_MIN_THRESHOLD})`}
                  </dd>
                </div>
              </dl>

              <div className="mt-4 pt-4 border-t border-[#343D49] text-xs text-[#D9DEE5] leading-relaxed">
                {liveStats.visibleToTrainer
                  ? isIt
                    ? 'Soglia minima di visibilità docenti (5+) superata: il professionista vede il numero aggregato e può proporre date e sede.'
                    : 'Minimum visibility threshold (5+) met: authorized trainers see the aggregated count and can propose terms.'
                  : isIt
                  ? 'Sotto la soglia minima di 5: la richiesta resta attiva per 60 giorni e verrà aggregata all’arrivo di altri interessati.'
                  : 'Below the 5-person minimum: demand stays active for 60 days until additional compatible requests arrive.'}
              </div>
            </div>

            {/* Active demands of current user */}
            <div className="kynexa-card-light p-6 space-y-3">
              <h3 className="text-base font-display font-bold text-[#171D26]">
                {isIt ? 'Le tue richieste stage attive' : 'Your active workshop demands'} (
                {myDemands.length})
              </h3>
              {myDemands.length === 0 ? (
                <p className="text-xs text-[#485361]">
                  {isIt
                    ? 'Nessuna richiesta stage inviata da questo account. Compila il modulo a fianco per iniziare.'
                    : 'No workshop demands submitted from this account yet. Use the form to create one.'}
                </p>
              ) : (
                <div className="space-y-3">
                  {myDemands.map((d) => (
                    <div
                      key={d.id}
                      className="p-3.5 rounded-2xl border border-[#CDD2D9] bg-[#F8F8F4] space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-bold text-[#171D26]">
                            {d.discipline} · {d.cities.join(', ')}
                          </p>
                          <p className="text-xs text-[#485361] tabular-nums">
                            {d.dateWindowEnd && d.dateWindowEnd !== d.dateWindowStart
                              ? `${formatLocalDate(d.dateWindowStart, state.language)} – ${formatLocalDate(
                                  d.dateWindowEnd,
                                  state.language
                                )}`
                              : formatLocalDate(d.dateWindowStart, state.language)}{' '}
                            ·{' '}
                            {d.spotType === 'with_dog'
                              ? `${t.common.withDog} (${d.dogName || ''})`
                              : t.common.auditor}{' '}
                            · {isIt ? 'Max privato' : 'Private max'} {d.privateMaxBudgetEur} €
                          </p>
                        </div>
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-[4px] bg-[#E8EBEF] text-[#171D26] border border-[#CDD2D9]">
                          {t.statuses[d.status]}
                        </span>
                      </div>
                      {d.status === 'fulfilled' ? (
                        <p className="text-[11px] text-[#166534] font-semibold pt-1">
                          {isIt
                            ? 'Soddisfatta da una tua adesione confermata.'
                            : 'Fulfilled by your confirmed participation.'}
                        </p>
                      ) : d.status !== 'withdrawn' ? (
                        <div className="flex items-center gap-2 pt-1">
                          {d.status === 'active' ? (
                            <button
                              type="button"
                              onClick={() => updateDemandStatus(d.id, 'paused')}
                              className="inline-flex items-center gap-1 text-xs font-medium text-[#343D49] hover:text-[#171D26] cursor-pointer py-1 min-h-[36px]"
                            >
                              <PauseCircle className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>{isIt ? 'Metti in pausa' : 'Pause'}</span>
                            </button>
                          ) : d.status === 'paused' ? (
                            <button
                              type="button"
                              onClick={() => updateDemandStatus(d.id, 'active')}
                              className="inline-flex items-center gap-1 text-xs font-medium text-[#BD431A] hover:underline cursor-pointer py-1 min-h-[36px]"
                            >
                              <PlayCircle className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>{isIt ? 'Riattiva' : 'Reactivate'}</span>
                            </button>
                          ) : null}
                          <button
                            type="button"
                            onClick={() => updateDemandStatus(d.id, 'withdrawn')}
                            className="inline-flex items-center gap-1 text-xs font-medium text-[#B91C1C] hover:underline cursor-pointer py-1 ml-2 min-h-[36px]"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{t.common.withdraw}</span>
                          </button>
                        </div>
                      ) : null}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </aside>
        </div>
      ) : (
        /* Individual Expert Request Form & List */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <form
            onSubmit={handleIndividualSubmit}
            className="lg:col-span-7 kynexa-card-light p-6 sm:p-8 space-y-5"
          >
            <h2 className="text-xl font-display font-bold text-[#171D26]">
              {isIt
                ? 'Richiesta individuale — esperto nella tua città'
                : 'Individual request — specialist in your city'}
            </h2>
            <p className="text-xs text-[#485361] leading-relaxed">
              {isIt
                ? 'Il professionista riceve solo una sintesi anonima senza recapiti. Se non è disponibile, può proporti un collega solo previa tua autorizzazione esplicita.'
                : 'The specialist sees only an anonymized summary without contact details. Referrals to colleagues require your explicit consent.'}
            </p>

            <div>
              <label
                htmlFor="ind-trainer"
                className="block text-xs font-semibold text-[#171D26] mb-1.5"
              >
                {isIt ? 'Professionista destinatario' : 'Target specialist'}
              </label>
              <select
                id="ind-trainer"
                value={indTrainerId}
                onChange={(e) => setIndTrainerId(e.target.value)}
                className="w-full h-11 px-3 rounded-[8px] border border-[#626D7B] text-sm bg-white text-[#171D26]"
              >
                {state.trainers.map((tr) => (
                  <option key={tr.id} value={tr.id}>
                    {tr.name} — {tr.city} ({tr.disciplines.join(', ')})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="ind-service"
                className="block text-xs font-semibold text-[#171D26] mb-1.5"
              >
                {isIt ? 'Servizio richiesto' : 'Requested service'}
              </label>
              <input
                id="ind-service"
                type="text"
                value={indService}
                onChange={(e) => setIndService(e.target.value)}
                required
                className="w-full h-11 px-3 rounded-[8px] border border-[#626D7B] text-sm bg-white text-[#171D26]"
              />
            </div>

            <div>
              <label
                htmlFor="ind-obj"
                className="block text-xs font-semibold text-[#171D26] mb-1.5"
              >
                {isIt ? 'Obiettivo e contesto' : 'Goal & context'}
              </label>
              <textarea
                id="ind-obj"
                rows={3}
                value={indObjective}
                onChange={(e) => setIndObjective(e.target.value)}
                required
                className="w-full p-3 rounded-[8px] border border-[#626D7B] text-sm bg-white text-[#171D26]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label
                  htmlFor="ind-city"
                  className="block text-xs font-semibold text-[#171D26] mb-1.5"
                >
                  {isIt ? 'Città' : 'City'}
                </label>
                <input
                  id="ind-city"
                  type="text"
                  value={indCity}
                  onChange={(e) => setIndCity(e.target.value)}
                  className="w-full h-11 px-3 rounded-[8px] border border-[#626D7B] text-sm bg-white text-[#171D26]"
                />
              </div>
              <div>
                <label
                  htmlFor="ind-dist"
                  className="block text-xs font-semibold text-[#171D26] mb-1.5"
                >
                  {isIt ? 'Raggio max (km)' : 'Max distance (km)'}
                </label>
                <input
                  id="ind-dist"
                  type="number"
                  value={indDistance}
                  onChange={(e) => setIndDistance(Number(e.target.value))}
                  className="w-full h-11 px-3 rounded-[8px] border border-[#626D7B] text-sm bg-white text-[#171D26] tabular-nums"
                />
              </div>
              <div>
                <label
                  htmlFor="ind-spend"
                  className="block text-xs font-semibold text-[#171D26] mb-1.5"
                >
                  {isIt ? 'Fascia di spesa privata' : 'Private budget range'}
                </label>
                <input
                  id="ind-spend"
                  type="text"
                  value={indSpendRange}
                  onChange={(e) => setIndSpendRange(e.target.value)}
                  className="w-full h-11 px-3 rounded-[8px] border border-[#626D7B] text-sm bg-white text-[#171D26]"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full px-6 py-3.5 rounded-[12px] bg-[#171D26] hover:bg-[#252D38] text-[#F8F8F4] text-sm font-bold cursor-pointer min-h-[48px] dark-focus-surface transition-colors"
            >
              {isIt ? 'Invia richiesta individuale' : 'Send individual request'}
            </button>
          </form>

          <aside className="lg:col-span-5 kynexa-card-light p-6 space-y-4">
            <h3 className="text-base font-display font-bold text-[#171D26]">
              {isIt ? 'Le tue richieste individuali' : 'Your individual requests'} (
              {myIndRequests.length})
            </h3>
            {myIndRequests.map((req) => (
              <div
                key={req.id}
                className="p-4 rounded-2xl border border-[#CDD2D9] bg-[#F8F8F4] space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-[#171D26]">
                      {isIt ? req.serviceIt : req.serviceEn}
                    </p>
                    <p className="text-xs text-[#485361]">
                      {req.city} · {req.dateWindow} ·{' '}
                      {req.dogName ? `${req.dogName} · ` : ''}
                      {t.statuses[req.status]}
                    </p>
                  </div>
                  {req.status === 'open' && (
                    <button
                      type="button"
                      onClick={() => updateIndividualRequestStatus(req.id, 'withdrawn')}
                      className="text-xs font-semibold text-[#B91C1C] hover:underline cursor-pointer"
                    >
                      {t.common.withdraw}
                    </button>
                  )}
                </div>

                {/* Colleague Referrals awaiting Client Consent */}
                {req.referrals.map((ref) => (
                  <div
                    key={ref.id}
                    className="p-3.5 rounded-xl bg-white border border-[#FF6B35] space-y-2"
                  >
                    <p className="text-xs font-bold text-[#BD431A] flex items-center gap-1.5">
                      <UserCheck className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>
                        {isIt
                          ? `Proposta di rinvio a ${ref.toColleagueName} (${ref.toColleagueCity})`
                          : `Referral proposed to ${ref.toColleagueName} (${ref.toColleagueCity})`}
                      </span>
                    </p>
                    <p className="text-xs text-[#343D49]">
                      {isIt ? ref.reasonIt : ref.reasonEn}
                    </p>
                    <p className="text-[11px] text-[#485361]">
                      {isIt ? ref.financialDisclosureIt : ref.financialDisclosureEn}
                    </p>
                    {ref.clientConsent === 'pending' ? (
                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() =>
                            respondClientReferralConsent(req.id, ref.id, 'authorized')
                          }
                          className="px-4 py-2 rounded-[12px] bg-[#FF6B35] hover:bg-[#E65320] text-[#171D26] text-xs font-bold cursor-pointer min-h-[38px] transition-colors"
                        >
                          {isIt ? 'Autorizza rinvio' : 'Authorize referral'}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            respondClientReferralConsent(req.id, ref.id, 'declined')
                          }
                          className="px-4 py-2 rounded-[12px] border border-[#626D7B] bg-white hover:bg-[#E8EBEF] text-[#171D26] text-xs font-semibold cursor-pointer min-h-[38px] transition-colors"
                        >
                          {t.common.decline}
                        </button>
                      </div>
                    ) : (
                      <p className="text-xs font-semibold text-[#171D26]">
                        {isIt ? 'Consenso:' : 'Consent:'}{' '}
                        {t.statuses[ref.clientConsent]} ·{' '}
                        {isIt ? 'Risposta collega:' : 'Colleague response:'}{' '}
                        {t.statuses[ref.colleagueResponse]}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            ))}

            <button
              type="button"
              onClick={() => navigate('events')}
              className="w-full px-5 py-3 rounded-[12px] border border-[#626D7B] bg-white hover:bg-[#E8EBEF] text-xs font-semibold text-[#171D26] cursor-pointer min-h-[44px] transition-colors"
            >
              {isIt ? 'Vai agli eventi e proposte' : 'Go to events & proposals'}
            </button>
          </aside>
        </div>
      )}
    </div>
  );
};
