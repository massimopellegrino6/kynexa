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
      academy: string;
      professionals: string;
      breeders: string;
      community: string;
      events: string;
      activities: string;
      magazine: string;
      publishRequest: string;
      requestShort: string;
      profile: string;
      myArea: string;
      personalArea: string;
      trainerWorkspace: string;
      breederWorkspace: string;
      search: string;
      demoTools: string;
      backToSite: string;
      orientation: string;
      more: string;
      accountLogin: string;
      signIn: string;
      start: string;
      exploreMenu: {
        allLabel: string;
        allDesc: string;
        eventsLabel: string;
        eventsDesc: string;
        requestsLabel: string;
        requestsDesc: string;
      };
      breedersMenu: {
        littersLabel: string;
        littersDesc: string;
        kennelsLabel: string;
        kennelsDesc: string;
        orientationLabel: string;
        orientationDesc: string;
      };
      communityMenu: {
        formingLabel: string;
        formingDesc: string;
        requestLabel: string;
        requestDesc: string;
      };
      mobileSections: {
        primary: string;
        secondary: string;
        account: string;
      };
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
      v2: {
        heroTitleLine1: string;
        heroTitleLine2: string;
        heroSubtitle: string;
        heroCtaPrimary: string;
        heroCtaSecondary: string;
        academy: {
          eyebrow: string;
          title: string;
          allCourses: string;
          comingSoonBadge: string;
          comingSoonTitle: string;
          comingSoonBody: string;
          instructorLabel: string;
          modulesLabel: string;
          goToExplore: string;
        };
        litters: {
          eyebrow: string;
          title: string;
          body: string;
          ctaPrimary: string;
          ctaSecondary: string;
        };
        experiences: {
          eyebrow: string;
          title: string;
          subtitle: string;
          ctaAll: string;
          cityFilterLabel: string;
          allCities: string;
          tabs: {
            forming: string;
            confirmed: string;
            demands: string;
          };
          emptyTab: string;
          demandMissingTitle: string;
          demandMissingBody: string;
          demandMissingCta: string;
        };
        professionals: {
          eyebrow: string;
          title: string;
          subtitle: string;
          ctaAll: string;
          viewProfile: string;
          requestCity: string;
        };
        territory: {
          eyebrow: string;
          title: string;
          body: string;
          cta: string;
          nodes: string[];
        };
        magazine: {
          eyebrow: string;
          title: string;
          subtitle: string;
          ctaAll: string;
        };
        proCta: {
          eyebrow: string;
          title: string;
          body: string;
          ctaPrimary: string;
          ctaSecondary: string;
          switchRoleTitle: string;
          switchRoleBody: string;
          switchRoleConfirm: string;
          modalTitle: string;
          modalDesc: string;
          roleTrainerTitle: string;
          roleTrainerDesc: string;
          roleBreederTitle: string;
          roleBreederDesc: string;
          roleBreederCta: string;
          onboardingNote: string;
          exploreDemoCta: string;
        };
        footer: {
          colExplore: string;
          colCommunity: string;
          colPros: string;
          colKynexa: string;
          linkTrainers: string;
          linkBreeders: string;
          linkEvents: string;
          linkAcademy: string;
          linkRequests: string;
          linkForming: string;
          linkOrientation: string;
          linkMagazine: string;
          linkProDashboard: string;
          linkProRequests: string;
          linkSwitchAccount: string;
          linkResetDemo: string;
          demoDisclaimer: string;
        };
      };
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
      fulfilled: string;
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
      under_evaluation: string;
      available_for_application: string;
      family_selected: string;
      placement_completed: string;
      retained_by_breeder: string;
      unavailable: string;
      planned: string;
      pregnancy_confirmed: string;
      expecting: string;
      born: string;
      growing: string;
      applications_open: string;
      applications_closed: string;
      ready_for_home: string;
      assigned: string;
      completed: string;
      historical: string;
      archived: string;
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
      academy: 'Academy',
      professionals: 'Professionisti',
      breeders: 'Allevamenti',
      community: 'Community',
      events: 'Eventi',
      activities: 'Attività',
      magazine: 'Magazine',
      publishRequest: 'Pubblica richiesta',
      requestShort: 'Richiedi',
      profile: 'Profilo',
      myArea: 'Area Personale',
      personalArea: 'Area personale',
      trainerWorkspace: 'Area addestratore',
      breederWorkspace: 'Area allevatore',
      search: 'Ricerca',
      demoTools: 'Strumenti demo',
      backToSite: 'Torna al sito',
      orientation: 'Orientamento',
      more: 'Menu',
      accountLogin: 'Profilo',
      signIn: 'Accedi',
      start: 'Inizia',
      exploreMenu: {
        allLabel: 'Esplora tutto',
        allDesc: 'Cerca esperienze, professionisti, allevamenti e schede pubbliche',
        eventsLabel: 'Eventi e stage',
        eventsDesc: 'Proposte in formazione e appuntamenti confermati',
        requestsLabel: 'Chiedi un’attività',
        requestsDesc: 'Avvia una nuova domanda collettiva o individuale',
      },
      breedersMenu: {
        littersLabel: 'Cucciolate',
        littersDesc: 'Cucciolate attuali, programmate e storiche con schede dei cuccioli',
        kennelsLabel: 'Allevamenti e cucciolate',
        kennelsDesc: 'Selezione documentata e percorsi conoscitivi responsabili',
        orientationLabel: 'Prima di accogliere un cane',
        orientationDesc: 'Simulazione di routine quotidiana e tempi reali',
      },
      communityMenu: {
        formingLabel: 'Gruppi in formazione',
        formingDesc: 'Unisciti a chi sta raccogliendo adesioni nella tua città',
        requestLabel: 'Proponi una domanda',
        requestDesc: 'Se manca nella tua area, raccogli interesse locale',
      },
      mobileSections: {
        primary: 'Esplora la piattaforma',
        secondary: 'Community e approfondimenti',
        account: 'Profilo e demo',
      },
    },
    demoMenu: {
      button: 'Strumenti demo',
      badge: 'Simulazione locale',
      notice:
        'Tutti i profili, i budget e le attività mostrati appartengono a un ambiente dimostrativo salvato localmente nel browser.',
      accountSection: '1. Seleziona account dimostrativo',
      roleSection: '2. Ruoli operativi attivi su questo account',
      cumulativeSection: 'Ruoli operativi abilitabili (Demo)',
      scenarioBtn: 'Scenario demo: Mantrailing Bologna (15 mag 2027)',
      reset: 'Ripristina dati demo',
      roles: {
        owner: 'Proprietario',
        non_owner: 'In ricerca',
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
      v2: {
        heroTitleLine1: 'Tutto un mondo,',
        heroTitleLine2: 'intorno a loro.',
        heroSubtitle:
          'Dalla scelta del primo cane alle avventure insieme. Trova corsi, allevamenti e professionisti.',
        heroCtaPrimary: 'Esplora Kynexa',
        heroCtaSecondary: 'Scopri i corsi',
        academy: {
          eyebrow: 'ACADEMY',
          title: 'Impara da chi vive la cinofilia.',
          allCourses: 'Tutti i corsi',
          comingSoonBadge: 'Funzionalità Academy in arrivo',
          comingSoonTitle: 'I videocorsi completi arriveranno nella prossima fase.',
          comingSoonBody:
            'Questa è un’anteprima dei percorsi formativi curati dai docenti della community. Nel frattempo puoi già scoprire i professionisti sul campo e partecipare a stage ed eventi reali.',
          instructorLabel: 'Docente di riferimento',
          modulesLabel: 'Programma previsto',
          goToExplore: 'Esplora eventi e docenti',
        },
        litters: {
          eyebrow: 'ALLEVAMENTI E CUCCIOLATE',
          title: 'Una storia che continua anche a casa.',
          body: 'Segui la crescita dei cuccioli e resta in contatto con l’allevatore.',
          ctaPrimary: 'Esplora le cucciolate',
          ctaSecondary: 'Trova un allevamento',
        },
        experiences: {
          eyebrow: 'ESPERIENZE',
          title: 'Il prossimo passo, insieme.',
          subtitle:
            'Proposte sul territorio, gruppi in formazione al raggiungimento della soglia minima ed eventi già confermati.',
          ctaAll: 'Esplora tutte le esperienze',
          cityFilterLabel: 'Filtra per città',
          allCities: 'Tutte le città',
          tabs: {
            forming: 'Gruppi in formazione',
            confirmed: 'Eventi confermati',
            demands: 'Richieste aperte',
          },
          emptyTab: 'Nessuna attività trovata per questo filtro territoriale.',
          demandMissingTitle: 'Non trovi quello che cerchi nella tua città?',
          demandMissingBody:
            'Apri una richiesta attiva: conserviamo i tuoi criteri in forma privata e li aggreghiamo alle persone compatibili della tua zona.',
          demandMissingCta: 'Richiedi un’attività',
        },
        professionals: {
          eyebrow: 'PROFESSIONISTI',
          title: 'Le persone giuste fanno la differenza.',
          subtitle:
            'Addestratori ed educatori indipendenti tra Italia, Francia e Stati Uniti con competenze e metodologie dichiarate.',
          ctaAll: 'Trova un professionista',
          viewProfile: 'Apri profilo',
          requestCity: 'Richiedi nella tua città',
        },
        territory: {
          eyebrow: 'RETE TERRITORIALE',
          title: 'La cinofilia, connessa.',
          body: 'Dall’Emilia-Romagna a Parigi e Chicago: interessi individuali che diventano esperienze reali vicino a te.',
          cta: 'Esplora sulla mappa',
          nodes: ['Bologna', 'Modena', 'Parigi', 'Chicago'],
        },
        magazine: {
          eyebrow: 'KYNEXA MAGAZINE',
          title: 'Conoscere per capirsi meglio.',
          subtitle:
            'Approfondimenti editoriali curati da istruttori e allevatori, collegati a esperienze reali sul territorio.',
          ctaAll: 'Leggi il Magazine',
        },
        proCta: {
          eyebrow: 'PER I PROFESSIONISTI',
          title: 'Fai parte del mondo cinofilo?',
          body: 'Porta le tue competenze su Kynexa, leggi l’interesse aggregato della tua area e trasforma la domanda locale in stage confermati.',
          ctaPrimary: 'Entra come professionista',
          ctaSecondary: 'Richiedi uno stage',
          switchRoleTitle: 'Passa alla tua area professionale',
          switchRoleBody:
            'Il tuo account dispone già del ruolo Addestratore. Vuoi attivarlo ora per aprire la dashboard professionale?',
          switchRoleConfirm: 'Passa all’area professionale',
          modalTitle: 'Porta la tua esperienza su Kynexa.',
          modalDesc:
            'Scopri come entrare nella community professionale e far conoscere le tue attività.',
          roleTrainerTitle: 'Educatore o addestratore',
          roleTrainerDesc:
            'Leggi l’interesse aggregato della tua zona, proponi stage con soglia minima e ricevi incarichi individuali.',
          roleBreederTitle: 'Allevatore',
          roleBreederDesc:
            'Presenta riproduttori, test sanitari documentati e cucciolate con colloqui conoscitivi trasparenti.',
          roleBreederCta: 'Scopri gli allevamenti',
          onboardingNote:
            'In questo prototipo locale l’abilitazione di nuovi profili professionali verrà aperta nelle prossime fasi. Il tuo account attuale rimane invariato.',
          exploreDemoCta: 'Esplora la demo professionale',
        },
        footer: {
          colExplore: 'Esplora',
          colCommunity: 'Community',
          colPros: 'Per i professionisti',
          colKynexa: 'Kynexa',
          linkTrainers: 'Professionisti',
          linkBreeders: 'Allevamenti e cucciolate',
          linkEvents: 'Eventi ed esperienze',
          linkAcademy: 'Academy',
          linkRequests: 'Richiedi un’attività',
          linkForming: 'Gruppi in formazione',
          linkOrientation: 'Prima di accogliere un cane',
          linkMagazine: 'Magazine',
          linkProDashboard: 'Area professionista',
          linkProRequests: 'Domanda territoriale',
          linkSwitchAccount: 'Cambia profilo demo',
          linkResetDemo: 'Ripristina dati demo',
          demoDisclaimer: 'Prototipo interattivo con dati dimostrativi salvati localmente.',
        },
      },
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
      fulfilled: 'Soddisfatta',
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
      under_evaluation: 'In valutazione',
      available_for_application: 'Disponibile per conoscenza',
      family_selected: 'Famiglia individuata',
      placement_completed: 'In famiglia',
      retained_by_breeder: 'Resta in allevamento',
      unavailable: 'Non disponibile',
      planned: 'Programmata',
      pregnancy_confirmed: 'Gravidanza confermata',
      expecting: 'In attesa',
      born: 'Nata',
      growing: 'In crescita',
      applications_open: 'Candidature aperte',
      applications_closed: 'Candidature chiuse',
      ready_for_home: 'Pronta per le famiglie',
      assigned: 'Assegnata',
      completed: 'Completata',
      historical: 'Storica',
      archived: 'Archiviata',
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
      academy: 'Academy',
      professionals: 'Professionals',
      breeders: 'Breeders',
      community: 'Community',
      events: 'Events',
      activities: 'Activities',
      magazine: 'Magazine',
      publishRequest: 'Post request',
      requestShort: 'Request',
      profile: 'Profile',
      myArea: 'My area',
      personalArea: 'Personal area',
      trainerWorkspace: 'Trainer workspace',
      breederWorkspace: 'Breeder workspace',
      search: 'Search',
      demoTools: 'Demo tools',
      backToSite: 'Back to site',
      orientation: 'Orientation',
      more: 'Menu',
      accountLogin: 'Profile',
      signIn: 'Sign in',
      start: 'Get started',
      exploreMenu: {
        allLabel: 'Explore everything',
        allDesc: 'Search workshops, trainers, breeders, and public dog profiles',
        eventsLabel: 'Events & workshops',
        eventsDesc: 'Forming local groups and confirmed field sessions',
        requestsLabel: 'Request an activity',
        requestsDesc: 'Start a group demand or a 1-on-1 specialist request',
      },
      breedersMenu: {
        littersLabel: 'Litters',
        littersDesc: 'Current, planned, and historical litters with individual dog identities',
        kennelsLabel: 'Breeders & litters',
        kennelsDesc: 'Documented selection and responsible matching conversations',
        orientationLabel: 'Before welcoming a dog',
        orientationDesc: 'Daily schedule readiness and routine planning',
      },
      communityMenu: {
        formingLabel: 'Forming groups',
        formingDesc: 'Join local enthusiasts collecting confirmations near you',
        requestLabel: 'Open a new demand',
        requestDesc: 'Turn missing local activities into active group interest',
      },
      mobileSections: {
        primary: 'Explore Kynexa',
        secondary: 'Community & guides',
        account: 'Account & demo mode',
      },
    },
    demoMenu: {
      button: 'Demo tools',
      badge: 'Local simulation',
      notice:
        'All profiles, budgets, and activities belong to a local browser simulation persisted in localStorage.',
      accountSection: '1. Select demo account',
      roleSection: '2. Active operational roles on this account',
      cumulativeSection: 'Toggleable operational roles (Demo)',
      scenarioBtn: 'Demo scenario: Bologna Mantrailing (May 15, 2027)',
      reset: 'Reset demo data',
      roles: {
        owner: 'Owner',
        non_owner: 'Seeking a dog',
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
      v2: {
        heroTitleLine1: 'A whole world,',
        heroTitleLine2: 'built around them.',
        heroSubtitle:
          'From welcoming your first puppy to adventures together. Discover courses, breeders, and trusted trainers.',
        heroCtaPrimary: 'Explore Kynexa',
        heroCtaSecondary: 'Browse courses',
        academy: {
          eyebrow: 'ACADEMY',
          title: 'Learn from people who live dog culture.',
          allCourses: 'All courses',
          comingSoonBadge: 'Academy feature coming soon',
          comingSoonTitle: 'Full video courses are arriving in the next phase.',
          comingSoonBody:
            'This is an editorial preview of upcoming guided courses led by community instructors. Meanwhile, you can explore field professionals and join real local events.',
          instructorLabel: 'Lead instructor',
          modulesLabel: 'Planned outline',
          goToExplore: 'Explore events & trainers',
        },
        litters: {
          eyebrow: 'BREEDERS & LITTERS',
          title: 'A story that continues at home.',
          body: 'Follow puppy growth transparently and stay connected with the breeder.',
          ctaPrimary: 'Browse litters',
          ctaSecondary: 'Find a breeder',
        },
        experiences: {
          eyebrow: 'EXPERIENCES',
          title: 'The next step, together.',
          subtitle:
            'Local field proposals, forming groups working toward minimum enrollment, and confirmed dates.',
          ctaAll: 'Explore all experiences',
          cityFilterLabel: 'Filter by city',
          allCities: 'All cities',
          tabs: {
            forming: 'Forming groups',
            confirmed: 'Confirmed events',
            demands: 'Open demands',
          },
          emptyTab: 'No activities match this city filter right now.',
          demandMissingTitle: 'Not seeing what you need in your city?',
          demandMissingBody:
            'Open an active demand: we keep your filters private and aggregate compatible local participants.',
          demandMissingCta: 'Request an activity',
        },
        professionals: {
          eyebrow: 'PROFESSIONALS',
          title: 'The right people make all the difference.',
          subtitle:
            'Independent trainers and educators across Italy, France, and the US with declared specializations and methodology.',
          ctaAll: 'Find a professional',
          viewProfile: 'Open profile',
          requestCity: 'Request in your city',
        },
        territory: {
          eyebrow: 'CONNECTED TERRITORY',
          title: 'The canine world, connected.',
          body: 'From Emilia-Romagna to Paris and Chicago: shared interests turning into real field experiences near you.',
          cta: 'Explore on the map',
          nodes: ['Bologna', 'Modena', 'Paris', 'Chicago'],
        },
        magazine: {
          eyebrow: 'KYNEXA MAGAZINE',
          title: 'Understanding builds better bonds.',
          subtitle:
            'Practical essays curated by instructors and breeders, connected directly to local field opportunities.',
          ctaAll: 'Read the Magazine',
        },
        proCta: {
          eyebrow: 'FOR PROFESSIONALS',
          title: 'Part of the canine community?',
          body: 'Bring your expertise to Kynexa, read aggregated local interest, and turn shared demand into confirmed workshops.',
          ctaPrimary: 'Join as a professional',
          ctaSecondary: 'Propose a workshop',
          switchRoleTitle: 'Switch to your professional workspace',
          switchRoleBody:
            'Your account already includes the Trainer role. Would you like to switch to it now and open your professional dashboard?',
          switchRoleConfirm: 'Switch to Trainer role',
          modalTitle: 'Bring your expertise to Kynexa.',
          modalDesc:
            'Discover how to join the professional community and share your activities.',
          roleTrainerTitle: 'Educator or trainer',
          roleTrainerDesc:
            'Read anonymized local demand, propose workshops with minimum enrollment, and receive 1-on-1 requests.',
          roleBreederTitle: 'Breeder',
          roleBreederDesc:
            'Share health-tested parents, planned litters, and transparent introductory interviews.',
          roleBreederCta: 'Browse breeders',
          onboardingNote:
            'In this local prototype, new professional onboarding will open in an upcoming phase. Your active account remains unchanged.',
          exploreDemoCta: 'Explore the professional demo',
        },
        footer: {
          colExplore: 'Explore',
          colCommunity: 'Community',
          colPros: 'For professionals',
          colKynexa: 'Kynexa',
          linkTrainers: 'Professionals',
          linkBreeders: 'Breeders & litters',
          linkEvents: 'Events & experiences',
          linkAcademy: 'Academy',
          linkRequests: 'Request an activity',
          linkForming: 'Forming groups',
          linkOrientation: 'Before welcoming a dog',
          linkMagazine: 'Magazine',
          linkProDashboard: 'Professional area',
          linkProRequests: 'Territorial demand',
          linkSwitchAccount: 'Switch demo profile',
          linkResetDemo: 'Reset demo data',
          demoDisclaimer: 'Interactive prototype with locally stored simulated data.',
        },
      },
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
      fulfilled: 'Fulfilled',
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
      under_evaluation: 'Under evaluation',
      available_for_application: 'Open for introduction',
      family_selected: 'Family selected',
      placement_completed: 'With family',
      retained_by_breeder: 'Staying at kennel',
      unavailable: 'Unavailable',
      planned: 'Planned',
      pregnancy_confirmed: 'Pregnancy confirmed',
      expecting: 'Expecting',
      born: 'Born',
      growing: 'Growing',
      applications_open: 'Applications open',
      applications_closed: 'Applications closed',
      ready_for_home: 'Ready for families',
      assigned: 'Assigned',
      completed: 'Completed',
      historical: 'Historical',
      archived: 'Archived',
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
