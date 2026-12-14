import React, {useState} from 'react';
import {AlertTriangle, Clock, Eye, EyeOff, Lock, Plus} from 'lucide-react';
import {useKynexa} from '../../context/KynexaContext';
import {copy} from '../../i18n/translations';
import {formatLocalDate} from '../../utils/dateUtils';
import {
  computeProposalCapacity,
  isPromoterAccount,
  isProposalOpenForJoining,
} from '../../utils/matchingUtils';

type OwnerTab = 'overview' | 'stages' | 'dogs';

export const OwnerDashboard: React.FC = () => {
  const {
    state,
    activeAccount,
    navigate,
    updateDemandStatus,
    joinOrConfirmProposal,
    withdrawFromProposal,
    acceptWaitlistOffer,
    declineWaitlistOffer,
    respondClientReferralConsent,
    addDogProfile,
    toggleDogPublicVisible,
    acceptHandoverInvite,
    toggleLitterGroupMembership,
  } = useKynexa();

  const t = copy[state.language];
  const isIt = state.language === 'it';

  const [tab, setTab] = useState<OwnerTab>('overview');
  const [showNewDog, setShowNewDog] = useState(false);
  const [newDogName, setNewDogName] = useState('');
  const [newDogBreed, setNewDogBreed] = useState('');
  const [newDogYear, setNewDogYear] = useState(2024);

  const accountDogs = state.dogs.filter((d) => d.ownerAccountId === activeAccount.id);
  const activeNonArchivedDogs = accountDogs.filter((d) => !d.archived);
  const myDemands = state.stageDemands.filter((d) => d.requesterId === activeAccount.id);
  const myIndRequests = state.individualRequests.filter(
    (r) => r.requesterId === activeAccount.id
  );
  const myHandoverInvites = state.handoverInvites.filter(
    (h) => h.targetAccountId === activeAccount.id
  );

  const relevantProposals = state.stageProposals.filter((p) => {
    const hasPart = p.participations.some(
      (part) => part.accountId === activeAccount.id && part.state !== 'cancelled'
    );
    return hasPart || p.status === 'proposed' || p.status === 'confirmed';
  });

  const tabs: {id: OwnerTab; label: string}[] = [
    {id: 'overview', label: isIt ? 'Panoramica' : 'Overview'},
    {id: 'stages', label: isIt ? 'Attività e stage' : 'Stages & requests'},
    {id: 'dogs', label: isIt ? 'Cani e passaggi' : 'Dogs & handovers'},
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2 border-b border-[#DFD3C3] pb-3">
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`px-4 py-2 rounded-full text-xs font-semibold cursor-pointer min-h-[40px] whitespace-nowrap shrink-0 transition-colors ${
              tab === item.id
                ? 'bg-[#21160F] text-[#FCF7EF]'
                : 'bg-white border border-[#DFD3C3] text-[#34291E] hover:bg-[#EFE5D6]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <dl className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-[#DFD3C3] rounded-[18px] p-5">
            <dt className="text-xs text-[#705F50]">
              {isIt ? 'Schede cane' : 'Dog profiles'}
            </dt>
            <dd className="text-2xl font-extrabold text-[#21160F] tabular-nums mt-1">
              {activeNonArchivedDogs.length}
            </dd>
          </div>
          <div className="bg-white border border-[#DFD3C3] rounded-[18px] p-5">
            <dt className="text-xs text-[#705F50]">
              {isIt ? 'Richieste stage' : 'Workshop demands'}
            </dt>
            <dd className="text-2xl font-extrabold text-[#21160F] tabular-nums mt-1">
              {myDemands.filter((d) => d.status === 'active').length}
            </dd>
          </div>
          <div className="bg-white border border-[#DFD3C3] rounded-[18px] p-5">
            <dt className="text-xs text-[#705F50]">
              {isIt ? 'Incarichi individuali' : '1-on-1 requests'}
            </dt>
            <dd className="text-2xl font-extrabold text-[#21160F] tabular-nums mt-1">
              {myIndRequests.filter((r) => r.status !== 'withdrawn').length}
            </dd>
          </div>
          <div className="bg-white border border-[#DFD3C3] rounded-[18px] p-5">
            <dt className="text-xs text-[#705F50]">
              {isIt ? 'Inviti passaggio' : 'Handover invites'}
            </dt>
            <dd className="text-2xl font-extrabold text-[#A74717] tabular-nums mt-1">
              {myHandoverInvites.filter((h) => h.status === 'pending').length}
            </dd>
          </div>
        </dl>
      )}

      {(tab === 'overview' || tab === 'dogs') && (
        <section className="bg-white border border-[#DFD3C3] rounded-[18px] p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-[#21160F]">
                {isIt ? 'I tuoi cani' : 'Your dogs'} ({accountDogs.length})
              </h2>
              <p className="text-xs text-[#705F50]">
                {isIt
                  ? 'Le schede nascono private. Concedi o revoca l’accesso selettivo per singolo professionista.'
                  : 'Profiles start private. Grant or revoke selective access per specialist.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowNewDog(!showNewDog)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#FFB563] hover:bg-[#FFD49A] text-[#21160F] text-xs font-bold cursor-pointer min-h-[40px] transition-colors"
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
              className="pt-4 border-t border-[#EFE5D6] grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
            >
              <div>
                <label className="block text-xs font-semibold text-[#34291E] mb-1">
                  {isIt ? 'Nome' : 'Name'}
                </label>
                <input
                  type="text"
                  value={newDogName}
                  onChange={(e) => setNewDogName(e.target.value)}
                  required
                  className="w-full h-10 px-3 rounded-xl border border-[#DFD3C3] bg-[#FCF7EF] text-sm text-[#21160F]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#34291E] mb-1">
                  {isIt ? 'Razza (facoltativa)' : 'Breed (optional)'}
                </label>
                <input
                  type="text"
                  value={newDogBreed}
                  onChange={(e) => setNewDogBreed(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-[#DFD3C3] bg-[#FCF7EF] text-sm text-[#21160F]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#34291E] mb-1">
                  {isIt ? 'Anno nascita' : 'Birth year'}
                </label>
                <input
                  type="number"
                  value={newDogYear}
                  onChange={(e) => setNewDogYear(Number(e.target.value))}
                  className="w-full h-10 px-3 rounded-xl border border-[#DFD3C3] bg-[#FCF7EF] text-sm text-[#21160F] tabular-nums"
                />
              </div>
              <button
                type="submit"
                className="h-10 px-4 rounded-full bg-[#21160F] hover:bg-[#34291E] text-[#FCF7EF] text-xs font-semibold cursor-pointer transition-colors"
              >
                {t.common.save}
              </button>
            </form>
          )}

          <div className="divide-y divide-[#EFE5D6] border-t border-[#EFE5D6]">
            {accountDogs.map((dog) => (
              <div
                key={dog.id}
                className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <p className="text-base font-bold text-[#21160F]">
                    {dog.name}{' '}
                    {dog.archived && (
                      <span className="text-xs font-normal text-[#705F50]">
                        ({isIt ? 'Archiviato' : 'Archived'})
                      </span>
                    )}
                  </p>
                  <p className="text-xs text-[#705F50] mt-0.5">
                    {isIt ? dog.breedIt : dog.breedEn} · {dog.birthYear} ·{' '}
                    {dog.publicVisible
                      ? isIt
                        ? 'Visibile in Esplora'
                        : 'Listed in Explore'
                      : isIt
                      ? 'Privato (non elencato)'
                      : 'Private (unlisted)'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleDogPublicVisible(dog.id)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[#DFD3C3] hover:bg-[#FCF7EF] text-xs font-semibold text-[#34291E] cursor-pointer min-h-[40px] transition-colors"
                  >
                    {dog.publicVisible ? (
                      <Eye className="w-3.5 h-3.5 text-[#A74717]" aria-hidden="true" />
                    ) : (
                      <EyeOff className="w-3.5 h-3.5 text-[#705F50]" aria-hidden="true" />
                    )}
                    <span>
                      {dog.publicVisible
                        ? isIt
                          ? 'Rendi privato'
                          : 'Make private'
                        : isIt
                        ? 'Mostra in Esplora'
                        : 'List in Explore'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('dog_detail', dog.id)}
                    className="px-4 py-2 rounded-full bg-[#21160F] hover:bg-[#34291E] text-[#FCF7EF] text-xs font-semibold cursor-pointer min-h-[40px] transition-colors"
                  >
                    {isIt ? 'Scheda e permessi' : 'Card & permissions'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {(tab === 'overview' || tab === 'stages') && (
        <>
          <section className="bg-white border border-[#DFD3C3] rounded-[18px] p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-bold text-[#21160F]">
                  {isIt
                    ? 'Proposte stage e adesioni'
                    : 'Workshop proposals & confirmations'}
                </h2>
                <p className="text-xs text-[#705F50]">
                  {isIt
                    ? 'L’adesione è esplicita. Se il docente cambia prezzo, sede o data devi riconfermare.'
                    : 'Enrollment is explicit. Price, venue, or date updates require re-confirmation.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate('requests')}
                className="text-xs font-semibold text-[#A74717] hover:underline cursor-pointer min-h-[36px]"
              >
                {isIt ? '+ Nuova richiesta' : '+ New request'}
              </button>
            </div>

            <div className="divide-y divide-[#EFE5D6] border-t border-[#EFE5D6]">
              {relevantProposals.map((prop) => {
                const cap = computeProposalCapacity(prop);
                const isPromoter = isPromoterAccount(prop, activeAccount, state.trainers);
                const isOpen = isProposalOpenForJoining(prop);
                const myPart = prop.participations.find(
                  (p) => p.accountId === activeAccount.id
                );
                const needsReconfirm =
                  myPart &&
                  (myPart.state === 'reconfirmation_needed' ||
                    (myPart.state === 'adhered' &&
                      myPart.lastConfirmedVersion !== prop.priceOrVenueVersion));
                const isAdhered =
                  myPart &&
                  myPart.state === 'adhered' &&
                  myPart.lastConfirmedVersion === prop.priceOrVenueVersion;
                const isWaitlistOffered = myPart?.state === 'waitlist_offered';
                const isWaitlist = myPart?.state === 'waitlist';

                return (
                  <div
                    key={prop.id}
                    className={`py-4 flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                      needsReconfirm ? 'bg-[#FFF4E0] -mx-3 px-3 rounded-[14px]' : ''
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="text-xs font-semibold text-[#A74717]">
                        {t.collectiveCard.states[cap.displayStatus]} · {prop.city} ·{' '}
                        <span className="tabular-nums">
                          {formatLocalDate(prop.date, state.language)}
                        </span>{' '}
                        ·{' '}
                        <span className="tabular-nums">
                          {prop.price} {prop.currency}
                        </span>
                      </div>
                      <h3 className="text-sm font-bold text-[#21160F]">
                        {isIt ? prop.titleIt : prop.titleEn}
                      </h3>
                      <p className="text-xs text-[#705F50]">
                        {prop.trainerName} · {prop.venue} ·{' '}
                        <span className="tabular-nums font-semibold text-[#21160F]">
                          {cap.validAdheredCount}/{prop.minParticipants}{' '}
                          {t.collectiveCard.explicitAdhesions.toLowerCase()}
                        </span>
                      </p>

                      {needsReconfirm && (
                        <p className="text-xs font-bold text-[#9A420A] flex items-center gap-1 pt-1">
                          <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>
                            {isIt
                              ? 'Condizioni aggiornate: riconferma esplicitamente per mantenere il posto.'
                              : 'Terms updated: explicitly re-confirm to keep your seat.'}
                          </span>
                        </p>
                      )}

                      {isWaitlistOffered && (
                        <p className="text-xs font-bold text-[#A74717] flex items-center gap-1 pt-1">
                          <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>
                            {isIt
                              ? `Posto liberato dalla lista d’attesa${
                                  myPart.waitlistOfferExpiresAt
                                    ? ` (scade ${formatLocalDate(
                                        myPart.waitlistOfferExpiresAt,
                                        state.language
                                      )})`
                                    : ''
                                }.`
                              : `Waitlist seat offered${
                                  myPart.waitlistOfferExpiresAt
                                    ? ` (expires ${formatLocalDate(
                                        myPart.waitlistOfferExpiresAt,
                                        state.language
                                      )})`
                                    : ''
                                }.`}
                          </span>
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {isPromoter ? (
                        <span className="text-xs text-[#705F50]">
                          {isIt ? 'Promotore evento' : 'Event promoter'}
                        </span>
                      ) : isWaitlistOffered ? (
                        <>
                          <button
                            type="button"
                            onClick={() => acceptWaitlistOffer(prop.id)}
                            className="px-4 py-2 rounded-full bg-[#FFB563] hover:bg-[#FFD49A] text-[#21160F] text-xs font-bold cursor-pointer min-h-[40px]"
                          >
                            {isIt ? 'Accetta posto' : 'Accept seat'}
                          </button>
                          <button
                            type="button"
                            onClick={() => declineWaitlistOffer(prop.id)}
                            className="px-3.5 py-2 rounded-full border border-[#DFD3C3] text-xs font-semibold text-[#34291E] cursor-pointer min-h-[40px]"
                          >
                            {t.common.decline}
                          </button>
                        </>
                      ) : isAdhered ? (
                        <>
                          <span className="text-xs font-bold text-[#21160F] bg-[#FFD49A] px-3 py-1.5 rounded-full">
                            {t.statuses.adhered}
                          </span>
                          {isOpen && (
                            <button
                              type="button"
                              onClick={() => withdrawFromProposal(prop.id)}
                              className="px-3.5 py-2 rounded-full border border-[#DFD3C3] bg-white text-xs font-semibold text-[#9A3412] hover:bg-[#FFF1ED] cursor-pointer min-h-[40px]"
                            >
                              {t.common.withdraw}
                            </button>
                          )}
                        </>
                      ) : isWaitlist ? (
                        <>
                          <span className="text-xs font-semibold text-[#705F50]">
                            {t.statuses.waitlist}
                          </span>
                          <button
                            type="button"
                            onClick={() => withdrawFromProposal(prop.id)}
                            className="px-3.5 py-2 rounded-full border border-[#DFD3C3] text-xs font-semibold text-[#9A3412] cursor-pointer min-h-[40px]"
                          >
                            {t.common.withdraw}
                          </button>
                        </>
                      ) : isOpen ? (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              joinOrConfirmProposal(
                                prop.id,
                                activeNonArchivedDogs.length > 0 ? 'with_dog' : 'auditor',
                                activeNonArchivedDogs[0]?.id
                              )
                            }
                            className="px-4 py-2 rounded-full bg-[#FFB563] hover:bg-[#FFD49A] text-[#21160F] text-xs font-bold cursor-pointer min-h-[40px] transition-colors"
                          >
                            {needsReconfirm
                              ? isIt
                                ? 'Riconferma adesione'
                                : 'Re-confirm spot'
                              : isIt
                              ? `Conferma con ${activeNonArchivedDogs[0]?.name || 'uditore'}`
                              : `Confirm with ${activeNonArchivedDogs[0]?.name || 'auditor'}`}
                          </button>
                          {needsReconfirm && (
                            <button
                              type="button"
                              onClick={() => withdrawFromProposal(prop.id)}
                              className="px-3.5 py-2 rounded-full border border-[#DFD3C3] text-xs font-semibold text-[#9A3412] cursor-pointer min-h-[40px]"
                            >
                              {t.common.withdraw}
                            </button>
                          )}
                        </>
                      ) : (
                        <span className="text-xs text-[#705F50]">
                          {t.collectiveCard.states[cap.displayStatus]}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <section className="bg-white border border-[#DFD3C3] rounded-[18px] p-5 space-y-3">
              <h2 className="text-base font-bold text-[#21160F]">
                {isIt ? 'Richieste stage attive' : 'Active workshop demands'} (
                {myDemands.length})
              </h2>
              {myDemands.length === 0 ? (
                <p className="text-xs text-[#705F50]">
                  {isIt
                    ? 'Nessuna richiesta stage creata. Apri Richiedi per inviare il caso Anakin (Bologna 15 mag 2027).'
                    : 'No workshop demands yet. Visit Post request to submit Anakin case (Bologna May 15, 2027).'}
                </p>
              ) : (
                <div className="divide-y divide-[#EFE5D6]">
                  {myDemands.map((d) => (
                    <div key={d.id} className="py-3 text-xs space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-bold text-[#21160F]">
                          {d.discipline} · {d.cities.join(', ')} (
                          {formatLocalDate(d.dateWindowStart, state.language)})
                        </p>
                        <span className="font-semibold text-[#A74717]">
                          {t.statuses[d.status]}
                        </span>
                      </div>
                      <p className="text-[#705F50] tabular-nums">
                        {d.dogName ? `${d.dogName} · ` : ''}
                        {isIt ? 'Max privato' : 'Private max'} {d.privateMaxBudgetEur} € ·{' '}
                        {isIt ? 'Scade:' : 'Expires:'}{' '}
                        {formatLocalDate(d.expiresAt, state.language)}
                      </p>
                      <div className="flex gap-3 pt-0.5">
                        {d.status === 'active' && (
                          <button
                            type="button"
                            onClick={() => updateDemandStatus(d.id, 'paused')}
                            className="text-xs font-semibold text-[#34291E] hover:underline cursor-pointer"
                          >
                            {isIt ? 'Metti in pausa' : 'Pause'}
                          </button>
                        )}
                        {d.status === 'paused' && (
                          <button
                            type="button"
                            onClick={() => updateDemandStatus(d.id, 'active')}
                            className="text-xs font-semibold text-[#A74717] hover:underline cursor-pointer"
                          >
                            {isIt ? 'Riattiva' : 'Resume'}
                          </button>
                        )}
                        {d.status !== 'withdrawn' && d.status !== 'fulfilled' && (
                          <button
                            type="button"
                            onClick={() => updateDemandStatus(d.id, 'withdrawn')}
                            className="text-xs font-semibold text-[#9A3412] hover:underline cursor-pointer"
                          >
                            {t.common.withdraw}
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="bg-white border border-[#DFD3C3] rounded-[18px] p-5 space-y-3">
              <h2 className="text-base font-bold text-[#21160F]">
                {isIt
                  ? 'Incarichi individuali e rinvii su consenso'
                  : 'Individual requests & consent referrals'}
              </h2>
              {myIndRequests.length === 0 ? (
                <p className="text-xs text-[#705F50]">
                  {isIt
                    ? 'Nessuna richiesta individuale attiva.'
                    : 'No active individual requests.'}
                </p>
              ) : (
                <div className="divide-y divide-[#EFE5D6]">
                  {myIndRequests.map((req) => (
                    <div key={req.id} className="py-3 space-y-2 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-bold text-[#21160F]">
                          {isIt ? req.serviceIt : req.serviceEn} · {req.city}
                        </p>
                        <span className="font-semibold text-[#A74717]">
                          {t.statuses[req.status]}
                        </span>
                      </div>
                      <p className="text-[#705F50]">
                        {req.dogName ? `${req.dogName} · ` : ''}
                        {req.dateWindow}
                      </p>
                      {req.referrals.map((ref) => (
                        <div
                          key={ref.id}
                          className="p-3.5 rounded-[14px] bg-[#FCF7EF] border border-[#A74717]/40 space-y-2"
                        >
                          <p className="font-bold text-[#A74717]">
                            {isIt
                              ? `Segnalazione proposta verso ${ref.toColleagueName}`
                              : `Referral proposed to ${ref.toColleagueName}`}
                          </p>
                          <p className="text-[#34291E]">
                            {isIt ? ref.reasonIt : ref.reasonEn}
                          </p>
                          <p className="text-[11px] text-[#705F50] flex items-center gap-1">
                            <Lock className="w-3 h-3 text-[#A74717]" aria-hidden="true" />
                            <span>
                              {isIt ? ref.financialDisclosureIt : ref.financialDisclosureEn}
                            </span>
                          </p>
                          {ref.clientConsent === 'pending' ? (
                            <div className="flex flex-wrap gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  respondClientReferralConsent(
                                    req.id,
                                    ref.id,
                                    'authorized'
                                  )
                                }
                                className="px-3.5 py-1.5 rounded-full bg-[#21160F] text-[#FCF7EF] font-semibold cursor-pointer min-h-[36px]"
                              >
                                {isIt
                                  ? 'Autorizza invio al collega'
                                  : 'Authorize referral'}
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  respondClientReferralConsent(
                                    req.id,
                                    ref.id,
                                    'declined'
                                  )
                                }
                                className="px-3.5 py-1.5 rounded-full border border-[#DFD3C3] bg-white text-[#34291E] font-semibold cursor-pointer min-h-[36px]"
                              >
                                {t.common.decline}
                              </button>
                            </div>
                          ) : (
                            <p className="font-semibold text-[#21160F]">
                              {isIt ? 'Consenso:' : 'Consent:'}{' '}
                              {t.statuses[ref.clientConsent]} ·{' '}
                              {isIt ? 'Esito collega:' : 'Colleague:'}{' '}
                              {t.statuses[ref.colleagueResponse]}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </>
      )}

      {(tab === 'overview' || tab === 'dogs') && myHandoverInvites.length > 0 && (
        <section className="bg-white border border-[#DFD3C3] rounded-[18px] p-5 sm:p-6 space-y-3">
          <h2 className="text-base font-bold text-[#21160F]">
            {isIt
              ? 'Passaggi scheda e gruppo privato cucciolata'
              : 'Puppy card handovers & private litter group'}
          </h2>
          <div className="divide-y divide-[#EFE5D6]">
            {myHandoverInvites.map((inv) => (
              <div
                key={inv.id}
                className="py-3 flex flex-wrap items-center justify-between gap-3 text-xs"
              >
                <div>
                  <p className="font-bold text-[#21160F]">
                    {inv.puppyName} ({inv.breed}) · {inv.breederName}
                  </p>
                  <p className="text-[#705F50]">
                    Token: <span className="font-mono">{inv.token}</span> ·{' '}
                    {t.statuses[inv.status]} ·{' '}
                    {isIt ? 'Scade:' : 'Expires:'}{' '}
                    {formatLocalDate(inv.expiresAt, state.language)}
                  </p>
                </div>

                {inv.status === 'pending' && (
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => acceptHandoverInvite(inv.token, true)}
                      className="px-4 py-2 rounded-full bg-[#FFB563] hover:bg-[#FFD49A] text-[#21160F] font-semibold cursor-pointer min-h-[38px]"
                    >
                      {isIt
                        ? 'Accetta scheda + gruppo cucciolata'
                        : 'Accept card + litter group'}
                    </button>
                    <button
                      type="button"
                      onClick={() => acceptHandoverInvite(inv.token, false)}
                      className="px-4 py-2 rounded-full border border-[#21160F] text-[#21160F] font-semibold cursor-pointer min-h-[38px]"
                    >
                      {isIt ? 'Solo scheda cane' : 'Card only'}
                    </button>
                  </div>
                )}

                {inv.status === 'accepted' && (
                  <button
                    type="button"
                    onClick={() =>
                      toggleLitterGroupMembership(
                        inv.id,
                        inv.groupLitterInviteStatus !== 'joined'
                      )
                    }
                    className="px-4 py-2 rounded-full border border-[#DFD3C3] bg-white hover:bg-[#FCF7EF] text-[#34291E] font-semibold cursor-pointer min-h-[38px]"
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
          </div>
        </section>
      )}
    </div>
  );
};
