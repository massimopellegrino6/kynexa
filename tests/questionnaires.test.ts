import assert from 'node:assert/strict';
import test from 'node:test';
import {createInitialState} from '../src/data/seedData';
import {QUESTIONNAIRE_TEMPLATES} from '../src/data/questionnaireTemplates';
import {
  BREEDER_WORKSPACE_NAV_ROUTES,
  DESKTOP_PRIMARY_NAV_ROUTES,
  MOBILE_BOTTOM_NAV_ROUTES,
  PERSONAL_WORKSPACE_NAV_ROUTES,
} from '../src/navigation/navigationConfig';
import {canAccessRoute} from '../src/navigation/navigationPermissions';
import {getBreadcrumbs} from '../src/navigation/navigationSelectors';
import {buildUrlFromRoute, parseUrlToRoute} from '../src/navigation/routeCodec';
import {ALL_ROUTE_IDS, ROUTE_REGISTRY} from '../src/navigation/routeRegistry';
import type {BreederApplication, DemoAccount} from '../src/types/kynexa';
import type {
  QuestionnaireAnswerItem,
  QuestionnaireQuestion,
} from '../src/types/questionnaires';
import {
  archiveQuestionnairePure,
  buildQuestionnaireResponse,
  canArchiveQuestionnaire,
  canAssignQuestionnaireToLitter,
  canManageQuestionnaire,
  countApplicationsForQuestionnaire,
  countApplicationsForVersion,
  createQuestionnairePure,
  duplicateQuestionPure,
  duplicateQuestionnairePure,
  formatAnswerForDisplay,
  getActiveAssignmentForLitter,
  getDefaultGeneralQuestionnaireForBreeder,
  getLatestPublishedVersion,
  hasQuestionnaireUsage,
  publishQuestionnairePure,
  removeLitterAssignmentPure,
  reorderQuestionsPure,
  resolveActiveQuestionnaireForApplication,
  updateDraftVersionPure,
  upsertLitterAssignmentPure,
  validateApplicationQuestionnaireBinding,
  validateQuestionnaireAnswers,
  validateQuestionnaireVersionForPublish,
} from '../src/utils/questionnaireUtils';
import {
  CURRENT_SCHEMA_VERSION,
  migrateKynexaState,
} from '../src/utils/storageMigration';

test('01. Starter templates provide 3 editable presets + blank with no sensitive default questions', () => {
  assert.equal(QUESTIONNAIRE_TEMPLATES.length, 4);
  const ids = QUESTIONNAIRE_TEMPLATES.map((t) => t.id).sort();
  assert.deepEqual(ids, ['blank', 'companion', 'general', 'sport_work']);

  const sensitivePattern =
    /religi|malatti|patologi|reddito|stipendio|busta paga|iban|conto corrente|health|medical|salary|income|religion|political/i;

  for (const tplId of ['general', 'companion', 'sport_work', 'blank'] as const) {
    const q = createQuestionnairePure({
      breederId: 'br_valle_reno',
      templateId: tplId,
      language: 'it',
      now: '2027-01-10',
    });
    assert.equal(q.status, 'draft');
    assert.equal(q.versions.length, 1);
    assert.equal(q.versions[0].versionNumber, 1);
    assert.equal(q.versions[0].status, 'draft');

    for (const question of q.versions[0].questions) {
      assert.equal(
        sensitivePattern.test(question.title),
        false,
        `Unexpected sensitive default question in ${tplId}: ${question.title}`
      );
      if (question.description) {
        assert.equal(
          sensitivePattern.test(question.description),
          false,
          `Unexpected sensitive description in ${tplId}: ${question.description}`
        );
      }
    }
  }
});

test('02. Question CRUD, duplication, and reordering support all 7 question types with stable IDs', () => {
  const q = createQuestionnairePure({
    breederId: 'br_valle_reno',
    templateId: 'blank',
    language: 'it',
  });

  const allSevenTypes: QuestionnaireQuestion[] = [
    {id: 'q1', title: 'Nome referente', type: 'short_text', required: true, options: [], position: 0},
    {id: 'q2', title: 'Raccontaci la tua giornata', type: 'long_text', required: true, options: [], position: 1},
    {
      id: 'q3',
      title: 'Tipo abitazione',
      type: 'single_choice',
      required: true,
      options: [
        {id: 'o3a', label: 'Appartamento', position: 0},
        {id: 'o3b', label: 'Casa con giardino', position: 1},
      ],
      position: 2,
    },
    {
      id: 'q4',
      title: 'Attività desiderate',
      type: 'multiple_choice',
      required: false,
      options: [
        {id: 'o4a', label: 'Nosework', position: 0},
        {id: 'o4b', label: 'Passeggiate', position: 1},
        {id: 'o4c', label: 'Mantrailing', position: 2},
      ],
      position: 3,
    },
    {id: 'q5', title: 'Hai già convissuto con un cane?', type: 'yes_no', required: true, options: [], position: 4},
    {id: 'q6', title: 'Ore di assenza media al giorno', type: 'number', required: true, options: [], position: 5, validation: {minValue: 0, maxValue: 16}},
    {
      id: 'q7',
      title: 'Periodo preferito',
      type: 'dropdown',
      required: false,
      options: [
        {id: 'o7a', label: 'Primavera', position: 0},
        {id: 'o7b', label: 'Autunno', position: 1},
      ],
      position: 6,
    },
  ];

  const updated = updateDraftVersionPure(q, {
    title: 'Questionario completo',
    questions: allSevenTypes,
  });
  assert.equal(updated.versions[0].questions.length, 7);

  // Reorder moves index 0 to index 2
  const reordered = reorderQuestionsPure(updated.versions[0].questions, 0, 2);
  assert.equal(reordered[2].id, 'q1');
  assert.deepEqual(
    reordered.map((x) => x.position),
    [0, 1, 2, 3, 4, 5, 6]
  );

  // Duplicate generates new IDs for question and options
  const duplicated = duplicateQuestionPure(reordered, 'q3');
  assert.equal(duplicated.length, 8);
  const orig = duplicated.find((x) => x.id === 'q3')!;
  const copyIdx = duplicated.findIndex((x) => x.id === 'q3') + 1;
  const copy = duplicated[copyIdx];
  assert.notEqual(copy.id, orig.id);
  assert.equal(copy.options.length, orig.options.length);
  assert.notEqual(copy.options[0].id, orig.options[0].id);
});

test('03. Publishing validates title, question count, options, and validation bounds', () => {
  const blank = createQuestionnairePure({
    breederId: 'br_valle_reno',
    templateId: 'blank',
    language: 'it',
  });

  // Blank has 0 questions -> fails publish
  const failEmpty = publishQuestionnairePure(blank);
  assert.equal(failEmpty.ok, false);
  assert.ok(failEmpty.issues.length > 0);

  // Duplicate options + invalid min/max -> fails publish
  const invalidDraft = updateDraftVersionPure(blank, {
    title: 'Invalido',
    questions: [
      {
        id: 'qx',
        title: 'Scelta',
        type: 'single_choice',
        required: true,
        options: [
          {id: 'a', label: 'Uguale', position: 0},
          {id: 'b', label: 'uguale', position: 1},
        ],
        position: 0,
      },
      {
        id: 'qy',
        title: 'Numero',
        type: 'number',
        required: false,
        options: [],
        position: 1,
        validation: {minValue: 10, maxValue: 5},
      },
    ],
  });
  const issues = validateQuestionnaireVersionForPublish(invalidDraft.versions[0]);
  assert.ok(issues.length >= 2);
});

test('04. Immutable versioning: editing published questionnaire forks draft v2 without mutating v1 or active assignments', () => {
  const state = createInitialState();
  const breeder = state.breeders[0];
  const litter = state.litters.find((l) => l.breederId === breeder.id && !l.archived)!;

  let q = createQuestionnairePure({
    breederId: breeder.id,
    templateId: 'general',
    language: 'it',
    titleOverride: 'Versione Uno',
    now: '2027-01-10',
  });
  const pub1 = publishQuestionnairePure(q, '2027-01-11');
  assert.equal(pub1.ok, true);
  q = pub1.questionnaire;
  const v1Id = pub1.publishedVersion!.id;
  const v1Title = pub1.publishedVersion!.title;

  let assignments = upsertLitterAssignmentPure([], {
    breederId: breeder.id,
    litterId: litter.id,
    questionnaireId: q.id,
    versionId: v1Id,
    now: '2027-01-12',
  });

  // Edit published -> forks draft v2
  q = updateDraftVersionPure(q, {title: 'Versione Due'}, '2027-01-13');
  assert.equal(q.versions.length, 2);
  assert.equal(q.versions[0].id, v1Id);
  assert.equal(q.versions[0].title, v1Title);
  assert.equal(q.versions[0].status, 'published');
  assert.equal(q.versions[1].versionNumber, 2);
  assert.equal(q.versions[1].status, 'draft');

  // Publish v2 -> litter assignment MUST remain pinned to v1
  const pub2 = publishQuestionnairePure(q, '2027-01-14');
  assert.equal(pub2.ok, true);
  q = pub2.questionnaire;
  const activeBeforeUpgrade = getActiveAssignmentForLitter(assignments, litter.id);
  assert.equal(activeBeforeUpgrade?.versionId, v1Id);

  // Explicit upgrade moves active assignment to v2 while preserving old inactive row
  assignments = upsertLitterAssignmentPure(assignments, {
    breederId: breeder.id,
    litterId: litter.id,
    questionnaireId: q.id,
    versionId: pub2.publishedVersion!.id,
    now: '2027-01-15',
  });
  assert.equal(assignments.length, 2);
  assert.equal(
    getActiveAssignmentForLitter(assignments, litter.id)?.versionId,
    pub2.publishedVersion!.id
  );
  assert.equal(assignments.filter((a) => !a.active).length, 1);

  // Remove assignment unlinks cleanly
  assignments = removeLitterAssignmentPure(assignments, litter.id, '2027-01-16');
  assert.equal(getActiveAssignmentForLitter(assignments, litter.id), null);
});

test('05. Duplicate and archive preserve historical integrity without destructive deletion', () => {
  const q1 = publishQuestionnairePure(
    createQuestionnairePure({
      breederId: 'br_valle_reno',
      templateId: 'companion',
      language: 'it',
    })
  ).questionnaire;

  const copy = duplicateQuestionnairePure(q1, 'it', '2027-02-01');
  assert.notEqual(copy.id, q1.id);
  assert.equal(copy.status, 'draft');
  assert.equal(copy.isDefaultForGeneralApplications, false);
  assert.notEqual(copy.versions[0].id, q1.versions[0].id);
  assert.notEqual(copy.versions[0].questions[0].id, q1.versions[0].questions[0].id);

  const defaultQ = {...q1, isDefaultForGeneralApplications: true};
  const archived = archiveQuestionnairePure(defaultQ, '2027-02-02');
  assert.equal(archived.status, 'archived');
  assert.equal(archived.isDefaultForGeneralApplications, false);

  const republishAttempt = publishQuestionnairePure(archived, '2027-02-03');
  assert.equal(republishAttempt.ok, false);

  const fakeApp = {
    id: 'app1',
    questionnaireId: archived.id,
    questionnaireVersionId: archived.latestPublishedVersionId,
  } as BreederApplication;
  assert.equal(hasQuestionnaireUsage(archived.id, [], [fakeApp]), true);
  assert.equal(countApplicationsForQuestionnaire([fakeApp], archived.id), 1);
  assert.equal(
    countApplicationsForVersion(
      [fakeApp],
      archived.id,
      archived.latestPublishedVersionId!
    ),
    1
  );
});

test('06. Authorization guards isolate breeder ownership and block historical/archived/draft assignments', () => {
  const state = createInitialState();
  const breeder1 = state.breeders[0];
  const breeder2 = state.breeders[1];
  const accBreeder1 = Object.values(state.accounts).find(
    (a) => a.linkedBreederId === breeder1.id
  )!;
  const accBreeder2: DemoAccount = {
    id: 'acc_other_breeder',
    name: 'Altro Allevatore',
    email: 'altro@esempio.it',
    contactHandle: 'altro@esempio.it',
    city: 'Torino',
    country: 'Italia',
    languages: ['IT'],
    roles: ['breeder'],
    activeRole: 'breeder',
    linkedBreederId: breeder2.id,
    bioIt: '',
    bioEn: '',
  };
  const accOwner = state.accounts.acc_owner;
  const accUnlinkedBreeder: DemoAccount = {
    ...accOwner,
    roles: ['breeder'],
    activeRole: 'breeder',
    linkedBreederId: undefined,
  };

  const draftQ = createQuestionnairePure({
    breederId: breeder1.id,
    templateId: 'general',
    language: 'it',
  });
  const pubQ = publishQuestionnairePure(draftQ).questionnaire;
  const archivedQ = archiveQuestionnairePure(pubQ);

  const activeLitter = state.litters.find(
    (l) => l.breederId === breeder1.id && !l.archived && l.status !== 'historical'
  )!;
  const historicalLitter = {
    ...activeLitter,
    id: 'lit_hist',
    isHistorical: true,
    status: 'historical' as const,
  };

  assert.equal(canManageQuestionnaire(accBreeder1, pubQ, state.breeders), true);
  assert.equal(canManageQuestionnaire(accBreeder2, pubQ, state.breeders), false);
  assert.equal(canManageQuestionnaire(accOwner, pubQ, state.breeders), false);
  assert.equal(canManageQuestionnaire(accUnlinkedBreeder, pubQ, state.breeders), false);

  assert.equal(canAssignQuestionnaireToLitter(accBreeder1, draftQ, activeLitter, state.breeders).ok, false);
  assert.equal(canAssignQuestionnaireToLitter(accBreeder1, archivedQ, activeLitter, state.breeders).ok, false);
  assert.equal(canAssignQuestionnaireToLitter(accBreeder1, pubQ, historicalLitter, state.breeders).ok, false);
  assert.equal(canAssignQuestionnaireToLitter(accBreeder2, pubQ, activeLitter, state.breeders).ok, false);
  assert.equal(canAssignQuestionnaireToLitter(accBreeder1, pubQ, activeLitter, state.breeders).ok, true);
});

test('07. Application answer validation, immutable response builder, and display formatting', () => {
  const draft = updateDraftVersionPure(
    createQuestionnairePure({breederId: 'br_valle_reno', templateId: 'blank', language: 'it'}),
    {
      title: 'Test Validazione',
      questions: [
        {id: 'st', title: 'Nome', type: 'short_text', required: true, options: [], position: 0, validation: {minLength: 3, maxLength: 10}},
        {id: 'lt', title: 'Note', type: 'long_text', required: false, options: [], position: 1},
        {id: 'sc', title: 'Casa', type: 'single_choice', required: true, options: [{id: 'o1', label: 'A', position: 0}, {id: 'o2', label: 'B', position: 1}], position: 2},
        {id: 'mc', title: 'Sport', type: 'multiple_choice', required: true, options: [{id: 'm1', label: 'S1', position: 0}, {id: 'm2', label: 'S2', position: 1}], position: 3, validation: {minSelections: 1, maxSelections: 1}},
        {id: 'yn', title: 'Esperienza', type: 'yes_no', required: true, options: [], position: 4},
        {id: 'num', title: 'Ore', type: 'number', required: true, options: [], position: 5, validation: {minValue: 1, maxValue: 8}},
        {id: 'dd', title: 'Mese', type: 'dropdown', required: true, options: [{id: 'd1', label: 'Maggio', position: 0}, {id: 'd2', label: 'Giugno', position: 1}], position: 6},
      ],
    }
  );
  const version = publishQuestionnairePure(draft).publishedVersion!;

  // Invalid answers
  const badIssues = validateQuestionnaireAnswers(version, [
    {questionId: 'st', value: 'ab'},
    {questionId: 'sc', value: 'invalid_opt'},
    {questionId: 'mc', value: ['m1', 'm2']},
    {questionId: 'yn', value: 'yes' as unknown as boolean},
    {questionId: 'num', value: 12},
    {questionId: 'dd', value: ''},
  ]);
  assert.equal(badIssues.length, 6);

  // Valid answers pass; foreign IDs, duplicate questionIds, and non-numeric values are rejected
  const validAnswers: QuestionnaireAnswerItem[] = [
    {questionId: 'st', value: 'Marco'},
    {questionId: 'sc', value: 'o2'},
    {questionId: 'mc', value: ['m1']},
    {questionId: 'yn', value: true},
    {questionId: 'num', value: 4},
    {questionId: 'dd', value: 'd1'},
  ];
  assert.equal(validateQuestionnaireAnswers(version, validAnswers).length, 0);

  const foreignIssues = validateQuestionnaireAnswers(version, [
    ...validAnswers,
    {questionId: 'unknown_id', value: 'hack'},
  ]);
  assert.equal(foreignIssues.length, 1);
  assert.equal(foreignIssues[0].questionId, 'unknown_id');

  const duplicateIssues = validateQuestionnaireAnswers(version, [
    ...validAnswers,
    {questionId: 'st', value: 'Luca'},
  ]);
  assert.equal(duplicateIssues.length, 1);
  assert.equal(duplicateIssues[0].questionId, 'st');

  for (const invalidNum of ['4', true, [], Number.NaN, Number.POSITIVE_INFINITY]) {
    const numIssues = validateQuestionnaireAnswers(version, [
      {questionId: 'st', value: 'Marco'},
      {questionId: 'sc', value: 'o2'},
      {questionId: 'mc', value: ['m1']},
      {questionId: 'yn', value: true},
      {questionId: 'num', value: invalidNum as unknown as number},
      {questionId: 'dd', value: 'd1'},
    ]);
    assert.equal(numIssues.length, 1, `Expected rejection for invalid numeric ${String(invalidNum)}`);
    assert.equal(numIssues[0].questionId, 'num');
  }

  const response = buildQuestionnaireResponse({
    applicationId: 'bapp_test',
    questionnaireId: version.questionnaireId,
    version,
    answers: [...validAnswers, {questionId: 'unknown_id', value: 'hack'}],
    submittedAt: '2027-03-01',
  });
  assert.equal(response.versionId, version.id);
  assert.equal(
    response.answers.some((a) => a.questionId === 'unknown_id'),
    false
  );

  // Display formatting
  assert.equal(formatAnswerForDisplay(version.questions[1], undefined, 'it'), null);
  assert.equal(formatAnswerForDisplay(version.questions[2], 'o2', 'it'), 'B');
  assert.equal(formatAnswerForDisplay(version.questions[3], ['m1'], 'it'), 'S1');
  assert.equal(formatAnswerForDisplay(version.questions[4], true, 'it'), 'Sì');
  assert.equal(formatAnswerForDisplay(version.questions[4], true, 'en'), 'Yes');
  assert.equal(formatAnswerForDisplay(version.questions[6], 'd1', 'it'), 'Maggio');
});

test('08. Default general questionnaire resolution respects open_verified and archived status', () => {
  const q = publishQuestionnairePure(
    createQuestionnairePure({
      breederId: 'br_valle_reno',
      templateId: 'general',
      language: 'it',
    })
  ).questionnaire;

  const qDefault = {...q, isDefaultForGeneralApplications: true};
  assert.equal(
    getDefaultGeneralQuestionnaireForBreeder([qDefault], 'open_verified'),
    null
  );
  const resolved = resolveActiveQuestionnaireForApplication(
    [qDefault],
    [],
    'br_valle_reno'
  );
  assert.equal(resolved?.questionnaire.id, qDefault.id);
  assert.equal(resolved?.version.id, getLatestPublishedVersion(qDefault)?.id);

  const archived = archiveQuestionnairePure(qDefault);
  assert.equal(
    resolveActiveQuestionnaireForApplication([archived], [], 'br_valle_reno'),
    null
  );
});

test('09. Routes, static precedence, breadcrumbs, RBAC, and nav invariants', () => {
  assert.equal(ALL_ROUTE_IDS.length, 47);
  assert.equal(DESKTOP_PRIMARY_NAV_ROUTES.length, 6);
  assert.equal(MOBILE_BOTTOM_NAV_ROUTES.length, 5);
  assert.equal(PERSONAL_WORKSPACE_NAV_ROUTES.length, 6);
  assert.equal(BREEDER_WORKSPACE_NAV_ROUTES.length, 6);
  assert.equal(BREEDER_WORKSPACE_NAV_ROUTES.includes('breeder_questionnaires'), true);

  // Static /nuovo beats dynamic /:id
  assert.ok(
    ROUTE_REGISTRY.breeder_questionnaire_create.matchPriority >
      ROUTE_REGISTRY.breeder_questionnaire_detail.matchPriority
  );
  assert.equal(
    parseUrlToRoute('/pro/allevatore/questionari/nuovo').route,
    'breeder_questionnaire_create'
  );
  assert.equal(
    parseUrlToRoute('/pro/allevatore/questionari/qnr_123').route,
    'breeder_questionnaire_detail'
  );
  assert.equal(
    parseUrlToRoute('/pro/allevatore/questionari/qnr_123').detailId,
    'qnr_123'
  );
  assert.equal(
    buildUrlFromRoute('breeder_questionnaires'),
    '/pro/allevatore/questionari'
  );

  const crumbs = getBreadcrumbs('breeder_questionnaire_detail', 'it', {
    detailId: 'qnr_123',
  });
  assert.ok(crumbs.some((c) => c.route === 'breeder_questionnaires'));

  // Route access control
  const state = createInitialState();
  const breeder1 = state.breeders[0];
  const breederAcc = Object.values(state.accounts).find(
    (a) => a.linkedBreederId === breeder1.id
  )!;
  const q = createQuestionnairePure({
    breederId: breeder1.id,
    templateId: 'general',
    language: 'it',
  });
  const qOther = createQuestionnairePure({
    breederId: state.breeders[1].id,
    templateId: 'general',
    language: 'it',
  });
  const ctx = {
    trainers: state.trainers,
    breeders: state.breeders,
    litters: state.litters,
    dogs: state.dogs,
    questionnaires: [q, qOther],
  };

  assert.equal(
    canAccessRoute('breeder_questionnaires', undefined, state.accounts.acc_owner, ctx).allowed,
    false
  );
  assert.equal(
    canAccessRoute('breeder_questionnaires', undefined, breederAcc, ctx).allowed,
    true
  );
  assert.equal(
    canAccessRoute('breeder_questionnaire_detail', q.id, breederAcc, ctx).allowed,
    true
  );
  assert.equal(
    canAccessRoute('breeder_questionnaire_detail', qOther.id, breederAcc, ctx).reason,
    'questionnaire_forbidden'
  );
  assert.equal(
    canAccessRoute('breeder_questionnaire_detail', 'nonexistent', breederAcc, ctx).reason,
    'questionnaire_not_found'
  );
});

test('10. Storage migration v3 -> v4 preserves existing data and initializes questionnaire arrays', () => {
  const initial = createInitialState();
  const legacyV3 = {
    ...initial,
    schemaVersion: 3,
  } as Record<string, unknown>;
  delete legacyV3.breederQuestionnaires;
  delete legacyV3.questionnaireAssignments;

  const migrated = migrateKynexaState(legacyV3);
  assert.ok(migrated);
  assert.equal(migrated.schemaVersion, CURRENT_SCHEMA_VERSION);
  assert.deepEqual(migrated.breederQuestionnaires, []);
  assert.deepEqual(migrated.questionnaireAssignments, []);
  assert.equal(
    migrated.breederApplications.length,
    initial.breederApplications.length
  );
});

test('11. Sprint 2.0 fix #1: Archived questionnaires are excluded from new litter/general applications and archive is blocked while operationally assigned', () => {
  const state = createInitialState();
  const breeder = state.breeders[0];
  const breederAcc = Object.values(state.accounts).find(
    (a) => a.linkedBreederId === breeder.id
  )!;
  const activeLitter = state.litters.find(
    (l) => l.breederId === breeder.id && !l.archived && l.status !== 'historical' && l.status !== 'completed'
  )!;
  const historicalLitter = {
    ...activeLitter,
    id: 'lit_hist_only',
    isHistorical: true,
    status: 'historical' as const,
  };

  const pub = publishQuestionnairePure(
    createQuestionnairePure({
      breederId: breeder.id,
      templateId: 'general',
      language: 'it',
    })
  );
  const q = pub.questionnaire;
  const vId = pub.publishedVersion!.id;

  const activeAssignments = upsertLitterAssignmentPure([], {
    breederId: breeder.id,
    litterId: activeLitter.id,
    questionnaireId: q.id,
    versionId: vId,
  });

  // Archiving must be blocked while operational litter assignment is active
  const blocked = canArchiveQuestionnaire(
    breederAcc,
    q,
    activeAssignments,
    [activeLitter],
    state.breeders
  );
  assert.equal(blocked.ok, false);
  assert.equal(blocked.blockingAssignments.length, 1);

  // Even if forced in stale state, archived questionnaire MUST NOT resolve for new litter applications
  const forcedArchived = archiveQuestionnairePure(q);
  assert.equal(
    resolveActiveQuestionnaireForApplication(
      [forcedArchived],
      activeAssignments,
      breeder.id,
      activeLitter.id
    ),
    null
  );

  // Once explicit assignment is removed (or litter is historical), archiving succeeds
  const clearedAssignments = removeLitterAssignmentPure(
    activeAssignments,
    activeLitter.id
  );
  assert.equal(
    canArchiveQuestionnaire(
      breederAcc,
      q,
      clearedAssignments,
      [activeLitter],
      state.breeders
    ).ok,
    true
  );

  const histOnlyAssignments = upsertLitterAssignmentPure([], {
    breederId: breeder.id,
    litterId: historicalLitter.id,
    questionnaireId: q.id,
    versionId: vId,
  });
  assert.equal(
    canArchiveQuestionnaire(
      breederAcc,
      q,
      histOnlyAssignments,
      [historicalLitter],
      state.breeders
    ).ok,
    true
  );
});

test('12. Sprint 2.0 fix #2: Customized application requires BOTH questionnaireId and questionnaireVersionId matching active published snapshot', () => {
  const pub = publishQuestionnairePure(
    createQuestionnairePure({
      breederId: 'br_valle_reno',
      templateId: 'companion',
      language: 'it',
    })
  );
  const q = pub.questionnaire;
  const v = pub.publishedVersion!;
  const assignments = upsertLitterAssignmentPure([], {
    breederId: 'br_valle_reno',
    litterId: 'lit_lagotto_2027',
    questionnaireId: q.id,
    versionId: v.id,
  });

  // Missing both IDs when active assignment exists -> rejected
  assert.equal(
    validateApplicationQuestionnaireBinding({
      questionnaires: [q],
      assignments,
      breederId: 'br_valle_reno',
      litterId: 'lit_lagotto_2027',
    }).ok,
    false
  );

  // Missing versionId -> rejected
  assert.equal(
    validateApplicationQuestionnaireBinding({
      questionnaires: [q],
      assignments,
      breederId: 'br_valle_reno',
      litterId: 'lit_lagotto_2027',
      questionnaireId: q.id,
    }).ok,
    false
  );

  // Missing questionnaireId -> rejected
  assert.equal(
    validateApplicationQuestionnaireBinding({
      questionnaires: [q],
      assignments,
      breederId: 'br_valle_reno',
      litterId: 'lit_lagotto_2027',
      questionnaireVersionId: v.id,
    }).ok,
    false
  );

  // Stray custom answers without active assignment -> rejected
  assert.equal(
    validateApplicationQuestionnaireBinding({
      questionnaires: [q],
      assignments: [],
      breederId: 'br_valle_reno',
      litterId: 'lit_lagotto_2027',
      questionnaireAnswers: [{questionId: 'any', value: 'x'}],
    }).ok,
    false
  );

  // Matching IDs -> accepted
  const valid = validateApplicationQuestionnaireBinding({
    questionnaires: [q],
    assignments,
    breederId: 'br_valle_reno',
    litterId: 'lit_lagotto_2027',
    questionnaireId: q.id,
    questionnaireVersionId: v.id,
  });
  assert.equal(valid.ok, true);
  assert.equal(valid.resolved?.version.id, v.id);
});

test('13. Sprint 2.0 fix #4: General default questionnaire applies only to general applications unless explicitly assigned to a litter', () => {
  const pub = publishQuestionnairePure(
    createQuestionnairePure({
      breederId: 'br_valle_reno',
      templateId: 'general',
      language: 'it',
    })
  );
  const qDefault = {
    ...pub.questionnaire,
    isDefaultForGeneralApplications: true,
  };

  // General application -> uses general default
  const generalResolved = resolveActiveQuestionnaireForApplication(
    [qDefault],
    [],
    'br_valle_reno',
    undefined
  );
  assert.equal(generalResolved?.questionnaire.id, qDefault.id);

  // Litter application WITHOUT explicit assignment -> MUST NOT inherit general default
  assert.equal(
    resolveActiveQuestionnaireForApplication(
      [qDefault],
      [],
      'br_valle_reno',
      'lit_unassigned'
    ),
    null
  );
  assert.equal(
    resolveActiveQuestionnaireForApplication(
      [qDefault],
      [],
      'br_valle_reno',
      ''
    ),
    null
  );

  // Litter application WITH explicit assignment to qDefault -> resolves qDefault
  const explicitAssignments = upsertLitterAssignmentPure([], {
    breederId: 'br_valle_reno',
    litterId: 'lit_explicit',
    questionnaireId: qDefault.id,
    versionId: pub.publishedVersion!.id,
  });
  const litterResolved = resolveActiveQuestionnaireForApplication(
    [qDefault],
    explicitAssignments,
    'br_valle_reno',
    'lit_explicit'
  );
  assert.equal(litterResolved?.questionnaire.id, qDefault.id);
});
