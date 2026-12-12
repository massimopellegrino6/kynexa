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

      {tab === 'litters' && (
        <section className="bg-white border border-[#DFD3C3] rounded-[18px] p-5 sm:p-6 space-y-4">
          <h2 className="text-lg font-bold text-[#21160F]">
            {isIt
              ? `Cucciolate — ${breeder.kennelName}`
              : `Litters — ${breeder.kennelName}`}
          </h2>

          <div className="divide-y divide-[#EFE5D6] border-t border-[#EFE5D6]">
            {brLitters.map((lit) => (
              <div
                key={lit.id}
                className="py-4 flex flex-col md:flex-row md:items-center justify-between gap-3"
              >
                <div>
                  <p className="text-xs font-bold text-[#A74717]">
                    {lit.breed} · {lit.plannedPeriod} · {t.statuses[lit.status]}
                  </p>
                  <h3 className="text-base font-bold text-[#21160F] mt-0.5">
                    {isIt ? lit.titleIt : lit.titleEn}
                  </h3>
                  {lit.totalPlacedFamilies > 0 && (
                    <p className="text-xs text-[#705F50] mt-0.5 tabular-nums">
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
                    className="px-4 py-2 rounded-full border border-[#DFD3C3] bg-white hover:bg-[#FCF7EF] text-xs font-semibold text-[#21160F] cursor-pointer min-h-[40px]"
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
                        className="w-14 h-10 px-2 rounded-xl border border-[#DFD3C3] bg-[#FCF7EF] text-xs text-[#21160F] tabular-nums"
                        aria-label={isIt ? 'Numero cuccioli' : 'Puppy count'}
                      />
                      <button
                        type="button"
                        onClick={() => confirmLitterBirth(lit.id, birthCount)}
                        className="px-4 py-2 rounded-full bg-[#FFB563] hover:bg-[#FFD49A] text-[#21160F] text-xs font-bold cursor-pointer min-h-[40px]"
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
                      className="px-4 py-2 rounded-full bg-[#EFE5D6] text-[#705F50] text-xs font-semibold cursor-pointer min-h-[40px]"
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
        <section className="bg-white border border-[#DFD3C3] rounded-[18px] p-5 sm:p-6 space-y-4">
          <div>
            <h2 className="text-lg font-bold text-[#21160F]">
              {isIt
                ? 'Candidature ricevute (compatibilità spiegata, nessuna graduatoria automatica)'
                : 'Received applications (explained compatibility, no automated ranking)'}
            </h2>
            <p className="text-xs text-[#705F50] mt-1">
              {isIt
                ? 'I recapiti della famiglia restano nascosti finché entrambe le parti non accettano il colloquio. Le note interne restano private e le candidature ritirate spariscono immediatamente.'
                : 'Family contacts stay hidden until mutual interview acceptance. Internal notes remain private and withdrawn applications vanish immediately.'}
            </p>
          </div>

          {brApps.length === 0 ? (
            <p className="text-xs text-[#705F50]">
              {isIt
                ? 'Nessuna candidatura attiva per questo allevamento.'
                : 'No active applications for this breeder.'}
            </p>
          ) : (
            <div className="divide-y divide-[#EFE5D6] border-t border-[#EFE5D6]">
              {brApps.map((app) => (
                <div key={app.id} className="py-4 space-y-3 text-xs">
                  <div className="flex flex-col md:flex-row md:items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-[#21160F]">
                        {app.applicantName} · {app.breed}
                      </p>
                      <p className="text-[#A74717] font-semibold mt-0.5">
                        {isIt ? 'Compatibilità spiegata:' : 'Explained compatibility:'}{' '}
                        {app.region} · {app.desiredPeriod} ·{' '}
                        {app.desiredActivities.join(', ')}
                      </p>
                      <p className="text-[#34291E] mt-1">
                        {isIt ? app.experienceIt : app.experienceEn}
                      </p>
                      <p className="text-[#705F50] mt-1">
                        {isIt ? 'Colloquio:' : 'Interview:'}{' '}
                        {isIt
                          ? app.interviewAvailabilityIt
                          : app.interviewAvailabilityEn}{' '}
                        · {formatLocalDate(app.createdAt, state.language)}
                      </p>
                    </div>
                    <span className="font-bold text-[#21160F] self-start">
                      {t.statuses[app.status]}
                    </span>
                  </div>

                  <div className="p-3 rounded-xl bg-[#FCF7EF] border border-[#EFE5D6] flex items-center gap-2">
                    <Lock className="w-3.5 h-3.5 text-[#A74717]" aria-hidden="true" />
                    <span>
                      {app.contactShared ? (
                        <strong className="text-[#A74717]">
                          {isIt ? 'Recapito sbloccato dopo accordo:' : 'Unlocked contact:'}{' '}
                          {app.applicantContact}
                        </strong>
                      ) : (
                        <span className="text-[#705F50]">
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
                      className="px-4 py-2 rounded-full bg-[#FFB563] hover:bg-[#FFD49A] text-[#21160F] font-bold cursor-pointer min-h-[38px]"
                    >
                      {isIt ? 'Invita al colloquio' : 'Invite to interview'}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateApplicationAsBreeder(app.id, 'invite_group_meeting')
                      }
                      className="px-4 py-2 rounded-full bg-[#21160F] hover:bg-[#34291E] text-[#FCF7EF] font-semibold cursor-pointer min-h-[38px]"
                    >
                      {isIt ? 'Incontro di gruppo famiglie' : 'Group family meeting'}
                    </button>
                    <button
                      type="button"
                      onClick={() => updateApplicationAsBreeder(app.id, 'offer_waitlist')}
                      className="px-4 py-2 rounded-full border border-[#DFD3C3] bg-white hover:bg-[#FCF7EF] text-[#21160F] font-semibold cursor-pointer min-h-[38px]"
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
                        className="px-4 py-2 rounded-full border border-[#A74717]/40 bg-white hover:bg-[#FFF2DF] text-[#A74717] font-semibold cursor-pointer min-h-[38px]"
                      >
                        {isIt
                          ? `Presenta a collega (${col.city})`
                          : `Refer to colleague (${col.city})`}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => updateApplicationAsBreeder(app.id, 'decline')}
                      className="px-4 py-2 rounded-full border border-[#DFD3C3] bg-white text-[#9A3412] font-semibold cursor-pointer min-h-[38px]"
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
        <section className="bg-white border border-[#DFD3C3] rounded-[18px] p-5 sm:p-6 space-y-4">
          <div>
            <h2 className="text-lg font-bold text-[#21160F]">
              {isIt
                ? 'Passaggio della scheda cucciolo e gruppo privato'
                : 'Puppy card handover & private litter group'}
            </h2>
            <p className="text-xs text-[#705F50] mt-1">
              {isIt
                ? 'Invia alla famiglia affidataria un invito monouso valido 7 giorni (revocabile). Le note interne restano escluse.'
                : 'Send the adopting family a single-use 7-day revocable link. Internal notes stay excluded.'}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 p-4 rounded-[16px] bg-[#FCF7EF] border border-[#DFD3C3] items-end">
            <div className="sm:col-span-5">
              <label className="block text-xs font-semibold text-[#34291E] mb-1">
                {isIt ? 'Cucciolo da affidare' : 'Select puppy'}
              </label>
              <select
                value={handoverPuppyId}
                onChange={(e) => setHandoverPuppyId(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-[#DFD3C3] bg-white text-xs text-[#21160F]"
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
              <label className="block text-xs font-semibold text-[#34291E] mb-1">
                {isIt ? 'Destinatario account' : 'Recipient account'}
              </label>
              <select
                value={targetAccountId}
                onChange={(e) => setTargetAccountId(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-[#DFD3C3] bg-white text-xs text-[#21160F]"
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
                className="w-full px-4 py-2.5 rounded-full bg-[#FFB563] hover:bg-[#FFD49A] text-[#21160F] text-xs font-bold cursor-pointer min-h-[40px]"
              >
                {isIt ? 'Invia passaggio' : 'Send handover'}
              </button>
            </div>
          </div>

          {brHandovers.length > 0 && (
            <div className="divide-y divide-[#EFE5D6] border-t border-[#EFE5D6]">
              {brHandovers.map((inv) => (
                <div
                  key={inv.id}
                  className="py-3 flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <strong className="text-[#21160F]">{inv.puppyName}</strong> · Token{' '}
                    <span className="font-mono">{inv.token}</span> ·{' '}
                    <span className="text-[#A74717] font-semibold">
                      {t.statuses[inv.status]}
                    </span>{' '}
                    · {isIt ? 'Scade:' : 'Expires:'}{' '}
                    {formatLocalDate(inv.expiresAt, state.language)}
                  </div>
                  {inv.status === 'pending' && (
                    <button
                      type="button"
                      onClick={() => revokeHandoverInvite(inv.id)}
                      className="text-[#9A3412] font-semibold hover:underline cursor-pointer min-h-[36px]"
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
