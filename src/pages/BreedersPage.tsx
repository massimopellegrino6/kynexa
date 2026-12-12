import React, {useState} from 'react';
import {CheckCircle2, Lock, ShieldCheck, Users} from 'lucide-react';
import {ImageWithFallback} from '../components/ImageWithFallback';
import {useKynexa} from '../context/KynexaContext';
import {copy} from '../i18n/translations';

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
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-10 space-y-12">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <p className="kynexa-eyebrow text-[#A74717]">
            {isIt ? 'Allevamenti responsabili' : 'Responsible breeders'}
          </p>
          <h1 className="kynexa-h2 text-[#21160F]">
            {isIt ? 'Allevamenti, cucciolate e candidature' : 'Breeders, litters & applications'}
          </h1>
          <p className="text-base text-[#705F50] max-w-2xl leading-relaxed">
            {isIt
              ? 'Nessuna compravendita diretta né graduatoria automatica delle famiglie. Le candidature spiegano la compatibilità e condividono i recapiti solo dopo accettazione reciproca del colloquio.'
              : 'No direct animal sales or automated family rankings. Applications explain compatibility and share contact details only upon mutual interview acceptance.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate('orientation')}
          className="px-5 py-3 rounded-full border border-[#DFD3C3] bg-white hover:bg-[#EFE5D6] text-xs font-semibold text-[#21160F] cursor-pointer min-h-[44px] self-start md:self-auto"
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
              className="kynexa-card-light overflow-hidden flex flex-col justify-between"
            >
              <div>
                <div className="h-52">
                  <ImageWithFallback
                    src={br.photoUrl}
                    alt={br.kennelName}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-6">
                  <div className="text-xs text-[#705F50] flex flex-wrap items-center gap-1.5">
                    <span>
                      {br.city}, {br.region} ({br.country})
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{br.languages.join('/')}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-semibold text-[#A74717]">
                      {br.qualifications.some((q) => q.status === 'verified')
                        ? t.common.verified
                        : t.common.declared}
                    </span>
                  </div>
                  <h2 className="text-xl font-bold text-[#21160F] mt-1.5">
                    {br.kennelName}
                  </h2>
                  <p className="text-xs font-semibold text-[#A74717] mt-0.5">
                    {br.breeds.join(', ')} · {br.ownerName}
                  </p>
                  <p className="text-sm text-[#34291E] mt-2.5 line-clamp-3 leading-relaxed">
                    {isIt ? br.philosophyIt : br.philosophyEn}
                  </p>

                  {brLitters.length > 0 && (
                    <div className="mt-5 pt-4 border-t border-[#EFE5D6] space-y-2">
                      <p className="text-xs font-bold text-[#21160F]">
                        {isIt ? 'Cucciolate' : 'Litters'}
                      </p>
                      {brLitters.map((lit) => (
                        <div
                          key={lit.id}
                          className="p-3 rounded-xl bg-[#FCF7EF] border border-[#EFE5D6] flex items-center justify-between gap-2 text-xs"
                        >
                          <div>
                            <p className="font-semibold text-[#21160F]">
                              {isIt ? lit.titleIt : lit.titleEn}
                            </p>
                            <p className="text-[#705F50]">
                              {lit.plannedPeriod} · {lit.region} ·{' '}
                              <span className="font-semibold text-[#A74717]">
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
                              className="px-4 py-1.5 rounded-full bg-[#FFB563] hover:bg-[#FFD49A] text-[#21160F] font-bold cursor-pointer whitespace-nowrap"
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

              <div className="px-6 pb-6">
                <button
                  type="button"
                  onClick={() => navigate('breeder_detail', br.id)}
                  className="w-full px-4 py-2.5 rounded-full border border-[#DFD3C3] hover:bg-[#EFE5D6]/60 text-xs font-semibold text-[#21160F] cursor-pointer min-h-[42px]"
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
        className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
      >
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 kynexa-card-light p-6 sm:p-8 space-y-4"
        >
          <div>
            <h2 className="text-xl font-bold text-[#21160F]">
              {isIt
                ? 'Candidatura famiglia (senza profilo cane obbligatorio)'
                : 'Family application (no dog profile required)'}
            </h2>
            <p className="text-xs text-[#705F50] mt-1 leading-relaxed">
              {isIt
                ? 'Preimpostata per Lagotto Romagnolo in Emilia-Romagna a maggio 2027. Puoi inviarla a un allevatore specifico o aprirla ai profili verificati.'
                : 'Pre-configured for Lagotto Romagnolo in Emilia-Romagna (May 2027). Send to a specific breeder or open to verified breeders.'}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="app-breeder"
                className="block text-xs font-semibold text-[#34291E] mb-1.5"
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
                className="w-full h-11 px-3 rounded-xl border border-[#DFD3C3] text-sm bg-[#FCF7EF]"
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
                className="block text-xs font-semibold text-[#34291E] mb-1.5"
              >
                {isIt ? 'Razza' : 'Breed'}
              </label>
              <select
                id="app-breed"
                value={breed}
                onChange={(e) => setBreed(e.target.value)}
                className="w-full h-11 px-3 rounded-xl border border-[#DFD3C3] text-sm bg-[#FCF7EF]"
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
                className="block text-xs font-semibold text-[#34291E] mb-1.5"
              >
                {isIt ? 'Territorio / Regione' : 'Region'}
              </label>
              <input
                id="app-region"
                type="text"
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                className="w-full h-11 px-3 rounded-xl border border-[#DFD3C3] text-sm bg-[#FCF7EF]"
              />
            </div>

            <div>
              <label
                htmlFor="app-period"
                className="block text-xs font-semibold text-[#34291E] mb-1.5"
              >
                {isIt ? 'Periodo desiderato' : 'Preferred timeframe'}
              </label>
              <input
                id="app-period"
                type="text"
                value={desiredPeriod}
                onChange={(e) => setDesiredPeriod(e.target.value)}
                className="w-full h-11 px-3 rounded-xl border border-[#DFD3C3] text-sm bg-[#FCF7EF]"
              />
            </div>
          </div>

          <div>
            <span className="block text-xs font-semibold text-[#34291E] mb-2">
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
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border cursor-pointer min-h-[38px] transition-colors ${
                      active
                        ? 'bg-[#21160F] text-[#FCF7EF] border-[#21160F]'
                        : 'bg-[#FCF7EF] text-[#34291E] border-[#DFD3C3]'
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
              className="block text-xs font-semibold text-[#34291E] mb-1.5"
            >
              {isIt ? 'Esperienza e contesto familiare' : 'Experience & household context'}
            </label>
            <textarea
              id="app-exp"
              rows={3}
              value={experienceIt}
              onChange={(e) => setExperienceIt(e.target.value)}
              className="w-full p-3 rounded-xl border border-[#DFD3C3] text-sm bg-[#FCF7EF]"
            />
          </div>

          <div>
            <label
              htmlFor="app-avail"
              className="block text-xs font-semibold text-[#34291E] mb-1.5"
            >
              {isIt ? 'Disponibilità al colloquio' : 'Interview availability'}
            </label>
            <input
              id="app-avail"
              type="text"
              value={interviewAvailability}
              onChange={(e) => setInterviewAvailability(e.target.value)}
              className="w-full h-11 px-3 rounded-xl border border-[#DFD3C3] text-sm bg-[#FCF7EF]"
            />
          </div>

          <div className="p-4 rounded-2xl bg-[#FFF9EF] border border-[#FFB563] text-xs text-[#34291E] flex items-start gap-2.5">
            <Lock className="w-4 h-4 text-[#A74717] shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              {isIt
                ? 'I tuoi recapiti personali (email e telefono) e il riepilogo privato di orientamento restano nascosti fino all’accettazione reciproca del colloquio.'
                : 'Your personal contact details and private orientation summary remain hidden until mutual interview acceptance.'}
            </span>
          </div>

          <button
            type="submit"
            className="w-full px-6 py-3.5 rounded-full bg-[#FFB563] hover:bg-[#FFD49A] text-[#21160F] text-sm font-bold cursor-pointer min-h-[48px] transition-colors"
          >
            {isIt ? 'Invia candidatura' : 'Submit application'}
          </button>
        </form>

        {/* Active Applications */}
        <aside className="lg:col-span-5 kynexa-card-light p-6 space-y-4">
          <h3 className="text-base font-bold text-[#21160F]">
            {isIt ? 'Le tue candidature inviate' : 'Your submitted applications'} (
            {myApps.length})
          </h3>
          {myApps.length === 0 ? (
            <p className="text-xs text-[#705F50]">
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
                    className="p-4 rounded-2xl border border-[#DFD3C3] bg-[#FCF7EF] space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-[#21160F]">
                          {app.breed} · {app.region}
                        </p>
                        <p className="text-xs text-[#705F50]">
                          {targetBreeder
                            ? targetBreeder.kennelName
                            : isIt
                            ? 'Profili verificati compatibili'
                            : 'Compatible verified breeders'}{' '}
                          · {app.desiredPeriod}
                        </p>
                      </div>
                      <span className="text-[11px] font-bold text-[#A74717]">
                        {t.statuses[app.status]}
                      </span>
                    </div>

                    {app.status === 'interview_invited' && (
                      <div className="p-3.5 rounded-xl bg-white border border-[#FFB563] space-y-2">
                        <p className="text-xs font-bold text-[#21160F] flex items-center gap-1.5">
                          <ShieldCheck
                            className="w-4 h-4 text-[#A74717]"
                            aria-hidden="true"
                          />
                          <span>
                            {isIt
                              ? 'Invito al colloquio ricevuto dall’allevatore!'
                              : 'Interview invitation received from breeder!'}
                          </span>
                        </p>
                        <p className="text-[11px] text-[#705F50]">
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
                            className="px-4 py-1.5 rounded-full bg-[#FFB563] text-[#21160F] text-xs font-bold cursor-pointer"
                          >
                            {isIt ? 'Accetta colloquio' : 'Accept interview'}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              respondApplicationAsApplicant(app.id, 'withdraw')
                            }
                            className="px-3.5 py-1.5 rounded-full border border-[#DFD3C3] text-xs font-semibold text-red-700 cursor-pointer"
                          >
                            {t.common.withdraw}
                          </button>
                        </div>
                      </div>
                    )}

                    {app.status === 'waitlist_offered' && (
                      <div className="p-3.5 rounded-xl bg-white border border-[#21160F] space-y-2">
                        <p className="text-xs font-bold text-[#21160F]">
                          {isIt
                            ? 'Proposta di lista d’attesa esplicita (non garantisce assegnazione)'
                            : 'Explicit waitlist offer (does not guarantee placement)'}
                        </p>
                        <button
                          type="button"
                          onClick={() =>
                            respondApplicationAsApplicant(app.id, 'accept_waitlist')
                          }
                          className="px-4 py-1.5 rounded-full bg-[#21160F] text-[#FCF7EF] text-xs font-semibold cursor-pointer"
                        >
                          {isIt ? 'Aderisci alla lista d’attesa' : 'Opt into waitlist'}
                        </button>
                      </div>
                    )}

                    {app.status === 'group_meeting_invited' && (
                      <div className="p-3.5 rounded-xl bg-white border border-[#FFB563] space-y-2">
                        <p className="text-xs font-bold text-[#21160F] flex items-center gap-1.5">
                          <Users className="w-4 h-4 text-[#A74717]" aria-hidden="true" />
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
                          className="px-4 py-1.5 rounded-full bg-[#FFB563] text-[#21160F] text-xs font-bold cursor-pointer"
                        >
                          {isIt ? 'Partecipa all’incontro' : 'Join meeting'}
                        </button>
                      </div>
                    )}

                    {app.contactShared && (
                      <p className="text-xs font-semibold text-[#7D360F] bg-[#FFF3E0] px-3 py-2 rounded-xl flex items-center gap-1.5">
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
                      <div className="p-3.5 rounded-xl bg-white border border-[#FFB563] space-y-2">
                        <p className="text-xs font-bold text-[#21160F]">
                          {isIt
                            ? `Presentazione proposta al collega: ${app.referralProposal.colleagueKennelName}`
                            : `Colleague introduction proposed: ${app.referralProposal.colleagueKennelName}`}
                        </p>
                        <p className="text-xs text-[#34291E]">
                          {isIt ? app.referralProposal.reasonIt : app.referralProposal.reasonEn}
                        </p>
                        {app.referralProposal.familyConsent === 'pending' ? (
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                respondBreederReferralConsent(app.id, 'authorized')
                              }
                              className="px-3.5 py-1.5 rounded-full bg-[#FFB563] text-[#21160F] text-xs font-bold cursor-pointer"
                            >
                              {isIt ? 'Autorizza passaggio' : 'Authorize handover'}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                respondBreederReferralConsent(app.id, 'declined')
                              }
                              className="px-3.5 py-1.5 rounded-full border border-[#DFD3C3] text-xs font-semibold cursor-pointer"
                            >
                              {t.common.decline}
                            </button>
                          </div>
                        ) : (
                          <p className="text-xs font-semibold text-[#A74717]">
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
