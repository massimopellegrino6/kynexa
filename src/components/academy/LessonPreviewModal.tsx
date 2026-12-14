import React, {useEffect, useRef} from 'react';
import {BookOpen, Check, Clock, Target, X} from 'lucide-react';
import {useKynexa} from '../../context/KynexaContext';
import {academyCopy} from '../../i18n/academyTranslations';
import {copy} from '../../i18n/translations';
import {Course, CourseLesson} from '../../types/academy';
import {formatLessonDuration} from '../../utils/academyUtils';
import {ImageWithFallback} from '../ImageWithFallback';

interface LessonPreviewModalProps {
  course: Course;
  lesson: CourseLesson | null;
  onClose: () => void;
}

export const LessonPreviewModal: React.FC<LessonPreviewModalProps> = ({
  course,
  lesson,
  onClose,
}) => {
  const {state} = useKynexa();
  const lang = state.language;
  const isIt = lang === 'it';
  const lp = academyCopy[lang].lessonPreview;
  const cd = academyCopy[lang].courseDetail;
  const common = copy[lang].common;

  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  const isOpen = Boolean(lesson);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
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
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', handleKey);
    };
  }, [isOpen, onClose]);

  if (!lesson) return null;

  const courseTitle = isIt ? course.titleIt : course.titleEn;
  const lessonTitle = isIt ? lesson.titleIt : lesson.titleEn;
  const lessonDesc = isIt ? lesson.descriptionIt : lesson.descriptionEn;
  const previewText = isIt
    ? lesson.previewContentIt || lessonDesc
    : lesson.previewContentEn || lessonDesc;
  const topics = isIt
    ? lesson.previewTopicsIt || []
    : lesson.previewTopicsEn || [];
  const objective = isIt
    ? lesson.previewObjectiveIt
    : lesson.previewObjectiveEn;
  const courseAlt = isIt ? course.coverAltIt : course.coverAltEn;
  const durationLabel = formatLessonDuration(lesson.durationSeconds, lang);

  return (
    <div
      className="fixed inset-0 z-50 bg-[#211710]/75 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="lesson-preview-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        className="bg-[#FFFCF7] border border-[#E9DFD2] rounded-t-2xl sm:rounded-2xl max-w-2xl w-full max-h-[90dvh] overflow-y-auto shadow-2xl text-[#241A15]"
      >
        <div className="relative aspect-[16/8] sm:aspect-[16/7] overflow-hidden rounded-t-2xl bg-[#211710]">
          <ImageWithFallback
            src={course.coverImageUrl}
            alt={courseAlt}
            sizes="(max-width: 640px) 100vw, 672px"
            className="w-full h-full object-cover"
          />
          <div
            className="absolute inset-0 bg-gradient-to-t from-[#211710]/85 via-[#211710]/35 to-transparent"
            aria-hidden="true"
          />
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            className="absolute top-3 right-3 w-11 h-11 rounded-full bg-[#211710]/85 text-[#FFFCF7] hover:bg-[#211710] flex items-center justify-center cursor-pointer"
            aria-label={common.close}
          >
            <X className="w-5 h-5" />
          </button>

          <div className="absolute bottom-3.5 left-5 right-5 flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFB347] text-[#211710] text-xs font-bold">
              <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{lp.eyebrow}</span>
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#211710]/80 text-[#FFFCF7] text-xs font-semibold tabular-nums">
              <Clock className="w-3.5 h-3.5 text-[#FFB347]" aria-hidden="true" />
              <span>
                {cd.lessonTypes[lesson.lessonType]} · {durationLabel}
              </span>
            </span>
          </div>
        </div>

        <div className="p-5 sm:p-7 space-y-5">
          <div className="space-y-1.5">
            <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#9E4702]">
              {lp.courseContextLabel}: {courseTitle}
            </p>
            <h2
              id="lesson-preview-title"
              className="text-xl sm:text-2xl font-extrabold text-[#241A15] tracking-tight leading-snug"
            >
              {lessonTitle}
            </h2>
          </div>

          <p className="text-sm sm:text-[15px] text-[#3A2B20] leading-relaxed">
            {previewText}
          </p>

          {topics.length > 0 && (
            <div className="rounded-2xl bg-[#FAF7F1] border border-[#E9DFD2] p-4 sm:p-5 space-y-2.5">
              <p className="text-xs font-bold uppercase tracking-wider text-[#9E4702]">
                {lp.topicsLabel}
              </p>
              <ul className="space-y-2 text-sm text-[#241A15]">
                {topics.map((topic) => (
                  <li key={topic} className="flex items-start gap-2.5">
                    <Check
                      className="w-4 h-4 text-[#9E4702] mt-0.5 shrink-0"
                      aria-hidden="true"
                    />
                    <span>{topic}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {objective && (
            <div className="rounded-2xl bg-[#F3EBDD]/75 border border-[#E9DFD2] p-4 flex items-start gap-3">
              <Target
                className="w-4 h-4 text-[#9E4702] mt-0.5 shrink-0"
                aria-hidden="true"
              />
              <div className="space-y-0.5">
                <p className="text-xs font-bold text-[#241A15]">
                  {lp.objectiveLabel}
                </p>
                <p className="text-xs sm:text-sm text-[#4A3D34] leading-relaxed">
                  {objective}
                </p>
              </div>
            </div>
          )}

          <p className="text-xs text-[#5C4E44] leading-relaxed border-t border-[#E9DFD2] pt-3">
            {lp.demoBoundaryNote}
          </p>

          <div className="flex justify-end pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-2.5 rounded-full bg-[#211710] hover:bg-[#3A2B20] text-[#FFFCF7] text-xs font-bold cursor-pointer min-h-[44px]"
            >
              {lp.close}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
