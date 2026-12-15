import React from 'react';
import {ArrowRight, Calendar, MapPin, Users} from 'lucide-react';
import {litterCopy} from '../../i18n/litterTranslations';
import type {
  BreederProfile,
  DogProfile,
  Language,
  Litter,
} from '../../types/kynexa';
import type {PublicLitterProjection} from '../../types/litters';
import {formatLocalDate} from '../../utils/dateUtils';
import {resolveParentDisplay} from '../../utils/litterRelationships';
import {calculateLitterAge} from '../../utils/litterUtils';
import {ImageWithFallback} from '../ImageWithFallback';
import {LitterStatusBadge} from './LitterStatusBadge';

interface LitterCardProps {
  litter: PublicLitterProjection;
  breeder?: BreederProfile;
  dogs: DogProfile[];
  breeders: BreederProfile[];
  language: Language;
  onOpen: (litterId: string) => void;
}

export const LitterCard: React.FC<LitterCardProps> = ({
  litter,
  breeder,
  dogs,
  breeders,
  language,
  onOpen,
}) => {
  const isIt = language === 'it';
  const t = litterCopy[language];
  const age = calculateLitterAge(litter.actualBirthDate, language);
  const mother = resolveParentDisplay(litter.motherRef, dogs, breeders);
  const father = resolveParentDisplay(litter.fatherRef, dogs, breeders);
  const puppyCount =
    litter.puppies.length > 0 ? litter.puppies.length : litter.expectedPuppiesCount;

  return (
    <article className="kynexa-card-light overflow-hidden flex flex-col justify-between transition-shadow hover:shadow-md">
      <div>
        <div className="relative h-56 bg-[#E8EBEF] overflow-hidden">
          <ImageWithFallback
            src={litter.coverImageUrl || breeder?.photoUrl || ''}
            alt={isIt ? litter.titleIt : litter.titleEn}
            className="w-full h-full object-cover"
          />
          <div className="absolute top-3 left-3 right-3 flex items-start justify-between gap-2">
            <LitterStatusBadge
              status={litter.status}
              language={language}
              applicationsOpen={litter.applicationsOpen}
            />
          </div>
        </div>

        <div className="p-6 space-y-3">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-semibold text-[#963818]">
            <span>{litter.breed}</span>
            {breeder && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#485361]">{breeder.kennelName}</span>
              </>
            )}
          </div>

          <h2 className="text-xl font-display font-bold text-[#171D26] leading-snug">
            {isIt ? litter.titleIt : litter.titleEn}
          </h2>

          <p className="text-sm text-[#343D49] line-clamp-2 leading-relaxed">
            {isIt ? litter.storyIt : litter.storyEn}
          </p>

          {(mother || father) && (
            <p className="text-xs text-[#485361]">
              <strong className="text-[#171D26]">
                {isIt ? 'Genitori:' : 'Parents:'}
              </strong>{' '}
              {[mother?.name, father?.name].filter(Boolean).join(' × ')}
            </p>
          )}

          <div className="pt-2 border-t border-[#E8EBEF] grid grid-cols-2 gap-2 text-xs text-[#343D49]">
            <div className="flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-[#BD431A] shrink-0" aria-hidden="true" />
              <span className="truncate">
                {litter.city}, {litter.region}
              </span>
            </div>

            <div className="flex items-center gap-1.5 tabular-nums">
              <Calendar className="w-3.5 h-3.5 text-[#BD431A] shrink-0" aria-hidden="true" />
              <span className="truncate">
                {age
                  ? `${t.catalog.ageLabel}: ${age.label}`
                  : litter.actualBirthDate
                  ? `${t.catalog.bornOnLabel} ${formatLocalDate(
                      litter.actualBirthDate,
                      language
                    )}`
                  : litter.plannedPeriod}
              </span>
            </div>

            <div className="tabular-nums font-medium text-[#171D26]">
              {puppyCount}{' '}
              {litter.birthConfirmed
                ? t.catalog.puppiesCountLabel
                : t.catalog.expectedCountLabel}
            </div>

            {litter.visibilitySettings.showFamilyCount &&
              litter.communityMemberCount > 0 && (
                <div className="flex items-center gap-1.5 tabular-nums text-[#343D49]">
                  <Users className="w-3.5 h-3.5 text-[#BD431A] shrink-0" aria-hidden="true" />
                  <span>
                    {litter.communityMemberCount} {t.catalog.communityCountLabel}
                  </span>
                </div>
              )}
          </div>
        </div>
      </div>

      <div className="px-6 pb-6 pt-1">
        <button
          type="button"
          onClick={() => onOpen(litter.id)}
          className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-[12px] bg-[#171D26] hover:bg-[#252D38] text-[#F8F8F4] text-xs font-semibold cursor-pointer min-h-[44px] dark-focus-surface transition-colors"
        >
          <span>{t.catalog.viewLitterCta}</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    </article>
  );
};

export const formatLitterParentSummary = (
  litter: Litter,
  dogs: DogProfile[],
  breeders: BreederProfile[]
): string => {
  const m = resolveParentDisplay(litter.motherRef, dogs, breeders);
  const f = resolveParentDisplay(litter.fatherRef, dogs, breeders);
  return [m?.name, f?.name].filter(Boolean).join(' × ');
};
