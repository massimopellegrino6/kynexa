import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  ArrowRight,
  Compass,
  GraduationCap,
  MapPin,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import {AcademyPreviewModal} from '../components/AcademyPreviewModal';
import {AcademyFilterPanel} from '../components/academy/AcademyFilterPanel';
import {CourseCard} from '../components/academy/CourseCard';
import {TeachOnKynexaModal} from '../components/academy/TeachOnKynexaModal';
import {ImageWithFallback} from '../components/ImageWithFallback';
import {SectionHeading} from '../components/SectionHeading';
import {TopographicPattern} from '../components/TopographicPattern';
import {useKynexa} from '../context/KynexaContext';
import {
  ACADEMY_CATEGORIES,
  ACADEMY_IMAGES,
  ACADEMY_INSTRUCTORS,
  ACADEMY_ORIGINALS,
} from '../data/academyData';
import {academyCopy} from '../i18n/academyTranslations';
import {
  AcademyCatalogFilters,
  AcademyCategoryId,
  AcademyOriginal,
  AcademySortOption,
  Course,
} from '../types/academy';
import {
  countActiveAcademyFilters,
  countInstructorPublishedCourses,
  DEFAULT_ACADEMY_FILTERS,
  detectAcademyPriceConflict,
  filterAndSortCourses,
  getApprovedInstructors,
  getCategoryById,
  getCourseLevelLabel,
  getDiscoverySectionsData,
  getInstructorById,
  getPublishedOriginals,
  isAcademyCatalogModeActive,
} from '../utils/academyUtils';

const CATALOG_PAGE_SIZE = 9;
const FIELD_DISCIPLINE_SHORTCUTS = [
  'Mantrailing',
  'Nosework',
  'Urban Dog',
  'Obedience',
  'Puppy Class',
];

export const AcademyPage: React.FC = () => {
  const {
    state,
    academyViewState,
    setAcademyViewState,
    pendingAcademyScrollRestore,
    clearPendingAcademyScrollRestore,
    navigate,
    openCourseDetail,
  } = useKynexa();
  const lang = state.language;
  const isIt = lang === 'it';
  const ac = academyCopy[lang];

  const {filters, forceCatalogMode, visibleCount} = academyViewState;

  const [filterPanelOpen, setFilterPanelOpen] = useState<boolean>(false);
  const [teachModalOpen, setTeachModalOpen] = useState<boolean>(false);
  const [selectedOriginal, setSelectedOriginal] =
    useState<AcademyOriginal | null>(null);

  const catalogAnchorRef = useRef<HTMLDivElement | null>(null);
  const lastModalTriggerRef = useRef<HTMLElement | null>(null);
  const filterButtonRef = useRef<HTMLButtonElement | null>(null);
  const teachButtonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (pendingAcademyScrollRestore === null) return;
    const targetY = pendingAcademyScrollRestore;
    let raf2 = 0;
    const raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => {
        window.scrollTo({top: targetY, behavior: 'auto'});
        clearPendingAcademyScrollRestore();
      });
    });
    return () => {
      window.cancelAnimationFrame(raf1);
      if (raf2) window.cancelAnimationFrame(raf2);
    };
  }, [pendingAcademyScrollRestore, clearPendingAcademyScrollRestore]);

  const setFilters = (
    updater:
      | AcademyCatalogFilters
      | ((prev: AcademyCatalogFilters) => AcademyCatalogFilters)
  ) => {
    setAcademyViewState((prev) => ({
      ...prev,
      filters:
        typeof updater === 'function' ? updater(prev.filters) : updater,
    }));
  };

  const setForceCatalogMode = (value: boolean) => {
    setAcademyViewState((prev) => ({...prev, forceCatalogMode: value}));
  };

  const setVisibleCount = (
    updater: number | ((prev: number) => number)
  ) => {
    setAcademyViewState((prev) => ({
      ...prev,
      visibleCount:
        typeof updater === 'function' ? updater(prev.visibleCount) : updater,
    }));
  };

  const hasActiveSearchOrFilters = isAcademyCatalogModeActive(filters);
  const isCatalogMode = forceCatalogMode || hasActiveSearchOrFilters;
  const activeFilterCount = countActiveAcademyFilters(filters);
  const hasPriceConflict = detectAcademyPriceConflict(filters);
  const isAllCoursesBarActive =
    isCatalogMode &&
    filters.categories.length === 0 &&
    activeFilterCount === 0 &&
    !filters.query.trim();

  const discoveryData = useMemo(() => getDiscoverySectionsData(), []);
  const originals = useMemo(() => getPublishedOriginals(ACADEMY_ORIGINALS), []);
  const approvedInstructors = useMemo(
    () =>
      getApprovedInstructors(ACADEMY_INSTRUCTORS).filter(
        (inst) => countInstructorPublishedCourses(inst.id) > 0
      ),
    []
  );

  const filteredCourses = useMemo(
    () => filterAndSortCourses(filters, lang),
    [filters, lang]
  );

  const paginatedCourses = useMemo(
    () => filteredCourses.slice(0, visibleCount),
    [filteredCourses, visibleCount]
  );

  const scrollToCatalog = () => {
    window.requestAnimationFrame(() => {
      catalogAnchorRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    });
  };

  const applyFilters = (next: AcademyCatalogFilters, openCatalog = true) => {
    setAcademyViewState((prev) => ({
      ...prev,
      filters: next,
      visibleCount: CATALOG_PAGE_SIZE,
      forceCatalogMode: openCatalog ? true : prev.forceCatalogMode,
    }));
  };

  const clearAllFilters = (returnToDiscovery = false) => {
    setAcademyViewState((prev) => ({
      ...prev,
      filters: {...DEFAULT_ACADEMY_FILTERS},
      visibleCount: CATALOG_PAGE_SIZE,
      forceCatalogMode: returnToDiscovery ? false : prev.forceCatalogMode,
    }));
  };

  const openDiscoverMode = () => {
    setAcademyViewState({
      filters: {...DEFAULT_ACADEMY_FILTERS},
      forceCatalogMode: false,
      visibleCount: CATALOG_PAGE_SIZE,
      scrollY: 0,
    });
  };

  const openFullCatalogMode = () => {
    setAcademyViewState({
      filters: {...DEFAULT_ACADEMY_FILTERS},
      forceCatalogMode: true,
      visibleCount: CATALOG_PAGE_SIZE,
      scrollY: 0,
    });
    scrollToCatalog();
  };

  const handleCategoryPillClick = (categoryId: AcademyCategoryId) => {
    const alreadySingleSelected =
      filters.categories.length === 1 && filters.categories[0] === categoryId;
    if (alreadySingleSelected) {
      setAcademyViewState((prev) => ({
        ...prev,
        filters: {...prev.filters, categories: []},
        visibleCount: CATALOG_PAGE_SIZE,
        forceCatalogMode: true,
      }));
    } else {
      setAcademyViewState((prev) => ({
        ...prev,
        filters: {...prev.filters, categories: [categoryId]},
        visibleCount: CATALOG_PAGE_SIZE,
        forceCatalogMode: true,
      }));
      scrollToCatalog();
    }
  };

  const handleOpenCourseDetail = (course: Course) => {
    openCourseDetail(course.slug, 'academy');
  };

  const handleOpenOriginalModal = (
    original: AcademyOriginal,
    triggerEl?: HTMLElement | null
  ) => {
    lastModalTriggerRef.current =
      triggerEl ||
      (document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null);
    setSelectedOriginal(original);
  };

  const handleClosePreviewModal = () => {
    const opener = lastModalTriggerRef.current;
    setSelectedOriginal(null);
    window.requestAnimationFrame(() => {
      if (opener && opener.isConnected) {
        opener.focus({preventScroll: true});
      }
    });
  };

  const handleCloseFilterPanel = () => {
    setFilterPanelOpen(false);
    window.requestAnimationFrame(() => {
      filterButtonRef.current?.focus({preventScroll: true});
    });
  };

  const handleCloseTeachModal = () => {
    setTeachModalOpen(false);
    window.requestAnimationFrame(() => {
      teachButtonRef.current?.focus({preventScroll: true});
    });
  };

  const handleHeroSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setForceCatalogMode(true);
    setVisibleCount(CATALOG_PAGE_SIZE);
    scrollToCatalog();
  };

  // Build removable active filter chips
  const activeChips: Array<{key: string; label: string; onRemove: () => void}> =
    [];

  if (filters.query.trim()) {
    activeChips.push({
      key: 'query',
      label: `${ac.filterPanel.chipSearchPrefix}: "${filters.query.trim()}"`,
      onRemove: () =>
        applyFilters({...filters, query: ''}, isCatalogMode),
    });
  }
  for (const catId of filters.categories) {
    const cat = getCategoryById(catId, ACADEMY_CATEGORIES);
    if (cat) {
      activeChips.push({
        key: `cat_${catId}`,
        label: `${ac.filterPanel.chipCategoryPrefix}: ${
          isIt ? cat.nameIt : cat.nameEn
        }`,
        onRemove: () =>
          applyFilters(
            {
              ...filters,
              categories: filters.categories.filter((c) => c !== catId),
            },
            true
          ),
      });
    }
  }
  for (const lvl of filters.levels) {
    activeChips.push({
      key: `lvl_${lvl}`,
      label: `${ac.filterPanel.chipLevelPrefix}: ${getCourseLevelLabel(
        lvl,
        lang
      )}`,
      onRemove: () =>
        applyFilters(
          {...filters, levels: filters.levels.filter((l) => l !== lvl)},
          true
        ),
    });
  }
  for (const bucket of filters.priceRanges) {
    activeChips.push({
      key: `price_${bucket}`,
      label: `${ac.filterPanel.chipPricePrefix}: ${ac.filterPanel.priceOptions[bucket]}`,
      onRemove: () =>
        applyFilters(
          {
            ...filters,
            priceRanges: filters.priceRanges.filter((p) => p !== bucket),
          },
          true
        ),
    });
  }
  for (const dur of filters.durationRanges) {
    activeChips.push({
      key: `dur_${dur}`,
      label: `${ac.filterPanel.chipDurationPrefix}: ${ac.filterPanel.durationOptions[dur]}`,
      onRemove: () =>
        applyFilters(
          {
            ...filters,
            durationRanges: filters.durationRanges.filter((d) => d !== dur),
          },
          true
        ),
    });
  }
  for (const code of filters.languages) {
    activeChips.push({
      key: `lang_${code}`,
      label: `${ac.filterPanel.chipLanguagePrefix}: ${code}`,
      onRemove: () =>
        applyFilters(
          {
            ...filters,
            languages: filters.languages.filter((l) => l !== code),
          },
          true
        ),
    });
  }
  for (const instId of filters.instructorIds) {
    const inst = getInstructorById(instId, ACADEMY_INSTRUCTORS);
    if (inst) {
      activeChips.push({
        key: `inst_${instId}`,
        label: `${ac.filterPanel.chipInstructorPrefix}: ${inst.name}`,
        onRemove: () =>
          applyFilters(
            {
              ...filters,
              instructorIds: filters.instructorIds.filter((i) => i !== instId),
            },
            true
          ),
      });
    }
  }

  const catalogHeadingText = filters.query.trim()
    ? `${ac.catalog.resultsHeadingSearch} "${filters.query.trim()}"`
    : activeChips.length > 0
    ? ac.catalog.resultsHeadingFiltered
    : ac.catalog.resultsHeadingAll;

  const renderSearchForm = () => (
    <form
      onSubmit={handleHeroSearchSubmit}
      role="search"
      aria-label={ac.hero.eyebrow}
      className="pt-1.5 max-w-[560px]"
    >
      <div className="flex items-center h-[54px] sm:h-[58px] rounded-full bg-[#FFFCF7] border border-[#E9DFD2] shadow-lg pl-4 sm:pl-5 pr-1.5 gap-2 focus-within:ring-2 focus-within:ring-[#FFB347]">
        <Search
          className="w-4 h-4 text-[#68594F] shrink-0"
          aria-hidden="true"
        />
        <input
          type="search"
          value={filters.query}
          onChange={(e) => {
            const val = e.target.value;
            setAcademyViewState((prev) => ({
              ...prev,
              filters: {...prev.filters, query: val},
              visibleCount: CATALOG_PAGE_SIZE,
            }));
          }}
          placeholder={ac.hero.searchPlaceholder}
          aria-label={ac.hero.searchPlaceholder}
          className="flex-1 min-w-0 bg-transparent text-[#241A15] placeholder:text-[#68594F] text-[15px] focus:outline-none"
        />
        {filters.query.length > 0 && (
          <button
            type="button"
            onClick={() =>
              setAcademyViewState((prev) => ({
                ...prev,
                filters: {...prev.filters, query: ''},
                visibleCount: CATALOG_PAGE_SIZE,
              }))
            }
            className="w-9 h-9 rounded-full hover:bg-[#F3EBDD] text-[#5C4E44] hover:text-[#241A15] flex items-center justify-center shrink-0 cursor-pointer"
            aria-label={ac.hero.clearSearchLabel}
          >
            <X className="w-4 h-4" />
          </button>
        )}
        <button
          type="submit"
          aria-label={ac.hero.searchButtonLabel}
          className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-[#FFB347] hover:bg-[#FFC266] text-[#211710] flex items-center justify-center shrink-0 cursor-pointer transition-colors shadow-xs"
        >
          <Search className="w-4 h-4 stroke-[2.5]" />
        </button>
      </div>
    </form>
  );

  return (
    <div className="bg-[#FAF7F1] text-[#241A15] overflow-x-clip">
      {/* 1. HERO ACADEMY */}
      <section className="relative bg-[#211710] text-[#FFFCF7] overflow-hidden">
        {/* Mobile Hero: Top framed image band so dog + handler stay clear above white typography & search */}
        <div className="md:hidden">
          <div className="relative h-[225px] w-full overflow-hidden">
            <ImageWithFallback
              src={ACADEMY_IMAGES.academyHeroMalinois}
              alt={ac.hero.heroAlt}
              loading="eager"
              fetchPriority="high"
              sizes="100vw"
              className="w-full h-full object-cover object-[72%_28%]"
            />
            <div
              className="absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-[#160E09]/65 to-transparent"
              aria-hidden="true"
            />
            <div
              className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#211710] via-[#211710]/70 to-transparent"
              aria-hidden="true"
            />
          </div>
          <div className="relative z-10 -mt-5 px-5 pb-7 space-y-3 bg-[#211710]">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#FFB347]">
              {ac.hero.eyebrow}
            </p>
            <h1
              className="font-extrabold text-[32px] leading-[1.06] tracking-[-0.025em] text-[#FFFCF7]"
              style={{fontFamily: 'var(--font-display)'}}
            >
              {ac.hero.title}
            </h1>
            <p className="text-[14.5px] text-[#F5EDE2] leading-[1.45]">
              {ac.hero.subtitle}
            </p>
            {renderSearchForm()}
          </div>
        </div>

        {/* Desktop Hero: Directional scrim keeping left copy solid & both dog + handler sharp on right */}
        <div className="hidden md:flex relative min-h-[410px] lg:min-h-[435px] items-center">
          <ImageWithFallback
            src={ACADEMY_IMAGES.academyHeroMalinois}
            alt={ac.hero.heroAlt}
            loading="eager"
            fetchPriority="high"
            sizes="100vw"
            className="absolute inset-0 w-full h-full object-cover object-[80%_30%]"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(90deg, rgba(22,14,9,0.92) 0%, rgba(22,14,9,0.74) 40%, rgba(22,14,9,0.24) 68%, rgba(22,14,9,0.06) 100%)',
            }}
            aria-hidden="true"
          />
          <div
            className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-[#160E09]/55 to-transparent"
            aria-hidden="true"
          />

          <div className="relative z-10 max-w-[1440px] w-full mx-auto px-8 lg:px-[5%] pt-24 pb-11">
            <div className="max-w-[540px] space-y-4">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#FFB347]">
                {ac.hero.eyebrow}
              </p>

              <h1
                className="font-extrabold text-[42px] lg:text-[50px] leading-[1.06] tracking-[-0.025em] text-[#FFFCF7]"
                style={{
                  fontFamily: 'var(--font-display)',
                  textShadow: '0 2px 18px rgba(22, 14, 9, 0.35)',
                }}
              >
                {ac.hero.title}
              </h1>

              <p className="text-[16px] lg:text-[17px] text-[#F5EDE2] leading-[1.45] max-w-[48ch]">
                {ac.hero.subtitle}
              </p>

              {renderSearchForm()}
            </div>
          </div>
        </div>
      </section>

      {/* 2. STICKY HORIZONTAL NAVIGATION & CATEGORY BAR */}
      <div
        ref={catalogAnchorRef}
        className="sticky top-16 md:top-[74px] z-30 bg-[#FAF7F1]/96 backdrop-blur-md border-b border-[#E9DFD2] scroll-mt-16 md:scroll-mt-[74px]"
      >
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-[5%] py-3 flex items-center gap-3">
          <div className="relative flex-1 min-w-0">
            <div
              role="region"
              aria-label={ac.categoriesBar.ariaLabel}
              className="kynexa-hscroll flex items-center gap-2 overflow-x-auto py-0.5 pr-6"
            >
              {/* Scopri (Editorial Discovery Mode) */}
              <button
                type="button"
                onClick={openDiscoverMode}
                aria-pressed={!isCatalogMode}
                className={`px-4 py-2 rounded-full text-xs sm:text-[13px] whitespace-nowrap shrink-0 min-h-[40px] transition-colors cursor-pointer ${
                  !isCatalogMode
                    ? 'bg-[#FFB347] text-[#211710] font-bold shadow-xs'
                    : 'bg-[#FFFCF7] border border-[#E9DFD2] text-[#241A15] font-medium hover:border-[#9E4702]'
                }`}
              >
                {ac.categoriesBar.discoverTab}
              </button>

              {/* Tutti i corsi (Full Catalog Mode) */}
              <button
                type="button"
                onClick={openFullCatalogMode}
                aria-pressed={isAllCoursesBarActive}
                className={`px-4 py-2 rounded-full text-xs sm:text-[13px] whitespace-nowrap shrink-0 min-h-[40px] transition-colors cursor-pointer ${
                  isAllCoursesBarActive
                    ? 'bg-[#211710] text-[#FFFCF7] font-bold shadow-xs'
                    : 'bg-[#FFFCF7] border border-[#E9DFD2] text-[#241A15] font-medium hover:border-[#9E4702]'
                }`}
              >
                {ac.categoriesBar.allCourses}
              </button>

              {ACADEMY_CATEGORIES.map((cat) => {
                const active = filters.categories.includes(cat.id);
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => handleCategoryPillClick(cat.id)}
                    aria-pressed={active}
                    className={`px-4 py-2 rounded-full text-xs sm:text-[13px] whitespace-nowrap shrink-0 min-h-[40px] transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#FFB347] text-[#211710] font-bold shadow-xs'
                        : 'bg-[#FFFCF7] border border-[#E9DFD2] text-[#241A15] font-medium hover:border-[#9E4702]'
                    }`}
                  >
                    {ac.categoriesBar.shortCategoryLabels[cat.id]}
                  </button>
                );
              })}
            </div>
            <div
              className="pointer-events-none absolute inset-y-0 right-0 w-6 bg-gradient-to-l from-[#FAF7F1] to-transparent"
              aria-hidden="true"
            />
          </div>

          <div className="pl-2.5 border-l border-[#E9DFD2] shrink-0">
            <button
              ref={filterButtonRef}
              type="button"
              onClick={() => setFilterPanelOpen(true)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-full border text-xs sm:text-[13px] font-semibold whitespace-nowrap shrink-0 min-h-[40px] cursor-pointer transition-colors ${
                activeFilterCount > 0
                  ? 'bg-[#211710] border-[#211710] text-[#FFFCF7]'
                  : 'bg-[#FFFCF7] border-[#E9DFD2] text-[#241A15] hover:border-[#9E4702]'
              }`}
            >
              <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
              <span>{ac.categoriesBar.filtersButton}</span>
              {activeFilterCount > 0 && (
                <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-[#FFB347] text-[#211710] text-[11px] font-extrabold tabular-nums">
                  {activeFilterCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* 3A. CATALOG RESULTS MODE */}
      {isCatalogMode ? (
        <section className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-[5%] py-10 sm:py-12 space-y-6 min-h-[52vh]">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-[#E9DFD2] pb-5">
            <div className="space-y-1.5">
              <button
                type="button"
                onClick={openDiscoverMode}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#9E4702] hover:underline cursor-pointer mb-1"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{ac.catalog.backToDiscovery}</span>
              </button>
              <h2 className="kynexa-section-title text-[#241A15]">
                {catalogHeadingText}
              </h2>
              <p className="text-sm font-medium text-[#5C4E44] tabular-nums">
                {filteredCourses.length}{' '}
                {filteredCourses.length === 1
                  ? ac.catalog.resultsCountSingular
                  : ac.catalog.resultsCountPlural}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#5C4E44]">
                <span>{ac.catalog.sortLabel}</span>
                <select
                  value={filters.sortBy}
                  onChange={(e) =>
                    applyFilters(
                      {
                        ...filters,
                        sortBy: e.target.value as AcademySortOption,
                      },
                      true
                    )
                  }
                  className="rounded-full bg-[#FFFCF7] border border-[#E9DFD2] px-3.5 py-2 text-xs font-bold text-[#241A15] min-h-[40px] cursor-pointer focus:outline-none focus:border-[#9E4702]"
                >
                  {(
                    Object.keys(ac.catalog.sortOptions) as AcademySortOption[]
                  ).map((opt) => (
                    <option key={opt} value={opt}>
                      {ac.catalog.sortOptions[opt]}
                    </option>
                  ))}
                </select>
              </label>

              {activeChips.length > 0 && (
                <button
                  type="button"
                  onClick={() => clearAllFilters(false)}
                  className="px-4 py-2 rounded-full border border-[#E9DFD2] bg-[#FFFCF7] hover:bg-[#F3EBDD] text-xs font-semibold text-[#241A15] min-h-[40px] cursor-pointer"
                >
                  {ac.catalog.clearAllFilters}
                </button>
              )}
            </div>
          </div>

          {/* Active Removable Filter Chips */}
          {activeChips.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              {activeChips.map((chip) => (
                <button
                  key={chip.key}
                  type="button"
                  onClick={chip.onRemove}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F3EBDD] hover:bg-[#E9DFD2] text-xs font-semibold text-[#241A15] min-h-[36px] cursor-pointer transition-colors"
                >
                  <span>{chip.label}</span>
                  <X className="w-3.5 h-3.5 text-[#9E4702]" aria-hidden="true" />
                </button>
              ))}
            </div>
          )}

          {/* Results Grid or Empty / Price Conflict State */}
          {filteredCourses.length === 0 ? (
            <div className="rounded-3xl bg-[#FFFCF7] border border-[#E9DFD2] p-8 sm:p-12 text-center max-w-2xl mx-auto space-y-5 my-6">
              <div className="w-12 h-12 rounded-full bg-[#F3EBDD] text-[#9E4702] flex items-center justify-center mx-auto">
                <Search className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="space-y-2">
                <h3 className="text-xl sm:text-2xl font-extrabold text-[#241A15]">
                  {hasPriceConflict
                    ? ac.catalog.priceConflictTitle
                    : ac.catalog.emptyTitle}
                </h3>
                <p className="text-sm text-[#5C4E44] leading-relaxed">
                  {hasPriceConflict
                    ? ac.catalog.priceConflictBody
                    : ac.catalog.emptyBody}
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                {hasPriceConflict ? (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        applyFilters({...filters, priceRanges: []}, true)
                      }
                      className="px-5 py-2.5 rounded-full bg-[#FFB347] hover:bg-[#FFC266] text-[#211710] text-xs font-bold min-h-[44px] cursor-pointer"
                    >
                      {ac.catalog.removePriceFilter}
                    </button>
                    <button
                      type="button"
                      onClick={() => clearAllFilters(false)}
                      className="px-5 py-2.5 rounded-full border border-[#E9DFD2] hover:bg-[#F3EBDD] text-xs font-bold text-[#241A15] min-h-[44px] cursor-pointer"
                    >
                      {ac.catalog.emptyClearFilters}
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => clearAllFilters(false)}
                      className="px-5 py-2.5 rounded-full border border-[#E9DFD2] hover:bg-[#F3EBDD] text-xs font-bold text-[#241A15] min-h-[44px] cursor-pointer"
                    >
                      {ac.catalog.emptyClearFilters}
                    </button>
                    <button
                      type="button"
                      onClick={openFullCatalogMode}
                      className="px-5 py-2.5 rounded-full bg-[#FFB347] hover:bg-[#FFC266] text-[#211710] text-xs font-bold min-h-[44px] cursor-pointer"
                    >
                      {ac.catalog.emptyExploreAll}
                    </button>
                  </>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-8">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-7">
                {paginatedCourses.map((course) => (
                  <CourseCard
                    key={course.id}
                    course={course}
                    variant="catalog"
                    onSelect={handleOpenCourseDetail}
                  />
                ))}
              </div>

              {filteredCourses.length > visibleCount && (
                <div className="flex flex-col items-center gap-2 pt-2">
                  <p className="text-xs text-[#5C4E44] tabular-nums">
                    {ac.catalog.showingCounter
                      .replace('{shown}', String(paginatedCourses.length))
                      .replace('{total}', String(filteredCourses.length))}
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      setVisibleCount((prev) => prev + CATALOG_PAGE_SIZE)
                    }
                    className="px-6 py-3 rounded-full bg-[#211710] hover:bg-[#3A2B20] text-[#FFFCF7] text-xs font-bold cursor-pointer min-h-[44px]"
                  >
                    {ac.catalog.showMore}
                  </button>
                </div>
              )}
            </div>
          )}
        </section>
      ) : (
        /* 3B. DISCOVERY MODE (SECTIONS A -> G) */
        <>
          {/* SECTION A — Da dove iniziare */}
          <section className="relative bg-[#FAF7F1] py-12 sm:py-14 overflow-hidden">
            <TopographicPattern position="top-right" variant="warm" />
            <div className="relative z-10 max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-[5%] space-y-7">
              <SectionHeading
                eyebrow={ac.discovery.startEyebrow}
                title={ac.discovery.startTitle}
                actionLabel={ac.discovery.startCta}
                actionIcon="arrow-right"
                onAction={openFullCatalogMode}
              />

              <div className="kynexa-hscroll flex md:grid md:grid-cols-3 gap-5 md:gap-6 overflow-x-auto md:overflow-visible snap-x snap-mandatory -mx-5 px-5 sm:-mx-8 sm:px-8 md:mx-0 md:px-0 pb-2 md:pb-0">
                {discoveryData.startCourses.map((course) => (
                  <div
                    key={course.id}
                    className="w-[82%] sm:w-[60%] md:w-auto shrink-0 snap-start"
                  >
                    <CourseCard
                      course={course}
                      variant="editorial"
                      onSelect={handleOpenCourseDetail}
                    />
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* SECTION B — Inizia gratuitamente */}
          <section className="bg-[#F3EBDD]/55 border-y border-[#E9DFD2] py-12 sm:py-14">
            <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-[5%] space-y-7">
              <SectionHeading
                eyebrow={ac.discovery.freeEyebrow}
                title={ac.discovery.freeTitle}
                subtitle={ac.discovery.freeSubtitle}
                actionLabel={ac.discovery.freeCta}
                actionIcon="arrow-right"
                onAction={() => {
                  applyFilters(
                    {...DEFAULT_ACADEMY_FILTERS, priceRanges: ['free']},
                    true
                  );
                  scrollToCatalog();
                }}
              />

              <div className="kynexa-hscroll flex md:grid md:grid-cols-3 gap-5 md:gap-6 overflow-x-auto md:overflow-visible snap-x snap-mandatory -mx-5 px-5 sm:-mx-8 sm:px-8 md:mx-0 md:px-0 pb-2 md:pb-0">
                {discoveryData.freeCourses.map((course) => (
                  <div
                    key={course.id}
                    className="w-[82%] sm:w-[60%] md:w-auto shrink-0 snap-start"
                  >
                    <CourseCard
                      course={course}
                      variant="editorial"
                      onSelect={handleOpenCourseDetail}
                    />
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* SECTION C — Approfondisci una disciplina */}
          <section className="bg-[#FAF7F1] py-12 sm:py-14">
            <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-[5%] space-y-7">
              <SectionHeading
                eyebrow={ac.discovery.deepenEyebrow}
                title={ac.discovery.deepenTitle}
                subtitle={ac.discovery.deepenSubtitle}
                actionLabel={ac.discovery.deepenCta}
                actionIcon="arrow-right"
                onAction={() => {
                  applyFilters(
                    {
                      ...DEFAULT_ACADEMY_FILTERS,
                      levels: ['intermediate', 'advanced'],
                    },
                    true
                  );
                  scrollToCatalog();
                }}
              />

              <div className="kynexa-hscroll flex md:grid md:grid-cols-3 gap-5 md:gap-6 overflow-x-auto md:overflow-visible snap-x snap-mandatory -mx-5 px-5 sm:-mx-8 sm:px-8 md:mx-0 md:px-0 pb-2 md:pb-0">
                {discoveryData.deepenCourses.map((course) => (
                  <div
                    key={course.id}
                    className="w-[82%] sm:w-[60%] md:w-auto shrink-0 snap-start"
                  >
                    <CourseCard
                      course={course}
                      variant="editorial"
                      onSelect={handleOpenCourseDetail}
                    />
                  </div>
                ))}
              </div>
            </div>
          </section>
        </>
      )}

      {/* SECTION D — Kynexa Originals (Dark Cinema Section) */}
      <section className="relative bg-[#211710] text-[#FFFCF7] py-14 sm:py-16 overflow-hidden">
        <TopographicPattern position="bottom-right" variant="dark" />
        <div className="relative z-10 max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-[5%] space-y-8">
          <SectionHeading
            surface="dark"
            eyebrow={ac.discovery.originalsEyebrow}
            title={ac.discovery.originalsTitle}
            subtitle={ac.discovery.originalsSubtitle}
          />

          <div className="kynexa-hscroll flex md:grid md:grid-cols-3 gap-5 md:gap-6 overflow-x-auto md:overflow-visible snap-x snap-mandatory -mx-5 px-5 sm:-mx-8 sm:px-8 md:mx-0 md:px-0 pb-2 md:pb-0">
            {originals.map((orig) => {
              const title = isIt ? orig.titleIt : orig.titleEn;
              const subtitle = isIt ? orig.subtitleIt : orig.subtitleEn;
              const alt = isIt ? orig.coverAltIt : orig.coverAltEn;
              const instructor = getInstructorById(
                orig.featuredInstructorId,
                ACADEMY_INSTRUCTORS
              );

              return (
                <button
                  key={orig.id}
                  type="button"
                  onClick={(e) => handleOpenOriginalModal(orig, e.currentTarget)}
                  className="w-[84%] sm:w-[62%] md:w-auto shrink-0 snap-start text-left group cursor-pointer rounded-2xl overflow-hidden bg-[#2A1D15] border border-[#FFB347]/15 hover:border-[#FFB347]/55 transition-colors flex flex-col"
                >
                  <div className="relative aspect-video w-full overflow-hidden">
                    <ImageWithFallback
                      src={orig.coverImageUrl}
                      alt={alt}
                      loading="lazy"
                      sizes="(max-width: 768px) 84vw, 31vw"
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                    <div
                      className="absolute inset-0 bg-gradient-to-t from-[#211710] via-[#211710]/20 to-transparent"
                      aria-hidden="true"
                    />
                    <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#FFB347] text-[#211710] text-[11px] font-bold">
                      <Sparkles className="w-3 h-3" aria-hidden="true" />
                      <span>{ac.discovery.comingSoonLabel}</span>
                    </span>
                  </div>

                  <div className="p-5 space-y-2 flex-1 flex flex-col justify-between">
                    <div className="space-y-1.5">
                      <h3 className="text-lg sm:text-xl font-bold text-[#FFFCF7] group-hover:text-[#FFB347] transition-colors">
                        {title}
                      </h3>
                      <p className="text-xs sm:text-sm text-[#DDD1C2] leading-relaxed line-clamp-2">
                        {subtitle}
                      </p>
                    </div>
                    {instructor && (
                      <p className="text-xs text-[#FFB347]/90 font-medium pt-2 border-t border-[#FFB347]/10">
                        {instructor.name}
                      </p>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION E — I nostri docenti */}
      <section className="bg-[#FAF7F1] py-14 sm:py-16 border-b border-[#E9DFD2]">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-[5%] space-y-8">
          <SectionHeading
            eyebrow={ac.discovery.instructorsEyebrow}
            title={ac.discovery.instructorsTitle}
            subtitle={ac.discovery.instructorsSubtitle}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
            {approvedInstructors.map((inst) => {
              const publishedCount = countInstructorPublishedCourses(inst.id);
              const spec = isIt
                ? inst.specializationIt
                : inst.specializationEn;
              const courseWord =
                publishedCount === 1
                  ? ac.discovery.instructorCourseSingular
                  : ac.discovery.instructorCoursePlural;

              return (
                <article
                  key={inst.id}
                  className="rounded-2xl bg-[#FFFCF7] border border-[#E9DFD2] p-5 flex flex-col justify-between gap-4"
                >
                  <div className="flex items-start gap-4">
                    <ImageWithFallback
                      src={inst.avatarUrl}
                      alt={inst.name}
                      loading="lazy"
                      sizes="64px"
                      className="w-16 h-16 rounded-2xl object-cover border border-[#E9DFD2] shrink-0"
                    />
                    <div className="min-w-0 space-y-1">
                      <h3 className="text-base font-bold text-[#241A15] truncate">
                        {inst.name}
                      </h3>
                      <p className="text-xs text-[#5C4E44] inline-flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-[#9E4702]" aria-hidden="true" />
                        <span>{inst.city}</span>
                      </p>
                      <p className="text-xs text-[#5C4E44] leading-snug line-clamp-2">
                        {spec}
                      </p>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-[#E9DFD2]/80 flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#9E4702] tabular-nums">
                      {publishedCount} {courseWord}
                    </span>

                    <div className="flex items-center gap-2">
                      {(inst.linkedTrainerId || inst.linkedBreederId) && (
                        <button
                          type="button"
                          onClick={() => {
                            if (inst.linkedTrainerId) {
                              navigate('trainer_detail', inst.linkedTrainerId);
                            } else if (inst.linkedBreederId) {
                              navigate('breeder_detail', inst.linkedBreederId);
                            }
                          }}
                          className="px-3 py-1.5 rounded-full border border-[#E9DFD2] hover:border-[#9E4702] text-xs font-semibold text-[#241A15] cursor-pointer min-h-[36px]"
                        >
                          {ac.discovery.instructorOpenProfile}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          applyFilters(
                            {
                              ...DEFAULT_ACADEMY_FILTERS,
                              instructorIds: [inst.id],
                            },
                            true
                          );
                          scrollToCatalog();
                        }}
                        className="px-3.5 py-1.5 rounded-full bg-[#211710] hover:bg-[#3A2B20] text-[#FFFCF7] text-xs font-semibold cursor-pointer min-h-[36px]"
                      >
                        {ac.discovery.instructorSeeCourses}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION F — Dalla teoria alla pratica */}
      <section className="bg-[#FAF7F1] py-14 sm:py-16">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-[5%]">
          <div className="rounded-3xl overflow-hidden border border-[#E9DFD2] bg-[#F3EBDD]/65 grid grid-cols-1 lg:grid-cols-12 items-stretch">
            <div className="lg:col-span-6 relative min-h-[260px] lg:min-h-[380px]">
              <ImageWithFallback
                src={ACADEMY_IMAGES.territorySunsetRidge}
                alt={ac.discovery.theoryPhotoAlt}
                loading="lazy"
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="absolute inset-0 w-full h-full object-cover"
              />
            </div>

            <div className="lg:col-span-6 p-7 sm:p-10 lg:p-12 flex flex-col justify-center space-y-5">
              <p className="kynexa-eyebrow text-[#9E4702]">
                {ac.discovery.theoryEyebrow}
              </p>
              <h2 className="kynexa-section-title text-[#241A15]">
                {ac.discovery.theoryTitle}
              </h2>
              <p className="text-sm sm:text-base text-[#4A3D34] leading-relaxed max-w-xl">
                {ac.discovery.theoryBody}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => navigate('explore', undefined, {tab: 'events'})}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-[#211710] hover:bg-[#3A2B20] text-[#FFFCF7] text-sm font-semibold cursor-pointer min-h-[46px]"
                >
                  <Compass className="w-4 h-4 text-[#FFB347]" aria-hidden="true" />
                  <span>{ac.discovery.theoryCtaExplore}</span>
                </button>
                <button
                  type="button"
                  onClick={() => navigate('requests')}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full border border-[#241A15]/30 bg-[#FFFCF7] hover:border-[#9E4702] hover:text-[#9E4702] text-[#241A15] text-sm font-semibold cursor-pointer min-h-[46px]"
                >
                  <span>{ac.discovery.theoryCtaRequest}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              <div className="pt-3 border-t border-[#E9DFD2] space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#5C4E44]">
                  {ac.discovery.theoryDisciplinesLabel}
                </p>
                <div className="flex flex-wrap gap-2">
                  {FIELD_DISCIPLINE_SHORTCUTS.map((disc) => (
                    <button
                      key={disc}
                      type="button"
                      onClick={() =>
                        navigate('explore', undefined, {
                          discipline: disc,
                          tab: 'all',
                        })
                      }
                      className="px-3 py-1.5 rounded-full bg-[#FFFCF7] border border-[#E9DFD2] hover:border-[#9E4702] hover:text-[#9E4702] text-xs font-semibold text-[#241A15] cursor-pointer min-h-[36px]"
                    >
                      {disc}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION G — Insegna su Kynexa */}
      <section className="bg-[#FAF7F1] pb-16">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-[5%]">
          <div className="rounded-3xl bg-[#211710] text-[#FFFCF7] p-7 sm:p-10 lg:p-12 flex flex-col md:flex-row md:items-center justify-between gap-6 relative overflow-hidden">
            <TopographicPattern position="top-right" variant="dark" />
            <div className="relative z-10 max-w-2xl space-y-2.5">
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#FFB347] inline-flex items-center gap-1.5">
                <GraduationCap className="w-4 h-4" aria-hidden="true" />
                <span>{ac.discovery.teachEyebrow}</span>
              </p>
              <h2 className="kynexa-section-title text-[#FFFCF7]">
                {ac.discovery.teachTitle}
              </h2>
              <p className="text-sm sm:text-base text-[#EAE0D3] leading-relaxed">
                {ac.discovery.teachBody}
              </p>
            </div>

            <div className="relative z-10 shrink-0">
              <button
                ref={teachButtonRef}
                type="button"
                onClick={() => setTeachModalOpen(true)}
                className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full bg-[#FFB347] hover:bg-[#FFC266] text-[#211710] text-sm font-bold cursor-pointer min-h-[48px] shadow-md whitespace-nowrap"
              >
                <span>{ac.discovery.teachCta}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* MODALS & DRAWERS */}
      <AcademyFilterPanel
        isOpen={filterPanelOpen}
        filters={filters}
        onApply={(next) => applyFilters(next, true)}
        onClose={handleCloseFilterPanel}
      />

      <AcademyPreviewModal
        course={null}
        original={selectedOriginal}
        onClose={handleClosePreviewModal}
      />

      <TeachOnKynexaModal
        isOpen={teachModalOpen}
        onClose={handleCloseTeachModal}
      />
    </div>
  );
};
