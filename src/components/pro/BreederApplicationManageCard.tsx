import React from 'react';
import {Lock} from 'lucide-react';
import {useKynexa} from '../../context/KynexaContext';
import {copy} from '../../i18n/translations';
import type {BreederApplication, BreederProfile, Litter} from '../../types/kynexa';
import {formatLocalDate} from '../../utils/dateUtils';
import {QuestionnaireResponsesPanel} from './QuestionnaireResponsesPanel';

interface BreederApplicationManageCardProps {
  application: BreederApplication;
  litter?: Litter;
  colleagues: BreederProfile[];
  showLitterLink?: boolean;
}

export const BreederApplicationManageCard: React.FC<
  BreederApplicationManageCardProps
> = ({application: app, litter, colleagues, showLitterLink = true}) => {
  const {
    state,
    navigate,
    updateApplicationAsBreeder,
    proposeBreederColleagueReferral,
  } = useKynexa();
  const t = copy[state.language];
  const isIt = state.language === 'it';
  const isHistorical = app.status === 'declined';

  return (
    <article className="p-4 sm:p-5 rounded-2xl border border-[#CDD2D9] bg-white space-y-3 text-xs">
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-2">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2 py-0.5 rounded-[4px] bg-[#E8EBEF] border border-[#CDD2D9] text-[11px] font-bold text-[#171D26]">
              {app.litterId
                ? isIt
                  ? 'Candidatura cucciolata'
                  : 'Litter application'
                : isIt
                ? 'Candidatura generale'
                : 'General application'}
            </span>
            {showLitterLink && litter && (
              <button
                type="button"
                onClick={() => navigate('litter_manage', litter.id)}
                className="text-[11px] font-semibold text-[#963818] hover:underline cursor-pointer"
              >
                {isIt ? litter.titleIt : litter.titleEn}
              </button>
            )}
          </div>

          <p className="text-sm font-display font-bold text-[#171D26]">
            {app.applicantName} · {app.breed}
          </p>
          <p className="text-[#963818] font-semibold">
            {isIt ? 'Compatibilità spiegata:' : 'Explained compatibility:'}{' '}
            {app.region} · {app.desiredPeriod} ·{' '}
            {app.desiredActivities.join(', ')}
          </p>
          <p className="text-[#343D49] leading-relaxed">
            {isIt ? app.experienceIt : app.experienceEn}
          </p>
          <p className="text-[#485361]">
            {isIt ? 'Colloquio:' : 'Interview:'}{' '}
            {isIt ? app.interviewAvailabilityIt : app.interviewAvailabilityEn} ·{' '}
            <span className="tabular-nums">
              {formatLocalDate(app.createdAt, state.language)}
            </span>
          </p>
        </div>

        <span className="font-bold px-2.5 py-1 rounded-[6px] bg-[#E8EBEF] text-[#171D26] border border-[#CDD2D9] self-start shrink-0">
          {t.statuses[app.status]}
        </span>
      </div>

      {app.questionnaireResponse && (
        <QuestionnaireResponsesPanel
          application={app}
          questionnaires={state.breederQuestionnaires || []}
          language={state.language}
        />
      )}

      {/* Private breeder notes stay visible strictly to the owning breeder */}
      {app.privateBreederNotesIt && (
        <div className="p-3 rounded-xl bg-[#FFF8F5] border border-[#F2D5C9] text-[#485361]">
          <p className="font-semibold text-[#963818] flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{isIt ? 'Nota privata allevamento' : 'Private kennel note'}</span>
          </p>
          <p className="mt-0.5 text-[#171D26]">
            {isIt ? app.privateBreederNotesIt : app.privateBreederNotesEn || app.privateBreederNotesIt}
          </p>
        </div>
      )}

      {app.referralProposal && (
        <div className="p-3 rounded-xl bg-[#F8F8F4] border border-[#CDD2D9] text-[#343D49]">
          <p className="font-semibold text-[#171D26]">
            {isIt ? 'Segnalazione proposta a:' : 'Referral proposed to:'}{' '}
            {app.referralProposal.colleagueKennelName}
          </p>
          <p className="mt-0.5">
            {isIt ? 'Consenso famiglia:' : 'Family consent:'}{' '}
            <strong className="text-[#171D26]">
              {t.statuses[app.referralProposal.familyConsent]}
            </strong>
          </p>
        </div>
      )}

      <div className="p-3 rounded-xl bg-[#E8EBEF] border border-[#CDD2D9] flex items-center gap-2">
        <Lock className="w-3.5 h-3.5 text-[#963818] shrink-0" aria-hidden="true" />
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

      {!isHistorical && (
        <div className="flex flex-wrap gap-2 pt-1">
          <button
            type="button"
            onClick={() => updateApplicationAsBreeder(app.id, 'invite_interview')}
            className="px-4 py-2 rounded-[12px] bg-[#FF6B35] hover:bg-[#E65320] active:bg-[#963818] active:text-[#FFFFFF] text-[#171D26] font-bold cursor-pointer min-h-[40px] transition-colors"
          >
            {isIt ? 'Invita al colloquio' : 'Invite to interview'}
          </button>
          <button
            type="button"
            onClick={() =>
              updateApplicationAsBreeder(app.id, 'invite_group_meeting')
            }
            className="px-4 py-2 rounded-[12px] bg-[#171D26] hover:bg-[#252D38] active:bg-[#0F141B] text-[#F8F8F4] font-semibold cursor-pointer min-h-[40px] dark-focus-surface transition-colors"
          >
            {isIt ? 'Incontro di gruppo famiglie' : 'Group family meeting'}
          </button>
          <button
            type="button"
            onClick={() => updateApplicationAsBreeder(app.id, 'offer_waitlist')}
            className="px-4 py-2 rounded-[12px] border border-[#626D7B] bg-white hover:bg-[#E8EBEF] text-[#171D26] font-semibold cursor-pointer min-h-[40px] transition-colors"
          >
            {isIt ? 'Proponi lista d’attesa' : 'Offer waitlist'}
          </button>
          {!app.referralProposal &&
            colleagues.map((col) => (
              <button
                key={col.id}
                type="button"
                onClick={() =>
                  proposeBreederColleagueReferral(
                    app.id,
                    col.id,
                    isIt
                      ? `Disponibilità limitata nel periodo richiesto: ${col.kennelName} (${col.city}) alleva con criteri analoghi.`
                      : `Limited availability in requested window: ${col.kennelName} (${col.city}) breeds with similar standards.`
                  )
                }
                className="px-4 py-2 rounded-[12px] border border-[#963818]/45 bg-white hover:bg-[#FFF4EE] text-[#963818] font-semibold cursor-pointer min-h-[40px] transition-colors"
              >
                {isIt
                  ? `Presenta a collega (${col.city})`
                  : `Refer to colleague (${col.city})`}
              </button>
            ))}
          <button
            type="button"
            onClick={() => updateApplicationAsBreeder(app.id, 'decline')}
            className="px-4 py-2 rounded-[12px] border border-[#FECACA] bg-[#FEF2F2] hover:bg-[#FEE2E2] text-[#991B1B] font-semibold cursor-pointer min-h-[40px] transition-colors"
          >
            {isIt ? 'Esito negativo motivato' : 'Decline privately'}
          </button>
        </div>
      )}
    </article>
  );
};
