import React, {useMemo, useState} from 'react';
import {Archive, Baby, Edit3, Eye, Lock, Plus, Search, Settings2} from 'lucide-react';
import {LitterStatusBadge, LitterVisibilityBadge} from '../litters/LitterStatusBadge';
import {useKynexa} from '../../context/KynexaContext';
import {litterCopy} from '../../i18n/litterTranslations';
import {copy} from '../../i18n/translations';
import {getVisibleApplicationsForBreeder} from '../../utils/breederUtils';
import {formatLocalDate} from '../../utils/dateUtils';
import {getLitterVisibility} from '../../utils/litterPermissions';
import {resolveParentDisplay} from '../../utils/litterRelationships';
import {getLinkedBreederProfile} from '../../navigation/navigationPermissions';
import {
  type BreederLitterFilterKey,
  calculateLitterAge,
  computeBreederWorkspaceStats,
  computeLitterStats,
  filterBreederLitters,
  isLitterApplicationsOpen,
  isLitterHistorical,
} from '../../utils/litterUtils';

type BreederTab = 'litters' | 'applications' | 'handovers';

export const BreederDashboard: React.FC = () => {
  const {
    state,
    activeAccount,
    navigate,
    updateApplicationAsBreeder,
    proposeBreederColleagueReferral,
    archiveLitter,
    sendHandoverInvite,
    revokeHandoverInvite,
  } = useKynexa();

  const t = copy[state.language];
  const lt = litterCopy[state.language];
  const isIt = state.language === 'it';

  const [tab, setTab] = useState<BreederTab>('litters');
  const [litterQuery, setLitterQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<BreederLitterFilterKey>('all');
  const [handoverPuppyId, setHandoverPuppyId] = useState('pup_a1');
  const [targetAccountId, setTargetAccountId] = useState('acc_non_owner');

  const breeder = getLinkedBreederProfile(activeAccount, state.breeders);
  const brLitters = useMemo(
    () => (breeder ? state.litters.filter((l) => l.breederId === breeder.id) : []),
    [state.litters, breeder]
  );
  const filteredLitters = useMemo(
    () =>
      breeder
        ? filterBreederLitters(brLitters, breeder.id, state.breeders, state.dogs, {
            statusFilter,
            query: litterQuery,
          })
        : [],
    [brLitters, breeder, state.breeders, state.dogs, statusFilter, litterQuery]
  );
  const workspaceStats = useMemo(
    () =>
      breeder
        ? computeBreederWorkspaceStats(
            state.litters,
            state.breederApplications,
            state.litterCommunities,
            breeder.id
          )
        : {
            totalLitters: 0,
            activeLitters: 0,
            totalPuppies: 0,
            openApplications: 0,
            activeCommunities: 0,
          },
    [state.litters, state.breederApplications, state.litterCommunities, breeder]
  );

  if (!breeder) {
    return (
      <div className="kynexa-card-light p-6 sm:p-8 space-y-2">
        <h2 className="text-lg font-display font-bold text-[#171D26]">
          {isIt
            ? 'Profilo allevamento non associato'
            : 'No linked breeder profile'}
        </h2>
        <p className="text-sm text-[#485361]">
          {isIt
            ? `L’account ${activeAccount.name} ha il ruolo Allevatore ma non risulta ancora collegato a una scheda allevamento valida.`
            : `Account ${activeAccount.name} has the Breeder role but is not linked to a valid breeder profile.`}
        </p>
      </div>
    );
  }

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

  const autumnLitter =
    brLitters.find((l) => l.id === 'lit_lagotto_autumn26' && l.puppies.length > 0) ||
    brLitters.find((l) => l.puppies.length > 0) ||
    brLitters[0];
  const availablePuppies = autumnLitter?.puppies || [];

  const recipientAccounts = Object.values(state.accounts).filter(
    (a) => a.id !== activeAccount.id
  );

  const filterKeys: BreederLitterFilterKey[] = [
    'all',
    'planned',
    'pregnancy_confirmed',
    'growing',
    'applications_open',
    'ready_for_home',
    'historical',
    'private',
  ];

  const tabs: {id: BreederTab; label: string}[] = [
    {
      id: 'litters',
      label: isIt
        ? `Le mie cucciolate (${brLitters.length})`
        : `My litters (${brLitters.length})`,
    },
    {
      id: 'applications',
      label: isIt
        ? `Candidature (${brApps.length})`
        : `Applications (${brApps.length})`,
    },
    {
      id: 'handovers',
      label: isIt ? 'Passaggi scheda' : 'Card handovers',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2 border-b border-[#CDD2D9] pb-3">
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`px-4 py-2 rounded-[12px] text-xs font-semibold cursor-pointer min-h-[40px] whitespace-nowrap shrink-0 transition-colors ${
              tab === item.id
                ? 'bg-[#171D26] text-[#F8F8F4] dark-focus-surface'
                : 'bg-white border border-[#CDD2D9] text-[#343D49] hover:bg-[#E8EBEF]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'litters' && (
        <section className="space-y-6">
          {/* Header & Primary CTAs */}
          <div className="bg-white border border-[#CDD2D9] rounded-2xl p-5 sm:p-6 space-y-5">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="space-y-1">
                <p className="kynexa-eyebrow text-[#BD431A]">
                  {breeder.kennelName} · {lt.workspace.eyebrow}
                </p>
                <h2 className="text-xl font-display font-bold text-[#171D26]">
                  {lt.workspace.title}
                </h2>
                <p className="text-xs text-[#485361]">{lt.workspace.subtitle}</p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => navigate('litter_create')}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-[12px] bg-[#FF6B35] hover:bg-[#E65320] text-[#FFFFFF] text-xs font-bold cursor-pointer min-h-[42px]"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>{lt.workspace.newLitterCta}</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    navigate('litter_create', undefined, {
                      litterPeriod: 'historical',
                    })
                  }
                  className="px-4 py-2.5 rounded-[12px] border border-[#626D7B] bg-white hover:bg-[#E8EBEF] text-xs font-semibold text-[#171D26] cursor-pointer min-h-[42px]"
                >
                  {lt.workspace.registerHistoricalCta}
                </button>
              </div>
            </div>

            {/* Real KPI Summary */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              <div className="p-3.5 rounded-xl bg-[#F8F8F4] border border-[#CDD2D9]">
                <p className="text-[11px] text-[#485361]">
                  {lt.workspace.stats.total}
                </p>
                <p className="text-lg font-display font-bold text-[#171D26] tabular-nums">
                  {workspaceStats.totalLitters}
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-[#F8F8F4] border border-[#CDD2D9]">
                <p className="text-[11px] text-[#485361]">
                  {lt.workspace.stats.active}
                </p>
                <p className="text-lg font-display font-bold text-[#171D26] tabular-nums">
                  {workspaceStats.activeLitters}
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-[#F8F8F4] border border-[#CDD2D9]">
                <p className="text-[11px] text-[#485361]">
                  {lt.workspace.stats.puppies}
                </p>
                <p className="text-lg font-display font-bold text-[#171D26] tabular-nums">
                  {workspaceStats.totalPuppies}
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-[#F8F8F4] border border-[#CDD2D9]">
                <p className="text-[11px] text-[#485361]">
                  {lt.workspace.stats.applications}
                </p>
                <p className="text-lg font-display font-bold text-[#171D26] tabular-nums">
                  {workspaceStats.openApplications}
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-[#F8F8F4] border border-[#CDD2D9]">
                <p className="text-[11px] text-[#485361]">
                  {lt.workspace.stats.communities}
                </p>
                <p className="text-lg font-display font-bold text-[#171D26] tabular-nums">
                  {workspaceStats.activeCommunities}
                </p>
              </div>
            </div>

            {/* Search & 8 Filter Keys */}
            <div className="space-y-3 pt-2 border-t border-[#E8EBEF]">
              <div className="relative max-w-md">
                <Search
                  className="w-4 h-4 text-[#626D7B] absolute left-3 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={litterQuery}
                  onChange={(e) => setLitterQuery(e.target.value)}
                  placeholder={lt.workspace.searchPlaceholder}
                  aria-label={lt.workspace.searchPlaceholder}
                  className="w-full h-10 pl-9 pr-3 rounded-[8px] border border-[#626D7B] bg-white text-xs text-[#171D26]"
                />
              </div>

              <div className="flex flex-wrap gap-1.5">
                {filterKeys.map((fk) => (
                  <button
                    key={fk}
                    type="button"
                    onClick={() => setStatusFilter(fk)}
                    className={`px-3 py-1.5 rounded-[10px] text-xs font-semibold border cursor-pointer transition-colors ${
                      statusFilter === fk
                        ? 'bg-[#171D26] text-[#F8F8F4] border-[#171D26] dark-focus-surface'
                        : 'bg-[#F8F8F4] text-[#343D49] border-[#CDD2D9] hover:bg-[#E8EBEF]'
                    }`}
                  >
                    {lt.workspace.filters[fk]}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Litter List */}
          {filteredLitters.length === 0 ? (
            <div className="bg-white border border-[#CDD2D9] rounded-2xl p-8 text-center space-y-2">
              <p className="text-base font-display font-bold text-[#171D26]">
                {lt.workspace.emptyTitle}
              </p>
              <p className="text-xs text-[#485361]">{lt.workspace.emptyBody}</p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredLitters.map((lit) => {
                const stats = computeLitterStats(
                  lit,
                  state.breederApplications,
                  state.litterCommunityMemberships
                );
                const age = calculateLitterAge(lit.actualBirthDate, state.language);
                const vis = getLitterVisibility(lit);
                const mother = resolveParentDisplay(
                  lit.motherRef,
                  state.dogs,
                  state.breeders
                );
                const father = resolveParentDisplay(
                  lit.fatherRef,
                  state.dogs,
                  state.breeders
                );

                return (
                  <article
                    key={lit.id}
                    className="bg-white border border-[#CDD2D9] rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold text-[#BD431A]">
                          {lit.breed}
                        </span>
                        <LitterStatusBadge
                          status={lit.status}
                          language={state.language}
                          applicationsOpen={isLitterApplicationsOpen(lit)}
                        />
                        <LitterVisibilityBadge
                          visibility={vis}
                          language={state.language}
                        />
                      </div>

                      <h3 className="text-base font-display font-bold text-[#171D26]">
                        {isIt ? lit.titleIt : lit.titleEn}
                      </h3>

                      <p className="text-xs text-[#485361] tabular-nums">
                        {lit.city}, {lit.region} ·{' '}
                        {age ? `${lt.catalog.ageLabel}: ${age.label}` : lit.plannedPeriod}
                        {mother || father
                          ? ` · ${[mother?.name, father?.name]
                              .filter(Boolean)
                              .join(' × ')}`
                          : ''}
                      </p>

                      <p className="text-xs text-[#343D49] tabular-nums">
                        {stats.totalPuppies}{' '}
                        {lit.birthConfirmed
                          ? lt.catalog.puppiesCountLabel
                          : lt.catalog.expectedCountLabel}{' '}
                        · {stats.applicationsCount}{' '}
                        {isIt ? 'candidature' : 'applications'} ·{' '}
                        {stats.communityMembersCount}{' '}
                        {isIt ? 'membri community' : 'community members'}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => navigate('litter_manage', lit.id)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[12px] bg-[#171D26] hover:bg-[#252D38] text-[#F8F8F4] text-xs font-semibold cursor-pointer min-h-[38px] dark-focus-surface"
                      >
                        <Settings2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{lt.workspace.cardActions.manage}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => navigate('litter_edit', lit.id)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[12px] border border-[#626D7B] bg-white hover:bg-[#E8EBEF] text-xs font-semibold text-[#171D26] cursor-pointer min-h-[38px]"
                      >
                        <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{lt.workspace.cardActions.edit}</span>
                      </button>

                      {!lit.birthConfirmed && !isLitterHistorical(lit) && (
                        <button
                          type="button"
                          onClick={() => navigate('litter_manage', lit.id)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[12px] bg-[#FF6B35] hover:bg-[#E65320] text-[#FFFFFF] text-xs font-bold cursor-pointer min-h-[38px]"
                        >
                          <Baby className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{lt.workspace.cardActions.registerBirth}</span>
                        </button>
                      )}

                      {vis === 'public' && !lit.archived && (
                        <button
                          type="button"
                          onClick={() => navigate('litter_detail', lit.id)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[12px] border border-[#CDD2D9] bg-[#F8F8F4] hover:bg-[#E8EBEF] text-xs font-semibold text-[#171D26] cursor-pointer min-h-[38px]"
                        >
                          <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{lt.workspace.cardActions.publicPreview}</span>
                        </button>
                      )}

                      {!lit.archived && (
                        <button
                          type="button"
                          onClick={() => archiveLitter(lit.id)}
                          className="inline-flex items-center gap-1 px-3 py-2 rounded-[12px] border border-[#FECACA] bg-[#FEF2F2] text-xs font-semibold text-[#B91C1C] cursor-pointer min-h-[38px]"
                        >
                          <Archive className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{lt.workspace.cardActions.archive}</span>
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {tab === 'applications' && (
        <section className="bg-white border border-[#CDD2D9] rounded-2xl p-5 sm:p-6 space-y-4">
          <div>
            <h2 className="text-lg font-display font-bold text-[#171D26]">
              {isIt
                ? 'Candidature ricevute (compatibilità spiegata, nessuna graduatoria automatica)'
                : 'Received applications (explained compatibility, no automated ranking)'}
            </h2>
            <p className="text-xs text-[#485361] mt-1">
              {isIt
                ? 'I recapiti della famiglia restano nascosti finché entrambe le parti non accettano il colloquio. Le note interne restano private e le candidature ritirate spariscono immediatamente.'
                : 'Family contacts stay hidden until mutual interview acceptance. Internal notes remain private and withdrawn applications vanish immediately.'}
            </p>
          </div>

          {brApps.length === 0 ? (
            <p className="text-xs text-[#485361]">
              {isIt
                ? 'Nessuna candidatura attiva per questo allevamento.'
                : 'No active applications for this breeder.'}
            </p>
          ) : (
            <div className="divide-y divide-[#E8EBEF] border-t border-[#E8EBEF]">
              {brApps.map((app) => (
                <div key={app.id} className="py-4 space-y-3 text-xs">
                  <div className="flex flex-col md:flex-row md:items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-[#171D26]">
                        {app.applicantName} · {app.breed}
                      </p>
                      <p className="text-[#BD431A] font-semibold mt-0.5">
                        {isIt ? 'Compatibilità spiegata:' : 'Explained compatibility:'}{' '}
                        {app.region} · {app.desiredPeriod} ·{' '}
                        {app.desiredActivities.join(', ')}
                      </p>
                      <p className="text-[#343D49] mt-1">
                        {isIt ? app.experienceIt : app.experienceEn}
                      </p>
                      <p className="text-[#485361] mt-1">
                        {isIt ? 'Colloquio:' : 'Interview:'}{' '}
                        {isIt
                          ? app.interviewAvailabilityIt
                          : app.interviewAvailabilityEn}{' '}
                        · {formatLocalDate(app.createdAt, state.language)}
                      </p>
                    </div>
                    <span className="font-bold px-2 py-0.5 rounded-[4px] bg-[#E8EBEF] text-[#171D26] border border-[#CDD2D9] self-start">
                      {t.statuses[app.status]}
                    </span>
                  </div>

                  <div className="p-3 rounded-xl bg-[#E8EBEF] border border-[#CDD2D9] flex items-center gap-2">
                    <Lock className="w-3.5 h-3.5 text-[#963818]" aria-hidden="true" />
                    <span>
                      {app.contactShared ? (
                        <strong className="text-[#166534]">
                          {isIt ? 'Recapito sbloccato dopo accordo:' : 'Unlocked contact:'}{' '}
                          {app.applicantContact}
                        </strong>
                      ) : (
                        <span className="text-[#343D49]">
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
                      className="px-4 py-2 rounded-[12px] bg-[#FF6B35] hover:bg-[#E65320] text-[#FFFFFF] font-bold cursor-pointer min-h-[38px] transition-colors"
                    >
                      {isIt ? 'Invita al colloquio' : 'Invite to interview'}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateApplicationAsBreeder(app.id, 'invite_group_meeting')
                      }
                      className="px-4 py-2 rounded-[12px] bg-[#171D26] hover:bg-[#252D38] text-[#F8F8F4] font-semibold cursor-pointer min-h-[38px] dark-focus-surface transition-colors"
                    >
                      {isIt ? 'Incontro di gruppo famiglie' : 'Group family meeting'}
                    </button>
                    <button
                      type="button"
                      onClick={() => updateApplicationAsBreeder(app.id, 'offer_waitlist')}
                      className="px-4 py-2 rounded-[12px] border border-[#626D7B] bg-white hover:bg-[#E8EBEF] text-[#171D26] font-semibold cursor-pointer min-h-[38px] transition-colors"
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
                        className="px-4 py-2 rounded-[12px] border border-[#BD431A]/40 bg-white hover:bg-[#FFF4EE] text-[#963818] font-semibold cursor-pointer min-h-[38px] transition-colors"
                      >
                        {isIt
                          ? `Presenta a collega (${col.city})`
                          : `Refer to colleague (${col.city})`}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => updateApplicationAsBreeder(app.id, 'decline')}
                      className="px-4 py-2 rounded-[12px] border border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C] font-semibold cursor-pointer min-h-[38px] transition-colors"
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
        <section className="bg-white border border-[#CDD2D9] rounded-2xl p-5 sm:p-6 space-y-4">
          <div>
            <h2 className="text-lg font-display font-bold text-[#171D26]">
              {isIt
                ? 'Passaggio della scheda cucciolo e gruppo privato'
                : 'Puppy card handover & private litter group'}
            </h2>
            <p className="text-xs text-[#485361] mt-1">
              {isIt
                ? 'Invia alla famiglia affidataria un invito monouso valido 7 giorni (revocabile). Le note interne restano escluse.'
                : 'Send the adopting family a single-use 7-day revocable link. Internal notes stay excluded.'}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 p-4 rounded-2xl bg-[#F8F8F4] border border-[#CDD2D9] items-end">
            <div className="sm:col-span-5">
              <label className="block text-xs font-semibold text-[#171D26] mb-1">
                {isIt ? 'Cucciolo da affidare' : 'Select puppy'}
              </label>
              <select
                value={handoverPuppyId}
                onChange={(e) => setHandoverPuppyId(e.target.value)}
                className="w-full h-10 px-3 rounded-[8px] border border-[#626D7B] bg-white text-xs text-[#171D26]"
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
              <label className="block text-xs font-semibold text-[#171D26] mb-1">
                {isIt ? 'Destinatario account' : 'Recipient account'}
              </label>
              <select
                value={targetAccountId}
                onChange={(e) => setTargetAccountId(e.target.value)}
                className="w-full h-10 px-3 rounded-[8px] border border-[#626D7B] bg-white text-xs text-[#171D26]"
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
                className="w-full px-4 py-2.5 rounded-[12px] bg-[#FF6B35] hover:bg-[#E65320] text-[#FFFFFF] text-xs font-bold cursor-pointer min-h-[40px] transition-colors"
              >
                {isIt ? 'Invia passaggio' : 'Send handover'}
              </button>
            </div>
          </div>

          {brHandovers.length > 0 && (
            <div className="divide-y divide-[#E8EBEF] border-t border-[#E8EBEF]">
              {brHandovers.map((inv) => (
                <div
                  key={inv.id}
                  className="py-3 flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <strong className="text-[#171D26]">{inv.puppyName}</strong> · Token{' '}
                    <span className="font-mono text-[#171D26]">{inv.token}</span> ·{' '}
                    <span className="text-[#BD431A] font-semibold">
                      {t.statuses[inv.status]}
                    </span>{' '}
                    · {isIt ? 'Scade:' : 'Expires:'}{' '}
                    {formatLocalDate(inv.expiresAt, state.language)}
                  </div>
                  {inv.status === 'pending' && (
                    <button
                      type="button"
                      onClick={() => revokeHandoverInvite(inv.id)}
                      className="text-[#B91C1C] font-semibold hover:underline cursor-pointer min-h-[36px]"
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
