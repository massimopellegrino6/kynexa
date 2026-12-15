import React from 'react';
import {Play} from 'lucide-react';
import {useKynexa} from '../../context/KynexaContext';
import {ACADEMY_INSTRUCTORS} from '../../data/academyData';
import {academyCopy} from '../../i18n/academyTranslations';
import {Course} from '../../types/academy';
import {
  deriveIsFree,
  formatCourseLessonSummary,
  formatCoursePrice,
  getCourseLevelLabel,
  getInstructorById,
} from '../../utils/academyUtils';
import {ImageWithFallback} from '../ImageWithFallback';

interface CourseCardProps {
  course: Course;
  variant?: 'home' | 'catalog' | 'editorial';
  onSelect?: (course: Course, triggerEl?: HTMLButtonElement | null) => void;
  className?: string;
}

export const CourseCard: React.FC<CourseCardProps> = ({
  course,
  variant = 'catalog',
  onSelect,
  className = '',
}) => {
  const {state, openCourseDetail} = useKynexa();
  const lang = state.language;
  const isIt = lang === 'it';
  const ac = academyCopy[lang];

  const title = isIt ? course.titleIt : course.titleEn;
  const subtitle = isIt ? course.subtitleIt : course.subtitleEn;
  const alt = isIt ? course.coverAltIt : course.coverAltEn;
  const levelLabel = getCourseLevelLabel(course.level, lang);
  const priceLabel = formatCoursePrice(course.priceCents, lang);
  const isFree = deriveIsFree(course);
  const durationSummary = formatCourseLessonSummary(course, lang);
  const instructor = getInstructorById(
    course.instructorId,
    ACADEMY_INSTRUCTORS
  );

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (onSelect) {
      onSelect(course, e.currentTarget);
      return;
    }
    openCourseDetail(course.slug);
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={`${title} — ${priceLabel} — ${instructor?.name ?? ''}`}
      className={`w-full text-left group cursor-pointer focus-visible:rounded-2xl pb-1 flex flex-col ${className}`}
    >
      <div className="relative aspect-video w-full rounded-2xl overflow-hidden bg-[#E8EBEF] border border-[#D9DEE5] shadow-xs transition-shadow duration-200 group-hover:shadow-md">
        <ImageWithFallback
          src={course.coverImageUrl}
          alt={alt}
          loading="lazy"
          sizes="(max-width: 768px) 84vw, (max-width: 1200px) 46vw, 31vw"
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#171D26]/38 via-transparent to-[#171D26]/24 transition-opacity duration-200 group-hover:opacity-85"
          aria-hidden="true"
        />

        <span className="absolute top-3 left-3 px-2.5 py-1 rounded-[4px] bg-[#171D26]/82 backdrop-blur-[2px] text-[#F8F8F4] text-[11px] font-semibold tracking-wide">
          {levelLabel}
        </span>

        <span
          className="absolute inset-0 flex items-center justify-center pointer-events-none"
          aria-hidden="true"
        >
          <span className="w-11 h-11 rounded-full border border-[#F8F8F4]/90 bg-[#171D26]/50 backdrop-blur-[2px] flex items-center justify-center text-[#F8F8F4] transition-all duration-200 group-hover:scale-105 group-hover:bg-[#FF6B35] group-hover:border-[#FF6B35] group-hover:text-[#171D26]">
            <Play className="w-4 h-4 fill-current ml-0.5" />
          </span>
        </span>
      </div>

      <div className="pt-3.5 space-y-2 flex-1 flex flex-col justify-between">
        <div className="space-y-1.5">
          <h3 className="text-[18px] sm:text-[19px] font-semibold text-[#171D26] leading-snug tracking-[-0.02em] group-hover:text-[#BD431A] transition-colors line-clamp-2">
            {title}
          </h3>
          {variant === 'catalog' && (
            <p className="text-xs text-[#485361] leading-relaxed line-clamp-1">
              {subtitle}
            </p>
          )}
        </div>

        <div className="space-y-2 pt-0.5">
          {instructor && (
            <div className="flex items-center gap-2">
              <ImageWithFallback
                src={instructor.avatarUrl}
                alt={instructor.name}
                loading="lazy"
                sizes="24px"
                className="w-6 h-6 rounded-full object-cover border border-[#D9DEE5] shrink-0"
              />
              <span className="text-xs font-medium text-[#485361] truncate">
                {instructor.name}
              </span>
            </div>
          )}

          <div className="flex items-center justify-between gap-3 pt-1.5 border-t border-[#D9DEE5]">
            <span
              className={`text-sm font-semibold tabular-nums ${
                isFree
                  ? 'px-2 py-0.5 rounded-[4px] bg-[#D5E86C] text-[#171D26]'
                  : 'px-2 py-0.5 rounded-[4px] bg-[#E8EBEF] text-[#171D26]'
              }`}
            >
              {isFree ? ac.card.freeLabel : priceLabel}
            </span>

            <span className="text-xs font-medium text-[#485361] tabular-nums whitespace-nowrap">
              {durationSummary}
            </span>
          </div>
        </div>
      </div>
    </button>
  );
};
