import {
  AcademyDurationFilter,
  AcademyPriceFilter,
  AcademySortOption,
} from '../types/academy';
import {Language} from '../types/kynexa';

export interface AcademyCopyShape {
  hero: {
    eyebrow: string;
    title: string;
    subtitle: string;
    searchPlaceholder: string;
    searchButtonLabel: string;
    clearSearchLabel: string;
    heroAlt: string;
  };
  categoriesBar: {
    allCourses: string;
    filtersButton: string;
    ariaLabel: string;
  };
  card: {
    freeLabel: string;
    modulesUnitSingular: string;
    modulesUnitPlural: string;
    audioLabel: string;
    openCourseAria: string;
  };
  discovery: {
    startEyebrow: string;
    startTitle: string;
    startCta: string;
    freeEyebrow: string;
    freeTitle: string;
    freeSubtitle: string;
    freeCta: string;
    deepenEyebrow: string;
    deepenTitle: string;
    deepenSubtitle: string;
    deepenCta: string;
    originalsEyebrow: string;
    originalsTitle: string;
    originalsSubtitle: string;
    comingSoonLabel: string;
    instructorsEyebrow: string;
    instructorsTitle: string;
    instructorsSubtitle: string;
    instructorCourseSingular: string;
    instructorCoursePlural: string;
    instructorSeeCourses: string;
    instructorOpenProfile: string;
    theoryEyebrow: string;
    theoryTitle: string;
    theoryBody: string;
    theoryCtaExplore: string;
    theoryCtaRequest: string;
    theoryDisciplinesLabel: string;
    theoryPhotoAlt: string;
    teachEyebrow: string;
    teachTitle: string;
    teachBody: string;
    teachCta: string;
  };
  catalog: {
    resultsHeadingAll: string;
    resultsHeadingSearch: string;
    resultsHeadingFiltered: string;
    resultsCountSingular: string;
    resultsCountPlural: string;
    backToDiscovery: string;
    clearAllFilters: string;
    sortLabel: string;
    sortOptions: Record<AcademySortOption, string>;
    showMore: string;
    showingCounter: string;
    emptyTitle: string;
    emptyBody: string;
    emptyClearFilters: string;
    emptyExploreAll: string;
  };
  filterPanel: {
    title: string;
    categoriesTitle: string;
    levelTitle: string;
    priceTitle: string;
    durationTitle: string;
    languageTitle: string;
    instructorTitle: string;
    priceOptions: Record<AcademyPriceFilter, string>;
    durationOptions: Record<AcademyDurationFilter, string>;
    languageOptions: {
      IT: string;
      EN: string;
    };
    showResultsPrefix: string;
    showResultsSingular: string;
    showResultsPlural: string;
    applyFilters: string;
    clearFilters: string;
    chipCategoryPrefix: string;
    chipLevelPrefix: string;
    chipPricePrefix: string;
    chipDurationPrefix: string;
    chipLanguagePrefix: string;
    chipInstructorPrefix: string;
    chipSearchPrefix: string;
  };
  previewModal: {
    phaseBadge: string;
    originalBadge: string;
    instructorLabel: string;
    levelLabel: string;
    durationLabel: string;
    modulesLabel: string;
    objectivesLabel: string;
    audienceLabel: string;
    languagesLabel: string;
    subtitlesLabel: string;
    phaseTitle: string;
    phaseBody: string;
    originalPhaseTitle: string;
    originalPhaseBody: string;
    thematicFocusLabel: string;
    goToAcademy: string;
    goToExplore: string;
    openInstructorCourses: string;
    close: string;
  };
  teachModal: {
    eyebrow: string;
    title: string;
    subtitle: string;
    stepsTitle: string;
    steps: {
      num: string;
      title: string;
      desc: string;
    }[];
    modelsTitle: string;
    models: {
      title: string;
      desc: string;
    }[];
    phaseNoteTitle: string;
    phaseNoteBody: string;
    exploreTrainersCta: string;
    close: string;
  };
}

export const academyCopy: Record<Language, AcademyCopyShape> = {
  it: {
    hero: {
      eyebrow: 'KYNEXA ACADEMY',
      title: 'Cosa vuoi imparare insieme?',
      subtitle:
        'Percorsi online curati da educatori, addestratori, allevatori e veterinari della community.',
      searchPlaceholder: 'Cerca un corso o un docente',
      searchButtonLabel: 'Avvia ricerca nel catalogo Academy',
      clearSearchLabel: 'Cancella ricerca',
      heroAlt:
        'Pastore Belga Malinois su pista nel bosco con il proprio conduttore alla luce del mattino',
    },
    categoriesBar: {
      allCourses: 'Tutti i corsi',
      filtersButton: 'Filtri',
      ariaLabel: 'Categorie dei corsi Academy',
    },
    card: {
      freeLabel: 'Gratis',
      modulesUnitSingular: 'modulo',
      modulesUnitPlural: 'moduli',
      audioLabel: 'Audio',
      openCourseAria: 'Apri anteprima del corso',
    },
    discovery: {
      startEyebrow: 'PERCORSO GUIDATO',
      startTitle: 'Da dove iniziare',
      startCta: 'Tutti i corsi',
      freeEyebrow: 'ACCESSO LIBERO',
      freeTitle: 'Inizia gratuitamente',
      freeSubtitle:
        'Moduli introduttivi gratuiti per orientarti con serenità prima di scegliere il percorso successivo.',
      freeCta: 'Vedi i corsi gratuiti',
      deepenEyebrow: 'CRESCITA TECNICA',
      deepenTitle: 'Approfondisci una disciplina',
      deepenSubtitle:
        'Corsi di livello intermedio e avanzato per affinare lettura, conduzione e metodo.',
      deepenCta: 'Esplora i livelli avanzati',
      originalsEyebrow: 'PRODUZIONI EDITORIALI',
      originalsTitle: 'Kynexa Originals',
      originalsSubtitle:
        'Documentari e serie formative originali girate sul campo insieme agli esperti del network.',
      comingSoonLabel: 'Prossimamente',
      instructorsEyebrow: 'COMMUNITY FORMATIVA',
      instructorsTitle: 'I nostri docenti',
      instructorsSubtitle:
        'Professionisti selezionati e approvati per l’insegnamento digitale in Academy.',
      instructorCourseSingular: 'corso pubblicato',
      instructorCoursePlural: 'corsi pubblicati',
      instructorSeeCourses: 'Vedi corsi',
      instructorOpenProfile: 'Profilo',
      theoryEyebrow: 'DAL DIGITALE AL TERRITORIO',
      theoryTitle: 'Quello che impari, vivilo insieme.',
      theoryBody:
        'Ogni percorso Academy dialoga con il territorio: quando vuoi passare alla pratica sul campo, puoi esplorare gli stage esistenti o aggregare una nuova richiesta nella tua città.',
      theoryCtaExplore: 'Esplora le esperienze',
      theoryCtaRequest: 'Richiedi un’attività',
      theoryDisciplinesLabel: 'Esplora per disciplina sul campo',
      theoryPhotoAlt:
        'Conduttrice e cane su un sentiero di crinale al tramonto durante un’attività all’aperto',
      teachEyebrow: 'PER I DOCENTI',
      teachTitle: 'La tua esperienza può insegnare molto.',
      teachBody:
        'Se formi persone e cani con metodo trasparente e rispettoso, scopri come proporre un percorso didattico su Kynexa Academy.',
      teachCta: 'Diventa docente',
    },
    catalog: {
      resultsHeadingAll: 'Catalogo completo Academy',
      resultsHeadingSearch: 'Risultati per',
      resultsHeadingFiltered: 'Corsi filtrati',
      resultsCountSingular: 'corso trovato',
      resultsCountPlural: 'corsi trovati',
      backToDiscovery: 'Torna alla vista editoriale',
      clearAllFilters: 'Cancella filtri',
      sortLabel: 'Ordina per',
      sortOptions: {
        relevance: 'Rilevanza',
        newest: 'Più recenti',
        price_asc: 'Prezzo crescente',
        price_desc: 'Prezzo decrescente',
        duration_asc: 'Durata crescente',
      },
      showMore: 'Mostra altri corsi',
      showingCounter: 'Visualizzati {shown} di {total} corsi',
      emptyTitle: 'Non hai trovato quello che cercavi?',
      emptyBody:
        'Nessun corso pubblicato corrisponde ai filtri o alle parole chiave selezionate. Prova a rimuovere un filtro o esplora l’intero catalogo.',
      emptyClearFilters: 'Rimuovi filtri',
      emptyExploreAll: 'Esplora tutti i corsi',
    },
    filterPanel: {
      title: 'Filtra i corsi',
      categoriesTitle: 'Categoria',
      levelTitle: 'Livello',
      priceTitle: 'Prezzo',
      durationTitle: 'Durata',
      languageTitle: 'Lingua audio',
      instructorTitle: 'Docente',
      priceOptions: {
        free: 'Gratis',
        paid: 'A pagamento',
        under_30: 'Fino a € 30',
        '30_to_60': '€ 31 – € 60',
        '60_to_100': '€ 61 – € 100',
        over_100: 'Oltre € 100',
      },
      durationOptions: {
        under_60: 'Meno di 1h',
        '60_to_180': '1 – 3 ore',
        '180_to_360': '3 – 6 ore',
        over_360: 'Oltre 6 ore',
      },
      languageOptions: {
        IT: 'Italiano (IT)',
        EN: 'English (EN)',
      },
      showResultsPrefix: 'Mostra',
      showResultsSingular: 'risultato',
      showResultsPlural: 'risultati',
      applyFilters: 'Applica filtri',
      clearFilters: 'Cancella filtri',
      chipCategoryPrefix: 'Categoria',
      chipLevelPrefix: 'Livello',
      chipPricePrefix: 'Prezzo',
      chipDurationPrefix: 'Durata',
      chipLanguagePrefix: 'Lingua',
      chipInstructorPrefix: 'Docente',
      chipSearchPrefix: 'Ricerca',
    },
    previewModal: {
      phaseBadge: 'Anteprima catalogo · Fase 2.1',
      originalBadge: 'Kynexa Original · Prossimamente',
      instructorLabel: 'Docente',
      levelLabel: 'Livello',
      durationLabel: 'Durata',
      modulesLabel: 'Moduli previsti',
      objectivesLabel: 'Obiettivi formativi',
      audienceLabel: 'A chi è rivolto',
      languagesLabel: 'Audio',
      subtitlesLabel: 'Sottotitoli',
      phaseTitle:
        'Accesso completo e player video arriveranno nella prossima fase (2.2).',
      phaseBody:
        'In questa fase di scoperta puoi consultare programma, obiettivi, livello, durata e docente. Acquisto, iscrizione e riproduzione video verranno attivati nella Fase 2.2.',
      originalPhaseTitle: 'Produzione originale Kynexa in arrivo.',
      originalPhaseBody:
        'I Kynexa Originals sono serie documentarie e formative curate dalla redazione insieme agli esperti della piattaforma. Data di uscita e accesso verranno comunicati nelle fasi successive.',
      thematicFocusLabel: 'Focus editoriale',
      goToAcademy: 'Esplora tutti i corsi',
      goToExplore: 'Esplora stage sul campo',
      openInstructorCourses: 'Altri corsi del docente',
      close: 'Chiudi',
    },
    teachModal: {
      eyebrow: 'INSEGNA SU KYNEXA ACADEMY',
      title: 'Porta la tua esperienza didattica su Kynexa.',
      subtitle:
        'Kynexa Academy seleziona professionisti verificati per garantire percorsi chiari, etici e realmente utili a proprietari e colleghi.',
      stepsTitle: 'Come funziona il percorso di ammissione',
      steps: [
        {
          num: '01',
          title: 'Candidatura e revisione profilo',
          desc: 'Valutiamo esperienza sul campo, approccio educativo e chiarezza espositiva. Non tutti i profili territoriali diventano automaticamente docenti Academy.',
        },
        {
          num: '02',
          title: 'Revisione editoriale del corso',
          desc: 'Ogni proposta passa una verifica di struttura didattica, obiettivi di apprendimento e qualità audiovisiva prima della pubblicazione.',
        },
        {
          num: '03',
          title: 'Pubblicazione in catalogo',
          desc: 'Una volta approvato, il corso entra nel catalogo Academy con pagina dedicata e collegamento diretto alle tue attività sul territorio.',
        },
      ],
      modelsTitle: 'Principi futuri di collaborazione',
      models: [
        {
          title: 'Catalogo Marketplace (25% piattaforma)',
          desc: 'Per iscrizioni generate dalla scoperta organica e dalla ricerca interna di Kynexa Academy.',
        },
        {
          title: 'Canale diretto docente (10% piattaforma)',
          desc: 'Condizione agevolata quando il partecipante arriva attraverso il link personale del docente.',
        },
        {
          title: 'Kynexa Originals (accordo dedicato)',
          desc: 'Produzioni originali co-sviluppate con la redazione con condizioni editoriali su misura.',
        },
      ],
      phaseNoteTitle: 'Apertura candidature docenti nella prossima fase.',
      phaseNoteBody:
        'In questo prototipo (Fase 2.1) puoi consultare i criteri di ammissione e i principi di collaborazione. Il tuo account e i tuoi ruoli attuali non vengono modificati.',
      exploreTrainersCta: 'Scopri i professionisti',
      close: 'Chiudi',
    },
  },
  en: {
    hero: {
      eyebrow: 'KYNEXA ACADEMY',
      title: 'What do you want to learn together?',
      subtitle:
        'Online courses curated by educators, trainers, ethical breeders, and veterinarians across the community.',
      searchPlaceholder: 'Search a course or instructor',
      searchButtonLabel: 'Search Academy catalog',
      clearSearchLabel: 'Clear search',
      heroAlt:
        'Belgian Malinois working a sunlit forest scent trail with its handler',
    },
    categoriesBar: {
      allCourses: 'All courses',
      filtersButton: 'Filters',
      ariaLabel: 'Academy course categories',
    },
    card: {
      freeLabel: 'Free',
      modulesUnitSingular: 'module',
      modulesUnitPlural: 'modules',
      audioLabel: 'Audio',
      openCourseAria: 'Open course preview',
    },
    discovery: {
      startEyebrow: 'GUIDED PATH',
      startTitle: 'Where to begin',
      startCta: 'All courses',
      freeEyebrow: 'OPEN ACCESS',
      freeTitle: 'Start for free',
      freeSubtitle:
        'Free foundational lessons to build clarity before choosing deeper specializations.',
      freeCta: 'Browse free courses',
      deepenEyebrow: 'TECHNICAL DEPTH',
      deepenTitle: 'Go deeper into a discipline',
      deepenSubtitle:
        'Intermediate and advanced courses to sharpen observation, handling, and coaching.',
      deepenCta: 'Explore advanced levels',
      originalsEyebrow: 'EDITORIAL PRODUCTIONS',
      originalsTitle: 'Kynexa Originals',
      originalsSubtitle:
        'Original field documentaries and long-form series filmed alongside network specialists.',
      comingSoonLabel: 'Coming soon',
      instructorsEyebrow: 'TEACHING COMMUNITY',
      instructorsTitle: 'Meet our instructors',
      instructorsSubtitle:
        'Practitioners reviewed and approved to lead digital learning inside Kynexa Academy.',
      instructorCourseSingular: 'published course',
      instructorCoursePlural: 'published courses',
      instructorSeeCourses: 'View courses',
      instructorOpenProfile: 'Profile',
      theoryEyebrow: 'FROM SCREEN TO FIELD',
      theoryTitle: 'What you learn, live it together.',
      theoryBody:
        'Every Academy path connects back to the real world: whenever you are ready for hands-on practice, browse existing workshops or start local demand in your city.',
      theoryCtaExplore: 'Explore experiences',
      theoryCtaRequest: 'Request an activity',
      theoryDisciplinesLabel: 'Explore by field discipline',
      theoryPhotoAlt:
        'Handler and dog along a golden mountain ridge trail during an outdoor session',
      teachEyebrow: 'FOR INSTRUCTORS',
      teachTitle: 'Your experience can teach a lot.',
      teachBody:
        'If you coach dogs and guardians with clarity and respect, learn how courses are reviewed and published on Kynexa Academy.',
      teachCta: 'Become an instructor',
    },
    catalog: {
      resultsHeadingAll: 'Full Academy Catalog',
      resultsHeadingSearch: 'Results for',
      resultsHeadingFiltered: 'Filtered courses',
      resultsCountSingular: 'course found',
      resultsCountPlural: 'courses found',
      backToDiscovery: 'Back to editorial view',
      clearAllFilters: 'Clear filters',
      sortLabel: 'Sort by',
      sortOptions: {
        relevance: 'Relevance',
        newest: 'Newest',
        price_asc: 'Price: low to high',
        price_desc: 'Price: high to low',
        duration_asc: 'Duration: shortest first',
      },
      showMore: 'Show more courses',
      showingCounter: 'Showing {shown} of {total} courses',
      emptyTitle: "Didn't find what you were looking for?",
      emptyBody:
        'No published courses match your current search or filter combination. Try removing a filter or explore the full catalog.',
      emptyClearFilters: 'Remove filters',
      emptyExploreAll: 'Explore all courses',
    },
    filterPanel: {
      title: 'Filter courses',
      categoriesTitle: 'Category',
      levelTitle: 'Level',
      priceTitle: 'Price',
      durationTitle: 'Duration',
      languageTitle: 'Audio language',
      instructorTitle: 'Instructor',
      priceOptions: {
        free: 'Free',
        paid: 'Paid',
        under_30: 'Up to € 30',
        '30_to_60': '€ 31 – € 60',
        '60_to_100': '€ 61 – € 100',
        over_100: 'Over € 100',
      },
      durationOptions: {
        under_60: 'Under 1h',
        '60_to_180': '1 – 3 hours',
        '180_to_360': '3 – 6 hours',
        over_360: 'Over 6 hours',
      },
      languageOptions: {
        IT: 'Italian (IT)',
        EN: 'English (EN)',
      },
      showResultsPrefix: 'Show',
      showResultsSingular: 'result',
      showResultsPlural: 'results',
      applyFilters: 'Apply filters',
      clearFilters: 'Clear filters',
      chipCategoryPrefix: 'Category',
      chipLevelPrefix: 'Level',
      chipPricePrefix: 'Price',
      chipDurationPrefix: 'Duration',
      chipLanguagePrefix: 'Language',
      chipInstructorPrefix: 'Instructor',
      chipSearchPrefix: 'Search',
    },
    previewModal: {
      phaseBadge: 'Catalog preview · Phase 2.1',
      originalBadge: 'Kynexa Original · Coming soon',
      instructorLabel: 'Instructor',
      levelLabel: 'Level',
      durationLabel: 'Duration',
      modulesLabel: 'Course modules',
      objectivesLabel: 'Learning objectives',
      audienceLabel: 'Who this is for',
      languagesLabel: 'Audio',
      subtitlesLabel: 'Subtitles',
      phaseTitle:
        'Full enrollment and video playback arrive in the next phase (2.2).',
      phaseBody:
        'During this discovery phase you can inspect syllabus modules, learning goals, level, duration, and instructor details. Enrollment and streaming activate in Phase 2.2.',
      originalPhaseTitle: 'Upcoming Kynexa Original production.',
      originalPhaseBody:
        'Kynexa Originals are editorial documentary series produced alongside field experts. Release schedule and access details will arrive in upcoming phases.',
      thematicFocusLabel: 'Editorial focus',
      goToAcademy: 'Browse all courses',
      goToExplore: 'Explore field workshops',
      openInstructorCourses: 'More by this instructor',
      close: 'Close',
    },
    teachModal: {
      eyebrow: 'TEACH ON KYNEXA ACADEMY',
      title: 'Bring your teaching experience to Kynexa.',
      subtitle:
        'Kynexa Academy reviews instructors carefully to keep courses practical, ethical, and genuinely helpful for dog guardians and peers.',
      stepsTitle: 'How instructor onboarding works',
      steps: [
        {
          num: '01',
          title: 'Application & profile review',
          desc: 'We review field experience, teaching approach, and clarity. Territorial listing does not automatically grant Academy teaching status.',
        },
        {
          num: '02',
          title: 'Course editorial review',
          desc: 'Every syllabus is reviewed for structured learning goals, practical safety, and production quality prior to publication.',
        },
        {
          num: '03',
          title: 'Catalog publication',
          desc: 'Approved courses publish in Kynexa Academy and link naturally to your local field workshops and profile.',
        },
      ],
      modelsTitle: 'Future commercial framework',
      models: [
        {
          title: 'Marketplace catalog (25% platform fee)',
          desc: 'Applies when learners discover and enroll through organic Kynexa Academy catalog search.',
        },
        {
          title: 'Direct instructor referral (10% platform fee)',
          desc: 'Preferential rate when learners enroll directly through the instructor’s referral channel.',
        },
        {
          title: 'Kynexa Originals (dedicated agreement)',
          desc: 'Co-produced editorial series governed by tailored production agreements.',
        },
      ],
      phaseNoteTitle: 'Instructor applications open in a future phase.',
      phaseNoteBody:
        'In Phase 2.1 you can review admission criteria and future revenue principles. Your active account and roles remain completely unchanged.',
      exploreTrainersCta: 'Explore professionals',
      close: 'Close',
    },
  },
};
