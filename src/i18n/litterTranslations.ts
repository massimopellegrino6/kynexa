import type {Language} from '../types/kynexa';
import type {
  IndividualPuppyStatus,
  LitterStatus,
  LitterVisibility,
} from '../types/litters';
import type {BreederLitterFilterKey} from '../utils/litterUtils';

export interface LitterCopyBundle {
  navLittersLabel: string;
  navLittersDesc: string;
  statuses: Record<LitterStatus, string>;
  puppyStatuses: Record<IndividualPuppyStatus, string>;
  visibilityLabels: Record<LitterVisibility, string>;
  visibilityDescs: Record<LitterVisibility, string>;
  catalog: {
    eyebrow: string;
    title: string;
    subtitle: string;
    searchPlaceholder: string;
    allBreeds: string;
    allRegions: string;
    statusTabs: {
      all: string;
      upcoming: string;
      born: string;
      applications_open: string;
      historical: string;
    };
    onlyOpenToggle: string;
    activeSectionTitle: string;
    historicalSectionTitle: string;
    historicalSectionSubtitle: string;
    emptyTitle: string;
    emptyBody: string;
    resetFilters: string;
    viewLitterCta: string;
    openApplicationsBadge: string;
    closedApplicationsBadge: string;
    puppiesCountLabel: string;
    expectedCountLabel: string;
    ageLabel: string;
    bornOnLabel: string;
    expectedPeriodLabel: string;
    communityCountLabel: string;
  };
  detail: {
    backToCatalog: string;
    breadcrumbHome: string;
    breadcrumbLitters: string;
    storyHeading: string;
    parentsHeading: string;
    motherLabel: string;
    fatherLabel: string;
    externalParentBadge: string;
    linkedDogBadge: string;
    openDogProfile: string;
    puppiesHeading: string;
    puppiesSubtitle: string;
    noPuppiesYet: string;
    puppiesPrivateNotice: string;
    timelineHeading: string;
    breederHeading: string;
    openBreederProfile: string;
    applyHeading: string;
    applyBody: string;
    applyBodyClosed: string;
    applyBodyHistorical: string;
    applyCta: string;
    alreadyAppliedBadge: string;
    communityHeading: string;
    communityBody: string;
    communityBodyPredisposed: string;
    communityMembersLabel: string;
    communityEnterCta: string;
    selectionCriteriaLabel: string;
  };
  workspace: {
    eyebrow: string;
    title: string;
    subtitle: string;
    newLitterCta: string;
    registerHistoricalCta: string;
    searchPlaceholder: string;
    stats: {
      total: string;
      active: string;
      puppies: string;
      applications: string;
      communities: string;
    };
    filters: Record<BreederLitterFilterKey, string>;
    emptyTitle: string;
    emptyBody: string;
    cardActions: {
      manage: string;
      edit: string;
      publicPreview: string;
      registerBirth: string;
      archive: string;
    };
    managementTabs: {
      overview: string;
      puppies: string;
      applications: string;
      diary: string;
      community: string;
      settings: string;
    };
    diaryPreview: {
      title: string;
      subtitle: string;
      notice: string;
    };
    communityPanel: {
      title: string;
      statusPredisposed: string;
      statusActive: string;
      statusArchived: string;
      membersTitle: string;
      note: string;
    };
    settingsPanel: {
      visibilityTitle: string;
      visibilityHelp: string;
      granularTitle: string;
      showParents: string;
      showPuppies: string;
      showIndividualNames: string;
      showLifecycleHistory: string;
      showFamilyCount: string;
      allowCommunityTeaser: string;
      lifecycleTitle: string;
      archiveBtn: string;
    };
  };
  wizard: {
    createTitle: string;
    editTitle: string;
    historicalTitle: string;
    modeSwitchActive: string;
    modeSwitchHistorical: string;
    steps: string[];
    saveDraft: string;
    publishLitter: string;
    saveChanges: string;
    nextStep: string;
    prevStep: string;
    duplicateWarningTitle: string;
    confirmHistoricalDuplicates: string;
  };
  birthForm: {
    title: string;
    subtitle: string;
    birthDateLabel: string;
    totalCountLabel: string;
    malesLabel: string;
    femalesLabel: string;
    openAppsAfterBirth: string;
    generateRowsBtn: string;
    submitBirthBtn: string;
    alreadyRegisteredNote: string;
  };
}

export const litterCopy: Record<Language, LitterCopyBundle> = {
  it: {
    navLittersLabel: 'Cucciolate',
    navLittersDesc: 'Cucciolate attuali, in programma e archivio storico delle famiglie',
    statuses: {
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
    },
    puppyStatuses: {
      under_evaluation: 'In valutazione',
      available_for_application: 'Disponibile per conoscenza',
      family_selected: 'Famiglia individuata',
      assigned: 'Assegnato',
      placement_completed: 'In famiglia',
      retained_by_breeder: 'Resta in allevamento',
      unavailable: 'Non disponibile',
    },
    visibilityLabels: {
      public: 'Pubblica',
      community: 'Solo community',
      breeder: 'Solo allevatore',
      private: 'Privata',
    },
    visibilityDescs: {
      public: 'Visibile nel catalogo pubblico e sul profilo dell’allevamento.',
      community: 'Accessibile solo all’allevatore e alle famiglie della cucciolata.',
      breeder: 'Bozza di lavoro riservata esclusivamente al tuo allevamento.',
      private: 'Nascosta dalle ricerche pubbliche e dagli elenchi esterni.',
    },
    catalog: {
      eyebrow: 'Cucciolate & Famiglie',
      title: 'Ogni cucciolata è una storia da accompagnare nel tempo.',
      subtitle:
        'Scopri le cucciolate in arrivo, quelle nate da poche settimane e gli archivi delle cucciolate storiche cresciute insieme alle loro famiglie.',
      searchPlaceholder: 'Cerca per titolo, razza, città o genitori...',
      allBreeds: 'Tutte le razze',
      allRegions: 'Tutte le aree',
      statusTabs: {
        all: 'Tutte',
        upcoming: 'Programmate & attesa',
        born: 'Nate & in crescita',
        applications_open: 'Candidature aperte',
        historical: 'Cucciolate storiche',
      },
      onlyOpenToggle: 'Solo con candidature aperte',
      activeSectionTitle: 'Cucciolate attuali e programmate',
      historicalSectionTitle: 'Archivio delle cucciolate storiche',
      historicalSectionSubtitle:
        'Cucciolate cresciute negli anni precedenti, oggi raccontate attraverso il legame tra allevatore e famiglie.',
      emptyTitle: 'Nessuna cucciolata trovata per questi criteri',
      emptyBody:
        'Prova a modificare i filtri per razza o area geografica, oppure esplora gli allevamenti responsabili della community.',
      resetFilters: 'Azzera filtri',
      viewLitterCta: 'Scopri la cucciolata',
      openApplicationsBadge: 'Candidature aperte',
      closedApplicationsBadge: 'Candidature chiuse',
      puppiesCountLabel: 'cuccioli',
      expectedCountLabel: 'cuccioli attesi',
      ageLabel: 'Età',
      bornOnLabel: 'Nati il',
      expectedPeriodLabel: 'Periodo previsto',
      communityCountLabel: 'famiglie collegate',
    },
    detail: {
      backToCatalog: 'Torna alle cucciolate',
      breadcrumbHome: 'Home',
      breadcrumbLitters: 'Cucciolate',
      storyHeading: 'La loro storia',
      parentsHeading: 'Conosci i genitori',
      motherLabel: 'Madre',
      fatherLabel: 'Padre',
      externalParentBadge: 'Riproduttore esterno documentato',
      linkedDogBadge: 'Scheda cane su KineXa',
      openDogProfile: 'Apri profilo cane',
      puppiesHeading: 'Una famiglia che cresce',
      puppiesSubtitle:
        'Ogni cucciolo ha la propria identità individuale fin dai primi giorni, senza alcuna graduatoria o vendita automatica.',
      noPuppiesYet:
        'I cuccioli non sono ancora nati: le schede individuali verranno create alla registrazione della nascita.',
      puppiesPrivateNotice:
        'L’allevatore mantiene riservato l’elenco individuale dei cuccioli in questa fase.',
      timelineHeading: 'Tappe registrate',
      breederHeading: 'L’allevamento che li accompagna',
      openBreederProfile: 'Vedi profilo allevamento',
      applyHeading: 'Vorresti conoscere questa cucciolata?',
      applyBody:
        'Racconta chi sei, la tua routine quotidiana e cosa cerchi in un compagno di vita. I tuoi recapiti personali restano riservati fino al consenso reciproco al colloquio.',
      applyBodyClosed:
        'Le candidature per questa cucciolata sono attualmente chiuse. Puoi comunque conoscere la filosofia dell’allevamento per i progetti futuri.',
      applyBodyHistorical:
        'Questa è una cucciolata storica ormai cresciuta e affidata alle proprie famiglie. Non è possibile inviare nuove candidature.',
      applyCta: 'Invia candidatura conoscitiva',
      alreadyAppliedBadge: 'Candidatura già inviata per questa cucciolata',
      communityHeading: 'Una storia che continua anche a casa.',
      communityBody:
        'Quando i cuccioli raggiungono le loro famiglie, questo spazio mantiene vivo il contatto con l’allevatore, i fratelli di cucciolata e le tappe di crescita condivise.',
      communityBodyPredisposed:
        'Lo spazio privato di questa cucciolata è già predisposto e si attiverà automaticamente al momento dell’affido alle prime famiglie.',
      communityMembersLabel: 'membri collegati nello spazio privato',
      communityEnterCta: 'Apri area gestione / community',
      selectionCriteriaLabel: 'Criteri di abbinamento e colloquio',
    },
    workspace: {
      eyebrow: 'Area Allevatore · Gestione Cucciolate',
      title: 'Le mie cucciolate',
      subtitle: 'Segui ogni cucciolata, dai primi giorni alle nuove famiglie.',
      newLitterCta: 'Nuova cucciolata',
      registerHistoricalCta: 'Registra una cucciolata passata',
      searchPlaceholder: 'Cerca per cucciolata, razza, madre o padre...',
      stats: {
        total: 'Cucciolate totali',
        active: 'Percorsi attivi',
        puppies: 'Cuccioli e cani collegati',
        applications: 'Candidature attive',
        communities: 'Community attive',
      },
      filters: {
        all: 'Tutte',
        planned: 'Programmate',
        pregnancy_confirmed: 'Gravidanza confermata',
        growing: 'Nata / In crescita',
        applications_open: 'Candidature aperte',
        ready_for_home: 'Pronte / Assegnate',
        historical: 'Storiche',
        private: 'Private / Riservate',
      },
      emptyTitle: 'Nessuna cucciolata corrisponde a questo filtro',
      emptyBody:
        'Cambia filtro oppure crea una nuova cucciolata o registra una cucciolata storica del tuo allevamento.',
      cardActions: {
        manage: 'Gestisci',
        edit: 'Modifica',
        publicPreview: 'Anteprima pubblica',
        registerBirth: 'Registra nascita',
        archive: 'Archivia',
      },
      managementTabs: {
        overview: 'Panoramica',
        puppies: 'Cuccioli',
        applications: 'Candidature',
        diary: 'Diario',
        community: 'Community',
        settings: 'Impostazioni',
      },
      diaryPreview: {
        title: 'Ogni giorno, un nuovo ricordo.',
        subtitle:
          'Qui prenderanno vita gli aggiornamenti quotidiani condivisi tra allevatore e famiglie per accompagnare la crescita della cucciolata.',
        notice:
          'Predisposizione attiva: la timeline interattiva del diario di cucciolata e dei pesi verrà aperta nella fase dedicata.',
      },
      communityPanel: {
        title: 'Spazio privato delle famiglie della cucciolata',
        statusPredisposed: 'Predisposta (si attiva al primo affido confermato)',
        statusActive: 'Attiva',
        statusArchived: 'Archiviata',
        membersTitle: 'Membri registrati nello spazio privato',
        note: 'Nessun contenuto pubblico trapela verso l’esterno. La gestione post-affido completa (messaggi e album) sarà attivata nelle prossime fasi.',
      },
      settingsPanel: {
        visibilityTitle: 'Livello di visibilità della cucciolata',
        visibilityHelp:
          'Controlla con precisione chi può vedere la cucciolata nel catalogo e nella tua pagina allevatore.',
        granularTitle: 'Cosa mostrare nella scheda pubblica',
        showParents: 'Mostra genitori e genealogia pubblica',
        showPuppies: 'Mostra la sezione cuccioli / cani',
        showIndividualNames: 'Mostra i nomi provvisori dei cuccioli (altrimenti mostra solo collarino)',
        showLifecycleHistory: 'Mostra le tappe cronologiche pubbliche',
        showFamilyCount: 'Mostra il conteggio aggregato delle famiglie collegate',
        allowCommunityTeaser: 'Mostra il riquadro editoriale sulla continuità con le famiglie',
        lifecycleTitle: 'Avanzamento stato e archiviazione',
        archiveBtn: 'Archivia cucciolata (nascondi dal catalogo pubblico)',
      },
    },
    wizard: {
      createTitle: 'Crea una nuova cucciolata',
      editTitle: 'Modifica scheda cucciolata',
      historicalTitle: 'Registra una cucciolata passata',
      modeSwitchActive: 'Nuova cucciolata (attiva o programmata)',
      modeSwitchHistorical: 'Cucciolata storica passata',
      steps: [
        'Identità',
        'Genitori',
        'Stato',
        'Numeri',
        'Racconto',
        'Visibilità',
        'Riepilogo',
      ],
      saveDraft: 'Salva come privata',
      publishLitter: 'Salva e pubblica',
      saveChanges: 'Salva modifiche',
      nextStep: 'Continua',
      prevStep: 'Indietro',
      duplicateWarningTitle: 'Possibili schede cane già esistenti',
      confirmHistoricalDuplicates:
        'Ho verificato i cani segnalati e desidero procedere comunque',
    },
    birthForm: {
      title: 'Registra la nascita della cucciolata',
      subtitle:
        'Inserisci data reale e dettagli iniziali: ogni cucciolo riceverà subito la propria identità digitale permanente (1:1).',
      birthDateLabel: 'Data di nascita effettiva',
      totalCountLabel: 'Numero cuccioli nati',
      malesLabel: 'Maschi',
      femalesLabel: 'Femmine',
      openAppsAfterBirth: 'Apri subito le candidature conoscitive',
      generateRowsBtn: 'Genera righe modificabili',
      submitBirthBtn: 'Conferma nascita e crea identità',
      alreadyRegisteredNote:
        'La nascita è già stata registrata: modifica i singoli cuccioli dalla scheda dedicata senza generare duplicati.',
    },
  },
  en: {
    navLittersLabel: 'Litters',
    navLittersDesc: 'Current, planned, and historical litters with living family connections',
    statuses: {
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
    },
    puppyStatuses: {
      under_evaluation: 'Under evaluation',
      available_for_application: 'Open for introduction',
      family_selected: 'Family selected',
      assigned: 'Assigned',
      placement_completed: 'With family',
      retained_by_breeder: 'Staying at kennel',
      unavailable: 'Unavailable',
    },
    visibilityLabels: {
      public: 'Public',
      community: 'Community only',
      breeder: 'Breeder only',
      private: 'Private',
    },
    visibilityDescs: {
      public: 'Listed in the public litter catalog and on your breeder profile.',
      community: 'Accessible only to the breeder and connected litter families.',
      breeder: 'Internal draft visible only inside your breeder workspace.',
      private: 'Hidden from all public discovery and search results.',
    },
    catalog: {
      eyebrow: 'Litters & Families',
      title: 'Every litter is a story carried forward together.',
      subtitle:
        'Explore upcoming litters, newborns growing week by week, and completed historical litters connected with their families.',
      searchPlaceholder: 'Search by litter title, breed, city, or parents...',
      allBreeds: 'All breeds',
      allRegions: 'All areas',
      statusTabs: {
        all: 'All',
        upcoming: 'Planned & expecting',
        born: 'Born & growing',
        applications_open: 'Applications open',
        historical: 'Historical archive',
      },
      onlyOpenToggle: 'Open for applications only',
      activeSectionTitle: 'Current & upcoming litters',
      historicalSectionTitle: 'Historical litter archive',
      historicalSectionSubtitle:
        'Past litters grown into adulthood, preserving origin and ongoing connections between breeder and families.',
      emptyTitle: 'No litters match your filters',
      emptyBody:
        'Adjust breed or region filters, or browse responsible breeders across the community.',
      resetFilters: 'Reset filters',
      viewLitterCta: 'Explore litter',
      openApplicationsBadge: 'Applications open',
      closedApplicationsBadge: 'Applications closed',
      puppiesCountLabel: 'puppies',
      expectedCountLabel: 'expected puppies',
      ageLabel: 'Age',
      bornOnLabel: 'Born on',
      expectedPeriodLabel: 'Expected timeframe',
      communityCountLabel: 'connected families',
    },
    detail: {
      backToCatalog: 'Back to litters',
      breadcrumbHome: 'Home',
      breadcrumbLitters: 'Litters',
      storyHeading: 'Their story',
      parentsHeading: 'Meet the parents',
      motherLabel: 'Dam / Mother',
      fatherLabel: 'Sire / Father',
      externalParentBadge: 'Documented external parent',
      linkedDogBadge: 'KineXa dog identity',
      openDogProfile: 'Open dog profile',
      puppiesHeading: 'A growing family',
      puppiesSubtitle:
        'Each puppy carries an individual digital identity from the earliest days, with zero automated sales or rankings.',
      noPuppiesYet:
        'Puppies have not been born yet: individual digital identities are generated when birth is registered.',
      puppiesPrivateNotice:
        'The breeder keeps individual puppy details private at this stage.',
      timelineHeading: 'Recorded milestones',
      breederHeading: 'The kennel guiding their journey',
      openBreederProfile: 'View breeder profile',
      applyHeading: 'Would you like to get to know this litter?',
      applyBody:
        'Share your lifestyle, daily routine, and expectations. Your personal contact details remain hidden until mutual interview consent.',
      applyBodyClosed:
        'Applications for this litter are currently closed. You can still explore the kennel philosophy for upcoming plans.',
      applyBodyHistorical:
        'This is a historical litter already grown and placed with its families. New applications are closed.',
      applyCta: 'Send introductory application',
      alreadyAppliedBadge: 'Application already submitted for this litter',
      communityHeading: 'A story that continues at home.',
      communityBody:
        'Even after puppies join their new homes, this shared space preserves the link between breeder, littermates, and families.',
      communityBodyPredisposed:
        'This litter’s private community is predisposed and activates automatically when the first family placement is confirmed.',
      communityMembersLabel: 'members connected in private space',
      communityEnterCta: 'Open management / community',
      selectionCriteriaLabel: 'Matching & interview notes',
    },
    workspace: {
      eyebrow: 'Breeder Area · Litter Management',
      title: 'My litters',
      subtitle: 'Follow every litter, from their earliest days to their new families.',
      newLitterCta: 'New litter',
      registerHistoricalCta: 'Register a past litter',
      searchPlaceholder: 'Search by litter, breed, mother, or father...',
      stats: {
        total: 'Total litters',
        active: 'Active journeys',
        puppies: 'Linked puppies & dogs',
        applications: 'Active applications',
        communities: 'Active communities',
      },
      filters: {
        all: 'All',
        planned: 'Planned',
        pregnancy_confirmed: 'Pregnancy confirmed',
        growing: 'Born / Growing',
        applications_open: 'Applications open',
        ready_for_home: 'Ready / Assigned',
        historical: 'Historical',
        private: 'Private / Restricted',
      },
      emptyTitle: 'No litters match this filter',
      emptyBody:
        'Switch filters, create a new litter, or register a historical litter for your kennel.',
      cardActions: {
        manage: 'Manage',
        edit: 'Edit',
        publicPreview: 'Public preview',
        registerBirth: 'Register birth',
        archive: 'Archive',
      },
      managementTabs: {
        overview: 'Overview',
        puppies: 'Puppies',
        applications: 'Applications',
        diary: 'Diary',
        community: 'Community',
        settings: 'Settings',
      },
      diaryPreview: {
        title: 'Every day, a new memory.',
        subtitle:
          'Daily notes, weights, and growth highlights shared between breeder and families will live here.',
        notice:
          'Structure ready: interactive daily diary and milestone timelines unlock in the next phase.',
      },
      communityPanel: {
        title: 'Private litter family space',
        statusPredisposed: 'Predisposed (activates on first confirmed placement)',
        statusActive: 'Active',
        statusArchived: 'Archived',
        membersTitle: 'Registered members in private space',
        note: 'No private community data leaks publicly. Full post-placement feeds and messaging unlock in upcoming phases.',
      },
      settingsPanel: {
        visibilityTitle: 'Litter visibility level',
        visibilityHelp:
          'Control exactly who can discover and view this litter in public listings and on your profile.',
        granularTitle: 'Public card visibility options',
        showParents: 'Show parents and public lineage',
        showPuppies: 'Show individual puppies / dogs section',
        showIndividualNames: 'Show temporary puppy names (otherwise collar color only)',
        showLifecycleHistory: 'Show public lifecycle milestones',
        showFamilyCount: 'Show aggregated family connection count',
        allowCommunityTeaser: 'Show editorial continuity block',
        lifecycleTitle: 'Lifecycle transition & archive',
        archiveBtn: 'Archive litter (hide from public catalog)',
      },
    },
    wizard: {
      createTitle: 'Create a new litter',
      editTitle: 'Edit litter record',
      historicalTitle: 'Register a past litter',
      modeSwitchActive: 'New litter (active or planned)',
      modeSwitchHistorical: 'Historical past litter',
      steps: [
        'Identity',
        'Parents',
        'Status',
        'Counts',
        'Story',
        'Visibility',
        'Summary',
      ],
      saveDraft: 'Save as private',
      publishLitter: 'Save & publish',
      saveChanges: 'Save changes',
      nextStep: 'Continue',
      prevStep: 'Back',
      duplicateWarningTitle: 'Potential existing dog profiles detected',
      confirmHistoricalDuplicates:
        'I reviewed the flagged dogs and want to proceed anyway',
    },
    birthForm: {
      title: 'Register litter birth',
      subtitle:
        'Enter the real birth date and initial puppy rows: each puppy receives a permanent 1:1 digital identity.',
      birthDateLabel: 'Actual birth date',
      totalCountLabel: 'Total puppies born',
      malesLabel: 'Males',
      femalesLabel: 'Females',
      openAppsAfterBirth: 'Open introductory applications now',
      generateRowsBtn: 'Generate editable rows',
      submitBirthBtn: 'Confirm birth & create identities',
      alreadyRegisteredNote:
        'Birth is already registered: edit individual puppies from the Puppies tab without creating duplicates.',
    },
  },
};
