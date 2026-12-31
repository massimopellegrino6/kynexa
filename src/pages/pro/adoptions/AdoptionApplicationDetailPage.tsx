import React, {useMemo, useState} from 'react';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Lock,
  MessageSquare,
  Send,
  UserCheck,
} from 'lucide-react';
import {QuestionnaireRenderer} from '../../../components/pro/QuestionnaireRenderer';
import {AdoptionWorkspaceGuard} from '../../../components/pro/adoptions/AdoptionWorkspaceGuard';
import {AdoptionWorkspaceNav} from '../../../components/pro/adoptions/AdoptionWorkspaceNav';
import {useKynexa} from '../../../context/KynexaContext';
import type {QuestionnaireAnswerValue} from '../../../types/questionnaires';
import {
  canTransitionApplicationStatus,
  canViewAdoptionApplication,
  getAdoptionApplicationStatusLabel,
  getAuthorizedOrgPrivateNotes,
} from '../../../utils/adoptionUtils';
import {formatLocalDate} from '../../../utils/dateUtils';

export const AdoptionApplicationDetailPage: React.FC = () => {
  const {
    state,
    nav,
    activeAccount,
    navigate,
    assignAdoptionVolunteer,
    transitionAdoptionApplication,
    addAdoptionPrivateNote,
    completeAdoptionPlacement,
  } = useKynexa();
  const isIt = state.language === 'it';

  const app = state.adoptionApplications.find((a) => a.id === nav.detailId);

  const [clarificationPrompt, setClarificationPrompt] = useState('');
  const [interviewLabel, setInterviewLabel] = useState(
    isIt ? 'Sabato ore 10:30 al rifugio' : 'Saturday 10:30 at shelter'
  );
  const [interviewMode, setInterviewMode] = useState<
    'in_person' | 'video' | 'phone'
  >('in_person');
  const [preAffidoPeriod, setPreAffidoPeriod] = useState(
    isIt
      ? '14 giorni di preaffido accompagnato con referente'
      : '14 days guided pre-adoption placement'
  );
  const [proposalMessage, setProposalMessage] = useState(
    isIt
      ? 'Dopo il percorso conoscitivo siamo felici di proporvi la formalizzazione dell’affido.'
      : 'Following our shared pre-adoption journey, we are pleased to propose formalizing the adoption.'
  );
  const [handoverSummary, setHandoverSummary] = useState('');
  const [privateNoteText, setPrivateNoteText] = useState('');

  const responseVersion = useMemo(() => {
    if (!app?.questionnaireId || !app.questionnaireVersionId) return null;
    const q = state.adoptionQuestionnaires.find(
      (item) => item.id === app.questionnaireId
    );
    return (
      q?.versions.find((v) => v.id === app.questionnaireVersionId) || null
    );
  }, [app, state.adoptionQuestionnaires]);

  const responseAnswerMap = useMemo(() => {
    const map: Record<string, QuestionnaireAnswerValue> = {};
    if (app?.questionnaireResponse) {
      for (const ans of app.questionnaireResponse.answers) {
        map[ans.questionId] = ans.value;
      }
    }
    return map;
  }, [app]);

  return (
    <AdoptionWorkspaceGuard>
      {({memberships, isManager}) => {
        if (
          !app ||
          !canViewAdoptionApplication(
            activeAccount,
            app,
            state.organizationMemberships
          )
        ) {
          return (
            <div className="bg-white border border-[#D5DDD8] rounded-[16px] p-6 sm:p-8 space-y-4 max-w-2xl">
              <div className="inline-flex items-center gap-2 text-xs font-bold text-[#1B4332]">
                <Lock className="w-4 h-4" aria-hidden="true" />
                <span>
                  {isIt ? 'Fascicolo riservato' : 'Confidential dossier'}
                </span>
              </div>
              <h1 className="kynexa-h3 text-[#171D26]">
                {!app
                  ? isIt
                    ? 'Candidatura non trovata'
                    : 'Application not found'
                  : isIt
                  ? 'Accesso non autorizzato a questa candidatura'
                  : 'Unauthorized access to this application'}
              </h1>
              <p className="text-sm text-[#3D4E45]">
                {isIt
                  ? 'Le candidature sono isolate per associazione e, per i volontari, limitate alle sole pratiche assegnate esplicitamente dal referente.'
                  : 'Applications are isolated per organization and, for volunteers, restricted strictly to applications assigned by a manager.'}
              </p>
              <button
                type="button"
                onClick={() => navigate('adoption_workspace')}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-[10px] bg-[#1B4332] text-[#F7F5F0] text-xs font-semibold cursor-pointer min-h-[40px]"
              >
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                <span>
                  {isIt ? 'Torna alle candidature' : 'Back to applications'}
                </span>
              </button>
            </div>
          );
        }

        const org = state.adoptionOrganizations.find(
          (o) => o.id === app.organizationId
        );
        const dog = state.adoptionDogs.find((d) => d.id === app.dogId);
        const orgTeam = state.organizationMemberships.filter(
          (m) => m.organizationId === app.organizationId && m.status === 'active'
        );
        const canManageThisOrg = memberships.some(
          (m) =>
            m.organizationId === app.organizationId && m.role === 'manager'
        );
        const privateNotes = getAuthorizedOrgPrivateNotes(
          activeAccount,
          app,
          state.adoptionPrivateNotes,
          state.organizationMemberships
        );
        const appEvents = state.adoptionApplicationEvents
          .filter((e) => e.applicationId === app.id)
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

        return (
          <div className="space-y-6">
            <div className="lg:hidden">
              <AdoptionWorkspaceNav variant="compact" />
            </div>

            <button
              type="button"
              onClick={() => navigate('adoption_workspace')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1B4332] hover:underline cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>
                {isIt ? 'Torna alla coda candidature' : 'Back to applications queue'}
              </span>
            </button>

            {/* Header Summary */}
            <header className="bg-white border border-[#D5DDD8] rounded-[16px] p-5 sm:p-6 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <p className="text-xs font-mono text-[#2D6A4F] font-bold tabular-nums">
                    {app.referenceCode} · {org?.name}
                  </p>
                  <h1 className="text-2xl font-display font-bold text-[#171D26]">
                    {app.applicantName} → {dog?.name}
                  </h1>
                  <p className="text-xs text-[#3D4E45]">
                    {app.city} · {app.applicantEmail}
                    {app.applicantPhone ? ` · ${app.applicantPhone}` : ''} ·{' '}
                    {app.applicantAccountId
                      ? isIt
                        ? 'Account KineXa collegato'
                        : 'Linked KineXa account'
                      : isIt
                      ? 'Candidatura senza account'
                      : 'Accountless application'}
                  </p>
                </div>
                <span className="px-3 py-1.5 rounded-[6px] bg-[#EDF4F0] border border-[#B7D4C3] text-xs font-bold text-[#1B4332]">
                  {getAdoptionApplicationStatusLabel(app.status, state.language)}
                </span>
              </div>

              <div className="p-3.5 rounded-[12px] bg-[#F7F5F0] border border-[#D5DDD8] text-xs text-[#3D4E45] flex flex-wrap items-center justify-between gap-2">
                <span>
                  {isIt ? 'Codice verifica simulato famiglia:' : 'Simulated family code:'}{' '}
                  <strong className="font-mono text-[#171D26]">
                    {app.verificationCodeSimulated}
                  </strong>
                </span>
                <button
                  type="button"
                  onClick={() => navigate('adoption_status', app.dogId)}
                  className="font-semibold text-[#1B4332] hover:underline cursor-pointer"
                >
                  {isIt
                    ? 'Apri vista stato famiglia'
                    : 'Open family status view'}
                </button>
              </div>
            </header>

            <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
              {/* Left 2 cols: Family Info, Questionnaire Answers, Workflow Actions */}
              <div className="xl:col-span-2 space-y-6">
                {/* Family Context */}
                <section className="bg-white border border-[#D5DDD8] rounded-[16px] p-5 sm:p-6 space-y-4">
                  <h2 className="text-base font-display font-bold text-[#171D26]">
                    {isIt ? 'Contesto familiare dichiarato' : 'Declared household context'}
                  </h2>
                  <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                    <div className="p-3 rounded-[10px] bg-[#F7F5F0]">
                      <dt className="font-bold text-[#3D4E45]">
                        {isIt ? 'Abitazione' : 'Housing'}
                      </dt>
                      <dd className="text-sm text-[#171D26] mt-0.5">
                        {app.housingType === 'apartment'
                          ? isIt
                            ? 'Appartamento'
                            : 'Apartment'
                          : app.housingType === 'house_with_yard'
                          ? isIt
                            ? 'Casa con giardino'
                            : 'House with yard'
                          : isIt
                          ? 'Contesto rurale'
                          : 'Rural context'}
                      </dd>
                    </div>
                    <div className="p-3 rounded-[10px] bg-[#F7F5F0]">
                      <dt className="font-bold text-[#3D4E45]">
                        {isIt ? 'Altri animali' : 'Other pets'}
                      </dt>
                      <dd className="text-sm text-[#171D26] mt-0.5">
                        {app.otherPetsSummary || (isIt ? 'Nessuno indicato' : 'None listed')}
                      </dd>
                    </div>
                    <div className="sm:col-span-2 p-3 rounded-[10px] bg-[#F7F5F0]">
                      <dt className="font-bold text-[#3D4E45]">
                        {isIt ? 'Nucleo e giornata tipo' : 'Household & daily routine'}
                      </dt>
                      <dd className="text-sm text-[#171D26] mt-0.5">
                        {app.householdSummary}
                      </dd>
                    </div>
                    <div className="sm:col-span-2 p-3 rounded-[10px] bg-[#F7F5F0]">
                      <dt className="font-bold text-[#3D4E45]">
                        {isIt ? 'Esperienza con i cani' : 'Dog experience'}
                      </dt>
                      <dd className="text-sm text-[#171D26] mt-0.5">
                        {app.experienceSummary}
                      </dd>
                    </div>
                    <div className="sm:col-span-2 p-3 rounded-[10px] bg-[#F7F5F0]">
                      <dt className="font-bold text-[#3D4E45]">
                        {isIt ? 'Motivazione' : 'Motivation'}
                      </dt>
                      <dd className="text-sm text-[#171D26] mt-0.5">
                        {app.motivation}
                      </dd>
                    </div>
                  </dl>

                  {app.clarificationPrompt && (
                    <div className="p-4 rounded-[12px] bg-[#EDF4F0] border border-[#B7D4C3] text-xs space-y-1.5">
                      <p className="font-bold text-[#1B4332]">
                        {isIt ? 'Richiesta chiarimenti inviata:' : 'Clarification sent:'}
                      </p>
                      <p className="text-[#171D26]">{app.clarificationPrompt}</p>
                      {app.clarificationReply && (
                        <>
                          <p className="font-bold text-[#1B4332] pt-2">
                            {isIt ? 'Risposta della famiglia:' : 'Family reply:'}
                          </p>
                          <p className="text-sm text-[#171D26]">
                            {app.clarificationReply}
                          </p>
                        </>
                      )}
                    </div>
                  )}
                </section>

                {/* Immutable Questionnaire Snapshot */}
                {responseVersion && (
                  <section className="bg-white border border-[#D5DDD8] rounded-[16px] p-5 sm:p-6 space-y-3">
                    <p className="text-xs text-[#3D4E45]">
                      {isIt
                        ? 'Risposte bloccate sulla versione esatta compilata al momento dell’invio (valutazione umana, nessun punteggio automatico).'
                        : 'Answers locked to the exact questionnaire version submitted (human review, zero automated scoring).'}
                    </p>
                    <QuestionnaireRenderer
                      version={responseVersion}
                      language={state.language}
                      mode="readonly"
                      values={responseAnswerMap}
                      idPrefix={`app-ro-${app.id}`}
                    />
                  </section>
                )}

                {/* Workflow Transitions */}
                <section className="bg-white border border-[#D5DDD8] rounded-[16px] p-5 sm:p-6 space-y-5">
                  <h2 className="text-base font-display font-bold text-[#171D26]">
                    {isIt ? 'Passaggi operativi dell’associazione' : 'Organization workflow actions'}
                  </h2>

                  {/* Manager volunteer assignment */}
                  {isManager && canManageThisOrg && (
                    <div className="p-4 rounded-[12px] bg-[#F7F5F0] border border-[#D5DDD8] space-y-2">
                      <label
                        htmlFor="assign-vol-select"
                        className="block text-xs font-bold text-[#171D26] inline-flex items-center gap-1.5"
                      >
                        <UserCheck className="w-4 h-4 text-[#1B4332]" aria-hidden="true" />
                        <span>
                          {isIt ? 'Assegna volontario della tua associazione' : 'Assign organization volunteer'}
                        </span>
                      </label>
                      <select
                        id="assign-vol-select"
                        value={app.assignedVolunteerAccountId || ''}
                        onChange={(e) => {
                          if (e.target.value) {
                            void assignAdoptionVolunteer(app.id, e.target.value);
                          }
                        }}
                        className="w-full px-3 py-2 rounded-[10px] border border-[#C6D1CA] bg-white text-xs text-[#171D26] min-h-[40px]"
                      >
                        <option value="">
                          {isIt ? 'Seleziona referente o volontario…' : 'Select manager or volunteer…'}
                        </option>
                        {orgTeam.map((m) => (
                          <option key={m.accountId} value={m.accountId}>
                            {m.displayName} ({m.role})
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {/* 1. Take in review */}
                  {canTransitionApplicationStatus(app.status, 'in_review') && (
                    <button
                      type="button"
                      onClick={() =>
                        void transitionAdoptionApplication(app.id, 'in_review')
                      }
                      className="px-4 py-2.5 rounded-[10px] border border-[#1B4332] bg-[#EDF4F0] hover:bg-[#D8F3DC] text-xs font-semibold text-[#1B4332] cursor-pointer min-h-[40px]"
                    >
                      {isIt ? 'Segna come "In valutazione"' : 'Mark as "In review"'}
                    </button>
                  )}

                  {/* 2. Request clarification */}
                  {canTransitionApplicationStatus(
                    app.status,
                    'clarification_requested'
                  ) && (
                    <div className="p-4 rounded-[12px] border border-[#D5DDD8] space-y-2">
                      <label className="block text-xs font-bold text-[#171D26] inline-flex items-center gap-1.5">
                        <MessageSquare className="w-3.5 h-3.5 text-[#2D6A4F]" aria-hidden="true" />
                        <span>
                          {isIt
                            ? 'Richiedi chiarimenti alla famiglia'
                            : 'Request clarification from family'}
                        </span>
                      </label>
                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          type="text"
                          value={clarificationPrompt}
                          onChange={(e) => setClarificationPrompt(e.target.value)}
                          placeholder={
                            isIt
                              ? 'Es. Come gestite le ore centrali della giornata?'
                              : 'e.g. How are midday hours organized?'
                          }
                          className="flex-1 px-3 py-2 rounded-[10px] border border-[#C6D1CA] text-xs text-[#171D26] min-h-[40px]"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            if (!clarificationPrompt.trim()) return;
                            void (async () => {
                              const res = await transitionAdoptionApplication(
                                app.id,
                                'clarification_requested',
                                {prompt: clarificationPrompt}
                              );
                              if (res.ok) setClarificationPrompt('');
                            })();
                          }}
                          className="px-4 py-2 rounded-[10px] bg-[#1B4332] hover:bg-[#2D6A4F] text-[#F7F5F0] text-xs font-semibold cursor-pointer min-h-[40px]"
                        >
                          {isIt ? 'Invia richiesta' : 'Send request'}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* 3. Schedule Interview */}
                  {canTransitionApplicationStatus(app.status, 'interview') && (
                    <div className="p-4 rounded-[12px] border border-[#D5DDD8] space-y-2">
                      <p className="text-xs font-bold text-[#171D26] inline-flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-[#2D6A4F]" aria-hidden="true" />
                        <span>{isIt ? 'Programma colloquio' : 'Schedule interview'}</span>
                      </p>
                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          type="text"
                          value={interviewLabel}
                          onChange={(e) => setInterviewLabel(e.target.value)}
                          className="flex-1 px-3 py-2 rounded-[10px] border border-[#C6D1CA] text-xs text-[#171D26] min-h-[40px]"
                        />
                        <select
                          value={interviewMode}
                          onChange={(e) =>
                            setInterviewMode(
                              e.target.value as 'in_person' | 'video' | 'phone'
                            )
                          }
                          className="px-3 py-2 rounded-[10px] border border-[#C6D1CA] bg-white text-xs text-[#171D26] min-h-[40px]"
                        >
                          <option value="in_person">
                            {isIt ? 'In presenza' : 'In person'}
                          </option>
                          <option value="video">{isIt ? 'Videochiamata' : 'Video'}</option>
                          <option value="phone">{isIt ? 'Telefono' : 'Phone'}</option>
                        </select>
                        <button
                          type="button"
                          onClick={() =>
                            void transitionAdoptionApplication(app.id, 'interview', {
                              interviewLabel,
                              interviewMode,
                            })
                          }
                          className="px-4 py-2 rounded-[10px] bg-[#1B4332] hover:bg-[#2D6A4F] text-[#F7F5F0] text-xs font-semibold cursor-pointer min-h-[40px]"
                        >
                          {isIt ? 'Fissa colloquio' : 'Set interview'}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* 4. Start Pre-affido */}
                  {canTransitionApplicationStatus(app.status, 'pre_affido') && (
                    <div className="p-4 rounded-[12px] border border-[#D5DDD8] space-y-2">
                      <p className="text-xs font-bold text-[#171D26]">
                        {isIt ? 'Avvia percorso di preaffido' : 'Start pre-adoption phase'}
                      </p>
                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          type="text"
                          value={preAffidoPeriod}
                          onChange={(e) => setPreAffidoPeriod(e.target.value)}
                          className="flex-1 px-3 py-2 rounded-[10px] border border-[#C6D1CA] text-xs text-[#171D26] min-h-[40px]"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            void transitionAdoptionApplication(app.id, 'pre_affido', {
                              preAffidoPeriod,
                            })
                          }
                          className="px-4 py-2 rounded-[10px] bg-[#1B4332] hover:bg-[#2D6A4F] text-[#F7F5F0] text-xs font-semibold cursor-pointer min-h-[40px]"
                        >
                          {isIt ? 'Avvia preaffido' : 'Start pre-adoption'}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* 5. Send Proposal */}
                  {canTransitionApplicationStatus(app.status, 'proposal') && (
                    <div className="p-4 rounded-[12px] border border-[#B7D4C3] bg-[#EDF4F0]/50 space-y-2">
                      <p className="text-xs font-bold text-[#1B4332] inline-flex items-center gap-1.5">
                        <Send className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>
                          {isIt
                            ? 'Invia proposta formale di affido'
                            : 'Send formal adoption proposal'}
                        </span>
                      </p>
                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          type="text"
                          value={proposalMessage}
                          onChange={(e) => setProposalMessage(e.target.value)}
                          className="flex-1 px-3 py-2 rounded-[10px] border border-[#C6D1CA] bg-white text-xs text-[#171D26] min-h-[40px]"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            void transitionAdoptionApplication(app.id, 'proposal', {
                              proposalMessage,
                            })
                          }
                          className="px-4 py-2 rounded-[10px] bg-[#1B4332] hover:bg-[#2D6A4F] text-[#F7F5F0] text-xs font-semibold cursor-pointer min-h-[40px]"
                        >
                          {isIt ? 'Invia proposta' : 'Send proposal'}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* 6. Complete Placement (ONLY after family acceptance!) */}
                  {app.status === 'accepted' && (
                    <div className="p-4 rounded-[14px] bg-[#EDF4F0] border-2 border-[#1B4332] space-y-3">
                      <div className="flex items-start gap-2">
                        <CheckCircle2
                          className="w-5 h-5 text-[#1B4332] shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <div className="space-y-1">
                          <h3 className="text-sm font-bold text-[#1B4332]">
                            {isIt
                              ? 'La famiglia ha accettato la proposta!'
                              : 'Family accepted the proposal!'}
                          </h3>
                          <p className="text-xs text-[#3D4E45]">
                            {isIt
                              ? 'Conferma il completamento dell’affido: il cane e l’appello passeranno a "Adottato", le altre candidature attive riceveranno un esito neutro rispettoso e la famiglia riceverà l’invito simulato a KineXa Life (note interne escluse).'
                              : 'Complete placement: the dog and listing move to "Adopted", competing applications close with a respectful neutral message, and the family receives a simulated KineXa Life invite (internal notes excluded).'}
                          </p>
                        </div>
                      </div>
                      <input
                        type="text"
                        value={handoverSummary}
                        onChange={(e) => setHandoverSummary(e.target.value)}
                        placeholder={
                          isIt
                            ? 'Riepilogo sintetico per la famiglia (facoltativo)…'
                            : 'Brief handover note for the family (optional)…'
                        }
                        className="w-full px-3 py-2 rounded-[10px] border border-[#C6D1CA] bg-white text-xs text-[#171D26] min-h-[40px]"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          void completeAdoptionPlacement(
                            app.id,
                            handoverSummary,
                            handoverSummary
                          )
                        }
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-[10px] bg-[#1B4332] hover:bg-[#2D6A4F] text-[#F7F5F0] text-xs font-semibold cursor-pointer min-h-[42px]"
                      >
                        <ClipboardCheck className="w-4 h-4" aria-hidden="true" />
                        <span>
                          {isIt ? 'Completa affido definitivamente' : 'Complete placement'}
                        </span>
                      </button>
                    </div>
                  )}

                  {/* Neutral negative closure */}
                  {canTransitionApplicationStatus(app.status, 'not_selected') && (
                    <div className="pt-2 border-t border-[#E5ECE8]">
                      <button
                        type="button"
                        onClick={() =>
                          void transitionAdoptionApplication(app.id, 'not_selected')
                        }
                        className="px-4 py-2 rounded-[10px] border border-[#D98276] bg-[#FFF4F2] text-xs font-semibold text-[#8A1F11] cursor-pointer min-h-[38px]"
                      >
                        {isIt
                          ? 'Chiudi con esito neutro rispettoso'
                          : 'Close with respectful neutral outcome'}
                      </button>
                    </div>
                  )}
                </section>
              </div>

              {/* Right Col: Private Internal Notes + Full Timeline */}
              <aside className="space-y-6">
                {/* Private Internal Notes */}
                <section className="bg-white border border-[#D5DDD8] rounded-[16px] p-5 space-y-4">
                  <div className="space-y-1">
                    <p className="kynexa-eyebrow text-[#1B4332] inline-flex items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>
                        {isIt
                          ? 'Note interne associazione'
                          : 'Private organization notes'}
                      </span>
                    </p>
                    <p className="text-[11px] text-[#3D4E45]">
                      {isIt
                        ? 'Visibili solo all’ente. Escluse da vista stato famiglia e dal futuro profilo Life.'
                        : 'Visible only to your organization. Excluded from family views and future Life profiles.'}
                    </p>
                  </div>

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      void (async () => {
                        const res = await addAdoptionPrivateNote(
                          app.id,
                          privateNoteText
                        );
                        if (res.ok) setPrivateNoteText('');
                      })();
                    }}
                    className="space-y-2"
                  >
                    <textarea
                      rows={3}
                      value={privateNoteText}
                      onChange={(e) => setPrivateNoteText(e.target.value)}
                      placeholder={
                        isIt
                          ? 'Osservazione riservata del volontario/referente…'
                          : 'Confidential volunteer/manager observation…'
                      }
                      className="w-full px-3 py-2 rounded-[10px] border border-[#C6D1CA] text-xs text-[#171D26]"
                    />
                    <button
                      type="submit"
                      className="w-full px-4 py-2 rounded-[10px] bg-[#1B4332] hover:bg-[#2D6A4F] text-[#F7F5F0] text-xs font-semibold cursor-pointer min-h-[38px]"
                    >
                      {isIt ? 'Salva nota privata' : 'Save private note'}
                    </button>
                  </form>

                  <div className="space-y-2.5">
                    {privateNotes.length === 0 ? (
                      <p className="text-xs text-[#3D4E45]">
                        {isIt ? 'Nessuna nota interna.' : 'No internal notes yet.'}
                      </p>
                    ) : (
                      privateNotes.map((n) => (
                        <div
                          key={n.id}
                          className="p-3 rounded-[10px] bg-[#F7F5F0] border border-[#D5DDD8] text-xs space-y-1"
                        >
                          <p className="font-bold text-[#171D26]">
                            {n.authorName} ·{' '}
                            {formatLocalDate(n.createdAt, state.language)}
                          </p>
                          <p className="text-[#3D4E45] leading-relaxed">
                            {n.content}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                </section>

                {/* Timeline */}
                <section className="bg-white border border-[#D5DDD8] rounded-[16px] p-5 space-y-3">
                  <h2 className="text-sm font-bold text-[#171D26] inline-flex items-center gap-1.5">
                    <Clock className="w-4 h-4 text-[#2D6A4F]" aria-hidden="true" />
                    <span>{isIt ? 'Cronologia eventi' : 'Event timeline'}</span>
                  </h2>
                  <ol className="space-y-2.5 border-l-2 border-[#D5DDD8] pl-3.5">
                    {appEvents.map((evt) => (
                      <li key={evt.id} className="space-y-0.5 text-xs">
                        <p className="text-[#3D4E45]">
                          {formatLocalDate(evt.createdAt, state.language)} ·{' '}
                          {evt.actorName}
                        </p>
                        <p className="font-semibold text-[#171D26]">
                          {isIt ? evt.titleIt : evt.titleEn}
                        </p>
                        {(evt.detailIt || evt.detailEn) && (
                          <p className="text-[#3D4E45]">
                            {isIt ? evt.detailIt : evt.detailEn}
                          </p>
                        )}
                      </li>
                    ))}
                  </ol>
                </section>
              </aside>
            </div>
          </div>
        );
      }}
    </AdoptionWorkspaceGuard>
  );
};
