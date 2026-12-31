import React, {useMemo, useState} from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  ClipboardCheck,
  Compass,
  Info,
  ShieldCheck,
} from 'lucide-react';
import {QuestionnaireRenderer} from '../../components/pro/QuestionnaireRenderer';
import {useKynexa} from '../../context/KynexaContext';
import type {AdoptionApplication} from '../../types/adoptions';
import type {
  QuestionnaireAnswerItem,
  QuestionnaireAnswerValue,
} from '../../types/questionnaires';
import {
  isAdoptionListingOpenForApplications,
  resolveActiveAdoptionQuestionnaire,
} from '../../utils/adoptionUtils';
import {validateQuestionnaireAnswers} from '../../utils/questionnaireUtils';

export const AdoptionApplyPage: React.FC = () => {
  const {state, nav, activeAccount, navigate, submitAdoptionApplication} =
    useKynexa();
  const isIt = state.language === 'it';

  const dog = state.adoptionDogs.find((d) => d.id === nav.detailId);
  const listing = dog
    ? state.adoptionListings.find((l) => l.dogId === dog.id)
    : undefined;
  const org = dog
    ? state.adoptionOrganizations.find((o) => o.id === dog.organizationId)
    : undefined;

  const isOrgActor = state.organizationMemberships.some(
    (m) => m.accountId === activeAccount.id && m.status === 'active'
  );

  const [applyWithoutAccount, setApplyWithoutAccount] = useState(
    !isOrgActor && activeAccount.id === 'acc_non_owner' ? false : true
  );
  const [applicantName, setApplicantName] = useState(
    isOrgActor ? '' : activeAccount.name
  );
  const [applicantEmail, setApplicantEmail] = useState(
    isOrgActor ? '' : activeAccount.email
  );
  const [applicantPhone, setApplicantPhone] = useState('');
  const [contactVerifiedSimulated, setContactVerifiedSimulated] = useState(false);
  const [city, setCity] = useState(isOrgActor ? '' : activeAccount.city);
  const [housingType, setHousingType] = useState<
    AdoptionApplication['housingType']
  >('apartment');
  const [householdSummary, setHouseholdSummary] = useState('');
  const [otherPetsSummary, setOtherPetsSummary] = useState('');
  const [experienceSummary, setExperienceSummary] = useState('');
  const [motivation, setMotivation] = useState('');
  const [optionalNotes, setOptionalNotes] = useState('');

  const [answerMap, setAnswerMap] = useState<
    Record<string, QuestionnaireAnswerValue>
  >({});
  const [questionErrors, setQuestionErrors] = useState<Record<string, string>>(
    {}
  );
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedReceipt, setSubmittedReceipt] =
    useState<AdoptionApplication | null>(null);

  const resolvedQ = useMemo(
    () =>
      dog
        ? resolveActiveAdoptionQuestionnaire(
            dog.organizationId,
            dog.id,
            state.adoptionQuestionnaires,
            state.adoptionQuestionnaireAssignments
          )
        : null,
    [
      dog,
      state.adoptionQuestionnaires,
      state.adoptionQuestionnaireAssignments,
    ]
  );

  if (!dog || !listing || !org) {
    return (
      <div className="bg-[#F7F5F0] min-h-[70vh] py-12 px-5">
        <div className="max-w-xl mx-auto bg-white border border-[#D5DDD8] rounded-[16px] p-6 text-center space-y-4">
          <h1 className="kynexa-h3 text-[#171D26]">
            {isIt ? 'Appello non trovato' : 'Appeal not found'}
          </h1>
          <button
            type="button"
            onClick={() => navigate('adoptions')}
            className="px-5 py-2.5 rounded-[10px] bg-[#1B4332] text-[#F7F5F0] text-xs font-semibold cursor-pointer min-h-[42px]"
          >
            {isIt ? 'Torna alle Adozioni' : 'Back to Adoptions'}
          </button>
        </div>
      </div>
    );
  }

  const listingOpen = isAdoptionListingOpenForApplications(listing, dog);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setFormError(null);
    setQuestionErrors({});

    const answerItems: QuestionnaireAnswerItem[] = resolvedQ
      ? resolvedQ.version.questions
          .map((q) => ({questionId: q.id, value: answerMap[q.id]}))
          .filter((item) => item.value !== undefined)
      : [];

    if (resolvedQ) {
      const issues = validateQuestionnaireAnswers(resolvedQ.version, answerItems);
      if (issues.length > 0) {
        const nextErrors: Record<string, string> = {};
        for (const issue of issues) {
          if (issue.questionId) {
            nextErrors[issue.questionId] = isIt
              ? issue.messageIt
              : issue.messageEn;
          }
        }
        setQuestionErrors(nextErrors);
        setFormError(isIt ? issues[0].messageIt : issues[0].messageEn);
        return;
      }
    }

    setIsSubmitting(true);
    try {
      const res = await submitAdoptionApplication({
        listingId: listing.id,
        applicantAccountId: applyWithoutAccount ? undefined : activeAccount.id,
        applicantName,
        applicantEmail,
        applicantPhone,
        contactVerifiedSimulated,
        city,
        housingType,
        householdSummary,
        otherPetsSummary,
        experienceSummary,
        motivation,
        optionalNotes,
        questionnaireId: resolvedQ?.questionnaire.id,
        questionnaireVersionId: resolvedQ?.version.id,
        questionnaireAnswers: answerItems,
      });

      if (!res.ok || !res.application) {
        setFormError(isIt ? res.messageIt : res.messageEn);
        return;
      }

      setSubmittedReceipt(res.application);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (submittedReceipt) {
    return (
      <div className="bg-[#F7F5F0] min-h-screen py-10 px-5">
        <div className="max-w-2xl mx-auto bg-white border border-[#B7D4C3] rounded-[20px] p-6 sm:p-8 space-y-6">
          <div className="flex items-start gap-3">
            <CheckCircle2
              className="w-7 h-7 text-[#1B4332] shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div className="space-y-1">
              <p className="kynexa-eyebrow text-[#2D6A4F]">
                {isIt ? 'Ricevuta candidatura adozione' : 'Adoption application receipt'}
              </p>
              <h1 className="text-2xl font-display font-bold text-[#171D26]">
                {isIt
                  ? `Candidatura inviata per ${dog.name}`
                  : `Application sent for ${dog.name}`}
              </h1>
              <p className="text-sm text-[#3D4E45]">
                {isIt
                  ? `Questa candidatura è stata registrata senza richiedere alcun account presso ${org.name}. Conserva il codice di riferimento e il codice verifica simulato.`
                  : `This application was recorded without requiring an account with ${org.name}. Keep your reference code and simulated verification code.`}
              </p>
            </div>
          </div>

          <div className="p-5 rounded-[14px] bg-[#EDF4F0] border border-[#B7D4C3] grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#3D4E45]">
                {isIt ? 'Codice riferimento unico' : 'Unique reference code'}
              </p>
              <p className="text-xl font-mono font-bold text-[#1B4332] tabular-nums mt-0.5">
                {submittedReceipt.referenceCode}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#3D4E45]">
                {isIt ? 'Codice verifica simulato' : 'Simulated verification code'}
              </p>
              <p className="text-xl font-mono font-bold text-[#1B4332] tabular-nums mt-0.5">
                {submittedReceipt.verificationCodeSimulated}
              </p>
            </div>
          </div>

          <div className="p-4 rounded-[12px] bg-[#F7F5F0] border border-[#D5DDD8] text-xs text-[#3D4E45] space-y-1">
            <p className="font-semibold text-[#171D26]">
              {isIt ? 'Promemoria importante' : 'Important reminder'}
            </p>
            <p>
              {isIt
                ? 'L’invio della candidatura non garantisce l’affido né avvia iscrizioni commerciali. Potrai seguire ogni aggiornamento (eventuali chiarimenti, colloquio, preaffido) inserendo il riferimento qui sopra.'
                : 'Submitting an application does not guarantee placement and creates no marketing subscriptions. Track every update using the reference above.'}
            </p>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="button"
              onClick={() => navigate('adoption_status', dog.id)}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-[12px] bg-[#1B4332] hover:bg-[#2D6A4F] text-[#F7F5F0] text-xs font-semibold cursor-pointer min-h-[44px]"
            >
              <Compass className="w-4 h-4" aria-hidden="true" />
              <span>
                {isIt
                  ? 'Apri verifica stato candidatura'
                  : 'Open application status check'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => navigate('adoption_detail', dog.id)}
              className="px-4 py-3 rounded-[12px] border border-[#D5DDD8] bg-white hover:bg-[#F7F5F0] text-[#171D26] text-xs font-semibold cursor-pointer min-h-[44px]"
            >
              {isIt ? `Torna alla scheda di ${dog.name}` : `Back to ${dog.name}`}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#F7F5F0] min-h-screen py-8 sm:py-10 px-5">
      <div className="max-w-3xl mx-auto space-y-6">
        <button
          type="button"
          onClick={() => navigate('adoption_detail', dog.id)}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1B4332] hover:underline cursor-pointer min-h-[36px]"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>{isIt ? `Torna a ${dog.name}` : `Back to ${dog.name}`}</span>
        </button>

        <header className="bg-white border border-[#D5DDD8] rounded-[16px] p-6 space-y-3">
          <p className="kynexa-eyebrow text-[#2D6A4F]">{org.name}</p>
          <h1 className="text-2xl sm:text-3xl font-display font-bold text-[#171D26]">
            {isIt
              ? `Candidatura conoscitiva per ${dog.name}`
              : `Adoption application for ${dog.name}`}
          </h1>
          <div className="p-3.5 rounded-[12px] bg-[#EDF4F0] border border-[#B7D4C3] text-xs text-[#1B4332] flex items-start gap-2.5">
            <Info className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <p className="leading-relaxed">
              {isIt
                ? 'La candidatura non garantisce l’affido. Non occorre creare un account: riceverai subito una ricevuta con codice di riferimento per monitorare il percorso e rispondere a eventuali chiarimenti.'
                : 'Applying does not guarantee placement. No account is required: you will immediately receive a receipt with a reference code to track progress and respond to clarifications.'}
            </p>
          </div>
        </header>

        {!listingOpen ? (
          <div className="bg-white border border-[#D5DDD8] rounded-[16px] p-6 space-y-3">
            <h2 className="text-lg font-display font-bold text-[#171D26]">
              {isIt
                ? 'Candidature momentaneamente non disponibili'
                : 'Applications currently closed'}
            </h2>
            <p className="text-sm text-[#3D4E45]">
              {isIt
                ? 'Questo appello risulta sospeso, in preaffido o chiuso. Non è possibile inviare nuove candidature.'
                : 'This appeal is paused, in pre-adoption, or closed. New applications cannot be submitted.'}
            </p>
            <button
              type="button"
              onClick={() => navigate('adoption_follow', dog.id)}
              className="px-4 py-2.5 rounded-[10px] bg-[#1B4332] text-[#F7F5F0] text-xs font-semibold cursor-pointer min-h-[40px]"
            >
              {isIt ? 'Segui comunque la sua storia' : 'Follow their story instead'}
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6">
            <section className="bg-white border border-[#D5DDD8] rounded-[16px] p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E5ECE8]">
                <h2 className="text-base font-display font-bold text-[#171D26]">
                  {isIt ? 'Dati della famiglia (senza account)' : 'Household details (accountless)'}
                </h2>
                <label className="inline-flex items-center gap-2 text-xs text-[#3D4E45] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={applyWithoutAccount}
                    onChange={(e) => setApplyWithoutAccount(e.target.checked)}
                    className="rounded border-[#C6D1CA] accent-[#1B4332]"
                  />
                  <span>
                    {isIt
                      ? 'Invia senza collegare un account KineXa'
                      : 'Submit without linking a KineXa account'}
                  </span>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="ado-name"
                    className="block text-xs font-semibold text-[#171D26] mb-1"
                  >
                    {isIt ? 'Nome e cognome *' : 'Full name *'}
                  </label>
                  <input
                    id="ado-name"
                    type="text"
                    required
                    value={applicantName}
                    onChange={(e) => setApplicantName(e.target.value)}
                    placeholder={isIt ? 'Es. Chiara Bianchi' : 'e.g. Chiara Bianchi'}
                    className="w-full px-3 py-2 rounded-[10px] border border-[#C6D1CA] text-sm text-[#171D26] min-h-[42px]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="ado-city"
                    className="block text-xs font-semibold text-[#171D26] mb-1"
                  >
                    {isIt ? 'Città di residenza *' : 'City *'}
                  </label>
                  <input
                    id="ado-city"
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder={isIt ? 'Es. Bologna' : 'e.g. Bologna'}
                    className="w-full px-3 py-2 rounded-[10px] border border-[#C6D1CA] text-sm text-[#171D26] min-h-[42px]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="ado-email"
                    className="block text-xs font-semibold text-[#171D26] mb-1"
                  >
                    {isIt ? 'E-mail di riferimento *' : 'Contact email *'}
                  </label>
                  <input
                    id="ado-email"
                    type="email"
                    required
                    value={applicantEmail}
                    onChange={(e) => setApplicantEmail(e.target.value)}
                    placeholder="nome@esempio.it"
                    className="w-full px-3 py-2 rounded-[10px] border border-[#C6D1CA] text-sm text-[#171D26] min-h-[42px]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="ado-phone"
                    className="block text-xs font-semibold text-[#171D26] mb-1"
                  >
                    {isIt ? 'Telefono (facoltativo)' : 'Phone (optional)'}
                  </label>
                  <input
                    id="ado-phone"
                    type="tel"
                    value={applicantPhone}
                    onChange={(e) => setApplicantPhone(e.target.value)}
                    placeholder="+39 340 …"
                    className="w-full px-3 py-2 rounded-[10px] border border-[#C6D1CA] text-sm text-[#171D26] min-h-[42px]"
                  />
                </div>
              </div>

              <div className="p-3.5 rounded-[12px] bg-[#F7F5F0] border border-[#D5DDD8] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-0.5 text-xs">
                  <p className="font-semibold text-[#171D26] inline-flex items-center gap-1.5">
                    <ClipboardCheck className="w-4 h-4 text-[#1B4332]" aria-hidden="true" />
                    <span>
                      {isIt
                        ? 'Verifica simulata del recapito (Demo Mode)'
                        : 'Simulated contact verification (Demo Mode)'}
                    </span>
                  </p>
                  <p className="text-[#3D4E45]">
                    {isIt
                      ? 'Nessuna e-mail reale verrà spedita in questa dimostrazione.'
                      : 'No real email will be sent in this demo prototype.'}
                  </p>
                </div>
                <label className="inline-flex items-center gap-2 px-3 py-2 rounded-[10px] bg-white border border-[#C6D1CA] text-xs font-semibold text-[#171D26] cursor-pointer shrink-0">
                  <input
                    type="checkbox"
                    checked={contactVerifiedSimulated}
                    onChange={(e) =>
                      setContactVerifiedSimulated(e.target.checked)
                    }
                    className="rounded border-[#C6D1CA] accent-[#1B4332]"
                  />
                  <span>
                    {contactVerifiedSimulated
                      ? isIt
                        ? 'Recapito verificato'
                        : 'Verified'
                      : isIt
                      ? 'Conferma recapito *'
                      : 'Confirm contact *'}
                  </span>
                </label>
              </div>
            </section>

            <section className="bg-white border border-[#D5DDD8] rounded-[16px] p-6 space-y-4">
              <h2 className="text-base font-display font-bold text-[#171D26]">
                {isIt ? 'Contesto abitativo ed esperienza' : 'Living context & experience'}
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="ado-housing"
                    className="block text-xs font-semibold text-[#171D26] mb-1"
                  >
                    {isIt ? 'Abitazione *' : 'Housing *'}
                  </label>
                  <select
                    id="ado-housing"
                    value={housingType}
                    onChange={(e) =>
                      setHousingType(
                        e.target.value as AdoptionApplication['housingType']
                      )
                    }
                    className="w-full px-3 py-2 rounded-[10px] border border-[#C6D1CA] bg-white text-sm text-[#171D26] min-h-[42px]"
                  >
                    <option value="apartment">
                      {isIt ? 'Appartamento' : 'Apartment'}
                    </option>
                    <option value="house_with_yard">
                      {isIt ? 'Casa con giardino' : 'House with yard'}
                    </option>
                    <option value="rural">
                      {isIt ? 'Contesto rurale / cascina' : 'Rural / countryside'}
                    </option>
                  </select>
                </div>
                <div>
                  <label
                    htmlFor="ado-other-pets"
                    className="block text-xs font-semibold text-[#171D26] mb-1"
                  >
                    {isIt
                      ? 'Altri animali conviventi (facoltativo)'
                      : 'Other resident pets (optional)'}
                  </label>
                  <input
                    id="ado-other-pets"
                    type="text"
                    value={otherPetsSummary}
                    onChange={(e) => setOtherPetsSummary(e.target.value)}
                    placeholder={isIt ? 'Es. Nessuno / Una cagna anziana' : 'e.g. None / Senior female dog'}
                    className="w-full px-3 py-2 rounded-[10px] border border-[#C6D1CA] text-sm text-[#171D26] min-h-[42px]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="ado-household"
                  className="block text-xs font-semibold text-[#171D26] mb-1"
                >
                  {isIt
                    ? 'Nucleo familiare e organizzazione della giornata *'
                    : 'Household members & daily routine *'}
                </label>
                <textarea
                  id="ado-household"
                  required
                  rows={3}
                  value={householdSummary}
                  onChange={(e) => setHouseholdSummary(e.target.value)}
                  className="w-full px-3 py-2 rounded-[10px] border border-[#C6D1CA] text-sm text-[#171D26]"
                />
              </div>

              <div>
                <label
                  htmlFor="ado-experience"
                  className="block text-xs font-semibold text-[#171D26] mb-1"
                >
                  {isIt ? 'Esperienza precedente con cani *' : 'Previous experience with dogs *'}
                </label>
                <textarea
                  id="ado-experience"
                  required
                  rows={2}
                  value={experienceSummary}
                  onChange={(e) => setExperienceSummary(e.target.value)}
                  className="w-full px-3 py-2 rounded-[10px] border border-[#C6D1CA] text-sm text-[#171D26]"
                />
              </div>

              <div>
                <label
                  htmlFor="ado-motivation"
                  className="block text-xs font-semibold text-[#171D26] mb-1"
                >
                  {isIt
                    ? `Perché vorresti conoscere ${dog.name} *`
                    : `Why would you like to meet ${dog.name} *`}
                </label>
                <textarea
                  id="ado-motivation"
                  required
                  rows={3}
                  value={motivation}
                  onChange={(e) => setMotivation(e.target.value)}
                  className="w-full px-3 py-2 rounded-[10px] border border-[#C6D1CA] text-sm text-[#171D26]"
                />
              </div>

              <div>
                <label
                  htmlFor="ado-notes-opt"
                  className="block text-xs font-semibold text-[#171D26] mb-1"
                >
                  {isIt ? 'Note o preferenze facoltative' : 'Optional notes or preferences'}
                </label>
                <input
                  id="ado-notes-opt"
                  type="text"
                  value={optionalNotes}
                  onChange={(e) => setOptionalNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-[10px] border border-[#C6D1CA] text-sm text-[#171D26] min-h-[42px]"
                />
              </div>
            </section>

            {resolvedQ && (
              <section className="bg-white border border-[#D5DDD8] rounded-[16px] p-6 space-y-4">
                <div className="space-y-1">
                  <p className="kynexa-eyebrow text-[#2D6A4F]">
                    {isIt ? 'Questionario dell’associazione' : 'Organization questionnaire'}
                  </p>
                  <p className="text-xs text-[#3D4E45]">
                    {isIt
                      ? 'Versione pubblicata e associata a questo cane. Le risposte restano riservate ai volontari incaricati.'
                      : 'Published version linked to this dog. Answers remain confidential to assigned volunteers.'}
                  </p>
                </div>
                <QuestionnaireRenderer
                  version={resolvedQ.version}
                  language={state.language}
                  mode="fill"
                  values={answerMap}
                  onChange={(qId, val) =>
                    setAnswerMap((prev) => ({...prev, [qId]: val}))
                  }
                  errors={questionErrors}
                  idPrefix="ado-q"
                />
              </section>
            )}

            {formError && (
              <div
                role="alert"
                className="p-3.5 rounded-[12px] bg-[#FFF4F2] border border-[#D98276] text-xs font-semibold text-[#8A1F11]"
              >
                {formError}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-[#3D4E45] inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#2D6A4F]" aria-hidden="true" />
                <span>
                  {isIt
                    ? 'Nessuna iscrizione commerciale · Ricevuta immediata'
                    : 'No marketing opt-ins · Instant receipt'}
                </span>
              </p>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-6 py-3 rounded-[12px] bg-[#1B4332] hover:bg-[#2D6A4F] text-[#F7F5F0] text-sm font-semibold cursor-pointer min-h-[46px] transition-colors disabled:opacity-60"
              >
                {isSubmitting
                  ? isIt
                    ? 'Invio in corso…'
                    : 'Submitting…'
                  : isIt
                  ? 'Invia candidatura conoscitiva'
                  : 'Submit application'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
