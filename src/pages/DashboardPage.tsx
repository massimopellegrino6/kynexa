import React, {useState} from 'react';
import {
  AlertTriangle,
  Lock,
  Plus,
  Send,
} from 'lucide-react';
import {useKynexa} from '../context/KynexaContext';
import {copy} from '../i18n/translations';
import {Role} from '../types/kynexa';

export const DashboardPage: React.FC = () => {
  const {
    state,
    activeAccount,
    switchActiveRole,
    navigate,
    getAggregatedStats,
    createStageProposal,
    simulateCompatibleAdherents,
    updateProposalConditions,
    joinOrConfirmProposal,
    withdrawFromProposal,
    confirmProposalAsTrainer,
    markProposalCompleted,
    toggleParticipationAttendance,
    toggleParticipationPayment,
    toggleTrainerAvailability,
    proposeColleagueReferral,
    respondClientReferralConsent,
    respondColleagueReferral,
    addDogProfile,
    updateApplicationAsBreeder,
    respondApplicationAsApplicant,
    proposeBreederColleagueReferral,
    respondBreederReferralConsent,
    confirmLitterBirth,
    toggleLitterApplicationsOpen,
    sendHandoverInvite,
    acceptHandoverInvite,
    revokeHandoverInvite,
    toggleLitterGroupMembership,
  } = useKynexa();

  const t = copy[state.language];
  const isIt = state.language === 'it';
  const role: Role = activeAccount.activeRole;

  // Trainer Proposal Form state
  const [propVenue, setPropVenue] = useState('Parco Villa Ghigi — Bologna');
  const [propDate, setPropDate] = useState('2027-05-15');
  const [propPrice, setPropPrice] = useState(120);
  const [propMin, setPropMin] = useState(8);
  const [propMaxDogs, setPropMaxDogs] = useState(10);
  const [propMaxAuditors, setPropMaxAuditors] = useState(3);
  const [simulateSeven, setSimulateSeven] = useState(true);

  // Trainer Edit Price/Venue inline state
  const [editPriceMap, setEditPriceMap] = useState<Record<string, number>>({});
  const [editVenueMap, setEditVenueMap] = useState<Record<string, string>>({});

  // Add Dog Form toggle
  const [showNewDog, setShowNewDog] = useState(false);
  const [newDogName, setNewDogName] = useState('');
  const [newDogBreed, setNewDogBreed] = useState('');
  const [newDogYear, setNewDogYear] = useState(2024);

  // Breeder birth count input
  const [birthCount, setBirthCount] = useState(6);

  // Handover target puppy
  const [handoverPuppyId, setHandoverPuppyId] = useState('pup_a1');

  const accountDogs = state.dogs.filter(
    (d) => d.ownerAccountId === activeAccount.id
  );
  const activeNonArchivedDogs = accountDogs.filter((d) => !d.archived);

  // --- OWNER DASHBOARD ---
  const renderOwnerDashboard = () => {
    const myDemands = state.stageDemands.filter(
      (d) => d.requesterId === activeAccount.id
    );
    const myIndRequests = state.individualRequests.filter(
      (r) => r.requesterId === activeAccount.id
    );
    const myHandoverInvites = state.handoverInvites.filter(
      (h) => h.targetAccountId === activeAccount.id || h.status === 'accepted'
    );

    return (
      <div className="space-y-8">
        {/* Dogs */}
        <section className="bg-white border border-[#DCE1D9] rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-[#101D35]">
                {isIt ? 'I tuoi cani' : 'Your dogs'} ({accountDogs.length})
              </h2>
              <p className="text-xs text-[#4A576D]">
                {isIt
                  ? 'Ogni cane ha una scheda unica nel tempo. Scegli separatamente cosa mostrare ai professionisti.'
                  : 'Each dog has one persistent profile. Control section visibility separately per specialist.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowNewDog(!showNewDog)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#087F75] text-white text-xs font-semibold cursor-pointer min-h-[38px]"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isIt ? 'Aggiungi cane' : 'Add dog'}</span>
            </button>
          </div>

          {showNewDog && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newDogName.trim()) return;
                addDogProfile({
                  name: newDogName.trim(),
                  birthYear: newDogYear,
                  breedIt: newDogBreed.trim() || 'Meticcio',
                  breedEn: newDogBreed.trim() || 'Mixed breed',
                  sex: 'M',
                  origin: 'adoption',
                  experienceIt: 'Scheda creata dal proprietario.',
                  experienceEn: 'Profile created by owner.',
                });
                setNewDogName('');
                setNewDogBreed('');
                setShowNewDog(false);
              }}
              className="p-4 rounded-xl bg-[#F8F9F6] border border-[#DCE1D9] grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
            >
              <div>
                <label className="block text-xs font-semibold mb-1">
                  {isIt ? 'Nome' : 'Name'}
                </label>
                <input
                  type="text"
                  value={newDogName}
                  onChange={(e) => setNewDogName(e.target.value)}
                  required
                  className="w-full h-10 px-3 rounded border border-[#CBD3C7] bg-white text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  {isIt ? 'Razza (facoltativa)' : 'Breed (optional)'}
                </label>
                <input
                  type="text"
                  value={newDogBreed}
                  onChange={(e) => setNewDogBreed(e.target.value)}
                  className="w-full h-10 px-3 rounded border border-[#CBD3C7] bg-white text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  {isIt ? 'Anno nascita' : 'Birth year'}
                </label>
                <input
                  type="number"
                  value={newDogYear}
                  onChange={(e) => setNewDogYear(Number(e.target.value))}
                  className="w-full h-10 px-3 rounded border border-[#CBD3C7] bg-white text-sm tabular-nums"
                />
              </div>
              <button
                type="submit"
                className="h-10 px-4 rounded bg-[#101D35] text-white text-xs font-semibold cursor-pointer"
              >
                {t.common.save}
              </button>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {accountDogs.map((dog) => (
              <div
                key={dog.id}
                className="p-4 rounded-xl border border-[#DCE1D9] bg-[#F8F9F6] flex items-center justify-between gap-3"
              >
                <div>
                  <p className="text-base font-bold text-[#101D35]">
                    {dog.name}{' '}
                    {dog.archived && (
                      <span className="text-xs font-normal text-[#4A576D]">
                        ({isIt ? 'Archiviato' : 'Archived'})
                      </span>
                    )}
                  </p>
                  <p className="text-xs text-[#4A576D]">
                    {isIt ? dog.breedIt : dog.breedEn} · {dog.birthYear}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('dog_detail', dog.id)}
                  className="px-3 py-2 rounded-lg bg-white border border-[#DCE1D9] text-xs font-semibold text-[#087F75] hover:bg-[#EBF8F4] cursor-pointer"
                >
                  {isIt ? 'Scheda e permessi' : 'Card & permissions'}
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* Stage Proposals matching owner's demands / participations */}
        <section className="bg-white border border-[#DCE1D9] rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-[#101D35]">
                {isIt
                  ? 'Proposte stage e conferme richieste'
                  : 'Workshop proposals & pending confirmations'}
              </h2>
              <p className="text-xs text-[#4A576D]">
                {isIt
                  ? 'Conferma o ritira la tua adesione. Se cambia prezzo o sede, è richiesta una nuova conferma.'
                  : 'Confirm or withdraw your spot. Price or venue updates require explicit re-confirmation.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('requests')}
              className="text-xs font-semibold text-[#087F75] hover:underline cursor-pointer"
            >
              {isIt ? '+ Nuova richiesta' : '+ New request'}
            </button>
          </div>

          <div className="space-y-3">
            {state.stageProposals
              .filter((p) => p.status === 'proposed' || p.status === 'confirmed')
              .map((prop) => {
                const myPart = prop.participations.find(
                  (p) => p.accountId === activeAccount.id
                );
                const validAdhered = prop.participations.filter(
                  (p) =>
                    p.state === 'adhered' &&
                    p.lastConfirmedVersion === prop.priceOrVenueVersion
                ).length;
                const needsReconfirm =
                  myPart &&
                  (myPart.state === 'reconfirmation_needed' ||
                    (myPart.state === 'adhered' &&
                      myPart.lastConfirmedVersion !== prop.priceOrVenueVersion));
                const isAdhered =
                  myPart &&
                  myPart.state === 'adhered' &&
                  myPart.lastConfirmedVersion === prop.priceOrVenueVersion;

                return (
                  <div
                    key={prop.id}
                    className={`p-4 rounded-xl border ${
                      needsReconfirm
                        ? 'border-amber-400 bg-amber-50'
                        : 'border-[#DCE1D9] bg-[#F8F9F6]'
                    } flex flex-col md:flex-row md:items-center justify-between gap-4`}
                  >
                    <div className="space-y-1">
                      <div className="text-xs font-semibold text-[#087F75]">
                        {prop.status === 'confirmed'
                          ? isIt
                            ? 'Stage confermato'
                            : 'Confirmed'
                          : isIt
                          ? 'Proposta aperta'
                          : 'Open proposal'}{' '}
                        · {prop.city} · <span className="tabular-nums">{prop.date}</span> ·{' '}
                        <span className="tabular-nums">
                          {prop.price} {prop.currency}
                        </span>
                      </div>
                      <h3 className="text-sm font-bold text-[#101D35]">
                        {isIt ? prop.titleIt : prop.titleEn}
                      </h3>
                      <p className="text-xs text-[#4A576D]">
                        {prop.trainerName} · {prop.venue} ·{' '}
                        <span className="tabular-nums font-semibold text-[#101D35]">
                          {validAdhered}/{prop.minParticipants}{' '}
                          {isIt ? 'adesioni valide' : 'valid spots'}
                        </span>
                      </p>
                      {needsReconfirm && (
                        <p className="text-xs font-bold text-amber-900 flex items-center gap-1 pt-1">
                          <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>
                            {isIt
                              ? 'Condizioni aggiornate (prezzo/sede): conferma di nuovo per mantenere il posto.'
                              : 'Terms updated (price/venue): re-confirm to keep your seat.'}
                          </span>
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {!isAdhered ? (
                        <button
                          type="button"
                          onClick={() =>
                            joinOrConfirmProposal(
                              prop.id,
                              activeNonArchivedDogs.length > 0
                                ? 'with_dog'
                                : 'auditor',
                              activeNonArchivedDogs[0]?.id
                            )
                          }
                          className="px-4 py-2 rounded-lg bg-[#087F75] hover:bg-[#066860] text-white text-xs font-bold cursor-pointer min-h-[40px]"
                        >
                          {needsReconfirm
                            ? isIt
                              ? 'Riconferma adesione'
                              : 'Re-confirm spot'
                            : isIt
                            ? `Conferma con ${activeNonArchivedDogs[0]?.name || 'uditore'}`
                            : `Confirm with ${activeNonArchivedDogs[0]?.name || 'auditor'}`}
                        </button>
                      ) : (
                        <>
                          <span className="text-xs font-bold text-[#06524C] bg-[#B9EFE0] px-2.5 py-1.5 rounded">
                            {isIt ? 'Adesione confermata' : 'Confirmed'}
                          </span>
                          <button
                            type="button"
                            onClick={() => withdrawFromProposal(prop.id)}
                            className="px-3 py-2 rounded-lg border border-[#DCE1D9] bg-white text-xs font-semibold text-red-700 cursor-pointer min-h-[40px]"
                          >
                            {isIt ? 'Ritira' : 'Withdraw'}
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
          </div>
        </section>

        {/* Active Demands & Individual Requests (with Referral Consent) */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <section className="bg-white border border-[#DCE1D9] rounded-2xl p-5 space-y-3">
            <h2 className="text-base font-bold text-[#101D35]">
              {isIt ? 'Richieste stage attive' : 'Active workshop demands'} (
              {myDemands.length})
            </h2>
            {myDemands.length === 0 ? (
              <p className="text-xs text-[#4A576D]">
                {isIt
                  ? 'Nessuna richiesta stage ancora creata. Vai in Richieste per inviare il caso Anakin (Bologna 15 mag 2027).'
                  : 'No workshop demands yet. Go to Requests to submit Anakin case (Bologna May 15, 2027).'}
              </p>
            ) : (
              myDemands.map((d) => (
                <div
                  key={d.id}
                  className="p-3 rounded-xl border border-[#DCE1D9] bg-[#F8F9F6] text-xs space-y-1"
                >
                  <p className="font-bold text-[#101D35]">
                    {d.discipline} · {d.cities.join(', ')} ({d.dateWindowStart})
                  </p>
                  <p className="text-[#4A576D]">
                    {d.dogName ? `${d.dogName} · ` : ''}Max privato {d.privateMaxBudgetEur} € ·{' '}
                    {d.status}
                  </p>
                </div>
              ))
            )}
          </section>

          <section className="bg-white border border-[#DCE1D9] rounded-2xl p-5 space-y-3">
            <h2 className="text-base font-bold text-[#101D35]">
              {isIt
                ? 'Incarichi individuali e rinvii su consenso'
                : 'Individual requests & consent referrals'}
            </h2>
            {myIndRequests.map((req) => (
              <div
                key={req.id}
                className="p-3.5 rounded-xl border border-[#DCE1D9] bg-[#F8F9F6] space-y-2 text-xs"
              >
                <p className="font-bold text-[#101D35]">
                  {isIt ? req.serviceIt : req.serviceEn} · {req.city}
                </p>
                <p className="text-[#4A576D]">
                  {req.dogName ? `${req.dogName} · ` : ''}
                  {req.status}
                </p>
                {req.referrals.map((ref) => (
                  <div
                    key={ref.id}
                    className="p-2.5 rounded-lg bg-white border border-[#087F75] space-y-2"
                  >
                    <p className="font-bold text-[#087F75]">
                      {isIt
                        ? `Segnalazione proposta verso ${ref.toColleagueName}`
                        : `Referral proposed to ${ref.toColleagueName}`}
                    </p>
                    <p>{isIt ? ref.reasonIt : ref.reasonEn}</p>
                    {ref.clientConsent === 'pending' ? (
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            respondClientReferralConsent(req.id, ref.id, 'authorized')
                          }
                          className="px-3 py-1.5 rounded bg-[#087F75] text-white font-semibold cursor-pointer"
                        >
                          {isIt ? 'Autorizza invio al collega' : 'Authorize referral'}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            respondClientReferralConsent(req.id, ref.id, 'declined')
                          }
                          className="px-3 py-1.5 rounded border border-[#DCE1D9] font-semibold cursor-pointer"
                        >
                          {t.common.decline}
                        </button>
                      </div>
                    ) : (
                      <p className="font-semibold">
                        {isIt ? 'Consenso:' : 'Consent:'} {ref.clientConsent} ·{' '}
                        {ref.colleagueResponse}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            ))}
          </section>
        </div>

        {/* Puppy Handover & Litter Group (also accessible when cumulative owner) */}
        {myHandoverInvites.length > 0 && (
          <section className="bg-white border border-[#DCE1D9] rounded-2xl p-5 space-y-3">
            <h2 className="text-base font-bold text-[#101D35]">
              {isIt
                ? 'Passaggi scheda e gruppo privato cucciolata'
                : 'Puppy card handovers & private litter group'}
            </h2>
            {myHandoverInvites.map((inv) => (
              <div
                key={inv.id}
                className="p-3.5 rounded-xl border border-[#DCE1D9] bg-[#F8F9F6] flex flex-wrap items-center justify-between gap-3 text-xs"
              >
                <div>
                  <p className="font-bold text-[#101D35]">
                    {inv.puppyName} ({inv.breed}) · {inv.breederName}
                  </p>
                  <p className="text-[#4A576D]">
                    Token: {inv.token} · {inv.status} ·{' '}
                    {isIt ? 'Gruppo cucciolata:' : 'Litter group:'}{' '}
                    {inv.groupLitterInviteStatus}
                  </p>
                </div>
                {inv.status === 'accepted' && (
                  <button
                    type="button"
                    onClick={() =>
                      toggleLitterGroupMembership(
                        inv.id,
                        inv.groupLitterInviteStatus !== 'joined'
                      )
                    }
                    className="px-3 py-1.5 rounded-lg border border-[#DCE1D9] bg-white font-semibold cursor-pointer"
                  >
                    {inv.groupLitterInviteStatus === 'joined'
                      ? isIt
                        ? 'Esci dal gruppo (scheda resta tua)'
                        : 'Leave litter group (card stays yours)'
                      : isIt
                      ? 'Entra nel gruppo cucciolata'
                      : 'Join litter group'}
                  </button>
                )}
              </div>
            ))}
          </section>
        )}
      </div>
    );
  };

  // --- NON-OWNER DASHBOARD ---
  const renderNonOwnerDashboard = () => {
    const orientation = state.orientationByAccount[activeAccount.id];
    const auditorParticipations = state.stageProposals.flatMap((prop) =>
      prop.participations
        .filter(
          (p) =>
            p.accountId === activeAccount.id &&
            p.spotType === 'auditor' &&
            p.state !== 'cancelled'
        )
        .map((p) => ({prop, part: p}))
    );
    const myApps = state.breederApplications.filter(
      (a) => a.applicantId === activeAccount.id && a.status !== 'withdrawn'
    );
    const pendingHandovers = state.handoverInvites.filter(
      (h) => h.targetAccountId === activeAccount.id
    );

    return (
      <div className="space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Private Orientation Status */}
          <section className="bg-white border border-[#DCE1D9] rounded-2xl p-5 space-y-3">
            <h2 className="text-lg font-bold text-[#101D35]">
              {isIt
                ? 'Orientamento privato prima del cane'
                : 'Private pre-dog orientation'}
            </h2>
            <p className="text-xs text-[#4A576D]">
              {orientation
                ? isIt
                  ? `Progresso salvato: ${orientation.completedDays}/${orientation.simulationDays} giorni · Fasce scoperte: ${
                      orientation.uncoveredDays.length > 0
                        ? orientation.uncoveredDays.join(', ')
                        : 'nessuna'
                    }`
                  : `Saved progress: ${orientation.completedDays}/${orientation.simulationDays} days`
                : isIt
                ? 'Avvia la verifica orari e impegni senza generare candidature o voti.'
                : 'Start the schedule and commitment check without scores or applications.'}
            </p>
            <button
              type="button"
              onClick={() => navigate('orientation')}
              className="px-4 py-2.5 rounded-lg bg-[#101D35] text-white text-xs font-semibold cursor-pointer min-h-[40px]"
            >
              {isIt ? 'Apri orientamento e simulazione' : 'Open orientation & simulation'}
            </button>
          </section>

          {/* Auditor Participations */}
          <section className="bg-white border border-[#DCE1D9] rounded-2xl p-5 space-y-3">
            <h2 className="text-lg font-bold text-[#101D35]">
              {isIt ? 'Iscrizioni come uditore (senza cane)' : 'Auditor participations'} (
              {auditorParticipations.length})
            </h2>
            {auditorParticipations.length === 0 ? (
              <p className="text-xs text-[#4A576D]">
                {isIt
                  ? 'Puoi iscriverti agli stage aperti agli uditori senza creare un profilo cane.'
                  : 'You can join auditor-friendly workshops without creating a dog profile.'}
              </p>
            ) : (
              auditorParticipations.map(({prop, part}) => (
                <div
                  key={prop.id}
                  className="p-3 rounded-xl border border-[#DCE1D9] bg-[#F8F9F6] flex items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <p className="font-bold text-[#101D35]">
                      {isIt ? prop.titleIt : prop.titleEn}
                    </p>
                    <p className="text-[#4A576D]">
                      {prop.city} · {prop.date} · {part.state}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => withdrawFromProposal(prop.id)}
                    className="text-red-700 font-semibold hover:underline cursor-pointer"
                  >
                    {t.common.withdraw}
                  </button>
                </div>
              ))
            )}
            <button
              type="button"
              onClick={() => navigate('events')}
              className="px-4 py-2.5 rounded-lg border border-[#DCE1D9] hover:bg-[#F8F9F6] text-xs font-semibold text-[#101D35] cursor-pointer min-h-[40px]"
            >
              {isIt ? 'Cerca stage aperti agli uditori' : 'Browse auditor workshops'}
            </button>
          </section>
        </div>

        {/* Breeder Applications */}
        <section className="bg-white border border-[#DCE1D9] rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-[#101D35]">
                {isIt
                  ? 'Candidature presso allevamenti (es. Lagotto Emilia-Romagna)'
                  : 'Breeder applications (e.g., Lagotto Emilia-Romagna)'}
              </h2>
              <p className="text-xs text-[#4A576D]">
                {isIt
                  ? 'Nessun recapito condiviso prima dell’accettazione reciproca del colloquio.'
                  : 'No contact details shared prior to mutual interview acceptance.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('breeders')}
              className="px-4 py-2 rounded-lg bg-[#087F75] text-white text-xs font-semibold cursor-pointer"
            >
              {isIt ? '+ Candidati a un allevamento' : '+ Apply to breeder'}
            </button>
          </div>

          {myApps.length === 0 ? (
            <p className="text-xs text-[#4A576D]">
              {isIt
                ? 'Nessuna candidatura inviata. Vai in Allevamenti per candidarti per un Lagotto in Emilia-Romagna a maggio.'
                : 'No applications sent. Visit Breeders to apply for a Lagotto in Emilia-Romagna in May.'}
            </p>
          ) : (
            <div className="space-y-3">
              {myApps.map((app) => (
                <div
                  key={app.id}
                  className="p-4 rounded-xl border border-[#DCE1D9] bg-[#F8F9F6] flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs"
                >
                  <div className="space-y-1">
                    <p className="text-sm font-bold text-[#101D35]">
                      {app.breed} · {app.region} · {app.desiredPeriod}
                    </p>
                    <p className="text-[#4A576D]">
                      {isIt ? 'Stato:' : 'Status:'}{' '}
                      <strong className="text-[#087F75]">{app.status}</strong> ·{' '}
                      {app.contactShared
                        ? isIt
                          ? 'Recapiti concordati visibili'
                          : 'Contacts shared'
                        : isIt
                        ? 'Recapiti protetti'
                        : 'Contacts hidden'}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {app.status === 'interview_invited' && (
                      <button
                        type="button"
                        onClick={() =>
                          respondApplicationAsApplicant(app.id, 'accept_interview')
                        }
                        className="px-3.5 py-2 rounded-lg bg-[#087F75] text-white font-semibold cursor-pointer"
                      >
                        {isIt ? 'Accetta colloquio' : 'Accept interview'}
                      </button>
                    )}
                    {app.status === 'waitlist_offered' && (
                      <button
                        type="button"
                        onClick={() =>
                          respondApplicationAsApplicant(app.id, 'accept_waitlist')
                        }
                        className="px-3.5 py-2 rounded-lg bg-[#101D35] text-white font-semibold cursor-pointer"
                      >
                        {isIt ? 'Conferma lista d’attesa' : 'Join waitlist'}
                      </button>
                    )}
                    {app.status === 'group_meeting_invited' && (
                      <button
                        type="button"
                        onClick={() =>
                          respondApplicationAsApplicant(app.id, 'accept_group_meeting')
                        }
                        className="px-3.5 py-2 rounded-lg bg-[#087F75] text-white font-semibold cursor-pointer"
                      >
                        {isIt ? 'Partecipa incontro gruppo' : 'Join group meeting'}
                      </button>
                    )}
                    {app.referralProposal?.familyConsent === 'pending' && (
                      <button
                        type="button"
                        onClick={() =>
                          respondBreederReferralConsent(app.id, 'authorized')
                        }
                        className="px-3.5 py-2 rounded-lg bg-[#087F75] text-white font-semibold cursor-pointer"
                      >
                        {isIt
                          ? `Autorizza presentazione a ${app.referralProposal.colleagueKennelName}`
                          : `Authorize ${app.referralProposal.colleagueKennelName}`}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        respondApplicationAsApplicant(app.id, 'withdraw')
                      }
                      className="px-3.5 py-2 rounded-lg border border-[#DCE1D9] bg-white text-red-700 font-semibold cursor-pointer"
                    >
                      {t.common.withdraw}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Handover Invites */}
        {pendingHandovers.length > 0 && (
          <section className="bg-white border border-[#087F75] rounded-2xl p-5 sm:p-6 space-y-4">
            <h2 className="text-lg font-bold text-[#101D35]">
              {isIt
                ? 'Invito passaggio scheda cucciolo e gruppo cucciolata'
                : 'Puppy card handover & private litter group invite'}
            </h2>
            {pendingHandovers.map((inv) => (
              <div
                key={inv.id}
                className="p-4 rounded-xl bg-[#F8F9F6] border border-[#DCE1D9] space-y-3 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-[#101D35]">
                      {inv.puppyName} ({inv.breed}) · {inv.breederName}
                    </p>
                    <p className="text-[#4A576D]">
                      Link monouso: <span className="font-mono">{inv.token}</span> ·{' '}
                      {isIt ? 'Scade il' : 'Expires'} {inv.expiresAt} ·{' '}
                      <strong>{inv.status}</strong>
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => acceptHandoverInvite(inv.token, true)}
                    className="px-4 py-2 rounded-lg bg-[#087F75] text-white font-semibold cursor-pointer"
                  >
                    {isIt
                      ? 'Prendi in gestione scheda + entra nel gruppo cucciolata'
                      : 'Accept puppy card + join litter group'}
                  </button>
                  <button
                    type="button"
                    onClick={() => acceptHandoverInvite(inv.token, false)}
                    className="px-4 py-2 rounded-lg border border-[#101D35] text-[#101D35] font-semibold cursor-pointer"
                  >
                    {isIt
                      ? 'Solo scheda cane (senza gruppo sociale)'
                      : 'Accept card only (no social group)'}
                  </button>
                </div>
                <p className="text-[11px] text-[#4A576D]">
                  {isIt
                    ? 'Le note interne dell’allevatore restano escluse. Un secondo utilizzo dello stesso invito fallisce automaticamente.'
                    : 'Internal breeder notes remain excluded. A second attempt on the same token fails automatically.'}
                </p>
              </div>
            ))}
          </section>
        )}
      </div>
    );
  };

  // --- TRAINER DASHBOARD ---
  const renderTrainerDashboard = () => {
    const trainer =
      state.trainers.find((t) => t.id === activeAccount.linkedTrainerId) ||
      state.trainers[0];

    const bolognaAgg = getAggregatedStats(
      'Mantrailing',
      'Bologna',
      propDate,
      propPrice
    );
    const chicagoAgg = getAggregatedStats(
      'Mantrailing',
      'Chicago',
      '2027-06-15',
      140
    );

    const trainerProposals = state.stageProposals.filter(
      (p) => p.trainerId === trainer.id
    );
    const completedEvents = trainerProposals.filter(
      (p) => p.status === 'completed'
    );
    const totalEstimatedGross = completedEvents.reduce((sum, ev) => {
      const presentOrAdhered = ev.participations.filter(
        (p) => p.state === 'adhered'
      ).length;
      return sum + presentOrAdhered * ev.price;
    }, 0);
    const pilotTotalFee = completedEvents.length * state.pilotFeeEur;

    const trainerIndRequests = state.individualRequests.filter(
      (r) =>
        r.targetTrainerId === trainer.id ||
        r.referrals.some((ref) => ref.toColleagueId === trainer.id)
    );
    const colleagues = state.trainers.filter((t) =>
      trainer.colleagueIds.includes(t.id)
    );

    return (
      <div className="space-y-8">
        {/* Availability & Pilot Economics Summary */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <section className="lg:col-span-5 bg-white border border-[#DCE1D9] rounded-2xl p-5 space-y-3">
            <h2 className="text-base font-bold text-[#101D35]">
              {isIt ? 'Disponibilità per servizio' : 'Service availability'}
            </h2>
            <p className="text-xs text-[#4A576D]">
              {isIt
                ? 'L’assenza di posti per l’accoglienza cani non blocca le proposte di stage.'
                : 'Full boarding capacity does not block group workshops.'}
            </p>
            {(
              [
                ['lessons', isIt ? 'Lezioni individuali' : '1-on-1 lessons'],
                ['boarding', isIt ? 'Accoglienza cani' : 'Dog boarding'],
                ['workshops', isIt ? 'Trasferte e stage' : 'Workshops & travel'],
              ] as const
            ).map(([key, label]) => (
              <div
                key={key}
                className="flex items-center justify-between p-2.5 rounded-xl bg-[#F8F9F6] border border-[#E6EAE3] text-xs"
              >
                <span className="font-semibold text-[#101D35]">{label}</span>
                <button
                  type="button"
                  onClick={() => toggleTrainerAvailability(trainer.id, key)}
                  className={`px-3 py-1 rounded font-semibold cursor-pointer ${
                    trainer.availability[key]
                      ? 'bg-[#087F75] text-white'
                      : 'bg-white border border-[#DCE1D9] text-[#4A576D]'
                  }`}
                >
                  {trainer.availability[key]
                    ? isIt
                      ? 'Attivo'
                      : 'Active'
                    : isIt
                    ? 'Sospeso'
                    : 'Paused'}
                </button>
              </div>
            ))}
          </section>

          <section className="lg:col-span-7 bg-white border border-[#DCE1D3] rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-[#101D35]">
                  {isIt
                    ? 'Economia pilota (nessun addebito automatico)'
                    : 'Pilot economics (no automatic billing)'}
                </h2>
                <p className="text-xs text-[#4A576D]">
                  {isIt
                    ? 'Tariffa pilota di 49 € applicata esclusivamente agli eventi effettivamente svolti.'
                    : 'Pilot fee of €49 applies strictly to completed events.'}
                </p>
              </div>
            </div>

            <dl className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-3.5 rounded-xl bg-[#F8F9F6] border border-[#E6EAE3]">
                <dt className="text-xs text-[#4A576D]">
                  {isIt ? 'Eventi svolti' : 'Completed events'}
                </dt>
                <dd className="text-2xl font-extrabold text-[#101D35] tabular-nums mt-1">
                  {completedEvents.length}
                </dd>
              </div>
              <div className="p-3.5 rounded-xl bg-[#F8F9F6] border border-[#E6EAE3]">
                <dt className="text-xs text-[#4A576D]">
                  {isIt ? 'Ricavo lordo stimato (svolti)' : 'Est. gross revenue (done)'}
                </dt>
                <dd className="text-2xl font-extrabold text-[#101D35] tabular-nums mt-1">
                  {totalEstimatedGross} €
                </dd>
              </div>
              <div className="p-3.5 rounded-xl bg-[#EBF8F4] border border-[#087F75]">
                <dt className="text-xs text-[#06524C] font-semibold">
                  {isIt ? 'Costo pilota (49 €/evento)' : 'Pilot cost (€49/event)'}
                </dt>
                <dd className="text-2xl font-extrabold text-[#087F75] tabular-nums mt-1">
                  {pilotTotalFee} €
                </dd>
              </div>
            </dl>
          </section>
        </div>

        {/* Aggregated Demand Opportunities + Create Proposal */}
        <section className="bg-white border border-[#DCE1D9] rounded-2xl p-5 sm:p-6 space-y-5">
          <div>
            <h2 className="text-lg font-bold text-[#101D35]">
              {isIt
                ? 'Opportunità da domanda aggregata (soglia 5+)'
                : 'Aggregated demand opportunities (5+ threshold)'}
            </h2>
            <p className="text-xs text-[#4A576D] mt-1 flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-[#087F75]" aria-hidden="true" />
              <span>
                {isIt
                  ? 'Mostra solo conteggi aggregati anonimi. I singoli budget privati e i recapiti non sono mai visibili.'
                  : 'Displays anonymized aggregate counts only. Individual private budgets and contacts are never shown.'}
              </span>
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-5 space-y-3">
              <div className="p-4 rounded-xl border border-[#087F75] bg-[#F8F9F6] space-y-2">
                <p className="text-xs font-bold text-[#087F75]">
                  Mantrailing · Bologna
                </p>
                <p className="text-sm font-bold text-[#101D35]">
                  {isIt ? 'Domanda territoriale attiva' : 'Active local demand'}
                </p>
                <dl className="grid grid-cols-3 gap-2 text-center pt-2 border-t border-[#DCE1D9] text-xs">
                  <div>
                    <dt className="text-[#4A576D]">{isIt ? 'Interessati' : 'Interested'}</dt>
                    <dd className="text-lg font-extrabold text-[#101D35] tabular-nums">
                      {bolognaAgg.totalInterested}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#4A576D]">{isIt ? 'Data ok' : 'Date ok'}</dt>
                    <dd className="text-lg font-extrabold text-[#101D35] tabular-nums">
                      {bolognaAgg.dateCompatible}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#4A576D]">
                      {isIt ? `Accettano ${propPrice}€` : `Accept €${propPrice}`}
                    </dt>
                    <dd className="text-lg font-extrabold text-[#087F75] tabular-nums">
                      {bolognaAgg.priceAndDateCompatible}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="p-4 rounded-xl border border-[#DCE1D9] bg-[#F8F9F6] text-xs space-y-1">
                <p className="font-bold text-[#101D35]">
                  Mantrailing · Chicago ({chicagoAgg.totalInterested} {isIt ? 'interessati' : 'interested'})
                </p>
                <p className="text-[#4A576D]">
                  {isIt
                    ? 'Soglia 5+ raggiunta · In attesa di docente locale.'
                    : '5+ threshold reached · Awaiting local trainer proposal.'}
                </p>
              </div>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                createStageProposal({
                  trainerId: trainer.id,
                  discipline: 'Mantrailing',
                  titleIt: `Stage Mantrailing — ${propVenue.split('—')[0].trim()}`,
                  titleEn: `Mantrailing Workshop — Bologna`,
                  city: 'Bologna',
                  venue: propVenue,
                  date: propDate,
                  timeRange: '09:30 – 16:30',
                  language: 'IT',
                  currency: 'EUR',
                  price: propPrice,
                  minParticipants: propMin,
                  maxDogSpots: propMaxDogs,
                  maxAuditorSpots: propMaxAuditors,
                  deadline: '2027-05-05',
                  notesIt:
                    'Proposta creata dalla domanda aggregata su Bologna. Il docente conferma al raggiungimento del minimo.',
                  notesEn:
                    'Proposal created from aggregated Bologna demand. Trainer confirms once minimum threshold is met.',
                  simulateSevenCompatible: simulateSeven,
                });
              }}
              className="lg:col-span-7 p-4 sm:p-5 rounded-xl border border-[#DCE1D9] bg-[#F8F9F6] space-y-3"
            >
              <h3 className="text-sm font-bold text-[#101D35]">
                {isIt
                  ? 'Definisci condizioni dello stage (Bologna)'
                  : 'Set workshop terms (Bologna)'}
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    {isIt ? 'Sede / Luogo' : 'Venue'}
                  </label>
                  <input
                    type="text"
                    value={propVenue}
                    onChange={(e) => setPropVenue(e.target.value)}
                    className="w-full h-10 px-3 rounded border border-[#CBD3C7] bg-white text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    {isIt ? 'Data' : 'Date'}
                  </label>
                  <input
                    type="date"
                    value={propDate}
                    onChange={(e) => setPropDate(e.target.value)}
                    className="w-full h-10 px-3 rounded border border-[#CBD3C7] bg-white text-xs tabular-nums"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    {isIt ? 'Prezzo (€)' : 'Price (€)'}
                  </label>
                  <input
                    type="number"
                    value={propPrice}
                    onChange={(e) => setPropPrice(Number(e.target.value))}
                    className="w-full h-10 px-3 rounded border border-[#CBD3C7] bg-white text-xs tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    {isIt ? 'Minimo aderenti' : 'Min spots'}
                  </label>
                  <input
                    type="number"
                    value={propMin}
                    onChange={(e) => setPropMin(Number(e.target.value))}
                    className="w-full h-10 px-3 rounded border border-[#CBD3C7] bg-white text-xs tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    {isIt ? 'Max con cane' : 'Max dogs'}
                  </label>
                  <input
                    type="number"
                    value={propMaxDogs}
                    onChange={(e) => setPropMaxDogs(Number(e.target.value))}
                    className="w-full h-10 px-3 rounded border border-[#CBD3C7] bg-white text-xs tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    {isIt ? 'Max uditori' : 'Max auditors'}
                  </label>
                  <input
                    type="number"
                    value={propMaxAuditors}
                    onChange={(e) => setPropMaxAuditors(Number(e.target.value))}
                    className="w-full h-10 px-3 rounded border border-[#CBD3C7] bg-white text-xs tabular-nums"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs text-[#344259] cursor-pointer">
                <input
                  type="checkbox"
                  checked={simulateSeven}
                  onChange={(e) => setSimulateSeven(e.target.checked)}
                  className="accent-[#087F75]"
                />
                <span>
                  {isIt
                    ? 'Simula subito 7 aderenti compatibili (così manca l’8° per la conferma)'
                    : 'Simulate 7 compatible adherents immediately (awaiting 8th to confirm)'}
                </span>
              </label>

              <button
                type="submit"
                className="w-full px-4 py-2.5 rounded-lg bg-[#087F75] hover:bg-[#066860] text-white text-xs font-bold cursor-pointer min-h-[42px]"
              >
                {isIt
                  ? 'Pubblica proposta e invita i compatibili'
                  : 'Publish proposal & invite compatible users'}
              </button>
            </form>
          </div>
        </section>

        {/* Trainer Proposals & Threshold Confirmation */}
        <section className="bg-white border border-[#DCE1D9] rounded-2xl p-5 sm:p-6 space-y-4">
          <h2 className="text-lg font-bold text-[#101D35]">
            {isIt
              ? 'Proposte ed eventi del docente'
              : 'Trainer proposals & events'}
          </h2>

          <div className="space-y-4">
            {trainerProposals.map((prop) => {
              const validAdhered = prop.participations.filter(
                (p) =>
                  p.state === 'adhered' &&
                  p.lastConfirmedVersion === prop.priceOrVenueVersion
              );
              const thresholdMet = validAdhered.length >= prop.minParticipants;
              const currentEditPrice = editPriceMap[prop.id] ?? prop.price;
              const currentEditVenue = editVenueMap[prop.id] ?? prop.venue;

              return (
                <div
                  key={prop.id}
                  className="p-4 rounded-xl border border-[#DCE1D9] bg-[#F8F9F6] space-y-4"
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <div>
                      <div className="text-xs font-bold text-[#087F75]">
                        {prop.status.toUpperCase()} · {prop.city} ·{' '}
                        <span className="tabular-nums">{prop.date}</span> · v
                        {prop.priceOrVenueVersion}
                      </div>
                      <h3 className="text-base font-bold text-[#101D35] mt-0.5">
                        {isIt ? prop.titleIt : prop.titleEn}
                      </h3>
                      <p className="text-xs text-[#4A576D]">
                        {prop.venue} ·{' '}
                        <strong className="tabular-nums">
                          {prop.price} {prop.currency}
                        </strong>{' '}
                        ·{' '}
                        <span className="tabular-nums font-bold text-[#101D35]">
                          {validAdhered.length} / {prop.minParticipants}{' '}
                          {isIt ? 'adesioni valide' : 'valid confirmations'}
                        </span>
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {prop.status === 'proposed' && (
                        <>
                          <button
                            type="button"
                            onClick={() => simulateCompatibleAdherents(prop.id, 7)}
                            className="px-3 py-2 rounded-lg border border-[#DCE1D9] bg-white text-xs font-semibold text-[#101D35] cursor-pointer"
                          >
                            {isIt
                              ? 'Simula altri compatibili'
                              : 'Simulate compatible'}
                          </button>
                          <button
                            type="button"
                            disabled={!thresholdMet}
                            onClick={() => confirmProposalAsTrainer(prop.id)}
                            className="px-4 py-2 rounded-lg bg-[#087F75] disabled:bg-[#CBD3C7] disabled:text-[#4A576D] text-white text-xs font-bold cursor-pointer disabled:cursor-not-allowed min-h-[40px]"
                          >
                            {thresholdMet
                              ? isIt
                                ? 'Conferma stage'
                                : 'Confirm workshop'
                              : isIt
                              ? `Conferma bloccata (${validAdhered.length}/${prop.minParticipants})`
                              : `Locked (${validAdhered.length}/${prop.minParticipants})`}
                          </button>
                        </>
                      )}

                      {prop.status === 'confirmed' && (
                        <button
                          type="button"
                          onClick={() => markProposalCompleted(prop.id)}
                          className="px-4 py-2 rounded-lg bg-[#101D35] text-white text-xs font-bold cursor-pointer min-h-[40px]"
                        >
                          {isIt
                            ? 'Segna evento svolto (49 € pilota)'
                            : 'Mark completed (€49 pilot)'}
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Price / Venue edit triggers reconfirmation */}
                  {prop.status !== 'completed' && (
                    <div className="pt-3 border-t border-[#DCE1D9] grid grid-cols-1 sm:grid-cols-12 gap-2 items-end">
                      <div className="sm:col-span-5">
                        <label className="block text-[11px] font-semibold text-[#4A576D] mb-1">
                          {isIt ? 'Modifica sede' : 'Edit venue'}
                        </label>
                        <input
                          type="text"
                          value={currentEditVenue}
                          onChange={(e) =>
                            setEditVenueMap((prev) => ({
                              ...prev,
                              [prop.id]: e.target.value,
                            }))
                          }
                          className="w-full h-9 px-2.5 rounded border border-[#CBD3C7] bg-white text-xs"
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <label className="block text-[11px] font-semibold text-[#4A576D] mb-1">
                          {isIt ? 'Modifica prezzo' : 'Edit price'}
                        </label>
                        <input
                          type="number"
                          value={currentEditPrice}
                          onChange={(e) =>
                            setEditPriceMap((prev) => ({
                              ...prev,
                              [prop.id]: Number(e.target.value),
                            }))
                          }
                          className="w-full h-9 px-2.5 rounded border border-[#CBD3C7] bg-white text-xs tabular-nums"
                        />
                      </div>
                      <div className="sm:col-span-4">
                        <button
                          type="button"
                          onClick={() =>
                            updateProposalConditions(prop.id, {
                              price: currentEditPrice,
                              venue: currentEditVenue,
                            })
                          }
                          className="w-full h-9 px-3 rounded border border-[#101D35] bg-white hover:bg-[#EBF8F4] text-xs font-semibold text-[#101D35] cursor-pointer"
                        >
                          {isIt
                            ? 'Aggiorna condizioni (richiede riconferma)'
                            : 'Update terms (requires re-confirm)'}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Participant Roster: Adesione vs Presenza vs Pagamento dichiarato */}
                  {prop.participations.length > 0 && (
                    <div className="pt-3 border-t border-[#DCE1D9] space-y-1.5">
                      <p className="text-[11px] font-bold text-[#344259]">
                        {isIt
                          ? 'Elenco partecipanti (distinzione adesione, pagamento dichiarato e presenza)'
                          : 'Participant roster (adhesion vs declared payment vs attendance)'}
                      </p>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                        {prop.participations.map((part) => (
                          <div
                            key={part.id}
                            className="p-2 rounded bg-white border border-[#E6EAE3] flex flex-wrap items-center justify-between gap-2 text-[11px]"
                          >
                            <span className="font-semibold text-[#101D35]">
                              {part.displayName} ({part.spotType === 'with_dog' ? t.common.withDog : t.common.auditor}) ·{' '}
                              <span className="text-[#087F75]">{part.state}</span>
                            </span>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  toggleParticipationPayment(prop.id, part.accountId)
                                }
                                className={`px-2 py-0.5 rounded border cursor-pointer ${
                                  part.organizerPaymentDeclared
                                    ? 'bg-[#B9EFE0] border-[#087F75] text-[#101D35] font-semibold'
                                    : 'border-[#DCE1D9] text-[#4A576D]'
                                }`}
                              >
                                {part.organizerPaymentDeclared
                                  ? isIt
                                    ? 'Quota ok'
                                    : 'Paid'
                                  : isIt
                                  ? 'Segna quota'
                                  : 'Mark paid'}
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  toggleParticipationAttendance(
                                    prop.id,
                                    part.accountId,
                                    part.attendance === 'present' ? 'absent' : 'present'
                                  )
                                }
                                className={`px-2 py-0.5 rounded border cursor-pointer ${
                                  part.attendance === 'present'
                                    ? 'bg-[#101D35] border-[#101D35] text-white font-semibold'
                                    : 'border-[#DCE1D9] text-[#4A576D]'
                                }`}
                              >
                                {part.attendance === 'present'
                                  ? isIt
                                    ? 'Presente'
                                    : 'Present'
                                  : isIt
                                  ? 'Presenza'
                                  : 'Attendance'}
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Individual Requests & Colleague Network Referrals */}
        <section className="bg-white border border-[#DCE1D9] rounded-2xl p-5 sm:p-6 space-y-4">
          <h2 className="text-lg font-bold text-[#101D35]">
            {isIt
              ? 'Richieste individuali e rinvio a colleghi (solo con consenso)'
              : 'Individual requests & colleague referrals (consent-gated)'}
          </h2>
          {trainerIndRequests.map((req) => (
            <div
              key={req.id}
              className="p-4 rounded-xl border border-[#DCE1D9] bg-[#F8F9F6] space-y-3 text-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-bold text-[#101D35]">
                    {isIt ? req.serviceIt : req.serviceEn} · {req.city}
                  </p>
                  <p className="text-[#4A576D]">
                    {req.dogName ? `${req.dogName} · ` : ''}
                    {req.dateWindow} ·{' '}
                    {isIt
                      ? 'Recapiti protetti fino ad autorizzazione'
                      : 'Contacts protected until authorization'}
                  </p>
                </div>
                <span className="font-bold text-[#087F75]">{req.status}</span>
              </div>

              {req.referrals.length === 0 && colleagues.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {colleagues.map((col) => (
                    <button
                      key={col.id}
                      type="button"
                      onClick={() =>
                        proposeColleagueReferral({
                          requestId: req.id,
                          toColleagueId: col.id,
                          reasonIt: `Agenda piena nella data richiesta: ${col.name} (${col.city}) segue lo stesso approccio collaborativo.`,
                          reasonEn: `Schedule full on requested date: ${col.name} (${col.city}) uses the same collaborative approach.`,
                          financialDisclosureIt:
                            'Nessun compenso commerciale tra colleghi per questa segnalazione.',
                          financialDisclosureEn:
                            'No commercial referral fee between colleagues.',
                        })
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#101D35] bg-white hover:bg-[#EBF8F4] text-xs font-semibold text-[#101D35] cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5 text-[#087F75]" aria-hidden="true" />
                      <span>
                        {isIt
                          ? `Proponi rinvio a ${col.name} (${col.city})`
                          : `Propose referral to ${col.name}`}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {req.referrals.map((ref) => (
                <div
                  key={ref.id}
                  className="p-3 rounded-lg bg-white border border-[#DCE1D9] space-y-1.5"
                >
                  <p className="font-bold text-[#101D35]">
                    {isIt ? 'Rinvio proposto a:' : 'Referral to:'}{' '}
                    {ref.toColleagueName} ({ref.toColleagueCity})
                  </p>
                  <p className="text-[#4A576D]">
                    {isIt ? 'Consenso cliente:' : 'Client consent:'}{' '}
                    <strong>{ref.clientConsent}</strong> ·{' '}
                    {isIt ? 'Esito collega:' : 'Colleague response:'}{' '}
                    <strong>{ref.colleagueResponse}</strong>
                  </p>
                  {ref.clientConsent === 'authorized' &&
                    ref.colleagueResponse === 'pending' && (
                      <div className="flex gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() =>
                            respondColleagueReferral(req.id, ref.id, 'accepted')
                          }
                          className="px-3 py-1.5 rounded bg-[#087F75] text-white font-semibold cursor-pointer"
                        >
                          {isIt
                            ? 'Simula accettazione collega'
                            : 'Simulate colleague accept'}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            respondColleagueReferral(req.id, ref.id, 'declined')
                          }
                          className="px-3 py-1.5 rounded border border-[#DCE1D9] font-semibold cursor-pointer"
                        >
                          {isIt
                            ? 'Simula rinuncia (torna al richiedente)'
                            : 'Simulate decline (returns to owner)'}
                        </button>
                      </div>
                    )}
                </div>
              ))}
            </div>
          ))}
        </section>
      </div>
    );
  };

  // --- BREEDER DASHBOARD ---
  const renderBreederDashboard = () => {
    const breeder =
      state.breeders.find((b) => b.id === activeAccount.linkedBreederId) ||
      state.breeders[0];
    const brLitters = state.litters.filter((l) => l.breederId === breeder.id);
    const brApps = state.breederApplications.filter(
      (a) =>
        (a.breederId === breeder.id || a.breederId === 'open_verified') &&
        a.status !== 'withdrawn'
    );
    const colBreeders = state.breeders.filter((b) =>
      breeder.colleagueBreederIds.includes(b.id)
    );
    const brHandovers = state.handoverInvites.filter(
      (h) => h.breederId === breeder.id
    );

    const autumnLitter =
      brLitters.find((l) => l.puppies.length > 0) || brLitters[0];
    const availablePuppies = autumnLitter?.puppies || [];

    return (
      <div className="space-y-8">
        {/* Litters Management */}
        <section className="bg-white border border-[#DCE1D9] rounded-2xl p-5 sm:p-6 space-y-4">
          <h2 className="text-lg font-bold text-[#101D35]">
            {isIt
              ? `Cucciolate — ${breeder.kennelName}`
              : `Litters — ${breeder.kennelName}`}
          </h2>

          <div className="space-y-4">
            {brLitters.map((lit) => (
              <div
                key={lit.id}
                className="p-4 rounded-xl border border-[#DCE1D9] bg-[#F8F9F6] space-y-3"
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold text-[#087F75]">
                      {lit.breed} · {lit.plannedPeriod} · {lit.status}
                    </p>
                    <h3 className="text-base font-bold text-[#101D35]">
                      {isIt ? lit.titleIt : lit.titleEn}
                    </h3>
                    {lit.totalPlacedFamilies > 0 && (
                      <p className="text-xs text-[#4A576D] mt-0.5">
                        {isIt
                          ? `Gruppo privato cucciolata: ${lit.groupJoinedIds.length} famiglie entrate · ${lit.groupUpdatesSharedIds.length} risposte su ${lit.totalPlacedFamilies} affidamenti`
                          : `Private litter group: ${lit.groupJoinedIds.length} joined · ${lit.groupUpdatesSharedIds.length} updates of ${lit.totalPlacedFamilies}`}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => toggleLitterApplicationsOpen(lit.id)}
                      className="px-3 py-2 rounded-lg border border-[#DCE1D9] bg-white text-xs font-semibold text-[#101D35] cursor-pointer"
                    >
                      {lit.status === 'applications_closed'
                        ? isIt
                          ? 'Riapri candidature'
                          : 'Reopen applications'
                        : isIt
                        ? 'Chiudi candidature'
                        : 'Close applications'}
                    </button>

                    {!lit.birthConfirmed ? (
                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          min={1}
                          max={10}
                          value={birthCount}
                          onChange={(e) => setBirthCount(Number(e.target.value))}
                          className="w-14 h-9 px-2 rounded border border-[#CBD3C7] bg-white text-xs tabular-nums"
                          aria-label="Numero cuccioli"
                        />
                        <button
                          type="button"
                          onClick={() => confirmLitterBirth(lit.id, birthCount)}
                          className="px-3 py-2 rounded-lg bg-[#087F75] text-white text-xs font-semibold cursor-pointer"
                        >
                          {isIt
                            ? 'Conferma nascita (genera schede)'
                            : 'Confirm birth (create cards)'}
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => confirmLitterBirth(lit.id, birthCount)}
                        className="px-3 py-2 rounded-lg bg-[#E6EAE3] text-[#4A576D] text-xs font-semibold cursor-pointer"
                      >
                        {isIt
                          ? 'Nascita confermata (verifica no duplicati)'
                          : 'Birth confirmed (no duplicates)'}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Applications with Compatibility Explanation (NO auto-ranking, NO contact before mutual accept) */}
        <section className="bg-white border border-[#DCE1D9] rounded-2xl p-5 sm:p-6 space-y-4">
          <div>
            <h2 className="text-lg font-bold text-[#101D35]">
              {isIt
                ? 'Candidature ricevute (compatibilità spiegata, nessuna graduatoria automatica)'
                : 'Received applications (explained compatibility, no automated ranking)'}
            </h2>
            <p className="text-xs text-[#4A576D] mt-1">
              {isIt
                ? 'I recapiti della famiglia non sono visibili finché entrambe le parti non accettano il colloquio. Le note interne restano private.'
                : 'Family contact details remain hidden until mutual interview acceptance. Internal notes stay private.'}
            </p>
          </div>

          <div className="space-y-4">
            {brApps.map((app) => (
              <div
                key={app.id}
                className="p-4 rounded-xl border border-[#DCE1D9] bg-[#F8F9F6] space-y-3 text-xs"
              >
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-[#101D35]">
                      {app.applicantName} · {app.breed}
                    </p>
                    <p className="text-[#087F75] font-semibold mt-0.5">
                      {isIt ? 'Compatibilità spiegata:' : 'Explained compatibility:'}{' '}
                      {app.region} · {app.desiredPeriod} ·{' '}
                      {app.desiredActivities.join(', ')}
                    </p>
                    <p className="text-[#344259] mt-1">
                      {isIt ? app.experienceIt : app.experienceEn}
                    </p>
                    <p className="text-[#4A576D] mt-1">
                      {isIt ? 'Colloquio:' : 'Interview:'}{' '}
                      {isIt
                        ? app.interviewAvailabilityIt
                        : app.interviewAvailabilityEn}
                    </p>
                  </div>
                  <span className="font-bold text-[#101D35] bg-white border border-[#DCE1D9] px-2.5 py-1 rounded self-start">
                    {app.status}
                  </span>
                </div>

                {/* Contact Protection Gate */}
                <div className="p-2.5 rounded-lg bg-white border border-[#E6EAE3] flex items-center gap-2">
                  <Lock className="w-3.5 h-3.5 text-[#087F75]" aria-hidden="true" />
                  <span>
                    {app.contactShared ? (
                      <strong className="text-[#087F75]">
                        {isIt ? 'Recapito sbloccato dopo accordo:' : 'Unlocked contact:'}{' '}
                        {app.applicantContact}
                      </strong>
                    ) : (
                      <span className="text-[#4A576D]">
                        {isIt
                          ? 'Recapito protetto fino ad accettazione reciproca del colloquio.'
                          : 'Contact hidden until mutual interview acceptance.'}
                      </span>
                    )}
                  </span>
                </div>

                {/* Breeder Actions */}
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      updateApplicationAsBreeder(app.id, 'invite_interview')
                    }
                    className="px-3 py-1.5 rounded-lg bg-[#087F75] text-white font-semibold cursor-pointer"
                  >
                    {isIt ? 'Invita al colloquio' : 'Invite to interview'}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateApplicationAsBreeder(app.id, 'invite_group_meeting')
                    }
                    className="px-3 py-1.5 rounded-lg bg-[#101D35] text-white font-semibold cursor-pointer"
                  >
                    {isIt ? 'Incontro di gruppo famiglie' : 'Group family meeting'}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateApplicationAsBreeder(app.id, 'offer_waitlist')
                    }
                    className="px-3 py-1.5 rounded-lg border border-[#DCE1D9] bg-white text-[#101D35] font-semibold cursor-pointer"
                  >
                    {isIt ? 'Proponi lista d’attesa' : 'Offer waitlist'}
                  </button>
                  {colBreeders.map((col) => (
                    <button
                      key={col.id}
                      type="button"
                      onClick={() =>
                        proposeBreederColleagueReferral(
                          app.id,
                          col.id,
                          `Pochi soggetti disponibili a maggio: ${col.kennelName} (${col.city}) alleva Lagotto con criteri analoghi.`
                        )
                      }
                      className="px-3 py-1.5 rounded-lg border border-[#087F75] bg-white text-[#087F75] font-semibold cursor-pointer"
                    >
                      {isIt
                        ? `Presenta a collega (${col.city})`
                        : `Refer to colleague (${col.city})`}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => updateApplicationAsBreeder(app.id, 'decline')}
                    className="px-3 py-1.5 rounded-lg border border-[#DCE1D9] bg-white text-red-700 font-semibold cursor-pointer"
                  >
                    {isIt ? 'Esito negativo motivato' : 'Decline privately'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Handover Invite & Private Litter Group */}
        <section className="bg-white border border-[#DCE1D9] rounded-2xl p-5 sm:p-6 space-y-4">
          <div>
            <h2 className="text-lg font-bold text-[#101D35]">
              {isIt
                ? 'Passaggio della scheda cucciolo e gruppo privato'
                : 'Puppy card handover & private litter group'}
            </h2>
            <p className="text-xs text-[#4A576D] mt-1">
              {isIt
                ? 'Invia alla famiglia affidataria un invito monouso valido 7 giorni (revocabile). Le note interne restano escluse.'
                : 'Send the adopting family a single-use 7-day revocable link. Internal notes stay excluded.'}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-end gap-3 p-4 rounded-xl bg-[#F8F9F6] border border-[#DCE1D9]">
            <div className="flex-1">
              <label className="block text-xs font-semibold text-[#344259] mb-1">
                {isIt ? 'Seleziona cucciolo da affidare' : 'Select puppy to hand over'}
              </label>
              <select
                value={handoverPuppyId}
                onChange={(e) => setHandoverPuppyId(e.target.value)}
                className="w-full h-10 px-3 rounded border border-[#CBD3C7] bg-white text-xs"
              >
                {availablePuppies.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.sex}) — {isIt ? p.coatIt : p.coatEn} [{p.status}]
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              onClick={() => {
                if (autumnLitter && handoverPuppyId) {
                  sendHandoverInvite(
                    autumnLitter.id,
                    handoverPuppyId,
                    'acc_non_owner'
                  );
                }
              }}
              className="px-4 py-2.5 rounded-lg bg-[#087F75] text-white text-xs font-bold cursor-pointer min-h-[40px]"
            >
              {isIt
                ? 'Invia passaggio scheda a Elena Conti'
                : 'Send card handover to Elena Conti'}
            </button>
          </div>

          {brHandovers.length > 0 && (
            <div className="space-y-2">
              {brHandovers.map((inv) => (
                <div
                  key={inv.id}
                  className="p-3 rounded-xl border border-[#DCE1D9] bg-[#F8F9F6] flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <strong>{inv.puppyName}</strong> · Token{' '}
                    <span className="font-mono">{inv.token}</span> ·{' '}
                    <span className="text-[#087F75] font-semibold">
                      {inv.status}
                    </span>{' '}
                    · {isIt ? 'Gruppo:' : 'Group:'} {inv.groupLitterInviteStatus}
                  </div>
                  {inv.status === 'pending' && (
                    <button
                      type="button"
                      onClick={() => revokeHandoverInvite(inv.id)}
                      className="text-red-700 font-semibold hover:underline cursor-pointer"
                    >
                      {isIt ? 'Revoca invito' : 'Revoke invite'}
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    );
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#087F75]">
            {activeAccount.name} · {activeAccount.city}
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#101D35] mt-1">
            {t.demoBar.roles[role]} — {t.nav.dashboard}
          </h1>
        </div>

        {/* Cumulative roles tabs on same account */}
        <div className="flex flex-wrap items-center gap-1.5 bg-white border border-[#DCE1D9] rounded-xl p-1">
          {activeAccount.roles.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => switchActiveRole(r)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                activeAccount.activeRole === r
                  ? 'bg-[#101D35] text-white'
                  : 'text-[#344259] hover:bg-[#F8F9F6]'
              }`}
            >
              {t.demoBar.roles[r]}
            </button>
          ))}
        </div>
      </div>

      {role === 'owner' && renderOwnerDashboard()}
      {role === 'non_owner' && renderNonOwnerDashboard()}
      {role === 'trainer' && renderTrainerDashboard()}
      {role === 'breeder' && renderBreederDashboard()}
    </div>
  );
};
