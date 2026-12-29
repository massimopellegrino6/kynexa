import React, {useEffect, useMemo, useState} from 'react';
import {AlertTriangle, CheckCircle2, Lock, RefreshCw} from 'lucide-react';
import {useKynexa} from '../../context/KynexaContext';
import type {Litter} from '../../types/kynexa';
import type {
  QuestionnaireAnswerItem,
  QuestionnaireAnswerValue,
} from '../../types/questionnaires';
import {
  hasActiveApplicationForLitter,
  isLitterApplicationsOpen,
  isLitterHistorical,
} from '../../utils/litterUtils';
import {
  resolveActiveQuestionnaireForApplication,
  validateQuestionnaireAnswers,
} from '../../utils/questionnaireUtils';
import {QuestionnaireRenderer} from '../pro/QuestionnaireRenderer';

export interface BreederApplicationFormProps {
  /** 'litter' binds strictly to a specific litter; 'general' targets a breeder or open verified profiles. */
  mode: 'litter' | 'general';
  /** Fixed litter when mode === 'litter'. */
  litter?: Litter;
  /** Initial or fixed breederId. When allowRecipientSelect is false, recipient is locked. */
  initialBreederId?: string;
  allowRecipientSelect?: boolean;
  initialBreed?: string;
  initialRegion?: string;
  initialDesiredPeriod?: string;
  /** Optional cancel handler for inline expandable forms. */
  onCancel?: () => void;
  /** Called after successful submission. */
  onSubmitted?: (info: {breederId: string; litterId?: string}) => void;
  /** Optional id prefix to keep form label/input IDs unique on pages. */
  idPrefix?: string;
  submitLabel?: string;
  onClearLitterSelection?: () => void;
}

const DEFAULT_ACTIVITIES = [
  'Nosework',
  'Mantrailing',
  'Vita in famiglia',
  'Escursioni',
  'Ricerca tartufo',
];

export const BreederApplicationForm: React.FC<BreederApplicationFormProps> = ({
  mode,
  litter,
  initialBreederId = 'br_valle_reno',
  allowRecipientSelect = false,
  initialBreed = 'Lagotto Romagnolo',
  initialRegion = 'Emilia-Romagna',
  initialDesiredPeriod = 'Maggio 2027',
  onCancel,
  onSubmitted,
  idPrefix = 'br-app',
  submitLabel,
  onClearLitterSelection,
}) => {
  const {state, activeAccount, navigate, submitBreederApplication} = useKynexa();
  const isIt = state.language === 'it';

  const [selectedBreederId, setSelectedBreederId] = useState(
    litter?.breederId || initialBreederId
  );
  const [breed, setBreed] = useState(litter?.breed || initialBreed);
  const [region, setRegion] = useState(litter?.region || initialRegion);
  const [desiredPeriod, setDesiredPeriod] = useState(
    litter?.plannedPeriod || initialDesiredPeriod
  );
  const [experienceText, setExperienceText] = useState(
    isIt
      ? 'Famiglia attenta alla crescita serena e alla comunicazione cinofila, con tempo quotidiano dedicato.'
      : 'Family committed to thoughtful puppy development and daily enrichment.'
  );
  const [desiredActivities, setDesiredActivities] = useState<string[]>([
    'Vita in famiglia',
    'Nosework',
  ]);
  const [interviewAvailability, setInterviewAvailability] = useState(
    isIt
      ? 'Feriali dopo le 18:00 o sabato mattina'
      : 'Weekdays after 6 PM or Saturday mornings'
  );

  // Version-locked custom questionnaire state
  const [lockedRef, setLockedRef] = useState<{
    scopeKey: string;
    questionnaireId: string;
    versionId: string;
  } | null>(null);
  const [qAnswers, setQAnswers] = useState<
    Record<string, QuestionnaireAnswerValue>
  >({});
  const [qErrors, setQErrors] = useState<Record<string, string>>({});
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const effectiveLitter = mode === 'litter' ? litter : undefined;
  const effectiveBreederId = effectiveLitter
    ? effectiveLitter.breederId
    : selectedBreederId;
  const scopeKey = `${effectiveBreederId}::${effectiveLitter?.id || 'general'}`;

  useEffect(() => {
    if (litter) {
      setSelectedBreederId(litter.breederId);
      setBreed(litter.breed);
      setRegion(litter.region);
      setDesiredPeriod(litter.plannedPeriod);
      setErrorMessage(null);
      setSuccessMessage(null);
    } else if (!allowRecipientSelect && initialBreederId) {
      setSelectedBreederId(initialBreederId);
      setBreed(initialBreed);
      setRegion(initialRegion);
      setDesiredPeriod(initialDesiredPeriod);
    }
  }, [
    litter?.id,
    initialBreederId,
    initialBreed,
    initialRegion,
    initialDesiredPeriod,
    allowRecipientSelect,
  ]);

  const activeResolved = useMemo(() => {
    if (mode === 'litter' && !effectiveLitter) return null;
    return resolveActiveQuestionnaireForApplication(
      state.breederQuestionnaires || [],
      state.questionnaireAssignments || [],
      effectiveBreederId,
      effectiveLitter?.id
    );
  }, [
    mode,
    state.breederQuestionnaires,
    state.questionnaireAssignments,
    effectiveBreederId,
    effectiveLitter?.id,
  ]);

  // Lock the loaded questionnaire version on initial mount or when target breeder/litter changes.
  useEffect(() => {
    if (lockedRef?.scopeKey === scopeKey) return;
    if (activeResolved) {
      setLockedRef({
        scopeKey,
        questionnaireId: activeResolved.questionnaire.id,
        versionId: activeResolved.version.id,
      });
    } else {
      setLockedRef(null);
    }
    setQAnswers({});
    setQErrors({});
    setErrorMessage(null);
  }, [
    scopeKey,
    lockedRef?.scopeKey,
    activeResolved?.questionnaire.id,
    activeResolved?.version.id,
  ]);

  // Resolve the snapshot version currently bound to this form session.
  const lockedQuestionnaire = useMemo(() => {
    if (!lockedRef || lockedRef.scopeKey !== scopeKey) return null;
    const q = (state.breederQuestionnaires || []).find(
      (item) =>
        item.id === lockedRef.questionnaireId && item.status === 'published'
    );
    const v = q?.versions.find(
      (ver) => ver.id === lockedRef.versionId && ver.status === 'published'
    );
    return q && v ? {questionnaire: q, version: v} : null;
  }, [lockedRef, scopeKey, state.breederQuestionnaires]);

  const hasVersionConflict = useMemo(() => {
    if (!lockedRef || lockedRef.scopeKey !== scopeKey) return false;
    if (!activeResolved) return true;
    return (
      activeResolved.questionnaire.id !== lockedRef.questionnaireId ||
      activeResolved.version.id !== lockedRef.versionId
    );
  }, [lockedRef, scopeKey, activeResolved]);

  const handleReloadQuestionnaireVersion = () => {
    if (activeResolved) {
      setLockedRef({
        scopeKey,
        questionnaireId: activeResolved.questionnaire.id,
        versionId: activeResolved.version.id,
      });
    } else {
      setLockedRef(null);
    }
    setQAnswers({});
    setQErrors({});
    setErrorMessage(null);
  };

  const displayQuestionnaire = lockedQuestionnaire || activeResolved;
  const hasCustomQuestionnaire = Boolean(displayQuestionnaire);

  const litterClosed = effectiveLitter
    ? isLitterHistorical(effectiveLitter) ||
      !isLitterApplicationsOpen(effectiveLitter)
    : false;
  const alreadyAppliedToLitter = effectiveLitter
    ? hasActiveApplicationForLitter(
        state.breederApplications,
        activeAccount.id,
        effectiveLitter.id
      )
    : false;

  const availableBreeds = Array.from(
    new Set([
      ...state.breeders.flatMap((b) => b.breeds),
      'Lagotto Romagnolo',
      'Border Collie',
      'Australian Shepherd',
      breed,
    ])
  );

  const toggleActivity = (act: string) => {
    setDesiredActivities((prev) =>
      prev.includes(act) ? prev.filter((a) => a !== act) : [...prev, act]
    );
  };

  if (effectiveLitter && alreadyAppliedToLitter) {
    return (
      <div className="p-4 rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] text-xs font-semibold text-[#166534] flex items-center gap-2">
        <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>
          {isIt
            ? 'Hai già una candidatura attiva per questa cucciolata.'
            : 'You already have an active application for this litter.'}
        </span>
      </div>
    );
  }

  if (effectiveLitter && litterClosed) {
    return (
      <div className="p-4 rounded-xl bg-[#E8EBEF] border border-[#CDD2D9] text-xs text-[#343D49]">
        {isLitterHistorical(effectiveLitter)
          ? isIt
            ? 'Questa cucciolata appartiene all’archivio storico e non accetta candidature.'
            : 'This litter is part of the historical archive and does not accept applications.'
          : isIt
          ? 'Le candidature per questa cucciolata non sono attualmente aperte.'
          : 'Applications for this litter are not currently open.'}
      </div>
    );
  }

  const handleAnswerChange = (
    questionId: string,
    value: QuestionnaireAnswerValue
  ) => {
    setQAnswers((prev) => ({...prev, [questionId]: value}));
    setQErrors((prev) => {
      if (!prev[questionId]) return prev;
      const next = {...prev};
      delete next[questionId];
      return next;
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (hasVersionConflict) {
      setErrorMessage(
        isIt
          ? 'Il questionario è stato aggiornato durante la compilazione. Ricarica la versione aggiornata prima di inviare.'
          : 'The questionnaire was updated while you were filling it out. Reload the current version before submitting.'
      );
      return;
    }

    let questionnaireAnswers: QuestionnaireAnswerItem[] | undefined;

    if (displayQuestionnaire) {
      questionnaireAnswers = Object.entries(qAnswers).map(
        ([questionId, value]) => ({
          questionId,
          value,
        })
      );
      const issues = validateQuestionnaireAnswers(
        displayQuestionnaire.version,
        questionnaireAnswers
      );
      if (issues.length > 0) {
        const mapped: Record<string, string> = {};
        for (const issue of issues) {
          if (issue.questionId) {
            mapped[issue.questionId] = isIt ? issue.messageIt : issue.messageEn;
          }
        }
        setQErrors(mapped);
        setErrorMessage(
          isIt
            ? 'Controlla le risposte evidenziate nel questionario.'
            : 'Please review the highlighted questionnaire answers.'
        );
        return;
      }
    } else if (!experienceText.trim() || !interviewAvailability.trim()) {
      setErrorMessage(
        isIt
          ? 'Compila esperienza familiare e disponibilità al colloquio.'
          : 'Please complete household experience and interview availability.'
      );
      return;
    }

    const effectiveExp = displayQuestionnaire
      ? isIt
        ? `Candidatura inviata con questionario "${displayQuestionnaire.version.title}" (v${displayQuestionnaire.version.versionNumber}).`
        : `Application submitted with questionnaire "${displayQuestionnaire.version.title}" (v${displayQuestionnaire.version.versionNumber}).`
      : experienceText.trim();

    const effectiveAvail =
      interviewAvailability.trim() ||
      (isIt ? 'Da concordare con l’allevatore' : 'To be agreed with breeder');

    const res = submitBreederApplication({
      breederId: effectiveBreederId,
      litterId: effectiveLitter?.id,
      breed,
      region,
      desiredPeriod,
      experienceIt: effectiveExp,
      experienceEn: effectiveExp,
      desiredActivities: displayQuestionnaire ? [] : desiredActivities,
      interviewAvailabilityIt: effectiveAvail,
      interviewAvailabilityEn: effectiveAvail,
      ...(displayQuestionnaire
        ? {
            questionnaireId: displayQuestionnaire.questionnaire.id,
            questionnaireVersionId: displayQuestionnaire.version.id,
            questionnaireAnswers,
          }
        : {}),
    });

    if (!res.ok) {
      setErrorMessage(
        (isIt ? res.messageIt : res.messageEn) ||
          (isIt
            ? 'Non è stato possibile inviare la candidatura.'
            : 'Could not submit your application.')
      );
      return;
    }

    const customConfirm = displayQuestionnaire?.version.confirmationMessage;
    setSuccessMessage(
      customConfirm ||
        (effectiveLitter
          ? isIt
            ? 'Candidatura specifica alla cucciolata inviata con successo.'
            : 'Litter-specific application submitted successfully.'
          : isIt
          ? 'Candidatura generale inviata con successo.'
          : 'General kennel application submitted successfully.')
    );

    onSubmitted?.({
      breederId: effectiveBreederId,
      litterId: effectiveLitter?.id,
    });
  };

  const targetBreeder = state.breeders.find(
    (b) => b.id === effectiveBreederId
  );

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Distinction banner between Litter-specific vs General Kennel application */}
      <div className="p-3 rounded-xl bg-[#F8F8F4] border border-[#D9DEE5] flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-semibold text-[#171D26]">
          {effectiveLitter ? (
            <>
              <span className="text-[#BD431A]">
                {isIt ? 'Candidatura specifica:' : 'Specific application:'}
              </span>{' '}
              {isIt ? effectiveLitter.titleIt : effectiveLitter.titleEn}
            </>
          ) : (
            <>
              <span className="text-[#BD431A]">
                {isIt ? 'Candidatura generale:' : 'General application:'}
              </span>{' '}
              {selectedBreederId === 'open_verified'
                ? isIt
                  ? 'Aperta agli allevatori verificati compatibili'
                  : 'Open to compatible verified breeders'
                : targetBreeder?.kennelName ||
                  (isIt ? 'Allevamento selezionato' : 'Selected breeder')}
            </>
          )}
        </span>

        {effectiveLitter && onClearLitterSelection && (
          <button
            type="button"
            onClick={onClearLitterSelection}
            className="text-xs font-semibold text-[#BD431A] hover:underline cursor-pointer"
          >
            {isIt
              ? 'Passa a candidatura generale'
              : 'Switch to general application'}
          </button>
        )}
      </div>

      {hasVersionConflict && (
        <div
          role="alert"
          className="p-4 rounded-xl bg-[#FFF8F5] border border-[#F2D5C9] flex flex-wrap items-center justify-between gap-3 text-xs text-[#963818]"
        >
          <div className="flex items-start gap-2 max-w-xl">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              {isIt
                ? 'L’allevatore ha aggiornato o scollegato il questionario mentre stavi compilando. Per sicurezza le tue risposte non vengono reinterpretate automaticamente: ricarica per compilare la versione aggiornata.'
                : 'The breeder updated or removed the questionnaire while you were completing it. Your answers will not be reinterpreted automatically: reload to complete the current version.'}
            </span>
          </div>
          <button
            type="button"
            onClick={handleReloadQuestionnaireVersion}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] bg-[#171D26] hover:bg-[#252D38] text-[#F8F8F4] font-bold cursor-pointer min-h-[38px] shrink-0"
          >
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>
              {isIt ? 'Ricarica versione aggiornata' : 'Reload current version'}
            </span>
          </button>
        </div>
      )}

      {allowRecipientSelect && !effectiveLitter && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor={`${idPrefix}-breeder`}
              className="block text-xs font-semibold text-[#171D26] mb-1.5"
            >
              {isIt ? 'Destinatario' : 'Recipient'}
            </label>
            <select
              id={`${idPrefix}-breeder`}
              value={selectedBreederId}
              onChange={(e) => setSelectedBreederId(e.target.value)}
              className="w-full h-11 px-3 rounded-[8px] border border-[#626D7B] text-sm bg-white text-[#171D26]"
            >
              {state.breeders.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.kennelName} ({b.city})
                </option>
              ))}
              <option value="open_verified">
                {isIt
                  ? 'Aperto ai profili verificati compatibili'
                  : 'Open to verified compatible breeders'}
              </option>
            </select>
          </div>

          <div>
            <label
              htmlFor={`${idPrefix}-breed`}
              className="block text-xs font-semibold text-[#171D26] mb-1.5"
            >
              {isIt ? 'Razza' : 'Breed'}
            </label>
            <select
              id={`${idPrefix}-breed`}
              value={breed}
              onChange={(e) => setBreed(e.target.value)}
              className="w-full h-11 px-3 rounded-[8px] border border-[#626D7B] text-sm bg-white text-[#171D26]"
            >
              {availableBreeds.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      {!effectiveLitter && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor={`${idPrefix}-region`}
              className="block text-xs font-semibold text-[#171D26] mb-1.5"
            >
              {isIt ? 'Territorio / Regione' : 'Region'}
            </label>
            <input
              id={`${idPrefix}-region`}
              type="text"
              value={region}
              onChange={(e) => setRegion(e.target.value)}
              className="w-full h-11 px-3 rounded-[8px] border border-[#626D7B] text-sm bg-white text-[#171D26]"
            />
          </div>

          <div>
            <label
              htmlFor={`${idPrefix}-period`}
              className="block text-xs font-semibold text-[#171D26] mb-1.5"
            >
              {isIt ? 'Periodo desiderato' : 'Preferred timeframe'}
            </label>
            <input
              id={`${idPrefix}-period`}
              type="text"
              value={desiredPeriod}
              onChange={(e) => setDesiredPeriod(e.target.value)}
              className="w-full h-11 px-3 rounded-[8px] border border-[#626D7B] text-sm bg-white text-[#171D26]"
            />
          </div>
        </div>
      )}

      {hasCustomQuestionnaire && displayQuestionnaire ? (
        <div className="p-4 sm:p-5 rounded-2xl border border-[#CDD2D9] bg-[#F8F8F4] space-y-5">
          <QuestionnaireRenderer
            version={displayQuestionnaire.version}
            language={displayQuestionnaire.version.language}
            mode="fill"
            values={qAnswers}
            onChange={handleAnswerChange}
            errors={qErrors}
            idPrefix={`${idPrefix}-q`}
          />
          <div className="pt-3 border-t border-[#D9DEE5]">
            <label
              htmlFor={`${idPrefix}-avail`}
              className="block text-xs font-semibold text-[#171D26] mb-1.5"
            >
              {isIt
                ? 'Disponibilità al colloquio conoscitivo (facoltativa)'
                : 'Introductory interview availability (optional)'}
            </label>
            <input
              id={`${idPrefix}-avail`}
              type="text"
              value={interviewAvailability}
              onChange={(e) => setInterviewAvailability(e.target.value)}
              className="w-full h-11 px-3 rounded-[8px] border border-[#626D7B] text-sm bg-white text-[#171D26]"
            />
          </div>
        </div>
      ) : (
        <>
          <div>
            <span className="block text-xs font-semibold text-[#171D26] mb-2">
              {isIt ? 'Attività e stile di vita' : 'Lifestyle & activities'}
            </span>
            <div className="flex flex-wrap gap-2">
              {DEFAULT_ACTIVITIES.map((act) => {
                const active = desiredActivities.includes(act);
                return (
                  <button
                    key={act}
                    type="button"
                    onClick={() => toggleActivity(act)}
                    className={`px-3.5 py-2 rounded-[10px] text-xs font-semibold border cursor-pointer min-h-[40px] transition-colors ${
                      active
                        ? 'bg-[#171D26] text-[#F8F8F4] border-[#171D26] dark-focus-surface'
                        : 'bg-[#F8F8F4] text-[#343D49] border-[#CDD2D9] hover:bg-[#E8EBEF]'
                    }`}
                  >
                    {act}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label
              htmlFor={`${idPrefix}-exp`}
              className="block text-xs font-semibold text-[#171D26] mb-1.5"
            >
              {isIt
                ? 'Esperienza e contesto familiare'
                : 'Experience & household context'}
            </label>
            <textarea
              id={`${idPrefix}-exp`}
              rows={3}
              value={experienceText}
              onChange={(e) => setExperienceText(e.target.value)}
              required
              className="w-full p-3 rounded-[8px] border border-[#626D7B] text-sm bg-white text-[#171D26]"
            />
          </div>

          <div>
            <label
              htmlFor={`${idPrefix}-avail`}
              className="block text-xs font-semibold text-[#171D26] mb-1.5"
            >
              {isIt
                ? 'Disponibilità al colloquio conoscitivo'
                : 'Introductory interview availability'}
            </label>
            <input
              id={`${idPrefix}-avail`}
              type="text"
              value={interviewAvailability}
              onChange={(e) => setInterviewAvailability(e.target.value)}
              required
              className="w-full h-11 px-3 rounded-[8px] border border-[#626D7B] text-sm bg-white text-[#171D26]"
            />
          </div>
        </>
      )}

      <div className="p-3.5 rounded-2xl bg-[#E8EBEF] border border-[#CDD2D9] text-xs text-[#171D26] flex items-start gap-2.5">
        <Lock className="w-4 h-4 text-[#963818] shrink-0 mt-0.5" aria-hidden="true" />
        <span>
          {isIt
            ? 'I tuoi recapiti personali (email e telefono) restano nascosti fino all’accettazione reciproca del colloquio.'
            : 'Your personal contact details remain hidden until mutual interview acceptance.'}
        </span>
      </div>

      {errorMessage && (
        <p
          role="alert"
          className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs font-semibold text-[#B91C1C]"
        >
          {errorMessage}
        </p>
      )}

      {successMessage && (
        <div
          role="status"
          className="p-3.5 rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] text-xs font-semibold text-[#166534] flex flex-wrap items-center justify-between gap-2"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{successMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => navigate('my_applications')}
            className="underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isIt ? 'Vedi Le mie candidature' : 'Open My applications'}
          </button>
        </div>
      )}

      <div className="flex flex-wrap gap-2.5">
        <button
          type="submit"
          disabled={hasVersionConflict}
          className="flex-1 sm:flex-none px-6 py-3 rounded-[12px] bg-[#FF6B35] hover:bg-[#E65320] active:bg-[#963818] active:text-[#FFFFFF] text-[#171D26] text-sm font-bold cursor-pointer min-h-[46px] disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
        >
          {submitLabel ||
            (effectiveLitter
              ? isIt
                ? 'Invia candidatura alla cucciolata'
                : 'Submit litter application'
              : isIt
              ? 'Invia candidatura generale'
              : 'Submit general application')}
        </button>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="px-5 py-3 rounded-[12px] border border-[#626D7B] bg-white hover:bg-[#E8EBEF] text-xs font-semibold text-[#171D26] cursor-pointer min-h-[46px] transition-colors"
          >
            {isIt ? 'Annulla' : 'Cancel'}
          </button>
        )}
      </div>
    </form>
  );
};
