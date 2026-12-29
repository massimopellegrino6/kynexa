import React, {useState} from 'react';
import {AlertCircle, CheckSquare, Lock, Save} from 'lucide-react';
import {useKynexa} from '../context/KynexaContext';
import {copy} from '../i18n/translations';
import {formatLocalDate, getCurrentIsoDate} from '../utils/dateUtils';

const WEEK_DAY_OPTIONS = [
  {id: 'Lunedì pomeriggio', it: 'Lunedì pomeriggio', en: 'Monday afternoon'},
  {id: 'Martedì pomeriggio', it: 'Martedì pomeriggio', en: 'Tuesday afternoon'},
  {id: 'Mercoledì pomeriggio', it: 'Mercoledì pomeriggio', en: 'Wednesday afternoon'},
  {id: 'Giovedì pomeriggio', it: 'Giovedì pomeriggio', en: 'Thursday afternoon'},
  {id: 'Venerdì pomeriggio', it: 'Venerdì pomeriggio', en: 'Friday afternoon'},
  {id: 'Weekend fuori casa', it: 'Weekend fuori casa', en: 'Weekend away'},
];

export const OrientationPage: React.FC = () => {
  const {state, activeAccount, updateOrientation, navigate} = useKynexa();
  const t = copy[state.language];
  const isIt = state.language === 'it';

  const current = state.orientationByAccount[activeAccount.id] || {
    householdIt: isIt
      ? 'Singolo o coppia con lavoro ibrido'
      : 'Single or couple with hybrid work',
    homeType: 'apartment' as const,
    hoursAwayPerDay: 5,
    uncoveredDays: [],
    activityLevel: 'moderate' as const,
    budgetComfort: 'balanced' as const,
    simulationDays: 7 as const,
    completedDays: 0,
    dailyNotes: {},
    alternativePlan: '',
    lastUpdated: getCurrentIsoDate(),
  };

  const [savedFeedback, setSavedFeedback] = useState(false);

  const toggleDay = (day: string) => {
    const next = current.uncoveredDays.includes(day)
      ? current.uncoveredDays.filter((d) => d !== day)
      : [...current.uncoveredDays, day];
    updateOrientation(activeAccount.id, {uncoveredDays: next});
  };

  const handleSaveSnapshot = () => {
    updateOrientation(activeAccount.id, {});
    setSavedFeedback(true);
    setTimeout(() => setSavedFeedback(false), 3000);
  };

  const dayList = Array.from({length: current.simulationDays}).map((_, i) => i + 1);
  const progressPct = Math.round(
    (current.completedDays / Math.max(1, current.simulationDays)) * 100
  );

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-8 py-10 space-y-8">
      <div className="space-y-2">
        <p className="kynexa-eyebrow text-[#BD431A]">
          {isIt ? 'Percorso facoltativo non proprietari' : 'Optional non-owner orientation'}
        </p>
        <h1 className="kynexa-h2 text-[#171D26]">
          {isIt
            ? 'Prima di accogliere un cane: orientamento su tempi e impegni'
            : 'Before welcoming a dog: routine and commitment check'}
        </h1>
        <p className="text-base text-[#485361] max-w-3xl leading-relaxed">
          {isIt
            ? 'Questo strumento salva i progressi in privato senza generare voti automatici né candidature. Serve a individuare eventuali fasce orarie scoperte prima di contattare un allevatore o un rifugio.'
            : 'Your progress is saved privately without automated scores or applications. It highlights uncovered daily windows before contacting a breeder or shelter.'}
        </p>
      </div>

      {/* Progress Bar + Privacy */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
        <div className="md:col-span-7 bg-[#E8EBEF] border border-[#CDD2D9] rounded-2xl p-4 flex items-start gap-3 text-xs text-[#171D26]">
          <Lock className="w-4 h-4 text-[#963818] shrink-0 mt-0.5" aria-hidden="true" />
          <p>
            {isIt
              ? 'Il riepilogo resta strettamente privato sul tuo account anche quando invii una candidatura a un allevatore. Puoi interrompere e riprendere in qualsiasi momento.'
              : 'This summary stays strictly private on your account even if you apply to a breeder. Pause and resume anytime.'}
          </p>
        </div>
        <div className="md:col-span-5 bg-white border border-[#CDD2D9] rounded-2xl p-4 space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span className="text-[#343D49]">
              {isIt ? 'Avanzamento simulazione' : 'Routine check progress'}
            </span>
            <span className="text-[#BD431A] tabular-nums">
              {current.completedDays} / {current.simulationDays} {isIt ? 'giorni' : 'days'}
            </span>
          </div>
          <div className="h-2 rounded-full bg-[#E8EBEF] overflow-hidden">
            <div className="h-full bg-[#FF6B35] transition-all" style={{width: `${progressPct}%`}} />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 kynexa-card-light p-6 sm:p-8 space-y-5">
          <h2 className="text-lg font-display font-bold text-[#171D26]">
            {isIt ? '1. Contesto familiare e orari' : '1. Household & weekly schedule'}
          </h2>

          <div>
            <label
              htmlFor="ori-household"
              className="block text-xs font-semibold text-[#171D26] mb-1.5"
            >
              {isIt ? 'Composizione familiare' : 'Household setup'}
            </label>
            <input
              id="ori-household"
              type="text"
              value={current.householdIt}
              onChange={(e) =>
                updateOrientation(activeAccount.id, {householdIt: e.target.value})
              }
              className="w-full h-11 px-3 rounded-[8px] border border-[#626D7B] text-sm bg-white text-[#171D26]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label
                htmlFor="ori-home"
                className="block text-xs font-semibold text-[#171D26] mb-1.5"
              >
                {isIt ? 'Abitazione' : 'Home type'}
              </label>
              <select
                id="ori-home"
                value={current.homeType}
                onChange={(e) =>
                  updateOrientation(activeAccount.id, {
                    homeType: e.target.value as 'apartment' | 'house_garden' | 'rural',
                  })
                }
                className="w-full h-11 px-3 rounded-[8px] border border-[#626D7B] text-sm bg-white text-[#171D26]"
              >
                <option value="apartment">
                  {isIt ? 'Appartamento' : 'Apartment'}
                </option>
                <option value="house_garden">
                  {isIt ? 'Casa con giardino' : 'House with yard'}
                </option>
                <option value="rural">
                  {isIt ? 'Contesto rurale' : 'Rural setting'}
                </option>
              </select>
            </div>

            <div>
              <label
                htmlFor="ori-hours"
                className="block text-xs font-semibold text-[#171D26] mb-1.5"
              >
                {isIt ? 'Ore medie fuori casa' : 'Avg hours away/day'}
              </label>
              <input
                id="ori-hours"
                type="number"
                min={0}
                max={14}
                value={current.hoursAwayPerDay}
                onChange={(e) =>
                  updateOrientation(activeAccount.id, {
                    hoursAwayPerDay: Number(e.target.value),
                  })
                }
                className="w-full h-11 px-3 rounded-[8px] border border-[#626D7B] text-sm bg-white text-[#171D26] tabular-nums"
              />
            </div>

            <div>
              <label
                htmlFor="ori-activity"
                className="block text-xs font-semibold text-[#171D26] mb-1.5"
              >
                {isIt ? 'Livello attività' : 'Activity level'}
              </label>
              <select
                id="ori-activity"
                value={current.activityLevel}
                onChange={(e) =>
                  updateOrientation(activeAccount.id, {
                    activityLevel: e.target.value as 'calm' | 'moderate' | 'active',
                  })
                }
                className="w-full h-11 px-3 rounded-[8px] border border-[#626D7B] text-sm bg-white text-[#171D26]"
              >
                <option value="calm">{isIt ? 'Tranquillo' : 'Calm'}</option>
                <option value="moderate">{isIt ? 'Moderato' : 'Moderate'}</option>
                <option value="active">{isIt ? 'Molto attivo' : 'High activity'}</option>
              </select>
            </div>
          </div>

          <div>
            <span className="block text-xs font-semibold text-[#171D26] mb-2">
              {isIt
                ? 'Giorni in cui nessuno rientra prima di sera'
                : 'Days when nobody returns before evening'}
            </span>
            <div className="flex flex-wrap gap-2">
              {WEEK_DAY_OPTIONS.map((d) => {
                const active = current.uncoveredDays.includes(d.id);
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => toggleDay(d.id)}
                    className={`px-3.5 py-1.5 rounded-[10px] text-xs font-semibold border cursor-pointer min-h-[40px] transition-colors ${
                      active
                        ? 'bg-[#171D26] text-[#F8F8F4] border-[#171D26] dark-focus-surface'
                        : 'bg-[#F8F8F4] text-[#343D49] border-[#CDD2D9] hover:bg-[#E8EBEF]'
                    }`}
                  >
                    {isIt ? d.it : d.en}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 7 / 14 day simulation */}
          <div className="pt-4 border-t border-[#E8EBEF] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-display font-bold text-[#171D26]">
                {isIt ? '2. Simulazione pratica' : '2. Daily routine simulation'}
              </h2>
              <div className="inline-flex bg-[#F8F8F4] border border-[#CDD2D9] rounded-[10px] p-0.5">
                {([7, 14] as const).map((days) => (
                  <button
                    key={days}
                    type="button"
                    onClick={() =>
                      updateOrientation(activeAccount.id, {simulationDays: days})
                    }
                    className={`px-3.5 py-1 text-xs font-semibold rounded-[8px] cursor-pointer transition-colors ${
                      current.simulationDays === days
                        ? 'bg-[#171D26] text-[#F8F8F4] dark-focus-surface'
                        : 'text-[#343D49] hover:bg-[#E8EBEF]'
                    }`}
                  >
                    {days} {isIt ? 'giorni' : 'days'}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2 max-h-[320px] overflow-y-auto pr-1">
              {dayList.map((dayNum) => (
                <div
                  key={dayNum}
                  className="p-3 rounded-xl border border-[#CDD2D9] bg-[#F8F8F4] space-y-1.5"
                >
                  <div className="flex items-center justify-between text-xs font-semibold text-[#171D26]">
                    <span>
                      {isIt ? `Giorno ${dayNum}` : `Day ${dayNum}`}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        updateOrientation(activeAccount.id, {
                          completedDays:
                            current.completedDays >= dayNum ? dayNum - 1 : dayNum,
                        })
                      }
                      className="inline-flex items-center gap-1 text-[#BD431A] hover:underline cursor-pointer"
                    >
                      <CheckSquare className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>
                        {current.completedDays >= dayNum
                          ? isIt
                            ? 'Completato'
                            : 'Logged'
                          : isIt
                          ? 'Segna giorno'
                          : 'Mark day'}
                      </span>
                    </button>
                  </div>
                  <input
                    type="text"
                    value={current.dailyNotes[dayNum] || ''}
                    onChange={(e) =>
                      updateOrientation(activeAccount.id, {
                        dailyNotes: {
                          ...current.dailyNotes,
                          [dayNum]: e.target.value,
                        },
                      })
                    }
                    placeholder={
                      isIt
                        ? 'Annota orari uscite, difficoltà o alternative...'
                        : 'Log walk times, friction points, or backup plan...'
                    }
                    className="w-full h-9 px-2.5 rounded-[8px] border border-[#626D7B] bg-white text-xs text-[#171D26]"
                  />
                </div>
              ))}
            </div>
          </div>

          <div>
            <label
              htmlFor="ori-alt"
              className="block text-xs font-semibold text-[#171D26] mb-1.5"
            >
              {isIt
                ? 'Piano alternativo per imprevisti, vacanze o spese'
                : 'Backup plan for travel, emergencies, and costs'}
            </label>
            <textarea
              id="ori-alt"
              rows={2}
              value={current.alternativePlan}
              onChange={(e) =>
                updateOrientation(activeAccount.id, {alternativePlan: e.target.value})
              }
              className="w-full p-3 rounded-[8px] border border-[#626D7B] text-sm bg-white text-[#171D26]"
            />
          </div>

          <button
            type="button"
            onClick={handleSaveSnapshot}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-[12px] bg-[#FF6B35] hover:bg-[#E65320] active:bg-[#963818] active:text-[#FFFFFF] text-[#171D26] text-sm font-bold cursor-pointer min-h-[44px] transition-colors"
          >
            <Save className="w-4 h-4" aria-hidden="true" />
            <span>
              {savedFeedback
                ? isIt
                  ? 'Progresso salvato localmente'
                  : 'Progress saved locally'
                : t.common.save}
            </span>
          </button>
        </div>

        {/* Private Summary & Concrete Next Steps */}
        <aside className="lg:col-span-5 space-y-5">
          <div className="kynexa-card-light p-6 space-y-4">
            <h3 className="text-base font-display font-bold text-[#171D26]">
              {isIt ? 'Piano di preparazione (senza voto)' : 'Preparation summary (no score)'}
            </h3>

            {current.uncoveredDays.length >= 2 || current.hoursAwayPerDay >= 7 ? (
              <div className="p-3.5 rounded-2xl bg-[#FFFBEB] border border-[#FDE68A] text-xs text-[#171D26] flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-[#92400E] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="font-bold text-[#92400E]">
                    {isIt
                      ? 'Fascia oraria scoperta rilevata'
                      : 'Uncovered daily window detected'}
                  </p>
                  <p className="mt-1 text-[#343D49]">
                    {isIt
                      ? `${current.uncoveredDays.length} giorni segnalati senza rientro prima di sera (${current.uncoveredDays.join(', ') || `${current.hoursAwayPerDay}h fuori`}). Prima di candidarti conviene concordare un supporto diurno o confrontarti con un esperto.`
                      : `${current.uncoveredDays.length} late-return days flagged (${current.uncoveredDays.map((id) => WEEK_DAY_OPTIONS.find((o) => o.id === id)?.en || id).join(', ') || `${current.hoursAwayPerDay}h away`}). Consider lining up midday support or speaking with an expert before applying.`}
                  </p>
                </div>
              </div>
            ) : (
              <p className="text-xs text-[#166534] bg-[#F0FDF4] border border-[#BBF7D0] p-3.5 rounded-2xl">
                {isIt
                  ? 'La distribuzione attuale delle ore fuori casa appare gestibile. Annota comunque un referente di emergenza prima del colloquio con l’allevatore.'
                  : 'Your current schedule looks balanced. Still record an emergency backup contact before breeder interviews.'}
              </p>
            )}

            <dl className="space-y-2 text-xs border-t border-[#E8EBEF] pt-3">
              <div className="flex justify-between">
                <dt className="text-[#485361]">
                  {isIt ? 'Giorni simulati' : 'Days simulated'}
                </dt>
                <dd className="font-bold text-[#171D26] tabular-nums">
                  {current.completedDays} / {current.simulationDays}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#485361]">
                  {isIt ? 'Ultimo salvataggio' : 'Last saved'}
                </dt>
                <dd className="font-semibold text-[#171D26] tabular-nums">
                  {formatLocalDate(current.lastUpdated, state.language)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#485361]">
                  {isIt ? 'Temi da discutere' : 'Topics to discuss'}
                </dt>
                <dd className="font-semibold text-[#171D26]">
                  {isIt ? 'Pausa pranzo, solitudine graduale' : 'Midday break, alone-time pacing'}
                </dd>
              </div>
            </dl>

            <div className="pt-3 border-t border-[#E8EBEF] space-y-2.5">
              <button
                type="button"
                onClick={() => navigate('events')}
                className="w-full px-4 py-2.5 rounded-[12px] bg-[#171D26] hover:bg-[#252D38] text-[#F8F8F4] text-xs font-semibold cursor-pointer min-h-[42px] dark-focus-surface transition-colors"
              >
                {isIt
                  ? 'Partecipa a uno stage come uditore'
                  : 'Attend a workshop as an auditor'}
              </button>
              <button
                type="button"
                onClick={() => navigate('breeders')}
                className="w-full px-4 py-2.5 rounded-[12px] border border-[#626D7B] bg-white hover:bg-[#E8EBEF] text-xs font-semibold text-[#171D26] cursor-pointer min-h-[42px] transition-colors"
              >
                {isIt
                  ? 'Esplora allevamenti e candidati'
                  : 'Explore breeders & apply'}
              </button>
              <button
                type="button"
                onClick={() => navigate('requests')}
                className="w-full px-4 py-2.5 rounded-[12px] border border-[#626D7B] bg-white hover:bg-[#E8EBEF] text-xs font-semibold text-[#BD431A] cursor-pointer min-h-[42px] transition-colors"
              >
                {isIt
                  ? 'Chiedi un colloquio orientativo a un esperto'
                  : 'Request orientation call with an expert'}
              </button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};
