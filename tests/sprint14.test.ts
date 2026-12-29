import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  getActiveMobileTab,
  getBreadcrumbs,
} from '../src/navigation/navigationSelectors.ts';
import {buildUrlFromRoute, parseUrlToRoute} from '../src/navigation/routeCodec.ts';
import {ALL_ROUTE_IDS, ROUTE_REGISTRY} from '../src/navigation/routeRegistry.ts';
import type {StageDemand, TrainerProfile} from '../src/types/kynexa.ts';
import {
  ANONYMIZATION_MIN_THRESHOLD,
  buildDemandClusters,
} from '../src/utils/matchingUtils.ts';
import {resolveLegacyRequestHashRedirect} from '../src/utils/personalWorkspaceSelectors.ts';

const relativeLuminance = (hex: string): number => {
  const clean = hex.replace('#', '');
  const parts = clean.match(/.{2}/g);
  assert.ok(parts && parts.length === 3, `Invalid hex color: ${hex}`);
  const [r, g, b] = parts.map((h) => {
    const c = parseInt(h, 16) / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

const contrastRatio = (bg: string, fg: string): number => {
  const l1 = Math.max(relativeLuminance(bg), relativeLuminance(fg));
  const l2 = Math.min(relativeLuminance(bg), relativeLuminance(fg));
  return (l1 + 0.05) / (l2 + 0.05);
};

const makeDemand = (
  id: string,
  requesterId: string,
  city: string,
  dateStart = '2027-08-10'
): StageDemand => ({
  id,
  requesterId,
  requesterName: `User ${requesterId}`,
  spotType: 'with_dog',
  discipline: 'Mantrailing',
  cities: [city],
  language: 'IT',
  dateWindowStart: dateStart,
  dateWindowEnd: dateStart,
  privateMaxBudgetEur: 120,
  status: 'active',
  expiresAt: '2027-12-31',
  createdAt: '2027-01-01',
});

const dummyTrainers: TrainerProfile[] = [
  {
    id: 'tr_test',
    accountId: 'acc_tr_test',
    name: 'Test Trainer',
    city: 'Bologna',
    country: 'Italia',
    languages: ['IT'],
    disciplines: ['Mantrailing'],
    breedsSpecialty: ['Lagotto Romagnolo'],
    methodologyIt: 'Metodo positivo',
    methodologyEn: 'Positive method',
    travelConditionsIt: 'Trasferte su richiesta',
    travelConditionsEn: 'Travel on request',
    baseRateIt: '€100–€150',
    baseRateEn: '€100–€150',
    availability: {lessons: true, boarding: false, workshops: true},
    qualifications: [],
    photoUrl: '',
    colleagueIds: [],
  },
];

test('01. Sub-threshold demand clusters do not leak relative counts via sort order', () => {
  // Ancona has 1 requester, Bologna has 4 requesters — both strictly < 5.
  const demands: StageDemand[] = [
    makeDemand('d_a1', 'u_a1', 'Ancona'),
    makeDemand('d_b1', 'u_b1', 'Bologna'),
    makeDemand('d_b2', 'u_b2', 'Bologna'),
    makeDemand('d_b3', 'u_b3', 'Bologna'),
    makeDemand('d_b4', 'u_b4', 'Bologna'),
  ];

  const clusters = buildDemandClusters(demands, dummyTrainers, '2027-01-01');
  assert.equal(clusters.length, 2);
  assert.equal(clusters[0].interestedCount, null);
  assert.equal(clusters[1].interestedCount, null);
  assert.equal(clusters[0].visibleToTrainer, false);
  assert.equal(clusters[1].visibleToTrainer, false);
  // Deterministic non-count sort: Ancona must precede Bologna alphabetically.
  assert.equal(clusters[0].city, 'Ancona');
  assert.equal(clusters[1].city, 'Bologna');
});

test('02. Visible clusters (>= ANONYMIZATION_MIN_THRESHOLD) still sort before hidden and by descending count', () => {
  const demands: StageDemand[] = [
    ...Array.from({length: ANONYMIZATION_MIN_THRESHOLD}, (_, i) =>
      makeDemand(`d_a_${i}`, `u_a_${i}`, 'Ancona')
    ),
    ...Array.from({length: ANONYMIZATION_MIN_THRESHOLD + 2}, (_, i) =>
      makeDemand(`d_b_${i}`, `u_b_${i}`, 'Bologna')
    ),
    makeDemand('d_c_0', 'u_c_0', 'Cagliari'),
  ];

  const clusters = buildDemandClusters(demands, dummyTrainers, '2027-01-01');
  assert.equal(clusters.length, 3);
  assert.equal(clusters[0].city, 'Bologna');
  assert.equal(clusters[0].interestedCount, ANONYMIZATION_MIN_THRESHOLD + 2);
  assert.equal(clusters[1].city, 'Ancona');
  assert.equal(clusters[1].interestedCount, ANONYMIZATION_MIN_THRESHOLD);
  assert.equal(clusters[2].city, 'Cagliari');
  assert.equal(clusters[2].interestedCount, null);
});

test('03. ROUTE_REGISTRY has 39 unique paths, acyclic parent chains, and valid activeMobileTab for dog_detail', () => {
  assert.equal(ALL_ROUTE_IDS.length, 39);
  const paths = new Set<string>();

  for (const id of ALL_ROUTE_IDS) {
    const def = ROUTE_REGISTRY[id];
    assert.ok(def.titleIt.trim().length > 0, `Missing IT title for ${id}`);
    assert.ok(def.titleEn.trim().length > 0, `Missing EN title for ${id}`);
    assert.equal(paths.has(def.path), false, `Duplicate path: ${def.path}`);
    paths.add(def.path);

    // Cycle check on parentRoute chain
    const seen = new Set<string>();
    let cursor: string | undefined = id;
    while (cursor) {
      assert.equal(seen.has(cursor), false, `Parent cycle detected at ${cursor}`);
      seen.add(cursor);
      cursor = ROUTE_REGISTRY[cursor as keyof typeof ROUTE_REGISTRY]?.parentRoute;
    }

    // Breadcrumb generation succeeds cleanly
    const crumbs = getBreadcrumbs(id, 'it', {detailId: 'demo-id'});
    if (def.showBreadcrumbs) {
      assert.ok(crumbs.length >= 1, `Expected breadcrumbs for ${id}`);
    }
  }

  // dog_detail uses PublicLayout/MainHeader and must highlight personal area
  assert.equal(getActiveMobileTab('dog_detail'), 'dashboard');
  assert.equal(getActiveMobileTab('my_dogs'), 'dashboard');
  assert.equal(getActiveMobileTab('trainer_opportunities'), 'dashboard');
  assert.equal(getActiveMobileTab('breeder_handovers'), 'dashboard');
});

test('04. Canonical routes resolve accurately and legacy non-canonical URLs return not_found without silent duplication', () => {
  const canonicalChecks: [string, string][] = [
    ['/area', 'dashboard'],
    ['/area/cani', 'my_dogs'],
    ['/area/attivita', 'my_activities'],
    ['/area/richieste', 'my_requests'],
    ['/area/candidature', 'my_applications'],
    ['/attivita', 'events'],
    ['/attivita/richiesta', 'requests'],
    ['/pro/allevatore/cucciolate/lit_123', 'litter_manage'],
  ];

  for (const [url, expectedRoute] of canonicalChecks) {
    const parsed = parseUrlToRoute(url);
    assert.equal(parsed.isNotFound, false, `Expected ${url} to resolve`);
    assert.equal(parsed.route, expectedRoute);
    assert.equal(
      buildUrlFromRoute(parsed.route, parsed.detailId, parsed.prefilledFilters),
      url
    );
  }

  const nonCanonicalUrls = [
    '/account',
    '/i-miei-cani',
    '/le-mie-attivita',
    '/le-mie-richieste',
    '/le-mie-candidature',
    '/eventi',
    '/richieste',
    '/allevatore/cucciolate/lit_123',
  ];

  for (const url of nonCanonicalUrls) {
    const parsed = parseUrlToRoute(url);
    assert.equal(parsed.isNotFound, true, `Expected non-canonical ${url} to be 404`);
    assert.equal(parsed.route, 'not_found');
  }

  assert.deepEqual(resolveLegacyRequestHashRedirect('#my-group-demands'), {
    route: 'my_requests',
    section: 'group',
  });
  assert.deepEqual(resolveLegacyRequestHashRedirect('#my-individual-requests'), {
    route: 'my_requests',
    section: 'individual',
  });
});

test('05. Design tokens in src/index.css meet WCAG AA (>= 4.5:1) contrast requirements', () => {
  const css = fs.readFileSync(path.resolve('src/index.css'), 'utf8');
  const getToken = (name: string): string => {
    const direct = new RegExp(`--${name}:\\s*(#[0-9A-Fa-f]{6})`).exec(css);
    if (direct) return direct[1];
    const alias = new RegExp(`--${name}:\\s*var\\(--([a-z-]+)\\)`).exec(css);
    assert.ok(alias, `Missing CSS token --${name}`);
    return getToken(alias[1]);
  };

  const pairs: [string, string, string][] = [
    ['color-primary', 'color-on-primary', 'Primary button resting'],
    ['color-primary-hover', 'color-on-primary-hover', 'Primary button hover'],
    ['color-primary-active', 'color-on-primary-active', 'Primary button active'],
    ['color-accent', 'color-on-accent', 'Accent badge'],
    ['color-background', 'color-accent-ink', 'Accent ink text on porcelain'],
    ['color-background', 'color-text-orange-light', 'Orange link text on porcelain'],
    ['color-background', 'color-text-orange-strong', 'Strong orange text on porcelain'],
    ['color-background', 'color-text-secondary', 'Secondary slate text on porcelain'],
  ];

  for (const [bgToken, fgToken, label] of pairs) {
    const bg = getToken(bgToken);
    const fg = getToken(fgToken);
    const ratio = contrastRatio(bg, fg);
    assert.ok(
      ratio >= 4.5,
      `${label} (${bg} / ${fg}) contrast ${ratio.toFixed(2)}:1 is below WCAG AA 4.5:1`
    );
  }
});

test('06. Active source files contain zero white-on-orange or active #D44818 regressions', () => {
  const srcFiles: string[] = [];
  const walk = (dir: string) => {
    for (const entry of fs.readdirSync(dir, {withFileTypes: true})) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (full.endsWith(path.join('components', 'dashboard'))) continue;
        walk(full);
      } else if (/\.(ts|tsx)$/.test(entry.name)) {
        srcFiles.push(full);
      }
    }
  };
  walk(path.resolve('src'));

  const violations: string[] = [];
  for (const file of srcFiles) {
    const lines = fs.readFileSync(file, 'utf8').split('\n');
    lines.forEach((line, idx) => {
      const stripped = line.replace(/active:text-\[#FFFFFF\]/g, '');
      if (/bg-\[#FF6B35\]/.test(stripped) && /text-\[#FFFFFF\]|text-white\b/.test(stripped)) {
        violations.push(`${file}:${idx + 1} (white on #FF6B35)`);
      }
      if (/bg-\[#D44818\]/.test(stripped)) {
        violations.push(`${file}:${idx + 1} (active #D44818)`);
      }
    });
  }

  assert.deepEqual(violations, []);
});
