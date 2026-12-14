import React, {useEffect, useRef} from 'react';
import {ArrowRight, BookOpen, Compass, Info, X} from 'lucide-react';
import {useKynexa} from '../../context/KynexaContext';
import {academyCopy} from '../../i18n/academyTranslations';
import {copy} from '../../i18n/translations';
import {AcademyInstructor, Course} from '../../types/academy';
import {deriveIsFree, formatCoursePrice} from '../../utils/academyUtils';
import {ImageWithFallback} from '../ImageWithFallback';

interface CourseEnrollmentNoticeModalProps {
  course: Course;
  instructor?: AcademyInstructor;
  isOpen: boolean;
  onClose: () => void;
  onOpenPreviewLesson?: () => void;
}

export const CourseEnrollmentNoticeModal: React.FC<
  CourseEnrollmentNoticeModalProps
> = ({course, instructor, isOpen, onClose, onOpenPreviewLesson}) => {
  const {state, navigate} = useKynexa();
  const lang = state.language;
  const isIt = lang === 'it';
  const en = academyCopy[lang].enrollmentNotice;
  const common = copy[lang].common;

  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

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

  if (!isOpen) return null;

  const title = isIt ? course.titleIt : course.titleEn;
  const alt = isIt ? course.coverAltIt : course.coverAltEn;
  const priceLabel = formatCoursePrice(course.priceCents, lang);
  const isFree = deriveIsFree(course);

  return (
    <div
      className="fixed inset-0 z-50 bg-[#211710]/75 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="enrollment-notice-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        className="bg-[#FFFCF7] border border-[#E9DFD2] rounded-t-2xl sm:rounded-2xl max-w-lg w-full max-h-[90dvh] overflow-y-auto shadow-2xl text-[#241A15]"
      >
        <div className="p-5 sm:p-6 space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#9E4702] inline-flex items-center gap-1.5">
                <Info className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{en.eyebrow}</span>
              </p>
              <h2
                id="enrollment-notice-title"
                className="text-xl font-extrabold text-[#241A15] leading-snug"
              >
                {en.title}
              </h2>
            </div>

            <button
              ref={closeBtnRef}
              type="button"
              onClick={onClose}
              className="w-10 h-10 rounded-full hover:bg-[#F3EBDD] text-[#5C4E44] hover:text-[#241A15] flex items-center justify-center shrink-0 cursor-pointer"
              aria-label={common.close}
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="rounded-2xl bg-[#FAF7F1] border border-[#E9DFD2] p-3.5 flex items-center gap-3.5">
            <ImageWithFallback
              src={course.coverImageUrl}
              alt={alt}
              sizes="88px"
              className="w-22 h-14 rounded-xl object-cover shrink-0 border border-[#E9DFD2]"
            />
            <div className="min-w-0 space-y-0.5">
              <p className="text-sm font-bold text-[#241A15] line-clamp-2 leading-snug">
                {title}
              </p>
              <p className="text-xs text-[#5C4E44]">
                {instructor ? `${en.instructorLabel}: ${instructor.name} · ` : ''}
                <strong className="text-[#9E4702] tabular-nums">
                  {priceLabel}
                </strong>
              </p>
            </div>
          </div>

          <p className="text-sm text-[#4A3D34] leading-relaxed">
            {isFree ? en.freeBody : en.body}
          </p>

          <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center justify-end gap-2.5 pt-1">
            {onOpenPreviewLesson && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenPreviewLesson();
                }}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full border border-[#E9DFD2] hover:border-[#9E4702] hover:text-[#9E4702] text-xs font-semibold text-[#241A15] cursor-pointer min-h-[44px]"
              >
                <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{en.previewLessonAction}</span>
              </button>
            )}

            {course.linkedTerritorialDiscipline && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  navigate('explore', undefined, {
                    discipline: course.linkedTerritorialDiscipline,
                    tab: 'all',
                  });
                }}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full border border-[#E9DFD2] hover:border-[#9E4702] hover:text-[#9E4702] text-xs font-semibold text-[#241A15] cursor-pointer min-h-[44px]"
              >
                <Compass className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{en.exploreFieldAction}</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-full bg-[#211710] hover:bg-[#3A2B20] text-[#FFFCF7] text-xs font-bold cursor-pointer min-h-[44px]"
            >
              {en.close}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
