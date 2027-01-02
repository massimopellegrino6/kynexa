import type {DemoAccount} from '../types/kynexa';
import type {
  AdoptionApplication,
  AdoptionApplicationEvent,
  AdoptionDog,
  AdoptionFollower,
  AdoptionListing,
  AdoptionOrganization,
  AdoptionPlacement,
  AdoptionPrivateNote,
  AdoptionQuestionnaire,
  AdoptionQuestionnaireAssignment,
  AdoptionStoryUpdate,
  OrganizationMembership,
} from '../types/adoptions';
import {addDaysToIsoDate} from '../utils/dateUtils';

export const ADOPTION_IMAGES = {
  arturo: '/src/assets/images/adoption_dog_arturo_1798629303861.jpg',
  nina: '/src/assets/images/adoption_dog_nina_1798629304117.jpg',
  bruno: '/src/assets/images/adoption_dog_bruno_1798629302800.jpg',
  olivia: '/src/assets/images/adoption_dog_olivia_1798629304842.jpg',
  lupo: '/src/assets/images/adoption_dog_lupo_1798629304881.jpg',
};

export const ADOPTION_DEMO_ACCOUNTS: Record<string, DemoAccount> = {
  acc_org_mgr_1: {
    id: 'acc_org_mgr_1',
    name: 'Chiara Montanari',
    email: 'chiara.montanari@rifugiocolline.esempio.it',
    contactHandle: 'Referente Rifugio delle Colline · Bologna',
    city: 'Bologna',
    country: 'Italia',
    languages: ['IT', 'EN'],
    roles: ['non_owner'],
    activeRole: 'non_owner',
    presentationGender: 'f',
    personalStatusHint: 'seeking',
    presentationOrgHint: {
      organizationId: 'org_rifugio_colline',
      organizationName: 'Rifugio delle Colline',
      role: 'manager',
    },
    bioIt:
      'Referente adozioni del Rifugio delle Colline (associazione dimostrativa). Coordina volontari, colloqui e percorsi di preaffido.',
    bioEn:
      'Adoption coordinator at Rifugio delle Colline (demo organization). Coordinates volunteers, interviews, and pre-adoption placements.',
  },
  acc_org_vol_1: {
    id: 'acc_org_vol_1',
    name: 'Giulia Ferretti',
    email: 'giulia.ferretti@rifugiocolline.esempio.it',
    contactHandle: 'Volontaria Rifugio delle Colline · Bologna',
    city: 'Bologna',
    country: 'Italia',
    languages: ['IT'],
    roles: ['non_owner'],
    activeRole: 'non_owner',
    presentationGender: 'f',
    personalStatusHint: 'seeking',
    presentationOrgHint: {
      organizationId: 'org_rifugio_colline',
      organizationName: 'Rifugio delle Colline',
      role: 'volunteer',
    },
    bioIt:
      'Volontaria assegnata ai colloqui conoscitivi e al supporto in stallo familiare per il Rifugio delle Colline.',
    bioEn:
      'Volunteer assigned to family interviews and foster care support at Rifugio delle Colline.',
  },
  acc_org_mgr_2: {
    id: 'acc_org_mgr_2',
    name: 'Davide Rinaldi',
    email: 'davide.rinaldi@casadellolmo.esempio.it',
    contactHandle: "Referente Associazione Casa dell'Olmo · Modena",
    city: 'Modena',
    country: 'Italia',
    languages: ['IT', 'EN'],
    roles: ['non_owner'],
    activeRole: 'non_owner',
    presentationGender: 'm',
    personalStatusHint: 'seeking',
    presentationOrgHint: {
      organizationId: 'org_casa_olmo',
      organizationName: "Associazione Casa dell'Olmo",
      role: 'manager',
    },
    bioIt:
      "Responsabile adozioni presso Associazione Casa dell'Olmo (ente dimostrativo isolato su Modena).",
    bioEn:
      "Adoption manager at Associazione Casa dell'Olmo (isolated demo organization in Modena).",
  },
  acc_org_vol_2: {
    id: 'acc_org_vol_2',
    name: 'Matteo Galli',
    email: 'matteo.galli@casadellolmo.esempio.it',
    contactHandle: "Volontario Associazione Casa dell'Olmo · Modena",
    city: 'Modena',
    country: 'Italia',
    languages: ['IT'],
    roles: ['non_owner'],
    activeRole: 'non_owner',
    presentationGender: 'm',
    personalStatusHint: 'seeking',
    presentationOrgHint: {
      organizationId: 'org_casa_olmo',
      organizationName: "Associazione Casa dell'Olmo",
      role: 'volunteer',
    },
    bioIt:
      "Volontario dell'Associazione Casa dell'Olmo per visite conoscitive e monitoraggio post-affido.",
    bioEn:
      "Volunteer at Associazione Casa dell'Olmo supporting introductory meetings and post-adoption check-ins.",
  },
};

export interface AdoptionSeedDataset {
  adoptionOrganizations: AdoptionOrganization[];
  organizationMemberships: OrganizationMembership[];
  adoptionDogs: AdoptionDog[];
  adoptionListings: AdoptionListing[];
  adoptionQuestionnaires: AdoptionQuestionnaire[];
  adoptionQuestionnaireAssignments: AdoptionQuestionnaireAssignment[];
  adoptionApplications: AdoptionApplication[];
  adoptionApplicationEvents: AdoptionApplicationEvent[];
  adoptionPrivateNotes: AdoptionPrivateNote[];
  adoptionPlacements: AdoptionPlacement[];
  adoptionFollowers: AdoptionFollower[];
  adoptionStoryUpdates: AdoptionStoryUpdate[];
}

export const buildAdoptionSeedDataset = (today: string): AdoptionSeedDataset => {
  const daysAgo = (n: number) => addDaysToIsoDate(today, -n);

  const adoptionOrganizations: AdoptionOrganization[] = [
    {
      id: 'org_rifugio_colline',
      name: 'Rifugio delle Colline',
      slug: 'rifugio-delle-colline-bologna',
      city: 'Bologna',
      region: 'Emilia-Romagna',
      country: 'Italia',
      missionIt:
        'Tutela, riabilitazione tranquilla e ricerca di contesti familiari compatibili per cani adulti, anziani o da caccia in Emilia-Romagna.',
      missionEn:
        'Care, calm rehabilitation, and thoughtful family matching for adult, senior, and hound dogs in Emilia-Romagna.',
      adoptionPolicyIt:
        'Nessuna assegnazione immediata o graduatoria automatica: ogni percorso prevede lettura attenta del questionario, colloquio conoscitivo e preaffido accompagnato.',
      adoptionPolicyEn:
        'No instant allocation or automated ranking: every journey includes careful questionnaire review, an introductory interview, and guided pre-adoption.',
      contactEmailSimulated: 'adozioni@rifugiocolline.esempio.it',
      createdAt: daysAgo(120),
    },
    {
      id: 'org_casa_olmo',
      name: "Associazione Casa dell'Olmo",
      slug: 'associazione-casa-olmo-modena',
      city: 'Modena',
      region: 'Emilia-Romagna',
      country: 'Italia',
      missionIt:
        'Rete di stalli familiari e reinserimento graduale per cani sensibili o rientrati da precedenti esperienze.',
      missionEn:
        'Foster-home network and gradual rehoming for sensitive dogs or dogs returning to care.',
      adoptionPolicyIt:
        'Ogni cane rientrato in tutela viene osservato con calma in stallo prima di qualsiasi nuova pubblicazione.',
      adoptionPolicyEn:
        'Every dog returning to care is calmly assessed in foster care before any listing is manually reopened.',
      contactEmailSimulated: 'tutela@casadellolmo.esempio.it',
      createdAt: daysAgo(95),
    },
  ];

  const organizationMemberships: OrganizationMembership[] = [
    {
      id: 'org_mem_1',
      organizationId: 'org_rifugio_colline',
      accountId: 'acc_org_mgr_1',
      role: 'manager',
      status: 'active',
      displayName: 'Chiara Montanari',
      createdAt: daysAgo(120),
    },
    {
      id: 'org_mem_2',
      organizationId: 'org_rifugio_colline',
      accountId: 'acc_org_vol_1',
      role: 'volunteer',
      status: 'active',
      displayName: 'Giulia Ferretti',
      createdAt: daysAgo(90),
    },
    {
      id: 'org_mem_3',
      organizationId: 'org_casa_olmo',
      accountId: 'acc_org_mgr_2',
      role: 'manager',
      status: 'active',
      displayName: 'Davide Rinaldi',
      createdAt: daysAgo(95),
    },
    {
      id: 'org_mem_4',
      organizationId: 'org_casa_olmo',
      accountId: 'acc_org_vol_2',
      role: 'volunteer',
      status: 'active',
      displayName: 'Matteo Galli',
      createdAt: daysAgo(80),
    },
  ];

  const adoptionDogs: AdoptionDog[] = [
    {
      id: 'ado_dog_arturo',
      organizationId: 'org_rifugio_colline',
      name: 'Arturo',
      estimatedBirthYear: 2022,
      ageBand: 'adult',
      size: 'medium',
      sex: 'M',
      breedLabelIt: 'Incrocio Bracco Italiano',
      breedLabelEn: 'Bracco Italiano mix',
      careStatus: 'shelter',
      livingContextTags: ['quiet_context', 'garden_preferred', 'first_dog_ok'],
      suitableExperience: 'first_time',
      storyIt:
        'Arturo ha quattro anni ed è arrivato in rifugio dopo la rinuncia di un anziano proprietario che non poteva più seguirlo. È un cane pacato, curioso con il naso a terra e molto attento alla relazione con chi lo accompagna.',
      storyEn:
        'Arturo is four years old and arrived after an elderly owner could no longer care for him. He is calm, scent-curious, and deeply attentive to the people walking beside him.',
      dailyNeedsIt:
        'Ama tre uscite tranquille al giorno in zone verdi poco caotiche e qualche minuto di ricerca olfattiva casalinga. Riposa serenamente in casa dopo il movimento.',
      dailyNeedsEn:
        'Enjoys three unhurried walks a day in quieter green areas plus short scent games at home. Settles calmly indoors after exercise.',
      cohabitationIt:
        'Socievole con cagne equilibrate; preferisce contesti familiari senza bambini molto piccoli o ritmi frenetici. Non testato con gatti.',
      cohabitationEn:
        'Sociable with balanced female dogs; prefers calm households without very young children or hectic routines. Not tested with cats.',
      healthSummaryIt:
        'Microchippato, castrato, profilassi aggiornata. Esami ematici nella norma.',
      healthSummaryEn:
        'Microchipped, neutered, vaccinations up to date. Routine bloodwork normal.',
      photoUrl: ADOPTION_IMAGES.arturo,
      createdAt: daysAgo(45),
      updatedAt: daysAgo(2),
    },
    {
      id: 'ado_dog_nina',
      organizationId: 'org_rifugio_colline',
      name: 'Nina',
      estimatedBirthYear: 2024,
      ageBand: 'young',
      size: 'medium',
      sex: 'F',
      breedLabelIt: 'Incrocio Setter / Breton',
      breedLabelEn: 'Setter / Brittany mix',
      careStatus: 'foster',
      livingContextTags: ['apartment_ok', 'first_dog_ok'],
      suitableExperience: 'some_experience',
      storyIt:
        'Nina vive attualmente in stallo familiare sulle colline di Bologna. Ha imparato rapidamente la routine domestica, viaggia serenamente in auto e cerca un riferimento presente nelle prime ore del pomeriggio.',
      storyEn:
        'Nina currently lives in a foster home in the Bologna hills. She adapted quickly to indoor routines, travels calmly by car, and thrives with steady human presence.',
      dailyNeedsIt:
        'Lunghe passeggiate su sentieri o parchi con lunghina e giochi collaborativi con la famiglia.',
      dailyNeedsEn:
        'Long woodland or park walks on a long line and gentle cooperative games with her household.',
      cohabitationIt:
        'Convive serenamente con un altro cane adulto dello stallo e tollera ambienti urbani moderati.',
      cohabitationEn:
        'Lives peacefully alongside another adult dog in foster care and handles moderate urban settings well.',
      healthSummaryIt:
        'Sterilizzata, negativa a filaria e leishmania, libretto sanitario completo.',
      healthSummaryEn:
        'Spayed, negative for heartworm and leishmania, complete health booklet.',
      photoUrl: ADOPTION_IMAGES.nina,
      createdAt: daysAgo(60),
      updatedAt: daysAgo(3),
    },
    {
      id: 'ado_dog_olivia',
      organizationId: 'org_casa_olmo',
      name: 'Olivia',
      estimatedBirthYear: 2025,
      ageBand: 'young',
      size: 'small',
      sex: 'F',
      breedLabelIt: 'Incrocio Segugio a pelo forte',
      breedLabelEn: 'Wire-haired Segugio mix',
      careStatus: 'temporary_care',
      livingContextTags: ['quiet_context', 'experienced_preferred'],
      suitableExperience: 'some_experience',
      storyIt:
        'Olivia ha circa due anni ed è ospite di un affido temporaneo a Modena. È sensibile ai rumori improvvisi e sta costruendo fiducia attraverso passeggiate lente in campagna.',
      storyEn:
        'Olivia is around two years old and stays in temporary care in Modena. She is sensitive to sudden noises and is building confidence through slow countryside walks.',
      dailyNeedsIt:
        'Routine prevedibili, ambiente sereno e guida paziente senza fretta nei contatti con estranei.',
      dailyNeedsEn:
        'Predictable routines, calm surroundings, and patient guidance without rushing interactions with strangers.',
      cohabitationIt:
        'Ottima intesa con cani sicuri; sconsigliato il centro città trafficato.',
      cohabitationEn:
        'Gets along well with steady dogs; busy inner-city streets are not recommended.',
      healthSummaryIt:
        'Microchippata e vaccinata; recente controllo veterinario positivo.',
      healthSummaryEn:
        'Microchipped and vaccinated; recent veterinary check-up cleared.',
      photoUrl: ADOPTION_IMAGES.olivia,
      createdAt: daysAgo(35),
      updatedAt: daysAgo(1),
    },
    {
      id: 'ado_dog_lupo',
      organizationId: 'org_rifugio_colline',
      name: 'Lupo',
      estimatedBirthYear: 2018,
      ageBand: 'senior',
      size: 'medium',
      sex: 'M',
      breedLabelIt: 'Meticcio tigrato senior',
      breedLabelEn: 'Senior brindle mixed breed',
      careStatus: 'adopted',
      livingContextTags: ['apartment_ok', 'quiet_context', 'first_dog_ok'],
      suitableExperience: 'first_time',
      storyIt:
        'Lupo, otto anni, ha trascorso l’ultimo inverno in rifugio conquistando tutti con la sua discrezione. Dopo un preaffido graduale ha iniziato la sua nuova vita in famiglia a Bologna.',
      storyEn:
        'Eight-year-old Lupo spent the winter at the shelter winning everyone over with his quiet warmth. After a gradual pre-adoption period, he joined his new family in Bologna.',
      dailyNeedsIt:
        'Brevi passeggiate pianeggianti, cuccia morbida e continuità articolare con controlli semestrali.',
      dailyNeedsEn:
        'Gentle flat walks, supportive bedding, and routine senior joint check-ups.',
      cohabitationIt:
        'Indole dolce e collaborativa, abituato alla convivenza domestica tranquilla.',
      cohabitationEn:
        'Gentle and cooperative temperament, comfortable with calm indoor living.',
      healthSummaryIt:
        'Microchippato, profilassi completa, integratore articolare per età senior.',
      healthSummaryEn:
        'Microchipped, full vaccinations, routine joint support supplement.',
      photoUrl: ADOPTION_IMAGES.lupo,
      createdAt: daysAgo(90),
      updatedAt: daysAgo(4),
    },
    {
      id: 'ado_dog_bruno',
      organizationId: 'org_casa_olmo',
      name: 'Bruno',
      estimatedBirthYear: 2021,
      ageBand: 'adult',
      size: 'large',
      sex: 'M',
      breedLabelIt: 'Incrocio Pastore tigrato',
      breedLabelEn: 'Brindle Shepherd mix',
      careStatus: 'returned',
      livingContextTags: ['quiet_context', 'garden_preferred', 'experienced_preferred'],
      suitableExperience: 'experienced',
      storyIt:
        'Bruno è rientrato sotto la tutela dell’Associazione Casa dell’Olmo per sopravvenute difficoltà lavorative e familiari del precedente contesto. Stiamo osservando con serenità i suoi bisogni attuali prima di aprire un nuovo appello.',
      storyEn:
        'Bruno returned to the care of Associazione Casa dell’Olmo due to unexpected household changes in his previous home. We are calmly assessing his current needs before reopening any public appeal.',
      dailyNeedsIt:
        'Spazi ampi e regolari, uscite strutturate in ambiente rurale e persona di riferimento esperta nella lettura dei segnali di stress.',
      dailyNeedsEn:
        'Predictable spacious routines, structured rural walks, and a handler experienced in reading calm/stress signals.',
      cohabitationIt:
        'Consigliato come figlio unico in casa con giardino recintato in zona tranquilla.',
      cohabitationEn:
        'Best suited as an only dog in a quiet home with a secure fenced yard.',
      healthSummaryIt:
        'In buona salute generale; valutazione comportamentale di rientro completata questa settimana.',
      healthSummaryEn:
        'Good overall health; post-return behavioral assessment completed this week.',
      photoUrl: ADOPTION_IMAGES.bruno,
      createdAt: daysAgo(110),
      updatedAt: daysAgo(1),
    },
  ];

  const adoptionListings: AdoptionListing[] = [
    {
      id: 'ado_list_arturo',
      dogId: 'ado_dog_arturo',
      organizationId: 'org_rifugio_colline',
      status: 'published',
      city: 'Bologna',
      region: 'Emilia-Romagna',
      headlineIt: 'Arturo cerca una casa tranquilla con tempo per camminare insieme',
      headlineEn: 'Arturo is looking for a calm home with time for shared walks',
      appealSummaryIt:
        'Cane adulto pacato ed equilibrato, pronto per incontri conoscitivi graduali con famiglie che amino la natura e le passeggiate senza fretta.',
      appealSummaryEn:
        'Calm, balanced adult dog ready for unhurried introductory meetings with households who enjoy nature and relaxed walks.',
      publishedAt: daysAgo(28),
      updatedAt: daysAgo(2),
    },
    {
      id: 'ado_list_nina',
      dogId: 'ado_dog_nina',
      organizationId: 'org_rifugio_colline',
      status: 'pre_affido',
      city: 'Bologna',
      region: 'Emilia-Romagna',
      headlineIt: 'Nina è in percorso di preaffido accompagnato',
      headlineEn: 'Nina is currently in a guided pre-adoption placement',
      appealSummaryIt:
        'Nina sta svolgendo le prime settimane di conoscenza in famiglia con il supporto della volontaria referente; le nuove candidature sono momentaneamente in pausa.',
      appealSummaryEn:
        'Nina is completing her introductory weeks with a family alongside our volunteer; new applications are currently paused.',
      publishedAt: daysAgo(40),
      updatedAt: daysAgo(3),
    },
    {
      id: 'ado_list_olivia',
      dogId: 'ado_dog_olivia',
      organizationId: 'org_casa_olmo',
      status: 'suspended',
      city: 'Modena',
      region: 'Emilia-Romagna',
      headlineIt: 'Olivia — appello temporaneamente sospeso per osservazione in stallo',
      headlineEn: 'Olivia — appeal temporarily paused for foster observation',
      appealSummaryIt:
        'Olivia ha appena cambiato casa-stallo: abbiamo sospeso le nuove candidature per lasciarle il tempo necessario ad ambientarsi.',
      appealSummaryEn:
        'Olivia recently moved to a new foster home; we paused new applications to give her quiet time to settle.',
      suspensionReasonIt:
        'Pausa tutela: cambio stallo recente, nessuna nuova candidatura accettata fino a conferma della referente.',
      suspensionReasonEn:
        'Care pause: recent foster transition; no new applications accepted until manager confirmation.',
      publishedAt: daysAgo(25),
      updatedAt: daysAgo(1),
    },
    {
      id: 'ado_list_lupo',
      dogId: 'ado_dog_lupo',
      organizationId: 'org_rifugio_colline',
      status: 'adopted',
      city: 'Bologna',
      region: 'Emilia-Romagna',
      headlineIt: 'Lupo ha trovato casa a Bologna',
      headlineEn: 'Lupo has been adopted in Bologna',
      appealSummaryIt:
        'L’appello per Lupo si è concluso con successo dopo un percorso condiviso con il Rifugio delle Colline.',
      appealSummaryEn:
        'Lupo’s appeal concluded warmly following a shared pre-adoption journey with Rifugio delle Colline.',
      closedReasonIt: 'Affido completato con successo.',
      closedReasonEn: 'Placement completed successfully.',
      publishedAt: daysAgo(85),
      updatedAt: daysAgo(4),
    },
    {
      id: 'ado_list_bruno',
      dogId: 'ado_dog_bruno',
      organizationId: 'org_casa_olmo',
      status: 'closed',
      city: 'Modena',
      region: 'Emilia-Romagna',
      headlineIt: 'Bruno è rientrato in tutela — appello chiuso fino a verifica manuale',
      headlineEn: 'Bruno returned to care — appeal closed pending manual review',
      appealSummaryIt:
        'Il cane è rientrato sotto la tutela dell’associazione. Per prassi di sicurezza la scheda resta chiusa fino a nuova valutazione e riapertura esplicita del referente.',
      appealSummaryEn:
        'The dog has returned to organization care. By safety policy the listing stays closed until explicit reassessment and manual reopening by the manager.',
      closedReasonIt:
        'Rientro in tutela registrato: scheda non riapribile automaticamente.',
      closedReasonEn:
        'Return to care recorded: listing cannot reopen automatically.',
      requiresManualReactivationAfterReturn: true,
      publishedAt: daysAgo(95),
      updatedAt: daysAgo(1),
    },
  ];

  const adoptionQuestionnaires: AdoptionQuestionnaire[] = [
    {
      id: 'ado_q_colline_base',
      organizationId: 'org_rifugio_colline',
      status: 'published',
      latestPublishedVersionId: 'ado_qv_colline_1',
      isOrgDefault: true,
      createdAt: daysAgo(100),
      updatedAt: daysAgo(20),
      versions: [
        {
          id: 'ado_qv_colline_1',
          questionnaireId: 'ado_q_colline_base',
          versionNumber: 1,
          status: 'published',
          title: 'Questionario conoscitivo Rifugio delle Colline',
          description:
            'Domande aperte per comprendere ritmi quotidiani, spazi e aspettative della famiglia. Nessuna risposta genera punteggi o esclusioni automatiche.',
          confirmationMessage:
            'Grazie per la chiarezza: una volontaria del Rifugio delle Colline leggerà il questionario e ti aggiornerà tramite il codice di riferimento.',
          language: 'it',
          createdAt: daysAgo(100),
          updatedAt: daysAgo(20),
          publishedAt: daysAgo(20),
          sections: [
            {
              id: 'aqsec_1',
              title: 'Ritmi quotidiani e ambiente',
              description: 'Come si organizza la giornata tipica della casa.',
              position: 0,
            },
            {
              id: 'aqsec_2',
              title: 'Convivenza e accompagnamento',
              position: 1,
            },
          ],
          questions: [
            {
              id: 'aqq_hours_alone',
              sectionId: 'aqsec_1',
              title: 'Quante ore al giorno il cane resterebbe solo in media nei giorni feriali?',
              type: 'single_choice',
              required: true,
              position: 0,
              options: [
                {id: 'aqo_1', label: 'Meno di 3 ore (presenza quasi costante)', position: 0},
                {id: 'aqo_2', label: 'Tra 3 e 5 ore con rientro a metà giornata', position: 1},
                {id: 'aqo_3', label: 'Oltre 5 ore con supporto esterno pianificato', position: 2},
              ],
            },
            {
              id: 'aqq_yard_fence',
              sectionId: 'aqsec_1',
              title: 'Descrivi gli spazi esterni o i parchi accessibili vicino casa',
              type: 'long_text',
              required: true,
              position: 1,
              options: [],
              validation: {maxLength: 600},
            },
            {
              id: 'aqq_preaffido_ok',
              sectionId: 'aqsec_2',
              title: 'Siete disponibili a uno o più incontri conoscitivi graduali prima dell’affido?',
              type: 'yes_no',
              required: true,
              position: 2,
              options: [],
            },
          ],
        },
      ],
    },
    {
      id: 'ado_q_olmo_base',
      organizationId: 'org_casa_olmo',
      status: 'published',
      latestPublishedVersionId: 'ado_qv_olmo_1',
      isOrgDefault: true,
      createdAt: daysAgo(90),
      updatedAt: daysAgo(15),
      versions: [
        {
          id: 'ado_qv_olmo_1',
          questionnaireId: 'ado_q_olmo_base',
          versionNumber: 1,
          status: 'published',
          title: "Percorso conoscitivo Casa dell'Olmo",
          description:
            'Informazioni essenziali per valutare con calma compatibilità ambientale e disponibilità al supporto post-affido.',
          confirmationMessage:
            "Grazie per aver condiviso il tuo profilo con Associazione Casa dell'Olmo.",
          language: 'it',
          createdAt: daysAgo(90),
          updatedAt: daysAgo(15),
          publishedAt: daysAgo(15),
          sections: [
            {
              id: 'aqsec_olmo_1',
              title: 'Contesto familiare',
              position: 0,
            },
          ],
          questions: [
            {
              id: 'aqq_olmo_noise',
              sectionId: 'aqsec_olmo_1',
              title: 'La zona in cui vivete è prevalentemente tranquilla o molto trafficata?',
              type: 'short_text',
              required: true,
              position: 0,
              options: [],
            },
            {
              id: 'aqq_olmo_support',
              sectionId: 'aqsec_olmo_1',
              title: 'Siete aperti a un confronto con un educatore consigliato durante l’inserimento se necessario?',
              type: 'yes_no',
              required: true,
              position: 1,
              options: [],
            },
          ],
        },
      ],
    },
  ];

  const adoptionQuestionnaireAssignments: AdoptionQuestionnaireAssignment[] = [
    {
      id: 'ado_qa_1',
      organizationId: 'org_rifugio_colline',
      dogId: 'ado_dog_arturo',
      questionnaireId: 'ado_q_colline_base',
      versionId: 'ado_qv_colline_1',
      active: true,
      createdAt: daysAgo(20),
      updatedAt: daysAgo(20),
    },
  ];

  const adoptionApplications: AdoptionApplication[] = [
    {
      id: 'ado_app_1',
      organizationId: 'org_rifugio_colline',
      listingId: 'ado_list_arturo',
      dogId: 'ado_dog_arturo',
      referenceCode: 'ADO-2027-1041',
      verificationCodeSimulated: '4812',
      applicantName: 'Lucia Martini (Famiglia Martini)',
      applicantEmail: 'lucia.martini@famiglia.esempio.it',
      applicantPhone: '+39 340 555 0131',
      contactVerifiedSimulated: true,
      city: 'Casalecchio di Reno',
      housingType: 'house_with_yard',
      householdSummary: 'Due adulti in lavoro ibrido, nessun bambino convivente.',
      otherPetsSummary: 'Nessun altro animale al momento.',
      experienceSummary: 'Abbiamo vissuto per dodici anni con un Setter anziano adottato.',
      motivation:
        'Cerchiamo un cane adulto con cui condividere passeggiate sui colli senza ritmi frenetici.',
      status: 'new',
      questionnaireId: 'ado_q_colline_base',
      questionnaireVersionId: 'ado_qv_colline_1',
      questionnaireResponse: {
        id: 'aqres_1',
        applicationId: 'ado_app_1',
        questionnaireId: 'ado_q_colline_base',
        versionId: 'ado_qv_colline_1',
        submittedAt: daysAgo(2),
        answers: [
          {questionId: 'aqq_hours_alone', value: 'aqo_1'},
          {questionId: 'aqq_yard_fence', value: 'Cortile recintato sul retro e sentiero del Parco Talon a 300 metri.'},
          {questionId: 'aqq_preaffido_ok', value: true},
        ],
      },
      createdAt: daysAgo(2),
      updatedAt: daysAgo(2),
    },
    {
      id: 'ado_app_2',
      organizationId: 'org_rifugio_colline',
      listingId: 'ado_list_arturo',
      dogId: 'ado_dog_arturo',
      referenceCode: 'ADO-2027-1042',
      verificationCodeSimulated: '9034',
      applicantAccountId: 'acc_non_owner',
      applicantName: 'Elena Conti',
      applicantEmail: 'elena.conti@esempio.it',
      applicantPhone: '+39 347 555 0198',
      contactVerifiedSimulated: true,
      city: 'Modena',
      housingType: 'apartment',
      householdSummary: 'Casa tranquilla al piano rialzato vicino a un grande parco alberato.',
      experienceSummary: 'Partecipa regolarmente come uditrice a sessioni di nosework e mantrailing.',
      motivation:
        'Desidero accompagnare un cane adulto con buona attitudine olfattiva in un contesto sereno.',
      status: 'clarification_requested',
      assignedVolunteerAccountId: 'acc_org_vol_1',
      clarificationPrompt:
        'Ciao Elena, ci racconti come sarebbe organizzata la fascia oraria 13:00–16:00 nei due giorni in cui rientri in ufficio?',
      clarificationRequestedAt: daysAgo(1),
      questionnaireId: 'ado_q_colline_base',
      questionnaireVersionId: 'ado_qv_colline_1',
      questionnaireResponse: {
        id: 'aqres_2',
        applicationId: 'ado_app_2',
        questionnaireId: 'ado_q_colline_base',
        versionId: 'ado_qv_colline_1',
        submittedAt: daysAgo(4),
        answers: [
          {questionId: 'aqq_hours_alone', value: 'aqo_2'},
          {questionId: 'aqq_yard_fence', value: 'Parco Ferrari a cinque minuti a piedi e campagna modenese nel weekend.'},
          {questionId: 'aqq_preaffido_ok', value: true},
        ],
      },
      createdAt: daysAgo(4),
      updatedAt: daysAgo(1),
    },
    {
      id: 'ado_app_3',
      organizationId: 'org_rifugio_colline',
      listingId: 'ado_list_nina',
      dogId: 'ado_dog_nina',
      referenceCode: 'ADO-2027-1043',
      verificationCodeSimulated: '3319',
      applicantName: 'Matteo Rizzo (Famiglia Rizzo)',
      applicantEmail: 'matteo.rizzo@famiglia.esempio.it',
      contactVerifiedSimulated: true,
      city: 'San Lazzaro di Savena',
      housingType: 'house_with_yard',
      householdSummary: 'Coppia con lavoro alternato da casa e giardino recintato.',
      experienceSummary: 'Esperienza precedente con un cane da ferma in famiglia.',
      motivation: 'Abbiamo già svolto due passeggiate conoscitive in stallo con Nina.',
      status: 'pre_affido',
      assignedVolunteerAccountId: 'acc_org_vol_1',
      interviewSummary: {
        scheduledLabel: 'Sabato mattina al rifugio · colloquio completato',
        mode: 'in_person',
        notesForFamily: 'Ottima sintonia durante la prima passeggiata condivisa.',
      },
      preAffidoSummary: {
        periodLabel: '14 giorni di preaffido accompagnato in famiglia',
        volunteerSupportName: 'Giulia Ferretti',
        guidanceForFamily: 'Mantenere routine calme e aggiornare la volontaria dopo i primi 5 giorni.',
      },
      createdAt: daysAgo(18),
      updatedAt: daysAgo(3),
    },
    {
      id: 'ado_app_4',
      organizationId: 'org_rifugio_colline',
      listingId: 'ado_list_lupo',
      dogId: 'ado_dog_lupo',
      referenceCode: 'ADO-2027-1044',
      verificationCodeSimulated: '6520',
      applicantAccountId: 'acc_owner',
      applicantName: 'Marco Bellini',
      applicantEmail: 'marco.bellini@esempio.it',
      contactVerifiedSimulated: true,
      city: 'Bologna',
      housingType: 'house_with_yard',
      householdSummary: 'Contesto familiare calmo e abituato a ritmi regolari.',
      experienceSummary: 'Proprietario di Anakin, esperienze serene su passeggiate in natura.',
      motivation: 'Offrire una casa accogliente e stabile a un cane senior tranquillo.',
      status: 'completed',
      assignedVolunteerAccountId: 'acc_org_vol_1',
      interviewSummary: {
        scheduledLabel: 'Colloquio conoscitivo completato',
        mode: 'in_person',
      },
      preAffidoSummary: {
        periodLabel: 'Preaffido positivo di 10 giorni',
        volunteerSupportName: 'Giulia Ferretti',
      },
      proposalSummary: {
        proposedAt: daysAgo(6),
        messageForFamily: 'Siamo felici di proporvi la formalizzazione dell’affido di Lupo.',
        familyAcceptedAt: daysAgo(5),
      },
      lifeInviteStatus: 'pending',
      createdAt: daysAgo(22),
      updatedAt: daysAgo(4),
    },
    {
      id: 'ado_app_5',
      organizationId: 'org_casa_olmo',
      listingId: 'ado_list_olivia',
      dogId: 'ado_dog_olivia',
      referenceCode: 'ADO-2027-2051',
      verificationCodeSimulated: '7741',
      applicantName: 'Sofia Greco',
      applicantEmail: 'sofia.greco@famiglia.esempio.it',
      contactVerifiedSimulated: true,
      city: 'Sassuolo',
      housingType: 'rural',
      householdSummary: 'Casa indipendente in prima collina modenese, contesto molto silenzioso.',
      experienceSummary: 'Ha affiancato una volontaria di stallo per due anni.',
      motivation: 'Dare tempo e spazio a un segugio giovane e sensibile.',
      status: 'in_review',
      assignedVolunteerAccountId: 'acc_org_vol_2',
      createdAt: daysAgo(5),
      updatedAt: daysAgo(2),
    },
  ];

  const adoptionApplicationEvents: AdoptionApplicationEvent[] = [
    {
      id: 'ado_evt_1',
      applicationId: 'ado_app_1',
      organizationId: 'org_rifugio_colline',
      type: 'submitted',
      actorType: 'family',
      actorName: 'Lucia Martini (Famiglia Martini)',
      titleIt: 'Candidatura inviata senza account',
      titleEn: 'Application submitted without an account',
      detailIt: 'Riferimento ADO-2027-1041 rilasciato. In attesa di presa in carico.',
      detailEn: 'Reference ADO-2027-1041 issued. Awaiting review.',
      visibleToFamily: true,
      createdAt: daysAgo(2),
    },
    {
      id: 'ado_evt_2',
      applicationId: 'ado_app_2',
      organizationId: 'org_rifugio_colline',
      type: 'submitted',
      actorType: 'family',
      actorName: 'Elena Conti',
      titleIt: 'Candidatura inviata',
      titleEn: 'Application submitted',
      visibleToFamily: true,
      createdAt: daysAgo(4),
    },
    {
      id: 'ado_evt_3',
      applicationId: 'ado_app_2',
      organizationId: 'org_rifugio_colline',
      type: 'volunteer_assigned',
      actorType: 'manager',
      actorName: 'Chiara Montanari',
      titleIt: 'Referente assegnato al percorso',
      titleEn: 'Volunteer assigned to review',
      detailIt: 'La volontaria Giulia seguirà il confronto iniziale.',
      detailEn: 'Volunteer Giulia will guide the initial conversation.',
      visibleToFamily: true,
      createdAt: daysAgo(3),
    },
    {
      id: 'ado_evt_4',
      applicationId: 'ado_app_2',
      organizationId: 'org_rifugio_colline',
      type: 'clarification_requested',
      actorType: 'volunteer',
      actorName: 'Giulia Ferretti',
      titleIt: 'Richiesta chiarimenti inviata alla famiglia',
      titleEn: 'Clarification request sent to family',
      detailIt: 'In attesa di riscontro sull’organizzazione pomeridiana.',
      detailEn: 'Awaiting family reply on afternoon schedule.',
      visibleToFamily: true,
      createdAt: daysAgo(1),
    },
    {
      id: 'ado_evt_5',
      applicationId: 'ado_app_3',
      organizationId: 'org_rifugio_colline',
      type: 'pre_affido_started',
      actorType: 'manager',
      actorName: 'Chiara Montanari',
      titleIt: 'Percorso preaffido avviato',
      titleEn: 'Pre-adoption placement started',
      detailIt: 'Periodo conoscitivo di 14 giorni seguito da Giulia.',
      detailEn: '14-day introductory placement supported by Giulia.',
      visibleToFamily: true,
      createdAt: daysAgo(3),
    },
    {
      id: 'ado_evt_6',
      applicationId: 'ado_app_4',
      organizationId: 'org_rifugio_colline',
      type: 'placement_completed',
      actorType: 'manager',
      actorName: 'Chiara Montanari',
      titleIt: 'Affido completato',
      titleEn: 'Placement completed',
      detailIt: 'Invito simulato ad attivare il profilo KineXa Life di Lupo pronto.',
      detailEn: 'Simulated invitation to activate Lupo’s KineXa Life profile is ready.',
      visibleToFamily: true,
      createdAt: daysAgo(4),
    },
  ];

  const adoptionPrivateNotes: AdoptionPrivateNote[] = [
    {
      id: 'ado_note_1',
      applicationId: 'ado_app_2',
      organizationId: 'org_rifugio_colline',
      authorAccountId: 'acc_org_vol_1',
      authorName: 'Giulia Ferretti',
      authorRole: 'volunteer',
      content:
        'Nota interna riservata: profilo molto attento ai bisogni del cane, verificare solo organizzazione pausa pranzo prima di fissare incontro al rifugio.',
      createdAt: daysAgo(1),
    },
    {
      id: 'ado_note_2',
      applicationId: 'ado_app_5',
      organizationId: 'org_casa_olmo',
      authorAccountId: 'acc_org_vol_2',
      authorName: 'Matteo Galli',
      authorRole: 'volunteer',
      content:
        'Nota interna Casa dell’Olmo: attendere che Olivia completi la prima settimana di stabilizzazione nel nuovo stallo prima di organizzare la visita.',
      createdAt: daysAgo(2),
    },
  ];

  const adoptionPlacements: AdoptionPlacement[] = [
    {
      id: 'ado_plc_1',
      organizationId: 'org_rifugio_colline',
      dogId: 'ado_dog_lupo',
      listingId: 'ado_list_lupo',
      applicationId: 'ado_app_4',
      familyName: 'Marco Bellini',
      familyAccountId: 'acc_owner',
      completedAt: daysAgo(4),
      completedByAccountId: 'acc_org_mgr_1',
      completedByName: 'Chiara Montanari',
      lifeProfileActivated: false,
      handoverSummaryIt:
        'Affido completato dal Rifugio delle Colline. Scheda base pronta per eventuale attivazione Life da parte della famiglia.',
      handoverSummaryEn:
        'Placement completed by Rifugio delle Colline. Baseline card ready for optional Life profile activation by the family.',
    },
  ];

  const adoptionFollowers: AdoptionFollower[] = [
    {
      id: 'ado_fol_1',
      dogId: 'ado_dog_arturo',
      organizationId: 'org_rifugio_colline',
      followerName: 'Chiara S.',
      followerEmail: 'chiara.s@esempio.it',
      status: 'active',
      subscribedAt: daysAgo(12),
    },
  ];

  const adoptionStoryUpdates: AdoptionStoryUpdate[] = [
    {
      id: 'ado_upd_1',
      dogId: 'ado_dog_arturo',
      organizationId: 'org_rifugio_colline',
      authorName: 'Giulia Ferretti · Volontaria',
      titleIt: 'Passeggiata olfattiva tra gli ulivi',
      titleEn: 'Scent walk among the olive trees',
      bodyIt:
        'Questa settimana Arturo ha esplorato un nuovo sentiero collinare con lunghina da cinque metri: si ferma con calma ad annusare e cerca spesso lo sguardo della volontaria ai bivi.',
      bodyEn:
        'This week Arturo explored a new hillside trail on a five-meter long line: he pauses calmly to sniff and checks in naturally at path junctions.',
      careStatusSnapshot: 'shelter',
      publishedAt: daysAgo(5),
    },
    {
      id: 'ado_upd_2',
      dogId: 'ado_dog_nina',
      organizationId: 'org_rifugio_colline',
      authorName: 'Chiara Montanari · Referente',
      titleIt: 'Prime giornate serene in preaffido',
      titleEn: 'Calm first days in pre-adoption',
      bodyIt:
        'Nina sta prendendo confidenza con i suoi nuovi ritmi domestici insieme alla famiglia e al supporto della volontaria referente.',
      bodyEn:
        'Nina is settling gently into her new household routine together with the family and volunteer support.',
      careStatusSnapshot: 'foster',
      publishedAt: daysAgo(3),
    },
    {
      id: 'ado_upd_3',
      dogId: 'ado_dog_bruno',
      organizationId: 'org_casa_olmo',
      authorName: "Davide Rinaldi · Casa dell'Olmo",
      titleIt: 'Rientro protetto in stallo rurale',
      titleEn: 'Safe return to rural foster care',
      bodyIt:
        'Bruno è tornato con serenità presso uno dei nostri stalli di fiducia. L’appello resta chiuso finché non completeremo con calma il suo nuovo percorso di osservazione.',
      bodyEn:
        'Bruno returned calmly to one of our trusted foster homes. His appeal remains closed while we gently complete his reassessment.',
      careStatusSnapshot: 'returned',
      publishedAt: daysAgo(1),
    },
  ];

  return {
    adoptionOrganizations,
    organizationMemberships,
    adoptionDogs,
    adoptionListings,
    adoptionQuestionnaires,
    adoptionQuestionnaireAssignments,
    adoptionApplications,
    adoptionApplicationEvents,
    adoptionPrivateNotes,
    adoptionPlacements,
    adoptionFollowers,
    adoptionStoryUpdates,
  };
};
