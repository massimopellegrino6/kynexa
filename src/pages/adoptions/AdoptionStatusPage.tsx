import React, {useMemo, useState} from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Compass,
  GraduationCap,
  HeartHandshake,
  Lock,
  MessageSquare,
  PawPrint,
  Users,
} from 'lucide-react';
import {useKynexa} from '../../context/KynexaContext';
import type {RepositoryResult} from '../../services/repositories';
import type {PublicAdoptionStatusView} from '../../types/adoptions';
import {formatLocalDate} from '../../utils/dateUtils';
import {getAdoptionApplicationStatusLabel} from '../../utils/adoptionUtils';

export const AdoptionStatusPage: React.FC = () => {
  const {
    state,
    nav,
    navigate,
    lookupAdoptionApplicationStatus,
    respondAdoptionClarification,
    respondAdoptionProposal,
    withdrawAdoptionApplication,
    activateAdoptionLifeProfile,
  } = useKynexa();
  const isIt = state.language === 'it';

  const dog = state.adoptionDogs.find((d) => d.id === nav.detailId);
  const [referenceCode, setReferenceCode] = useState('');
  const [contactMatch, setContactMatch] = useState('');
  const [hasSearched, setHasSearched] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [lookupResult, setLookupResult] =
    useState<RepositoryResult<PublicAdoptionStatusView> | null>(null);
  const [clarificationReply, setClarificationReply] = useState('');
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  const demoQuickExamples = useMemo(() => {
    return state.adoptionApplications
      .filter((a) => !dog || a.dogId === dog.id)
      .slice(0, 3);
  }, [state.adoptionApplications, dog]);

  const runLookup = async (ref: string, match: string) => {
    setIsSearching(true);
    setHasSearched(true);
    try {
      const res = await lookupAdoptionApplicationStatus({
        referenceCode: ref,
        contactMatch: match,
        dogId: dog?.id,
      });
      setLookupResult(res);
    } finally {
      setIsSearching(false);
    }
  };

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionMessage(null);
    await runLookup(referenceCode, contactMatch);
  };

  const view = lookupResult?.ok ? lookupResult.data : undefined;

  return (
    <div className="bg-[#F7F5F0] min-h-screen py-8 sm:py-10 px-5">
      <div className="max-w-3xl mx-auto space-y-6">
        <button
          type="button"
          onClick={() =>
            dog ? navigate('adoption_detail', dog.id) : navigate('adoptions')
          }
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1B4332] hover:underline cursor-pointer min-h-[36px]"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>
            {dog
              ? isIt
                ? `Torna a ${dog.name}`
                : `Back to ${dog.name}`
              : isIt
              ? 'Torna alle Adozioni'
              : 'Back to Adoptions'}
          </span>
        </button>

        <header className="bg-white border border-[#D5DDD8] rounded-[16px] p-6 space-y-2">
          <p className="kynexa-eyebrow text-[#2D6A4F]">
            {isIt ? 'Accesso simulato allo stato' : 'Simulated status lookup'}
          </p>
          <h1 className="text-2xl font-display font-bold text-[#171D26]">
            {isIt
              ? 'Controlla l’avanzamento della candidatura'
              : 'Check your application progress'}
          </h1>
          <p className="text-xs text-[#3D4E45] leading-relaxed">
            {isIt
              ? 'Inserisci il codice riferimento della ricevuta e l’e-mail (oppure il codice verifica simulato). Per riservatezza le note interne dei volontari e le altre candidature non sono accessibili.'
              : 'Enter your receipt reference code and email (or simulated verification code). Internal volunteer notes and other families’ applications remain strictly private.'}
          </p>
        </header>

        <form
          onSubmit={handleLookup}
          className="bg-white border border-[#D5DDD8] rounded-[16px] p-6 space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="ado-status-ref"
                className="block text-xs font-semibold text-[#171D26] mb-1"
              >
                {isIt ? 'Codice riferimento' : 'Reference code'}
              </label>
              <input
                id="ado-status-ref"
                type="text"
                required
                value={referenceCode}
                onChange={(e) => setReferenceCode(e.target.value)}
                placeholder="ADO-2027-1042"
                className="w-full px-3 py-2 rounded-[10px] border border-[#C6D1CA] font-mono text-sm text-[#171D26] min-h-[42px]"
              />
            </div>
            <div>
              <label
                htmlFor="ado-status-verify"
                className="block text-xs font-semibold text-[#171D26] mb-1"
              >
                {isIt
                  ? 'E-mail oppure codice verifica'
                  : 'Email or verification code'}
              </label>
              <input
                id="ado-status-verify"
                type="text"
                required
                value={contactMatch}
                onChange={(e) => setContactMatch(e.target.value)}
                placeholder="elena.conti@esempio.it / 9034"
                className="w-full px-3 py-2 rounded-[10px] border border-[#C6D1CA] text-sm text-[#171D26] min-h-[42px]"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {demoQuickExamples.map((ex) => (
                <button
                  key={ex.id}
                  type="button"
                  onClick={() => {
                    setReferenceCode(ex.referenceCode);
                    setContactMatch(ex.verificationCodeSimulated);
                    setActionMessage(null);
                    void runLookup(ex.referenceCode, ex.verificationCodeSimulated);
                  }}
                  className="px-2.5 py-1.5 rounded-[8px] border border-[#D5DDD8] bg-[#F7F5F0] hover:bg-[#EDF4F0] text-[11px] font-mono text-[#1B4332] cursor-pointer"
                >
                  Demo: {ex.referenceCode} ({ex.verificationCodeSimulated})
                </button>
              ))}
            </div>
            <button
              type="submit"
              disabled={isSearching}
              className="px-5 py-2.5 rounded-[10px] bg-[#1B4332] hover:bg-[#2D6A4F] text-[#F7F5F0] text-xs font-semibold cursor-pointer min-h-[42px] disabled:opacity-60"
            >
              {isSearching
                ? isIt
                  ? 'Verifica in corso…'
                  : 'Checking…'
                : isIt
                ? 'Visualizza stato'
                : 'View status'}
            </button>
          </div>
        </form>

        {hasSearched && lookupResult && !lookupResult.ok && (
          <div
            role="alert"
            className="p-4 rounded-[12px] bg-[#FFF4F2] border border-[#D98276] text-xs font-semibold text-[#8A1F11]"
          >
            {isIt ? lookupResult.messageIt : lookupResult.messageEn}
          </div>
        )}

        {actionMessage && (
          <div
            role="status"
            className="p-4 rounded-[12px] bg-[#EDF4F0] border border-[#B7D4C3] text-xs font-semibold text-[#1B4332]"
          >
            {actionMessage}
          </div>
        )}

        {view && (
          <div className="space-y-6">
            {/* Summary Card */}
            <section className="bg-white border border-[#D5DDD8] rounded-[16px] p-6 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#E5ECE8]">
                <div className="space-y-1">
                  <p className="text-xs font-mono text-[#3D4E45] tabular-nums">
                    {view.referenceCode} · {view.organizationName}
                  </p>
                  <h2 className="text-xl font-display font-bold text-[#171D26]">
                    {view.dogName} — {view.applicantName}
                  </h2>
                  {view.assignedVolunteerFirstName && (
                    <p className="text-xs text-[#3D4E45]">
                      {isIt ? 'Volontario referente:' : 'Assigned volunteer:'}{' '}
                      <span className="font-semibold text-[#171D26]">
                        {view.assignedVolunteerFirstName}
                      </span>
                    </p>
                  )}
                </div>
                <span className="px-3 py-1.5 rounded-[6px] bg-[#EDF4F0] border border-[#B7D4C3] text-[#1B4332] text-xs font-bold">
                  {getAdoptionApplicationStatusLabel(view.status, state.language)}
                </span>
              </div>

              {/* Clarification Prompt & Reply */}
              {view.canRespondClarification && view.clarificationPrompt && (
                <div className="p-4 rounded-[12px] bg-[#EDF4F0]/70 border border-[#B7D4C3] space-y-3">
                  <div className="flex items-start gap-2">
                    <MessageSquare
                      className="w-4 h-4 text-[#1B4332] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <div className="space-y-1">
                      <p className="text-xs font-bold text-[#1B4332]">
                        {isIt
                          ? 'Chiarimento richiesto dall’associazione'
                          : 'Clarification requested by organization'}
                      </p>
                      <p className="text-sm text-[#171D26]">
                        {view.clarificationPrompt}
                      </p>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <textarea
                      rows={3}
                      value={clarificationReply}
                      onChange={(e) => setClarificationReply(e.target.value)}
                      placeholder={
                        isIt
                          ? 'Scrivi qui la tua risposta per il volontario…'
                          : 'Write your reply for the volunteer here…'
                      }
                      className="w-full px-3 py-2 rounded-[10px] border border-[#C6D1CA] bg-white text-sm text-[#171D26]"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        void (async () => {
                          const res = await respondAdoptionClarification(
                            view.applicationId,
                            clarificationReply,
                            {referenceCode, contactMatch}
                          );
                          setActionMessage(isIt ? res.messageIt : res.messageEn);
                          if (res.ok) {
                            setClarificationReply('');
                            await runLookup(referenceCode, contactMatch);
                          }
                        })();
                      }}
                      className="px-4 py-2 rounded-[10px] bg-[#1B4332] hover:bg-[#2D6A4F] text-[#F7F5F0] text-xs font-semibold cursor-pointer min-h-[40px]"
                    >
                      {isIt ? 'Invia risposta chiarimenti' : 'Send clarification reply'}
                    </button>
                  </div>
                </div>
              )}

              {/* Interview & Pre-affido details */}
              {view.interviewSummary && (
                <div className="p-3.5 rounded-[12px] bg-[#F7F5F0] border border-[#D5DDD8] text-xs space-y-1">
                  <p className="font-bold text-[#171D26]">
                    {isIt ? 'Dettagli colloquio' : 'Interview details'}
                  </p>
                  <p className="text-[#3D4E45]">
                    {view.interviewSummary.scheduledLabel}
                  </p>
                  {view.interviewSummary.notesForFamily && (
                    <p className="text-[#171D26]">
                      {view.interviewSummary.notesForFamily}
                    </p>
                  )}
                </div>
              )}

              {view.preAffidoSummary && (
                <div className="p-3.5 rounded-[12px] bg-[#F7F5F0] border border-[#D5DDD8] text-xs space-y-1">
                  <p className="font-bold text-[#171D26]">
                    {isIt ? 'Percorso preaffido' : 'Pre-adoption guidance'}
                  </p>
                  <p className="text-[#3D4E45]">
                    {view.preAffidoSummary.periodLabel}
                    {view.preAffidoSummary.volunteerSupportName
                      ? ` · ${view.preAffidoSummary.volunteerSupportName}`
                      : ''}
                  </p>
                  {view.preAffidoSummary.guidanceForFamily && (
                    <p className="text-[#171D26]">
                      {view.preAffidoSummary.guidanceForFamily}
                    </p>
                  )}
                </div>
              )}

              {/* Proposal acceptance / decline */}
              {view.canRespondProposal && view.proposalSummary && (
                <div className="p-4 rounded-[12px] bg-[#EDF4F0] border border-[#2D6A4F] space-y-3">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#1B4332]">
                    {isIt ? 'Proposta di affido' : 'Adoption proposal'}
                  </p>
                  <p className="text-sm text-[#171D26]">
                    {view.proposalSummary.messageForFamily}
                  </p>
                  <div className="flex flex-wrap gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        void (async () => {
                          const res = await respondAdoptionProposal(
                            view.applicationId,
                            'accept',
                            {referenceCode, contactMatch}
                          );
                          setActionMessage(isIt ? res.messageIt : res.messageEn);
                          if (res.ok) {
                            await runLookup(referenceCode, contactMatch);
                          }
                        })();
                      }}
                      className="px-4 py-2.5 rounded-[10px] bg-[#1B4332] hover:bg-[#2D6A4F] text-[#F7F5F0] text-xs font-semibold cursor-pointer min-h-[42px]"
                    >
                      {isIt ? 'Accetta proposta di affido' : 'Accept proposal'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        void (async () => {
                          const res = await respondAdoptionProposal(
                            view.applicationId,
                            'decline',
                            {referenceCode, contactMatch}
                          );
                          setActionMessage(isIt ? res.messageIt : res.messageEn);
                          if (res.ok) {
                            await runLookup(referenceCode, contactMatch);
                          }
                        })();
                      }}
                      className="px-4 py-2.5 rounded-[10px] border border-[#C6D1CA] bg-white hover:bg-[#F7F5F0] text-[#171D26] text-xs font-semibold cursor-pointer min-h-[42px]"
                    >
                      {isIt
                        ? 'Chiedi ulteriore confronto'
                        : 'Request further discussion'}
                    </button>
                  </div>
                </div>
              )}

              {/* Neutral outcome when concluded */}
              {(view.neutralOutcomeMessageIt || view.neutralOutcomeMessageEn) && (
                <div className="p-4 rounded-[12px] bg-[#F7F5F0] border border-[#D5DDD8] text-xs text-[#3D4E45] leading-relaxed">
                  {isIt
                    ? view.neutralOutcomeMessageIt
                    : view.neutralOutcomeMessageEn}
                </div>
              )}

              {/* Completed placement -> Life profile activation + Optional post-adoption links */}
              {view.status === 'completed' && (
                <div className="p-5 rounded-[14px] bg-[#EDF4F0] border border-[#B7D4C3] space-y-4">
                  <div className="flex items-start gap-2.5">
                    <CheckCircle2
                      className="w-5 h-5 text-[#1B4332] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <div className="space-y-1">
                      <h3 className="text-sm font-bold text-[#1B4332]">
                        {isIt
                          ? 'Affido completato · KineXa Life (invito simulato)'
                          : 'Placement completed · KineXa Life (simulated invite)'}
                      </h3>
                      <p className="text-xs text-[#3D4E45] leading-relaxed">
                        {view.canActivateLifeProfile
                          ? isIt
                            ? `Puoi attivare volontariamente la scheda KineXa Life per ${view.dogName} nella tua Area Personale. Note interne dell’associazione e risposte al questionario restano escluse.`
                            : `You may optionally activate ${view.dogName}’s KineXa Life profile in your Personal Area. Organization internal notes and questionnaire answers remain excluded.`
                          : isIt
                          ? `La scheda Life di ${view.dogName} è attiva nella tua Area Personale.`
                          : `${view.dogName}’s Life profile is active in your Personal Area.`}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2.5">
                    {view.canActivateLifeProfile ? (
                      <button
                        type="button"
                        onClick={() => {
                          void (async () => {
                            const res = await activateAdoptionLifeProfile(
                              view.applicationId,
                              {referenceCode, contactMatch}
                            );
                            setActionMessage(isIt ? res.messageIt : res.messageEn);
                            if (res.ok) {
                              await runLookup(referenceCode, contactMatch);
                            }
                          })();
                        }}
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-[10px] bg-[#1B4332] hover:bg-[#2D6A4F] text-[#F7F5F0] text-xs font-semibold cursor-pointer min-h-[42px]"
                      >
                        <PawPrint className="w-4 h-4" aria-hidden="true" />
                        <span>
                          {isIt
                            ? `Attiva profilo Life per ${view.dogName}`
                            : `Activate Life profile for ${view.dogName}`}
                        </span>
                      </button>
                    ) : view.lifeDogId ? (
                      <button
                        type="button"
                        onClick={() => navigate('my_dogs')}
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-[10px] bg-[#1B4332] hover:bg-[#2D6A4F] text-[#F7F5F0] text-xs font-semibold cursor-pointer min-h-[42px]"
                      >
                        <PawPrint className="w-4 h-4" aria-hidden="true" />
                        <span>
                          {isIt ? 'Apri I miei cani in Area Personale' : 'Open My dogs'}
                        </span>
                      </button>
                    ) : null}
                  </div>

                  {/* Post-adoption ONLY optional user-initiated links */}
                  <div className="pt-3 border-t border-[#B7D4C3] space-y-2">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#3D4E45]">
                      {isIt
                        ? 'Strumenti facoltativi per i primi mesi insieme'
                        : 'Optional tools for your first months together'}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => navigate('academy')}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-[8px] border border-[#B7D4C3] bg-white hover:bg-[#F7F5F0] text-xs font-semibold text-[#1B4332] cursor-pointer"
                      >
                        <GraduationCap className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Academy</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => navigate('orientation')}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-[8px] border border-[#B7D4C3] bg-white hover:bg-[#F7F5F0] text-xs font-semibold text-[#1B4332] cursor-pointer"
                      >
                        <Compass className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{isIt ? 'Orientamento' : 'Orientation'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => navigate('professionals')}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-[8px] border border-[#B7D4C3] bg-white hover:bg-[#F7F5F0] text-xs font-semibold text-[#1B4332] cursor-pointer"
                      >
                        <Users className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{isIt ? 'Professionisti' : 'Professionals'}</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Timeline */}
              <div className="space-y-3 pt-2">
                <h3 className="text-sm font-bold text-[#171D26] inline-flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-[#2D6A4F]" aria-hidden="true" />
                  <span>{isIt ? 'Cronologia del percorso' : 'Application timeline'}</span>
                </h3>
                <ol className="space-y-2.5 border-l-2 border-[#D5DDD8] pl-4">
                  {view.visibleTimeline.map((evt) => (
                    <li key={evt.id} className="space-y-0.5">
                      <p className="text-xs text-[#3D4E45]">
                        {formatLocalDate(evt.createdAt, state.language)} · {evt.actorName}
                      </p>
                      <p className="text-sm font-semibold text-[#171D26]">
                        {isIt ? evt.titleIt : evt.titleEn}
                      </p>
                      {(evt.detailIt || evt.detailEn) && (
                        <p className="text-xs text-[#3D4E45]">
                          {isIt ? evt.detailIt : evt.detailEn}
                        </p>
                      )}
                    </li>
                  ))}
                </ol>
              </div>

              <div className="pt-4 border-t border-[#E5ECE8] flex flex-wrap items-center justify-between gap-3">
                <span className="inline-flex items-center gap-1.5 text-[11px] text-[#3D4E45]">
                  <Lock className="w-3.5 h-3.5 text-[#2D6A4F]" aria-hidden="true" />
                  <span>
                    {isIt
                      ? 'Note interne associazione e altre famiglie rigorosamente escluse'
                      : 'Internal notes and other applicants strictly excluded'}
                  </span>
                </span>

                {view.canWithdraw && (
                  <button
                    type="button"
                    onClick={() => {
                      void (async () => {
                        const res = await withdrawAdoptionApplication(
                          view.applicationId,
                          {referenceCode, contactMatch}
                        );
                        setActionMessage(isIt ? res.messageIt : res.messageEn);
                        if (res.ok) {
                          await runLookup(referenceCode, contactMatch);
                        }
                      })();
                    }}
                    className="px-4 py-2 rounded-[10px] border border-[#C6D1CA] bg-white hover:bg-[#FFF4F2] text-xs font-semibold text-[#8A1F11] cursor-pointer min-h-[38px]"
                  >
                    <HeartHandshake className="w-3.5 h-3.5 inline mr-1.5" aria-hidden="true" />
                    {isIt ? 'Ritira candidatura' : 'Withdraw application'}
                  </button>
                )}
              </div>
            </section>
          </div>
        )}
      </div>
    </div>
  );
};
