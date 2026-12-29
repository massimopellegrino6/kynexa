import React, {useEffect, useState} from 'react';
import {CheckCircle2, Lock} from 'lucide-react';
import {useKynexa} from '../../context/KynexaContext';
import {
  normalizeLanguageKey,
  resolveTargetCityForPrefill,
} from '../../utils/matchingUtils';

export interface IndividualServiceRequestFormProps {
  onSubmitted?: () => void;
}

export const IndividualServiceRequestForm: React.FC<
  IndividualServiceRequestFormProps
> = ({onSubmitted}) => {
  const {state, nav, activeAccount, navigate, submitIndividualRequest} = useKynexa();
  const isIt = state.language === 'it';

  const accountDogs = state.dogs.filter(
    (d) => (d.currentOwnerAccountId || d.ownerAccountId) === activeAccount.id && !d.archived
  );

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
    nav.prefilledFilters?.targetTrainerId || state.trainers[0]?.id || ''
  );
  const [selectedDogId, setSelectedDogId] = useState(accountDogs[0]?.id || '');
  const [language, setLanguage] = useState(
    nav.prefilledFilters?.language && nav.prefilledFilters.language !== 'Tutte'
      ? normalizeLanguageKey(nav.prefilledFilters.language)
      : state.language === 'it'
      ? 'IT'
      : 'EN'
  );
  const [submittedOk, setSubmittedOk] = useState(false);

  useEffect(() => {
    if (!nav.prefilledFilters) return;
    if (nav.prefilledFilters.targetTrainerId) {
      setIndTrainerId(nav.prefilledFilters.targetTrainerId);
    }
    const nextCity = resolveTargetCityForPrefill(
      nav.prefilledFilters.city,
      nav.prefilledFilters.city ? [nav.prefilledFilters.city] : [],
      activeAccount.city
    );
    if (nextCity) {
      setIndCity(nextCity);
    }
    if (
      nav.prefilledFilters.language &&
      nav.prefilledFilters.language !== 'Tutte'
    ) {
      setLanguage(normalizeLanguageKey(nav.prefilledFilters.language));
    }
  }, [nav.prefilledFilters, activeAccount.city]);

  useEffect(() => {
    if (accountDogs.length === 0) {
      setSelectedDogId('');
    } else if (
      !selectedDogId ||
      !accountDogs.some((d) => d.id === selectedDogId)
    ) {
      setSelectedDogId(accountDogs[0].id);
    }
  }, [activeAccount.id, accountDogs.length]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitIndividualRequest({
      serviceIt: indService,
      serviceEn: indService,
      objectiveIt: indObjective,
      objectiveEn: indObjective,
      dogId: selectedDogId || undefined,
      city: indCity,
      maxDistanceKm: indDistance,
      dateWindow: indDateWindow,
      language,
      privateSpendRange: indSpendRange,
      targetTrainerId: indTrainerId,
    });
    setSubmittedOk(true);
    onSubmitted?.();
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="kynexa-card-light p-6 sm:p-8 space-y-5"
    >
      <div className="pb-4 border-b border-[#E8EBEF]">
        <p className="kynexa-eyebrow text-[#BD431A]">
          {isIt ? 'Servizio individuale' : 'Individual service'}
        </p>
        <h2 className="text-xl font-display font-bold text-[#171D26] mt-1">
          {isIt
            ? 'Richiedi un servizio al professionista'
            : 'Request a 1-on-1 service'}
        </h2>
        <p className="text-xs text-[#485361] mt-1 leading-relaxed">
          {isIt
            ? 'Il professionista riceve solo una sintesi anonima senza recapiti. Eventuali segnalazioni a colleghi richiedono il tuo consenso esplicito.'
            : 'The specialist sees only an anonymized summary without contact details. Referrals to colleagues require your explicit consent.'}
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
                ? 'Richiesta individuale inviata! Puoi seguirla in Le mie richieste.'
                : 'Individual request submitted! Track it in My requests.'}
            </span>
          </div>
          <button
            type="button"
            onClick={() =>
              navigate('my_requests', undefined, {
                personalSection: 'individual',
              })
            }
            className="underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isIt ? 'Le mie richieste' : 'My requests'}
          </button>
        </div>
      )}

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

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label
            htmlFor="ind-window"
            className="block text-xs font-semibold text-[#171D26] mb-1.5"
          >
            {isIt ? 'Periodo indicativo' : 'Preferred timeframe'}
          </label>
          <input
            id="ind-window"
            type="text"
            value={indDateWindow}
            onChange={(e) => setIndDateWindow(e.target.value)}
            className="w-full h-11 px-3 rounded-[8px] border border-[#626D7B] text-sm bg-white text-[#171D26]"
          />
        </div>
        {accountDogs.length > 0 && (
          <div>
            <label
              htmlFor="ind-dog"
              className="block text-xs font-semibold text-[#171D26] mb-1.5"
            >
              {isIt ? 'Cane associato (facoltativo)' : 'Dog (optional)'}
            </label>
            <select
              id="ind-dog"
              value={selectedDogId}
              onChange={(e) => setSelectedDogId(e.target.value)}
              className="w-full h-11 px-3 rounded-[8px] border border-[#626D7B] text-sm bg-white text-[#171D26]"
            >
              <option value="">{isIt ? 'Nessun cane' : 'No dog'}</option>
              {accountDogs.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} ({isIt ? d.breedIt : d.breedEn})
                </option>
              ))}
            </select>
          </div>
        )}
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
            className="block text-xs font-semibold text-[#171D26] mb-1.5 flex items-center gap-1"
          >
            <Lock className="w-3 h-3 text-[#963818]" aria-hidden="true" />
            <span>{isIt ? 'Budget privato' : 'Private budget'}</span>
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
        className="w-full px-6 py-3.5 rounded-[12px] bg-[#FF6B35] hover:bg-[#E65320] active:bg-[#963818] active:text-[#FFFFFF] text-[#171D26] text-sm font-bold cursor-pointer min-h-[48px] transition-colors"
      >
        {isIt ? 'Invia richiesta di servizio' : 'Send service request'}
      </button>
    </form>
  );
};
