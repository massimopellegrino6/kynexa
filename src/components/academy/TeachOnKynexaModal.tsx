import React, {useEffect, useRef} from 'react';
import {ArrowRight, GraduationCap, ShieldCheck, X} from 'lucide-react';
import {useKynexa} from '../../context/KynexaContext';
import {academyCopy} from '../../i18n/academyTranslations';

interface TeachOnKynexaModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const TeachOnKynexaModal: React.FC<TeachOnKynexaModalProps> = ({
  isOpen,
  onClose,
}) => {
  const {state, navigate} = useKynexa();
  const tm = academyCopy[state.language].teachModal;
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);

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

  return (
    <div
      className="fixed inset-0 z-50 bg-[#211710]/70 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="teach-kynexa-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        className="bg-[#FFFCF7] border border-[#E9DFD2] rounded-t-2xl sm:rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl text-[#241A15] p-6 sm:p-8 space-y-6"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1.5">
            <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[#9E4702]">
              <GraduationCap className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{tm.eyebrow}</span>
            </p>
            <h2
              id="teach-kynexa-title"
              className="text-2xl sm:text-3xl font-extrabold text-[#241A15] tracking-tight"
            >
              {tm.title}
            </h2>
            <p className="text-sm text-[#5C4E44] leading-relaxed">
              {tm.subtitle}
            </p>
          </div>

          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            className="w-11 h-11 rounded-full border border-[#E9DFD2] hover:bg-[#F3EBDD] flex items-center justify-center text-[#241A15] shrink-0 cursor-pointer"
            aria-label={tm.close}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Review Steps */}
        <div className="space-y-3">
          <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#9E4702]">
            {tm.stepsTitle}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {tm.steps.map((step) => (
              <div
                key={step.num}
                className="rounded-xl bg-[#FAF7F1] border border-[#E9DFD2] p-4 space-y-1.5"
              >
                <span className="text-xs font-extrabold text-[#9E4702] tabular-nums">
                  {step.num}
                </span>
                <h3 className="text-sm font-bold text-[#241A15]">
                  {step.title}
                </h3>
                <p className="text-xs text-[#5C4E44] leading-relaxed">
                  {step.desc}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Commercial Principles */}
        <div className="space-y-3">
          <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#9E4702]">
            {tm.modelsTitle}
          </p>
          <div className="space-y-2">
            {tm.models.map((m) => (
              <div
                key={m.title}
                className="rounded-xl bg-[#FAF7F1] border border-[#E9DFD2] px-4 py-3 flex items-start gap-3"
              >
                <ShieldCheck
                  className="w-4 h-4 text-[#9E4702] mt-0.5 shrink-0"
                  aria-hidden="true"
                />
                <div className="space-y-0.5">
                  <p className="text-sm font-bold text-[#241A15]">{m.title}</p>
                  <p className="text-xs text-[#5C4E44] leading-relaxed">
                    {m.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Non-mutating Phase Note */}
        <div className="rounded-xl bg-[#F3EBDD] border border-[#E9DFD2] p-4 space-y-1">
          <p className="text-xs font-bold text-[#241A15]">
            {tm.phaseNoteTitle}
          </p>
          <p className="text-xs text-[#4A3D34] leading-relaxed">
            {tm.phaseNoteBody}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2.5 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-full border border-[#E9DFD2] hover:bg-[#F3EBDD] text-xs font-semibold text-[#241A15] cursor-pointer min-h-[44px]"
          >
            {tm.close}
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              navigate('explore', undefined, {tab: 'trainers'});
            }}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-[#211710] hover:bg-[#3A2B20] text-[#FFFCF7] text-xs font-semibold cursor-pointer min-h-[44px]"
          >
            <span>{tm.exploreTrainersCta}</span>
            <ArrowRight className="w-3.5 h-3.5 text-[#FFB347]" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
};
