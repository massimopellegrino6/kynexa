import {Language} from '../types/kynexa';

export const copy: Record<
  Language,
  {
    brandTagline: string;
    nav: {
      home: string;
      explore: string;
      requests: string;
      events: string;
      breeders: string;
      magazine: string;
      dashboard: string;
    };
    demoBar: {
      label: string;
      cumulative: string;
      reset: string;
      resetConfirm: string;
      roles: {
        owner: string;
        non_owner: string;
        trainer: string;
        breeder: string;
      };
    };
    home: {
      heroEyebrow: string;
      heroTitle: string;
      heroSubtitle: string;
      searchDiscipline: string;
      searchCity: string;
      searchDate: string;
      searchLanguage: string;
      allDisciplines: string;
      allCities: string;
      allLanguages: string;
      actionFind: string;
      actionRequest: string;
      actionCreate: string;
      groupsTitle: string;
      groupsSubtitle: string;
      agendaTitle: string;
      agendaSubtitle: string;
      profilesTitle: string;
      profilesSubtitle: string;
      magazineTitle: string;
      magazineSubtitle: string;
      orientationCtaTitle: string;
      orientationCtaBody: string;
      orientationCtaBtn: string;
    };
    emptySearch: {
      title: string;
      body: string;
      cta: string;
      auditorHint: string;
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
    };
  }
> = {
  it: {
    brandTagline: 'Connecting the canine world',
    nav: {
      home: 'Home',
      explore: 'Esplora',
      requests: 'Richieste',
      events: 'Eventi',
      breeders: 'Allevamenti',
      magazine: 'Magazine',
      dashboard: 'Dashboard',
    },
    demoBar: {
      label: 'Vista demo',
      cumulative: 'Ruoli account',
      reset: 'Reset demo',
      resetConfirm: 'Dati demo ripristinati allo stato iniziale.',
      roles: {
        owner: 'Proprietario',
        non_owner: 'Non proprietario',
        trainer: 'Addestratore',
        breeder: 'Allevatore',
      },
    },
    home: {
      heroEyebrow: 'Piattaforma cinofila internazionale indipendente',
      heroTitle: 'Cosa vorresti fare con il tuo cane?',
      heroSubtitle:
        'Parti da una domanda reale vicino a te: unisci richieste compatibili per far nascere uno stage, chiedi un esperto nella tua città o preparati prima di accogliere un cane.',
      searchDiscipline: 'Disciplina o percorso',
      searchCity: 'Città o area',
      searchDate: 'Data indicativa',
      searchLanguage: 'Lingua',
      allDisciplines: 'Tutte le discipline',
      allCities: 'Tutte le città',
      allLanguages: 'Tutte le lingue',
      actionFind: 'Trova',
      actionRequest: 'Richiedi',
      actionCreate: 'Crea',
      groupsTitle: 'Gruppi in formazione con soglia reale',
      groupsSubtitle:
        'Ogni proposta nasce dalla domanda aggregata. Il docente conferma solo al raggiungimento del minimo aderenti.',
      agendaTitle: 'Agenda confermata',
      agendaSubtitle:
        'Stage e giornate pratiche già confermate a Bologna, Parigi e Chicago, con posti distinti per binomi e uditori.',
      profilesTitle: 'Professionisti e allevamenti',
      profilesSubtitle:
        'Qualifiche dichiarate o verificate con fonte e data. Nessun vantaggio a pagamento nella verifica.',
      magazineTitle: 'Magazine operativo',
      magazineSubtitle:
        'Guide pratiche sul campo collegate a professionisti, richieste attive e giornate formative.',
      orientationCtaTitle: 'Non hai ancora un cane?',
      orientationCtaBody:
        'Partecipa agli stage come uditore, esplora il percorso di orientamento privato su orari e impegni, oppure candidati presso allevamenti verificati senza inventare un profilo cane.',
      orientationCtaBtn: 'Apri percorso di orientamento',
    },
    emptySearch: {
      title: 'Nessun evento confermato con questi filtri',
      body: 'Puoi trasformare subito questa ricerca in una domanda attiva: i filtri selezionati restano compilati e puoi includere città vicine o partecipare da uditore.',
      cta: 'Trasforma ricerca in richiesta attiva',
      auditorHint: 'Funziona anche senza cane, come uditore.',
    },
    common: {
      verified: 'Verificata',
      declared: 'Dichiarata',
      source: 'Fonte',
      withDog: 'Con cane',
      auditor: 'Uditore (senza cane)',
      minThreshold: 'Minimo richiesto',
      spotsLeft: 'Posti disponibili',
      openProfile: 'Apri profilo',
      readArticle: 'Leggi guida completa',
      back: 'Indietro',
      save: 'Salva',
      cancel: 'Annulla',
      withdraw: 'Ritira',
      confirm: 'Conferma',
      accept: 'Accetta',
      decline: 'Rifiuta',
      close: 'Chiudi',
      privateNotice: 'Dato privato: mai visibile agli altri utenti o nei profili pubblici.',
    },
  },
  en: {
    brandTagline: 'Connecting the canine world',
    nav: {
      home: 'Home',
      explore: 'Explore',
      requests: 'Requests',
      events: 'Events',
      breeders: 'Breeders',
      magazine: 'Magazine',
      dashboard: 'Dashboard',
    },
    demoBar: {
      label: 'Demo view',
      cumulative: 'Account roles',
      reset: 'Reset demo',
      resetConfirm: 'Demo data restored to initial state.',
      roles: {
        owner: 'Owner',
        non_owner: 'Non-owner',
        trainer: 'Trainer',
        breeder: 'Breeder',
      },
    },
    home: {
      heroEyebrow: 'Independent international canine platform',
      heroTitle: 'What would you like to do with your dog?',
      heroSubtitle:
        'Start from real local demand: aggregate compatible requests to launch a workshop, bring an expert to your city, or prepare thoughtfully before welcoming a dog.',
      searchDiscipline: 'Discipline or path',
      searchCity: 'City or region',
      searchDate: 'Target date',
      searchLanguage: 'Language',
      allDisciplines: 'All disciplines',
      allCities: 'All cities',
      allLanguages: 'All languages',
      actionFind: 'Find',
      actionRequest: 'Request',
      actionCreate: 'Create',
      groupsTitle: 'Forming groups with real thresholds',
      groupsSubtitle:
        'Every workshop starts from aggregated demand. Trainers confirm only once minimum enrollment is met.',
      agendaTitle: 'Confirmed schedule',
      agendaSubtitle:
        'Confirmed workshops and field days in Bologna, Paris, and Chicago, with separate spots for dogs and auditors.',
      profilesTitle: 'Trainers & breeders',
      profilesSubtitle:
        'Qualifications clearly labeled as declared or verified with source and date. Paid tiers never alter verification.',
      magazineTitle: 'Field Magazine',
      magazineSubtitle:
        'Practical field guides linked directly to verified specialists, active demands, and field days.',
      orientationCtaTitle: 'Do not have a dog yet?',
      orientationCtaBody:
        'Attend workshops as an auditor, run the private schedule orientation before applying, or introduce yourself to verified breeders without inventing a dog profile.',
      orientationCtaBtn: 'Open orientation path',
    },
    emptySearch: {
      title: 'No confirmed events match these filters',
      body: 'Convert this search directly into an active request: your selected filters stay prefilled and you can include nearby cities or join as an auditor.',
      cta: 'Convert search into active request',
      auditorHint: 'Works without a dog too, as an auditor.',
    },
    common: {
      verified: 'Verified',
      declared: 'Declared',
      source: 'Source',
      withDog: 'With dog',
      auditor: 'Auditor (no dog)',
      minThreshold: 'Minimum threshold',
      spotsLeft: 'Spots left',
      openProfile: 'View profile',
      readArticle: 'Read full guide',
      back: 'Back',
      save: 'Save',
      cancel: 'Cancel',
      withdraw: 'Withdraw',
      confirm: 'Confirm',
      accept: 'Accept',
      decline: 'Decline',
      close: 'Close',
      privateNotice: 'Private field: never shown to other users or on public profiles.',
    },
  },
};
