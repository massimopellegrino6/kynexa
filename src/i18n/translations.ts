import {
  CollectiveEventDisplayState,
  Language,
  Role,
} from '../types/kynexa';

export const copy: Record<
  Language,
  {
    brandTagline: string;
    nav: {
      home: string;
      explore: string;
      professionals: string;
      breeders: string;
      events: string;
      magazine: string;
      publishRequest: string;
      requestShort: string;
      profile: string;
      orientation: string;
      more: string;
    };
    demoMenu: {
      button: string;
      badge: string;
      notice: string;
      accountSection: string;
      roleSection: string;
      cumulativeSection: string;
      scenarioBtn: string;
      reset: string;
      roles: Record<Role, string>;
    };
    home: {
      heroEyebrow: string;
      heroTitle: string;
      heroSubtitle: string;
      ctaPrimary: string;
      ctaSecondary: string;
      proLink: string;
      searchWhat: string;
      searchWhatPlaceholder: string;
      searchWhere: string;
      searchWherePlaceholder: string;
      advancedFilters: string;
      searchDiscipline: string;
      searchCity: string;
      searchDate: string;
      searchLanguage: string;
      allDisciplines: string;
      allCities: string;
      allLanguages: string;
      actionFind: string;
      demoScenarioCta: string;
      quickAccessTitle: string;
      quickAccess: {
        findPro: {title: string; desc: string};
        findBreeder: {title: string; desc: string};
        wantDog: {title: string; desc: string};
        findExperience: {title: string; desc: string};
        organizeActivity: {title: string; desc: string};
      };
      collectiveTitle: string;
      collectiveSubtitle: string;
      formingTitle: string;
      formingSubtitle: string;
      professionalsTitle: string;
      professionalsSubtitle: string;
      breedersTitle: string;
      breedersSubtitle: string;
      confirmedTitle: string;
      confirmedSubtitle: string;
      magazineTitle: string;
      magazineSubtitle: string;
      forProsEyebrow: string;
      forProsTitle: string;
      forProsBody: string;
      forProsCta: string;
    };
    collectiveCard: {
      interested: string;
      explicitAdhesions: string;
      minThreshold: string;
      missingToMin: string;
      trainerTbd: string;
      priceTbd: string;
      openDetails: string;
      joinDemand: string;
      proposeTerms: string;
      states: Record<CollectiveEventDisplayState, string>;
    };
    emptySearch: {
      title: string;
      body: string;
      cta: string;
      auditorHint: string;
    };
    statuses: {
      active: string;
      paused: string;
      withdrawn: string;
      expired: string;
      open: string;
      accepted: string;
      closed: string;
      submitted: string;
      waitlist_offered: string;
      waitlist_accepted: string;
      interview_invited: string;
      mutual_accepted: string;
      group_meeting_invited: string;
      group_meeting_accepted: string;
      declined: string;
      pending: string;
      authorized: string;
      revoked: string;
      available: string;
      reserved: string;
      handed_over: string;
      planned: string;
      expecting: string;
      born: string;
      applications_open: string;
      applications_closed: string;
      assigned: string;
      historical: string;
      adhered: string;
      interested: string;
      reconfirmation_needed: string;
      waitlist: string;
      cancelled: string;
    };
    common: {
      verified: string;
      declared: string;
      source: string;
      withDog: string;
      auditor: string;
      minThreshold: string;
      spotsLeft: string;
      openProfile: string;
      readArticle: string;
      back: string;
      save: string;
      cancel: string;
      withdraw: string;
      confirm: string;
      accept: string;
      decline: string;
      close: string;
      privateNotice: string;
      demoDataNote: string;
    };
  }
> = {
  it: {
    brandTagline: 'Connecting the canine world.',
    nav: {
      home: 'Home',
      explore: 'Esplora',
      professionals: 'Professionisti',
      breeders: 'Allevamenti',
      events: 'Eventi',
      magazine: 'Magazine',
      publishRequest: 'Pubblica richiesta',
      requestShort: 'Richiedi',
      profile: 'Profilo',
      orientation: 'Orientamento',
      more: 'Menu',
    },
    demoMenu: {
      button: 'Modalità demo',
      badge: 'Simulazione locale',
      notice:
        'Tutti i profili, i budget e le attività mostrati appartengono a un ambiente dimostrativo salvato localmente nel browser.',
      accountSection: '1. Cambio account dimostrativo',
      roleSection: '2. Cambio ruolo dello stesso account',
      cumulativeSection: 'Ruoli abilitati su questo account',
      scenarioBtn: 'Scenario demo: Mantrailing Bologna (15 mag 2027)',
      reset: 'Ripristina dati demo',
      roles: {
        owner: 'Proprietario',
        non_owner: 'Non proprietario',
        trainer: 'Addestratore',
        breeder: 'Allevatore',
      },
    },
    home: {
      heroEyebrow: 'Piattaforma cinofila internazionale indipendente',
      heroTitle: 'Il mondo della cinofilia, più vicino a te.',
      heroSubtitle:
        'Trova professionisti e allevamenti, scopri nuove esperienze e incontra persone che condividono la tua passione.',
      ctaPrimary: 'Esplora Kynexa',
      ctaSecondary: 'Pubblica una richiesta',
      proLink: 'Sei un professionista? Scopri le opportunità',
      searchWhat: 'Cosa stai cercando?',
      searchWhatPlaceholder: 'Disciplina, razza o parola chiave',
      searchWhere: 'Dove?',
      searchWherePlaceholder: 'Bologna, Parigi, Chicago...',
      advancedFilters: 'Filtri avanzati',
      searchDiscipline: 'Disciplina',
      searchCity: 'Città o area',
      searchDate: 'Data indicativa',
      searchLanguage: 'Lingua',
      allDisciplines: 'Tutte le discipline',
      allCities: 'Tutte le città',
      allLanguages: 'Tutte le lingue',
      actionFind: 'Cerca',
      demoScenarioCta: 'Carica scenario demo: Mantrailing Bologna',
      quickAccessTitle: 'Accessi rapidi per tipologia di esigenza',
      quickAccess: {
        findPro: {
          title: 'Cerco un professionista',
          desc: 'Addestratori ed educatori con qualifiche dichiarate o verificate.',
        },
        findBreeder: {
          title: 'Cerco un allevamento',
          desc: 'Allevamenti responsabili, riproduttori, test e cucciolate.',
        },
        wantDog: {
          title: 'Vorrei prendere un cane',
          desc: 'Orientamento privato su orari e stile di vita prima della scelta.',
        },
        findExperience: {
          title: "Cerco un'esperienza",
          desc: 'Stage ed eventi pratici, anche come uditore senza cane.',
        },
        organizeActivity: {
          title: "Vorrei organizzare un'attività",
          desc: 'Unisci richieste locali per portare un docente nella tua zona.',
        },
      },
      collectiveTitle: 'Porta un professionista nella tua città',
      collectiveSubtitle:
        'Vorresti partecipare a uno stage, ma nella tua zona non viene organizzato? Unisciti ad altri appassionati e aiutaci a renderlo possibile.',
      formingTitle: 'Esperienze ed eventi in formazione',
      formingSubtitle:
        'Proposte con sede e quota definite in attesa del numero minimo di adesioni esplicite.',
      professionalsTitle: 'Professionisti da scoprire',
      professionalsSubtitle:
        'Profili indipendenti tra Italia, Francia e Stati Uniti con disponibilità distinta per servizio.',
      breedersTitle: 'Allevamenti e cucciolate',
      breedersSubtitle:
        'Selezione trasparente e colloqui conoscitivi senza graduatorie automatiche né compravendita diretta.',
      confirmedTitle: 'Prossimi eventi confermati',
      confirmedSubtitle:
        'Appuntamenti già confermati con posti distinti per binomi con cane e uditori.',
      magazineTitle: 'Articoli e approfondimenti',
      magazineSubtitle:
        'Guide pratiche sul campo collegate direttamente a richieste attive e professionisti.',
      forProsEyebrow: 'Per addestratori e allevatori',
      forProsTitle: 'Trasforma la domanda territoriale in attività sostenibili',
      forProsBody:
        'Visualizza l’interesse aggregato nella tua area senza esporre i budget privati dei partecipanti, proponi condizioni chiare e conferma solo al raggiungimento della soglia minima.',
      forProsCta: 'Scopri le opportunità professionali',
    },
    collectiveCard: {
      interested: 'Interessati',
      explicitAdhesions: 'Adesioni esplicite',
      minThreshold: 'Soglia minima',
      missingToMin: 'Mancanti al minimo',
      trainerTbd: 'Docente da definire',
      priceTbd: 'Quota da proporre',
      openDetails: 'Esamina e aderisci',
      joinDemand: 'Unisciti alla domanda',
      proposeTerms: 'Proponi condizioni',
      states: {
        collecting_interest: 'Raccolta interesse',
        proposal_available: 'Proposta disponibile',
        adhesions_open: 'Adesioni aperte',
        threshold_reached: 'Soglia raggiunta',
        confirmed: 'Evento confermato',
        waitlist: 'Lista di attesa',
        completed: 'Evento concluso',
        cancelled: 'Evento annullato',
      },
    },
    emptySearch: {
      title: 'Non hai trovato quello che cerchi?',
      body: 'Trasforma questa ricerca in una richiesta attiva: conserviamo automaticamente i filtri selezionati per aggregare altre persone interessate nella tua zona.',
      cta: 'Crea una richiesta',
      auditorHint: 'Puoi partecipare anche senza cane come uditore.',
    },
    statuses: {
      active: 'Attiva',
      paused: 'In pausa',
      withdrawn: 'Ritirata',
      expired: 'Scaduta',
      open: 'Aperta',
      accepted: 'Accettata',
      closed: 'Chiusa',
      submitted: 'Inviata',
      waitlist_offered: 'Lista d’attesa proposta',
      waitlist_accepted: 'In lista d’attesa',
      interview_invited: 'Invito al colloquio',
      mutual_accepted: 'Colloquio confermato',
      group_meeting_invited: 'Invito incontro di gruppo',
      group_meeting_accepted: 'Incontro confermato',
      declined: 'Rifiutata',
      pending: 'In attesa',
      authorized: 'Autorizzato',
      revoked: 'Revocato',
      available: 'Disponibile',
      reserved: 'Riservato',
      handed_over: 'Scheda trasferita',
      planned: 'Programmata',
      expecting: 'In attesa',
      born: 'Nata',
      applications_open: 'Candidature aperte',
      applications_closed: 'Candidature chiuse',
      assigned: 'Assegnata',
      historical: 'Storica',
      adhered: 'Adesione confermata',
      interested: 'Interessato',
      reconfirmation_needed: 'Richiede nuova conferma',
      waitlist: 'Lista di attesa',
      cancelled: 'Annullata',
    },
    common: {
      verified: 'Verificata',
      declared: 'Dichiarata',
      source: 'Fonte',
      withDog: 'Con cane',
      auditor: 'Uditore (senza cane)',
      minThreshold: 'Soglia minima',
      spotsLeft: 'Posti liberi',
      openProfile: 'Apri profilo',
      readArticle: 'Leggi articolo',
      back: 'Indietro',
      save: 'Salva',
      cancel: 'Annulla',
      withdraw: 'Ritira',
      confirm: 'Conferma',
      accept: 'Accetta',
      decline: 'Rifiuta',
      close: 'Chiudi',
      privateNotice: 'Dato privato: mai mostrato individualmente agli altri utenti.',
      demoDataNote: 'Dati dimostrativi simulati localmente.',
    },
  },
  en: {
    brandTagline: 'Connecting the canine world.',
    nav: {
      home: 'Home',
      explore: 'Explore',
      professionals: 'Professionals',
      breeders: 'Breeders',
      events: 'Events',
      magazine: 'Magazine',
      publishRequest: 'Post request',
      requestShort: 'Request',
      profile: 'Profile',
      orientation: 'Orientation',
      more: 'Menu',
    },
    demoMenu: {
      button: 'Demo mode',
      badge: 'Local simulation',
      notice:
        'All profiles, budgets, and activities belong to a local browser simulation persisted in localStorage.',
      accountSection: '1. Switch demo account',
      roleSection: '2. Switch active role on same account',
      cumulativeSection: 'Enabled roles on this account',
      scenarioBtn: 'Demo scenario: Bologna Mantrailing (May 15, 2027)',
      reset: 'Reset demo data',
      roles: {
        owner: 'Owner',
        non_owner: 'Non-owner',
        trainer: 'Trainer',
        breeder: 'Breeder',
      },
    },
    home: {
      heroEyebrow: 'Independent international canine platform',
      heroTitle: 'The canine world, closer to you.',
      heroSubtitle:
        'Find verified trainers and breeders, discover hands-on workshops, and connect with people who share your dedication to dogs.',
      ctaPrimary: 'Explore Kynexa',
      ctaSecondary: 'Post a request',
      proLink: 'Are you a professional? Explore opportunities',
      searchWhat: 'What are you looking for?',
      searchWhatPlaceholder: 'Discipline, breed, or keyword',
      searchWhere: 'Where?',
      searchWherePlaceholder: 'Bologna, Paris, Chicago...',
      advancedFilters: 'Advanced filters',
      searchDiscipline: 'Discipline',
      searchCity: 'City or region',
      searchDate: 'Target date',
      searchLanguage: 'Language',
      allDisciplines: 'All disciplines',
      allCities: 'All cities',
      allLanguages: 'All languages',
      actionFind: 'Search',
      demoScenarioCta: 'Load demo scenario: Bologna Mantrailing',
      quickAccessTitle: 'Quick paths by goal',
      quickAccess: {
        findPro: {
          title: 'Find a professional',
          desc: 'Trainers and behavior specialists with declared or verified credentials.',
        },
        findBreeder: {
          title: 'Find a breeder',
          desc: 'Transparent breeding programs, health records, and litters.',
        },
        wantDog: {
          title: 'Thinking about getting a dog',
          desc: 'Private lifestyle & schedule orientation before applying.',
        },
        findExperience: {
          title: 'Find an experience',
          desc: 'Practical workshops and field days, also open to auditors.',
        },
        organizeActivity: {
          title: 'Organize a local activity',
          desc: 'Aggregate local demand to bring an expert to your city.',
        },
      },
      collectiveTitle: 'Bring a specialist to your city',
      collectiveSubtitle:
        'Want to attend a workshop that is not offered in your area yet? Join other enthusiasts and help make it happen.',
      formingTitle: 'Forming workshops & open proposals',
      formingSubtitle:
        'Proposals with venue and fee set, waiting to reach minimum explicit confirmations.',
      professionalsTitle: 'Professionals to discover',
      professionalsSubtitle:
        'Independent profiles across Italy, France, and the US with service-specific availability.',
      breedersTitle: 'Breeders & litters',
      breedersSubtitle:
        'Transparent selection and mutual interviews with no automated rankings or direct animal sales.',
      confirmedTitle: 'Upcoming confirmed events',
      confirmedSubtitle:
        'Confirmed field days with separate spots for dog teams and auditors.',
      magazineTitle: 'Field articles & guides',
      magazineSubtitle:
        'Practical guides linked directly to active local demands and specialists.',
      forProsEyebrow: 'For trainers & breeders',
      forProsTitle: 'Turn local demand into sustainable field work',
      forProsBody:
        'Review anonymized demand in your area without seeing individual budgets, set clear terms, and confirm events only once minimum enrollment is met.',
      forProsCta: 'Explore professional opportunities',
    },
    collectiveCard: {
      interested: 'Interested',
      explicitAdhesions: 'Explicit confirmations',
      minThreshold: 'Min threshold',
      missingToMin: 'Needed for min',
      trainerTbd: 'Trainer TBD',
      priceTbd: 'Fee to be proposed',
      openDetails: 'Review & join',
      joinDemand: 'Join local demand',
      proposeTerms: 'Propose terms',
      states: {
        collecting_interest: 'Collecting interest',
        proposal_available: 'Proposal available',
        adhesions_open: 'Registrations open',
        threshold_reached: 'Threshold reached',
        confirmed: 'Confirmed event',
        waitlist: 'Waitlist',
        completed: 'Completed event',
        cancelled: 'Cancelled event',
      },
    },
    emptySearch: {
      title: "Didn't find what you're looking for?",
      body: 'Convert this search into an active request: your selected filters stay prefilled so other local participants can join.',
      cta: 'Create a request',
      auditorHint: 'Works without a dog as an auditor too.',
    },
    statuses: {
      active: 'Active',
      paused: 'Paused',
      withdrawn: 'Withdrawn',
      expired: 'Expired',
      open: 'Open',
      accepted: 'Accepted',
      closed: 'Closed',
      submitted: 'Submitted',
      waitlist_offered: 'Waitlist offered',
      waitlist_accepted: 'On waitlist',
      interview_invited: 'Interview invited',
      mutual_accepted: 'Interview confirmed',
      group_meeting_invited: 'Group meeting invited',
      group_meeting_accepted: 'Group meeting confirmed',
      declined: 'Declined',
      pending: 'Pending',
      authorized: 'Authorized',
      revoked: 'Revoked',
      available: 'Available',
      reserved: 'Reserved',
      handed_over: 'Card transferred',
      planned: 'Planned',
      expecting: 'Expecting',
      born: 'Born',
      applications_open: 'Applications open',
      applications_closed: 'Applications closed',
      assigned: 'Assigned',
      historical: 'Historical',
      adhered: 'Confirmed',
      interested: 'Interested',
      reconfirmation_needed: 'Re-confirmation required',
      waitlist: 'Waitlist',
      cancelled: 'Cancelled',
    },
    common: {
      verified: 'Verified',
      declared: 'Declared',
      source: 'Source',
      withDog: 'With dog',
      auditor: 'Auditor (no dog)',
      minThreshold: 'Min threshold',
      spotsLeft: 'Spots left',
      openProfile: 'View profile',
      readArticle: 'Read article',
      back: 'Back',
      save: 'Save',
      cancel: 'Cancel',
      withdraw: 'Withdraw',
      confirm: 'Confirm',
      accept: 'Accept',
      decline: 'Decline',
      close: 'Close',
      privateNotice: 'Private field: never shown individually to other users.',
      demoDataNote: 'Simulated local demo data.',
    },
  },
};
