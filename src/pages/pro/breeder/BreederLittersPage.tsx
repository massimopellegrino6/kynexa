import React, {useMemo, useState} from 'react';
import {Archive, Baby, Edit3, Eye, Plus, Search, Settings2} from 'lucide-react';
import {
  LitterStatusBadge,
  LitterVisibilityBadge,
} from '../../../components/litters/LitterStatusBadge';
import {BreederWorkspaceGuard} from '../../../components/pro/ProfessionalWorkspaceGuard';
import {useKynexa} from '../../../context/KynexaContext';
import {litterCopy} from '../../../i18n/litterTranslations';
import type {BreederProfile} from '../../../types/kynexa';
import {getLitterVisibility} from '../../../utils/litterPermissions';
import {resolveParentDisplay} from '../../../utils/litterRelationships';
import {
  type BreederLitterFilterKey,
  calculateLitterAge,
  computeBreederWorkspaceStats,
  computeLitterStats,
  filterBreederLitters,
  isLitterApplicationsOpen,
  isLitterHistorical,
} from '../../../utils/litterUtils';
import {getBreederLitters} from '../../../utils/professionalWorkspaceSelectors';

const BreederLittersContent: React.FC<{breeder: BreederProfile}> = ({
  breeder,
}) => {
  const {state, nav, navigate, archiveLitter} = useKynexa();
  const lt = litterCopy[state.language];
  const isIt = state.language === 'it';

  const [litterQuery, setLitterQuery] = useState(
    nav.prefilledFilters?.query || ''
  );
  const [statusFilter, setStatusFilter] =
    useState<BreederLitterFilterKey>('all');

  const brLitters = useMemo(
    () => getBreederLitters(state.litters, breeder.id),
    [state.litters, breeder.id]
  );

  const filteredLitters = useMemo(
    () =>
      filterBreederLitters(brLitters, breeder.id, state.breeders, state.dogs, {
        statusFilter,
        query: litterQuery,
      }),
    [brLitters, breeder.id, state.breeders, state.dogs, statusFilter, litterQuery]
  );

  const workspaceStats = useMemo(
    () =>
      computeBreederWorkspaceStats(
        state.litters,
        state.breederApplications,
        state.litterCommunities,
        breeder.id
      ),
    [state.litters, state.breederApplications, state.litterCommunities, breeder.id]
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

  return (
    <div className="space-y-6">
      <header className="pb-5 border-b border-[#CDD2D9] flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="kynexa-eyebrow text-[#963818]">
            {breeder.kennelName} · {lt.workspace.eyebrow}
          </p>
          <h1 className="text-2xl sm:text-3xl font-display font-bold text-[#171D26] tracking-tight">
            {isIt ? 'Le mie cucciolate' : 'My litters'}
          </h1>
          <p className="text-xs sm:text-sm text-[#485361]">
            {lt.workspace.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => navigate('litter_create')}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-[12px] bg-[#FF6B35] hover:bg-[#E65320] active:bg-[#963818] active:text-[#FFFFFF] text-[#171D26] text-xs font-bold cursor-pointer min-h-[42px] transition-colors"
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
            className="px-4 py-2.5 rounded-[12px] border border-[#626D7B] bg-white hover:bg-[#E8EBEF] text-xs font-semibold text-[#171D26] cursor-pointer min-h-[42px] transition-colors"
          >
            {lt.workspace.registerHistoricalCta}
          </button>
        </div>
      </header>

      <div className="kynexa-card-light p-5 space-y-4">
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {[
            [lt.workspace.stats.total, workspaceStats.totalLitters],
            [lt.workspace.stats.active, workspaceStats.activeLitters],
            [lt.workspace.stats.puppies, workspaceStats.totalPuppies],
            [lt.workspace.stats.applications, workspaceStats.openApplications],
            [lt.workspace.stats.communities, workspaceStats.activeCommunities],
          ].map(([label, val]) => (
            <div
              key={String(label)}
              className="p-3.5 rounded-xl bg-[#F8F8F4] border border-[#CDD2D9]"
            >
              <p className="text-[11px] text-[#485361]">{label}</p>
              <p className="text-lg font-display font-bold text-[#171D26] tabular-nums">
                {val}
              </p>
            </div>
          ))}
        </div>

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
                className={`px-3 py-1.5 rounded-[10px] text-xs font-semibold border cursor-pointer min-h-[36px] transition-colors ${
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

      {filteredLitters.length === 0 ? (
        <div className="kynexa-card-light p-8 text-center space-y-2">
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
                className="kynexa-card-light p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-[#963818]">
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

                  <h2 className="text-base font-display font-bold text-[#171D26]">
                    {isIt ? lit.titleIt : lit.titleEn}
                  </h2>

                  <p className="text-xs text-[#485361] tabular-nums">
                    {lit.city}, {lit.region} ·{' '}
                    {age
                      ? `${lt.catalog.ageLabel}: ${age.label}`
                      : lit.plannedPeriod}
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
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[12px] bg-[#171D26] hover:bg-[#252D38] text-[#F8F8F4] text-xs font-semibold cursor-pointer min-h-[40px] dark-focus-surface transition-colors"
                  >
                    <Settings2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{lt.workspace.cardActions.manage}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => navigate('litter_edit', lit.id)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[12px] border border-[#626D7B] bg-white hover:bg-[#E8EBEF] text-xs font-semibold text-[#171D26] cursor-pointer min-h-[40px] transition-colors"
                  >
                    <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{lt.workspace.cardActions.edit}</span>
                  </button>

                  {!lit.birthConfirmed && !isLitterHistorical(lit) && (
                    <button
                      type="button"
                      onClick={() => navigate('litter_manage', lit.id)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[12px] bg-[#FF6B35] hover:bg-[#E65320] text-[#171D26] text-xs font-bold cursor-pointer min-h-[40px] transition-colors"
                    >
                      <Baby className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{lt.workspace.cardActions.registerBirth}</span>
                    </button>
                  )}

                  {vis === 'public' && !lit.archived && (
                    <button
                      type="button"
                      onClick={() => navigate('litter_detail', lit.id)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[12px] border border-[#CDD2D9] bg-[#F8F8F4] hover:bg-[#E8EBEF] text-xs font-semibold text-[#171D26] cursor-pointer min-h-[40px] transition-colors"
                    >
                      <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{lt.workspace.cardActions.publicPreview}</span>
                    </button>
                  )}

                  {!lit.archived && (
                    <button
                      type="button"
                      onClick={() => archiveLitter(lit.id)}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-[12px] border border-[#FECACA] bg-[#FEF2F2] hover:bg-[#FEE2E2] text-xs font-semibold text-[#991B1B] cursor-pointer min-h-[40px] transition-colors"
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
    </div>
  );
};

export const BreederLittersPage: React.FC = () => (
  <BreederWorkspaceGuard>
    {(breeder) => <BreederLittersContent breeder={breeder} />}
  </BreederWorkspaceGuard>
);
