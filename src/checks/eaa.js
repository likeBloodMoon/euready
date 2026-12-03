// @ts-check
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join, relative, resolve, sep, dirname } from 'node:path';
import { sourceFiles } from '../project.js';
/** @typedef {import('../project.js').Project} Project */
/** @typedef {import('../scan.js').Result} Result */

// Slugs an accessibility statement page goes by in the EU languages, without accents.
const SLUG = '(?:accessibility(?:-statement)?|barrierefreiheit(?:serklae?rung)?|erklae?rung-zur-barrierefreiheit|accessibilite|declaration-(?:d-)?accessibilite|accesibilidad|declaracion-de-accesibilidad|accessibilita|dichiarazione-(?:di-)?accessibilita|acessibilidade|toegankelijkheid(?:sverklaring)?|deklaracja-dostepnosci|dostepnosc|tillganglighet(?:sredogorelse)?|tilg(?:ae|æ)ngelighed(?:serkl(?:ae|æ)ring)?|saavutettavuus(?:seloste)?|prohlaseni-o-pristupnosti|pristupnost|akadalymentesseg|pristupacnost)';
// A page file or folder: src/pages/accessibility.astro, app/barrierefreiheit/page.tsx.
const STATEMENT_PATH = new RegExp(`(?:^|/)${SLUG}(?:/|\\.(?:astro|mdx?|html?|[jt]sx?|vue|svelte)$)`);
// A link to one: href="/accessibility", to: 'https://example.at/barrierefreiheit#kontakt'. A bare
// word is not enough, since 'accessibility' is also an OS permission and an ARIA setting.
const STATEMENT_LINK = new RegExp(`["'\`(=](?:https?://[^\\s"'\`/]+)?(?:/[\\w.-]+)*/${SLUG}(?:["'\`#?)/]|\\.html?\\b)`);

/** @param {string} s */
const plain = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/**
 * European Accessibility Act: the statement page, and WCAG 2.2 AA through eaa-kit.
 * @param {Project} project
 * @param {{ a11y?: boolean }} options
 * @returns {Result[]}
 */
export function checkEaa(project, options) {
  if (!project.isSite) return [{ id: 'EAA', status: 'skip', message: 'No website framework or index.html found.' }];

  /** @type {Result[]} */
  const results = [];
  const byPath = project.files.find((f) => STATEMENT_PATH.test(plain(f)));
  const byLink = byPath ? undefined : sourceFiles(project).find((f) => STATEMENT_LINK.test(plain(f.text)));
  const statement = byPath ?? byLink?.path;
  results.push(statement
    ? { id: 'EAA-STATEMENT', status: 'pass', message: `Accessibility statement ${byPath ? 'page' : 'link'} found in ${statement}.`, file: statement }
    : { id: 'EAA-STATEMENT', status: 'fail', severity: 'warning', message: 'No page or link named like an accessibility statement (accessibility, barrierefreiheit, accessibilite, …).' });

  results.push(...runEaaKit(project.root, options.a11y));
  return results;
}

/**
 * Runs eaa-kit on the built site and turns its JSON report into results. Never builds the
 * project: running someone's build is a decision for them, not for a scanner.
 * @param {string} root
 * @param {boolean | undefined} useNpx
 * @returns {Result[]}
 */
function runEaaKit(root, useNpx) {
  const args = ['audit', '--format', 'json', '--no-build'];
  const local = localBin(root);
  /** @type {import('node:child_process').SpawnSyncReturns<string>} */
  let run;
  if (local) {
    run = spawnSync(process.execPath, [local, ...args], { cwd: root, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024, timeout: 10 * 60_000 });
  } else if (useNpx) {
    run = spawnSync('npx', ['--yes', 'eaa-kit@^0.11', ...args], { cwd: root, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024, timeout: 10 * 60_000, shell: process.platform === 'win32' });
  } else {
    return [{ id: 'EAA-WCAG', status: 'skip', message: 'eaa-kit is not installed here, so WCAG was not audited. Add it (npm i -D eaa-kit) or run with --a11y.' }];
  }

  /** @type {any} */
  let report;
  try {
    report = JSON.parse(run.stdout);
  } catch {
    const why = (run.stderr || run.error?.message || 'no output').trim().split('\n')[0];
    return [{ id: 'EAA-WCAG', status: 'skip', message: `eaa-kit did not audit anything: ${why} Build the site first.` }];
  }

  const dir = report.target?.directory ?? '';
  /** @type {Map<string, { impact: string, nodes: number, pages: string[] }>} */
  const rules = new Map();
  for (const page of report.pages ?? []) {
    for (const v of page.violations ?? []) {
      const r = rules.get(v.ruleId) ?? { impact: v.impact, nodes: 0, pages: /** @type {string[]} */ ([]) };
      r.nodes += v.nodes?.length ?? 1;
      r.pages.push(page.path);
      rules.set(v.ruleId, r);
    }
  }
  const pages = report.summary?.pages ?? 0;
  if (!rules.size) {
    return [{ id: 'EAA-WCAG', status: 'pass', message: `eaa-kit audited ${pages} page(s) and found no violations. Automated checks catch a minority of barriers; the rest needs a manual review (eaa-kit checklist).` }];
  }
  return [...rules].map(([ruleId, r]) => ({
    id: 'EAA-WCAG',
    status: /** @type {const} */ ('fail'),
    severity: r.impact === 'critical' || r.impact === 'serious' ? 'error' : 'warning',
    message: `${ruleId} (${r.impact}): ${report.rules?.[ruleId]?.help ?? ruleId}. ${r.nodes} element(s) on ${r.pages.length} of ${pages} page(s).`,
    file: relative(root, resolve(root, dir, r.pages[0])).split(sep).join('/'),
  }));
}

/** @param {string} root */
function localBin(root) {
  // Walk up so a package inside a monorepo finds the root's node_modules.
  for (let dir = root; ; dir = dirname(dir)) {
    const pkgPath = join(dir, 'node_modules', 'eaa-kit', 'package.json');
    if (existsSync(pkgPath)) {
      const bin = JSON.parse(readFileSync(pkgPath, 'utf8')).bin;
      return join(dirname(pkgPath), typeof bin === 'string' ? bin : bin['eaa-kit']);
    }
    if (dirname(dir) === dir) return undefined;
  }
}
