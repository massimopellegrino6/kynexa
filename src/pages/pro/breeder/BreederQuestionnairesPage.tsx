import React, {useMemo, useState} from 'react';
import {
  Archive,
  CheckCircle2,
  Copy,
  Edit3,
  Eye,
  FileText,
  Link2,
  Plus,
  Search,
  Send,
  Star,
} from 'lucide-react';
import {BreederWorkspaceGuard} from '../../../components/pro/ProfessionalWorkspaceGuard';
import {QuestionnaireRenderer} from '../../../components/pro/QuestionnaireRenderer';
import {useKynexa} from '../../../context/KynexaContext';
import type {BreederProfile} from '../../../types/kynexa';
import type {QuestionnaireStatus} from '../../../types/questionnaires';
import {formatLocalDate} from '../../../utils/dateUtils';
import {isLitterHistorical} from '../../../utils/litterUtils';
import {
  countApplicationsForQuestionnaire,
  getActiveDraftVersion,
  getDisplayVersion,
  getLatestPublishedVersion,
  getLittersAssignedToQuestionnaire,
  getQuestionnairesForBreeder,
} from '../../../utils/questionnaireUtils';

type StatusFilter = 'all' | QuestionnaireStatus;

const BreederQuestionnairesContent: React.FC<{breeder: BreederProfile}> = ({
  breeder,
}) => {
  const {
    state,
    navigate,
    publishBreederQuestionnaire,
    duplicateBreederQuestionnaire,
    archiveBreederQuestionnaire,
    assignQuestionnaireToLitter,
    setDefaultGeneralQuestionnaireForBreeder,
  } = useKynexa();
  const isIt = state.language === 'it';

  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [previewId, setPreviewId] = useState<string | null>(null);
  const [assigningId, setAssigningId] = useState<string | null>(null);
  const [selectedLitterId, setSelectedLitterId] = useState('');

  const questionnaires = useMemo(
    () =>
      getQuestionnairesForBreeder(
        state.breederQuestionnaires || [],
        breeder.id
      ),
    [state.breederQuestionnaires, breeder.id]
  );

  const assignableLitters = useMemo(
    () =>
      state.litters.filter(
        (l) =>
          l.breederId === breeder.id && !l.archived && !isLitterHistorical(l)
      ),
    [state.litters, breeder.id]
  );

  const filtered = useMemo(() => {
    const qLower = query.trim().toLowerCase();
    return questionnaires.filter((item) => {
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (!qLower) return true;
      const version = getDisplayVersion(item);
      return (version?.title || '').toLowerCase().includes(qLower);
    });
  }, [questionnaires, statusFilter, query]);

  const statusLabel = (st: QuestionnaireStatus) => {
    if (st === 'draft') return isIt ? 'Bozza' : 'Draft';
    if (st === 'published') return isIt ? 'Pubblicato' : 'Published';
    return isIt ? 'Archiviato' : 'Archived';
  };

  const statusClass = (st: QuestionnaireStatus) => {
    if (st === 'published')
      return 'bg-[#F0FDF4] border-[#BBF7D0] text-[#166534]';
    if (st === 'draft') return 'bg-[#FFF8F5] border-[#F2D5C9] text-[#963818]';
    return 'bg-[#E8EBEF] border-[#CDD2D9] text-[#485361]';
  };

  const handleAssignLitter = (questionnaireId: string) => {
    if (!selectedLitterId) return;
    const res = assignQuestionnaireToLitter(selectedLitterId, questionnaireId);
    if (res.ok) {
      setSelectedLitterId('');
      setAssigningId(null);
    }
  };

  return (
    <div className="space-y-6">
      <header className="pb-5 border-b border-[#CDD2D9] flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="kynexa-eyebrow text-[#963818]">{breeder.kennelName}</p>
          <h1 className="text-2xl sm:text-3xl font-display font-bold text-[#171D26] tracking-tight">
            {isIt ? 'Questionari' : 'Questionnaires'}
          </h1>
          <p className="text-xs sm:text-sm text-[#485361] max-w-2xl">
            {isIt
              ? 'Crea questionari personalizzati per conoscere le famiglie candidate. Le versioni pubblicate restano immutabili e le candidature storiche rimangono sempre leggibili.'
              : 'Create tailored questionnaires to get to know applicant families. Published versions stay immutable and historical applications remain readable.'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('breeder_questionnaire_create')}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-[12px] bg-[#FF6B35] hover:bg-[#E65320] active:bg-[#963818] active:text-[#FFFFFF] text-[#171D26] text-xs sm:text-sm font-bold cursor-pointer min-h-[44px] transition-colors shrink-0"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>{isIt ? 'Crea questionario' : 'Create questionnaire'}</span>
        </button>
      </header>

      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search
            className="w-4 h-4 text-[#485361] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              isIt ? 'Cerca per titolo…' : 'Search by title…'
            }
            aria-label={isIt ? 'Cerca questionari' : 'Search questionnaires'}
            className="w-full h-11 pl-9 pr-3 rounded-[10px] border border-[#626D7B] bg-white text-sm text-[#171D26]"
          />
        </div>

        <div
          role="tablist"
          aria-label={isIt ? 'Filtra per stato' : 'Filter by status'}
          className="flex flex-wrap gap-2"
        >
          {(
            [
              {id: 'all', label: isIt ? 'Tutti' : 'All'},
              {id: 'draft', label: isIt ? 'Bozze' : 'Drafts'},
              {id: 'published', label: isIt ? 'Pubblicati' : 'Published'},
              {id: 'archived', label: isIt ? 'Archiviati' : 'Archived'},
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={statusFilter === item.id}
              onClick={() => setStatusFilter(item.id)}
              className={`px-3.5 py-2 rounded-[10px] text-xs font-semibold cursor-pointer min-h-[40px] transition-colors ${
                statusFilter === item.id
                  ? 'bg-[#171D26] text-[#F8F8F4] dark-focus-surface'
                  : 'bg-white border border-[#CDD2D9] text-[#343D49] hover:bg-[#E8EBEF]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {questionnaires.length === 0 ? (
        <div className="kynexa-card-light p-8 sm:p-10 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-[#FFF3ED] border border-[#F2D5C9] flex items-center justify-center mx-auto">
            <FileText className="w-6 h-6 text-[#963818]" aria-hidden="true" />
          </div>
          <div className="space-y-1 max-w-md mx-auto">
            <h2 className="text-lg font-display font-bold text-[#171D26]">
              {isIt
                ? 'Nessun questionario ancora creato'
                : 'No questionnaires created yet'}
            </h2>
            <p className="text-xs sm:text-sm text-[#485361]">
              {isIt
                ? 'Parti da uno dei tre modelli modificabili (generale, compagnia, sport/lavoro) oppure da un questionario vuoto.'
                : 'Start from one of three editable templates (general, companion, sport/work) or a blank questionnaire.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('breeder_questionnaire_create')}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-[12px] bg-[#FF6B35] hover:bg-[#E65320] active:bg-[#963818] active:text-[#FFFFFF] text-[#171D26] text-xs sm:text-sm font-bold cursor-pointer min-h-[44px] transition-colors"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>
              {isIt
                ? 'Crea il primo questionario'
                : 'Create your first questionnaire'}
            </span>
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="kynexa-card-light p-8 text-center text-xs sm:text-sm text-[#485361]">
          {isIt
            ? 'Nessun questionario corrisponde ai filtri selezionati.'
            : 'No questionnaires match the selected filters.'}
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((q) => {
            const displayVersion = getDisplayVersion(q);
            const draftVersion = getActiveDraftVersion(q);
            const publishedVersion = getLatestPublishedVersion(q);
            const assignedPairs = getLittersAssignedToQuestionnaire(
              state.questionnaireAssignments || [],
              state.litters,
              q.id
            );
            const appCount = countApplicationsForQuestionnaire(
              state.breederApplications,
              q.id
            );
            const isPreviewOpen = previewId === q.id;
            const isAssignOpen = assigningId === q.id;

            return (
              <article
                key={q.id}
                className="kynexa-card-light p-5 sm:p-6 space-y-4"
              >
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-3">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base sm:text-lg font-display font-bold text-[#171D26]">
                        {displayVersion?.title || q.id}
                      </h2>
                      <span
                        className={`px-2 py-0.5 rounded-[4px] border text-[11px] font-bold ${statusClass(
                          q.status
                        )}`}
                      >
                        {statusLabel(q.status)}
                      </span>
                      {publishedVersion && (
                        <span className="px-2 py-0.5 rounded-[4px] bg-[#E8EBEF] border border-[#CDD2D9] text-[11px] font-bold text-[#171D26] tabular-nums">
                          v{publishedVersion.versionNumber}
                        </span>
                      )}
                      {publishedVersion && draftVersion && q.status !== 'archived' && (
                        <span className="px-2 py-0.5 rounded-[4px] bg-[#FFF8F5] border border-[#F2D5C9] text-[11px] font-semibold text-[#963818]">
                          {isIt
                            ? `Bozza v${draftVersion.versionNumber} in corso`
                            : `Draft v${draftVersion.versionNumber} in progress`}
                        </span>
                      )}
                      {q.isDefaultForGeneralApplications && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[4px] bg-[#171D26] text-[#D5E86C] text-[11px] font-bold">
                          <Star className="w-3 h-3" aria-hidden="true" />
                          <span>
                            {isIt ? 'Predefinito generale' : 'General default'}
                          </span>
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#485361]">
                      <span className="tabular-nums">
                        <strong className="text-[#171D26]">
                          {displayVersion?.questions.length || 0}
                        </strong>{' '}
                        {isIt ? 'domande' : 'questions'}
                      </span>
                      <span className="tabular-nums">
                        <strong className="text-[#171D26]">
                          {assignedPairs.length}
                        </strong>{' '}
                        {isIt ? 'cucciolate associate' : 'assigned litters'}
                      </span>
                      <span className="tabular-nums">
                        <strong className="text-[#171D26]">{appCount}</strong>{' '}
                        {isIt ? 'candidature collegate' : 'linked applications'}
                      </span>
                      <span className="tabular-nums">
                        {isIt ? 'Aggiornato:' : 'Updated:'}{' '}
                        {formatLocalDate(q.updatedAt, state.language)}
                      </span>
                    </div>

                    {assignedPairs.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5 pt-1 text-[11px]">
                        <span className="font-semibold text-[#485361]">
                          {isIt ? 'Associate a:' : 'Assigned to:'}
                        </span>
                        {assignedPairs.map(({assignment, litter}) => {
                          const assignedV = q.versions.find(
                            (v) => v.id === assignment.versionId
                          );
                          return (
                            <button
                              key={assignment.id}
                              type="button"
                              onClick={() => navigate('litter_manage', litter.id)}
                              className="px-2 py-0.5 rounded-[4px] bg-[#F8F8F4] border border-[#CDD2D9] hover:border-[#963818] text-[#171D26] font-medium cursor-pointer"
                            >
                              {isIt ? litter.titleIt : litter.titleEn}
                              {assignedV ? ` (v${assignedV.versionNumber})` : ''}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 pt-2 border-t border-[#E8EBEF]">
                  <button
                    type="button"
                    onClick={() =>
                      navigate('breeder_questionnaire_detail', q.id)
                    }
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] bg-[#171D26] hover:bg-[#252D38] active:bg-[#0F141B] text-[#F8F8F4] text-xs font-semibold cursor-pointer min-h-[40px] dark-focus-surface transition-colors"
                  >
                    <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>
                      {q.status === 'archived'
                        ? isIt
                          ? 'Consulta archivio'
                          : 'View archive'
                        : isIt
                        ? 'Modifica'
                        : 'Edit'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setPreviewId(isPreviewOpen ? null : q.id)
                    }
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] border border-[#CDD2D9] bg-white hover:bg-[#E8EBEF] text-[#171D26] text-xs font-semibold cursor-pointer min-h-[40px] transition-colors"
                  >
                    <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>
                      {isPreviewOpen
                        ? isIt
                          ? 'Chiudi anteprima'
                          : 'Hide preview'
                        : isIt
                        ? 'Anteprima'
                        : 'Preview'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      const res = duplicateBreederQuestionnaire(q.id);
                      if (res.ok && res.questionnaireId) {
                        navigate(
                          'breeder_questionnaire_detail',
                          res.questionnaireId
                        );
                      }
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] border border-[#CDD2D9] bg-white hover:bg-[#E8EBEF] text-[#171D26] text-xs font-semibold cursor-pointer min-h-[40px] transition-colors"
                  >
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{isIt ? 'Duplica' : 'Duplicate'}</span>
                  </button>

                  {q.status !== 'archived' && draftVersion && (
                    <button
                      type="button"
                      onClick={() => publishBreederQuestionnaire(q.id)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] bg-[#FF6B35] hover:bg-[#E65320] active:bg-[#963818] active:text-[#FFFFFF] text-[#171D26] text-xs font-bold cursor-pointer min-h-[40px] transition-colors"
                    >
                      <Send className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{isIt ? 'Pubblica' : 'Publish'}</span>
                    </button>
                  )}

                  {q.status === 'published' && publishedVersion && (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          setAssigningId(isAssignOpen ? null : q.id)
                        }
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] border border-[#963818]/45 bg-white hover:bg-[#FFF4EE] text-[#963818] text-xs font-semibold cursor-pointer min-h-[40px] transition-colors"
                      >
                        <Link2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>
                          {isIt ? 'Associa a cucciolata' : 'Assign to litter'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setDefaultGeneralQuestionnaireForBreeder(
                            q.isDefaultForGeneralApplications ? null : q.id
                          )
                        }
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] border border-[#CDD2D9] bg-[#F8F8F4] hover:bg-[#E8EBEF] text-[#171D26] text-xs font-semibold cursor-pointer min-h-[40px] transition-colors"
                      >
                        {q.isDefaultForGeneralApplications ? (
                          <CheckCircle2
                            className="w-3.5 h-3.5 text-[#166534]"
                            aria-hidden="true"
                          />
                        ) : (
                          <Star className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                        <span>
                          {q.isDefaultForGeneralApplications
                            ? isIt
                              ? 'Rimuovi predefinito'
                              : 'Clear default'
                            : isIt
                            ? 'Predefinito generale'
                            : 'Set general default'}
                        </span>
                      </button>
                    </>
                  )}

                  {q.status !== 'archived' && (
                    <button
                      type="button"
                      onClick={() => archiveBreederQuestionnaire(q.id)}
                      title={
                        assignedPairs.some(
                          ({litter}) =>
                            !litter.archived && !isLitterHistorical(litter)
                        )
                          ? isIt
                            ? 'Rimuovi o sostituisci le associazioni alle cucciolate operative prima di archiviare'
                            : 'Remove or replace active litter assignments before archiving'
                          : undefined
                      }
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] border border-[#CDD2D9] bg-white hover:bg-[#E8EBEF] text-[#485361] text-xs font-semibold cursor-pointer min-h-[40px] transition-colors ml-auto"
                    >
                      <Archive className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{isIt ? 'Archivia' : 'Archive'}</span>
                    </button>
                  )}
                </div>

                {q.status !== 'archived' &&
                  assignedPairs.some(
                    ({litter}) => !litter.archived && !isLitterHistorical(litter)
                  ) && (
                    <p className="text-[11px] text-[#485361]">
                      {isIt
                        ? 'Per archiviare questo questionario, scollegalo prima dalle cucciolate operative o sostituiscilo con un altro questionario.'
                        : 'To archive this questionnaire, first unlink or replace it on operational litters.'}
                    </p>
                  )}

                {isAssignOpen && (
                  <div className="p-4 rounded-xl bg-[#F8F8F4] border border-[#CDD2D9] flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-end">
                    <div className="flex-1">
                      <label
                        htmlFor={`assign-litter-${q.id}`}
                        className="block text-xs font-semibold text-[#171D26] mb-1"
                      >
                        {isIt
                          ? 'Seleziona cucciolata attiva da associare'
                          : 'Select active litter to assign'}
                      </label>
                      <select
                        id={`assign-litter-${q.id}`}
                        value={selectedLitterId}
                        onChange={(e) => setSelectedLitterId(e.target.value)}
                        className="w-full h-11 px-3 rounded-[8px] border border-[#626D7B] bg-white text-xs sm:text-sm text-[#171D26]"
                      >
                        <option value="">
                          {assignableLitters.length === 0
                            ? isIt
                              ? 'Nessuna cucciolata modificabile disponibile'
                              : 'No editable litters available'
                            : isIt
                            ? 'Scegli una cucciolata…'
                            : 'Choose a litter…'}
                        </option>
                        {assignableLitters.map((l) => (
                          <option key={l.id} value={l.id}>
                            {isIt ? l.titleIt : l.titleEn} · {l.plannedPeriod}
                          </option>
                        ))}
                      </select>
                    </div>
                    <button
                      type="button"
                      disabled={!selectedLitterId}
                      onClick={() => handleAssignLitter(q.id)}
                      className="px-4 py-2.5 rounded-[10px] bg-[#171D26] hover:bg-[#252D38] text-[#F8F8F4] text-xs font-bold cursor-pointer min-h-[44px] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                    >
                      {isIt ? 'Conferma associazione' : 'Confirm assignment'}
                    </button>
                  </div>
                )}

                {isPreviewOpen && displayVersion && (
                  <div className="p-4 sm:p-5 rounded-xl bg-[#F8F8F4] border border-[#CDD2D9]">
                    <QuestionnaireRenderer
                      version={displayVersion}
                      language={state.language}
                      mode="preview"
                      values={{}}
                      idPrefix={`lib-prev-${q.id}`}
                      showConfirmationBanner
                    />
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};

export const BreederQuestionnairesPage: React.FC = () => (
  <BreederWorkspaceGuard>
    {(breeder) => <BreederQuestionnairesContent breeder={breeder} />}
  </BreederWorkspaceGuard>
);
