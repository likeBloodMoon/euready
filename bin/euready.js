#!/usr/bin/env node
// @ts-check
import { parseArgs } from 'node:util';
import { readFileSync, writeFileSync, appendFileSync } from 'node:fs';
import { scan } from '../src/scan.js';
import { toText, toJson, toMarkdown, toSarif } from '../src/report.js';

const { version } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));

const HELP = `euready ${version}
Checks a repository against the EU Accessibility Act, the Cyber Resilience Act and
AI Act Art. 50. Readiness checks, not legal advice.

Usage
  euready [scan] [dir]

Options
  --format <f>     text, json, sarif or markdown (default: text)
  --output <path>  write the report to a file instead of stdout
  --summary <path> also write a Markdown summary, e.g. to $GITHUB_STEP_SUMMARY
  --fail-on <s>    error, warning or never (default: error)
  --cra <scope>    auto, product or site (default: auto). product: you ship this
                   software to users; site: it only runs as a website
  --a11y           run eaa-kit through npx when it is not installed locally
  -v, --version    print the version
  -h, --help       print this help

Exit codes: 0 nothing at or above --fail-on, 1 findings at or above it, 2 usage error.
`;

/**
 * @param {string} msg
 * @returns {never}
 */
function usage(msg) {
  process.stderr.write(`euready: ${msg}\n\n${HELP}`);
  process.exit(2);
}

let parsed;
try {
  parsed = parseArgs({
    allowPositionals: true,
    options: {
      format: { type: 'string', default: 'text' },
      output: { type: 'string' },
      summary: { type: 'string' },
      'fail-on': { type: 'string', default: 'error' },
      cra: { type: 'string', default: 'auto' },
      a11y: { type: 'boolean', default: false },
      version: { type: 'boolean', short: 'v' },
      help: { type: 'boolean', short: 'h' },
    },
  });
} catch (err) {
  usage(/** @type {Error} */ (err).message);
}
const { values: opts, positionals } = parsed;

if (opts.help) {
  process.stdout.write(HELP);
  process.exit(0);
}
if (opts.version) {
  process.stdout.write(`${version}\n`);
  process.exit(0);
}

const args = positionals[0] === 'scan' ? positionals.slice(1) : positionals;
if (args.length > 1) usage(`expected one directory, got ${args.join(' ')}`);
if (!['text', 'json', 'sarif', 'markdown'].includes(opts.format)) usage(`unknown --format ${opts.format}`);
if (!['error', 'warning', 'never'].includes(opts['fail-on'])) usage(`unknown --fail-on ${opts['fail-on']}`);
if (!['auto', 'product', 'site'].includes(opts.cra)) usage(`unknown --cra ${opts.cra}`);

/**
 * A problem with the run itself, not with how euready was called: no help text.
 * @param {string} msg
 * @returns {never}
 */
function fail(msg) {
  process.stderr.write(`euready: ${msg}\n`);
  process.exit(2);
}

let report;
try {
  report = scan(args[0] ?? '.', { cra: /** @type {'auto' | 'product' | 'site'} */ (opts.cra), a11y: opts.a11y });
} catch (err) {
  fail(/** @type {Error} */ (err).message);
}

const color = !opts.output && process.stdout.isTTY && !process.env.NO_COLOR;
const body =
  opts.format === 'json' ? toJson(report, version)
  : opts.format === 'sarif' ? toSarif(report, version)
  : opts.format === 'markdown' ? toMarkdown(report)
  // Wrap to the terminal; files and pipes get a fixed width, so a saved report does not depend
  // on how wide the window was.
  : toText(report, { color, version, width: process.stdout.isTTY && !opts.output ? Math.min(process.stdout.columns || 100, 120) : 100 });

try {
  if (opts.output) writeFileSync(opts.output, body);
  else process.stdout.write(body);
  // Append, because $GITHUB_STEP_SUMMARY may already hold other steps' output.
  if (opts.summary) appendFileSync(opts.summary, toMarkdown(report));
} catch (err) {
  // Exit 2, not 1: CI must not read "could not write the report" as "found problems".
  fail(`could not write the report: ${/** @type {Error} */ (err).message}`);
}

const failing = report.findings.filter((f) => opts['fail-on'] === 'warning' || (opts['fail-on'] === 'error' && f.severity === 'error'));
process.exit(opts['fail-on'] !== 'never' && failing.length ? 1 : 0);
