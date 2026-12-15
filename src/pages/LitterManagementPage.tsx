import React, {useMemo, useState} from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  Baby,
  BookOpen,
  Check,
  Edit3,
  Eye,
  Lock,
  ShieldCheck,
  Users,
} from 'lucide-react';
import {ImageWithFallback} from '../components/ImageWithFallback';
import {LitterBirthForm} from '../components/litters/LitterBirthForm';
import {
  LitterStatusBadge,
  LitterVisibilityBadge,
  PuppyStatusBadge,
} from '../components/litters/LitterStatusBadge';
import {LitterTimelinePreview} from '../components/litters/LitterTimelinePreview';
import {LitterVisibilitySettings} from '../components/litters/LitterVisibilitySettings';
import {useKynexa} from '../context/KynexaContext';
import {litterCopy} from '../i18n/litterTranslations';
import {copy} from '../i18n/translations';
import type {PuppyCard} from '../types/kynexa';
import type {IndividualPuppyStatus} from '../types/litters';
import {getVisibleApplicationsForBreeder} from '../utils/breederUtils';
import {formatLocalDate} from '../utils/dateUtils';
import {
  canManageLitter,
  getLitterVisibility,
  normalizePuppyStatus,
} from '../utils/litterPermissions';
import {resolveParentDisplay} from '../utils/litterRelationships';
import {
  calculateLitterAge,
  computeLitterStats,
  isLitterApplicationsOpen,
  isLitterHistorical,
} from '../utils/litterUtils';

type ManageTab =
  | 'overview'
  | 'puppies'
  | 'applications'
  | 'diary'
  | 'community'
  | 'settings';

const INDIVIDUAL_PUPPY_STATUSES: IndividualPuppyStatus[] = [
  'under_evaluation',
  'available_for_application',
  'family_selected',
  'assigned',
  'placement_completed',
  'retained_by_breeder',
  'unavailable',
];

export const LitterManagementPage: React.FC = () => {
  const {
    state,
    nav,
    activeAccount,
    navigate,
    registerLitterBirth,
    updatePuppyCard,
    updateLitterVisibility,
    transitionLitterStatus,
    toggleLitterApplicationsOpen,
    updateApplicationAsBreeder,
    archiveLitter,
  } = useKynexa();

  const isIt = state.language === 'it';
  const t = litterCopy[state.language];
  const globalT = copy[state.language];

  const litter = useMemo(
    () => state.litters.find((l) => l.id === nav.detailId) || null,
    [state.litters, nav.detailId]
  );

  const [tab, setTab] = useState<ManageTab>('overview');
  const [showBirthForm, setShowBirthForm] = useState(false);
  const [editingPuppyId, setEditingPuppyId] = useState<string | null>(null);
  const [puppyDraft, setPuppyDraft] = useState<Partial<PuppyCard>>({});

  if (!litter || !canManageLitter(activeAccount, litter, state.breeders)) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-8 py-12 space-y-4">
        <button
          type="button"
          onClick={() => navigate('dashboard')}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#BD431A] hover:underline cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>{isIt ? 'Torna alla dashboard' : 'Back to dashboard'}</span>
        </button>
        <div className="kynexa-card-light p-8 space-y-2">
          <div className="inline-flex items-center gap-2 text-xs font-bold text-[#963818]">
            <Lock className="w-4 h-4" aria-hidden="true" />
            <span>{isIt ? 'Accesso riservato' : 'Restricted access'}</span>
          </div>
          <h1 className="kynexa-h3 text-[#171D26]">
            {isIt
              ? 'Gestione riservata all’allevatore titolare'
              : 'Management restricted to the owning breeder'}
          </h1>
          <p className="text-sm text-[#485361]">
            {isIt
              ? 'Solo l’account allevatore proprietario di questa cucciolata può accedere alle impostazioni private, alle note interne e alla gestione delle schede.'
              : 'Only the owning breeder account can access private settings, internal notes, and puppy management.'}
          </p>
        </div>
      </div>
    );
  }

  const stats = computeLitterStats(
    litter,
    state.breederApplications,
    state.litterCommunityMemberships
  );
  const age = calculateLitterAge(litter.actualBirthDate, state.language);
  const visibility = getLitterVisibility(litter);
  const appsOpen = isLitterApplicationsOpen(litter);
  const historical = isLitterHistorical(litter);
  const mother = resolveParentDisplay(
    litter.motherRef,
    state.dogs,
    state.breeders
  );
  const father = resolveParentDisplay(
    litter.fatherRef,
    state.dogs,
    state.breeders
  );
  const litterApps = getVisibleApplicationsForBreeder(
    state.breederApplications,
    litter.breederId
  ).filter((a) => a.litterId === litter.id);
  const community = state.litterCommunities.find(
    (c) => c.litterId === litter.id
  );
  const memberships = state.litterCommunityMemberships.filter(
    (m) => m.litterId === litter.id
  );

  const startEditPuppy = (pup: PuppyCard) => {
    setEditingPuppyId(pup.id);
    setPuppyDraft({
      name: pup.name,
      collarColor: pup.collarColor || '',
      coatIt: pup.coatIt,
      coatEn: pup.coatEn,
      status: normalizePuppyStatus(pup.status),
      birthWeightGrams: pup.birthWeightGrams,
      notesPublicIt: pup.notesPublicIt || '',
      notesPublicEn: pup.notesPublicEn || '',
      notesPrivateIt: pup.notesPrivateIt || '',
    });
  };

  const savePuppyEdit = (pupId: string) => {
    const res = updatePuppyCard(litter.id, pupId, {
      ...puppyDraft,
      temporaryName: puppyDraft.name,
    });
    if (res.ok) {
      setEditingPuppyId(null);
    }
  };

  const tabItems: {id: ManageTab; label: string}[] = [
    {id: 'overview', label: t.workspace.managementTabs.overview},
    {
      id: 'puppies',
      label: `${t.workspace.managementTabs.puppies} (${litter.puppies.length})`,
    },
    {
      id: 'applications',
      label: `${t.workspace.managementTabs.applications} (${litterApps.length})`,
    },
    {id: 'diary', label: t.workspace.managementTabs.diary},
    {
      id: 'community',
      label: `${t.workspace.managementTabs.community} (${stats.communityMembersCount})`,
    },
    {id: 'settings', label: t.workspace.managementTabs.settings},
  ];

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-8 sm:py-10 space-y-6">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => navigate('dashboard')}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#BD431A] hover:underline cursor-pointer min-h-[38px]"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>{t.workspace.title}</span>
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => navigate('litter_edit', litter.id)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[12px] border border-[#626D7B] bg-white hover:bg-[#E8EBEF] text-xs font-semibold text-[#171D26] cursor-pointer min-h-[40px]"
          >
            <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t.workspace.cardActions.edit}</span>
          </button>

          {!litter.birthConfirmed && !historical && (
            <button
              type="button"
              onClick={() => setShowBirthForm((v) => !v)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[12px] bg-[#FF6B35] hover:bg-[#E65320] text-[#171D26] text-xs font-bold cursor-pointer min-h-[40px]"
            >
              <Baby className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.workspace.cardActions.registerBirth}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => navigate('litter_detail', litter.id)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[12px] bg-[#171D26] hover:bg-[#252D38] text-[#F8F8F4] text-xs font-semibold cursor-pointer min-h-[40px] dark-focus-surface"
          >
            <Eye className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t.workspace.cardActions.publicPreview}</span>
          </button>
        </div>
      </div>

      {/* Header Card */}
      <section className="kynexa-card-light p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="kynexa-eyebrow text-[#BD431A]">{litter.breed}</span>
            <LitterStatusBadge
              status={litter.status}
              language={state.language}
              applicationsOpen={appsOpen}
            />
            <LitterVisibilityBadge
              visibility={visibility}
              language={state.language}
            />
          </div>
          <h1 className="kynexa-h2 text-[#171D26]">
            {isIt ? litter.titleIt : litter.titleEn}
          </h1>
          <p className="text-xs text-[#485361] tabular-nums">
            {litter.city}, {litter.region} ·{' '}
            {age
              ? `${t.catalog.ageLabel}: ${age.label}`
              : litter.plannedPeriod}{' '}
            {mother || father
              ? `· ${[mother?.name, father?.name].filter(Boolean).join(' × ')}`
              : ''}
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 shrink-0">
          <div className="p-3.5 rounded-xl bg-[#E8EBEF] border border-[#CDD2D9]">
            <p className="text-[11px] font-semibold text-[#485361]">
              {isIt ? 'Cuccioli' : 'Puppies'}
            </p>
            <p className="text-xl font-display font-bold text-[#171D26] tabular-nums">
              {stats.totalPuppies}
            </p>
          </div>
          <div className="p-3.5 rounded-xl bg-[#E8EBEF] border border-[#CDD2D9]">
            <p className="text-[11px] font-semibold text-[#485361]">
              {isIt ? 'Disponibili' : 'Open'}
            </p>
            <p className="text-xl font-display font-bold text-[#171D26] tabular-nums">
              {stats.availableCount}
            </p>
          </div>
          <div className="p-3.5 rounded-xl bg-[#E8EBEF] border border-[#CDD2D9]">
            <p className="text-[11px] font-semibold text-[#485361]">
              {isIt ? 'Candidature' : 'Apps'}
            </p>
            <p className="text-xl font-display font-bold text-[#171D26] tabular-nums">
              {stats.applicationsCount}
            </p>
          </div>
          <div className="p-3.5 rounded-xl bg-[#E8EBEF] border border-[#CDD2D9]">
            <p className="text-[11px] font-semibold text-[#485361]">
              {isIt ? 'Community' : 'Members'}
            </p>
            <p className="text-xl font-display font-bold text-[#171D26] tabular-nums">
              {stats.communityMembersCount}
            </p>
          </div>
        </div>
      </section>

      {/* Inline Birth Registration Panel */}
      {showBirthForm && !litter.birthConfirmed && (
        <LitterBirthForm
          litter={litter}
          language={state.language}
          onSubmitBirth={(input) => {
            const res = registerLitterBirth(input);
            if (res.ok) {
              setShowBirthForm(false);
              setTab('puppies');
            }
            return res;
          }}
          onCancel={() => setShowBirthForm(false)}
        />
      )}

      {/* 6 Management Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-[#CDD2D9] pb-3">
        {tabItems.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`px-4 py-2 rounded-[12px] text-xs font-semibold cursor-pointer min-h-[40px] transition-colors ${
              tab === item.id
                ? 'bg-[#171D26] text-[#F8F8F4] dark-focus-surface'
                : 'bg-white border border-[#CDD2D9] text-[#343D49] hover:bg-[#E8EBEF]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Tab 1: Overview */}
      {tab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 space-y-6">
            <section className="kynexa-card-light p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-lg font-display font-bold text-[#171D26]">
                  {t.detail.storyHeading}
                </h2>
                {!historical && !litter.archived && (
                  <button
                    type="button"
                    onClick={() => toggleLitterApplicationsOpen(litter.id)}
                    className="px-4 py-2 rounded-[10px] border border-[#626D7B] bg-white hover:bg-[#E8EBEF] text-xs font-semibold text-[#171D26] cursor-pointer"
                  >
                    {appsOpen
                      ? isIt
                        ? 'Chiudi candidature'
                        : 'Close applications'
                      : isIt
                      ? 'Apri candidature'
                      : 'Open applications'}
                  </button>
                )}
              </div>
              <p className="text-sm text-[#343D49] leading-relaxed">
                {isIt ? litter.storyIt : litter.storyEn}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-xs">
                <div className="p-3.5 rounded-xl bg-[#F8F8F4] border border-[#CDD2D9]">
                  <p className="font-bold text-[#171D26]">{t.detail.motherLabel}</p>
                  <p className="text-[#485361] mt-0.5">
                    {mother?.name || (isIt ? 'Non specificata' : 'Not specified')}
                  </p>
                </div>
                <div className="p-3.5 rounded-xl bg-[#F8F8F4] border border-[#CDD2D9]">
                  <p className="font-bold text-[#171D26]">{t.detail.fatherLabel}</p>
                  <p className="text-[#485361] mt-0.5">
                    {father?.name || (isIt ? 'Non specificato' : 'Not specified')}
                  </p>
                </div>
              </div>
            </section>

            <LitterTimelinePreview
              entries={litter.statusHistory || []}
              language={state.language}
            />
          </div>

          <aside className="lg:col-span-5 kynexa-card-light p-6 space-y-3 text-xs">
            <h2 className="text-base font-display font-bold text-[#171D26]">
              {isIt ? 'Riepilogo numeri' : 'Litter breakdown'}
            </h2>
            <ul className="space-y-2">
              <li className="flex justify-between p-2.5 rounded-lg bg-[#E8EBEF]">
                <span>{isIt ? 'Maschi / Femmine' : 'Males / Females'}</span>
                <strong className="tabular-nums">
                  {stats.maleCount}M / {stats.femaleCount}F
                </strong>
              </li>
              <li className="flex justify-between p-2.5 rounded-lg bg-[#E8EBEF]">
                <span>{t.puppyStatuses.under_evaluation}</span>
                <strong className="tabular-nums">{stats.evaluationCount}</strong>
              </li>
              <li className="flex justify-between p-2.5 rounded-lg bg-[#E8EBEF]">
                <span>{t.puppyStatuses.family_selected}</span>
                <strong className="tabular-nums">
                  {stats.selectedOrAssignedCount}
                </strong>
              </li>
              <li className="flex justify-between p-2.5 rounded-lg bg-[#E8EBEF]">
                <span>{t.puppyStatuses.placement_completed}</span>
                <strong className="tabular-nums">{stats.placedCount}</strong>
              </li>
              <li className="flex justify-between p-2.5 rounded-lg bg-[#E8EBEF]">
                <span>{t.puppyStatuses.retained_by_breeder}</span>
                <strong className="tabular-nums">{stats.retainedCount}</strong>
              </li>
            </ul>
          </aside>
        </div>
      )}

      {/* Tab 2: Puppies (1:1 synced) */}
      {tab === 'puppies' && (
        <section className="kynexa-card-light p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-display font-bold text-[#171D26]">
                {t.workspace.managementTabs.puppies}
              </h2>
              <p className="text-xs text-[#485361] mt-0.5">
                {isIt
                  ? 'Ogni modifica al cucciolo aggiorna automaticamente la sua scheda cane permanente 1:1 senza duplicati.'
                  : 'Every edit updates the permanent 1:1 DogProfile automatically without duplicates.'}
              </p>
            </div>
            {!litter.birthConfirmed && !historical && (
              <button
                type="button"
                onClick={() => setShowBirthForm(true)}
                className="px-4 py-2 rounded-[12px] bg-[#FF6B35] hover:bg-[#E65320] text-[#171D26] text-xs font-bold cursor-pointer"
              >
                {t.workspace.cardActions.registerBirth}
              </button>
            )}
          </div>

          {litter.puppies.length === 0 ? (
            <div className="p-6 rounded-xl bg-[#E8EBEF] text-sm text-[#343D49]">
              {t.detail.noPuppiesYet}
            </div>
          ) : (
            <div className="space-y-3">
              {litter.puppies.map((pup) => {
                const isEditing = editingPuppyId === pup.id;
                const normStatus = normalizePuppyStatus(pup.status);
                return (
                  <div
                    key={pup.id}
                    className="p-4 rounded-2xl border border-[#CDD2D9] bg-[#F8F8F4] space-y-3"
                  >
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                      <div className="flex items-center gap-3.5">
                        {pup.photoUrl && (
                          <div className="w-14 h-14 rounded-xl overflow-hidden bg-[#E8EBEF] shrink-0">
                            <ImageWithFallback
                              src={pup.photoUrl}
                              alt={pup.name}
                              className="w-full h-full object-cover"
                            />
                          </div>
                        )}
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-sm font-display font-bold text-[#171D26]">
                              {pup.name}
                            </h3>
                            <PuppyStatusBadge
                              status={normStatus}
                              language={state.language}
                            />
                          </div>
                          <p className="text-xs text-[#485361]">
                            {pup.sex === 'M'
                              ? isIt
                                ? 'Maschio'
                                : 'Male'
                              : isIt
                              ? 'Femmina'
                              : 'Female'}
                            {pup.collarColor
                              ? ` · ${isIt ? 'Collarino' : 'Collar'} ${pup.collarColor}`
                              : ''}
                            {' · '}
                            {isIt ? pup.coatIt : pup.coatEn}
                            {pup.birthWeightGrams
                              ? ` · ${pup.birthWeightGrams} g`
                              : ''}
                          </p>
                          {pup.notesPrivateIt && (
                            <p className="text-[11px] text-[#963818] mt-1">
                              <Lock className="w-3 h-3 inline mr-1" aria-hidden="true" />
                              {pup.notesPrivateIt}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {pup.dogId && (
                          <button
                            type="button"
                            onClick={() => navigate('dog_detail', pup.dogId)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-[10px] border border-[#626D7B] bg-white hover:bg-[#E8EBEF] text-xs font-semibold text-[#171D26] cursor-pointer"
                          >
                            <span>{t.detail.openDogProfile}</span>
                            <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            isEditing
                              ? setEditingPuppyId(null)
                              : startEditPuppy(pup)
                          }
                          className="px-3.5 py-1.5 rounded-[10px] bg-[#171D26] text-[#F8F8F4] text-xs font-semibold cursor-pointer dark-focus-surface"
                        >
                          {isEditing
                            ? isIt
                              ? 'Chiudi'
                              : 'Close'
                            : isIt
                            ? 'Modifica scheda'
                            : 'Edit card'}
                        </button>
                      </div>
                    </div>

                    {isEditing && (
                      <div className="pt-3 border-t border-[#CDD2D9] grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                        <div className="sm:col-span-3">
                          <label className="block text-[11px] font-semibold text-[#485361] mb-1">
                            {isIt ? 'Nome' : 'Name'}
                          </label>
                          <input
                            type="text"
                            value={puppyDraft.name || ''}
                            onChange={(e) =>
                              setPuppyDraft((d) => ({...d, name: e.target.value}))
                            }
                            className="w-full h-9 px-2.5 rounded-[8px] border border-[#626D7B] bg-white text-xs text-[#171D26]"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className="block text-[11px] font-semibold text-[#485361] mb-1">
                            {isIt ? 'Collarino' : 'Collar'}
                          </label>
                          <input
                            type="text"
                            value={puppyDraft.collarColor || ''}
                            onChange={(e) =>
                              setPuppyDraft((d) => ({
                                ...d,
                                collarColor: e.target.value,
                              }))
                            }
                            className="w-full h-9 px-2.5 rounded-[8px] border border-[#626D7B] bg-white text-xs text-[#171D26]"
                          />
                        </div>
                        <div className="sm:col-span-3">
                          <label className="block text-[11px] font-semibold text-[#485361] mb-1">
                            {isIt ? 'Stato individuale' : 'Individual status'}
                          </label>
                          <select
                            value={
                              (puppyDraft.status as IndividualPuppyStatus) ||
                              normStatus
                            }
                            onChange={(e) =>
                              setPuppyDraft((d) => ({
                                ...d,
                                status: e.target.value as IndividualPuppyStatus,
                              }))
                            }
                            className="w-full h-9 px-2 rounded-[8px] border border-[#626D7B] bg-white text-xs text-[#171D26]"
                          >
                            {INDIVIDUAL_PUPPY_STATUSES.map((st) => (
                              <option key={st} value={st}>
                                {t.puppyStatuses[st]}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="sm:col-span-4">
                          <label className="block text-[11px] font-semibold text-[#485361] mb-1">
                            {isIt ? 'Nota privata allevatore' : 'Private breeder note'}
                          </label>
                          <input
                            type="text"
                            value={puppyDraft.notesPrivateIt || ''}
                            onChange={(e) =>
                              setPuppyDraft((d) => ({
                                ...d,
                                notesPrivateIt: e.target.value,
                              }))
                            }
                            className="w-full h-9 px-2.5 rounded-[8px] border border-[#626D7B] bg-white text-xs text-[#171D26]"
                          />
                        </div>
                        <div className="sm:col-span-8">
                          <label className="block text-[11px] font-semibold text-[#485361] mb-1">
                            {isIt ? 'Nota pubblica sul carattere' : 'Public temperament note'}
                          </label>
                          <input
                            type="text"
                            value={puppyDraft.notesPublicIt || ''}
                            onChange={(e) =>
                              setPuppyDraft((d) => ({
                                ...d,
                                notesPublicIt: e.target.value,
                                notesPublicEn: e.target.value,
                              }))
                            }
                            className="w-full h-9 px-2.5 rounded-[8px] border border-[#626D7B] bg-white text-xs text-[#171D26]"
                          />
                        </div>
                        <div className="sm:col-span-4 flex justify-end">
                          <button
                            type="button"
                            onClick={() => savePuppyEdit(pup.id)}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] bg-[#FF6B35] hover:bg-[#E65320] text-[#171D26] text-xs font-bold cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{isIt ? 'Salva cucciolo' : 'Save puppy'}</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Tab 3: Applications */}
      {tab === 'applications' && (
        <section className="kynexa-card-light p-6 space-y-4">
          <h2 className="text-lg font-display font-bold text-[#171D26]">
            {t.workspace.managementTabs.applications}
          </h2>
          {litterApps.length === 0 ? (
            <p className="text-xs text-[#485361]">
              {isIt
                ? 'Nessuna candidatura specifica ricevuta per questa cucciolata.'
                : 'No specific applications received for this litter yet.'}
            </p>
          ) : (
            <div className="divide-y divide-[#E8EBEF] border-t border-[#E8EBEF]">
              {litterApps.map((app) => (
                <div key={app.id} className="py-4 space-y-3 text-xs">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-[#171D26]">
                        {app.applicantName} · {app.region}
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
                    <span className="font-bold px-2.5 py-0.5 rounded-[4px] bg-[#E8EBEF] border border-[#CDD2D9]">
                      {globalT.statuses[app.status]}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        updateApplicationAsBreeder(app.id, 'invite_interview')
                      }
                      className="px-4 py-2 rounded-[12px] bg-[#FF6B35] hover:bg-[#E65320] text-[#171D26] font-bold cursor-pointer"
                    >
                      {isIt ? 'Invita al colloquio' : 'Invite to interview'}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateApplicationAsBreeder(app.id, 'offer_waitlist')
                      }
                      className="px-4 py-2 rounded-[12px] border border-[#626D7B] bg-white hover:bg-[#E8EBEF] text-[#171D26] font-semibold cursor-pointer"
                    >
                      {isIt ? 'Lista d’attesa' : 'Offer waitlist'}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateApplicationAsBreeder(app.id, 'decline')
                      }
                      className="px-4 py-2 rounded-[12px] border border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C] font-semibold cursor-pointer"
                    >
                      {isIt ? 'Esito negativo' : 'Decline'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Tab 4: Diary (Structural Predisposition) */}
      {tab === 'diary' && (
        <section className="kynexa-card-light p-8 space-y-3">
          <div className="inline-flex items-center gap-2 text-xs font-bold text-[#BD431A]">
            <BookOpen className="w-4 h-4" aria-hidden="true" />
            <span>{t.workspace.managementTabs.diary}</span>
          </div>
          <h2 className="kynexa-h3 text-[#171D26]">
            {t.workspace.diaryPreview.title}
          </h2>
          <p className="text-sm text-[#343D49] max-w-2xl leading-relaxed">
            {t.workspace.diaryPreview.subtitle}
          </p>
          <p className="text-xs text-[#485361] p-4 rounded-xl bg-[#E8EBEF] border border-[#CDD2D9]">
            {t.workspace.diaryPreview.notice}
          </p>
        </section>
      )}

      {/* Tab 5: Community (Predisposed / Active Membership List) */}
      {tab === 'community' && (
        <section className="kynexa-card-light p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-2 text-xs font-bold text-[#BD431A]">
                <Users className="w-4 h-4" aria-hidden="true" />
                <span>{t.workspace.communityPanel.title}</span>
              </div>
              <h2 className="text-lg font-display font-bold text-[#171D26]">
                {community
                  ? isIt
                    ? community.titleIt
                    : community.titleEn
                  : isIt
                  ? `Community ${litter.titleIt}`
                  : `${litter.titleEn} Community`}
              </h2>
            </div>

            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-[6px] bg-[#E8EBEF] border border-[#CDD2D9] text-xs font-bold text-[#171D26]">
              <ShieldCheck className="w-3.5 h-3.5 text-[#166534]" aria-hidden="true" />
              <span>
                {community?.status === 'active'
                  ? t.workspace.communityPanel.statusActive
                  : community?.status === 'archived'
                  ? t.workspace.communityPanel.statusArchived
                  : t.workspace.communityPanel.statusPredisposed}
              </span>
            </span>
          </div>

          <p className="text-xs text-[#485361]">
            {t.workspace.communityPanel.note}
          </p>

          <div className="space-y-2">
            <p className="text-xs font-bold text-[#171D26]">
              {t.workspace.communityPanel.membersTitle} ({memberships.length})
            </p>
            {memberships.length === 0 ? (
              <p className="text-xs text-[#485361]">
                {isIt
                  ? 'Nessun membro ancora iscritto.'
                  : 'No registered members yet.'}
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {memberships.map((m) => {
                  const acc = state.accounts[m.accountId];
                  const dog = m.dogId
                    ? state.dogs.find((d) => d.id === m.dogId)
                    : undefined;
                  return (
                    <div
                      key={m.id}
                      className="p-3.5 rounded-xl border border-[#CDD2D9] bg-[#F8F8F4] text-xs space-y-1"
                    >
                      <p className="font-bold text-[#171D26]">
                        {acc?.name || m.accountId}
                      </p>
                      <p className="text-[#485361]">
                        {m.role} · {m.status}
                        {dog ? ` · ${dog.name}` : ''}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      )}

      {/* Tab 6: Settings & Privacy */}
      {tab === 'settings' && (
        <LitterVisibilitySettings
          litter={litter}
          language={state.language}
          onSaveVisibility={(vis, settings) =>
            updateLitterVisibility(litter.id, vis, settings)
          }
          onTransitionStatus={(nextStatus, noteIt) =>
            transitionLitterStatus(litter.id, nextStatus, noteIt, noteIt)
          }
          onArchive={() => {
            archiveLitter(litter.id);
            navigate('dashboard');
          }}
        />
      )}
    </div>
  );
};
