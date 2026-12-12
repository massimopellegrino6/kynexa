import React, {useState} from 'react';
import {CheckCircle2, Lock, ShieldCheck, Users} from 'lucide-react';
import {useKynexa} from '../context/KynexaContext';
import {copy} from '../i18n/translations';
import {ImageWithFallback} from '../components/ImageWithFallback';

export const BreedersPage: React.FC = () => {
  const {
    state,
    activeAccount,
    submitBreederApplication,
    respondApplicationAsApplicant,
    respondBreederReferralConsent,
    navigate,
  } = useKynexa();

  const t = copy[state.language];
  const isIt = state.language === 'it';

  const [selectedBreederId, setSelectedBreederId] = useState('br_valle_reno');
  const [selectedLitterId, setSelectedLitterId] = useState('lit_lagotto_may27');
  const [breed, setBreed] = useState('Lagotto Romagnolo');
  const [region, setRegion] = useState('Emilia-Romagna');
  const [desiredPeriod, setDesiredPeriod] = useState('Maggio 2027');
  const [experienceIt, setExperienceIt] = useState(
    isIt
      ? 'Prima esperienza con la razza, partecipazione a due giornate sul campo da uditore e percorso di orientamento avviato.'
      : 'First time with this breed, attended two field days as an auditor and completed lifestyle orientation.'
  );
  const [desiredActivities, setDesiredActivities] = useState<string[]>([
    'Nosework',
    'Vita in famiglia',
  ]);
  const [interviewAvailability, setInterviewAvailability] = useState(
    isIt ? 'Martedì sera o sabato mattina' : 'Tuesday evenings or Saturday mornings'
  );

  const toggleActivity = (act: string) => {
    setDesiredActivities((prev) =>
      prev.includes(act) ? prev.filter((a) => a !== act) : [...prev, act]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitBreederApplication({
      breederId: selectedBreederId,
      litterId: selectedLitterId || undefined,
      breed,
      region,
      desiredPeriod,
      experienceIt,
      experienceEn: experienceIt,
      desiredActivities,
      interviewAvailabilityIt: interviewAvailability,
      interviewAvailabilityEn: interviewAvailability,
    });
  };

  const myApps = state.breederApplications.filter(
    (a) => a.applicantId === activeAccount.id && a.status !== 'withdrawn'
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#101D35]">
            {isIt ? 'Allevamenti, cucciolate e candidature' : 'Breeders, litters & applications'}
          </h1>
          <p className="text-sm text-[#4A576D] mt-1 max-w-2xl">
            {isIt
              ? 'Nessuna compravendita diretta né graduatoria automatica delle famiglie. Le candidature spiegano la compatibilità e condividono i recapiti solo dopo accettazione reciproca del colloquio.'
              : 'No direct animal sales or automated family rankings. Applications explain compatibility and share contact details only upon mutual interview acceptance.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate('orientation')}
          className="px-4 py-2.5 rounded-lg border border-[#101D35] hover:bg-[#EBF8F4] text-xs font-semibold text-[#101D35] cursor-pointer min-h-[40px] self-start md:self-auto"
        >
          {isIt ? 'Percorso orientamento senza cane' : 'Non-owner orientation'}
        </button>
      </div>

      {/* Breeders Directory */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {state.breeders.map((br) => {
          const brLitters = state.litters.filter((l) => l.breederId === br.id);
          return (
            <article
              key={br.id}
              className="bg-white border border-[#DCE1D9] rounded-2xl overflow-hidden flex flex-col justify-between"
            >
              <div>
                <div className="h-44">
                  <ImageWithFallback
                    src={br.photoUrl}
                    alt={br.kennelName}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-5">
                  <div className="text-xs text-[#4A576D] flex flex-wrap items-center gap-1.5">
                    <span>
                      {br.city}, {br.region} ({br.country})
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{br.languages.join('/')}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-semibold text-[#087F75]">
                      {br.qualifications.some((q) => q.status === 'verified')
                        ? t.common.verified
                        : t.common.declared}
                    </span>
                  </div>
                  <h2 className="text-lg font-bold text-[#101D35] mt-1.5">
                    {br.kennelName}
                  </h2>
                  <p className="text-xs font-semibold text-[#087F75] mt-0.5">
                    {br.breeds.join(', ')} · {br.ownerName}
                  </p>
                  <p className="text-sm text-[#344259] mt-2 line-clamp-3">
                    {isIt ? br.philosophyIt : br.philosophyEn}
                  </p>

                  {brLitters.length > 0 && (
                    <div className="mt-4 pt-3 border-t border-[#E6EAE3] space-y-2">
                      <p className="text-xs font-bold text-[#101D35]">
                        {isIt ? 'Cucciolate' : 'Litters'}
                      </p>
                      {brLitters.map((lit) => (
                        <div
                          key={lit.id}
                          className="p-2.5 rounded-lg bg-[#F8F9F6] border border-[#E6EAE3] flex items-center justify-between gap-2 text-xs"
                        >
                          <div>
                            <p className="font-semibold text-[#101D35]">
                              {isIt ? lit.titleIt : lit.titleEn}
                            </p>
                            <p className="text-[#4A576D]">
                              {lit.plannedPeriod} · {lit.region} ·{' '}
                              <span className="font-semibold text-[#087F75]">
                                {t.statuses[lit.status]}
                              </span>
                            </p>
                          </div>
                          {lit.status === 'applications_open' && (
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedBreederId(br.id);
                                setSelectedLitterId(lit.id);
                                setBreed(lit.breed);
                                setRegion(lit.region);
                                setDesiredPeriod(lit.plannedPeriod);
                                document
                                  .getElementById('breeder-apply-form')
                                  ?.scrollIntoView({behavior: 'smooth'});
                              }}
                              className="px-3 py-1.5 rounded bg-[#087F75] text-white font-semibold cursor-pointer whitespace-nowrap"
                            >
                              {isIt ? 'Candidati' : 'Apply'}
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="px-5 pb-5">
                <button
                  type="button"
                  onClick={() => navigate('breeder_detail', br.id)}
                  className="w-full px-4 py-2.5 rounded-lg border border-[#DCE1D9] hover:bg-[#F8F9F6] text-xs font-semibold text-[#101D35] cursor-pointer min-h-[40px]"
                >
                  {isIt ? 'Apri profilo completo e riproduttori' : 'Open full profile & parents'}
                </button>
              </div>
            </article>
          );
        })}
      </section>

      {/* Application Form + Applicant Active Applications */}
      <div
        id="breeder-apply-form"
        className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
      >
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 bg-white border border-[#DCE1D9] rounded-2xl p-5 sm:p-6 space-y-4"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-[#101D35]">
                {isIt
                  ? 'Candidatura famiglia (senza profilo cane obbligatorio)'
                  : 'Family application (no dog profile required)'}
              </h2>
              <p className="text-xs text-[#4A576D] mt-1">
                {isIt
                  ? 'Preimpostata per Lagotto Romagnolo in Emilia-Romagna a maggio 2027. Puoi inviarla a un allevatore specifico o aprirla ai profili verificati.'
                  : 'Pre-configured for Lagotto Romagnolo in Emilia-Romagna (May 2027). Send to a specific breeder or open to verified breeders.'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="app-breeder"
                className="block text-xs font-semibold text-[#344259] mb-1"
              >
                {isIt ? 'Destinatario' : 'Recipient'}
              </label>
              <select
                id="app-breeder"
                value={selectedBreederId}
                onChange={(e) => {
                  setSelectedBreederId(e.target.value);
                  if (e.target.value === 'open_verified') {
                    setSelectedLitterId('');
                  }
                }}
                className="w-full h-11 px-3 rounded-lg border border-[#CBD3C7] text-sm bg-[#F8F9F6]"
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
                htmlFor="app-breed"
                className="block text-xs font-semibold text-[#344259] mb-1"
              >
                {isIt ? 'Razza' : 'Breed'}
              </label>
              <select
                id="app-breed"
                value={breed}
                onChange={(e) => setBreed(e.target.value)}
                className="w-full h-11 px-3 rounded-lg border border-[#CBD3C7] text-sm bg-[#F8F9F6]"
              >
                <option value="Lagotto Romagnolo">Lagotto Romagnolo</option>
                <option value="Border Collie">Border Collie</option>
                <option value="Australian Shepherd">Australian Shepherd</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="app-region"
                className="block text-xs font-semibold text-[#344259] mb-1"
              >
                {isIt ? 'Territorio / Regione' : 'Region'}
              </label>
              <input
                id="app-region"
                type="text"
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                className="w-full h-11 px-3 rounded-lg border border-[#CBD3C7] text-sm bg-[#F8F9F6]"
              />
            </div>

            <div>
              <label
                htmlFor="app-period"
                className="block text-xs font-semibold text-[#344259] mb-1"
              >
                {isIt ? 'Periodo desiderato' : 'Preferred timeframe'}
              </label>
              <input
                id="app-period"
                type="text"
                value={desiredPeriod}
                onChange={(e) => setDesiredPeriod(e.target.value)}
                className="w-full h-11 px-3 rounded-lg border border-[#CBD3C7] text-sm bg-[#F8F9F6]"
              />
            </div>
          </div>

          <div>
            <span className="block text-xs font-semibold text-[#344259] mb-2">
              {isIt ? 'Attività desiderate' : 'Desired activities'}
            </span>
            <div className="flex flex-wrap gap-2">
              {[
                'Nosework',
                'Mantrailing',
                'Vita in famiglia',
                'Escursioni',
                'Ricerca tartufo',
              ].map((act) => {
                const active = desiredActivities.includes(act);
                return (
                  <button
                    key={act}
                    type="button"
                    onClick={() => toggleActivity(act)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer min-h-[36px] ${
                      active
                        ? 'bg-[#087F75] text-white border-[#087F75]'
                        : 'bg-[#F8F9F6] text-[#344259] border-[#DCE1D9]'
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
              htmlFor="app-exp"
              className="block text-xs font-semibold text-[#344259] mb-1"
            >
              {isIt ? 'Esperienza e contesto familiare' : 'Experience & household context'}
            </label>
            <textarea
              id="app-exp"
              rows={3}
              value={experienceIt}
              onChange={(e) => setExperienceIt(e.target.value)}
              className="w-full p-3 rounded-lg border border-[#CBD3C7] text-sm bg-[#F8F9F6]"
            />
          </div>

          <div>
            <label
              htmlFor="app-avail"
              className="block text-xs font-semibold text-[#344259] mb-1"
            >
              {isIt ? 'Disponibilità al colloquio' : 'Interview availability'}
            </label>
            <input
              id="app-avail"
              type="text"
              value={interviewAvailability}
              onChange={(e) => setInterviewAvailability(e.target.value)}
              className="w-full h-11 px-3 rounded-lg border border-[#CBD3C7] text-sm bg-[#F8F9F6]"
            />
          </div>

          <div className="p-3.5 rounded-xl bg-[#F8F9F6] border border-[#DCE1D9] text-xs text-[#344259] flex items-start gap-2">
            <Lock className="w-4 h-4 text-[#087F75] shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              {isIt
                ? 'I tuoi recapiti personali (email e telefono) e il riepilogo privato di orientamento restano nascosti fino all’accettazione reciproca del colloquio.'
                : 'Your personal contact details and private orientation summary remain hidden until mutual interview acceptance.'}
            </span>
          </div>

          <button
            type="submit"
            className="w-full px-5 py-3 rounded-lg bg-[#087F75] hover:bg-[#066860] text-white text-sm font-bold cursor-pointer min-h-[46px]"
          >
            {isIt ? 'Invia candidatura' : 'Submit application'}
          </button>
        </form>

        {/* Active Applications */}
        <aside className="lg:col-span-5 bg-white border border-[#DCE1D9] rounded-2xl p-5 space-y-4">
          <h3 className="text-base font-bold text-[#101D35]">
            {isIt ? 'Le tue candidature inviate' : 'Your submitted applications'} (
            {myApps.length})
          </h3>
          {myApps.length === 0 ? (
            <p className="text-xs text-[#4A576D]">
              {isIt
                ? 'Nessuna candidatura attiva per questo profilo. Compila il modulo per candidarti senza esporre i tuoi recapiti.'
                : 'No active applications for this profile. Use the form to apply without exposing contact info.'}
            </p>
          ) : (
            <div className="space-y-3">
              {myApps.map((app) => {
                const targetBreeder = state.breeders.find(
                  (b) => b.id === app.breederId
                );
                return (
                  <div
                    key={app.id}
                    className="p-4 rounded-xl border border-[#DCE1D9] bg-[#F8F9F6] space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-[#101D35]">
                          {app.breed} · {app.region}
                        </p>
                        <p className="text-xs text-[#4A576D]">
                          {targetBreeder
                            ? targetBreeder.kennelName
                            : isIt
                            ? 'Profili verificati compatibili'
                            : 'Compatible verified breeders'}{' '}
                          · {app.desiredPeriod}
                        </p>
                      </div>
                      <span className="text-[11px] font-bold text-[#087F75]">
                        {t.statuses[app.status]}
                      </span>
                    </div>

                    {app.status === 'interview_invited' && (
                      <div className="p-3 rounded-lg bg-white border border-[#087F75] space-y-2">
                        <p className="text-xs font-bold text-[#101D35] flex items-center gap-1.5">
                          <ShieldCheck
                            className="w-4 h-4 text-[#087F75]"
                            aria-hidden="true"
                          />
                          <span>
                            {isIt
                              ? 'Invito al colloquio ricevuto dall’allevatore!'
                              : 'Interview invitation received from breeder!'}
                          </span>
                        </p>
                        <p className="text-[11px] text-[#4A576D]">
                          {isIt
                            ? 'Accettando, confermi il consenso reciproco e condividi il tuo recapito concordato.'
                            : 'Accepting establishes mutual consent and shares your agreed contact details.'}
                        </p>
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              respondApplicationAsApplicant(app.id, 'accept_interview')
                            }
                            className="px-3 py-1.5 rounded bg-[#087F75] text-white text-xs font-semibold cursor-pointer"
                          >
                            {isIt ? 'Accetta colloquio' : 'Accept interview'}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              respondApplicationAsApplicant(app.id, 'withdraw')
                            }
                            className="px-3 py-1.5 rounded border border-[#DCE1D9] text-xs font-semibold text-red-700 cursor-pointer"
                          >
                            {t.common.withdraw}
                          </button>
                        </div>
                      </div>
                    )}

                    {app.status === 'waitlist_offered' && (
                      <div className="p-3 rounded-lg bg-white border border-[#101D35] space-y-2">
                        <p className="text-xs font-bold text-[#101D35]">
                          {isIt
                            ? 'Proposta di lista d’attesa esplicita (non garantisce assegnazione)'
                            : 'Explicit waitlist offer (does not guarantee placement)'}
                        </p>
                        <button
                          type="button"
                          onClick={() =>
                            respondApplicationAsApplicant(app.id, 'accept_waitlist')
                          }
                          className="px-3 py-1.5 rounded bg-[#101D35] text-white text-xs font-semibold cursor-pointer"
                        >
                          {isIt ? 'Aderisci alla lista d’attesa' : 'Opt into waitlist'}
                        </button>
                      </div>
                    )}

                    {app.status === 'group_meeting_invited' && (
                      <div className="p-3 rounded-lg bg-white border border-[#087F75] space-y-2">
                        <p className="text-xs font-bold text-[#101D35] flex items-center gap-1.5">
                          <Users className="w-4 h-4 text-[#087F75]" aria-hidden="true" />
                          <span>
                            {isIt
                              ? 'Invito all’incontro comune di preparazione famiglie'
                              : 'Invited to common family preparation meeting'}
                          </span>
                        </p>
                        <button
                          type="button"
                          onClick={() =>
                            respondApplicationAsApplicant(app.id, 'accept_group_meeting')
                          }
                          className="px-3 py-1.5 rounded bg-[#087F75] text-white text-xs font-semibold cursor-pointer"
                        >
                          {isIt ? 'Partecipa all’incontro' : 'Join meeting'}
                        </button>
                      </div>
                    )}

                    {app.contactShared && (
                      <p className="text-xs font-semibold text-[#06524C] bg-[#B9EFE0] px-2.5 py-1.5 rounded flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>
                          {isIt
                            ? `Recapiti condivisi dopo accordo: ${
                                targetBreeder?.ownerName || ''
                              } (${targetBreeder?.city || ''})`
                            : `Contacts unlocked after mutual agreement: ${
                                targetBreeder?.ownerName || ''
                              }`}
                        </span>
                      </p>
                    )}

                    {app.referralProposal && (
                      <div className="p-3 rounded-lg bg-white border border-[#087F75] space-y-2">
                        <p className="text-xs font-bold text-[#101D35]">
                          {isIt
                            ? `Presentazione proposta al collega: ${app.referralProposal.colleagueKennelName}`
                            : `Colleague introduction proposed: ${app.referralProposal.colleagueKennelName}`}
                        </p>
                        <p className="text-xs text-[#344259]">
                          {isIt ? app.referralProposal.reasonIt : app.referralProposal.reasonEn}
                        </p>
                        {app.referralProposal.familyConsent === 'pending' ? (
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                respondBreederReferralConsent(app.id, 'authorized')
                              }
                              className="px-3 py-1.5 rounded bg-[#087F75] text-white text-xs font-semibold cursor-pointer"
                            >
                              {isIt ? 'Autorizza passaggio' : 'Authorize handover'}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                respondBreederReferralConsent(app.id, 'declined')
                              }
                              className="px-3 py-1.5 rounded border border-[#DCE1D9] text-xs font-semibold cursor-pointer"
                            >
                              {t.common.decline}
                            </button>
                          </div>
                        ) : (
                          <p className="text-xs font-semibold text-[#087F75]">
                            {isIt ? 'Esito consenso:' : 'Consent status:'}{' '}
                            {t.statuses[app.referralProposal.familyConsent]}
                          </p>
                        )}
                      </div>
                    )}

                    <div className="pt-1 flex justify-end">
                      <button
                        type="button"
                        onClick={() =>
                          respondApplicationAsApplicant(app.id, 'withdraw')
                        }
                        className="text-xs font-semibold text-red-700 hover:underline cursor-pointer"
                      >
                        {isIt ? 'Ritira candidatura' : 'Withdraw application'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
};
