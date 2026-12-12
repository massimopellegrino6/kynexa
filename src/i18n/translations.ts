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
      accountLogin: string;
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
      heroTitleLine1: string;
      heroTitleLine2: string;
      heroSubtitle: string;
      ctaPrimary: string;
      ctaSecondary: string;
      proLink: string;
      liveBar: {
        viewProposal: string;
        adhesionsOf: string;
        adhesionsSuffix: string;
        interestedSuffix: string;
        withPrefix: string;
      };
      howItWorks: {
        eyebrow: string;
        title: string;
        cta: string;
        steps: {
          num: string;
          title: string;
          desc: string;
        }[];
      };
      paths: {
        title: string;
        withDogTitle: string;
        withDogDesc: string;
        beforeDogTitle: string;
        beforeDogDesc: string;
        asProTitle: string;
        asProDesc: string;
      };
      eventsSection: {
        title: string;
        titleDiscover: string;
        viewAll: string;
        subtitle: string;
      };
      professionalsSection: {
        eyebrow: string;
        title: string;
        subtitle: string;
        requestInCityCta: string;
      };
      breedersSection: {
        eyebrow: string;
        title: string;
        body: string;
        ctaBreeders: string;
        ctaLitters: string;
        ctaPrepare: string;
      };
      digitalIdentitySection: {
        eyebrow: string;
        title: string;
        subtitle: string;
        openCard: string;
        stages: string[];
      };
      magazineSection: {
        eyebrow: string;
        title: string;
        subtitle: string;
        allArticles: string;
      };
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
      accountLogin: 'Profilo',
    },
    demoMenu: {
      button: 'Demo',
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
      heroEyebrow: 'KYNEXA  /  CONNECTING THE CANINE WORLD',
      heroTitle: 'La cinofilia, connessa.',
      heroTitleLine1: 'La cinofilia,',
      heroTitleLine2: 'connessa.',
      heroSubtitle:
        'Persone, competenze ed esperienze. Un nuovo modo di vivere il mondo dei cani.',
      ctaPrimary: 'Esplora Kynexa',
      ctaSecondary: 'Scopri come funziona',
      proLink: 'Sei un professionista? Scopri le opportunità',
      liveBar: {
        viewProposal: 'Vedi proposta',
        adhesionsOf: 'di',
        adhesionsSuffix: 'adesioni',
        interestedSuffix: 'interessati nella zona',
        withPrefix: 'Con',
      },
      howItWorks: {
        eyebrow: '01  /  COME FUNZIONA',
        title: 'Uno stage nasce da qui.',
        cta: 'Proponi uno stage',
        steps: [
          {
            num: '01',
            title: 'Scegli un esperto',
            desc: 'Esplora i profili verificati o segnala il docente che vorresti portare nella tua città.',
          },
          {
            num: '02',
            title: 'Trova il tuo gruppo',
            desc: 'Unisci la tua richiesta ad altri binomi e uditori compatibili per disciplina e periodo.',
          },
          {
            num: '03',
            title: 'Conferma la data',
            desc: 'Quando il professionista fissa sede e quota e si raggiunge la soglia minima, l’evento parte.',
          },
        ],
      },
      paths: {
        title: 'Da dove vuoi partire?',
        withDogTitle: 'Con il mio cane',
        withDogDesc:
          'Stage territoriali, discipline olfattive e collaborazioni mirate vicino a te.',
        beforeDogTitle: 'Prima di accoglierlo',
        beforeDogDesc:
          'Orientamento privato sui tempi quotidiani e partecipazione come uditore senza cane.',
        asProTitle: 'Come professionista',
        asProDesc:
          'Leggi la domanda aggregata reale e trasforma gli interessi locali in nuovi stage.',
      },
      eventsSection: {
        title: 'Incontri vicini a te.',
        titleDiscover: 'Scopri cosa sta nascendo.',
        viewAll: 'Tutti gli eventi',
        subtitle:
          'Dalle proposte in formazione agli stage confermati al raggiungimento del numero minimo.',
      },
      professionalsSection: {
        eyebrow: '02  /  ESPERTI SUL CAMPO',
        title: 'Le persone che fanno la differenza.',
        subtitle:
          'Addestratori ed educatori indipendenti con qualifiche verificate o dichiarate tra Italia, Francia e Stati Uniti.',
        requestInCityCta: 'Vorrei questo professionista nella mia città',
      },
      breedersSection: {
        eyebrow: '03  /  ALLEVAMENTI RESPONSABILI',
        title: 'La vostra storia inizia prima di incontrarvi.',
        body: 'Selezione trasparente, test sanitari documentati e dialoghi conoscitivi autentici: nessuna graduatoria automatica delle famiglie, nessun recapito condiviso prima dell’accordo reciproco.',
        ctaBreeders: 'Scopri gli allevamenti',
        ctaLitters: 'Esplora le cucciolate',
        ctaPrepare: 'Preparati ad accogliere un cane',
      },
      digitalIdentitySection: {
        eyebrow: '04  /  IDENTITÀ DIGITALE',
        title: 'Una vita intera da raccontare.',
        subtitle:
          'Una traccia continua dalla nascita alle esperienze sul campo, con permessi granulari sotto il pieno controllo del proprietario.',
        openCard: 'Apri scheda pubblica dimostrativa',
        stages: [
          'Nascita',
          'Ingresso in famiglia',
          'Prime esperienze',
          'Percorsi formativi',
          'Attività',
          'Traguardi',
          'Diario',
        ],
      },
      magazineSection: {
        eyebrow: '05  /  STORIE E APPROFONDIMENTI',
        title: 'Voci dal campo.',
        subtitle:
          'Approfondimenti firmati da docenti e allevatori, collegati direttamente a proposte e richieste attive.',
        allArticles: 'Sfoglia il Magazine',
      },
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
      forProsEyebrow: '06  /  PER PROFESSIONISTI',
      forProsTitle: 'La tua competenza può arrivare più lontano.',
      forProsBody:
        'Visualizza l’interesse aggregato nella tua area senza esporre i budget privati dei partecipanti, proponi condizioni chiare e conferma l’evento solo al raggiungimento della soglia minima.',
      forProsCta: 'Scopri le opportunità',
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
      accountLogin: 'Profile',
    },
    demoMenu: {
      button: 'Demo',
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
      heroEyebrow: 'KYNEXA  /  CONNECTING THE CANINE WORLD',
      heroTitle: 'The canine world, connected.',
      heroTitleLine1: 'The canine world,',
      heroTitleLine2: 'connected.',
      heroSubtitle:
        'People, expertise, and shared experiences. A new way to live the canine world.',
      ctaPrimary: 'Explore Kynexa',
      ctaSecondary: 'See how it works',
      proLink: 'Are you a professional? Explore opportunities',
      liveBar: {
        viewProposal: 'View proposal',
        adhesionsOf: 'of',
        adhesionsSuffix: 'confirmations',
        interestedSuffix: 'interested nearby',
        withPrefix: 'With',
      },
      howItWorks: {
        eyebrow: '01  /  HOW IT WORKS',
        title: 'A workshop begins here.',
        cta: 'Propose a workshop',
        steps: [
          {
            num: '01',
            title: 'Choose an expert',
            desc: 'Browse verified specialists or signal the instructor you would love to bring to your city.',
          },
          {
            num: '02',
            title: 'Find your group',
            desc: 'Combine your demand with compatible dog teams and auditors nearby by discipline and date.',
          },
          {
            num: '03',
            title: 'Confirm the date',
            desc: 'Once the trainer sets venue and fee and explicit confirmations meet the threshold, the day is on.',
          },
        ],
      },
      paths: {
        title: 'Where would you like to begin?',
        withDogTitle: 'With my dog',
        withDogDesc:
          'Local workshops, scent work, and tailored field sessions with verified experts.',
        beforeDogTitle: 'Before welcoming a dog',
        beforeDogDesc:
          'Private lifestyle and routine orientation plus auditor access without a dog.',
        asProTitle: 'As a professional',
        asProDesc:
          'Read real aggregated local demand and turn shared interest into confirmed field days.',
      },
      eventsSection: {
        title: 'Gatherings near you.',
        titleDiscover: 'Discover what is taking shape.',
        viewAll: 'All events',
        subtitle:
          'From forming proposals to confirmed field dates once minimum enrollment is met.',
      },
      professionalsSection: {
        eyebrow: '02  /  FIELD SPECIALISTS',
        title: 'The people who make the difference.',
        subtitle:
          'Independent trainers and educators with verified or declared credentials across Italy, France, and the US.',
        requestInCityCta: 'Request this specialist in my city',
      },
      breedersSection: {
        eyebrow: '03  /  RESPONSIBLE BREEDERS',
        title: 'Your story begins before you meet.',
        body: 'Transparent selection, documented parent health records, and genuine introductory dialogue: no automated family rankings, no contact exposure prior to mutual agreement.',
        ctaBreeders: 'Explore breeders',
        ctaLitters: 'Browse litters',
        ctaPrepare: 'Prepare to welcome a dog',
      },
      digitalIdentitySection: {
        eyebrow: '04  /  DIGITAL IDENTITY',
        title: 'A whole life to tell.',
        subtitle:
          'A living record from birth through field milestones, protected by granular owner-controlled permissions.',
        openCard: 'Open public demo card',
        stages: [
          'Birth',
          'Joining the family',
          'First experiences',
          'Training paths',
          'Activities',
          'Milestones',
          'Field diary',
        ],
      },
      magazineSection: {
        eyebrow: '05  /  STORIES & FIELD NOTES',
        title: 'Voices from the field.',
        subtitle:
          'Practical essays authored by verified instructors and breeders, linked to real local demands.',
        allArticles: 'Browse Magazine',
      },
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
      forProsEyebrow: '06  /  FOR PROFESSIONALS',
      forProsTitle: 'Your expertise can reach further.',
      forProsBody:
        'Review anonymized demand in your area without seeing individual budgets, set clear terms, and confirm events only once minimum enrollment is met.',
      forProsCta: 'Explore opportunities',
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
