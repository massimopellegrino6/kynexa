import React, {useEffect, useRef} from 'react';
import {ArrowRight, Clock, Play, User, X} from 'lucide-react';
import {useKynexa} from '../context/KynexaContext';
import {AcademyCoursePreview} from '../data/homePreviewData';
import {copy} from '../i18n/translations';
import {ImageWithFallback} from './ImageWithFallback';

interface AcademyPreviewModalProps {
  course: AcademyCoursePreview | null;
  onClose: () => void;
}

export const AcademyPreviewModal: React.FC<AcademyPreviewModalProps> = ({
  course,
  onClose,
}) => {
  const {state, navigate} = useKynexa();
  const isIt = state.language === 'it';
  const t = copy[state.language].home.v2.academy;
  const common = copy[state.language].common;
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!course) return;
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
          if (!active || active === first || !dialogRef.current?.contains(active)) {
            e.preventDefault();
            last.focus({preventScroll: true});
          }
        } else {
          if (!active || active === last || !dialogRef.current?.contains(active)) {
            e.preventDefault();
            first.focus({preventScroll: true});
          }
        }
      }
    };

    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [course, onClose]);

  if (!course) return null;

  const title = isIt ? course.titleIt : course.titleEn;
  const price = isIt ? course.priceIt : course.priceEn;
  const duration = isIt ? course.durationIt : course.durationEn;
  const summary = isIt ? course.summaryIt : course.summaryEn;
  const modules = isIt ? course.modulesIt : course.modulesEn;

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
        className="bg-[#FFFCF7] border border-[#E9DFD2] rounded-t-2xl sm:rounded-2xl max-w-xl w-full max-h-[90vh] overflow-y-auto shadow-2xl text-[#241A15]"
      >
        <div className="relative aspect-video overflow-hidden rounded-t-2xl">
          <ImageWithFallback
            src={course.imageUrl}
            alt={isIt ? course.altIt : course.altEn}
            sizes="(max-width: 640px) 100vw, 576px"
            className="w-full h-full object-cover"
          />
          <div
            className="absolute inset-0 bg-gradient-to-t from-[#211710]/75 via-[#211710]/15 to-transparent"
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
              <span>{t.comingSoonBadge}</span>
            </span>
            <span className="text-base font-extrabold text-[#FFFCF7] tabular-nums">
              {price}
            </span>
          </div>
        </div>

        <div className="p-6 sm:p-7 space-y-5">
          <div className="space-y-1.5">
            <h2
              id="academy-modal-title"
              className="text-2xl font-extrabold text-[#241A15] tracking-tight"
            >
              {title}
            </h2>
            <p className="text-sm text-[#5C4E44] leading-relaxed">{summary}</p>
          </div>

          <div className="flex flex-wrap items-center gap-5 text-xs text-[#5C4E44] py-3 border-y border-[#E9DFD2]">
            <span className="inline-flex items-center gap-1.5">
              <User className="w-4 h-4 text-[#9E4702]" aria-hidden="true" />
              <span>
                {t.instructorLabel}:{' '}
                <strong className="text-[#241A15]">{course.instructorName}</strong>
              </span>
            </span>
            <span className="inline-flex items-center gap-1.5 tabular-nums">
              <Clock className="w-4 h-4 text-[#9E4702]" aria-hidden="true" />
              <span>{duration}</span>
            </span>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-[#9E4702]">
              {t.modulesLabel}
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

          <div className="rounded-xl bg-[#F3EBDD] border border-[#E9DFD2] p-4 space-y-1">
            <p className="text-xs font-bold text-[#241A15]">{t.comingSoonTitle}</p>
            <p className="text-xs text-[#4A3D34] leading-relaxed">
              {t.comingSoonBody}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-full border border-[#E9DFD2] hover:bg-[#F3EBDD] text-xs font-semibold text-[#241A15] cursor-pointer min-h-[44px]"
            >
              {common.close}
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                navigate('explore', undefined, {tab: 'all'});
              }}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-[#211710] hover:bg-[#3A2B20] text-[#FFFCF7] text-xs font-semibold cursor-pointer min-h-[44px]"
            >
              <span>{t.goToExplore}</span>
              <ArrowRight className="w-3.5 h-3.5 text-[#FFB347]" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
