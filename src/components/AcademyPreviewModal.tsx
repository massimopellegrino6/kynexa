import React, {useEffect, useRef} from 'react';
import {
  ArrowRight,
  BookOpen,
  Check,
  Clock,
  Globe,
  Layers,
  Play,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import {useKynexa} from '../context/KynexaContext';
import {ACADEMY_CATEGORIES, ACADEMY_INSTRUCTORS} from '../data/academyData';
import {AcademyCoursePreview} from '../data/homePreviewData';
import {academyCopy} from '../i18n/academyTranslations';
import {copy} from '../i18n/translations';
import {AcademyOriginal, Course} from '../types/academy';
import {
  formatCourseLessonSummary,
  formatCoursePrice,
  getCategoryById,
  getCourseLevelLabel,
  getInstructorById,
} from '../utils/academyUtils';
import {ImageWithFallback} from './ImageWithFallback';

interface AcademyPreviewModalProps {
  course: Course | AcademyCoursePreview | null;
  original?: AcademyOriginal | null;
  onClose: () => void;
  onFilterByInstructor?: (instructorId: string) => void;
}

const isFullCourse = (
  item: Course | AcademyCoursePreview
): item is Course => 'priceCents' in item;

export const AcademyPreviewModal: React.FC<AcademyPreviewModalProps> = ({
  course,
  original = null,
  onClose,
  onFilterByInstructor,
}) => {
  const {state, nav, navigate} = useKynexa();
  const lang = state.language;
  const isIt = lang === 'it';
  const ac = academyCopy[lang].previewModal;
  const common = copy[lang].common;
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);

  const isOpen = Boolean(course || original);

  useEffect(() => {
    if (!isOpen) return;
    closeBtnRef.current?.focus({preventScroll: true});

    const getFocusable = (): HTMLElement[] => {
      if (!dialogRef.current) return [];
      const selector = [
        'a[href]',
        'button:not([disabled])',
        'input:not([disabled])',
        'select:not([disabled])',
        'textarea:not([disabled])',
        '[tabindex]:not([tabindex="-1"])',
      ].join(', ');
      return Array.from(
        dialogRef.current.querySelectorAll<HTMLElement>(selector)
      );
    };

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key === 'Tab') {
        const focusables = getFocusable();
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = document.activeElement as HTMLElement | null;

        if (e.shiftKey) {
          if (
            !active ||
            active === first ||
            !dialogRef.current?.contains(active)
          ) {
            e.preventDefault();
            last.focus({preventScroll: true});
          }
        } else {
          if (
            !active ||
            active === last ||
            !dialogRef.current?.contains(active)
          ) {
            e.preventDefault();
            first.focus({preventScroll: true});
          }
        }
      }
    };

    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  // 1. Kynexa Original Editorial Synopsis Mode (Coming Soon — no price, no buy CTA, no fake player)
  if (original) {
    const title = isIt ? original.titleIt : original.titleEn;
    const subtitle = isIt ? original.subtitleIt : original.subtitleEn;
    const synopsis = isIt ? original.synopsisIt : original.synopsisEn;
    const thematic = isIt
      ? original.thematicFocusIt
      : original.thematicFocusEn;
    const alt = isIt ? original.coverAltIt : original.coverAltEn;
    const instructor = getInstructorById(
      original.featuredInstructorId,
      ACADEMY_INSTRUCTORS
    );
    const category = getCategoryById(original.categoryId, ACADEMY_CATEGORIES);

    return (
      <div
        className="fixed inset-0 z-50 bg-[#211710]/75 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="academy-modal-title"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <div
          ref={dialogRef}
          className="bg-[#211710] border border-[#FFB347]/25 rounded-t-2xl sm:rounded-2xl max-w-xl w-full max-h-[90vh] overflow-y-auto shadow-2xl text-[#FFFCF7]"
        >
          <div className="relative aspect-video overflow-hidden rounded-t-2xl">
            <ImageWithFallback
              src={original.coverImageUrl}
              alt={alt}
              sizes="(max-width: 640px) 100vw, 576px"
              className="w-full h-full object-cover"
            />
            <div
              className="absolute inset-0 bg-gradient-to-t from-[#211710] via-[#211710]/25 to-transparent"
              aria-hidden="true"
            />
            <button
              ref={closeBtnRef}
              type="button"
              onClick={onClose}
              className="absolute top-3 right-3 w-11 h-11 rounded-full bg-[#160E09]/85 text-[#FFFCF7] hover:bg-[#160E09] flex items-center justify-center cursor-pointer"
              aria-label={common.close}
            >
              <X className="w-5 h-5" />
            </button>
            <div className="absolute bottom-4 left-5 right-5 flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFB347] text-[#211710] text-xs font-bold">
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{ac.originalBadge}</span>
              </span>
              {category && (
                <span className="text-xs font-medium text-[#EAE0D3]">
                  {isIt ? category.nameIt : category.nameEn}
                </span>
              )}
            </div>
          </div>

          <div className="p-6 sm:p-7 space-y-5">
            <div className="space-y-2">
              <h2
                id="academy-modal-title"
                className="text-2xl font-extrabold text-[#FFFCF7] tracking-tight"
              >
                {title}
              </h2>
              <p className="text-sm font-medium text-[#FFB347]">{subtitle}</p>
              <p className="text-sm text-[#EAE0D3] leading-relaxed pt-1">
                {synopsis}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-5 text-xs text-[#DDD1C2] py-3 border-y border-[#FFB347]/15">
              {instructor && (
                <span className="inline-flex items-center gap-2">
                  <User className="w-4 h-4 text-[#FFB347]" aria-hidden="true" />
                  <span>
                    {ac.instructorLabel}:{' '}
                    <strong className="text-[#FFFCF7]">
                      {instructor.name}
                    </strong>
                  </span>
                </span>
              )}
              <span className="inline-flex items-center gap-2">
                <BookOpen
                  className="w-4 h-4 text-[#FFB347]"
                  aria-hidden="true"
                />
                <span>
                  {ac.thematicFocusLabel}:{' '}
                  <strong className="text-[#FFFCF7]">{thematic}</strong>
                </span>
              </span>
            </div>

            <div className="rounded-xl bg-[#2E2118] border border-[#FFB347]/20 p-4 space-y-1">
              <p className="text-xs font-bold text-[#FFB347]">
                {ac.originalPhaseTitle}
              </p>
              <p className="text-xs text-[#DDD1C2] leading-relaxed">
                {ac.originalPhaseBody}
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 rounded-full border border-[#FFB347]/35 hover:bg-[#2E2118] text-xs font-semibold text-[#FFFCF7] cursor-pointer min-h-[44px]"
              >
                {ac.close}
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  navigate('explore', undefined, {
                    discipline: original.discipline,
                    tab: 'all',
                  });
                }}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-[#FFB347] hover:bg-[#FFC266] text-[#211710] text-xs font-bold cursor-pointer min-h-[44px]"
              >
                <span>{ac.goToExplore}</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 2. Published Course Preview Mode (supports both AcademyCoursePreview from Home and full Course)
  if (!course) return null;
  const resolvedCourse: Course = isFullCourse(course)
    ? course
    : course.courseRef;

  const title = isIt ? resolvedCourse.titleIt : resolvedCourse.titleEn;
  const summary = isIt
    ? resolvedCourse.shortDescriptionIt
    : resolvedCourse.shortDescriptionEn;
  const price = formatCoursePrice(resolvedCourse.priceCents, lang);
  const duration = formatCourseLessonSummary(resolvedCourse, lang);
  const levelLabel = getCourseLevelLabel(resolvedCourse.level, lang);
  const modules = isIt ? resolvedCourse.modulesIt : resolvedCourse.modulesEn;
  const objectives = isIt
    ? resolvedCourse.objectivesIt
    : resolvedCourse.objectivesEn;
  const targetAudience = isIt
    ? resolvedCourse.targetAudienceIt
    : resolvedCourse.targetAudienceEn;
  const alt = isIt ? resolvedCourse.coverAltIt : resolvedCourse.coverAltEn;
  const instructor = getInstructorById(
    resolvedCourse.instructorId,
    ACADEMY_INSTRUCTORS
  );
  const category = getCategoryById(
    resolvedCourse.categoryId,
    ACADEMY_CATEGORIES
  );

  return (
    <div
      className="fixed inset-0 z-50 bg-[#211710]/70 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="academy-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        className="bg-[#FFFCF7] border border-[#E9DFD2] rounded-t-2xl sm:rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl text-[#241A15]"
      >
        <div className="relative aspect-video overflow-hidden rounded-t-2xl">
          <ImageWithFallback
            src={resolvedCourse.coverImageUrl}
            alt={alt}
            sizes="(max-width: 640px) 100vw, 672px"
            className="w-full h-full object-cover"
          />
          <div
            className="absolute inset-0 bg-gradient-to-t from-[#211710]/80 via-[#211710]/15 to-transparent"
            aria-hidden="true"
          />
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            className="absolute top-3 right-3 w-11 h-11 rounded-full bg-[#211710]/80 text-[#FFFCF7] hover:bg-[#211710] flex items-center justify-center cursor-pointer"
            aria-label={common.close}
          >
            <X className="w-5 h-5" />
          </button>
          <div className="absolute bottom-4 left-5 right-5 flex items-end justify-between gap-4">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFB347] text-[#211710] text-xs font-bold">
              <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
              <span>{ac.phaseBadge}</span>
            </span>
            <span className="text-lg font-extrabold text-[#FFFCF7] tabular-nums">
              {price}
            </span>
          </div>
        </div>

        <div className="p-6 sm:p-7 space-y-5">
          <div className="space-y-1.5">
            {category && (
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#9E4702]">
                {isIt ? category.nameIt : category.nameEn} · {levelLabel}
              </p>
            )}
            <h2
              id="academy-modal-title"
              className="text-2xl font-extrabold text-[#241A15] tracking-tight"
            >
              {title}
            </h2>
            <p className="text-sm text-[#5C4E44] leading-relaxed">{summary}</p>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#5C4E44] py-3 border-y border-[#E9DFD2]">
            {instructor && (
              <span className="inline-flex items-center gap-2">
                <ImageWithFallback
                  src={instructor.avatarUrl}
                  alt={instructor.name}
                  sizes="24px"
                  className="w-6 h-6 rounded-full object-cover border border-[#E9DFD2]"
                />
                <span>
                  {ac.instructorLabel}:{' '}
                  <strong className="text-[#241A15]">{instructor.name}</strong>
                </span>
              </span>
            )}
            <span className="inline-flex items-center gap-1.5 tabular-nums">
              <Clock className="w-4 h-4 text-[#9E4702]" aria-hidden="true" />
              <span>{duration}</span>
            </span>
            <span className="inline-flex items-center gap-1.5 tabular-nums">
              <Layers className="w-4 h-4 text-[#9E4702]" aria-hidden="true" />
              <span>
                {resolvedCourse.modulesCount}{' '}
                {isIt ? 'moduli' : 'modules'}
              </span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Globe className="w-4 h-4 text-[#9E4702]" aria-hidden="true" />
              <span>
                {ac.languagesLabel}:{' '}
                <strong className="text-[#241A15]">
                  {resolvedCourse.audioLanguage}
                </strong>{' '}
                · {ac.subtitlesLabel}:{' '}
                {resolvedCourse.subtitleLanguages.join(', ')}
              </span>
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-[#9E4702]">
                {ac.modulesLabel}
              </p>
              <ul className="space-y-1.5 text-sm text-[#241A15]">
                {modules.map((mod) => (
                  <li key={mod} className="flex items-start gap-2.5">
                    <span
                      className="w-1.5 h-1.5 rounded-full bg-[#9E4702] mt-2 shrink-0"
                      aria-hidden="true"
                    />
                    <span>{mod}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-[#9E4702]">
                {ac.objectivesLabel}
              </p>
              <ul className="space-y-1.5 text-sm text-[#241A15]">
                {objectives.map((obj) => (
                  <li key={obj} className="flex items-start gap-2">
                    <Check
                      className="w-4 h-4 text-[#9E4702] mt-0.5 shrink-0"
                      aria-hidden="true"
                    />
                    <span>{obj}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="text-xs text-[#5C4E44]">
            <strong className="text-[#241A15]">{ac.audienceLabel}:</strong>{' '}
            {targetAudience}
          </div>

          <div className="rounded-xl bg-[#F3EBDD] border border-[#E9DFD2] p-4 space-y-1">
            <p className="text-xs font-bold text-[#241A15]">{ac.phaseTitle}</p>
            <p className="text-xs text-[#4A3D34] leading-relaxed">
              {ac.phaseBody}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-full border border-[#E9DFD2] hover:bg-[#F3EBDD] text-xs font-semibold text-[#241A15] cursor-pointer min-h-[44px]"
            >
              {ac.close}
            </button>

            {onFilterByInstructor && instructor && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onFilterByInstructor(instructor.id);
                }}
                className="px-5 py-2.5 rounded-full border border-[#241A15]/25 hover:border-[#9E4702] hover:text-[#9E4702] text-xs font-semibold text-[#241A15] cursor-pointer min-h-[44px]"
              >
                {ac.openInstructorCourses}
              </button>
            )}

            {nav.route !== 'academy' ? (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  navigate('academy');
                }}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-[#211710] hover:bg-[#3A2B20] text-[#FFFCF7] text-xs font-semibold cursor-pointer min-h-[44px]"
              >
                <span>{ac.goToAcademy}</span>
                <ArrowRight
                  className="w-3.5 h-3.5 text-[#FFB347]"
                  aria-hidden="true"
                />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  navigate('explore', undefined, {
                    discipline: resolvedCourse.linkedTerritorialDiscipline || '',
                    tab: 'all',
                  });
                }}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-[#211710] hover:bg-[#3A2B20] text-[#FFFCF7] text-xs font-semibold cursor-pointer min-h-[44px]"
              >
                <span>{ac.goToExplore}</span>
                <ArrowRight
                  className="w-3.5 h-3.5 text-[#FFB347]"
                  aria-hidden="true"
                />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
