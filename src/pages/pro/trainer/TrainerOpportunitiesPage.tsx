import React, {useMemo, useState} from 'react';
import {Calendar, Lock, MapPin, Plus, X} from 'lucide-react';
import {TrainerWorkspaceGuard} from '../../../components/pro/ProfessionalWorkspaceGuard';
import {useKynexa} from '../../../context/KynexaContext';
import type {TrainerProfile} from '../../../types/kynexa';
import {formatLocalDate} from '../../../utils/dateUtils';
import {
  ANONYMIZATION_MIN_THRESHOLD,
  type AggregatedDemandCluster,
} from '../../../utils/matchingUtils';
import {
  getOpportunityFilterOptions,
  getTrainerOpportunities,
} from '../../../utils/professionalWorkspaceSelectors';

const TrainerOpportunitiesContent: React.FC<{trainer: TrainerProfile}> = ({
  trainer,
}) => {
  const {state, nav, getAggregatedStats, createStageProposal, navigate} =
    useKynexa();
  const isIt = state.language === 'it';

  const [discipline, setDiscipline] = useState(
    nav.prefilledFilters?.discipline || 'Tutte'
  );
  const [city, setCity] = useState(nav.prefilledFilters?.city || 'Tutte');
  const [language, setLanguage] = useState(
    nav.prefilledFilters?.language || 'Tutte'
  );
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [onlyVisible, setOnlyVisible] = useState(false);

  // Proposal creation drawer (never defaults to Bologna/Chicago or auto-simulation)
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [formDiscipline, setFormDiscipline] = useState(
    trainer.disciplines[0] || ''
  );
  const [formCity, setFormCity] = useState(trainer.city || '');
  const [formLanguage, setFormLanguage] = useState(
    trainer.languages[0]?.toUpperCase() || 'IT'
  );
  const [formVenue, setFormVenue] = useState('');
  const [formDate, setFormDate] = useState('');
  const [formDeadline, setFormDeadline] = useState('');
  const [formPrice, setFormPrice] = useState(120);
  const [formMin, setFormMin] = useState(6);
  const [formMaxDogs, setFormMaxDogs] = useState(10);
  const [formMaxAuditors, setFormMaxAuditors] = useState(4);
  const [formNotes, setFormNotes] = useState('');
  const [demoSimulate, setDemoSimulate] = useState(false);

  const allTrainerClusters = useMemo(
    () => getTrainerOpportunities(state.stageDemands, state.trainers, trainer.id),
    [state.stageDemands, state.trainers, trainer.id]
  );

  const options = useMemo(
    () => getOpportunityFilterOptions(allTrainerClusters),
    [allTrainerClusters]
  );

  const filteredClusters = useMemo(
    () =>
      getTrainerOpportunities(state.stageDemands, state.trainers, trainer.id, {
        discipline,
        city,
        language,
        dateFrom,
        dateTo,
        onlyVisibleThreshold: onlyVisible,
      }),
    [
      state.stageDemands,
      state.trainers,
      trainer.id,
      discipline,
      city,
      language,
      dateFrom,
      dateTo,
      onlyVisible,
    ]
  );

  const prefillFromCluster = (cluster: AggregatedDemandCluster) => {
    setFormDiscipline(cluster.discipline);
    setFormCity(cluster.city);
    setFormLanguage(cluster.language);
    setFormDate(cluster.representativeDate);
    setFormDeadline('');
    setFormVenue('');
    setFormNotes('');
    setDemoSimulate(false);
    setShowCreateForm(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formDiscipline.trim() || !formCity.trim() || !formDate || !formVenue.trim()) {
      return;
    }
    const deadlineIso = formDeadline || formDate;
    const res = createStageProposal({
      trainerId: trainer.id,
      discipline: formDiscipline.trim(),
      titleIt: `Stage ${formDiscipline.trim()} — ${formCity.trim()}`,
      titleEn: `${formDiscipline.trim()} Workshop — ${formCity.trim()}`,
      city: formCity.trim(),
      venue: formVenue.trim(),
      date: formDate,
      timeRange: '09:30 – 16:30',
      language: formLanguage.toUpperCase(),
      currency: 'EUR',
      price: formPrice,
      minParticipants: formMin,
      maxDogSpots: formMaxDogs,
      maxAuditorSpots: formMaxAuditors,
      deadline: deadlineIso,
      notesIt:
        formNotes.trim() ||
        `Proposta pubblicata su ${formCity.trim()}. Conferma al raggiungimento della soglia minima.`,
      notesEn:
        formNotes.trim() ||
        `Proposal published for ${formCity.trim()}. Confirmed once minimum threshold is met.`,
      simulateSevenCompatible: demoSimulate,
    });
    if (res.ok) {
      setShowCreateForm(false);
      navigate('trainer_events');
    }
  };

  const liveFormStats = useMemo(() => {
    if (!formDiscipline.trim() || !formCity.trim()) return null;
    return getAggregatedStats(
      formDiscipline.trim(),
      formCity.trim(),
      formDate,
      formPrice,
      formLanguage,
      trainer.id,
      undefined,
      false
    );
  }, [
    formDiscipline,
    formCity,
    formDate,
    formPrice,
    formLanguage,
    trainer.id,
    getAggregatedStats,
  ]);

  return (
    <div className="space-y-6">
      <header className="pb-5 border-b border-[#CDD2D9] flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="kynexa-eyebrow text-[#963818]">
            {isIt ? 'Domanda aggregata anonima' : 'Anonymous aggregated demand'}
          </p>
          <h1 className="text-2xl sm:text-3xl font-display font-bold text-[#171D26] tracking-tight mt-1">
            {isIt ? 'Opportunità locali' : 'Local opportunities'}
          </h1>
          <p className="text-xs sm:text-sm text-[#485361] mt-1 flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5 text-[#963818] shrink-0" aria-hidden="true" />
            <span>
              {isIt
                ? `Segmenti sotto le ${ANONYMIZATION_MIN_THRESHOLD} persone restano oscurati. Budget privati e recapiti non vengono mai mostrati.`
                : `Segments below ${ANONYMIZATION_MIN_THRESHOLD} people remain masked. Private budgets and contacts are never displayed.`}
            </span>
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowCreateForm((v) => !v)}
          className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-[12px] bg-[#FF6B35] hover:bg-[#E65320] active:bg-[#963818] active:text-[#FFFFFF] text-[#171D26] text-xs font-bold cursor-pointer min-h-[42px] shrink-0 transition-colors"
        >
          {showCreateForm ? (
            <>
              <X className="w-4 h-4" aria-hidden="true" />
              <span>{isIt ? 'Chiudi modulo' : 'Close form'}</span>
            </>
          ) : (
            <>
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>{isIt ? 'Nuova proposta' : 'New proposal'}</span>
            </>
          )}
        </button>
      </header>

      {/* Filters derived dynamically from live demand clusters */}
      <section className="kynexa-card-light p-4 sm:p-5 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div>
            <label
              htmlFor="opp-disc"
              className="block text-[11px] font-semibold text-[#343D49] mb-1"
            >
              {isIt ? 'Disciplina' : 'Discipline'}
            </label>
            <select
              id="opp-disc"
              value={discipline}
              onChange={(e) => setDiscipline(e.target.value)}
              className="w-full h-10 px-2.5 rounded-[8px] border border-[#626D7B] bg-white text-xs text-[#171D26]"
            >
              <option value="Tutte">{isIt ? 'Tutte' : 'All'}</option>
              {options.disciplines.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label
              htmlFor="opp-city"
              className="block text-[11px] font-semibold text-[#343D49] mb-1"
            >
              {isIt ? 'Località' : 'City'}
            </label>
            <select
              id="opp-city"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full h-10 px-2.5 rounded-[8px] border border-[#626D7B] bg-white text-xs text-[#171D26]"
            >
              <option value="Tutte">{isIt ? 'Tutte' : 'All'}</option>
              {options.cities.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label
              htmlFor="opp-lang"
              className="block text-[11px] font-semibold text-[#343D49] mb-1"
            >
              {isIt ? 'Lingua' : 'Language'}
            </label>
            <select
              id="opp-lang"
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="w-full h-10 px-2.5 rounded-[8px] border border-[#626D7B] bg-white text-xs text-[#171D26]"
            >
              <option value="Tutte">{isIt ? 'Tutte' : 'All'}</option>
              {options.languages.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label
              htmlFor="opp-from"
              className="block text-[11px] font-semibold text-[#343D49] mb-1"
            >
              {isIt ? 'Dal' : 'From'}
            </label>
            <input
              id="opp-from"
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="w-full h-10 px-2.5 rounded-[8px] border border-[#626D7B] bg-white text-xs text-[#171D26]"
            />
          </div>
          <div>
            <label
              htmlFor="opp-to"
              className="block text-[11px] font-semibold text-[#343D49] mb-1"
            >
              {isIt ? 'Al' : 'To'}
            </label>
            <input
              id="opp-to"
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="w-full h-10 px-2.5 rounded-[8px] border border-[#626D7B] bg-white text-xs text-[#171D26]"
            />
          </div>
        </div>

        <label className="inline-flex items-center gap-2 text-xs text-[#343D49] cursor-pointer">
          <input
            type="checkbox"
            checked={onlyVisible}
            onChange={(e) => setOnlyVisible(e.target.checked)}
            className="accent-[#171D26]"
          />
          <span>
            {isIt
              ? `Mostra solo opportunità sopra soglia (${ANONYMIZATION_MIN_THRESHOLD}+ interessati)`
              : `Show only opportunities above threshold (${ANONYMIZATION_MIN_THRESHOLD}+ interested)`}
          </span>
        </label>
      </section>

      {/* Contextual Proposal Creation Form */}
      {showCreateForm && (
        <form
          onSubmit={handleSubmit}
          className="kynexa-card-light p-5 sm:p-6 space-y-4 border-[#963818]"
        >
          <h2 className="text-base font-display font-bold text-[#171D26]">
            {isIt ? 'Crea una proposta di stage' : 'Create workshop proposal'}
          </h2>

          {liveFormStats && (
            <div className="p-3.5 rounded-xl bg-[#171D26] text-[#F8F8F4] text-xs flex flex-wrap items-center justify-between gap-3 dark-focus-surface">
              <span>
                {formDiscipline} · {formCity} ({formLanguage})
              </span>
              <span className="tabular-nums">
                {liveFormStats.visibleToTrainer &&
                liveFormStats.totalInterested !== null ? (
                  <>
                    <strong>{liveFormStats.totalInterested}</strong>{' '}
                    {isIt ? 'compatibili' : 'compatible'} ·{' '}
                    {isIt ? 'Data ok:' : 'Date ok:'}{' '}
                    <strong>
                      {liveFormStats.dateSegmentVisible &&
                      liveFormStats.dateCompatible !== null
                        ? liveFormStats.dateCompatible
                        : `<${ANONYMIZATION_MIN_THRESHOLD}`}
                    </strong>{' '}
                    · {isIt ? 'Budget ok:' : 'Price ok:'}{' '}
                    <strong className="text-[#D5E86C]">
                      {liveFormStats.priceSegmentVisible &&
                      liveFormStats.priceAndDateCompatible !== null
                        ? liveFormStats.priceAndDateCompatible
                        : `<${ANONYMIZATION_MIN_THRESHOLD}`}
                    </strong>
                  </>
                ) : (
                  <span className="text-[#D9DEE5]">
                    {isIt
                      ? `Segmento sotto soglia (<${ANONYMIZATION_MIN_THRESHOLD})`
                      : `Below privacy threshold (<${ANONYMIZATION_MIN_THRESHOLD})`}
                  </span>
                )}
              </span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#171D26] mb-1">
                {isIt ? 'Disciplina' : 'Discipline'}
              </label>
              <input
                type="text"
                required
                value={formDiscipline}
                onChange={(e) => setFormDiscipline(e.target.value)}
                className="w-full h-10 px-3 rounded-[8px] border border-[#626D7B] bg-white text-xs text-[#171D26]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#171D26] mb-1">
                {isIt ? 'Città' : 'City'}
              </label>
              <input
                type="text"
                required
                value={formCity}
                onChange={(e) => setFormCity(e.target.value)}
                className="w-full h-10 px-3 rounded-[8px] border border-[#626D7B] bg-white text-xs text-[#171D26]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#171D26] mb-1">
                {isIt ? 'Lingua' : 'Language'}
              </label>
              <input
                type="text"
                required
                value={formLanguage}
                onChange={(e) => setFormLanguage(e.target.value.toUpperCase())}
                className="w-full h-10 px-3 rounded-[8px] border border-[#626D7B] bg-white text-xs text-[#171D26]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#171D26] mb-1">
                {isIt ? 'Sede / Luogo' : 'Venue'}
              </label>
              <input
                type="text"
                required
                value={formVenue}
                onChange={(e) => setFormVenue(e.target.value)}
                placeholder={isIt ? 'Indirizzo o campo cinofilo' : 'Venue or field'}
                className="w-full h-10 px-3 rounded-[8px] border border-[#626D7B] bg-white text-xs text-[#171D26]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#171D26] mb-1">
                {isIt ? 'Data stage' : 'Workshop date'}
              </label>
              <input
                type="date"
                required
                value={formDate}
                onChange={(e) => setFormDate(e.target.value)}
                className="w-full h-10 px-3 rounded-[8px] border border-[#626D7B] bg-white text-xs text-[#171D26]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#171D26] mb-1">
                {isIt ? 'Scadenza adesioni' : 'Registration deadline'}
              </label>
              <input
                type="date"
                value={formDeadline}
                onChange={(e) => setFormDeadline(e.target.value)}
                className="w-full h-10 px-3 rounded-[8px] border border-[#626D7B] bg-white text-xs text-[#171D26]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#171D26] mb-1">
                {isIt ? 'Prezzo (€)' : 'Price (€)'}
              </label>
              <input
                type="number"
                min={0}
                value={formPrice}
                onChange={(e) => setFormPrice(Number(e.target.value))}
                className="w-full h-10 px-3 rounded-[8px] border border-[#626D7B] bg-white text-xs text-[#171D26] tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#171D26] mb-1">
                {isIt ? 'Minimo' : 'Min'}
              </label>
              <input
                type="number"
                min={1}
                value={formMin}
                onChange={(e) => setFormMin(Number(e.target.value))}
                className="w-full h-10 px-3 rounded-[8px] border border-[#626D7B] bg-white text-xs text-[#171D26] tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#171D26] mb-1">
                {isIt ? 'Max con cane' : 'Max dogs'}
              </label>
              <input
                type="number"
                min={0}
                value={formMaxDogs}
                onChange={(e) => setFormMaxDogs(Number(e.target.value))}
                className="w-full h-10 px-3 rounded-[8px] border border-[#626D7B] bg-white text-xs text-[#171D26] tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#171D26] mb-1">
                {isIt ? 'Max uditori' : 'Max auditors'}
              </label>
              <input
                type="number"
                min={0}
                value={formMaxAuditors}
                onChange={(e) => setFormMaxAuditors(Number(e.target.value))}
                className="w-full h-10 px-3 rounded-[8px] border border-[#626D7B] bg-white text-xs text-[#171D26] tabular-nums"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#171D26] mb-1">
              {isIt ? 'Note della proposta' : 'Proposal notes'}
            </label>
            <textarea
              rows={2}
              value={formNotes}
              onChange={(e) => setFormNotes(e.target.value)}
              className="w-full px-3 py-2 rounded-[8px] border border-[#626D7B] bg-white text-xs text-[#171D26]"
            />
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
            <label className="flex items-center gap-2 text-[11px] text-[#485361] cursor-pointer">
              <input
                type="checkbox"
                checked={demoSimulate}
                onChange={(e) => setDemoSimulate(e.target.checked)}
                className="accent-[#171D26]"
              />
              <span>
                {isIt
                  ? 'Solo modalità demo: aggiungi eventuali richieste simulate compatibili'
                  : 'Demo mode only: include compatible simulated requests'}
              </span>
            </label>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-[12px] bg-[#FF6B35] hover:bg-[#E65320] active:bg-[#963818] active:text-[#FFFFFF] text-[#171D26] text-xs font-bold cursor-pointer min-h-[42px] transition-colors shrink-0"
            >
              {isIt ? 'Pubblica proposta' : 'Publish proposal'}
            </button>
          </div>
        </form>
      )}

      {/* Dynamic Opportunities Grid */}
      {filteredClusters.length === 0 ? (
        <div className="kynexa-card-light p-8 text-center space-y-1">
          <p className="text-sm font-display font-bold text-[#171D26]">
            {isIt
              ? 'Nessuna opportunità compatibile con i filtri selezionati'
              : 'No opportunities match the selected filters'}
          </p>
          <p className="text-xs text-[#485361]">
            {isIt
              ? 'Prova ad ampliare località, disciplina o finestra temporale.'
              : 'Try broadening city, discipline, or date window.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredClusters.map((cluster) => (
            <article
              key={cluster.key}
              className={`rounded-2xl p-5 border flex flex-col justify-between gap-4 ${
                cluster.visibleToTrainer
                  ? 'bg-[#171D26] text-[#F8F8F4] border-[#FF6B35]/70 dark-focus-surface'
                  : 'bg-white text-[#171D26] border-[#CDD2D9]'
              }`}
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span
                    className={`font-bold ${
                      cluster.visibleToTrainer
                        ? 'text-[#D5E86C]'
                        : 'text-[#963818]'
                    }`}
                  >
                    {cluster.discipline} · {cluster.language}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-[4px] font-bold tabular-nums ${
                      cluster.visibleToTrainer
                        ? 'bg-[#FF6B35] text-[#171D26]'
                        : 'bg-[#E8EBEF] text-[#343D49]'
                    }`}
                  >
                    {cluster.visibleToTrainer && cluster.interestedCount !== null
                      ? `${cluster.interestedCount} ${isIt ? 'interessati' : 'interested'}`
                      : `<${ANONYMIZATION_MIN_THRESHOLD}`}
                  </span>
                </div>

                <h2 className="text-base font-display font-bold flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 shrink-0 text-[#FF6B35]" aria-hidden="true" />
                  <span>{cluster.city}</span>
                </h2>

                <p
                  className={`text-xs flex items-center gap-1.5 tabular-nums ${
                    cluster.visibleToTrainer
                      ? 'text-[#D9DEE5]'
                      : 'text-[#485361]'
                  }`}
                >
                  <Calendar className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    {formatLocalDate(cluster.dateWindowStart, state.language)} —{' '}
                    {formatLocalDate(cluster.dateWindowEnd, state.language)}
                  </span>
                </p>

                <p
                  className={`text-xs ${
                    cluster.visibleToTrainer
                      ? 'text-[#D9DEE5]'
                      : 'text-[#485361]'
                  }`}
                >
                  {cluster.targetTrainerId
                    ? isIt
                      ? 'Richiesta indirizzata direttamente al tuo profilo.'
                      : 'Demand directly targeting your profile.'
                    : isIt
                    ? 'Domanda territoriale aperta a docenti compatibili.'
                    : 'Open local demand available to matching trainers.'}
                </p>
              </div>

              {cluster.visibleToTrainer ? (
                <button
                  type="button"
                  onClick={() => prefillFromCluster(cluster)}
                  className="w-full px-4 py-2.5 rounded-[12px] bg-[#FF6B35] hover:bg-[#E65320] active:bg-[#963818] active:text-[#FFFFFF] text-[#171D26] text-xs font-bold cursor-pointer min-h-[42px] transition-colors"
                >
                  {isIt
                    ? 'Avvia proposta da questa domanda'
                    : 'Start proposal from demand'}
                </button>
              ) : (
                <p className="text-[11px] text-[#485361] flex items-center gap-1.5 pt-2 border-t border-[#E8EBEF]">
                  <Lock className="w-3.5 h-3.5 shrink-0 text-[#963818]" aria-hidden="true" />
                  <span>
                    {isIt
                      ? `Segmento nascosto sotto ${ANONYMIZATION_MIN_THRESHOLD} interessati unici.`
                      : `Segment masked below ${ANONYMIZATION_MIN_THRESHOLD} unique users.`}
                  </span>
                </p>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
};

export const TrainerOpportunitiesPage: React.FC = () => (
  <TrainerWorkspaceGuard>
    {(trainer) => <TrainerOpportunitiesContent trainer={trainer} />}
  </TrainerWorkspaceGuard>
);
