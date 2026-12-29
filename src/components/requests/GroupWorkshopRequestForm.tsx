import React, {useEffect, useState} from 'react';
import {CheckCircle2, Lock} from 'lucide-react';
import {useKynexa} from '../../context/KynexaContext';
import {copy} from '../../i18n/translations';
import {SpotType} from '../../types/kynexa';
import {addDaysToIsoDate, formatLocalDate, getCurrentIsoDate} from '../../utils/dateUtils';
import {
  ANONYMIZATION_MIN_THRESHOLD,
  normalizeLanguageKey,
  resolveTargetCityForPrefill,
} from '../../utils/matchingUtils';

const AVAILABLE_CITIES = [
  'Bologna',
  'Modena',
  'Reggio Emilia',
  'Parma',
  'Parigi',
  'Chicago',
];

export interface GroupWorkshopRequestFormProps {
  demoTriggerCount?: number;
  onSubmitted?: () => void;
  onPreviewUpdate?: (preview: {
    discipline: string;
    primaryCity: string;
    dateStart: string;
    privateBudget: number;
    language: string;
    targetTrainerId?: string;
    liveStats: ReturnType<ReturnType<typeof useKynexa>['getAggregatedStats']>;
  }) => void;
}

export const GroupWorkshopRequestForm: React.FC<GroupWorkshopRequestFormProps> = ({
  demoTriggerCount = 0,
  onSubmitted,
  onPreviewUpdate,
}) => {
  const {state, nav, activeAccount, navigate, submitStageDemand, getAggregatedStats} =
    useKynexa();
  const t = copy[state.language];
  const isIt = state.language === 'it';
  const defaultFutureDate = addDaysToIsoDate(getCurrentIsoDate(), 30);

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
  const [submittedOk, setSubmittedOk] = useState(false);

  useEffect(() => {
    if (!nav.prefilledFilters) return;
    if (
      nav.prefilledFilters.discipline &&
      nav.prefilledFilters.discipline !== 'Tutte'
    ) {
      setDiscipline(nav.prefilledFilters.discipline);
    }
    setTargetTrainerId(nav.prefilledFilters.targetTrainerId || '');
    const nextCity = resolveTargetCityForPrefill(
      nav.prefilledFilters.city,
      nav.prefilledFilters.city ? [nav.prefilledFilters.city] : [],
      activeAccount.city
    );
    setSelectedCities(nextCity ? [nextCity] : []);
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
  }, [nav.prefilledFilters, activeAccount.city]);

  useEffect(() => {
    if (demoTriggerCount > 0) {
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
      setSubmittedOk(false);
    }
  }, [demoTriggerCount]);

  useEffect(() => {
    if (accountDogs.length === 0) {
      setSpotType('auditor');
      setSelectedDogId('');
    } else if (
      !selectedDogId ||
      !accountDogs.some((d) => d.id === selectedDogId)
    ) {
      setSelectedDogId(accountDogs[0].id);
    }
  }, [activeAccount.id, accountDogs.length]);

  const primaryCity = selectedCities[0] || '';
  const liveStats = getAggregatedStats(
    discipline,
    primaryCity,
    dateStart,
    privateBudget,
    language,
    targetTrainerId || undefined
  );

  useEffect(() => {
    onPreviewUpdate?.({
      discipline,
      primaryCity,
      dateStart,
      privateBudget,
      language,
      targetTrainerId: targetTrainerId || undefined,
      liveStats,
    });
  }, [
    discipline,
    primaryCity,
    dateStart,
    privateBudget,
    language,
    targetTrainerId,
    liveStats.visibleToTrainer,
    liveStats.totalInterested,
    liveStats.dateCompatible,
    liveStats.priceAndDateCompatible,
  ]);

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

  const handleSubmit = (e: React.FormEvent) => {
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
    setSubmittedOk(true);
    onSubmitted?.();
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="kynexa-card-light p-6 sm:p-8 space-y-6"
    >
      <div className="pb-4 border-b border-[#E8EBEF]">
        <p className="kynexa-eyebrow text-[#BD431A]">
          {isIt ? 'Attività collettiva' : 'Collective activity'}
        </p>
        <h2 className="text-xl font-display font-bold text-[#171D26] mt-1">
          {isIt
            ? 'Richiedi uno stage o incontro di gruppo'
            : 'Request a group workshop or session'}
        </h2>
        <p className="text-xs text-[#485361] mt-1 leading-relaxed">
          {isIt
            ? 'La richiesta resta anonima e viene aggregata solo quando raggiunge la soglia minima di visibilità.'
            : 'Your demand stays anonymous and is aggregated only once the minimum visibility threshold is met.'}
        </p>
      </div>

      {submittedOk && (
        <div
          role="status"
          className="p-3.5 rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] text-xs font-semibold text-[#166534] flex items-start justify-between gap-3"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>
              {isIt
                ? 'Richiesta collettiva pubblicata! Puoi gestirla in Le mie richieste.'
                : 'Group demand submitted! Manage it in My requests.'}
            </span>
          </div>
          <button
            type="button"
            onClick={() =>
              navigate('my_requests', undefined, {personalSection: 'group'})
            }
            className="underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isIt ? 'Le mie richieste' : 'My requests'}
          </button>
        </div>
      )}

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
            {isIt
              ? 'Docente desiderato (facoltativo)'
              : 'Preferred trainer (optional)'}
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
            ? 'Città raggiungibili (puoi includere aree vicine)'
            : 'Reachable cities (include nearby areas)'}
        </span>
        <div className="flex flex-wrap gap-2">
          {Array.from(new Set([...AVAILABLE_CITIES, ...selectedCities])).map(
            (c) => {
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
            }
          )}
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
        className="w-full px-6 py-3.5 rounded-[12px] bg-[#FF6B35] hover:bg-[#E65320] active:bg-[#963818] active:text-[#FFFFFF] text-[#171D26] text-sm font-bold cursor-pointer min-h-[48px] transition-colors"
      >
        {isIt
          ? 'Pubblica richiesta collettiva (60 gg)'
          : 'Submit collective demand (60 days)'}
      </button>

      {/* Inline quick summary on mobile for transparency */}
      <p className="lg:hidden text-xs text-[#485361] tabular-nums">
        {liveStats.visibleToTrainer && liveStats.totalInterested !== null
          ? isIt
            ? `${liveStats.totalInterested} interessati nell’area per ${formatLocalDate(dateStart, state.language)}.`
            : `${liveStats.totalInterested} interested in area for ${formatLocalDate(dateStart, state.language)}.`
          : isIt
          ? `Al momento sotto la soglia minima (${ANONYMIZATION_MIN_THRESHOLD}).`
          : `Currently below minimum threshold (${ANONYMIZATION_MIN_THRESHOLD}).`}
      </p>
    </form>
  );
};
