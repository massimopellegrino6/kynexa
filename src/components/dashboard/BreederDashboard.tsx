import React, {useState} from 'react';
import {Lock} from 'lucide-react';
import {useKynexa} from '../../context/KynexaContext';
import {copy} from '../../i18n/translations';
import {getVisibleApplicationsForBreeder} from '../../utils/breederUtils';
import {formatLocalDate} from '../../utils/dateUtils';

type BreederTab = 'litters' | 'applications' | 'handovers';

export const BreederDashboard: React.FC = () => {
  const {
    state,
    activeAccount,
    updateApplicationAsBreeder,
    proposeBreederColleagueReferral,
    confirmLitterBirth,
    toggleLitterApplicationsOpen,
    sendHandoverInvite,
    revokeHandoverInvite,
  } = useKynexa();

  const t = copy[state.language];
  const isIt = state.language === 'it';

  const [tab, setTab] = useState<BreederTab>('applications');
  const [birthCount, setBirthCount] = useState(6);
  const [handoverPuppyId, setHandoverPuppyId] = useState('pup_a1');
  const [targetAccountId, setTargetAccountId] = useState('acc_non_owner');

  const breeder =
    state.breeders.find((b) => b.id === activeAccount.linkedBreederId) ||
    state.breeders[0];
  const brLitters = state.litters.filter((l) => l.breederId === breeder.id);
  const brApps = getVisibleApplicationsForBreeder(
    state.breederApplications,
    breeder.id
  );
  const colBreeders = state.breeders.filter((b) =>
    breeder.colleagueBreederIds.includes(b.id)
  );
  const brHandovers = state.handoverInvites.filter(
    (h) => h.breederId === breeder.id
  );

  const autumnLitter = brLitters.find((l) => l.puppies.length > 0) || brLitters[0];
  const availablePuppies = autumnLitter?.puppies || [];

  const recipientAccounts = Object.values(state.accounts).filter(
    (a) => a.id !== activeAccount.id
  );

  const tabs: {id: BreederTab; label: string}[] = [
    {
      id: 'applications',
      label: isIt
        ? `Candidature (${brApps.length})`
        : `Applications (${brApps.length})`,
    },
    {
      id: 'litters',
      label: isIt
        ? `Cucciolate (${brLitters.length})`
        : `Litters (${brLitters.length})`,
    },
    {
      id: 'handovers',
      label: isIt ? 'Passaggi scheda' : 'Card handovers',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-1.5 border-b border-[#DCE1D9] pb-3">
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer min-h-[40px] whitespace-nowrap shrink-0 transition-colors ${
              tab === item.id
                ? 'bg-[#087F75] text-white'
                : 'bg-white border border-[#DCE1D9] text-[#344259] hover:bg-[#EBF8F4]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'litters' && (
        <section className="bg-white border border-[#DCE1D9] rounded-2xl p-5 sm:p-6 space-y-4">
          <h2 className="text-lg font-bold text-[#101D35]">
            {isIt
              ? `Cucciolate — ${breeder.kennelName}`
              : `Litters — ${breeder.kennelName}`}
          </h2>

          <div className="divide-y divide-[#E6EAE3] border-t border-[#E6EAE3]">
            {brLitters.map((lit) => (
              <div
                key={lit.id}
                className="py-4 flex flex-col md:flex-row md:items-center justify-between gap-3"
              >
                <div>
                  <p className="text-xs font-bold text-[#087F75]">
                    {lit.breed} · {lit.plannedPeriod} · {t.statuses[lit.status]}
                  </p>
                  <h3 className="text-base font-bold text-[#101D35] mt-0.5">
                    {isIt ? lit.titleIt : lit.titleEn}
                  </h3>
                  {lit.totalPlacedFamilies > 0 && (
                    <p className="text-xs text-[#4A576D] mt-0.5 tabular-nums">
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
                    className="px-3.5 py-2 rounded-lg border border-[#DCE1D9] bg-white text-xs font-semibold text-[#101D35] cursor-pointer min-h-[40px]"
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
                        className="w-14 h-10 px-2 rounded-lg border border-[#CBD3C7] bg-[#F8F9F6] text-xs tabular-nums"
                        aria-label={isIt ? 'Numero cuccioli' : 'Puppy count'}
                      />
                      <button
                        type="button"
                        onClick={() => confirmLitterBirth(lit.id, birthCount)}
                        className="px-3.5 py-2 rounded-lg bg-[#087F75] text-white text-xs font-semibold cursor-pointer min-h-[40px]"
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
                      className="px-3.5 py-2 rounded-lg bg-[#E6EAE3] text-[#4A576D] text-xs font-semibold cursor-pointer min-h-[40px]"
                    >
                      {isIt
                        ? 'Nascita confermata (verifica no duplicati)'
                        : 'Birth confirmed (no duplicates)'}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {tab === 'applications' && (
        <section className="bg-white border border-[#DCE1D9] rounded-2xl p-5 sm:p-6 space-y-4">
          <div>
            <h2 className="text-lg font-bold text-[#101D35]">
              {isIt
                ? 'Candidature ricevute (compatibilità spiegata, nessuna graduatoria automatica)'
                : 'Received applications (explained compatibility, no automated ranking)'}
            </h2>
            <p className="text-xs text-[#4A576D] mt-1">
              {isIt
                ? 'I recapiti della famiglia restano nascosti finché entrambe le parti non accettano il colloquio. Le note interne restano private e le candidature ritirate spariscono immediatamente.'
                : 'Family contacts stay hidden until mutual interview acceptance. Internal notes remain private and withdrawn applications vanish immediately.'}
            </p>
          </div>

          {brApps.length === 0 ? (
            <p className="text-xs text-[#4A576D]">
              {isIt
                ? 'Nessuna candidatura attiva per questo allevamento.'
                : 'No active applications for this breeder.'}
            </p>
          ) : (
            <div className="divide-y divide-[#E6EAE3] border-t border-[#E6EAE3]">
              {brApps.map((app) => (
                <div key={app.id} className="py-4 space-y-3 text-xs">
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
                          : app.interviewAvailabilityEn}{' '}
                        · {formatLocalDate(app.createdAt, state.language)}
                      </p>
                    </div>
                    <span className="font-bold text-[#101D35] self-start">
                      {t.statuses[app.status]}
                    </span>
                  </div>

                  <div className="p-2.5 rounded-lg bg-[#F8F9F6] border border-[#E6EAE3] flex items-center gap-2">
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

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        updateApplicationAsBreeder(app.id, 'invite_interview')
                      }
                      className="px-3.5 py-2 rounded-lg bg-[#087F75] text-white font-semibold cursor-pointer min-h-[38px]"
                    >
                      {isIt ? 'Invita al colloquio' : 'Invite to interview'}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateApplicationAsBreeder(app.id, 'invite_group_meeting')
                      }
                      className="px-3.5 py-2 rounded-lg bg-[#101D35] text-white font-semibold cursor-pointer min-h-[38px]"
                    >
                      {isIt ? 'Incontro di gruppo famiglie' : 'Group family meeting'}
                    </button>
                    <button
                      type="button"
                      onClick={() => updateApplicationAsBreeder(app.id, 'offer_waitlist')}
                      className="px-3.5 py-2 rounded-lg border border-[#DCE1D9] bg-white text-[#101D35] font-semibold cursor-pointer min-h-[38px]"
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
                        className="px-3.5 py-2 rounded-lg border border-[#087F75] bg-white text-[#087F75] font-semibold cursor-pointer min-h-[38px]"
                      >
                        {isIt
                          ? `Presenta a collega (${col.city})`
                          : `Refer to colleague (${col.city})`}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => updateApplicationAsBreeder(app.id, 'decline')}
                      className="px-3.5 py-2 rounded-lg border border-[#DCE1D9] bg-white text-red-700 font-semibold cursor-pointer min-h-[38px]"
                    >
                      {isIt ? 'Esito negativo motivato' : 'Decline privately'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {tab === 'handovers' && (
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

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 p-4 rounded-xl bg-[#F8F9F6] border border-[#DCE1D9] items-end">
            <div className="sm:col-span-5">
              <label className="block text-xs font-semibold text-[#344259] mb-1">
                {isIt ? 'Cucciolo da affidare' : 'Select puppy'}
              </label>
              <select
                value={handoverPuppyId}
                onChange={(e) => setHandoverPuppyId(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-[#CBD3C7] bg-white text-xs"
              >
                {availablePuppies.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.sex}) — {isIt ? p.coatIt : p.coatEn} [
                    {t.statuses[p.status]}]
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-4">
              <label className="block text-xs font-semibold text-[#344259] mb-1">
                {isIt ? 'Destinatario account' : 'Recipient account'}
              </label>
              <select
                value={targetAccountId}
                onChange={(e) => setTargetAccountId(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-[#CBD3C7] bg-white text-xs"
              >
                {recipientAccounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    {acc.name} ({acc.city})
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-3">
              <button
                type="button"
                onClick={() => {
                  if (autumnLitter && handoverPuppyId) {
                    sendHandoverInvite(autumnLitter.id, handoverPuppyId, targetAccountId);
                  }
                }}
                className="w-full px-4 py-2.5 rounded-lg bg-[#087F75] text-white text-xs font-bold cursor-pointer min-h-[40px]"
              >
                {isIt ? 'Invia passaggio' : 'Send handover'}
              </button>
            </div>
          </div>

          {brHandovers.length > 0 && (
            <div className="divide-y divide-[#E6EAE3] border-t border-[#E6EAE3]">
              {brHandovers.map((inv) => (
                <div
                  key={inv.id}
                  className="py-3 flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <strong>{inv.puppyName}</strong> · Token{' '}
                    <span className="font-mono">{inv.token}</span> ·{' '}
                    <span className="text-[#087F75] font-semibold">
                      {t.statuses[inv.status]}
                    </span>{' '}
                    · {isIt ? 'Scade:' : 'Expires:'}{' '}
                    {formatLocalDate(inv.expiresAt, state.language)}
                  </div>
                  {inv.status === 'pending' && (
                    <button
                      type="button"
                      onClick={() => revokeHandoverInvite(inv.id)}
                      className="text-red-700 font-semibold hover:underline cursor-pointer min-h-[36px]"
                    >
                      {isIt ? 'Revoca invito' : 'Revoke invite'}
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
};
