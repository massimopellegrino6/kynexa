import {CourseCurriculum, CourseLesson, CourseModule} from '../types/academy';
import {ACADEMY_RAW_COURSES} from './academyData';

interface SeedLessonSpec {
  id: string;
  titleIt: string;
  titleEn: string;
  descriptionIt: string;
  descriptionEn: string;
  durationSeconds: number;
  lessonType: CourseLesson['lessonType'];
  isPreview?: boolean;
  previewContentIt?: string;
  previewContentEn?: string;
  previewTopicsIt?: string[];
  previewTopicsEn?: string[];
  previewObjectiveIt?: string;
  previewObjectiveEn?: string;
}

interface SeedModuleSpec {
  id: string;
  titleIt: string;
  titleEn: string;
  descriptionIt: string;
  descriptionEn: string;
  lessons: SeedLessonSpec[];
}

function buildModules(
  courseId: string,
  specs: SeedModuleSpec[]
): CourseModule[] {
  return specs.map((mod, mIdx) => ({
    id: mod.id,
    courseId,
    order: mIdx + 1,
    titleIt: mod.titleIt,
    titleEn: mod.titleEn,
    descriptionIt: mod.descriptionIt,
    descriptionEn: mod.descriptionEn,
    lessons: mod.lessons.map((les, lIdx) => ({
      id: les.id,
      moduleId: mod.id,
      order: lIdx + 1,
      titleIt: les.titleIt,
      titleEn: les.titleEn,
      descriptionIt: les.descriptionIt,
      descriptionEn: les.descriptionEn,
      durationSeconds: les.durationSeconds,
      lessonType: les.lessonType,
      isPreview: Boolean(les.isPreview),
      previewContentIt: les.previewContentIt,
      previewContentEn: les.previewContentEn,
      previewTopicsIt: les.previewTopicsIt,
      previewTopicsEn: les.previewTopicsEn,
      previewObjectiveIt: les.previewObjectiveIt,
      previewObjectiveEn: les.previewObjectiveEn,
    })),
  }));
}

export const ACADEMY_CURRICULA: Record<string, CourseCurriculum> = {
  // 1. I primi giorni insieme (3 modules, 4 lessons, 55 min = 3300s)
  academy_first_days: {
    courseId: 'academy_first_days',
    experienceRequiredIt:
      'Nessuna esperienza richiesta: pensato per famiglie al primo cucciolo o nei primi giorni a casa.',
    experienceRequiredEn:
      'No prior experience required: designed for first-time puppy guardians and households in week one.',
    prerequisitesIt: [
      'Nessuna conoscenza cinofila preliminare necessaria.',
      'Utile prima dell’arrivo o durante i primi 15 giorni di convivenza.',
    ],
    prerequisitesEn: [
      'No previous dog-training background needed.',
      'Helpful before pickup day or during your first two weeks together.',
    ],
    materialsIt: [
      'Cuccia o tappeto morbido in una zona tranquilla della casa',
      'Masticabili naturali adatti alla taglia del cucciolo',
      'Pettorina leggera e guinzaglio fisso da 2–3 metri',
    ],
    materialsEn: [
      'Quiet resting bed or mat away from heavy foot traffic',
      'Age-appropriate natural chews suited to puppy jaw size',
      'Lightweight Y-harness and a 2–3m standard fixed leash',
    ],
    modules: buildModules('academy_first_days', [
      {
        id: 'm_first_days_1',
        titleIt: 'Preparare gli spazi di casa prima dell’arrivo',
        titleEn: 'Setting up quiet zones at home before arrival',
        descriptionIt:
          'Come ridurre lo stress ambientale creando riferimenti chiari e protetti fin dal primo ingresso.',
        descriptionEn:
          'How to lower early household stress with predictable, quiet rest spaces from day one.',
        lessons: [
          {
            id: 'l_first_days_1',
            titleIt: 'La prima sera in casa: cosa fare e cosa evitare',
            titleEn: 'Your first evening home: what helps and what overwhelms',
            descriptionIt:
              'Organizzare accoglienza graduale, luci soffuse e assenza di visite eccessive nelle prime 48 ore.',
            descriptionEn:
              'Setting up a calm arrival, soft household tempo, and spacing out visitors in the first 48 hours.',
            durationSeconds: 900,
            lessonType: 'video',
            isPreview: true,
            previewContentIt:
              'L’arrivo in una casa nuova è un cambiamento enorme per un cucciolo abituato ai fratelli e agli odori dell’allevamento. In questa lezione introduttiva vediamo come predisporre una zona di riposo protetta e perché rimandare feste o incontri affollati aiuta il cucciolo a orientarsi con serenità.',
            previewContentEn:
              'Stepping into a brand-new home marks a huge transition for a puppy used to littermates and familiar kennel scents. In this introductory lesson, we walk through setting up a sheltered rest area and why postponing crowded welcomes helps your puppy settle calmly.',
            previewTopicsIt: [
              'Scegliere l’angolo più calmo della casa senza isolare il cucciolo',
              'Ridurre gli stimoli visivi e sonori nelle prime 48 ore',
              'Gestire i primi bisogni senza rimproveri',
            ],
            previewTopicsEn: [
              'Picking the quietest household spot without isolating your puppy',
              'Lowering visual and sound overload over the first 48 hours',
              'Handling early potty breaks calmly without scolding',
            ],
            previewObjectiveIt:
              'Allestire una zona riposo sicura e gestire con calma le prime 48 ore insieme.',
            previewObjectiveEn:
              'Set up a safe rest zone and guide the first 48 hours with calm predictability.',
          },
          {
            id: 'l_first_days_2',
            titleIt: 'Micro-ambienti e sicurezza domestica',
            titleEn: 'Puppy-proofing rooms and household safety',
            descriptionIt:
              'Cavi, piante, barriere morbide e oggetti accessibili nei primi giorni.',
            descriptionEn:
              'Cords, plants, soft room dividers, and everyday safety habits.',
            durationSeconds: 720,
            lessonType: 'text',
          },
        ],
      },
      {
        id: 'm_first_days_2',
        titleIt: 'Sonno, masticazione naturale e tempi di recupero',
        titleEn: 'Sleep, natural chewing, and decompression windows',
        descriptionIt:
          'Riconoscere il bisogno fisiologico di sonno (18–20 ore) e prevenire la sovraeccitazione serale.',
        descriptionEn:
          'Supporting 18–20 hours of daily puppy rest and preventing overtired zoomies.',
        lessons: [
          {
            id: 'l_first_days_3',
            titleIt: 'Distinguere stanchezza e iperattività nel cucciolo',
            titleEn: 'Telling puppy fatigue apart from excess energy',
            descriptionIt:
              'Segnali di stanchezza che spesso scambiamo per voglia di giocare ancora.',
            descriptionEn:
              'How overtired cues often disguise themselves as restless mouthing or zooming.',
            durationSeconds: 900,
            lessonType: 'video',
          },
        ],
      },
      {
        id: 'm_first_days_3',
        titleIt: 'Le prime uscite brevi senza sovraccarico',
        titleEn: 'First short outings without overstimulation',
        descriptionIt:
          'Tempo di osservazione da fermo, esplorazione olfattiva lenta e rientro sereno.',
        descriptionEn:
          'Unrushed sniffing, quiet observation stops, and ending walks before fatigue hits.',
        lessons: [
          {
            id: 'l_first_days_4',
            titleIt: 'Cinque minuti di mondo: guidare il ritmo fuori casa',
            titleEn: 'Five minutes of world: pacing early outdoor curiosity',
            descriptionIt:
              'Esercizio pratico per accompagnare il cucciolo nei primi metri fuori dal portone.',
            descriptionEn:
              'Practical field template for guiding those very first calm outings near home.',
            durationSeconds: 780,
            lessonType: 'practical_exercise',
          },
        ],
      },
    ]),
  },

  // 2. Introduzione al mantrailing (3 modules, 6 lessons, 100 min = 6000s)
  academy_mantrailing_intro: {
    courseId: 'academy_mantrailing_intro',
    experienceRequiredIt:
      'Nessuna esperienza olfattiva richiesta. Adatto a cani di ogni razza, taglia ed età adulta o giovane.',
    experienceRequiredEn:
      'No prior scent-work experience needed. Suitable for dogs of any breed, age, or build.',
    prerequisitesIt: [
      'Il cane è a proprio agio indossando una pettorina ad Y.',
      'Utile avere un amico o familiare disponibile per brevi piste introduttive.',
    ],
    prerequisitesEn: [
      'Your dog is comfortable wearing a fitted Y-harness.',
      'Helpful to have a friend or family member assist as a simple trail layer.',
    ],
    materialsIt: [
      'Pettorina dedicata ad Y che lasci libere le articolazioni delle spalle',
      'Lunghina antiscivolo da 5 o 7 metri (es. biothane o tessuto gommato)',
      'Sacchetto richiudibile con oggetto personale profumato e premio molto gradito',
    ],
    materialsEn: [
      'Dedicated Y-front harness allowing free shoulder extension',
      'Non-slip 5–7 meter tracking line (biothane or rubberized webbing)',
      'Clean scent article pouch plus high-value moisture-rich rewards',
    ],
    modules: buildModules('academy_mantrailing_intro', [
      {
        id: 'm_mantrailing_intro_1',
        titleIt: 'Scelta della pettorina ad Y e della lunghina corretta',
        titleEn: 'Choosing a Y-harness and non-slip tracking line',
        descriptionIt:
          'Perché l’attrezzatura influenza postura, respiro e fluidità di lettura fin dalla prima pista.',
        descriptionEn:
          'Why harness fit and line grip shape breathing, movement, and clean communication from trail one.',
        lessons: [
          {
            id: 'l_mantrailing_intro_1',
            titleIt: 'Cos’è il mantrailing collaborativo e come comunica il cane',
            titleEn: 'What collaborative mantrailing is and how dogs communicate on trail',
            descriptionIt:
              'Differenza tra seguire un odore individuale e cercare oggetti o cibo, osservando postura e ritmo del naso.',
            descriptionEn:
              'How human-scent trailing differs from ground tracking, and what early nasal cues look like.',
            durationSeconds: 900,
            lessonType: 'video',
            isPreview: true,
            previewContentIt:
              'Nel mantrailing il cane non esegue un esercizio meccanico: mette in gioco autonomia decisionale, fiuto naturale e collaborazione silenziosa con il conduttore. In questa prima lezione osserviamo cosa accade nella mente e nella postura del cane nei primi dieci secondi di pista, e perché il nostro ruolo è imparare ad ascoltare prima di intervenire.',
            previewContentEn:
              'In mantrailing your dog is not performing a rigid drill—they combine independent problem-solving, innate scent ability, and quiet trust in you. In this opening lesson, we look closely at posture and breathing during the first ten seconds on scent, and why listening comes before steering.',
            previewTopicsIt: [
              'Come nasce la motivazione olfattiva senza pressioni',
              'Differenza tra guida attiva del conduttore e ascolto della lunghina',
              'Perché tutti i cani, non solo le razze da pista, traggono beneficio dal lavoro di naso',
            ],
            previewTopicsEn: [
              'Building authentic scent motivation without artificial pressure',
              'The difference between steering the dog and reading light line tension',
              'Why dogs of every background thrive through calm scent work',
            ],
            previewObjectiveIt:
              'Comprendere il principio guida del mantrailing collaborativo e impostare il giusto atteggiamento di osservazione.',
            previewObjectiveEn:
              'Understand the core philosophy of collaborative mantrailing and establish an observational mindset.',
          },
          {
            id: 'l_mantrailing_intro_2',
            titleIt: 'Ergonomia della pettorina ad Y e impugnatura della lunghina',
            titleEn: 'Y-harness ergonomics and smooth long-line management',
            descriptionIt:
              'Come raccogliere e rilasciare 5–7 metri di lunghina senza strattoni o nodi.',
            descriptionEn:
              'Coiling, feeding, and braking 5–7 meters of line cleanly without abrupt pulls.',
            durationSeconds: 1020,
            lessonType: 'practical_exercise',
          },
        ],
      },
      {
        id: 'm_mantrailing_intro_2',
        titleIt: 'Il rituale di partenza e la motivazione olfattiva',
        titleEn: 'Start rituals and natural scent drive',
        descriptionIt:
          'Costruire una sequenza chiara tra preparazione, input olfattivo e partenza serena.',
        descriptionEn:
          'Establishing a clear routine from gear up to scent presentation and confident departure.',
        lessons: [
          {
            id: 'l_mantrailing_intro_3',
            titleIt: 'Presentare l’oggetto campione (scent article) senza confusione',
            titleEn: 'Presenting the scent article cleanly without confusion',
            descriptionIt:
              'Tempi, posizione delle mani e igiene dell’odore nelle prime sessioni.',
            descriptionEn:
              'Hand placement, timing, and keeping the starting scent sample uncontaminated.',
            durationSeconds: 1080,
            lessonType: 'video',
          },
          {
            id: 'l_mantrailing_intro_4',
            titleIt: 'I primi metri nel bosco: costruire successo immediato',
            titleEn: 'The first woodland meters: designing early clarity',
            descriptionIt:
              'Piste brevi e lineari per dare sicurezza sia al cane che al conduttore.',
            descriptionEn:
              'Short, clear beginner trails designed to build confidence for both handler and dog.',
            durationSeconds: 960,
            lessonType: 'practical_exercise',
          },
        ],
      },
      {
        id: 'm_mantrailing_intro_3',
        titleIt: 'Seguire il cane agli incroci senza interferire',
        titleEn: 'Following trail decisions at junctions without interference',
        descriptionIt:
          'Riconoscere verifica, cambio direzione e segnale di ritrovamento finale.',
        descriptionEn:
          'Distinguishing junction checks, direction commitments, and clear arrival alerts.',
        lessons: [
          {
            id: 'l_mantrailing_intro_5',
            titleIt: 'Leggere coda, ritmo respiratorio e testa alta vs. bassa',
            titleEn: 'Reading tail carriage, breathing tempo, and head height',
            descriptionIt:
              'Analisi video di sequenze reali in bosco per distinguere ricerca attiva e distrazione.',
            descriptionEn:
              'Real woodland video breakdowns showing active scenting versus ambient curiosity.',
            durationSeconds: 1020,
            lessonType: 'video',
          },
          {
            id: 'l_mantrailing_intro_6',
            titleIt: 'Verifica di chiusura: riconoscere quando il cane è fuori pista',
            titleEn: 'Check & review: spotting when your dog loses the trail',
            descriptionIt:
              'Breve quiz osservazionale sui segnali più frequenti nei primi incroci.',
            descriptionEn:
              'Observational self-check on common junction body-language shifts.',
            durationSeconds: 1020,
            lessonType: 'quiz',
          },
        ],
      },
    ]),
  },

  // 3. Capire il linguaggio del cane (3 modules, 5 lessons, 75 min = 4500s)
  academy_dog_language: {
    courseId: 'academy_dog_language',
    experienceRequiredIt:
      'Nessuna esperienza preliminare richiesta. Ideale per proprietari e futuri adottanti.',
    experienceRequiredEn:
      'No prior experience needed. Ideal for dog guardians and future owners alike.',
    prerequisitesIt: [
      'Nessuno: il percorso parte dall’osservazione naturale delle situazioni quotidiane.',
    ],
    prerequisitesEn: [
      'None: every lesson builds from everyday observation in real-world parks and sidewalks.',
    ],
    materialsIt: [
      'Taccuino o note sul telefono per annotare i segnali osservati in passeggiata',
    ],
    materialsEn: [
      'Notebook or phone notes to log calm signals spotted during everyday walks',
    ],
    modules: buildModules('academy_dog_language', [
      {
        id: 'm_dog_lang_1',
        titleIt: 'Postura, sguardo e segnali di calma nella vita reale',
        titleEn: 'Posture, gaze, and calming signals in real situations',
        descriptionIt:
          'Andare oltre i luoghi comuni ("scodinzola quindi è felice") leggendo tutto il corpo.',
        descriptionEn:
          'Looking past myths ("tail wag equals friendly") to read weight distribution and facial softness.',
        lessons: [
          {
            id: 'l_dog_lang_1',
            titleIt: 'Il corpo parla in sequenza: peso, orecchie e linea dorsale',
            titleEn: 'Reading the whole dog: weight shift, ear set, and topline',
            descriptionIt:
              'Perché un singolo segnale fuori contesto inganna e come leggere la sequenza completa.',
            descriptionEn:
              'Why isolated signals mislead and how reading clusters gives accurate emotional context.',
            durationSeconds: 900,
            lessonType: 'video',
            isPreview: true,
            previewContentIt:
              'I cani comunicano costantemente attraverso micro-aggiustamenti del peso corporeo, direzione dello sguardo e ritmo del respiro molto prima di abbaiare o tirare. Imparare a cogliere questi piccoli indizi cambia completamente il modo in cui accompagni il tuo cane al parco o per strada.',
            previewContentEn:
              'Dogs broadcast rich information through subtle weight shifts, eye blinks, and pace changes long before barking or lunging ever happen. Learning to spot these quiet details transforms how you navigate busy parks and sidewalks together.',
            previewTopicsIt: [
              'I tre assi della postura: avanti, neutro, arretrato',
              'Micro-segnali di decompressione (scrollarsi, annusare a terra, voltare il capo)',
              'Come contesto e distanza cambiano il significato dello scodinzolio',
            ],
            previewTopicsEn: [
              'The three weight-balance zones: forward, neutral, and shifted back',
              'Decompression signals: shake-offs, ground sniffs, and soft head turns',
              'Why tail speed and height matter more than wagging alone',
            ],
            previewObjectiveIt:
              'Identificare almeno quattro segnali precoci di comfort o tensione durante una normale passeggiata.',
            previewObjectiveEn:
              'Recognize at least four early comfort or tension cues during an everyday walk.',
          },
          {
            id: 'l_dog_lang_2',
            titleIt: 'Leccate di naso, sbadigli e deviazioni ad arco',
            titleEn: 'Lip licks, yawns, and polite curving arcs',
            descriptionIt:
              'Casi filmati al parco urbano per riconoscere richieste pacifiche di spazio.',
            descriptionEn:
              'Real park clips demonstrating polite distance-increasing communication.',
            durationSeconds: 840,
            lessonType: 'video',
          },
        ],
      },
      {
        id: 'm_dog_lang_2',
        titleIt: 'Gestire gli incontri al guinzaglio e gli spazi stretti',
        titleEn: 'Navigating leash greetings and narrow paths',
        descriptionIt:
          'Come offrire spazio fisico ed evitare incroci frontali forzati.',
        descriptionEn:
          'Offering lateral space and replacing nose-to-nose bottlenecks with polite arcs.',
        lessons: [
          {
            id: 'l_dog_lang_3',
            titleIt: 'Distanza di comfort e soglia individuale',
            titleEn: 'Comfort distance and individual thresholds',
            descriptionIt:
              'Misurare quando il cane riesce ancora a pensare e quando lo stimolo è troppo vicino.',
            descriptionEn:
              'Measuring when your dog can still stay relaxed versus when proximity builds pressure.',
            durationSeconds: 960,
            lessonType: 'video',
          },
          {
            id: 'l_dog_lang_4',
            titleIt: 'Esercizio di osservazione silenziosa in passeggiata',
            titleEn: 'Silent observation walk checklist',
            descriptionIt:
              'Protocollo pratico da 10 minuti per osservare le scelte spontanee del tuo cane.',
            descriptionEn:
              'A 10-minute field observation exercise tracking your dog’s spontaneous choices.',
            durationSeconds: 900,
            lessonType: 'practical_exercise',
          },
        ],
      },
      {
        id: 'm_dog_lang_3',
        titleIt: 'Prevenire lo stress leggendo i primi indizi',
        titleEn: 'Preventing stress by reading early cues',
        descriptionIt:
          'Collegare etogramma, ritmo giornaliero e recupero emotivo.',
        descriptionEn:
          'Connecting body language logs to daily pace and quiet recovery.',
        lessons: [
          {
            id: 'l_dog_lang_5',
            titleIt: 'Verifica visiva: interpreta quattro incontri reali',
            titleEn: 'Visual check: interpreting four real dog greetings',
            descriptionIt:
              'Quiz guidato su situazioni quotidiane tra marciapiede, area cani e sentiero.',
            descriptionEn:
              'Guided observational quiz across sidewalk, park, and trail scenarios.',
            durationSeconds: 900,
            lessonType: 'quiz',
          },
        ],
      },
    ]),
  },

  // 4. Il richiamo nella vita reale (3 modules, 6 lessons, 95 min = 5700s)
  academy_real_life_recall: {
    courseId: 'academy_real_life_recall',
    experienceRequiredIt:
      'Adatto sia a chi parte da zero sia a chi vuole ricostruire un richiamo perso per ripetizioni a vuoto.',
    experienceRequiredEn:
      'Great for starting fresh or rebuilding a cue that lost reliability around distractions.',
    prerequisitesIt: [
      'Consigliata pettorina comoda e lunghina da 5–10 metri per le prime uscite in sicurezza.',
    ],
    prerequisitesEn: [
      'A comfortable harness and 5–10m safety line are recommended during progression steps.',
    ],
    materialsIt: [
      'Lunghina da 5–10 metri per pratica protetta',
      'Gioco interattivo e premi rapidi ad alto valore',
    ],
    materialsEn: [
      '5–10m tracking or long safety line',
      'Tug or pocket toy plus quick high-value food rewards',
    ],
    modules: buildModules('academy_real_life_recall', [
      {
        id: 'm_recall_1',
        titleIt: 'Motivazione al rientro e valore della relazione',
        titleEn: 'Return motivation and reinforcing engagement',
        descriptionIt:
          'Perché il rientro deve portare valore e non significare automaticamente fine del divertimento.',
        descriptionEn:
          'Why coming back must predict connection and opportunity rather than immediately ending freedom.',
        lessons: [
          {
            id: 'l_recall_1',
            titleIt: 'Il richiamo non è un ordine: è un invito ad alta fiducia',
            titleEn: 'Recall is an invitation built on trust, not repetition',
            descriptionIt:
              'Come cambiare dinamica fin dal primo giorno e smettere di avvelenare il vecchio segnale.',
            descriptionEn:
              'How to reset an overused recall word and anchor joy into turning back toward you.',
            durationSeconds: 900,
            lessonType: 'video',
            isPreview: true,
            previewContentIt:
              'Molti cani ignorano il richiamo non per testardaggine, ma perché il segnale viene usato nei momenti più difficili o coincide sempre con l’aggancio immediato del guinzaglio. In questa lezione vediamo come ricostruire l’entusiasmo del ritorno rendendo il momento accanto a te più interessante della distrazione.',
            previewContentEn:
              'Many dogs tune out recall cues not out of stubbornness, but because the word is shouted in overwhelming moments or always signals the leash clipping right back on. Here we reset the emotional history of returning so checking in feels rewarding rather than restrictive.',
            previewTopicsIt: [
              'Scegliere un segnale nuovo e pulito quando serve ripartire',
              'Il ciclo presa-rilascio per evitare che il rientro spenga l’uscita',
              'Timing del rinforzo durante lo scatto di ritorno',
            ],
            previewTopicsEn: [
              'Selecting a clean new cue when starting fresh',
              'Using catch-and-release rewards so recall preserves freedom',
              'Reward placement to build fast, joyful returns',
            ],
            previewObjectiveIt:
              'Impostare la meccanica base del nuovo segnale di richiamo in ambiente privo di distrazioni.',
            previewObjectiveEn:
              'Establish the foundational mechanic of a fresh recall cue in a low-distraction space.',
          },
          {
            id: 'l_recall_2',
            titleIt: 'Giochi di rientro e orientamento spontaneo',
            titleEn: 'Check-in games and spontaneous orientation',
            descriptionIt:
              'Premiare gli sguardi volontari prima ancora di pronunciare il segnale.',
            descriptionEn:
              'Reinforcing voluntary check-ins before you even call.',
            durationSeconds: 960,
            lessonType: 'practical_exercise',
          },
        ],
      },
      {
        id: 'm_recall_2',
        titleIt: 'Progressione graduale con distrazioni ambientali',
        titleEn: 'Gradual distraction proofing in meadows and trails',
        descriptionIt:
          'Scalare odori, altri cani a distanza e movimenti improvvisi su prato.',
        descriptionEn:
          'Layering scent distractions, distant wildlife, and other dogs progressively.',
        lessons: [
          {
            id: 'l_recall_3',
            titleIt: 'Lavorare con la lunghina senza tirare il cane verso di sé',
            titleEn: 'Safety line handling without reeling your dog in',
            descriptionIt:
              'Differenza tra sicurezza passiva e pressione meccanica.',
            descriptionEn:
              'Keeping the line strictly as a safety net rather than a steering wheel.',
            durationSeconds: 1020,
            lessonType: 'video',
          },
          {
            id: 'l_recall_4',
            titleIt: 'Scala di difficoltà in quattro tappe ambientali',
            titleEn: 'Four-stage outdoor distraction ladder',
            descriptionIt:
              'Pianificazione settimanale per passare da cortile a sentiero collinare.',
            descriptionEn:
              'Weekly progression grid from yard practice to open hillside trails.',
            durationSeconds: 900,
            lessonType: 'text',
          },
        ],
      },
      {
        id: 'm_recall_3',
        titleIt: 'Errori comuni che svalutano il segnale di richiamo',
        titleEn: 'Avoiding common handler timing mistakes',
        descriptionIt:
          'Quando NON chiamare e come gestire rientri lenti con serenità.',
        descriptionEn:
          'Knowing when not to call and handling distracted hesitation calmly.',
        lessons: [
          {
            id: 'l_recall_5',
            titleIt: 'Richiamo d’emergenza vs. gestione quotidiana del guinzaglio',
            titleEn: 'Emergency recall vs. everyday management',
            descriptionIt:
              'Riconoscere quando è più sicuro andare a prendere il cane anziché ripetere il nome.',
            descriptionEn:
              'Deciding when management beats calling to protect long-term cue reliability.',
            durationSeconds: 960,
            lessonType: 'video',
          },
          {
            id: 'l_recall_6',
            titleIt: 'Piano pratico delle prime 3 settimane sul campo',
            titleEn: 'Your 3-week outdoor recall field plan',
            descriptionIt:
              'Schema riepilogativo con esercizi di consolidamento e auto-valutazione.',
            descriptionEn:
              'Structured consolidation drills and readiness checks before off-leash release.',
            durationSeconds: 960,
            lessonType: 'practical_exercise',
          },
        ],
      },
    ]),
  },

  // 5. Prepararsi ad accogliere un cane (2 modules, 4 lessons, 45 min = 2700s)
  academy_prepare_dog: {
    courseId: 'academy_prepare_dog',
    experienceRequiredIt:
      'Pensato specificamente per chi non possiede ancora un cane e desidera scegliere consapevolmente.',
    experienceRequiredEn:
      'Created specifically for prospective owners without a dog yet who want clear planning tools.',
    prerequisitesIt: [
      'Nessuno: basta la volontà di analizzare con onestà i propri ritmi settimanali.',
    ],
    prerequisitesEn: [
      'None: bring an honest overview of your household schedule and living setup.',
    ],
    materialsIt: [
      'Foglio o agenda per tracciare una settimana tipo di lavoro, svago e assenze',
    ],
    materialsEn: [
      'Calendar or worksheet to map a typical week of work, errands, and backup care',
    ],
    modules: buildModules('academy_prepare_dog', [
      {
        id: 'm_prepare_1',
        titleIt: 'Mappare una settimana reale di lavoro e imprevisti',
        titleEn: 'Mapping a realistic work week and backup care',
        descriptionIt:
          'Ore fuori casa, rete di supporto, budget continuativo ed esigenze reali di movimento e calma.',
        descriptionEn:
          'Daily hours away, support networks, ongoing care budgeting, and realistic exercise balance.',
        lessons: [
          {
            id: 'l_prepare_1',
            titleIt: 'Tempo reale, energia e aspettative senza idealizzazioni',
            titleEn: 'Real daily time, energy balance, and realistic expectations',
            descriptionIt:
              'Analisi onesta di cosa cambia nella routine feriale, nei viaggi e negli imprevisti.',
            descriptionEn:
              'An honest look at how weekdays, holidays, and emergencies shift once a dog joins your home.',
            durationSeconds: 660,
            lessonType: 'video',
            isPreview: true,
            previewContentIt:
              'Prima ancora di scegliere una razza o visitare un rifugio, la domanda più utile è guardare con sincerità alla propria settimana reale. In questa lezione costruiamo una fotografia concreta di orari, spazi domestici e rete di supporto per capire quale profilo di cane può vivere davvero sereno con te.',
            previewContentEn:
              'Before picking a breed or contacting a rescue, the most helpful step is mapping your real weekly rhythm honestly. Here we walk through daily schedules, home acoustics, and backup care so you can match a dog’s needs with your actual life.',
            previewTopicsIt: [
              'Come stimare i tempi di gestione quotidiana tra uscite e riposo',
              'Rete di supporto per malattia, turni lunghi o viaggi di lavoro',
              'Voci di budget ricorrenti (alimentazione, prevenzione veterinaria, educazione)',
            ],
            previewTopicsEn: [
              'Estimating real daily care windows beyond weekend walks',
              'Setting up backup care for work travel or illness',
              'Recurring household budget items (food, preventive vet care, training)',
            ],
            previewObjectiveIt:
              'Compilare una griglia settimanale realistica prima di avviare la ricerca del cane.',
            previewObjectiveEn:
              'Complete a realistic weekly care assessment before beginning your search.',
          },
          {
            id: 'l_prepare_2',
            titleIt: 'Checklist del budget annuale e della rete familiare',
            titleEn: 'Annual care checklist and household alignment',
            descriptionIt:
              'Allineare aspettative e compiti tra tutti i membri della famiglia.',
            descriptionEn:
              'Aligning responsibilities and boundaries across everyone sharing the home.',
            durationSeconds: 660,
            lessonType: 'text',
          },
        ],
      },
      {
        id: 'm_prepare_2',
        titleIt: 'Scegliere tra cucciolo, adulto da adozione o razza specifica',
        titleEn: 'Comparing puppy adoption, adult rescue, and thoughtful breeding',
        descriptionIt:
          'Criteri obiettivi per orientarsi tra adozione responsabile e allevamento etico.',
        descriptionEn:
          'Objective criteria to navigate responsible rescue adoption vs. ethical breeding.',
        lessons: [
          {
            id: 'l_prepare_3',
            titleIt: 'Attitudini di razza e storie individuali in canile',
            titleEn: 'Breed tendencies vs. individual adult rescue histories',
            descriptionIt:
              'Cosa aspettarsi in termini di tempra, sensibilità sociale e tempi di adattamento.',
            descriptionEn:
              'Comparing hereditary traits in puppies with known personality profiles in adult rescues.',
            durationSeconds: 720,
            lessonType: 'video',
          },
          {
            id: 'l_prepare_4',
            titleIt: 'Le 10 domande chiave per allevatori o volontari del rifugio',
            titleEn: '10 smart questions for breeders or shelter teams',
            descriptionIt:
              'Guida pronta all’uso per il primo incontro conoscitivo.',
            descriptionEn:
              'Ready-to-use conversation guide for your first visit or interview.',
            durationSeconds: 660,
            lessonType: 'quiz',
          },
        ],
      },
    ]),
  },

  // 6. Nosework in casa e in giardino (3 modules, 5 lessons, 65 min = 3900s)
  academy_home_nosework: {
    courseId: 'academy_home_nosework',
    experienceRequiredIt:
      'Nessuna esperienza richiesta. Adatto anche a cuccioli, cani senior o cani in convalescenza tranquilla.',
    experienceRequiredEn:
      'No experience needed. Gentle enough for puppies, seniors, and quiet recovery days.',
    prerequisitesIt: [
      'Nessuno: gli esercizi si svolgono su pavimento antiscivolo o prato sicuro.',
    ],
    prerequisitesEn: [
      'None: drills run cleanly on non-slip floors or calm backyard grass.',
    ],
    materialsIt: [
      '4–6 scatole di cartone pulite prive di punti metallici',
      'Bocconcini profumati o gioco preferito facilmente raggiungibile',
    ],
    materialsEn: [
      '4–6 clean cardboard boxes without metal staples',
      'Fragrant small food rewards or a favorite safe toy',
    ],
    modules: buildModules('academy_home_nosework', [
      {
        id: 'm_nosework_1',
        titleIt: 'Perché 15 minuti di naso valgono un’ora di corsa',
        titleEn: 'Why 15 minutes of focused sniffing satisfies high mental energy',
        descriptionIt:
          'Impatto cognitivo dell’olfatto sulla calma emotiva e sulla riduzione dello stress.',
        descriptionEn:
          'How problem-solving through scent lowers cortisol and builds quiet satisfaction.',
        lessons: [
          {
            id: 'l_nosework_1',
            titleIt: 'Come ragiona il cane quando cerca con il naso',
            titleEn: 'How your dog thinks while working scent puzzles',
            descriptionIt:
              'Stanchezza mentale sana rispetto all’eccitazione da lancio della pallina.',
            descriptionEn:
              'Healthy cognitive fatigue versus repetitive chase arousal.',
            durationSeconds: 720,
            lessonType: 'video',
            isPreview: true,
            previewContentIt:
              'Nei giorni di pioggia o quando il tuo cane ha bisogno di canalizzare energie senza accumulare adrenalina, poche sessioni mirate di nosework domestico offrono appagamento profondo. Vediamo perché l’elaborazione olfattiva richiede concentrazione pura e come impostare la primissima ricerca con una sola scatola.',
            previewContentEn:
              'On rainy days or whenever your dog needs rich mental engagement without spiking adrenaline, short home nosework sessions deliver deep satisfaction. Let us see why olfactory processing invites calm focus and how to introduce a simple single-box search safely.',
            previewTopicsIt: [
              'Differenza tra attivazione fisica ripetitiva e soddisfazione cognitiva',
              'Preparare la stanza su superfici sicure senza rischi di scivolo',
              'Premiare direttamente dentro la fonte di successo',
            ],
            previewTopicsEn: [
              'Comparing repetitive chase energy with deep olfactory satisfaction',
              'Setting safe search zones on non-slip rugs or grass',
              'Rewarding neatly at source to build persistence',
            ],
            previewObjectiveIt:
              'Avviare una prima micro-sessione olfattiva di 5 minuti senza creare frustrazione.',
            previewObjectiveEn:
              'Run a first calm 5-minute scent-box search cleanly.',
          },
          {
            id: 'l_nosework_2',
            titleIt: 'Allestire le prime scatole in sicurezza',
            titleEn: 'Setting up your first safe box searches',
            descriptionIt:
              'Distanze iniziali e numero massimo di ripetizioni per mantenere alto l’entusiasmo.',
            descriptionEn:
              'Starter spacing and keeping reps brief so confidence stays high.',
            durationSeconds: 780,
            lessonType: 'practical_exercise',
          },
        ],
      },
      {
        id: 'm_nosework_2',
        titleIt: 'Progressione con scatole, angoli e altezze variabili',
        titleEn: 'Box progressions, corners, and elevated scent hides',
        descriptionIt:
          'Variare altezza, materiali e disposizione esterna in giardino.',
        descriptionEn:
          'Introducing varied textures, patio corners, and gentle elevated targets.',
        lessons: [
          {
            id: 'l_nosework_3',
            titleIt: 'Dalle scatole aperte agli oggetti quotidiani e al giardino',
            titleEn: 'Transitioning from open boxes to garden nooks',
            descriptionIt:
              'Utilizzare vasi rovesciati, tronchi e sedie da esterno per piste naturali.',
            descriptionEn:
              'Using garden pots, tree bark, and patio chairs for creative outdoor searches.',
            durationSeconds: 840,
            lessonType: 'video',
          },
          {
            id: 'l_nosework_4',
            titleIt: 'Tre schemi progressivi per giornate piovose o cani senior',
            titleEn: 'Three progressive layouts for rainy days and seniors',
            descriptionIt:
              'Esercizi a basso impatto articolare adattabili a qualsiasi appartamento.',
            descriptionEn:
              'Low-impact puzzle maps adaptable to small apartments.',
            durationSeconds: 780,
            lessonType: 'practical_exercise',
          },
        ],
      },
      {
        id: 'm_nosework_3',
        titleIt: 'Osservare autonomia e frustrazione durante la ricerca',
        titleEn: 'Supporting independence without inducing frustration',
        descriptionIt:
          'Quando restare in silenzio e quando abbassare la difficoltà per chiudere con successo.',
        descriptionEn:
          'Knowing when to stay quiet and when to simplify a tricky hide.',
        lessons: [
          {
            id: 'l_nosework_5',
            titleIt: 'Errori del conduttore: indicare col dito e suggerire troppo presto',
            titleEn: 'Resisting the urge to point and solve puzzles for your dog',
            descriptionIt:
              'Osservazione guidata di come lasciare ragionare il cane in autonomia.',
            descriptionEn:
              'Observing independent search persistence without premature handler hints.',
            durationSeconds: 780,
            lessonType: 'video',
          },
        ],
      },
    ]),
  },

  // 7. Passeggiata serena e gestione del guinzaglio (3 modules, 6 lessons, 90 min = 5400s)
  academy_calm_leash: {
    courseId: 'academy_calm_leash',
    experienceRequiredIt:
      'Adatto a tutti i proprietari che desiderano migliorare scorrevolezza e comunicazione al guinzaglio.',
    experienceRequiredEn:
      'Designed for owners looking to replace leash pulling with calm shared rhythm.',
    prerequisitesIt: [
      'Pettorina ben regolata e guinzaglio fisso da almeno 2,5–3 metri (evitando guinzagli estensibili nelle esercitazioni).',
    ],
    prerequisitesEn: [
      'A well-fitted harness and fixed 2.5–3m leash (retractable leashes are discouraged here).',
    ],
    materialsIt: [
      'Guinzaglio fisso morbido da 2,5 o 3 metri',
      'Pettorina ad H o Y confortevole',
    ],
    materialsEn: [
      'Soft 2.5–3m fixed leash',
      'Comfortable H- or Y-style walking harness',
    ],
    modules: buildModules('academy_calm_leash', [
      {
        id: 'm_leash_1',
        titleIt: 'Ergonomia di guinzaglio lungo e pettorina',
        titleEn: 'Longer leashes and movement-friendly harnesses',
        descriptionIt:
          'Perché un guinzaglio troppo corto genera automaticamente tensione e perdita di equilibrio.',
        descriptionEn:
          'Why overly short leashes trigger automatic oppositional reflex and stiffness.',
        lessons: [
          {
            id: 'l_leash_1',
            titleIt: 'Meccanica della tensione zero: come cambia l’andatura con 3 metri',
            titleEn: 'Loose-line physics: how 3 meters changes walking posture',
            descriptionIt:
              'Come impugnare, piegare e accorciare con fluidità senza strattoni al polso.',
            descriptionEn:
              'Hand-over-hand line gathering and posture shifts without jerky arm locks.',
            durationSeconds: 840,
            lessonType: 'video',
            isPreview: true,
            previewContentIt:
              'La maggior parte della tensione al guinzaglio non nasce dalla volontà di "comandare", ma da un ritmo incompatibile tra due specie che camminano a velocità diverse e da uno spazio troppo corto per annusare. Vediamo come piccoli aggiustamenti di impugnatura e lunghezza regalano respiro immediato a entrambi.',
            previewContentEn:
              'Most leash pulling is not about stubbornness—it comes from mismatched walking tempos between two species and too little slack to follow natural scents. Here we examine gentle grip and leash-length adjustments that create instant breathing room for both of you.',
            previewTopicsIt: [
              'Regolare correttamente pettorina ad Y/H lasciando libera l’ascella',
              'Raccogliere e cedere tessuto con due mani senza bloccare le spalle',
              'Scegliere tratti iniziali larghi per allenare la scorrevolezza',
            ],
            previewTopicsEn: [
              'Checking harness clearance behind the elbows and along the sternum',
              'Smooth two-hand line feeding without wrist locks',
              'Choosing low-stress wide paths to practice loose-leash feel',
            ],
            previewObjectiveIt:
              'Riconoscere e regolare una tenuta morbida del guinzaglio mantenendo la linea a "J".',
            previewObjectiveEn:
              'Hold and feed a soft J-shaped leash curve during calm neighborhood strides.',
          },
          {
            id: 'l_leash_2',
            titleIt: 'Verifica pratica della vestibilità e presa a due mani',
            titleEn: 'Harness fit check and smooth line-handling drill',
            descriptionIt:
              'Esercizio di sensibilizzazione prima ancora di uscire su strada.',
            descriptionEn:
              'Two-minute indoor handling drill before stepping onto busy streets.',
            durationSeconds: 900,
            lessonType: 'practical_exercise',
          },
        ],
      },
      {
        id: 'm_leash_2',
        titleIt: 'Ritmo del conduttore e pause olfattive guidate',
        titleEn: 'Handler pacing and intentional sniff pauses',
        descriptionIt:
          'Integrare lettura ambientale e soste olfattive per abbassare la frenesia di partenza.',
        descriptionEn:
          'Blending sniff breaks and gentle verbal check-ins to cool rushed starts.',
        lessons: [
          {
            id: 'l_leash_3',
            titleIt: 'I primi 3 minuti fuori dal portone: decomprimere subito',
            titleEn: 'The first 3 minutes out the door: cooling excitement early',
            descriptionIt:
              'Routine semplice per uscire senza trascinamento fino al marciapiede.',
            descriptionEn:
              'Simple doorway and sidewalk exit routines to set a calm tone.',
            durationSeconds: 960,
            lessonType: 'video',
          },
          {
            id: 'l_leash_4',
            titleIt: 'Segnali gentili di cambio direzione e invito a seguirti',
            titleEn: 'Gentle direction cues and inviting turns',
            descriptionIt:
              'Comunicare svolte attraverso postura e passo prima di tirare.',
            descriptionEn:
              'Signaling turns with body angle and soft voice cues instead of pulling.',
            durationSeconds: 900,
            lessonType: 'practical_exercise',
          },
        ],
      },
      {
        id: 'm_leash_3',
        titleIt: 'Passaggi stretti e gestione della tensione zero',
        titleEn: 'Narrow sidewalks and maintaining loose-line dialogue',
        descriptionIt:
          'Affrontare incroci, biciclette e passaggi stretti proteggendo lo spazio del cane.',
        descriptionEn:
          'Guiding safe turns around tight alleys, bikes, and unexpected distractions.',
        lessons: [
          {
            id: 'l_leash_5',
            titleIt: 'Incroci stretti: curva protettiva e posizionamento del corpo',
            titleEn: 'Tight passes: shielding space with body placement',
            descriptionIt:
              'Mettersi tra stimolo e cane riducendo la necessità di accorciare di scatto.',
            descriptionEn:
              'Placing yourself thoughtfully between distractions and your dog.',
            durationSeconds: 900,
            lessonType: 'video',
          },
          {
            id: 'l_leash_6',
            titleIt: 'Diario settimanale delle passeggiate serene',
            titleEn: 'Weekly walk reflection & pacing log',
            descriptionIt:
              'Valutare progressi e contesti ancora troppo densi per regolare i percorsi.',
            descriptionEn:
              'Reviewing route difficulty and environmental density across the week.',
            durationSeconds: 900,
            lessonType: 'text',
          },
        ],
      },
    ]),
  },

  // 8. Leggere le tracce: mantrailing intermedio (4 modules, 9 lessons, 210 min = 12600s)
  academy_intermediate_mantrailing: {
    courseId: 'academy_intermediate_mantrailing',
    experienceRequiredIt:
      'Richiesta esperienza introduttiva nel mantrailing o completamento di un corso base sul lavoro di pista.',
    experienceRequiredEn:
      'Foundational mantrailing experience recommended (completed an intro course or regular beginner sessions).',
    prerequisitesIt: [
      'Il cane riconosce l’odore campione e segue brevi piste lineari con motivazione costante.',
      'Gestione fluida della lunghina in ambiente naturale.',
    ],
    prerequisitesEn: [
      'Your dog understands scent articles and completes simple woodland trails reliably.',
      'Comfortable handling a 7–10m tracking line without abrupt stops.',
    ],
    materialsIt: [
      'Pettorina dedicata e lunghina da 7–10 metri',
      'Bandierine segna-pista per la fase di apprendimento del conduttore',
      'Collaborazione di almeno un figurante e un osservatore su piste medie',
    ],
    materialsEn: [
      'Dedicated Y-harness and 7–10m tracking line',
      'Trail markers for post-run learning checks (removed during blind runs)',
      'Assistant trail layer for aged and surface-transition exercises',
    ],
    modules: buildModules('academy_intermediate_mantrailing', [
      {
        id: 'm_mantra_int_1',
        titleIt: 'Microclima, correnti ascensionali e ristagni d’odore',
        titleEn: 'Microclimate, thermal currents, and scent pooling',
        descriptionIt:
          'Come umidità, sole diretto, pendenze e barriere fisiche spostano la scia molecolare.',
        descriptionEn:
          'How sun exposure, humidity, slopes, and walls shift scent cones away from footsteps.',
        lessons: [
          {
            id: 'l_mantra_int_1',
            titleIt: 'Perché l’odore non resta fermo sulle orme del figurante',
            titleEn: 'Why human scent drifts off the exact footstep path',
            descriptionIt:
              'Fisica semplice delle particelle odorose tra bosco ombroso, radura e muretti.',
            descriptionEn:
              'Understanding air movement, shade edges, and scent eddies on variable ground.',
            durationSeconds: 1320,
            lessonType: 'video',
            isPreview: true,
            previewContentIt:
              'Chi inizia il mantrailing cerca spesso con gli occhi il percorso esatto dove ha camminato il figurante, dubitando del cane quando taglia una curva o costeggia una siepe. In questa lezione analizziamo con grafici reali e riprese sul campo come vento laterale e calore spostano l’odore, permettendoti di fidarti del cane nei tratti meno intuitivi.',
            previewContentEn:
              'Many intermediate handlers still watch the trail layer’s exact footsteps with their eyes, questioning their dog when they cut a corner or hug a hedgerow. Using real field footage, we map how crosswinds and thermal shifts displace scent pools so you can trust your dog intelligently.',
            previewTopicsIt: [
              'Effetto camino, ristagni sotto siepi e rimbalzi su pareti',
              'Differenza tra orma meccanica e nuvola olfattiva portata dal vento',
              'Annotare meteo e vento prima di far partire la pista',
            ],
            previewTopicsEn: [
              'Scent pooling under hedges, shade lines, and building walls',
              'Distinguishing footstep tracks from wind-shifted scent plumes',
              'Logging wind direction and temperature before starting a trail',
            ],
            previewObjectiveIt:
              'Prevedere le principali deviazioni della scia dovute a vento trasversale e ostacoli fisici.',
            previewObjectiveEn:
              'Anticipate major wind-driven scent drift around obstacles and open clearings.',
          },
          {
            id: 'l_mantra_int_2',
            titleIt: 'Leggere l’angolo di ingresso del vento nelle radure aperte',
            titleEn: 'Wind angles across sunlit meadows and forest edges',
            descriptionIt:
              'Come cambia il cono di ricerca quando il vento colpisce di lato o alle spalle.',
            descriptionEn:
              'Comparing crosswind versus tailwind working postures in open grass.',
            durationSeconds: 1440,
            lessonType: 'video',
          },
        ],
      },
      {
        id: 'm_mantra_int_2',
        titleIt: 'Transizione tra sterrato, erba alta e asfalto urbano',
        titleEn: 'Transitions from forest floor to paved intersections',
        descriptionIt:
          'Sostenere concentrazione e autonomia sulle superfici dure a bassa ritenzione.',
        descriptionEn:
          'Supporting focus when trails cross dry asphalt and brick alleys.',
        lessons: [
          {
            id: 'l_mantra_int_3',
            titleIt: 'Preparare il cane al cambio di superficie senza perdere ritmo',
            titleEn: 'Prepping transitions onto hard surfaces smoothly',
            descriptionIt:
              'Rallentare con il corpo alle soglie erbose e concedere tempo di elaborazione.',
            descriptionEn:
              'Slowing handler movement at surface edges to avoid pushing past faint scent.',
            durationSeconds: 1380,
            lessonType: 'video',
          },
          {
            id: 'l_mantra_int_4',
            titleIt: 'Piste su asfalto e cortili: gestione delle distrazioni urbane',
            titleEn: 'Asphalt crossings and managing quiet urban traffic',
            descriptionIt:
              'Protocolli di sicurezza e spazio di verifica sui marciapiedi.',
            descriptionEn:
              'Safety spacing and line pauses near driveways and sidewalks.',
            durationSeconds: 1500,
            lessonType: 'practical_exercise',
          },
          {
            id: 'l_mantra_int_5',
            titleIt: 'Analisi di caso: recupero dopo un bivio asfaltato',
            titleEn: 'Case breakdown: recovering scent past a paved T-junction',
            descriptionIt:
              'Studio passo-passo di un binomio che verifica tre direzioni prima di confermare.',
            descriptionEn:
              'Step-by-step clip analysis of a dog clearing three arms of a paved junction.',
            durationSeconds: 1320,
            lessonType: 'video',
          },
        ],
      },
      {
        id: 'm_mantra_int_3',
        titleIt: 'Differenziare l’esplorazione di verifica dal cambio pista',
        titleEn: 'Distinguishing check-behavior from trail loss',
        descriptionIt:
          'Riconoscere il lavoro di negazione (check) evitando di richiamare il cane troppo presto.',
        descriptionEn:
          'Respecting negative-indication checks without cutting off problem-solving.',
        lessons: [
          {
            id: 'l_mantra_int_6',
            titleIt: 'Il linguaggio del "no": leggere quando un’uscita è negativa',
            titleEn: 'Reading a clear "no" when your dog rules out a false branch',
            descriptionIt:
              'Cambio di tensione, postura delle spalle e ritorno rapido verso l’incrocio.',
            descriptionEn:
              'Subtle line softening and crisp U-turns back toward the decision point.',
            durationSeconds: 1440,
            lessonType: 'video',
          },
          {
            id: 'l_mantra_int_7',
            titleIt: 'Quiz video: lavoro negativo o cambio traccia?',
            titleEn: 'Video quiz: genuine check vs. off-scent drifting',
            descriptionIt:
              'Valutazione guidata di scenari intermedi su pista invecchiata 30 minuti.',
            descriptionEn:
              'Guided judgment drill across 30-minute aged woodland trails.',
            durationSeconds: 1380,
            lessonType: 'quiz',
          },
        ],
      },
      {
        id: 'm_mantra_int_4',
        titleIt: 'Pianificare piste cieche in sicurezza',
        titleEn: 'Designing progressive blind trails safely',
        descriptionIt:
          'Passare da piste conosciute a vere piste cieche (blind/single-blind) senza perdere qualità.',
        descriptionEn:
          'Stepping cleanly into single-blind runs with safety spotters.',
        lessons: [
          {
            id: 'l_mantra_int_8',
            titleIt: 'Ruolo del figurante esperto e dell’osservatore di sicurezza',
            titleEn: 'Briefing your trail layer and safety flanker',
            descriptionIt:
              'Comunicazione discreta e gestione degli incroci stradali durante le prove cieche.',
            descriptionEn:
              'Silent handoff cues and road safety coverage during blind practice.',
            durationSeconds: 1380,
            lessonType: 'text',
          },
          {
            id: 'l_mantra_int_9',
            titleIt: 'Progetto finale: disegnare una sessione progressione 4 piste',
            titleEn: 'Capstone: mapping a 4-trail progressive training day',
            descriptionIt:
              'Piano pratico completo da applicare con il proprio gruppo locale o in stage.',
            descriptionEn:
              'Complete workout template to run with your local group or workshop.',
            durationSeconds: 1440,
            lessonType: 'practical_exercise',
          },
        ],
      },
    ]),
  },

  // 9. Agility: basi e coordinazione (3 modules, 7 lessons, 120 min = 7200s)
  academy_agility_basics: {
    courseId: 'academy_agility_basics',
    experienceRequiredIt:
      'Adatto a cani giovani (dopo chiusura delle cartilagini di accrescimento per salti) o adulti sani senza esperienza sportiva.',
    experienceRequiredEn:
      'Suitable for healthy adult dogs (and mature adolescents for low ground drills) with zero sport background.',
    prerequisitesIt: [
      'Il cane è fisicamente sano e adatto a movimento attivo su prato.',
      'Per cuccioli o cani in crescita svolgere esclusivamente i moduli a terra senza salti.',
    ],
    prerequisitesEn: [
      'Dog is healthy and cleared for active meadow play.',
      'For growing dogs under skeletal maturity, perform only ground-level flatwork drills.',
    ],
    materialsIt: [
      'Due coni o ciotole target e una bacchetta leggera appoggiabile a terra (bump)',
      'Spazio erboso pianeggiante e premi rapidi o gioco da riporto/tira e molla',
    ],
    materialsEn: [
      'Two training cones and one light ground-level pole or wing set',
      'Flat non-slip grassy area plus high-motivation play or food rewards',
    ],
    modules: buildModules('academy_agility_basics', [
      {
        id: 'm_agility_1',
        titleIt: 'Riscaldamento dinamico e propriocezione a terra',
        titleEn: 'Dynamic warm-ups and ground-level proprioception',
        descriptionIt:
          'Consapevolezza del treno posteriore, passo lento su superfici e attivazione muscolare pre-sessione.',
        descriptionEn:
          'Rear-end awareness, steady warm-ups, and muscular readiness before speed.',
        lessons: [
          {
            id: 'l_agility_1',
            titleIt: 'Perché l’agility sicura comincia sempre a terra',
            titleEn: 'Why safe agility starts on the ground before any bar goes up',
            descriptionIt:
              'Costruire equilibrio, ritmo di falcata e sicurezza articolare senza fretta.',
            descriptionEn:
              'Building stride awareness, balance, and shoulder protection long before jump height matters.',
            durationSeconds: 960,
            lessonType: 'video',
            isPreview: true,
            previewContentIt:
              'Prima che il cane stacchi da terra su un ostacolo, la differenza tra uno sport sano e un sovraccarico nasce dalla preparazione fisica e dalla chiarezza delle nostre linee. In questa lezione impostiamo un riscaldamento di cinque minuti e i primi giochi di propriocezione utili a qualsiasi cane attivo.',
            previewContentEn:
              'Long before a dog clears a bar, safe athleticism starts with warm-up habits, stride confidence, and clear handler lines. In this preview lesson we walk through a calm five-minute warm-up and simple ground-level coordination drills that protect joints at every age.',
            previewTopicsIt: [
              'Sequenza breve di riscaldamento e defaticamento a fine gioco',
              'Esercizi con bastoni a terra per la consapevolezza delle zampe posteriori',
              'Adattare intensità ed età scheletrica in modo prudente',
            ],
            previewTopicsEn: [
              'A crisp 5-minute warm-up and cool-down habit',
              'Cavaletti ground poles for rear-limb coordination',
              'Keeping impact low until growth plates fully mature',
            ],
            previewObjectiveIt:
              'Eseguire un riscaldamento dinamico sicuro e due esercizi di coordinazione a terra.',
            previewObjectiveEn:
              'Run a safe warm-up sequence and two ground-level coordination games.',
          },
          {
            id: 'l_agility_2',
            titleIt: 'Circonduzioni lente, target e cambi di appoggio',
            titleEn: 'Slow wraps, foot targets, and weight shifts',
            descriptionIt:
              'Esercizi brevi su prato per allenare flessibilità ed equilibrio.',
            descriptionEn:
              'Short turf exercises developing natural turn balance.',
            durationSeconds: 1020,
            lessonType: 'practical_exercise',
          },
        ],
      },
      {
        id: 'm_agility_2',
        titleIt: 'Linee di conduzione e lettura delle curve',
        titleEn: 'Handler lines and clear turn cues',
        descriptionIt:
          'Muovere spalle, petto e piedi in anticipo rispetto alla traiettoria del cane.',
        descriptionEn:
          'Cueing lines early with shoulders, torso rotation, and footwork.',
        lessons: [
          {
            id: 'l_agility_3',
            titleIt: 'Girare intorno al cono: autonomia senza inseguire la mano',
            titleEn: 'Cone wraps: building forward drive without hand chasing',
            descriptionIt:
              'Posizionamento del premio per mantenere traiettorie pulite e strette.',
            descriptionEn:
              'Reward placement that encourages tight, confident turns.',
            durationSeconds: 1080,
            lessonType: 'video',
          },
          {
            id: 'l_agility_4',
            titleIt: 'Segnali di direzione: spalle, sguardo e voce a tempo',
            titleEn: 'Directional timing: shoulders, gaze, and cue cadence',
            descriptionIt:
              'Sincronizzare l’informazione prima che il cane stacchi.',
            descriptionEn:
              'Delivering direction info cleanly before takeoff rather than mid-air.',
            durationSeconds: 1020,
            lessonType: 'video',
          },
          {
            id: 'l_agility_5',
            titleIt: 'Sequenza di conduzione tra due coni in movimento',
            titleEn: 'Two-cone handling flow drill',
            descriptionIt:
              'Esercizio pratico per provare cambi fronte e tagli fluidi senza ostacoli.',
            descriptionEn:
              'Practice drill for smooth front crosses and deceleration cues.',
            durationSeconds: 1080,
            lessonType: 'practical_exercise',
          },
        ],
      },
      {
        id: 'm_agility_3',
        titleIt: 'Approccio graduale a salti bassi e tunnel',
        titleEn: 'Gradual low-bar and tunnel confidence',
        descriptionIt:
          'Introduzione positiva agli attrezzi rispettando tempi e sicurezza di atterraggio.',
        descriptionEn:
          'Calm confidence around low wings and short straight tunnels.',
        lessons: [
          {
            id: 'l_agility_6',
            titleIt: 'Dal salto rasoterra all’atterraggio bilanciato',
            titleEn: 'Low bumps to balanced landings',
            descriptionIt:
              'Criteri di altezza moderata e controllo della linea d’uscita.',
            descriptionEn:
              'Keeping bars low while mastering straight approach and landing lines.',
            durationSeconds: 1020,
            lessonType: 'video',
          },
          {
            id: 'l_agility_7',
            titleIt: 'Introdurre il tunnel corto senza pressione acustica',
            titleEn: 'Short straight tunnels without noise pressure',
            descriptionIt:
              'Tunnel fissato bene a terra e progressione per cani prudenti.',
            descriptionEn:
              'Securing tunnel bags properly and supporting cautious dogs.',
            durationSeconds: 1020,
            lessonType: 'practical_exercise',
          },
        ],
      },
    ]),
  },

  // 10. Hoopers e sport a basso impatto (4 modules, 8 lessons, 145 min = 8700s)
  academy_hoopers_sport: {
    courseId: 'academy_hoopers_sport',
    experienceRequiredIt:
      'Nessuna esperienza agonistica richiesta. Perfetto per cani senior, taglie giganti o binomi che cercano sport a zero salti.',
    experienceRequiredEn:
      'No sport background required. Great for senior dogs, giant breeds, or teams wanting jump-free teamwork.',
    prerequisitesIt: [
      'Il cane riesce a camminare e trottare serenamente su prato.',
    ],
    prerequisitesEn: [
      'Dog moves comfortably at a gentle trot on open grass.',
    ],
    materialsIt: [
      '2–3 archi leggeri (hoops) o cerchi morbidi fissati a terra',
      'Un cono o barile morbido e premi posizionabili a distanza',
    ],
    materialsEn: [
      '2–3 lightweight grounded hoops or garden arches',
      'One soft barrel/cone target plus a remote food/toy bowl',
    ],
    modules: buildModules('academy_hoopers_sport', [
      {
        id: 'm_hoopers_1',
        titleIt: 'Archivio segnali direzionali: destra, sinistra, avanti',
        titleEn: 'Building reliable directional cues: left, right, forward',
        descriptionIt:
          'Costruire vocaboli chiari e indipendenti dal movimento continuo del conduttore.',
        descriptionEn:
          'Creating crystal-clear verbal and hand cues without running side by side.',
        lessons: [
          {
            id: 'l_hoopers_1',
            titleIt: 'Cos’è l’Hoopers: sport fluido senza salti né curve strette',
            titleEn: 'What Hoopers is: flowing teamwork without jumps or tight turns',
            descriptionIt:
              'Principi di sicurezza articolare e autonomia direzionale a distanza.',
            descriptionEn:
              'How wide sweeping arcs protect joints while training brilliant distance skills.',
            durationSeconds: 1080,
            lessonType: 'video',
            isPreview: true,
            previewContentIt:
              'L’Hoopers permette anche a cani anziani, di taglia pesante o con conduttori che non possono correre velocemente di divertirsi in percorsi dinamici e intelligenti. In questa lezione introduttiva scopriamo le linee ampie prive di salti e come iniziare in sicurezza con il primo passaggio attraverso un arco.',
            previewContentEn:
              'Hoopers opens dynamic team sports to senior dogs, heavy breeds, and handlers who prefer steering from a calm zone rather than sprinting. In this preview lesson we explore jump-free flowing lines and how to introduce the very first hoop safely.',
            previewTopicsIt: [
              'Perché eliminare salti e curve a gomito tutela schiena e gomiti',
              'Differenza tra guida vicina e zona di conduzione ferma',
              'Impostare il valore del premio "avanti" verso la ciotola target',
            ],
            previewTopicsEn: [
              'Why wide turns and jump-free lines protect spine and joints',
              'Working from a stationary handler box rather than racing',
              'Building confident forward drive to a remote target bowl',
            ],
            previewObjectiveIt:
              'Comprendere la filosofia Hoopers e avviare la prima linea retta verso un target.',
            previewObjectiveEn:
              'Understand Hoopers principles and launch a first confident straight-line hoop send.',
          },
          {
            id: 'l_hoopers_2',
            titleIt: 'Costruire il segnale "avanti" su due archi in linea',
            titleEn: 'Building the forward cue through two aligned hoops',
            descriptionIt:
              'Esercizio progressivo con premio posizionato in fondo alla linea.',
            descriptionEn:
              'Progressive send drill with target reward placed cleanly ahead.',
            durationSeconds: 1080,
            lessonType: 'practical_exercise',
          },
        ],
      },
      {
        id: 'm_hoopers_2',
        titleIt: 'Lavoro su cerchi (hoops) e botti senza salti',
        titleEn: 'Working hoops and barrels without impact',
        descriptionIt:
          'Introduzione a curve larghe intorno alla botte e passaggi fluidi.',
        descriptionEn:
          'Shaping wide barrel wraps and smooth tunnel passages.',
        lessons: [
          {
            id: 'l_hoopers_3',
            titleIt: 'Giro botte morbido e distinzione destra/sinistra',
            titleEn: 'Smooth barrel turns and clean left/right naming',
            descriptionIt:
              'Mantenere archi larghi e scorrevoli rispettando l’angolo di uscita.',
            descriptionEn:
              'Keeping turns wide and ergonomic around low barrels.',
            durationSeconds: 1140,
            lessonType: 'video',
          },
          {
            id: 'l_hoopers_4',
            titleIt: 'Combinare arco + botte + tunnel morbido',
            titleEn: 'Chaining hoop + barrel + wide tunnel',
            descriptionIt:
              'Prime micro-sequenze da 3 attrezzi in giardino.',
            descriptionEn:
              'Three-obstacle backyard flow routines.',
            durationSeconds: 1080,
            lessonType: 'practical_exercise',
          },
        ],
      },
      {
        id: 'm_hoopers_3',
        titleIt: 'Espansione graduale della distanza dal conduttore',
        titleEn: 'Extending distance while staying connected',
        descriptionIt:
          'Allontanarsi passo dopo passo mantenendo entusiasmo e precisione.',
        descriptionEn:
          'Stepping back incrementally while preserving speed and line clarity.',
        lessons: [
          {
            id: 'l_hoopers_5',
            titleIt: 'La zona di conduzione: guidare da fermo a 8–12 metri',
            titleEn: 'The handler box: cueing cleanly from 8–12 meters back',
            descriptionIt:
              'Postura aperta e braccia chiare per non inviare messaggi contraddittori.',
            descriptionEn:
              'Open shoulders and clean arm signals from distance.',
            durationSeconds: 1080,
            lessonType: 'video',
          },
          {
            id: 'l_hoopers_6',
            titleIt: 'Protocollo dei 2 passi indietro senza perdere l’attrezzo',
            titleEn: 'The two-steps-back distance protocol',
            descriptionIt:
              'Come tornare brevemente vicini se il cane si gira a cercare conferma.',
            descriptionEn:
              'When to step back closer briefly to restore distance confidence.',
            durationSeconds: 1140,
            lessonType: 'practical_exercise',
          },
        ],
      },
      {
        id: 'm_hoopers_4',
        titleIt: 'Gestione della velocità emotiva nei cani veloci',
        titleEn: 'Balancing speed and focus in high-drive dogs',
        descriptionIt:
          'Mantenere ascolto e precisione anche nei cani più rapidi.',
        descriptionEn:
          'Keeping fast dogs thoughtful and responsive on distance cues.',
        lessons: [
          {
            id: 'l_hoopers_7',
            titleIt: 'Pause calme e reset emotivo tra una sequenza e l’altra',
            titleEn: 'Calm resets between fast hoop runs',
            descriptionIt:
              'Usare brevi pause olfattive tra le ripetizioni.',
            descriptionEn:
              'Using short sniff decompression breaks between sequences.',
            durationSeconds: 1020,
            lessonType: 'video',
          },
          {
            id: 'l_hoopers_8',
            titleIt: 'Percorso completo dimostrativo e auto-valutazione',
            titleEn: 'Full starter sequence walkthrough & self-review',
            descriptionIt:
              'Analisi di un percorso scorrevole da 6 archi adatto anche a cani senior.',
            descriptionEn:
              'Reviewing a flowing 6-hoop senior-friendly sequence.',
            durationSeconds: 1080,
            lessonType: 'quiz',
          },
        ],
      },
    ]),
  },

  // 11. Primo soccorso e prevenzione quotidiana (3 modules, 5 lessons, 50 min = 3000s)
  // NOTE: Strictly preventive observation & non-invasive stabilization until reaching vet; NO medical/clinical protocols.
  academy_first_aid: {
    courseId: 'academy_first_aid',
    experienceRequiredIt:
      'Nessuna conoscenza sanitaria richiesta. Corso divulgativo di prevenzione e osservazione responsabile per ogni proprietario.',
    experienceRequiredEn:
      'No medical training required. Educational prevention & triage awareness for every dog guardian.',
    prerequisitesIt: [
      'Avere a portata di mano il numero della propria clinica veterinaria e del pronto soccorso H24 locale.',
      'Ricordare che il corso non sostituisce in alcun caso la visita o l’intervento medico veterinario.',
    ],
    prerequisitesEn: [
      'Save your regular veterinary clinic and nearest 24/7 emergency clinic numbers in your phone.',
      'This educational course supports safe preparation and never replaces professional veterinary care.',
    ],
    materialsIt: [
      'Termometro digitale dedicato (uso preventivo solo su indicazione)',
      'Garze sterili, benda coesiva e soluzione fisiologica per il kit da zaino',
    ],
    materialsEn: [
      'Sterile gauze pads, cohesive wrap, and saline rinse for a basic outdoor kit',
      'Contact card with nearest veterinary clinic details',
    ],
    modules: buildModules('academy_first_aid', [
      {
        id: 'm_first_aid_1',
        titleIt: 'Riconoscere i parametri vitali normali a riposo',
        titleEn: 'Checking resting vitals: gums, pulse, and breathing',
        descriptionIt:
          'Conoscere ciò che è normale nel proprio cane a riposo aiuta a comunicare dati chiari al veterinario al telefono.',
        descriptionEn:
          'Knowing your dog’s normal resting baseline helps you relay clear observations to your vet.',
        lessons: [
          {
            id: 'l_first_aid_1',
            titleIt: 'Osservare respiro, mucose e comportamento normale a casa',
            titleEn: 'Observing resting breathing, gum appearance, and normal baseline',
            descriptionIt:
              'Come abituare il cane a controlli gentili e quali osservazioni riferire subito al veterinario.',
            descriptionEn:
              'Acclimating your dog to calm handling checks and noting baseline values to share with your vet.',
            durationSeconds: 600,
            lessonType: 'video',
            isPreview: true,
            previewContentIt:
              'In una situazione imprevista, conoscere l’aspetto normale delle mucose e il ritmo respiratorio del proprio cane a riposo aiuta a non farsi prendere dal panico e a descrivere con lucidità cosa sta accadendo quando si chiama il medico veterinario. Questo corso offre strumenti pratici di osservazione, prevenzione e trasporto in sicurezza, senza mai sostituire la valutazione clinica.',
            previewContentEn:
              'When an unexpected event happens outdoors, knowing your dog’s normal resting breathing and gum color helps you stay calm and communicate clear facts when calling your veterinarian. This educational preview covers peaceful home handling and preventive awareness—always deferring medical decisions to your vet.',
            previewTopicsIt: [
              'Abituare il cane al controllo delicato di bocca, orecchie e zampe in calma',
              'Quali dettagli annotare prima di contattare il pronto soccorso veterinario',
              'Segnali di allerta che richiedono chiamata veterinaria immediata',
            ],
            previewTopicsEn: [
              'Training calm cooperation for gentle mouth, ear, and paw checks',
              'Key details to note before calling an emergency vet clinic',
              'Urgent warning signs requiring immediate veterinary attention',
            ],
            previewObjectiveIt:
              'Conoscere il proprio cane a riposo per riconoscere tempestivamente variazioni insolite e contattare il veterinario.',
            previewObjectiveEn:
              'Establish your dog’s resting baseline so unusual changes prompt fast veterinary contact.',
          },
          {
            id: 'l_first_aid_2',
            titleIt: 'Abituare il cane a essere manipolato con calma (cooperative care)',
            titleEn: 'Gentle cooperative handling for paws, ears, and mouth',
            descriptionIt:
              'Piccoli esercizi positivi perché un controllo necessario non generi paura.',
            descriptionEn:
              'Low-stress handling practice so routine inspections feel safe.',
            durationSeconds: 600,
            lessonType: 'practical_exercise',
          },
        ],
      },
      {
        id: 'm_first_aid_2',
        titleIt: 'Prevenzione estiva: colpo di calore, vipere e forasacchi',
        titleEn: 'Seasonal hazards: heatstroke, stings, and grass awns',
        descriptionIt:
          'Prevenire i rischi ambientali stagionali in città, al parco e sui sentieri.',
        descriptionEn:
          'Preventing warm-weather hazards in neighborhoods, parks, and country trails.',
        lessons: [
          {
            id: 'l_first_aid_3',
            titleIt: 'Prevenire il colpo di calore: orari, asfalto e segnali precoci',
            titleEn: 'Heat safety: pavement checks, shade, and early overheating cues',
            descriptionIt:
              'Perché l’umidità conta quanto la temperatura e quali errori evitare durante il raffreddamento.',
            descriptionEn:
              'Why humidity matters as much as temperature and safe cooling precautions on route to a vet.',
            durationSeconds: 600,
            lessonType: 'video',
          },
          {
            id: 'l_first_aid_4',
            titleIt: 'Controllo post-passeggiata: zampe, forasacchi e zecche',
            titleEn: 'Post-walk inspection: paw pads, grass awns, and ticks',
            descriptionIt:
              'Ispezione sistematica degli spazi interdigitali, ascelle e padiglione auricolare.',
            descriptionEn:
              'Systematic coat and paw-webbing check after fields or tall grass.',
            durationSeconds: 600,
            lessonType: 'text',
          },
        ],
      },
      {
        id: 'm_first_aid_3',
        titleIt: 'Comporre un kit leggero da zaino per le uscite',
        titleEn: 'Packing a compact trail emergency pouch',
        descriptionIt:
          'Cosa portare in escursione per proteggere cuscinetti, pulire superficialmente e raggiungere la clinica.',
        descriptionEn:
          'Essential light supplies to protect paws and support safe transport to your vet.',
        lessons: [
          {
            id: 'l_first_aid_5',
            titleIt: 'Checklist del kit da escursione e schede di emergenza',
            titleEn: 'Trail kit checklist and emergency clinic planning',
            descriptionIt:
              'Verifica finale sugli elementi essenziali e comportamenti sicuri durante il trasporto.',
            descriptionEn:
              'Final check on safe packing items and calm emergency transport preparation.',
            durationSeconds: 600,
            lessonType: 'quiz',
          },
        ],
      },
    ]),
  },

  // 12. Nutrizione e fabbisogni nelle diverse fasi di vita (4 modules, 8 lessons, 195 min = 11700s)
  // NOTE: Strictly nutritional literacy & partnering with vet; NO invented clinical diets/prescriptions.
  academy_nutrition_lifespan: {
    courseId: 'academy_nutrition_lifespan',
    experienceRequiredIt:
      'Adatto a proprietari e istruttori che desiderano leggere correttamente etichette e bisogni energetici nelle diverse età.',
    experienceRequiredEn:
      'Built for guardians and trainers seeking clear nutrition literacy across growth, adulthood, and senior years.',
    prerequisitesIt: [
      'Il corso fornisce basi di educazione nutrizionale; diete terapeutiche o patologiche vanno sempre formulate con il proprio medico veterinario.',
    ],
    prerequisitesEn: [
      'Covers general nutrition literacy; medical or therapeutic diets must always be tailored directly with your veterinarian.',
    ],
    materialsIt: [
      'Sacco o etichetta dell’alimento attuale del proprio cane per esercitarsi nella lettura',
      'Bilancia da cucina per verificare le porzioni reali rispetto al misurino',
    ],
    materialsEn: [
      'Ingredient and analysis label from your dog’s current food',
      'Kitchen gram scale for accurate portion measurement checks',
    ],
    modules: buildModules('academy_nutrition_lifespan', [
      {
        id: 'm_nutr_1',
        titleIt: 'Fabbisogni proteici, grassi e idratazione nel cane sportivo',
        titleEn: 'Protein, fat, and hydration balance in active dogs',
        descriptionIt:
          'Come cambia il consumo energetico tra vita urbana tranquilla, trekking e sport.',
        descriptionEn:
          'Understanding energy and hydration shifts between city life, hiking, and sport.',
        lessons: [
          {
            id: 'l_nutr_1',
            titleIt: 'Macronutrienti e bilancio idrico: orientarsi tra i bisogni reali',
            titleEn: 'Macronutrients and hydration: mapping real daily energy needs',
            descriptionIt:
              'Distinguere marketing da fabbisogni reali di proteine, lipidi, fibre e acqua.',
            descriptionEn:
              'Separating packaging slogans from realistic protein, fat, fiber, and water balance.',
            durationSeconds: 1440,
            lessonType: 'video',
            isPreview: true,
            previewContentIt:
              'Scegliere come alimentare il proprio cane significa orientarsi tra decine di etichette, mode del momento e consigli contrastanti. In questa lezione introduttiva costruiamo criteri semplici per comprendere il ruolo dei macronutrienti e preparare domande mirate per il confronto con il tuo veterinario.',
            previewContentEn:
              'Deciding how to feed your dog often feels clouded by marketing trends and conflicting forum advice. In this introductory lesson we build clear mental models for macronutrients, hydration, and realistic energy needs so you can collaborate effectively with your veterinarian.',
            previewTopicsIt: [
              'Proteine, grassi e carboidrati spiegati in modo accessibile',
              'Il ruolo spesso sottovalutato dell’idratazione prima e dopo l’attività',
              'Quando rivolgersi a un veterinario nutrizionista per un piano personalizzato',
            ],
            previewTopicsEn: [
              'Protein, fat, and fiber roles explained clearly without jargon',
              'Why steady hydration around active outings matters',
              'When to consult a veterinary nutritionist for tailored plans',
            ],
            previewObjectiveIt:
              'Comprendere i principi base del fabbisogno energetico quotidiano e dell’idratazione.',
            previewObjectiveEn:
              'Understand foundational daily caloric and hydration concepts for healthy adult dogs.',
          },
          {
            id: 'l_nutr_2',
            titleIt: 'Orari dei pasti rispetto al lavoro olfattivo e al movimento',
            titleEn: 'Meal timing around scent work and active trail sessions',
            descriptionIt:
              'Precauzioni pratiche sugli intervalli tra pasto, movimento e riposo digestivo.',
            descriptionEn:
              'Practical timing windows around active movement and post-exercise rest.',
            durationSeconds: 1500,
            lessonType: 'text',
          },
        ],
      },
      {
        id: 'm_nutr_2',
        titleIt: 'Accrescimento armonico del cucciolo senza eccessi',
        titleEn: 'Steady skeletal growth in puppies without overload',
        descriptionIt:
          'Evitare crescite troppo rapide controllando regolarmente la curva di peso con il veterinario.',
        descriptionEn:
          'Supporting steady puppy growth and tracking weight curves alongside your vet.',
        lessons: [
          {
            id: 'l_nutr_3',
            titleIt: 'Crescita progressiva: perché "più pieno" non significa più sano',
            titleEn: 'Steady growth rates: why heavier is not healthier',
            descriptionIt:
              'Attenzioni particolari per cuccioli di taglia media, grande e gigante.',
            descriptionEn:
              'Supporting steady bone development in medium and large-breed puppies.',
            durationSeconds: 1440,
            lessonType: 'video',
          },
          {
            id: 'l_nutr_4',
            titleIt: 'Integrare i premi educativi nel conteggio quotidiano',
            titleEn: 'Factoring training rewards into daily food totals',
            descriptionIt:
              'Bilanciare snack di allenamento e pasto principale senza sbilanciare la razione.',
            descriptionEn:
              'Balancing training rewards against daily bowl portions cleanly.',
            durationSeconds: 1440,
            lessonType: 'practical_exercise',
          },
        ],
      },
      {
        id: 'm_nutr_3',
        titleIt: 'Gestione del peso forma e metabolismo nel cane senior',
        titleEn: 'Body condition scoring and senior metabolic support',
        descriptionIt:
          'Valutare costole, vita e massa muscolare attraverso il Body Condition Score (BCS).',
        descriptionEn:
          'Assessing rib coverage, waistlines, and muscle tone using Body Condition Scoring.',
        lessons: [
          {
            id: 'l_nutr_5',
            titleIt: 'Come eseguire il Body Condition Score a casa in due minuti',
            titleEn: 'How to check Body Condition Score (BCS) at home',
            descriptionIt:
              'Osservazione tattile e visiva su mantelli corti, lunghi e ricci.',
            descriptionEn:
              'Hands-on rib and waist evaluation across smooth, double, and curly coats.',
            durationSeconds: 1500,
            lessonType: 'video',
          },
          {
            id: 'l_nutr_6',
            titleIt: 'Accompagnare la transizione all’età matura',
            titleEn: 'Supporting dietary transitions in senior years',
            descriptionIt:
              'Segnali utili da condividere con il veterinario durante i check-up annuali.',
            descriptionEn:
              'Helpful weight and appetite notes to bring to senior wellness checkups.',
            durationSeconds: 1440,
            lessonType: 'text',
          },
        ],
      },
      {
        id: 'm_nutr_4',
        titleIt: 'Leggere con spirito critico tabelle ed etichette commerciali',
        titleEn: 'Reading commercial nutrition labels objectively',
        descriptionIt:
          'Ingredienti in ordine decrescente, umidità, ceneri grezze e porzioni orientative.',
        descriptionEn:
          'Decoding ingredient order, moisture basis, crude ash, and feeding charts.',
        lessons: [
          {
            id: 'l_nutr_7',
            titleIt: 'Analisi guidata di tre etichette reali passo dopo passo',
            titleEn: 'Step-by-step walkthrough of three real food labels',
            descriptionIt:
              'Confronto oggettivo tra umido, secco e parametri su sostanza secca.',
            descriptionEn:
              'Comparing dry and wet declarations fairly on a dry-matter basis.',
            durationSeconds: 1500,
            lessonType: 'video',
          },
          {
            id: 'l_nutr_8',
            titleIt: 'Verifica pratica: decifra una tabella nutrizionale',
            titleEn: 'Practice check: reading an ingredient & analysis panel',
            descriptionIt:
              'Quiz pratico per verificare la lettura consapevole delle etichette.',
            descriptionEn:
              'Interactive review test on interpreting real commercial food panels.',
            durationSeconds: 1440,
            lessonType: 'quiz',
          },
        ],
      },
    ]),
  },

  // 13. Scegliere l'allevamento con consapevolezza (3 modules, 4 lessons, 50 min = 3000s)
  academy_choosing_breeder: {
    courseId: 'academy_choosing_breeder',
    experienceRequiredIt:
      'Nessuna conoscenza tecnica richiesta: pensato per futuri proprietari e famiglie.',
    experienceRequiredEn:
      'No prior technical background required: built for prospective owners and families.',
    prerequisitesIt: [
      'Avere individuato 1–2 razze di interesse o essere in fase di orientamento.',
    ],
    prerequisitesEn: [
      'Helpful if you are researching specific breeds or planning kennel visits.',
    ],
    materialsIt: [
      'Checklist scaricabile delle domande da portare in visita conoscitiva',
    ],
    materialsEn: [
      'Visit checklist of transparent health and socialization questions',
    ],
    modules: buildModules('academy_choosing_breeder', [
      {
        id: 'm_choose_br_1',
        titleIt: 'Test genetici, lastre ufficiali e lettura dei referti',
        titleEn: 'Understanding genetic panels and orthopedic clearances',
        descriptionIt:
          'Come verificare documenti sanitari dei riproduttori senza farsi bastare parole generiche.',
        descriptionEn:
          'Verifying official parent health screenings clearly instead of relying on vague assurances.',
        lessons: [
          {
            id: 'l_choose_br_1',
            titleIt: 'Cosa significa davvero "genitori controllati" e come verificarlo',
            titleEn: 'What "health-tested parents" actually means—and how to verify it',
            descriptionIt:
              'Differenza tra semplice visita clinica generica e referti ufficiali di razza.',
            descriptionEn:
              'Understanding the gap between routine vet exams and formal breed health registries.',
            durationSeconds: 780,
            lessonType: 'video',
            isPreview: true,
            previewContentIt:
              'Quando ci si avvicina a un allevamento è facile imbattersi in formule generiche come "genitori sani ed esenti". In questa prima lezione vediamo quali domande rispettose porre per comprendere quali test ufficiali contano davvero per la razza scelta e come leggere con serenità i referti mostrati durante la visita.',
            previewContentEn:
              'When researching breeders, phrases like "healthy, vet-checked parents" often sound reassuring yet tell you very little. In this preview lesson we explain respectful questions to ask about official breed-specific screenings and how transparent documentation should look during a visit.',
            previewTopicsIt: [
              'Differenza tra libretto sanitario e test genetici/ortopedici ufficiali',
              'Ruolo del pedigree come mappa di tracciabilità e consanguineità',
              'Segnali di trasparenza spontanea da parte dell’allevatore',
            ],
            previewTopicsEn: [
              'Routine vaccination booklets vs. official orthopedic and DNA clearances',
              'Pedigrees as health-history and diversity records',
              'Signs of open, proud documentation during initial conversations',
            ],
            previewObjectiveIt:
              'Distinguerete subito i criteri documentali minimi di un allevamento trasparente.',
            previewObjectiveEn:
              'Identify essential health and pedigree transparency markers before choosing a kennel.',
          },
          {
            id: 'l_choose_br_2',
            titleIt: 'Leggere pedigree, tempra della razza e linee di selezione',
            titleEn: 'Reading pedigrees, working vs. family lines, and temperament',
            descriptionIt:
              'Capire se l’attitudine dei riproduttori combacia con la tua vita quotidiana.',
            descriptionEn:
              'Checking whether parent drive and energy align with your daily lifestyle.',
            durationSeconds: 720,
            lessonType: 'text',
          },
        ],
      },
      {
        id: 'm_choose_br_2',
        titleIt: 'Osservare la madre, lo spazio e la gestione quotidiana',
        titleEn: 'Observing maternal behavior and puppy-rearing spaces',
        descriptionIt:
          'Cosa guardare durante una visita dal vivo tra pulizia, stimoli e calma della fattrice.',
        descriptionEn:
          'What to look for on site: cleanliness, quiet sensory exposure, and maternal calm.',
        lessons: [
          {
            id: 'l_choose_br_3',
            titleIt: 'Durante la visita in allevamento: osservare senza pregiudizi',
            titleEn: 'On kennel visit day: what calm, ethical rearing looks like',
            descriptionIt:
              'Igiene, varietà controllata di superfici, gestione delle visite e rispetto per la madre.',
            descriptionEn:
              'Evaluating hygiene, gentle environmental textures, and how the dam responds to guests.',
            durationSeconds: 780,
            lessonType: 'video',
          },
        ],
      },
      {
        id: 'm_choose_br_3',
        titleIt: 'Perché un buon allevatore fa domande anche alla famiglia',
        titleEn: 'Why transparent breeders interview prospective families carefully',
        descriptionIt:
          'Il colloquio reciproco e l’abbinamento basato sul carattere individuale del cucciolo.',
        descriptionEn:
          'Mutual selection and why matching puppy temperament to lifestyle beats picking first.',
        lessons: [
          {
            id: 'l_choose_br_4',
            titleIt: 'Dal primo colloquio all’accompagnamento post-affido',
            titleEn: 'From mutual interviews to post-pickup continuity',
            descriptionIt:
              'Checklist interattiva per riconoscere buone pratiche e campanelli d’allarme.',
            descriptionEn:
              'Interactive checklist spotting healthy practices and rushed-sale red flags.',
            durationSeconds: 720,
            lessonType: 'quiz',
          },
        ],
      },
    ]),
  },

  // 14. Socializzazione primaria e stimoli nelle prime 16 settimane (4 modules, 7 lessons, 165 min = 9900s)
  academy_primary_socialization: {
    courseId: 'academy_primary_socialization',
    experienceRequiredIt:
      'Adatto ad allevatori, educatori cinofili e famiglie con un cucciolo tra le 8 e le 16 settimane.',
    experienceRequiredEn:
      'Tailored to breeders, puppy educators, and households guiding puppies aged 8 to 16 weeks.',
    prerequisitesIt: [
      'Rispettare sempre le indicazioni sanitarie del veterinario per le uscite in luoghi pubblici prima del completamento vaccinale.',
    ],
    prerequisitesEn: [
      'Always follow your veterinarian’s local guidance regarding safe surfaces before full vaccine completion.',
    ],
    materialsIt: [
      'Superfici morbide e diverse (legno, prato, tessuto, griglia coperta)',
      'Tracce audio a basso volume per esposizione graduale ai suoni urbani',
    ],
    materialsEn: [
      'Assorted low-height household textures (wood, grass, canvas, rubber mat)',
      'Low-volume ambient sound tracks for gradual acoustic confidence',
    ],
    modules: buildModules('academy_primary_socialization', [
      {
        id: 'm_soc_1',
        titleIt: 'Fasi sensibili tra la 3ª e la 16ª settimana',
        titleEn: 'Developmental sensitivity windows from weeks 3 to 16',
        descriptionIt:
          'Come matura la curiosità naturale e quando compaiono i primi momenti di prudenza.',
        descriptionEn:
          'Tracking natural curiosity windows and normal early caution phases.',
        lessons: [
          {
            id: 'l_soc_1',
            titleIt: 'Socializzazione non significa "toccare tutto": qualità vs. quantità',
            titleEn: 'Socialization is not a checklist of crowds: quality over quantity',
            descriptionIt:
              'Perché esporsi a troppe novità in un solo giorno genera sovraccarico anziché sicurezza.',
            descriptionEn:
              'Why flooding a young puppy with too many people or noises undermines calm confidence.',
            durationSeconds: 1380,
            lessonType: 'video',
            isPreview: true,
            previewContentIt:
              'Uno dei malintesi più diffusi sulle prime settimane di vita è pensare che il cucciolo debba essere portato ovunque e accarezzato da tutti in poche settimane. In questa prima lezione ridefiniamo il concetto di socializzazione come scoperta sicura, guidata dai tempi di recupero del cucciolo.',
            previewContentEn:
              'One of the biggest myths around early socialization is that puppies need to meet everyone and visit every busy spot before week sixteen. In this opening lesson we reframe socialization as unhurried, low-stress curiosity paced around your puppy’s recovery speed.',
            previewTopicsIt: [
              'Come si passa dal lavoro in allevamento (3–8 settimane) alla nuova famiglia',
              'Riconoscere curiosità rilassata vs. congelamento o sovraeccitazione',
              'Il principio della micro-esposizione con via di fuga sempre disponibile',
            ],
            previewTopicsEn: [
              'Bridging weeks 3–8 in the kennel with weeks 8–16 at home',
              'Spotting relaxed curiosity vs. freeze or frantic arousal',
              'Always keeping comfortable exit distance during novel encounters',
            ],
            previewObjectiveIt:
              'Applicare la regola della qualità controllata per costruire sicurezza duratura.',
            previewObjectiveEn:
              'Apply paced, low-pressure exposure guidelines to build lasting resilience.',
          },
          {
            id: 'l_soc_2',
            titleIt: 'Finestre di prudenza intorno alle 9–12 settimane',
            titleEn: 'Navigating natural fear-imprint caution windows',
            descriptionIt:
              'Come accompagnare piccole esitazioni senza forzare né drammatizzare.',
            descriptionEn:
              'Supporting sudden hesitation calmly without forcing approach.',
            durationSeconds: 1440,
            lessonType: 'video',
          },
        ],
      },
      {
        id: 'm_soc_2',
        titleIt: 'Progettare percorsi di micro-novità in allevamento e a casa',
        titleEn: 'Designing gentle texture and sound enrichment protocols',
        descriptionIt:
          'Superfici, altezze minime, suoni casalinghi e presenze umane variegate con calma.',
        descriptionEn:
          'Safe textures, mild obstacles, ambient sounds, and diverse calm visitors.',
        lessons: [
          {
            id: 'l_soc_3',
            titleIt: 'Percorsi propriocettivi sicuri dalla 4ª alla 12ª settimana',
            titleEn: 'Safe enrichment stations from week 4 to week 12',
            descriptionIt:
              'Esempi concreti di gioco libero su materiali naturali senza spaventi.',
            descriptionEn:
              'Low-height enrichment trails encouraging balanced exploration.',
            durationSeconds: 1440,
            lessonType: 'practical_exercise',
          },
          {
            id: 'l_soc_4',
            titleIt: 'Desensibilizzazione acustica progressiva',
            titleEn: 'Calm sound exposure: appliances, traffic, and weather',
            descriptionIt:
              'Dosare volume e distanza mantenendo il cucciolo rilassato.',
            descriptionEn:
              'Pairing low-volume sounds with natural play or feeding.',
            durationSeconds: 1380,
            lessonType: 'video',
          },
        ],
      },
      {
        id: 'm_soc_3',
        titleIt: 'Qualità rispetto alla quantità: leggere il recupero',
        titleEn: 'Quality over quantity: tracking decompression windows',
        descriptionIt:
          'Quanto velocemente torna il respiro calmo dopo una novità? Il miglior indicatore di tenuta.',
        descriptionEn:
          'Tracking recovery speed after mild novelty as your primary gauge.',
        lessons: [
          {
            id: 'l_soc_5',
            titleIt: 'Incontri calibrati con cani adulti equilibrati',
            titleEn: 'Choosing calm adult mentor dogs for early social learning',
            descriptionIt:
              'Perché un adulto educato vale più di dieci cuccioli caotici insieme.',
            descriptionEn:
              'Why one socially fluent adult mentor outperforms crowded puppy scrambles.',
            durationSeconds: 1440,
            lessonType: 'video',
          },
          {
            id: 'l_soc_6',
            titleIt: 'Tempi di sonno e scarico tra una giornata attiva e l’altra',
            titleEn: 'Scheduling quiet rest days between novel outings',
            descriptionIt:
              'Alternare stimoli e recupero domestico nella settimana tipo.',
            descriptionEn:
              'Alternating new experiences with quiet integration days.',
            durationSeconds: 1380,
            lessonType: 'text',
          },
        ],
      },
      {
        id: 'm_soc_4',
        titleIt: 'Il diario condiviso tra allevatore e famiglia adottante',
        titleEn: 'Continuity notes between breeder and adoptive household',
        descriptionIt:
          'Trasmettere abitudini alimentari, stimoli già esplorati e punti di forza individuali.',
        descriptionEn:
          'Passing along food habits, early exposures, and individual temperament notes.',
        lessons: [
          {
            id: 'l_soc_7',
            titleIt: 'Modello di scheda di passaggio per i primi 30 giorni',
            titleEn: 'Handoff continuity template for the first 30 days',
            descriptionIt:
              'Strumento pratico per collegare la fase di nido e la vita in famiglia.',
            descriptionEn:
              'Practical continuity record connecting early kennel life and home routines.',
            durationSeconds: 1440,
            lessonType: 'practical_exercise',
          },
        ],
      },
    ]),
  },

  // 15. Montagna e trekking con il cane in sicurezza (3 modules, 6 lessons, 110 min = 6600s)
  academy_mountain_trekking: {
    courseId: 'academy_mountain_trekking',
    experienceRequiredIt:
      'Adatto a proprietari che già passeggiano con il cane e vogliono affrontare sentieri di collina e montagna in sicurezza.',
    experienceRequiredEn:
      'Suited to owners already walking together who want safe habits for alpine and mountain trails.',
    prerequisitesIt: [
      'Allenamento progressivo e controllo dell’idoneità fisica del cane per dislivelli prolungati.',
    ],
    prerequisitesEn: [
      'Gradual conditioning and confidence that your dog is fit for uneven elevation.',
    ],
    materialsIt: [
      'Pettorina confortevole da trekking e cintura o guinzaglio elastico ammortizzato',
      'Scorta idrica dedicata, ciotola pieghevole e crema/scarpette protettive per rocce',
    ],
    materialsEn: [
      'Ergonomic trekking harness and hands-free shock-absorbing leash',
      'Dedicated extra water supply, collapsible bowl, and paw-care balm',
    ],
    modules: buildModules('academy_mountain_trekking', [
      {
        id: 'm_trek_1',
        titleIt: 'Calcolare dislivello, fondo roccioso e pause termiche',
        titleEn: 'Matching elevation, rocky terrain, and cooling breaks',
        descriptionIt:
          'Valutare difficoltà reali dei sentieri non solo per noi, ma per quattro zampe e mantello.',
        descriptionEn:
          'Evaluating trail distance, rock abrasion, and shade coverage from your dog’s perspective.',
        lessons: [
          {
            id: 'l_trek_1',
            titleIt: 'Leggere una traccia escursionistica con gli occhi del cane',
            titleEn: 'Reading a mountain trail map through your dog’s eyes',
            descriptionIt:
              'Roccia calcarea abrasiva, esposizione al sole, dislivello e scelta degli orari.',
            descriptionEn:
              'Sharp scree, full-sun ridge heat, steep descents, and choosing early start windows.',
            durationSeconds: 1080,
            lessonType: 'video',
            isPreview: true,
            previewContentIt:
              'Un sentiero classificato "E" per un escursionista con scarponi rigidi può risultare molto impegnativo per i cuscinetti di un cane o per l’assenza di acqua lungo il crinale. In questa lezione vediamo come leggere altimetria, copertura arborea e sorgenti prima di partire, proteggendo zampe e resistenza.',
            previewContentEn:
              'A trail graded "easy" for a hiker in sturdy boots can feel unforgiving on bare canine paw pads or along dry exposed ridges. Here we cover how to inspect elevation profiles, shade intervals, and water points before lacing up.',
            previewTopicsIt: [
              'Come proporzionare i primi dislivelli a età, taglia e mantello',
              'Riconoscere fondo tagliente, nevai residui e orari critici estivi',
              'Pianificare punti d’acqua certi senza affidarsi al caso',
            ],
            previewTopicsEn: [
              'Scaling early vertical gain to build, age, and coat thickness',
              'Checking for sharp scree, late snow patches, and midday rock heat',
              'Mapping reliable water sources plus carrying extra backup reserves',
            ],
            previewObjectiveIt:
              'Selezionare itinerari adatti alla condizione fisica reale del proprio binomio.',
            previewObjectiveEn:
              'Select mountain itineraries calibrated accurately to your team’s fitness.',
          },
          {
            id: 'l_trek_2',
            titleIt: 'Idratazione, soste all’ombra e recupero in discesa',
            titleEn: 'Hydration pacing, shade pauses, and steep descents',
            descriptionIt:
              'Ritmi sostenibili per evitare affaticamento tendineo nelle discese lunghe.',
            descriptionEn:
              'Protecting joints on long rocky descents with slow pacing.',
            durationSeconds: 1140,
            lessonType: 'video',
          },
        ],
      },
      {
        id: 'm_trek_2',
        titleIt: 'Gestione di fauna selvatica, pascoli e cani da guardiania',
        titleEn: 'Respecting wildlife, pastures, and livestock guardian dogs',
        descriptionIt:
          'Convivenza etica con greggi, fauna e altri escursionisti sui rifugi.',
        descriptionEn:
          'Safe trail etiquette around grazing herds, guardian dogs, and busy huts.',
        lessons: [
          {
            id: 'l_trek_3',
            titleIt: 'Incontrare mandrie e cani da guardiania senza rischi',
            titleEn: 'Passing alpine herds and livestock guardian dogs calmly',
            descriptionIt:
              'Ampi aggiramenti, lettura della postura, guinzaglio corto ma morbido e silenzio.',
            descriptionEn:
              'Taking wide detours, holding a quiet calm leash, and avoiding direct stares.',
            durationSeconds: 1140,
            lessonType: 'video',
          },
          {
            id: 'l_trek_4',
            titleIt: 'Soste al rifugio, funivie e convivenza sui sentieri stretti',
            titleEn: 'Mountain huts, cable cars, and passing hikers on narrow paths',
            descriptionIt:
              'Museruola ben abituata per trasporti alpini e spazio di sicurezza nei sorpassi.',
            descriptionEn:
              'Comfortable basket muzzle training for cable cars and polite trail yields.',
            durationSeconds: 1080,
            lessonType: 'practical_exercise',
          },
        ],
      },
      {
        id: 'm_trek_3',
        titleIt: 'Zaino, acqua, protezione cuscinetti e imbragatura',
        titleEn: 'Trail pack essentials, paw protection, and harnesses',
        descriptionIt:
          'Attrezzatura essenziale senza peso inutile e manutenzione delle zampe dopo il sentiero.',
        descriptionEn:
          'Light pack gear, paw protection, and post-hike recovery checks.',
        lessons: [
          {
            id: 'l_trek_5',
            titleIt: 'Imbragatura vs. pettorina e gestione passaggi esposti',
            titleEn: 'Trekking harnesses and safe footing on rocky steps',
            descriptionIt:
              'Perché non sollevare mai bruscamente da una maniglia non distribuita.',
            descriptionEn:
              'Supporting steep steps smoothly without sudden single-strap pulls.',
            durationSeconds: 1080,
            lessonType: 'video',
          },
          {
            id: 'l_trek_6',
            titleIt: 'Verifica finale pre-partenza e controllo post-escursione',
            titleEn: 'Pre-hike pack check and post-trail paw care routine',
            descriptionIt:
              'Scheda pratica da tenere nello zaino per tutte le uscite in natura.',
            descriptionEn:
              'Complete field checklist for before and after mountain adventures.',
            durationSeconds: 1080,
            lessonType: 'quiz',
          },
        ],
      },
    ]),
  },

  // 16. Vivere la città: stimoli urbani e serenità (3 modules, 5 lessons, 85 min = 5100s)
  academy_urban_calm: {
    courseId: 'academy_urban_calm',
    experienceRequiredIt:
      'Nessuna esperienza richiesta. Perfetto per chi vive o passeggia frequentemente in contesto cittadino.',
    experienceRequiredEn:
      'No experience required. Ideal for anyone living or commuting regularly in city neighborhoods.',
    prerequisitesIt: [
      'Pettorina comoda e piccolo tappetino arrotolabile da portare nello zaino.',
    ],
    prerequisitesEn: [
      'Comfortable harness plus a small packable settle mat.',
    ],
    materialsIt: [
      'Tappetino personale di decompressione facilmente lavabile',
      'Guinzaglio regolabile tra 1,8 e 3 metri per adattarsi ai diversi marciapiedi',
    ],
    materialsEn: [
      'Washable portable settle mat',
      'Adjustable 1.8–3m leash for tight sidewalks vs. open plazas',
    ],
    modules: buildModules('academy_urban_calm', [
      {
        id: 'm_urban_1',
        titleIt: 'Costruire zone cuscinetto sugli incroci e marciapiedi',
        titleEn: 'Creating safe spatial buffers at busy street corners',
        descriptionIt:
          'Anticipare angoli ciechi, bici, monopattini e ingressi affollati dei negozi.',
        descriptionEn:
          'Anticipating blind corners, scooters, bikes, and lively doorways gracefully.',
        lessons: [
          {
            id: 'l_urban_1',
            titleIt: 'Leggere l’architettura urbana dal livello dello sguardo del cane',
            titleEn: 'Mapping street geometry at your dog’s eye level',
            descriptionIt:
              'Perché marciapiedi stretti e angoli ciechi aumentano la pressione sensoriale.',
            descriptionEn:
              'Why blind storefront corners and roaring bus lanes overload dogs quickly.',
            durationSeconds: 960,
            lessonType: 'video',
            isPreview: true,
            previewContentIt:
              'A trenta centimetri da terra la città è fatta di ruote improvvise, odori sovrapposti e pochi corridoi di fuga. In questa lezione impariamo ad anticipare gli angoli ciechi e a scegliere il lato del marciapiede più protetto, regalando al cane fiducia e prevedibilità ad ogni incrocio.',
            previewContentEn:
              'At thirty centimeters off the pavement, cities are full of sudden wheels, layered scents, and tight corners. In this introductory lesson we learn to preview blind corners and swap sides smoothly so your dog feels protected rather than cornered.',
            previewTopicsIt: [
              'Scegliere il lato interno del marciapiede lontano da traffico e bici',
              'La pausa di due secondi prima degli angoli ciechi',
              'Micro-giochi di sguardo sereno agli attraversamenti pedonali',
            ],
            previewTopicsEn: [
              'Positioning yourself between curb traffic and your dog',
              'Using a two-second breath pause before blind doorways',
              'Calm check-ins while waiting at crosswalks',
            ],
            previewObjectiveIt:
              'Ridurre i sobbalzi improvvisi gestendo spazi e angoli ciechi in modo anticipato.',
            previewObjectiveEn:
              'Reduce street-corner startles by anticipating lines and creating safe spatial buffers.',
          },
          {
            id: 'l_urban_2',
            titleIt: 'Esercizio pratico di cambio lato e posizionamento al semaforo',
            titleEn: 'Smooth side-switching and crosswalk positioning drill',
            descriptionIt:
              'Passare sul lato protetto con segnale chiaro e sereno.',
            descriptionEn:
              'Gliding smoothly to the sheltered side before bikes or dogs pass.',
            durationSeconds: 1020,
            lessonType: 'practical_exercise',
          },
        ],
      },
      {
        id: 'm_urban_2',
        titleIt: 'Il tappetino di decompressione nei contesti sociali',
        titleEn: 'Portable calm-mat routines for cafés and transit',
        descriptionIt:
          'Trasformare un piccolo tappetino in un segnale immediato di sosta tranquilla.',
        descriptionEn:
          'Turning a simple mat into an anchor for relaxing under café tables and on trains.',
        lessons: [
          {
            id: 'l_urban_3',
            titleIt: 'Costruire il valore del tappetino a casa prima del bar',
            titleEn: 'Building genuine calm-mat value indoors before café visits',
            descriptionIt:
              'Tre sessioni da 5 minuti per associare il tessuto al rilassamento spontaneo.',
            descriptionEn:
              'Three 5-minute indoor games anchoring deep settle behavior onto the mat.',
            durationSeconds: 1080,
            lessonType: 'video',
          },
          {
            id: 'l_urban_4',
            titleIt: 'Trasporti pubblici e caffè: posizionare il tappetino al riparo',
            titleEn: 'Transit & terraces: placing the mat out of foot traffic',
            descriptionIt:
              'Scegliere il tavolo d’angolo e gestire brevi attese senza sovraccarico.',
            descriptionEn:
              'Picking corner seats and pacing short first café stays.',
            durationSeconds: 1020,
            lessonType: 'practical_exercise',
          },
        ],
      },
      {
        id: 'm_urban_3',
        titleIt: 'Dosare i parchi urbani evitando sovrastimolazione',
        titleEn: 'Choosing park times to avoid cumulative arousal',
        descriptionIt:
          'Alternare uscite cittadine e momenti olfattivi calmi per mantenere equilibrio.',
        descriptionEn:
          'Balancing city commutes with quiet sniff zones to keep arousal steady.',
        lessons: [
          {
            id: 'l_urban_5',
            titleIt: 'Quando evitare l’area cani e cosa fare al suo posto',
            titleEn: 'When to skip crowded dog parks and choose calmer outings',
            descriptionIt:
              'Costruire una settimana urbana sostenibile tra parchi, viali e riposo.',
            descriptionEn:
              'Designing a balanced city week mixing green corridors and quiet recovery.',
            durationSeconds: 1020,
            lessonType: 'video',
          },
        ],
      },
    ]),
  },

  // 17. Progettare percorsi e stage per binomi (5 modules, 14 lessons, 420 min = 25200s)
  academy_pro_workshop_design: {
    courseId: 'academy_pro_workshop_design',
    experienceRequiredIt:
      'Corso avanzato rivolto a educatori cinofili, addestratori e istruttori già attivi sul campo.',
    experienceRequiredEn:
      'Advanced curriculum tailored for practicing canine educators, trainers, and field instructors.',
    prerequisitesIt: [
      'Esperienza pregressa nella conduzione di lezioni individuali o piccoli gruppi.',
      'Capacità di lettura posturale avanzata del binomio cane-persona.',
    ],
    prerequisitesEn: [
      'Prior experience coaching individual dog-guardian teams or small classes.',
      'Strong observational fluency in canine stress and arousal cues.',
    ],
    materialsIt: [
      'Schede di raccolta dati pre-stage per analisi livelli e sensibilità dei cani iscritti',
      'Modello di briefing iniziale sicurezza e logistica campo',
    ],
    materialsEn: [
      'Pre-workshop intake form covering skill baselines and dog sensitivities',
      'Field safety, rest-rotation, and spectator briefing template',
    ],
    requiresProfessionalFieldwork: true,
    modules: buildModules('academy_pro_workshop_design', [
      {
        id: 'm_pro_ws_1',
        titleIt: 'Analisi della domanda territoriale e livelli dei partecipanti',
        titleEn: 'Assessing group demand and diverse skill baselines',
        descriptionIt:
          'Come trasformare interessi eterogenei in una giornata didattica coerente senza lasciare indietro nessuno.',
        descriptionEn:
          'Turning varied local requests into cohesive workshop pacing without leaving beginners behind.',
        lessons: [
          {
            id: 'l_pro_ws_1',
            titleIt: 'Dalla domanda collettiva al disegno didattico dello stage',
            titleEn: 'Translating group demand into structured workshop architecture',
            descriptionIt:
              'Definire soglia minima sostenibile, obiettivi realistici per un weekend o giornata e requisiti di sicurezza.',
            descriptionEn:
              'Setting minimum viable group size, realistic 1-day learning goals, and screening criteria.',
            durationSeconds: 1680,
            lessonType: 'video',
            isPreview: true,
            previewContentIt:
              'Uno stage riuscito non si improvvisa la mattina sul campo: nasce quando sai leggere i bisogni reali di chi ha chiesto quella disciplina nella propria città e costruisci una progressione adatta sia ai binomi esperti sia a chi partecipa come uditore. In questa prima lezione analizziamo i criteri per progettare la giornata prima ancora di aprire le adesioni.',
            previewContentEn:
              'A memorable workshop never happens by luck on field morning—it starts by translating local learner demand into realistic milestones for both active teams and non-owner auditors. In this preview lesson we outline how to architect group size, prerequisites, and site logistics prior to opening enrollment.',
            previewTopicsIt: [
              'Calibrare il rapporto tra posti con cane (6–8 max) e uditori',
              'Questionario pre-stage essenziale per evitare incompatibilità in campo',
              'Definire cosa un partecipante sa fare davvero a fine giornata',
            ],
            previewTopicsEn: [
              'Balancing active handler slots (6–8 max) with engaged auditors',
              'Concise pre-workshop intake screening to prevent avoidable friction',
              'Defining honest, observable single-day learning outcomes',
            ],
            previewObjectiveIt:
              'Progettare il perimetro didattico e organizzativo di uno stage territoriale sostenibile.',
            previewObjectiveEn:
              'Define the educational scope and safe group sizing for a local workshop.',
          },
          {
            id: 'l_pro_ws_2',
            titleIt: 'Screening dei cani partecipanti e gestione delle compatibilità',
            titleEn: 'Screening participating dogs for group safety and space',
            descriptionIt:
              'Distanze di sicurezza, aree di scarico e gestione di cani sensibili ai conspecifici.',
            descriptionEn:
              'Staging zones, rest buffers, and accommodating dog-reactive participants safely.',
            durationSeconds: 1920,
            lessonType: 'video',
          },
          {
            id: 'l_pro_ws_3',
            titleIt: 'Strutturare i blocchi orari per mantenere alta l’attenzione',
            titleEn: 'Timing blocks to protect canine and human focus',
            descriptionIt:
              'Alternare briefing brevi, rotazioni sul campo e pause di elaborazione.',
            descriptionEn:
              'Alternating short briefings, active runs, and decompression breaks.',
            durationSeconds: 1800,
            lessonType: 'text',
          },
        ],
      },
      {
        id: 'm_pro_ws_2',
        titleIt: 'Bilanciare pratica con cane e apprendimento degli uditori',
        titleEn: 'Balancing active handler slots with rich auditor learning',
        descriptionIt:
          'Rendere gli osservatori senza cane partecipanti attivi e consapevoli.',
        descriptionEn:
          'Turning non-owner auditors into sharp observers rather than passive spectators.',
        lessons: [
          {
            id: 'l_pro_ws_4',
            titleIt: 'Griglie di osservazione per gli uditori durante le sessioni',
            titleEn: 'Guided observation sheets for non-dog auditors',
            descriptionIt:
              'Cosa chiedere di osservare prima e dopo ogni turno pratico.',
            descriptionEn:
              'Giving spectators concrete cues to track before group debriefs.',
            durationSeconds: 1740,
            lessonType: 'video',
          },
          {
            id: 'l_pro_ws_5',
            titleIt: 'Esercitazioni a secco: conduzione e meccanica senza cane',
            titleEn: 'Dry-run handler mechanics without dogs',
            descriptionIt:
              'Perché provare lunghina, tempistiche e posture tra colleghi prima del turno aiuta tutti.',
            descriptionEn:
              'How 5-minute handler-only drills build clarity for auditors and owners alike.',
            durationSeconds: 1860,
            lessonType: 'practical_exercise',
          },
          {
            id: 'l_pro_ws_6',
            titleIt: 'Adattare gli esercizi sul momento per livelli diversi nello stesso gruppo',
            titleEn: 'Scaling drills on the fly for mixed-level teams',
            descriptionIt:
              'Come semplificare o arricchire una singola traccia senza rallentare il gruppo.',
            descriptionEn:
              'Adjusting trail complexity smoothly between beginner and experienced teams.',
            durationSeconds: 1800,
            lessonType: 'video',
          },
        ],
      },
      {
        id: 'm_pro_ws_3',
        titleIt: 'Gestione di imprevisti ambientali, meteo e tempi di riposo',
        titleEn: 'Managing terrain changes, weather, and dog rest cycles',
        descriptionIt:
          'Piano B logistico, caldo improvviso, passanti esterni e sicurezza sul campo.',
        descriptionEn:
          'Backup sites, sudden heat or wind shifts, and unscheduled bystanders.',
        lessons: [
          {
            id: 'l_pro_ws_7',
            titleIt: 'Scegliere e mappare il luogo prima dell’arrivo dei binomi',
            titleEn: 'Site scouting and risk mapping before attendees arrive',
            descriptionIt:
              'Parcheggio ombroso, zone cuscinetto e vie di uscita tranquille.',
            descriptionEn:
              'Shaded parking, quiet potty zones, and non-overlapping wait spots.',
            durationSeconds: 1920,
            lessonType: 'video',
          },
          {
            id: 'l_pro_ws_8',
            titleIt: 'Gestire caldo, pioggia intensa o stanchezza improvvisa di un cane',
            titleEn: 'Adapting plans for heat, heavy rain, or dog fatigue',
            descriptionIt:
              'Accorciare i turni tutelando sempre il benessere rispetto al programma rigido.',
            descriptionEn:
              'Prioritizing welfare over rigid timetables when conditions shift.',
            durationSeconds: 1680,
            lessonType: 'text',
          },
          {
            id: 'l_pro_ws_9',
            titleIt: 'Simulazione decisionale su imprevisti reali di stage',
            titleEn: 'Scenario check: handling unexpected field disruptions',
            descriptionIt:
              'Casi pratici di riallocazione spazi e tempi durante una giornata intensa.',
            descriptionEn:
              'Decision scenarios across site disruptions and energy management.',
            durationSeconds: 1800,
            lessonType: 'quiz',
          },
        ],
      },
      {
        id: 'm_pro_ws_4',
        titleIt: 'Feedback chiaro durante l’azione senza appesantire il binomio',
        titleEn: 'Delivering concise live coaching without overwhelming teams',
        descriptionIt:
          'Cosa dire in diretta, cosa rimandare al debriefing e come proteggere la fiducia del conduttore.',
        descriptionEn:
          'Real-time cues vs. post-run debriefs to protect team confidence.',
        lessons: [
          {
            id: 'l_pro_ws_10',
            titleIt: 'La regola di un solo punto chiave per volta',
            titleEn: 'One clear adjustment at a time during active runs',
            descriptionIt:
              'Perché troppe correzioni simultanee bloccano percezione e tempismo.',
            descriptionEn:
              'Why multiple simultaneous critiques freeze handler timing.',
            durationSeconds: 1740,
            lessonType: 'video',
          },
          {
            id: 'l_pro_ws_11',
            titleIt: 'Debriefing costruttivo: partire da ciò che ha funzionato',
            titleEn: 'Structured debriefing: anchoring what worked first',
            descriptionIt:
              'Coinvolgere il proprietario nell’auto-osservazione dei segnali del proprio cane.',
            descriptionEn:
              'Inviting handlers to articulate what their dog showed before giving input.',
            durationSeconds: 1860,
            lessonType: 'video',
          },
          {
            id: 'l_pro_ws_12',
            titleIt: 'Comunicare modifiche organizzative o cambio luogo con trasparenza',
            titleEn: 'Transparent participant updates if schedule or venue changes',
            descriptionIt:
              'Gestione etica di preavvisi e ri-conferma esplicita prima dell’evento.',
            descriptionEn:
              'Ethical advance communication and explicit reconfirmation workflows.',
            durationSeconds: 1800,
            lessonType: 'text',
          },
        ],
      },
      {
        id: 'm_pro_ws_5',
        titleIt: 'Continuità post-stage tramite diari ed esercizi mirati',
        titleEn: 'Designing structured post-workshop follow-up exercises',
        descriptionIt:
          'Dare continuità ai progressi evitando che lo stage resti un episodio isolato.',
        descriptionEn:
          'Turning single-day sparks into sustainable weeks of follow-up practice.',
        lessons: [
          {
            id: 'l_pro_ws_13',
            titleIt: 'Note di lavoro essenziali per i 14 giorni successivi allo stage',
            titleEn: 'Focused 14-day follow-up practice cards',
            descriptionIt:
              'Tre micro-compiti chiari e misurabili condivisi con ciascun binomio.',
            descriptionEn:
              'Three concrete micro-homework steps tailored to each attending team.',
            durationSeconds: 1860,
            lessonType: 'practical_exercise',
          },
          {
            id: 'l_pro_ws_14',
            titleIt: 'Collegare formazione digitale e pratica locale in rete',
            titleEn: 'Connecting online refreshers to ongoing local workshops',
            descriptionIt:
              'Riflessione conclusiva su continuità etica, diari condivisi e collaborazione tra colleghi.',
            descriptionEn:
              'Closing blueprint for ethical continuity and peer specialist referrals.',
            durationSeconds: 1740,
            lessonType: 'quiz',
          },
        ],
      },
    ]),
  },

  // 18. Comunicazione professionale e relazione con il proprietario (4 modules, 12 lessons, 390 min = 23400s)
  academy_pro_client_comm: {
    courseId: 'academy_pro_client_comm',
    experienceRequiredIt:
      'Corso avanzato pensato per educatori, addestratori, consulenti comportamentali e professionisti del settore.',
    experienceRequiredEn:
      'Advanced professional development for trainers, canine educators, and behavior consultants.',
    prerequisitesIt: [
      'Esperienza pratica di affiancamento o consulenza diretta con proprietari di cani.',
    ],
    prerequisitesEn: [
      'Direct field experience working alongside dog owners and households.',
    ],
    materialsIt: [
      'Template per colloquio conoscitivo e diario di progresso condiviso',
      'Linee guida per rinvio etico e consenso informato tra colleghi',
    ],
    materialsEn: [
      'Intake interview framework and shared progress notes template',
      'Peer referral transparency and client consent checklist',
    ],
    requiresProfessionalFieldwork: true,
    modules: buildModules('academy_pro_client_comm', [
      {
        id: 'm_pro_comm_1',
        titleIt: 'Primo colloquio conoscitivo e raccolta oggettiva della storia',
        titleEn: 'Structuring intake interviews around objective observation',
        descriptionIt:
          'Ascoltare senza interrompere, tradurre etichette emotive in fatti osservabili.',
        descriptionEn:
          'Listening deeply and translating vague emotional labels into observable context.',
        lessons: [
          {
            id: 'l_pro_comm_1',
            titleIt: 'Perché la tecnica da sola fallisce se il proprietario non si sente ascoltato',
            titleEn: 'Why technical skill fails when guardians feel unheard',
            descriptionIt:
              'Creare sicurezza psicologica fin dai primi 10 minuti del primo incontro.',
            descriptionEn:
              'Establishing trust and psychological safety in the opening 10 minutes.',
            durationSeconds: 1920,
            lessonType: 'video',
            isPreview: true,
            previewContentIt:
              'Molti proprietari arrivano da un professionista sentendosi già giudicati per gli errori commessi. Se non sciogliamo subito quel peso emotivo, anche la migliore strategia tecnica verrà applicata con tensione o abbandonata dopo una settimana. In questa prima lezione vediamo come trasformare il colloquio iniziale in un’alleanza chiara e rispettosa.',
            previewContentEn:
              'Many dog guardians arrive at an initial consultation already feeling judged or defensive about past mistakes. Unless we ease that tension right away, even brilliant training plans break down at home. Here we explore how to turn your intake conversation into a grounded, blame-free alliance.',
            previewTopicsIt: [
              'Domande aperte per ricostruire giornate tipo senza interrogatori',
              'Tradurre aggettivi ("è dispettoso", "è dominante") in comportamenti concreti',
              'Riconoscere subito i confini della propria competenza professionale',
            ],
            previewTopicsEn: [
              'Open-ended questions that map real routines without feeling clinical',
              'Translating labels ("stubborn", "dominant") into neutral behavior descriptions',
              'Recognizing early when veterinary or specialist support belongs in the loop',
            ],
            previewObjectiveIt:
              'Condurre un primo ascolto oggettivo che riduce difese e chiarifica le priorità reali.',
            previewObjectiveEn:
              'Lead an intake consultation that reduces defensiveness and clarifies true priorities.',
          },
          {
            id: 'l_pro_comm_2',
            titleIt: 'Mappare routine familiare, risorse e limiti reali della casa',
            titleEn: 'Mapping household bandwidth, family dynamics, and limits',
            descriptionIt:
              'Progettare piani che una famiglia stanca riesca davvero a sostenere.',
            descriptionEn:
              'Designing management steps a busy household can actually maintain.',
            durationSeconds: 1980,
            lessonType: 'video',
          },
          {
            id: 'l_pro_comm_3',
            titleIt: 'Modello pratico di scheda anamnestica non giudicante',
            titleEn: 'Blame-free intake worksheet & observation notes',
            descriptionIt:
              'Struttura essenziale per raccogliere storia del cane senza sovraccaricare il cliente.',
            descriptionEn:
              'Clean intake template capturing vital history calmly.',
            durationSeconds: 1950,
            lessonType: 'text',
          },
        ],
      },
      {
        id: 'm_pro_comm_2',
        titleIt: 'Restituire feedback efficaci senza colpevolizzare il proprietario',
        titleEn: 'Giving actionable feedback without guardian blame',
        descriptionIt:
          'Linguaggio chiaro, micro-correzioni di tempismo e rinforzo della competenza del cliente.',
        descriptionEn:
          'Plain-spoken coaching cues that build handler skill instead of self-doubt.',
        lessons: [
          {
            id: 'l_pro_comm_4',
            titleIt: 'Mostrare prima di correggere: linguaggio corporeo del coach',
            titleEn: 'Modeling calmly before correcting handler mechanics',
            descriptionIt:
              'Ridurre parole teoriche durante gli esercizi per favorire la percezione.',
            descriptionEn:
              'Trimming verbal clutter during active sessions so handlers feel timing.',
            durationSeconds: 1920,
            lessonType: 'video',
          },
          {
            id: 'l_pro_comm_5',
            titleIt: 'Riformulare le frasi critiche in istruzioni operative positive',
            titleEn: 'Reframing reactive critiques into actionable guidance',
            descriptionIt:
              'Esercizi pratici su 8 frasi frequenti da trasformare sul campo.',
            descriptionEn:
              'Rewriting 8 common coaching pitfalls into crisp supportive cues.',
            durationSeconds: 1980,
            lessonType: 'practical_exercise',
          },
          {
            id: 'l_pro_comm_6',
            titleIt: 'Coinvolgere più membri della famiglia con aspettative coerenti',
            titleEn: 'Aligning multiple family members with realistic agreements',
            descriptionIt:
              'Come gestire visioni diverse in casa senza creare conflitti di ruolo.',
            descriptionEn:
              'Bridging differing expectations across partners or relatives calmly.',
            durationSeconds: 1950,
            lessonType: 'video',
          },
        ],
      },
      {
        id: 'm_pro_comm_3',
        titleIt: 'Gestire aspettative, tempi di recupero e frustrazioni',
        titleEn: 'Navigating expectations, setbacks, and realistic timelines',
        descriptionIt:
          'Spiegare l’andamento non lineare dei percorsi educativi con trasparenza.',
        descriptionEn:
          'Framing non-linear progress honestly so setbacks never derail trust.',
        lessons: [
          {
            id: 'l_pro_comm_7',
            titleIt: 'Gestire la richiesta di "risultati rapidi" con autorevolezza calma',
            titleEn: 'Addressing requests for quick fixes with calm authority',
            descriptionIt:
              'Spiegare emozioni, tempi biologici e gestione ambientale senza promettere scorciatoie.',
            descriptionEn:
              'Explaining emotional learning curves without overpromising shortcuts.',
            durationSeconds: 1920,
            lessonType: 'video',
          },
          {
            id: 'l_pro_comm_8',
            titleIt: 'Quando un percorso rallenta: revisione condivisa degli obiettivi',
            titleEn: 'When progress stalls: recalibrating goals together',
            descriptionIt:
              'Come rianalizzare carico di stress, salute e contesto prima di cambiare esercizi.',
            descriptionEn:
              'Auditing environmental load and vet factors before tweaking drills.',
            durationSeconds: 1980,
            lessonType: 'video',
          },
          {
            id: 'l_pro_comm_9',
            titleIt: 'Studio di caso: accompagnare un rientro dopo una giornata difficile',
            titleEn: 'Case study: supporting a discouraged client after a setback',
            descriptionIt:
              'Dialogo strutturato per restituire fiducia basata sui piccoli segnali di progresso.',
            descriptionEn:
              'Guided conversation restoring momentum around measurable small wins.',
            durationSeconds: 1950,
            lessonType: 'quiz',
          },
        ],
      },
      {
        id: 'm_pro_comm_4',
        titleIt: 'Rete etica tra professionisti: rinvii trasparenti al collega giusto',
        titleEn: 'Ethical peer networks and transparent client referrals',
        descriptionIt:
          'Quando passare il testimone a un collega o collaborare con il medico veterinario.',
        descriptionEn:
          'When and how to refer cleanly to peers or veterinary specialists.',
        lessons: [
          {
            id: 'l_pro_comm_10',
            titleIt: 'Riconoscere limiti territoriali, disciplinari e sanitari',
            titleEn: 'Recognizing scope boundaries across territory, discipline, and care',
            descriptionIt:
              'Un professionista serio sa dire "su questo aspetto ti affianco con un collega specializzato".',
            descriptionEn:
              'Why timely specialist collaboration elevates trust across the profession.',
            durationSeconds: 1920,
            lessonType: 'video',
          },
          {
            id: 'l_pro_comm_11',
            titleIt: 'Consenso esplicito del cliente e trasparenza su ogni eventuale accordo',
            titleEn: 'Client consent and full disclosure in peer referrals',
            descriptionIt:
              'Nessun passaggio dati senza consenso chiaro del proprietario e chiarezza sulle condizioni.',
            descriptionEn:
              'Sharing case notes only with clear client authorization and zero hidden incentives.',
            durationSeconds: 1980,
            lessonType: 'text',
          },
          {
            id: 'l_pro_comm_12',
            titleIt: 'Verifica conclusiva: costruire una carta di collaborazione etica',
            titleEn: 'Final review: drafting your peer collaboration charter',
            descriptionIt:
              'Checklist operativa da integrare nella propria pratica professionale.',
            descriptionEn:
              'Actionable professional checklist ready for everyday consulting practice.',
            durationSeconds: 1950,
            lessonType: 'practical_exercise',
          },
        ],
      },
    ]),
  },
};

export const getCurriculumForCourse = (
  courseId: string
): CourseCurriculum | undefined => ACADEMY_CURRICULA[courseId];

export const validateAllCurricula = (): {
  valid: boolean;
  errors: string[];
} => {
  const errors: string[] = [];
  const published = ACADEMY_RAW_COURSES.filter((c) => c.status === 'published');
  const seenModuleIds = new Set<string>();
  const seenLessonIds = new Set<string>();

  for (const course of published) {
    const curriculum = ACADEMY_CURRICULA[course.id];
    if (!curriculum) {
      errors.push(`Missing curriculum for published course ${course.id}`);
      continue;
    }
    if (curriculum.modules.length !== course.modulesCount) {
      errors.push(
        `${course.id}: modules.length (${curriculum.modules.length}) !== modulesCount (${course.modulesCount})`
      );
    }
    let lessonsCount = 0;
    let totalSeconds = 0;
    let previewCount = 0;

    curriculum.modules.forEach((mod, idx) => {
      if (seenModuleIds.has(mod.id)) {
        errors.push(`Duplicate module id ${mod.id}`);
      }
      seenModuleIds.add(mod.id);
      if (mod.titleIt !== course.modulesIt[idx]) {
        errors.push(`${course.id}: module[${idx}] titleIt mismatch`);
      }
      if (mod.titleEn !== course.modulesEn[idx]) {
        errors.push(`${course.id}: module[${idx}] titleEn mismatch`);
      }
      for (const les of mod.lessons) {
        if (seenLessonIds.has(les.id)) {
          errors.push(`Duplicate lesson id ${les.id}`);
        }
        seenLessonIds.add(les.id);
        lessonsCount += 1;
        totalSeconds += les.durationSeconds;
        if (les.isPreview) previewCount += 1;
      }
    });

    if (lessonsCount !== course.lessonsCount) {
      errors.push(
        `${course.id}: lessonsCount (${lessonsCount}) !== course.lessonsCount (${course.lessonsCount})`
      );
    }
    if (totalSeconds !== course.durationMinutes * 60) {
      errors.push(
        `${course.id}: totalSeconds (${totalSeconds}) !== durationMinutes*60 (${course.durationMinutes * 60})`
      );
    }
    if (previewCount < 1) {
      errors.push(`${course.id}: expected at least 1 preview lesson`);
    }
  }

  return {valid: errors.length === 0, errors};
};
