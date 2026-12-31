import React, {useMemo, useState} from 'react';
import {
  AlertTriangle,
  ClipboardList,
  Dog,
  FileText,
  Filter,
  Plus,
  Search,
  UserPlus,
  Users,
} from 'lucide-react';
import {AdoptionWorkspaceGuard} from '../../../components/pro/adoptions/AdoptionWorkspaceGuard';
import {AdoptionWorkspaceNav} from '../../../components/pro/adoptions/AdoptionWorkspaceNav';
import {useKynexa} from '../../../context/KynexaContext';
import type {
  AdoptionApplicationStatus,
  OrganizationMemberRole,
} from '../../../types/adoptions';
import {
  filterApplicationsForOrgActor,
  getAdoptionApplicationStatusLabel,
  getAdoptionListingStatusLabel,
  isActiveApplicationStatus,
} from '../../../utils/adoptionUtils';
import {formatLocalDate} from '../../../utils/dateUtils';

export const AdoptionWorkspacePage: React.FC = () => {
  const {
    state,
    activeAccount,
    navigate,
    saveAndPublishAdoptionQuestionnaire,
    assignAdoptionQuestionnaireToDog,
    addAdoptionOrgMemberDemo,
    toggleAdoptionOrgMemberStatus,
  } = useKynexa();
  const isIt = state.language === 'it';

  const [statusFilter, setStatusFilter] = useState<'all' | AdoptionApplicationStatus>('all');
  const [dogFilter, setDogFilter] = useState<string>('all');
  const [volunteerFilter, setVolunteerFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Manager questionnaire editor state
  const [selectedOrgId, setSelectedOrgId] = useState<string>('');
  const [qTitle, setQTitle] = useState('');
  const [qDescription, setQDescription] = useState('');
  const [qExtraQuestion, setQExtraQuestion] = useState('');
  const [qAssignDogId, setQAssignDogId] = useState('');
  const [qSelectedQuestionnaireId, setQSelectedQuestionnaireId] = useState('');

  // Manager demo member invite form state
  const [memberName, setMemberName] = useState('');
  const [memberEmail, setMemberEmail] = useState('');
  const [memberRole, setMemberRole] = useState<OrganizationMemberRole>('volunteer');

  const visibleApplications = useMemo(
    () =>
      filterApplicationsForOrgActor(
        activeAccount,
        state.adoptionApplications,
        state.organizationMemberships
      ),
    [activeAccount, state.adoptionApplications, state.organizationMemberships]
  );

  const pendingCount = useMemo(
    () =>
      visibleApplications.filter(
        (a) => a.status === 'new' || a.status === 'clarification_requested'
      ).length,
    [visibleApplications]
  );

  return (
    <AdoptionWorkspaceGuard>
      {({memberships, primaryMembership, organizations, isManager}) => {
        const activeOrgId = selectedOrgId || primaryMembership.organizationId;
        const activeOrg =
          organizations.find((o) => o.id === activeOrgId) || organizations[0];

        const orgIds = new Set(memberships.map((m) => m.organizationId));
        const orgDogs = state.adoptionDogs.filter((d) =>
          orgIds.has(d.organizationId)
        );
        const orgListings = state.adoptionListings.filter((l) =>
          orgIds.has(l.organizationId)
        );
        const orgMembers = state.organizationMemberships.filter(
          (m) => m.organizationId === activeOrg?.id
        );
        const orgQuestionnaires = state.adoptionQuestionnaires.filter(
          (q) => q.organizationId === activeOrg?.id
        );
        const activeQuestionnaire =
          orgQuestionnaires.find((q) => q.id === qSelectedQuestionnaireId) ||
          orgQuestionnaires[0];
        const latestPublishedVer = activeQuestionnaire?.versions.find(
          (v) => v.id === activeQuestionnaire.latestPublishedVersionId
        );

        const attentionListings = orgListings.filter((l) => {
          const d = orgDogs.find((dog) => dog.id === l.dogId);
          return (
            l.status === 'suspended' ||
            l.requiresManualReactivationAfterReturn ||
            d?.careStatus === 'returned'
          );
        });

        const filteredApps = visibleApplications
          .filter((app) => {
            if (statusFilter !== 'all' && app.status !== statusFilter) return false;
            if (dogFilter !== 'all' && app.dogId !== dogFilter) return false;
            if (volunteerFilter === 'unassigned' && app.assignedVolunteerAccountId) {
              return false;
            }
            if (
              volunteerFilter !== 'all' &&
              volunteerFilter !== 'unassigned' &&
              app.assignedVolunteerAccountId !== volunteerFilter
            ) {
              return false;
            }
            if (searchQuery.trim()) {
              const q = searchQuery.trim().toLowerCase();
              const dogName =
                orgDogs.find((d) => d.id === app.dogId)?.name.toLowerCase() || '';
              return (
                app.referenceCode.toLowerCase().includes(q) ||
                app.applicantName.toLowerCase().includes(q) ||
                app.city.toLowerCase().includes(q) ||
                dogName.includes(q)
              );
            }
            return true;
          })
          .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

        const unassignedCount = visibleApplications.filter(
          (a) => !a.assignedVolunteerAccountId && isActiveApplicationStatus(a.status)
        ).length;

        return (
          <div className="space-y-6">
            <div className="lg:hidden">
              <AdoptionWorkspaceNav variant="compact" pendingCount={pendingCount} />
            </div>

            {/* Header */}
            <header className="bg-white border border-[#D5DDD8] rounded-[16px] p-5 sm:p-6 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="kynexa-eyebrow text-[#2D6A4F]">
                    {activeOrg?.name} ·{' '}
                    {isManager
                      ? isIt
                        ? 'Referente adozioni'
                        : 'Adoption manager'
                      : isIt
                      ? 'Volontario assegnato'
                      : 'Assigned volunteer'}
                  </p>
                  <h1 className="text-2xl sm:text-3xl font-display font-bold text-[#171D26] tracking-tight mt-1">
                    {isIt
                      ? 'Gestione candidature e percorso affido'
                      : 'Adoption applications & placement workflow'}
                  </h1>
                </div>
                {isManager && (
                  <button
                    type="button"
                    onClick={() => navigate('adoption_dogs')}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-[12px] bg-[#1B4332] hover:bg-[#2D6A4F] text-[#F7F5F0] text-xs font-semibold cursor-pointer min-h-[42px] transition-colors"
                  >
                    <Dog className="w-4 h-4" aria-hidden="true" />
                    <span>
                      {isIt ? 'Schede cani e appelli' : 'Dog profiles & appeals'}
                    </span>
                  </button>
                )}
              </div>
              <p className="text-xs sm:text-sm text-[#3D4E45] leading-relaxed max-w-3xl">
                {isManager
                  ? isIt
                    ? 'Visione completa dell’associazione: assegna volontari, valuta i questionari senza punteggi automatici, guida colloqui, preaffidi e completamento affidi.'
                    : 'Full organization overview: assign volunteers, review questionnaires without automated scoring, guide interviews, pre-adoption, and placements.'
                  : isIt
                  ? 'Accesso mirato: visualizzi esclusivamente le candidature assegnate a te all’interno della tua associazione e puoi gestire chiarimenti, note interne e avanzamento.'
                  : 'Scoped volunteer view: you see only applications assigned to you within your organization and can manage clarifications, private notes, and progression.'}
              </p>
            </header>

            {/* KPI Summary Row */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="bg-white border border-[#D5DDD8] rounded-[14px] p-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#3D4E45]">
                  {isIt ? 'Candidature visibili' : 'Visible applications'}
                </p>
                <p className="text-2xl font-display font-bold text-[#171D26] tabular-nums mt-1">
                  {visibleApplications.length}
                </p>
              </div>
              <div className="bg-white border border-[#D5DDD8] rounded-[14px] p-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#3D4E45]">
                  {isIt ? 'In attesa risposta/presa in carico' : 'Pending action'}
                </p>
                <p className="text-2xl font-display font-bold text-[#1B4332] tabular-nums mt-1">
                  {pendingCount}
                </p>
              </div>
              <div className="bg-white border border-[#D5DDD8] rounded-[14px] p-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#3D4E45]">
                  {isManager
                    ? isIt
                      ? 'Senza volontario assegnato'
                      : 'Unassigned queue'
                    : isIt
                    ? 'Cani seguiti'
                    : 'Dogs followed'}
                </p>
                <p className="text-2xl font-display font-bold text-[#171D26] tabular-nums mt-1">
                  {isManager
                    ? unassignedCount
                    : new Set(visibleApplications.map((a) => a.dogId)).size}
                </p>
              </div>
              <div className="bg-white border border-[#D5DDD8] rounded-[14px] p-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#3D4E45]">
                  {isIt ? 'Affidi completati' : 'Completed placements'}
                </p>
                <p className="text-2xl font-display font-bold text-[#2D6A4F] tabular-nums mt-1">
                  {
                    state.adoptionPlacements.filter((p) =>
                      orgIds.has(p.organizationId)
                    ).length
                  }
                </p>
              </div>
            </div>

            {/* Attention card for suspended or returned dogs */}
            {attentionListings.length > 0 && (
              <section
                aria-label={
                  isIt ? 'Cani sospesi o rientrati in tutela' : 'Paused or returned dogs'
                }
                className="bg-[#FFFBEB] border border-[#F59E0B]/40 rounded-[16px] p-4 sm:p-5 space-y-2.5"
              >
                <div className="flex items-start gap-2.5">
                  <AlertTriangle
                    className="w-5 h-5 text-[#92400E] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div className="space-y-1">
                    <h2 className="text-sm font-bold text-[#78350F]">
                      {isIt
                        ? 'Attenzione tutela: appelli sospesi o cani rientrati'
                        : 'Care alert: paused listings or dogs returned to care'}
                    </h2>
                    <p className="text-xs text-[#78350F] leading-relaxed">
                      {isIt
                        ? 'I cani rientrati da un affido o in pausa stallo restano chiusi alle candidature fino a verifica manuale esplicita del referente.'
                        : 'Dogs returned from placement or paused in foster care remain closed to applications until explicit manual reopening by a manager.'}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2 pl-7">
                  {attentionListings.map((l) => {
                    const d = orgDogs.find((item) => item.id === l.dogId);
                    return (
                      <button
                        key={l.id}
                        type="button"
                        onClick={() =>
                          isManager
                            ? navigate('adoption_dogs')
                            : navigate('adoption_detail', l.dogId)
                        }
                        className="px-3 py-1.5 rounded-[8px] bg-white border border-[#F59E0B]/40 text-xs font-semibold text-[#78350F] hover:bg-[#FEF3C7] cursor-pointer"
                      >
                        {d?.name} · {getAdoptionListingStatusLabel(l.status, state.language)}
                      </button>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Filters */}
            <section className="bg-white border border-[#D5DDD8] rounded-[16px] p-4 sm:p-5 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-[#1B4332]">
                <Filter className="w-4 h-4" aria-hidden="true" />
                <span>{isIt ? 'Filtra coda candidature' : 'Filter application queue'}</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="relative">
                  <Search
                    className="w-4 h-4 text-[#626D7B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={
                      isIt ? 'Riferimento, famiglia, città…' : 'Reference, family, city…'
                    }
                    aria-label={isIt ? 'Cerca candidatura' : 'Search applications'}
                    className="w-full pl-9 pr-3 py-2 rounded-[10px] border border-[#C6D1CA] text-xs text-[#171D26] min-h-[40px]"
                  />
                </div>
                <select
                  value={dogFilter}
                  onChange={(e) => setDogFilter(e.target.value)}
                  aria-label={isIt ? 'Filtra per cane' : 'Filter by dog'}
                  className="px-3 py-2 rounded-[10px] border border-[#C6D1CA] bg-white text-xs text-[#171D26] min-h-[40px]"
                >
                  <option value="all">{isIt ? 'Tutti i cani' : 'All dogs'}</option>
                  {orgDogs.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
                <select
                  value={statusFilter}
                  onChange={(e) =>
                    setStatusFilter(e.target.value as 'all' | AdoptionApplicationStatus)
                  }
                  aria-label={isIt ? 'Filtra per stato' : 'Filter by status'}
                  className="px-3 py-2 rounded-[10px] border border-[#C6D1CA] bg-white text-xs text-[#171D26] min-h-[40px]"
                >
                  <option value="all">{isIt ? 'Tutti gli stati' : 'All statuses'}</option>
                  {(
                    [
                      'new',
                      'in_review',
                      'clarification_requested',
                      'interview',
                      'pre_affido',
                      'proposal',
                      'accepted',
                      'completed',
                      'not_selected',
                      'withdrawn',
                    ] as AdoptionApplicationStatus[]
                  ).map((st) => (
                    <option key={st} value={st}>
                      {getAdoptionApplicationStatusLabel(st, state.language)}
                    </option>
                  ))}
                </select>
                {isManager && (
                  <select
                    value={volunteerFilter}
                    onChange={(e) => setVolunteerFilter(e.target.value)}
                    aria-label={
                      isIt ? 'Filtra per volontario assegnato' : 'Filter by volunteer'
                    }
                    className="px-3 py-2 rounded-[10px] border border-[#C6D1CA] bg-white text-xs text-[#171D26] min-h-[40px]"
                  >
                    <option value="all">
                      {isIt ? 'Tutti i volontari' : 'All volunteers'}
                    </option>
                    <option value="unassigned">
                      {isIt ? 'Solo non assegnate' : 'Unassigned only'}
                    </option>
                    {orgMembers.map((m) => (
                      <option key={m.accountId} value={m.accountId}>
                        {m.displayName} ({m.role})
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </section>

            {/* Application Queue */}
            <section className="space-y-3">
              <h2 className="text-base font-display font-bold text-[#171D26]">
                {isIt
                  ? `Coda candidature (${filteredApps.length})`
                  : `Applications queue (${filteredApps.length})`}
              </h2>
              {filteredApps.length === 0 ? (
                <div className="bg-white border border-[#D5DDD8] rounded-[16px] p-8 text-center text-sm text-[#3D4E45]">
                  {isIt
                    ? 'Nessuna candidatura corrisponde ai filtri o alle assegnazioni correnti.'
                    : 'No applications match your current filters or assignments.'}
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredApps.map((app) => {
                    const dog = orgDogs.find((d) => d.id === app.dogId);
                    const volunteer = app.assignedVolunteerAccountId
                      ? state.accounts[app.assignedVolunteerAccountId]
                      : undefined;
                    return (
                      <article
                        key={app.id}
                        className="bg-white border border-[#D5DDD8] hover:border-[#2D6A4F] rounded-[16px] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors"
                      >
                        <div className="space-y-1.5 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-mono font-bold text-[#1B4332] tabular-nums">
                              {app.referenceCode}
                            </span>
                            <span className="px-2.5 py-0.5 rounded-[4px] bg-[#EDF4F0] border border-[#B7D4C3] text-[11px] font-bold text-[#1B4332]">
                              {getAdoptionApplicationStatusLabel(
                                app.status,
                                state.language
                              )}
                            </span>
                            {!app.applicantAccountId && (
                              <span className="px-2 py-0.5 rounded-[4px] bg-[#F7F5F0] border border-[#D5DDD8] text-[11px] font-semibold text-[#3D4E45]">
                                {isIt ? 'Senza account' : 'Accountless'}
                              </span>
                            )}
                          </div>
                          <h3 className="text-base font-display font-bold text-[#171D26]">
                            {app.applicantName} · {dog?.name || app.dogId}
                          </h3>
                          <p className="text-xs text-[#3D4E45]">
                            {app.city} ·{' '}
                            {isIt ? 'Aggiornata il' : 'Updated'}{' '}
                            {formatLocalDate(app.updatedAt, state.language)} ·{' '}
                            {volunteer
                              ? `${isIt ? 'Volontario:' : 'Volunteer:'} ${volunteer.name}`
                              : isIt
                              ? 'Da assegnare'
                              : 'Unassigned'}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            navigate('adoption_application_detail', app.id)
                          }
                          className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-[10px] bg-[#1B4332] hover:bg-[#2D6A4F] text-[#F7F5F0] text-xs font-semibold cursor-pointer min-h-[42px] shrink-0 transition-colors"
                        >
                          <FileText className="w-4 h-4" aria-hidden="true" />
                          <span>{isIt ? 'Apri fascicolo' : 'Open dossier'}</span>
                        </button>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Manager Tools: Questionnaire Versioning & Team */}
            {isManager && activeOrg && (
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 pt-2">
                {/* Questionnaire customization + per-dog assignment */}
                <section className="bg-white border border-[#D5DDD8] rounded-[16px] p-5 sm:p-6 space-y-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="kynexa-eyebrow text-[#2D6A4F] inline-flex items-center gap-1.5">
                        <ClipboardList className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>
                          {isIt
                            ? 'Questionario conoscitivo ente'
                            : 'Organization questionnaire'}
                        </span>
                      </p>
                      <h2 className="text-lg font-display font-bold text-[#171D26] mt-0.5">
                        {isIt
                          ? 'Personalizza e pubblica nuova versione'
                          : 'Customize & publish new version'}
                      </h2>
                    </div>
                    {latestPublishedVer && (
                      <span className="px-2.5 py-1 rounded-[4px] bg-[#EDF4F0] text-[11px] font-bold text-[#1B4332] tabular-nums">
                        v{latestPublishedVer.versionNumber}
                      </span>
                    )}
                  </div>

                  {organizations.length > 1 && (
                    <select
                      value={activeOrg.id}
                      onChange={(e) => setSelectedOrgId(e.target.value)}
                      className="w-full px-3 py-2 rounded-[10px] border border-[#C6D1CA] bg-white text-xs text-[#171D26]"
                    >
                      {organizations.map((o) => (
                        <option key={o.id} value={o.id}>
                          {o.name}
                        </option>
                      ))}
                    </select>
                  )}

                  {activeQuestionnaire && latestPublishedVer && (
                    <div className="p-3.5 rounded-[12px] bg-[#F7F5F0] border border-[#D5DDD8] text-xs space-y-1">
                      <p className="font-bold text-[#171D26]">
                        {latestPublishedVer.title} (v{latestPublishedVer.versionNumber})
                      </p>
                      <p className="text-[#3D4E45]">
                        {latestPublishedVer.questions.length}{' '}
                        {isIt
                          ? 'domande attive · Le candidature già inviate conservano lo snapshot precedente.'
                          : 'active questions · Past applications keep their immutable version snapshot.'}
                      </p>
                    </div>
                  )}

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      void (async () => {
                        const res = await saveAndPublishAdoptionQuestionnaire({
                          organizationId: activeOrg.id,
                          questionnaireId: activeQuestionnaire?.id,
                          title:
                            qTitle.trim() ||
                            latestPublishedVer?.title ||
                            `Questionario ${activeOrg.name}`,
                          description:
                            qDescription.trim() ||
                            latestPublishedVer?.description ||
                            '',
                          extraQuestionTitle: qExtraQuestion.trim() || undefined,
                          assignToDogId: qAssignDogId || undefined,
                        });
                        if (res.ok) {
                          setQExtraQuestion('');
                        }
                      })();
                    }}
                    className="space-y-3"
                  >
                    <div>
                      <label className="block text-xs font-semibold text-[#171D26] mb-1">
                        {isIt ? 'Titolo nuova versione' : 'New version title'}
                      </label>
                      <input
                        type="text"
                        value={qTitle}
                        onChange={(e) => setQTitle(e.target.value)}
                        placeholder={
                          latestPublishedVer?.title ||
                          (isIt
                            ? 'Questionario conoscitivo ente'
                            : 'Organization questionnaire')
                        }
                        className="w-full px-3 py-2 rounded-[10px] border border-[#C6D1CA] text-xs text-[#171D26] min-h-[40px]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#171D26] mb-1">
                        {isIt ? 'Nota introduttiva' : 'Introductory description'}
                      </label>
                      <input
                        type="text"
                        value={qDescription}
                        onChange={(e) => setQDescription(e.target.value)}
                        placeholder={
                          latestPublishedVer?.description ||
                          (isIt ? 'Descrizione aperta…' : 'Open description…')
                        }
                        className="w-full px-3 py-2 rounded-[10px] border border-[#C6D1CA] text-xs text-[#171D26] min-h-[40px]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#171D26] mb-1">
                        {isIt
                          ? 'Aggiungi domanda aperta (facoltativa)'
                          : 'Append open question (optional)'}
                      </label>
                      <input
                        type="text"
                        value={qExtraQuestion}
                        onChange={(e) => setQExtraQuestion(e.target.value)}
                        placeholder={
                          isIt
                            ? 'Es. Come gestite le vacanze estive o assenze?'
                            : 'e.g. How do you handle summer travel or absences?'
                        }
                        className="w-full px-3 py-2 rounded-[10px] border border-[#C6D1CA] text-xs text-[#171D26] min-h-[40px]"
                      />
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        value={qAssignDogId}
                        onChange={(e) => setQAssignDogId(e.target.value)}
                        aria-label={
                          isIt
                            ? 'Associa subito a un cane'
                            : 'Assign immediately to a dog'
                        }
                        className="flex-1 min-w-[180px] px-3 py-2 rounded-[10px] border border-[#C6D1CA] bg-white text-xs text-[#171D26] min-h-[40px]"
                      >
                        <option value="">
                          {isIt
                            ? 'Pubblica senza riassegnazione specifica'
                            : 'Publish without specific dog reassignment'}
                        </option>
                        {orgDogs
                          .filter((d) => d.organizationId === activeOrg.id)
                          .map((d) => (
                            <option key={d.id} value={d.id}>
                              {isIt
                                ? `Associa subito a ${d.name}`
                                : `Assign immediately to ${d.name}`}
                            </option>
                          ))}
                      </select>
                      <button
                        type="submit"
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] bg-[#1B4332] hover:bg-[#2D6A4F] text-[#F7F5F0] text-xs font-semibold cursor-pointer min-h-[40px]"
                      >
                        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>
                          {isIt ? 'Pubblica versione' : 'Publish version'}
                        </span>
                      </button>
                    </div>
                  </form>

                  {/* Quick dog assignment */}
                  {activeQuestionnaire && orgDogs.length > 0 && (
                    <div className="pt-3 border-t border-[#E5ECE8] space-y-2">
                      <p className="text-xs font-semibold text-[#171D26]">
                        {isIt
                          ? 'Associazioni questionario per cane'
                          : 'Per-dog questionnaire assignments'}
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {orgDogs
                          .filter((d) => d.organizationId === activeOrg.id)
                          .map((d) => {
                            const activeAssign =
                              state.adoptionQuestionnaireAssignments.find(
                                (a) => a.dogId === d.id && a.active
                              );
                            return (
                              <button
                                key={d.id}
                                type="button"
                                onClick={() => {
                                  setQSelectedQuestionnaireId(activeQuestionnaire.id);
                                  void assignAdoptionQuestionnaireToDog(
                                    d.id,
                                    activeQuestionnaire.id
                                  );
                                }}
                                className="px-2.5 py-1.5 rounded-[8px] border border-[#C6D1CA] bg-[#F7F5F0] hover:bg-[#EDF4F0] text-[11px] font-semibold text-[#1B4332] cursor-pointer"
                              >
                                {d.name}:{' '}
                                {activeAssign
                                  ? isIt
                                    ? 'specifico attivo'
                                    : 'assigned'
                                  : isIt
                                  ? 'usa default ente (assegna)'
                                  : 'org default (assign)'}
                              </button>
                            );
                          })}
                      </div>
                    </div>
                  )}
                </section>

                {/* Demo Team & Volunteer Access Management */}
                <section className="bg-white border border-[#D5DDD8] rounded-[16px] p-5 sm:p-6 space-y-4">
                  <div>
                    <p className="kynexa-eyebrow text-[#2D6A4F] inline-flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{isIt ? 'Team e volontari ente' : 'Organization team'}</span>
                    </p>
                    <h2 className="text-lg font-display font-bold text-[#171D26] mt-0.5">
                      {activeOrg.name}
                    </h2>
                  </div>

                  <ul className="space-y-2">
                    {orgMembers.map((m) => (
                      <li
                        key={m.id}
                        className="p-3 rounded-[10px] bg-[#F7F5F0] border border-[#D5DDD8] flex items-center justify-between gap-2 text-xs"
                      >
                        <div>
                          <p className="font-bold text-[#171D26]">
                            {m.displayName}{' '}
                            {m.accountId === activeAccount.id && (
                              <span className="text-[#2D6A4F]">
                                ({isIt ? 'Tu' : 'You'})
                              </span>
                            )}
                          </p>
                          <p className="text-[#3D4E45]">
                            {m.role === 'manager'
                              ? isIt
                                ? 'Referente'
                                : 'Manager'
                              : isIt
                              ? 'Volontario'
                              : 'Volunteer'}{' '}
                            ·{' '}
                            {m.status === 'active'
                              ? isIt
                                ? 'Attivo'
                                : 'Active'
                              : isIt
                              ? 'Sospeso'
                              : 'Inactive'}
                          </p>
                        </div>
                        {m.accountId !== activeAccount.id && (
                          <button
                            type="button"
                            onClick={() => void toggleAdoptionOrgMemberStatus(m.id)}
                            className="px-3 py-1.5 rounded-[8px] border border-[#C6D1CA] bg-white hover:bg-[#EDF4F0] text-[11px] font-semibold text-[#171D26] cursor-pointer"
                          >
                            {m.status === 'active'
                              ? isIt
                                ? 'Sospendi'
                                : 'Deactivate'
                              : isIt
                              ? 'Riattiva'
                              : 'Activate'}
                          </button>
                        )}
                      </li>
                    ))}
                  </ul>

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const res = addAdoptionOrgMemberDemo({
                        organizationId: activeOrg.id,
                        name: memberName,
                        email: memberEmail,
                        role: memberRole,
                      });
                      if (res.ok) {
                        setMemberName('');
                        setMemberEmail('');
                      }
                    }}
                    className="pt-3 border-t border-[#E5ECE8] space-y-2.5"
                  >
                    <p className="text-xs font-semibold text-[#171D26] inline-flex items-center gap-1.5">
                      <UserPlus className="w-3.5 h-3.5 text-[#2D6A4F]" aria-hidden="true" />
                      <span>
                        {isIt
                          ? 'Aggiungi volontario/referente dimostrativo'
                          : 'Add demo volunteer/manager'}
                      </span>
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <input
                        type="text"
                        required
                        value={memberName}
                        onChange={(e) => setMemberName(e.target.value)}
                        placeholder={isIt ? 'Nome e cognome' : 'Full name'}
                        className="px-3 py-2 rounded-[10px] border border-[#C6D1CA] text-xs text-[#171D26] min-h-[38px]"
                      />
                      <input
                        type="email"
                        required
                        value={memberEmail}
                        onChange={(e) => setMemberEmail(e.target.value)}
                        placeholder="volontario@esempio.it"
                        className="px-3 py-2 rounded-[10px] border border-[#C6D1CA] text-xs text-[#171D26] min-h-[38px]"
                      />
                      <select
                        value={memberRole}
                        onChange={(e) =>
                          setMemberRole(e.target.value as OrganizationMemberRole)
                        }
                        className="px-3 py-2 rounded-[10px] border border-[#C6D1CA] bg-white text-xs text-[#171D26] min-h-[38px]"
                      >
                        <option value="volunteer">
                          {isIt ? 'Volontario' : 'Volunteer'}
                        </option>
                        <option value="manager">
                          {isIt ? 'Referente' : 'Manager'}
                        </option>
                      </select>
                    </div>
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-[10px] bg-[#1B4332] hover:bg-[#2D6A4F] text-[#F7F5F0] text-xs font-semibold cursor-pointer min-h-[38px]"
                    >
                      {isIt ? 'Aggiungi al team demo' : 'Add to demo team'}
                    </button>
                  </form>
                </section>
              </div>
            )}
          </div>
        );
      }}
    </AdoptionWorkspaceGuard>
  );
};
