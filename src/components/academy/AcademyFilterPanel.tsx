import React, {useEffect, useMemo, useRef, useState} from 'react';
import {Check, RotateCcw, X} from 'lucide-react';
import {useKynexa} from '../../context/KynexaContext';
import {ACADEMY_CATEGORIES, ACADEMY_INSTRUCTORS} from '../../data/academyData';
import {academyCopy} from '../../i18n/academyTranslations';
import {
  AcademyCatalogFilters,
  AcademyCategoryId,
  AcademyDurationFilter,
  AcademyPriceFilter,
  CourseLevel,
} from '../../types/academy';
import {
  countInstructorPublishedCourses,
  DEFAULT_ACADEMY_FILTERS,
  filterAndSortCourses,
  getApprovedInstructors,
  getCourseLevelLabel,
} from '../../utils/academyUtils';

interface AcademyFilterPanelProps {
  isOpen: boolean;
  filters: AcademyCatalogFilters;
  onApply: (next: AcademyCatalogFilters) => void;
  onClose: () => void;
}

const LEVELS: CourseLevel[] = ['beginner', 'intermediate', 'advanced'];
const PRICE_BUCKETS: AcademyPriceFilter[] = [
  'free',
  'paid',
  'under_30',
  '30_to_60',
  '60_to_100',
  'over_100',
];
const DURATION_BUCKETS: AcademyDurationFilter[] = [
  'under_60',
  '60_to_180',
  '180_to_360',
  'over_360',
];
const AUDIO_LANGS: Array<'IT' | 'EN'> = ['IT', 'EN'];

function toggleInArray<T>(list: T[], item: T): T[] {
  return list.includes(item)
    ? list.filter((entry) => entry !== item)
    : [...list, item];
}

export const AcademyFilterPanel: React.FC<AcademyFilterPanelProps> = ({
  isOpen,
  filters,
  onApply,
  onClose,
}) => {
  const {state} = useKynexa();
  const lang = state.language;
  const isIt = lang === 'it';
  const fp = academyCopy[lang].filterPanel;
  const [draft, setDraft] = useState<AcademyCatalogFilters>(filters);

  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      setDraft(filters);
    }
  }, [isOpen, filters]);

  useEffect(() => {
    if (!isOpen) return;
    closeBtnRef.current?.focus({preventScroll: true});

    const getFocusable = (): HTMLElement[] => {
      if (!panelRef.current) return [];
      const selector = [
        'a[href]',
        'button:not([disabled])',
        'input:not([disabled])',
        'select:not([disabled])',
        'textarea:not([disabled])',
        '[tabindex]:not([tabindex="-1"])',
      ].join(', ');
      return Array.from(
        panelRef.current.querySelectorAll<HTMLElement>(selector)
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
            !panelRef.current?.contains(active)
          ) {
            e.preventDefault();
            last.focus({preventScroll: true});
          }
        } else {
          if (
            !active ||
            active === last ||
            !panelRef.current?.contains(active)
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

  const approvedInstructors = useMemo(
    () =>
      getApprovedInstructors(ACADEMY_INSTRUCTORS).filter(
        (inst) => countInstructorPublishedCourses(inst.id) > 0
      ),
    []
  );

  const liveMatchCount = useMemo(
    () => filterAndSortCourses(draft, lang).length,
    [draft, lang]
  );

  if (!isOpen) return null;

  const chipClass = (active: boolean) =>
    `inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold border transition-colors cursor-pointer min-h-[40px] ${
      active
        ? 'bg-[#FFB347] border-[#FFB347] text-[#211710] font-bold'
        : 'bg-[#FFFCF7] border-[#E9DFD2] text-[#241A15] hover:border-[#9E4702]'
    }`;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#211710]/60 backdrop-blur-xs flex items-end sm:items-stretch sm:justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="academy-filter-panel-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        className="w-full sm:w-[440px] max-h-[88dvh] sm:max-h-none sm:h-full bg-[#FAF7F1] text-[#241A15] rounded-t-3xl sm:rounded-none sm:rounded-l-3xl border-t sm:border-l border-[#E9DFD2] shadow-2xl flex flex-col"
      >
        {/* Sticky Panel Header */}
        <div className="px-6 py-4 border-b border-[#E9DFD2] flex items-center justify-between gap-3 shrink-0">
          <h2
            id="academy-filter-panel-title"
            className="text-lg font-extrabold text-[#241A15]"
          >
            {fp.title}
          </h2>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            className="w-11 h-11 rounded-full border border-[#E9DFD2] bg-[#FFFCF7] hover:bg-[#F3EBDD] flex items-center justify-center text-[#241A15] cursor-pointer"
            aria-label={isIt ? 'Chiudi pannello filtri' : 'Close filter panel'}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Filter Sections */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {/* Categories */}
          <fieldset className="space-y-2.5">
            <legend className="text-xs font-bold uppercase tracking-[0.12em] text-[#9E4702]">
              {fp.categoriesTitle}
            </legend>
            <div className="flex flex-wrap gap-2">
              {ACADEMY_CATEGORIES.map((cat) => {
                const active = draft.categories.includes(cat.id);
                return (
                  <button
                    key={cat.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        categories: toggleInArray<AcademyCategoryId>(
                          prev.categories,
                          cat.id
                        ),
                      }))
                    }
                    className={chipClass(active)}
                  >
                    {active && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
                    <span>{isIt ? cat.nameIt : cat.nameEn}</span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          {/* Level */}
          <fieldset className="space-y-2.5">
            <legend className="text-xs font-bold uppercase tracking-[0.12em] text-[#9E4702]">
              {fp.levelTitle}
            </legend>
            <div className="flex flex-wrap gap-2">
              {LEVELS.map((lvl) => {
                const active = draft.levels.includes(lvl);
                return (
                  <button
                    key={lvl}
                    type="button"
                    aria-pressed={active}
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        levels: toggleInArray<CourseLevel>(prev.levels, lvl),
                      }))
                    }
                    className={chipClass(active)}
                  >
                    {active && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
                    <span>{getCourseLevelLabel(lvl, lang)}</span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          {/* Price */}
          <fieldset className="space-y-2.5">
            <legend className="text-xs font-bold uppercase tracking-[0.12em] text-[#9E4702]">
              {fp.priceTitle}
            </legend>
            <div className="flex flex-wrap gap-2">
              {PRICE_BUCKETS.map((bucket) => {
                const active = draft.priceRanges.includes(bucket);
                return (
                  <button
                    key={bucket}
                    type="button"
                    aria-pressed={active}
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        priceRanges: toggleInArray<AcademyPriceFilter>(
                          prev.priceRanges,
                          bucket
                        ),
                      }))
                    }
                    className={chipClass(active)}
                  >
                    {active && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
                    <span>{fp.priceOptions[bucket]}</span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          {/* Duration */}
          <fieldset className="space-y-2.5">
            <legend className="text-xs font-bold uppercase tracking-[0.12em] text-[#9E4702]">
              {fp.durationTitle}
            </legend>
            <div className="flex flex-wrap gap-2">
              {DURATION_BUCKETS.map((bucket) => {
                const active = draft.durationRanges.includes(bucket);
                return (
                  <button
                    key={bucket}
                    type="button"
                    aria-pressed={active}
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        durationRanges: toggleInArray<AcademyDurationFilter>(
                          prev.durationRanges,
                          bucket
                        ),
                      }))
                    }
                    className={chipClass(active)}
                  >
                    {active && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
                    <span>{fp.durationOptions[bucket]}</span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          {/* Audio Language */}
          <fieldset className="space-y-2.5">
            <legend className="text-xs font-bold uppercase tracking-[0.12em] text-[#9E4702]">
              {fp.languageTitle}
            </legend>
            <div className="flex flex-wrap gap-2">
              {AUDIO_LANGS.map((code) => {
                const active = draft.languages.includes(code);
                return (
                  <button
                    key={code}
                    type="button"
                    aria-pressed={active}
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        languages: toggleInArray<'IT' | 'EN'>(
                          prev.languages,
                          code
                        ),
                      }))
                    }
                    className={chipClass(active)}
                  >
                    {active && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
                    <span>{fp.languageOptions[code]}</span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          {/* Dynamic Approved Instructors */}
          <fieldset className="space-y-2.5 pb-2">
            <legend className="text-xs font-bold uppercase tracking-[0.12em] text-[#9E4702]">
              {fp.instructorTitle}
            </legend>
            <div className="flex flex-wrap gap-2">
              {approvedInstructors.map((inst) => {
                const active = draft.instructorIds.includes(inst.id);
                const count = countInstructorPublishedCourses(inst.id);
                return (
                  <button
                    key={inst.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        instructorIds: toggleInArray<string>(
                          prev.instructorIds,
                          inst.id
                        ),
                      }))
                    }
                    className={chipClass(active)}
                  >
                    {active && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
                    <span>
                      {inst.name} ({count})
                    </span>
                  </button>
                );
              })}
            </div>
          </fieldset>
        </div>

        {/* Sticky Panel Footer */}
        <div className="px-6 py-4 border-t border-[#E9DFD2] bg-[#FFFCF7] flex items-center justify-between gap-3 shrink-0 pb-[calc(1rem+env(safe-area-inset-bottom))]">
          <button
            type="button"
            onClick={() =>
              setDraft({
                ...DEFAULT_ACADEMY_FILTERS,
                query: draft.query,
                sortBy: draft.sortBy,
              })
            }
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-[#E9DFD2] hover:bg-[#F3EBDD] text-xs font-semibold text-[#241A15] cursor-pointer min-h-[44px]"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{fp.clearFilters}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onApply(draft);
              onClose();
            }}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-[#211710] hover:bg-[#3A2B20] text-[#FFFCF7] text-xs font-bold cursor-pointer min-h-[44px] tabular-nums"
          >
            <span>
              {fp.showResultsPrefix} {liveMatchCount}{' '}
              {liveMatchCount === 1
                ? fp.showResultsSingular
                : fp.showResultsPlural}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
