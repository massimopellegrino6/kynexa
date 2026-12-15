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
      className="fixed inset-0 z-50 bg-[#0C1017]/75 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="lesson-preview-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        className="bg-[#FFFFFF] border border-[#D9DEE5] rounded-t-2xl sm:rounded-2xl max-w-2xl w-full max-h-[90dvh] overflow-y-auto shadow-2xl text-[#171D26]"
      >
        <div className="relative aspect-[16/8] sm:aspect-[16/7] overflow-hidden rounded-t-2xl bg-[#171D26]">
          <ImageWithFallback
            src={course.coverImageUrl}
            alt={courseAlt}
            sizes="(max-width: 640px) 100vw, 672px"
            className="w-full h-full object-cover"
          />
          <div
            className="absolute inset-0 bg-gradient-to-t from-[#171D26]/85 via-[#171D26]/35 to-transparent"
            aria-hidden="true"
          />
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            className="absolute top-3 right-3 w-11 h-11 rounded-full bg-[#171D26]/85 text-[#F8F8F4] hover:bg-[#171D26] flex items-center justify-center cursor-pointer"
            aria-label={common.close}
          >
            <X className="w-5 h-5" />
          </button>

          <div className="absolute bottom-3.5 left-5 right-5 flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-[4px] bg-[#D5E86C] text-[#171D26] text-xs font-semibold">
              <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{lp.eyebrow}</span>
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-[4px] bg-[#171D26]/85 text-[#F8F8F4] text-xs font-semibold tabular-nums">
              <Clock className="w-3.5 h-3.5 text-[#FF6B35]" aria-hidden="true" />
              <span>
                {cd.lessonTypes[lesson.lessonType]} · {durationLabel}
              </span>
            </span>
          </div>
        </div>

        <div className="p-5 sm:p-7 space-y-5">
          <div className="space-y-1.5">
            <p className="kynexa-eyebrow text-[#BD431A]">
              {lp.courseContextLabel}: {courseTitle}
            </p>
            <h2
              id="lesson-preview-title"
              className="text-xl sm:text-2xl font-bold text-[#171D26] tracking-tight leading-snug"
            >
              {lessonTitle}
            </h2>
          </div>

          <p className="text-sm sm:text-[15px] text-[#343D49] leading-relaxed">
            {previewText}
          </p>

          {topics.length > 0 && (
            <div className="rounded-2xl bg-[#F8F8F4] border border-[#D9DEE5] p-4 sm:p-5 space-y-2.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#BD431A]">
                {lp.topicsLabel}
              </p>
              <ul className="space-y-2 text-sm text-[#171D26]">
                {topics.map((topic) => (
                  <li key={topic} className="flex items-start gap-2.5">
                    <Check
                      className="w-4 h-4 text-[#BD431A] mt-0.5 shrink-0"
                      aria-hidden="true"
                    />
                    <span>{topic}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {objective && (
            <div className="rounded-2xl bg-[#E8EBEF] border border-[#D9DEE5] p-4 flex items-start gap-3">
              <Target
                className="w-4 h-4 text-[#963818] mt-0.5 shrink-0"
                aria-hidden="true"
              />
              <div className="space-y-0.5">
                <p className="text-xs font-semibold text-[#171D26]">
                  {lp.objectiveLabel}
                </p>
                <p className="text-xs sm:text-sm text-[#343D49] leading-relaxed">
                  {objective}
                </p>
              </div>
            </div>
          )}

          <p className="text-xs text-[#626D7B] leading-relaxed border-t border-[#D9DEE5] pt-3">
            {lp.demoBoundaryNote}
          </p>

          <div className="flex justify-end pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-2.5 rounded-[12px] bg-[#171D26] hover:bg-[#252D38] text-[#F8F8F4] text-xs font-semibold cursor-pointer min-h-[44px]"
            >
              {lp.close}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
