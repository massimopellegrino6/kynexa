import React from 'react';
import {ArrowRight, Lock} from 'lucide-react';
import {useKynexa} from '../../context/KynexaContext';
import {copy} from '../../i18n/translations';
import type {BreederApplication} from '../../types/kynexa';

interface PersonalApplicationCardProps {
  application: BreederApplication;
}

export const PersonalApplicationCard: React.FC<PersonalApplicationCardProps> = ({
  application,
}) => {
  const {
    state,
    navigate,
    respondApplicationAsApplicant,
    respondBreederReferralConsent,
  } = useKynexa();
  const t = copy[state.language];
  const isIt = state.language === 'it';

  const breeder = state.breeders.find((b) => b.id === application.breederId);
  const litter = application.litterId
    ? state.litters.find((l) => l.id === application.litterId)
    : undefined;
  const isClosed =
    application.status === 'withdrawn' || application.status === 'declined';

  return (
    <article className="bg-white border border-[#D9DEE5] rounded-2xl p-4 sm:p-5 space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
            <span
              className={`px-2 py-0.5 rounded-[4px] ${
                application.litterId
                  ? 'bg-[#FFF3ED] text-[#963818] border border-[#FDBA74]'
                  : 'bg-[#E8EBEF] text-[#171D26] border border-[#CDD2D9]'
              }`}
            >
              {application.litterId
                ? isIt
                  ? 'Candidatura cucciolata'
                  : 'Litter-specific application'
                : isIt
                ? 'Candidatura generale'
                : 'General kennel application'}
            </span>
            <span className="text-[#485361]">
              {breeder
                ? breeder.kennelName
                : application.breederId === 'open_verified'
                ? isIt
                  ? 'Aperta ai verificati compatibili'
                  : 'Open to verified breeders'
                : ''}
            </span>
          </div>

          <h3 className="text-base font-display font-bold text-[#171D26]">
            {litter
              ? isIt
                ? litter.titleIt
                : litter.titleEn
              : `${application.breed} · ${application.region}`}
          </h3>

          <p className="text-xs text-[#485361]">
            {application.breed} · {application.region} · {application.desiredPeriod}
          </p>

          <p className="text-xs text-[#485361] flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5 text-[#963818] shrink-0" aria-hidden="true" />
            <span>
              {application.contactShared
                ? isIt
                  ? 'Recapiti concordati visibili alle parti'
                  : 'Agreed contact details shared'
                : isIt
                ? 'Recapiti protetti fino ad accettazione reciproca'
                : 'Contacts hidden until mutual acceptance'}
            </span>
          </p>
        </div>

        <span className="text-xs font-semibold px-2.5 py-1 rounded-[4px] bg-[#E8EBEF] text-[#171D26] border border-[#CDD2D9] shrink-0">
          {t.statuses[application.status]}
        </span>
      </div>

      {application.referralProposal && (
        <div className="p-3.5 rounded-xl bg-[#F8F8F4] border border-[#963818]/40 space-y-2 text-xs">
          <p className="font-bold text-[#963818]">
            {isIt
              ? `Presentazione proposta al collega ${application.referralProposal.colleagueKennelName}`
              : `Introduction proposed to ${application.referralProposal.colleagueKennelName}`}
          </p>
          <p className="text-[#343D49]">
            {isIt
              ? application.referralProposal.reasonIt
              : application.referralProposal.reasonEn}
          </p>
          {application.referralProposal.familyConsent === 'pending' ? (
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={() =>
                  respondBreederReferralConsent(application.id, 'authorized')
                }
                className="px-4 py-2 rounded-[10px] bg-[#171D26] hover:bg-[#252D38] text-[#F8F8F4] font-semibold cursor-pointer min-h-[38px] transition-colors"
              >
                {isIt
                  ? `Autorizza ${application.referralProposal.colleagueKennelName}`
                  : `Authorize ${application.referralProposal.colleagueKennelName}`}
              </button>
              <button
                type="button"
                onClick={() =>
                  respondBreederReferralConsent(application.id, 'declined')
                }
                className="px-4 py-2 rounded-[10px] border border-[#626D7B] bg-white hover:bg-[#E8EBEF] text-[#171D26] font-semibold cursor-pointer min-h-[38px] transition-colors"
              >
                {t.common.decline}
              </button>
            </div>
          ) : (
            <p className="font-semibold text-[#171D26]">
              {isIt ? 'Consenso famiglia:' : 'Family consent:'}{' '}
              {t.statuses[application.referralProposal.familyConsent]}
            </p>
          )}
        </div>
      )}

      <div className="pt-2.5 border-t border-[#E8EBEF] flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          {application.status === 'interview_invited' && (
            <button
              type="button"
              onClick={() =>
                respondApplicationAsApplicant(application.id, 'accept_interview')
              }
              className="px-4 py-2 rounded-[10px] bg-[#FF6B35] hover:bg-[#E65320] text-[#171D26] text-xs font-bold cursor-pointer min-h-[40px] transition-colors"
            >
              {isIt ? 'Accetta colloquio' : 'Accept interview'}
            </button>
          )}
          {application.status === 'waitlist_offered' && (
            <button
              type="button"
              onClick={() =>
                respondApplicationAsApplicant(application.id, 'accept_waitlist')
              }
              className="px-4 py-2 rounded-[10px] bg-[#171D26] hover:bg-[#252D38] text-[#F8F8F4] text-xs font-semibold cursor-pointer min-h-[40px] transition-colors"
            >
              {isIt ? 'Conferma lista d’attesa' : 'Accept waitlist'}
            </button>
          )}
          {application.status === 'group_meeting_invited' && (
            <button
              type="button"
              onClick={() =>
                respondApplicationAsApplicant(
                  application.id,
                  'accept_group_meeting'
                )
              }
              className="px-4 py-2 rounded-[10px] bg-[#FF6B35] hover:bg-[#E65320] text-[#171D26] text-xs font-bold cursor-pointer min-h-[40px] transition-colors"
            >
              {isIt ? 'Partecipa incontro' : 'Join group meeting'}
            </button>
          )}
          {!isClosed && (
            <button
              type="button"
              onClick={() =>
                respondApplicationAsApplicant(application.id, 'withdraw')
              }
              className="px-3.5 py-2 rounded-[10px] border border-[#FECACA] bg-[#FEF2F2] hover:bg-[#FEE2E2] text-[#991B1B] text-xs font-semibold cursor-pointer min-h-[40px] transition-colors"
            >
              {t.common.withdraw}
            </button>
          )}
        </div>

        {litter ? (
          <button
            type="button"
            onClick={() => navigate('litter_detail', litter.id)}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#171D26] hover:text-[#963818] cursor-pointer min-h-[38px]"
          >
            <span>{isIt ? 'Vedi cucciolata' : 'View litter'}</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        ) : breeder ? (
          <button
            type="button"
            onClick={() => navigate('breeder_detail', breeder.id)}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#171D26] hover:text-[#963818] cursor-pointer min-h-[38px]"
          >
            <span>{isIt ? 'Vedi allevamento' : 'View kennel'}</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        ) : null}
      </div>
    </article>
  );
};
