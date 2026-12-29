import React, {useState} from 'react';
import {
  AlertTriangle,
  Eye,
  FileText,
  Lock,
  Plus,
  RefreshCw,
  Unlink,
} from 'lucide-react';
import {useKynexa} from '../../context/KynexaContext';
import type {Litter} from '../../types/kynexa';
import {isLitterHistorical} from '../../utils/litterUtils';
import {canManageLitter} from '../../utils/litterPermissions';
import {
  getActiveAssignmentForLitter,
  getLatestPublishedVersion,
  getQuestionnairesForBreeder,
  getQuestionnaireVersionById,
} from '../../utils/questionnaireUtils';
import {QuestionnaireRenderer} from './QuestionnaireRenderer';

interface LitterQuestionnairePanelProps {
  litter: Litter;
}

export const LitterQuestionnairePanel: React.FC<LitterQuestionnairePanelProps> = ({
  litter,
}) => {
  const {
    state,
    activeAccount,
    navigate,
    assignQuestionnaireToLitter,
    removeQuestionnaireFromLitter,
  } = useKynexa();
  const isIt = state.language === 'it';

  const [selectedId, setSelectedId] = useState('');
  const [showPreview, setShowPreview] = useState(false);

  const isOwner = canManageLitter(activeAccount, litter, state.breeders);
  const isReadOnlyLitter = litter.archived || isLitterHistorical(litter) || !isOwner;

  const assignments = state.questionnaireAssignments || [];
  const questionnaires = state.breederQuestionnaires || [];
  const activeAssignment = getActiveAssignmentForLitter(assignments, litter.id);
  const assignedQuestionnaire = activeAssignment
    ? questionnaires.find((q) => q.id === activeAssignment.questionnaireId)
    : undefined;
  const assignedVersion = getQuestionnaireVersionById(
    assignedQuestionnaire,
    activeAssignment?.versionId
  );
  const latestPublished = getLatestPublishedVersion(assignedQuestionnaire);
  const hasNewerVersion = Boolean(
    assignedVersion &&
      latestPublished &&
      latestPublished.id !== assignedVersion.id &&
      assignedQuestionnaire?.status !== 'archived'
  );

  const assignableQuestionnaires = getQuestionnairesForBreeder(
    questionnaires,
    litter.breederId
  ).filter(
    (q) => q.status === 'published' && Boolean(q.latestPublishedVersionId)
  );

  const handleAssign = () => {
    if (!selectedId) return;
    const res = assignQuestionnaireToLitter(litter.id, selectedId);
    if (res.ok) {
      setSelectedId('');
    }
  };

  return (
    <section className="p-4 sm:p-5 rounded-2xl border border-[#CDD2D9] bg-[#F8F8F4] space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-xs font-bold text-[#963818]">
            <FileText className="w-4 h-4" aria-hidden="true" />
            <span>
              {isIt ? 'Questionario di candidatura' : 'Application questionnaire'}
            </span>
          </div>
          <p className="text-xs text-[#485361]">
            {isIt
              ? 'Associa un questionario pubblicato per raccogliere le risposte delle famiglie candidate. L’associazione non apre automaticamente le candidature.'
              : 'Assign a published questionnaire to collect applicant answers. Assigning does not automatically open applications.'}
          </p>
        </div>

        {!isReadOnlyLitter && (
          <button
            type="button"
            onClick={() => navigate('breeder_questionnaire_create')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] border border-[#626D7B] bg-white hover:bg-[#E8EBEF] text-xs font-semibold text-[#171D26] cursor-pointer min-h-[40px] transition-colors shrink-0"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{isIt ? 'Crea questionario' : 'Create questionnaire'}</span>
          </button>
        )}
      </div>

      {isReadOnlyLitter && (
        <div className="p-3 rounded-xl bg-white border border-[#CDD2D9] text-xs text-[#485361] flex items-center gap-2">
          <Lock className="w-4 h-4 text-[#963818] shrink-0" aria-hidden="true" />
          <span>
            {isIt
              ? 'Questa cucciolata è storica, archiviata o di sola lettura: il questionario associato non è modificabile.'
              : 'This litter is historical, archived, or read-only: its questionnaire assignment cannot be modified.'}
          </span>
        </div>
      )}

      {assignedQuestionnaire && assignedVersion ? (
        <div className="p-4 rounded-xl bg-white border border-[#CDD2D9] space-y-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-display font-bold text-[#171D26]">
                  {assignedVersion.title}
                </p>
                <span className="px-2 py-0.5 rounded-[4px] bg-[#E8EBEF] border border-[#CDD2D9] text-[11px] font-bold text-[#171D26] tabular-nums">
                  v{assignedVersion.versionNumber}
                </span>
                {assignedQuestionnaire.status === 'archived' && (
                  <span className="px-2 py-0.5 rounded-[4px] bg-[#E8EBEF] text-[11px] font-semibold text-[#485361]">
                    {isIt ? 'Archiviato' : 'Archived'}
                  </span>
                )}
              </div>
              <p className="text-xs text-[#485361] tabular-nums">
                {assignedVersion.questions.length}{' '}
                {isIt ? 'domande' : 'questions'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowPreview((p) => !p)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] border border-[#CDD2D9] bg-[#F8F8F4] hover:bg-[#E8EBEF] text-xs font-semibold text-[#171D26] cursor-pointer min-h-[36px] transition-colors"
              >
                <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                <span>
                  {showPreview
                    ? isIt
                      ? 'Chiudi anteprima'
                      : 'Hide preview'
                    : isIt
                    ? 'Anteprima'
                    : 'Preview'}
                </span>
              </button>
              {isOwner && (
                <button
                  type="button"
                  onClick={() =>
                    navigate(
                      'breeder_questionnaire_detail',
                      assignedQuestionnaire.id
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] border border-[#CDD2D9] bg-white hover:bg-[#E8EBEF] text-xs font-semibold text-[#171D26] cursor-pointer min-h-[36px] transition-colors"
                >
                  {isIt ? 'Apri editor' : 'Open builder'}
                </button>
              )}
              {!isReadOnlyLitter && (
                <button
                  type="button"
                  onClick={() => removeQuestionnaireFromLitter(litter.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] border border-[#FECACA] bg-[#FEF2F2] hover:bg-[#FEE2E2] text-xs font-semibold text-[#991B1B] cursor-pointer min-h-[36px] transition-colors"
                >
                  <Unlink className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{isIt ? 'Rimuovi' : 'Remove'}</span>
                </button>
              )}
            </div>
          </div>

          {hasNewerVersion && latestPublished && !isReadOnlyLitter && (
            <div className="p-3 rounded-xl bg-[#FFF8F5] border border-[#F2D5C9] flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-start gap-2 text-[#963818]">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  {isIt
                    ? `È disponibile una nuova versione pubblicata (v${latestPublished.versionNumber}). La cucciolata continua a usare v${assignedVersion.versionNumber} fino a tua conferma esplicita.`
                    : `A newer published version (v${latestPublished.versionNumber}) is available. This litter stays on v${assignedVersion.versionNumber} until you explicitly upgrade.`}
                </span>
              </div>
              <button
                type="button"
                onClick={() =>
                  assignQuestionnaireToLitter(
                    litter.id,
                    assignedQuestionnaire.id,
                    latestPublished.id
                  )
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-[10px] bg-[#FF6B35] hover:bg-[#E65320] active:bg-[#963818] active:text-[#FFFFFF] text-[#171D26] font-bold cursor-pointer min-h-[36px] transition-colors shrink-0"
              >
                <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>
                  {isIt
                    ? `Aggiorna a v${latestPublished.versionNumber}`
                    : `Upgrade to v${latestPublished.versionNumber}`}
                </span>
              </button>
            </div>
          )}

          {showPreview && (
            <div className="pt-3 border-t border-[#D9DEE5]">
              <QuestionnaireRenderer
                version={assignedVersion}
                language={state.language}
                mode="preview"
                values={{}}
                idPrefix={`lit-prev-${litter.id}`}
                showConfirmationBanner
              />
            </div>
          )}
        </div>
      ) : (
        <div className="p-3.5 rounded-xl bg-white border border-dashed border-[#626D7B] text-xs text-[#485361]">
          {isIt
            ? 'Nessun questionario associato a questa cucciolata. Le candidature useranno il modulo standard KineXa.'
            : 'No questionnaire assigned to this litter. Applications will use the standard KineXa form.'}
        </div>
      )}

      {!isReadOnlyLitter && (
        <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-end">
          <div className="flex-1">
            <label
              htmlFor={`litter-q-select-${litter.id}`}
              className="block text-xs font-semibold text-[#171D26] mb-1"
            >
              {assignedQuestionnaire
                ? isIt
                  ? 'Cambia questionario associato'
                  : 'Switch assigned questionnaire'
                : isIt
                ? 'Associa un questionario pubblicato'
                : 'Assign a published questionnaire'}
            </label>
            <select
              id={`litter-q-select-${litter.id}`}
              value={selectedId}
              onChange={(e) => setSelectedId(e.target.value)}
              disabled={assignableQuestionnaires.length === 0}
              className="w-full h-11 px-3 rounded-[8px] border border-[#626D7B] bg-white text-xs sm:text-sm text-[#171D26] disabled:opacity-60"
            >
              <option value="">
                {assignableQuestionnaires.length === 0
                  ? isIt
                    ? 'Nessun questionario pubblicato disponibile'
                    : 'No published questionnaires available'
                  : isIt
                  ? 'Seleziona un questionario…'
                  : 'Select a questionnaire…'}
              </option>
              {assignableQuestionnaires.map((q) => {
                const pub = getLatestPublishedVersion(q);
                return (
                  <option key={q.id} value={q.id}>
                    {pub?.title || q.id} (v{pub?.versionNumber || 1})
                  </option>
                );
              })}
            </select>
          </div>
          <button
            type="button"
            disabled={!selectedId}
            onClick={handleAssign}
            className="px-5 py-2.5 rounded-[12px] bg-[#171D26] hover:bg-[#252D38] active:bg-[#0F141B] text-[#F8F8F4] text-xs font-bold cursor-pointer min-h-[44px] disabled:opacity-40 disabled:cursor-not-allowed transition-colors shrink-0"
          >
            {isIt ? 'Associa alla cucciolata' : 'Assign to litter'}
          </button>
        </div>
      )}
    </section>
  );
};
