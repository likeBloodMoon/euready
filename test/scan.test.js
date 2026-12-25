import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { scan } from '../src/scan.js';
import { toSarif, toMarkdown } from '../src/report.js';

const BIN = join(dirname(fileURLToPath(import.meta.url)), '..', 'bin', 'euready.js');

/** Writes a throwaway project; returns its path. */
function fixture(files) {
  const dir = mkdtempSync(join(tmpdir(), 'euready-'));
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), typeof text === 'string' ? text : JSON.stringify(text));
  }
  test.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

const result = (report, id) => report.results.find((r) => r.id === id);

const nextApp = (extra = {}) => ({
  'package.json': { name: 'shop', private: true, dependencies: { next: '15', ai: '5', '@ai-sdk/react': '2' } },
  'app/page.tsx': `'use client';\nimport { useChat } from '@ai-sdk/react';\nexport default function Page() {\n  const { messages } = useChat();\n  return <main>{messages.length}</main>;\n}\n`,
  'app/api/chat/route.ts': `import { streamText } from 'ai';\nconst system = 'You are a helpful AI assistant.';\nexport async function POST(req) { return streamText({ system }).toUIMessageStreamResponse(); }\n`,
  ...extra,
});

test('chat app without a visible disclosure fails AI-DISCLOSE at the chat hook', () => {
  const report = scan(fixture(nextApp()));
  const r = result(report, 'AI-DISCLOSE');
  assert.equal(r.status, 'fail');
  assert.equal(r.severity, 'error');
  assert.equal(r.file, 'app/page.tsx');
  assert.equal(r.line, 2);
});

test('a system prompt does not count as a disclosure, UI copy does', () => {
  const withCopy = scan(fixture(nextApp({ 'app/notice.tsx': 'export const Notice = () => <p>You are chatting with an AI assistant.</p>;\n' })));
  assert.equal(result(withCopy, 'AI-DISCLOSE').status, 'pass');
  assert.equal(result(withCopy, 'AI-DISCLOSE').file, 'app/notice.tsx');
});

test('disclosure in a German locale file counts', () => {
  const report = scan(fixture(nextApp({ 'messages/de.json': { chat: { notice: 'Sie chatten mit einem KI-Assistenten.' } } })));
  assert.equal(result(report, 'AI-DISCLOSE').status, 'pass');
});

test('AI used only in the background is not a chat', () => {
  const report = scan(fixture({
    'package.json': { name: 'x', private: true, dependencies: { openai: '6' } },
    'scripts/summarise.ts': "import OpenAI from 'openai';\nawait new OpenAI().responses.create({ model: 'x', input: 'y' });\n",
  }));
  assert.equal(result(report, 'AI-DISCLOSE').status, 'skip');
});

test('image generation without marking fails AI-MARK; c2pa clears it', () => {
  const files = {
    'package.json': { name: 'x', private: true, dependencies: { openai: '6' } },
    'lib/image.ts': "import OpenAI from 'openai';\nexport const make = () => new OpenAI().images.generate({ model: 'gpt-image-1', prompt: 'a cat' });\n",
  };
  assert.equal(result(scan(fixture(files)), 'AI-MARK').status, 'fail');
  const marked = { ...files, 'package.json': { name: 'x', private: true, dependencies: { openai: '6', '@contentauth/c2pa-node': '0.6' } } };
  assert.equal(result(scan(fixture(marked)), 'AI-MARK').status, 'pass');
});

test('no AI at all skips the law', () => {
  const report = scan(fixture({ 'package.json': { name: 'x', private: true } }));
  assert.equal(report.laws.find((l) => l.law === 'ai').skipped, true);
});

test('a publishable package with nothing in place fails the CRA checks', () => {
  const report = scan(fixture({ 'package.json': { name: 'lib', version: '1.0.0', main: 'index.js' }, 'index.js': 'export default 1;\n' }));
  assert.equal(report.detected.product, true);
  assert.equal(result(report, 'CRA-POLICY').severity, 'error');
  assert.deepEqual(['CRA-SUPPORT', 'CRA-SBOM', 'CRA-UPDATES'].map((id) => result(report, id).severity), ['warning', 'warning', 'warning']);
  assert.equal(result(report, 'CRA-CONTACT'), undefined);
});

test("GitHub's template SECURITY.md does not pass", () => {
  const report = scan(fixture({
    'package.json': { name: 'lib', main: 'index.js' },
    'SECURITY.md': '# Security Policy\n\n## Supported Versions\n\nUse this section to tell people about which versions of your project are currently being supported.\n\n## Reporting a Vulnerability\n\nUse this section to tell people how to report a vulnerability.\n',
  }));
  assert.match(result(report, 'CRA-POLICY').message, /template/);
  assert.equal(result(report, 'CRA-SUPPORT').status, 'fail');
});

test('a package with policy, contact, support period, SBOM and Dependabot scores 100', () => {
  const report = scan(fixture({
    'package.json': { name: 'lib', main: 'index.js' },
    '.github/SECURITY.md': '# Security\n\n## Supported versions\n\n| 1.x | until 2031-12 |\n\nReport privately at https://github.com/me/lib/security/advisories/new\n',
    '.github/dependabot.yml': 'version: 2\n',
    '.github/workflows/release.yml': 'steps:\n  - run: npx @cyclonedx/cyclonedx-npm --output-file sbom.cdx.json\n',
  }));
  assert.equal(report.findings.length, 0);
  assert.equal(report.score, 100);
});

test('--cra site turns the CRA off for a package', () => {
  const report = scan(fixture({ 'package.json': { name: 'lib', main: 'index.js' } }), { cra: 'site' });
  assert.equal(report.laws.find((l) => l.law === 'cra').skipped, true);
});

test('statement found by an accented German path, or by a footer link', () => {
  const byPath = scan(fixture({ 'package.json': { name: 's', private: true, dependencies: { astro: '5' } }, 'src/pages/erklärung-zur-barrierefreiheit.astro': '<h1>Erklärung</h1>' }));
  assert.equal(result(byPath, 'EAA-STATEMENT').status, 'pass');
  const byLink = scan(fixture({ 'package.json': { name: 's', private: true, dependencies: { astro: '5' } }, 'src/components/Footer.astro': '<a href="/accessibility">Accessibility</a>' }));
  assert.match(result(byLink, 'EAA-STATEMENT').message, /link/);
  const none = scan(fixture({ 'package.json': { name: 's', private: true, dependencies: { astro: '5' } }, 'src/components/AccessibilityToggle.astro': '<button>A</button>' }));
  assert.equal(result(none, 'EAA-STATEMENT').status, 'fail');
});

test('a library is not checked as a website', () => {
  const report = scan(fixture({ 'package.json': { name: 'ui', main: 'index.js', devDependencies: { 'react-dom': '19' } } }));
  assert.equal(report.laws.find((l) => l.law === 'eaa').skipped, true);
});

test('eaa-kit results become EAA-WCAG findings, one per rule', () => {
  const eaaReport = {
    target: { directory: 'dist' },
    summary: { pages: 2 },
    rules: { 'image-alt': { help: 'Images must have alternative text' } },
    pages: [
      { path: 'index.html', violations: [{ ruleId: 'image-alt', impact: 'critical', nodes: [{}, {}] }, { ruleId: 'region', impact: 'moderate', nodes: [{}] }] },
      { path: 'about/index.html', violations: [{ ruleId: 'image-alt', impact: 'critical', nodes: [{}] }] },
    ],
  };
  const dir = fixture({
    'package.json': { name: 's', private: true, dependencies: { astro: '5' } },
    'node_modules/eaa-kit/package.json': { name: 'eaa-kit', bin: { 'eaa-kit': 'cli.js' } },
    'node_modules/eaa-kit/cli.js': `process.stdout.write(${JSON.stringify(JSON.stringify(eaaReport))}); process.exitCode = 1;\n`,
  });
  const wcag = scan(dir).results.filter((r) => r.id === 'EAA-WCAG');
  assert.equal(wcag.length, 2);
  assert.equal(wcag[0].severity, 'error');
  assert.equal(wcag[0].file, 'dist/index.html');
  assert.match(wcag[0].message, /3 element\(s\) on 2 of 2 page/);
  assert.equal(wcag[1].severity, 'warning');
});

/** A site whose local eaa-kit prints `stdout` and `stderr` and exits with `code`. */
function withEaaKit(stdout, stderr, code) {
  return fixture({
    'package.json': { name: 's', private: true, dependencies: { astro: '5' } },
    'node_modules/eaa-kit/package.json': { name: 'eaa-kit', bin: { 'eaa-kit': 'cli.js' } },
    'node_modules/eaa-kit/cli.js': `process.stdout.write(${JSON.stringify(stdout)}); process.stderr.write(${JSON.stringify(stderr)}); process.exitCode = ${code};\n`,
  });
}

test('pages eaa-kit could not audit are never reported as a pass', () => {
  // Exit 2 with a report: one page audited clean, one that errored. The clean
  // page does not make the run a pass.
  const eaaReport = {
    target: { directory: 'dist' },
    summary: { outcome: 'errored', pages: 2, pagesNotAudited: 1 },
    rules: {},
    pages: [
      { path: 'index.html', violations: [], error: null },
      { path: 'big.html', violations: [], error: 'axe-core timed out after 30000ms' },
    ],
  };
  const wcag = scan(withEaaKit(JSON.stringify(eaaReport), '', 2)).results.filter((r) => r.id === 'EAA-WCAG');
  assert.equal(wcag.length, 1);
  assert.equal(wcag[0].status, 'skip');
  assert.match(wcag[0].message, /could not audit 1 of 2 page\(s\) \(big\.html: axe-core timed out/);

  // A report from eaa-kit 0.11 has no summary.outcome; the errored page still counts.
  delete eaaReport.summary.outcome;
  delete eaaReport.summary.pagesNotAudited;
  const old = scan(withEaaKit(JSON.stringify(eaaReport), '', 2)).results.filter((r) => r.id === 'EAA-WCAG');
  assert.deepEqual(old.map((r) => r.status), ['skip']);
});

test('a report that covers no pages is not a pass', () => {
  const [wcag] = scan(withEaaKit(JSON.stringify({ summary: { pages: 0 }, rules: {}, pages: [] }), '', 0)).results.filter((r) => r.id === 'EAA-WCAG');
  assert.equal(wcag.status, 'skip');
});

test('a rule takes its severity from the worst page, not the first', () => {
  const page = (path, impact) => ({ path, violations: [{ ruleId: 'x', impact, nodes: [{}] }] });
  const eaaReport = { target: { directory: 'dist' }, summary: { pages: 2 }, rules: {}, pages: [page('a.html', 'moderate'), page('b.html', 'serious')] };
  const [wcag] = scan(withEaaKit(JSON.stringify(eaaReport), '', 1)).results.filter((r) => r.id === 'EAA-WCAG');
  assert.equal(wcag.severity, 'error');
  assert.match(wcag.message, /x \(serious\)/);
});

test('when eaa-kit audits nothing, its reason and next command are passed on', () => {
  const stderr = 'warning Found no built HTML to audit. This is an Astro project.\n  It writes to dist/.\n  → pnpm run build  build the site, then audit again; this run was told not to build\n';
  const [wcag] = scan(withEaaKit('', stderr, 2)).results.filter((r) => r.id === 'EAA-WCAG');
  assert.equal(wcag.status, 'skip');
  assert.equal(wcag.message, 'eaa-kit did not audit anything: Found no built HTML to audit. This is an Astro project. Next: pnpm run build');
});

test('SARIF has a rule for every finding and a location for each result', () => {
  const report = scan(fixture(nextApp()));
  const sarif = JSON.parse(toSarif(report, '0.0.0'));
  const ruleIds = sarif.runs[0].tool.driver.rules.map((r) => r.id);
  for (const r of sarif.runs[0].results) {
    assert.ok(ruleIds.includes(r.ruleId));
    assert.ok(r.locations[0].physicalLocation.artifactLocation.uri);
  }
  assert.match(toMarkdown(report), /\| ❌ \| AI-DISCLOSE \|/);
});

test('CLI exit codes follow --fail-on', () => {
  const dir = fixture(nextApp());
  const run = (...args) => spawnSync(process.execPath, [BIN, 'scan', dir, ...args], { encoding: 'utf8' });
  assert.equal(run().status, 1);
  assert.equal(run('--fail-on', 'never').status, 0);
  assert.equal(run('--format', 'nope').status, 2);
  const json = JSON.parse(run('--format', 'json').stdout);
  assert.equal(json.tool.name, 'euready');
});

test('every notice in the disclosure template is recognised', () => {
  const template = readFileSync(join(dirname(BIN), '..', 'skills', 'euready', 'references', 'templates', 'ai-disclosure.md'), 'utf8');
  const notices = [...template.matchAll(/^\| (\w+) \| (.+) \|$/gm)].filter(([, lang]) => lang !== 'Language');
  assert.ok(notices.length >= 10);
  for (const [, lang, notice] of notices) {
    const report = scan(fixture(nextApp({ 'app/notice.tsx': `export const N = () => <p>${notice}</p>;\n` })));
    assert.equal(result(report, 'AI-DISCLOSE').status, 'pass', `${lang}: ${notice}`);
  }
});

test('file names from the scanned repo cannot inject markup into the Markdown summary', () => {
  // Built by hand: '<' and '>' are not allowed in file names on Windows, but they are on Linux
  // and macOS, where a hostile repository could contain one.
  const report = scan(fixture(nextApp()));
  report.findings = [{ id: 'AI-DISCLOSE', status: 'fail', severity: 'error', message: 'x', file: 'app/<img src=x onerror=alert(1)>.tsx' }];
  const md = toMarkdown(report);
  assert.match(md, /&#60;img/);
  assert.doesNotMatch(md, /<img/);
});

// Regressions found by running euready on real repositories (December 2026).

test('AI called with fetch instead of an SDK is detected', () => {
  const report = scan(fixture({
    'package.json': { name: 'x', private: true, dependencies: { next: '15' } },
    'app/api/chat/route.ts': "export async function POST() {\n  return fetch('https://api.openai.com/v1/chat/completions', { method: 'POST' });\n}\n",
  }));
  assert.equal(result(report, 'AI-DISCLOSE').status, 'fail');
  assert.equal(result(report, 'AI-DISCLOSE').file, 'app/api/chat/route.ts');
});

test('a system prompt inside a .tsx file is not a disclosure', () => {
  const report = scan(fixture(nextApp({ 'app/settings.tsx': 'const prompt = "You are a friendly, helpful AI assistant.";\nexport default () => <p>{prompt.length}</p>;\n' })));
  assert.equal(result(report, 'AI-DISCLOSE').status, 'fail');
});

test('"You are chatting with an AI" still counts despite starting like a prompt', () => {
  const report = scan(fixture(nextApp({ 'app/notice.tsx': 'export const N = () => <p>You are chatting with an AI.</p>;\n' })));
  assert.equal(result(report, 'AI-DISCLOSE').status, 'pass');
});

test('"Chatbot" as page text counts, a <Chatbot /> component name does not', () => {
  const text = scan(fixture(nextApp({ 'app/title.tsx': 'export const T = () => <h1>Support Chatbot</h1>;\n' })));
  assert.equal(result(text, 'AI-DISCLOSE').status, 'pass');
  const component = scan(fixture(nextApp({ 'app/title.tsx': 'import { Chatbot } from "./c";\nexport const T = () => <Chatbot />;\n' })));
  assert.equal(result(component, 'AI-DISCLOSE').status, 'fail');
});

test('"Powered by <a>Llama</a>" counts', () => {
  const report = scan(fixture(nextApp({ 'app/footer.tsx': 'export const F = () => <p>Powered by <a href="https://llama.com">Llama</a></p>;\n' })));
  assert.equal(result(report, 'AI-DISCLOSE').status, 'pass');
});

test('AI code in Markdown docs is not an AI feature', () => {
  const report = scan(fixture({
    'package.json': { name: 'x', private: true },
    'content/guide.mdx': "```ts\nimport OpenAI from 'openai';\nawait new OpenAI().images.generate({ prompt: 'x' });\n```\n",
  }));
  assert.equal(report.laws.find((l) => l.law === 'ai').skipped, true);
});

test('a bare "accessibility" string is not a statement link, a URL to one is', () => {
  const site = { 'package.json': { name: 's', private: true, dependencies: { next: '15' } } };
  const bare = scan(fixture({ ...site, 'app/perm.ts': "export const perm = 'accessibility';\n" }));
  assert.equal(result(bare, 'EAA-STATEMENT').status, 'fail');
  const url = scan(fixture({ ...site, 'app/footer.tsx': '<a href="https://shop.example.at/barrierefreiheit#kontakt">Barrierefreiheit</a>\n' }));
  assert.equal(result(url, 'EAA-STATEMENT').status, 'pass');
});

test('in a monorepo, workspace packages decide the scope and examples do not', () => {
  const report = scan(fixture({
    'package.json': { name: 'root', private: true, workspaces: ['packages/*'] },
    'packages/desktop/package.json': { name: 'desktop', private: true, devDependencies: { electron: '40' } },
    'examples/demo/package.json': { name: 'demo', private: true, dependencies: { next: '15' } },
  }));
  assert.equal(report.detected.product, true);
  assert.equal(report.detected.site, false);
});

test('a distributed package gets the open-source note', () => {
  const report = scan(fixture({ 'package.json': { name: 'lib', main: 'index.js' } }));
  assert.match(report.laws.find((l) => l.law === 'cra').note, /not monetised/);
});

test('a broken package.json is reported, not ignored', () => {
  const report = scan(fixture({ 'package.json': '{ broken' }));
  assert.match(report.warnings.join(' '), /not valid JSON/);
});

test('CLI: a missing directory or unwritable output exits 2 with a short message', () => {
  const missing = spawnSync(process.execPath, [BIN, '/does/not/exist'], { encoding: 'utf8' });
  assert.equal(missing.status, 2);
  assert.match(missing.stderr, /is not a directory/);
  assert.doesNotMatch(missing.stderr, /Usage/);
  const dir = fixture({ 'package.json': { name: 'x', private: true } });
  const unwritable = spawnSync(process.execPath, [BIN, dir, '--output', join(dir, 'no', 'such', 'dir', 'r.json')], { encoding: 'utf8' });
  assert.equal(unwritable.status, 2);
  assert.match(unwritable.stderr, /could not write the report/);
});

test('the text report word-wraps to 100 columns when written to a file or pipe', () => {
  const dir = fixture(nextApp());
  const out = spawnSync(process.execPath, [BIN, dir, '--fail-on', 'never'], { encoding: 'utf8' }).stdout;
  const tooLong = out.split('\n').filter((l) => l.length > 100 && !l.startsWith('Badge:'));
  assert.deepEqual(tooLong, []);
});

// Regressions found testing the published repository (December 2026).

test('a package.json with a byte-order mark is read normally', () => {
  const report = scan(fixture({ 'package.json': '﻿{"name":"shop","private":true,"dependencies":{"next":"15"}}' }));
  assert.equal(report.detected.site, true);
  assert.deepEqual(report.warnings, []);
});

test('Hugo, Jekyll and Metalsmith sites count as websites', () => {
  assert.equal(scan(fixture({ 'hugo.toml': 'baseURL = "https://x.eu"\n' })).detected.site, true);
  assert.equal(scan(fixture({ '_config.yml': 'title: x\n' })).detected.site, true);
  assert.equal(scan(fixture({ 'package.json': { name: 's', private: true, devDependencies: { metalsmith: '2' } } })).detected.site, true);
});

test('the index.html of a Tauri or Electron app does not make it a website', () => {
  const report = scan(fixture({
    'package.json': { name: 'app', private: true, dependencies: { '@tauri-apps/api': '2' }, devDependencies: { vite: '7' } },
    'index.html': '<!doctype html><div id="root"></div>',
  }));
  assert.equal(report.detected.site, false);
  assert.equal(report.detected.product, true);
});

test('SPDX-License-Identifier headers in a workflow are not an SBOM', () => {
  const report = scan(fixture({
    'package.json': { name: 'lib', main: 'index.js' },
    '.github/workflows/lint.yml': '# SPDX-License-Identifier: MIT\non: push\n',
  }));
  assert.equal(result(report, 'CRA-SBOM').status, 'fail');
});

test('code samples stored in a docs file are not an AI feature', () => {
  const report = scan(fixture({
    'package.json': { name: 'docs', private: true, dependencies: { next: '15' } },
    'lib/code-examples.ts': "export const ex = `import OpenAI from 'openai';\\nawait new OpenAI().images.generate({})`;\n",
  }));
  assert.equal(report.laws.find((l) => l.law === 'ai').skipped, true);
});

test('SARIF paths are relative to the working directory when a subfolder is scanned', () => {
  const dir = fixture({ 'apps/web/package.json': { name: 'web', private: true, dependencies: { next: '15', '@ai-sdk/react': '2' } }, 'apps/web/app/page.tsx': "import { useChat } from '@ai-sdk/react';\nuseChat();\n" });
  const out = spawnSync(process.execPath, [BIN, 'apps/web', '--format', 'sarif', '--fail-on', 'never'], { cwd: dir, encoding: 'utf8' }).stdout;
  const uris = JSON.parse(out).runs[0].results.map((r) => r.locations[0].physicalLocation.artifactLocation.uri);
  assert.ok(uris.includes('apps/web/app/page.tsx'), uris.join(', '));
});

test('react-router inside a Tauri app does not make it a website', () => {
  const report = scan(fixture({ 'package.json': { name: 'app', private: true, dependencies: { '@tauri-apps/api': '2', 'react-router': '7' } } }));
  assert.equal(report.detected.site, false);
});
