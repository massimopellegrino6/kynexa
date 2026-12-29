import React from 'react';
import {ArrowUpRight, ShieldCheck, Users} from 'lucide-react';
import {BreederWorkspaceGuard} from '../../../components/pro/ProfessionalWorkspaceGuard';
import {useKynexa} from '../../../context/KynexaContext';
import {getBreederFamiliesOverview} from '../../../utils/professionalWorkspaceSelectors';

export const BreederFamiliesPage: React.FC = () => {
  const {state, navigate} = useKynexa();
  const isIt = state.language === 'it';

  return (
    <BreederWorkspaceGuard>
      {(breeder) => {
        const overview = getBreederFamiliesOverview({
          breederId: breeder.id,
          litters: state.litters,
          communities: state.litterCommunities,
          memberships: state.litterCommunityMemberships,
          dogs: state.dogs,
          accounts: state.accounts,
        });

        const statusLabel = (st: 'predisposed' | 'active' | 'archived') => {
          if (st === 'active') return isIt ? 'Community attiva' : 'Active';
          if (st === 'archived') return isIt ? 'Archiviata' : 'Archived';
          return isIt ? 'Predisposta' : 'Predisposed';
        };

        return (
          <div className="space-y-6">
            <header className="pb-5 border-b border-[#CDD2D9]">
              <p className="kynexa-eyebrow text-[#963818]">
                {breeder.kennelName}
              </p>
              <h1 className="text-2xl sm:text-3xl font-display font-bold text-[#171D26] tracking-tight mt-1">
                {isIt ? 'Famiglie e community' : 'Families & community'}
              </h1>
              <p className="text-xs sm:text-sm text-[#485361] mt-1">
                {isIt
                  ? 'Riepilogo reale delle relazioni e membership già registrate per ciascuna cucciolata.'
                  : 'Actual overview of registered relationships and memberships for each litter.'}
              </p>
            </header>

            <dl className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="kynexa-card-light p-4">
                <dt className="text-xs text-[#485361]">
                  {isIt ? 'Famiglie collegate' : 'Connected families'}
                </dt>
                <dd className="text-2xl font-display font-bold text-[#171D26] tabular-nums mt-1">
                  {overview.totalFamiliesConnected}
                </dd>
              </div>
              <div className="kynexa-card-light p-4">
                <dt className="text-xs text-[#485361]">
                  {isIt ? 'Cani affidati' : 'Placed dogs'}
                </dt>
                <dd className="text-2xl font-display font-bold text-[#171D26] tabular-nums mt-1">
                  {overview.totalPlacedDogs}
                </dd>
              </div>
              <div className="kynexa-card-light p-4">
                <dt className="text-xs text-[#485361]">
                  {isIt ? 'Community attive' : 'Active communities'}
                </dt>
                <dd className="text-2xl font-display font-bold text-[#171D26] tabular-nums mt-1">
                  {overview.activeCount}
                </dd>
              </div>
              <div className="kynexa-card-light p-4">
                <dt className="text-xs text-[#485361]">
                  {isIt ? 'Predisposte / archiviate' : 'Predisposed / archived'}
                </dt>
                <dd className="text-2xl font-display font-bold text-[#171D26] tabular-nums mt-1">
                  {overview.predisposedCount} / {overview.archivedCount}
                </dd>
              </div>
            </dl>

            {overview.rows.length === 0 ? (
              <div className="kynexa-card-light p-8 text-center text-xs text-[#485361]">
                {isIt
                  ? 'Nessuna cucciolata collegata a questo allevamento.'
                  : 'No litters linked to this kennel.'}
              </div>
            ) : (
              <div className="space-y-4">
                {overview.rows.map((row) => (
                  <article
                    key={row.litter.id}
                    className="kynexa-card-light p-5 space-y-4"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-[6px] bg-[#E8EBEF] border border-[#CDD2D9] font-bold text-[#171D26]">
                            <ShieldCheck
                              className="w-3.5 h-3.5 text-[#166534]"
                              aria-hidden="true"
                            />
                            <span>{statusLabel(row.status)}</span>
                          </span>
                          <span className="text-[#485361] tabular-nums">
                            {row.placedDogsCount}{' '}
                            {isIt ? 'cani affidati' : 'placed dogs'}
                          </span>
                        </div>
                        <h2 className="text-base font-display font-bold text-[#171D26]">
                          {isIt ? row.litter.titleIt : row.litter.titleEn}
                        </h2>
                      </div>
                      <button
                        type="button"
                        onClick={() => navigate('litter_manage', row.litter.id)}
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-[10px] bg-[#171D26] hover:bg-[#252D38] text-[#F8F8F4] text-xs font-semibold cursor-pointer min-h-[40px] shrink-0 transition-colors"
                      >
                        <span>
                          {isIt ? 'Apri cucciolata' : 'Open litter'}
                        </span>
                        <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>

                    {row.activeMembers.length === 0 &&
                    row.archivedMembers.length === 0 ? (
                      <p className="text-xs text-[#485361] flex items-center gap-1.5">
                        <Users className="w-3.5 h-3.5 text-[#626D7B]" aria-hidden="true" />
                        <span>
                          {isIt
                            ? 'Nessuna famiglia ha ancora aderito al gruppo della cucciolata.'
                            : 'No families have joined this litter group yet.'}
                        </span>
                      </p>
                    ) : (
                      <div className="space-y-3 text-xs">
                        {row.activeMembers.length > 0 && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                            {row.activeMembers.map(({membership, account, dog}) => (
                              <div
                                key={membership.id}
                                className="p-3 rounded-xl bg-[#F8F8F4] border border-[#CDD2D9] space-y-0.5"
                              >
                                <p className="font-bold text-[#171D26]">
                                  {account?.name || membership.accountId}
                                </p>
                                <p className="text-[#485361]">
                                  {isIt ? 'Famiglia attiva' : 'Active family'}
                                  {dog ? ` · ${dog.name}` : ''}
                                </p>
                              </div>
                            ))}
                          </div>
                        )}

                        {row.archivedMembers.length > 0 && (
                          <div className="pt-2 border-t border-[#E8EBEF]">
                            <p className="text-[11px] font-semibold text-[#626D7B] mb-1.5">
                              {isIt
                                ? `Membership archiviate o non attive (${row.archivedMembers.length})`
                                : `Archived or inactive memberships (${row.archivedMembers.length})`}
                            </p>
                            <div className="flex flex-wrap gap-2">
                              {row.archivedMembers.map(({membership, account}) => (
                                <span
                                  key={membership.id}
                                  className="px-2.5 py-1 rounded-[6px] bg-[#E8EBEF] text-[#485361] text-[11px]"
                                >
                                  {account?.name || membership.accountId} (
                                  {membership.status})
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </article>
                ))}
              </div>
            )}
          </div>
        );
      }}
    </BreederWorkspaceGuard>
  );
};
