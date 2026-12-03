// @ts-check
import { relative, join, sep } from 'node:path';
import { RULES, LAWS } from './rules.js';
/** @typedef {import('./scan.js').Report} Report */
/** @typedef {import('./scan.js').Result} Result */

export const DISCLAIMER = 'Readiness checks, not legal advice. A clean run means these checks found nothing, not that the project complies.';

/** @param {number | null} score */
export function badge(score) {
  const color = score === null ? 'lightgrey' : score >= 90 ? 'brightgreen' : score >= 70 ? 'yellow' : 'red';
  const message = score === null ? 'n%2Fa' : `${score}%25`;
  return `![EU-ready](https://img.shields.io/badge/EU--ready-${message}-${color})`;
}

/** @param {Report} report */
const counts = (report) => {
  const errors = report.findings.filter((f) => f.severity === 'error').length;
  return { errors, warnings: report.findings.length - errors };
};

/** @param {Result} r */
const where = (r) => (r.file ? `${r.file}${r.line ? `:${r.line}` : ''}` : '');

/**
 * Word-wraps text that starts at column `indent`, continuing at the same column, so long
 * messages read as a block instead of breaking mid-word at the terminal edge.
 * @param {string} text
 * @param {number} indent
 * @param {number} width
 * @param {(s: string) => string} [style]
 */
function block(text, indent, width, style = (s) => s) {
  const room = Math.max(30, width - indent);
  /** @type {string[]} */
  const lines = [];
  let line = '';
  for (const word of text.split(' ')) {
    if (line && line.length + 1 + word.length > room) {
      lines.push(line);
      line = word;
    } else {
      line = line ? `${line} ${word}` : word;
    }
  }
  lines.push(line);
  return lines.map(style).join(`\n${' '.repeat(indent)}`);
}

/**
 * @param {Report} report
 * @param {{ color?: boolean, version: string, width?: number }} options
 */
export function toText(report, { color = false, version, width = 100 }) {
  /** @param {string} code */
  const c = (code) => (/** @param {string} s */ (s) => (color ? `\x1b[${code}m${s}\x1b[0m` : s));
  const [red, yellow, green, dim, bold] = [c('31'), c('33'), c('32'), c('2'), c('1')];

  const detected = [report.detected.site && 'website', report.detected.product && 'distributed software'].filter(Boolean).join(' + ') || 'neither a website nor distributed software';
  // Relative, so a screenshot or a CI log does not show the user's home folder.
  const out = [`${bold('euready')} ${version}  ${dim(relative(process.cwd(), report.root) || '.')}`, dim(`Detected: ${detected}`)];
  for (const w of report.warnings) out.push(block(`Warning: ${w}`, 0, width, yellow));
  out.push('');

  for (const law of report.laws) {
    const results = report.results.filter((r) => (RULES[r.id]?.law ?? r.id.toLowerCase()) === law.law);
    const head = law.skipped ? block(`skipped. ${law.note ?? ''}`, 28, width, dim) : `${law.passed}/${law.passed + law.failed} checks pass`;
    out.push(`${bold(LAWS[law.law].padEnd(28))}${head}`);
    if (!law.skipped && law.note) out.push(`  ${block(law.note, 2, width, dim)}`);
    for (const r of results) {
      if (r.status === 'pass') out.push(`  ${green('✓')} ${r.id.padEnd(14)} ${block(r.message, 19, width, dim)}`);
      else if (r.status === 'skip' && RULES[r.id]) out.push(`  ${dim('–')} ${r.id.padEnd(14)} ${block(r.message, 19, width, dim)}`);
      else if (r.status === 'fail') {
        const rule = RULES[r.id];
        const sev = r.severity === 'error' ? red('error  ') : yellow('warning');
        out.push(`  ${r.severity === 'error' ? red('✗') : yellow('!')} ${r.id.padEnd(14)} ${sev} ${where(r)}`.trimEnd());
        out.push(`      ${block(r.message, 6, width)}`);
        out.push(`      ${dim('Fix:')} ${block(rule.fix, 11, width)}`);
        out.push(`      ${block(rule.ref, 6, width, dim)}`);
      }
    }
    out.push('');
  }

  const { errors, warnings } = counts(report);
  out.push(`${bold(`Score ${report.score ?? 'n/a'}${report.score === null ? '' : '%'}`)}  ${errors} error(s), ${warnings} warning(s)`);
  out.push(block(DISCLAIMER, 0, width, dim));
  out.push(dim(`Badge: ${badge(report.score)}`));
  return out.join('\n') + '\n';
}

/**
 * @param {Report} report
 * @param {string} version
 */
export function toJson(report, version) {
  return JSON.stringify({ tool: { name: 'euready', version }, generatedAt: new Date().toISOString(), ...report, badge: badge(report.score), disclaimer: DISCLAIMER }, null, 2) + '\n';
}

/** @param {Report} report */
export function toMarkdown(report) {
  const out = [`## euready: ${report.score ?? 'n/a'}${report.score === null ? '' : '%'} EU-ready`, ''];
  for (const w of report.warnings) out.push(`> **Warning:** ${w}`, '');
  out.push('| Law | Result |', '| --- | --- |');
  for (const law of report.laws) {
    const result = law.skipped ? `Skipped. ${law.note ?? ''}` : `${law.passed}/${law.passed + law.failed} checks pass${law.note ? `. ${law.note}` : ''}`;
    out.push(`| ${LAWS[law.law]} | ${result} |`);
  }
  if (report.findings.length) {
    out.push('', '| | Check | Where | Finding | Fix |', '| --- | --- | --- | --- | --- |');
    for (const f of report.findings) {
      // File names come from the scanned repository, so they must not become markup in the summary.
      const cell = (/** @type {string} */ s) => s.replace(/[<>&]/g, (ch) => `&#${ch.charCodeAt(0)};`).replace(/\|/g, '\\|').replace(/\n/g, ' ');
      out.push(`| ${f.severity === 'error' ? '❌' : '⚠️'} | ${f.id} | ${cell(where(f))} | ${cell(f.message)} | ${cell(RULES[f.id].fix)} (${RULES[f.id].ref}) |`);
    }
  }
  out.push('', `_${DISCLAIMER}_`, '');
  return out.join('\n');
}

/**
 * SARIF 2.1.0 for GitHub code scanning.
 * @param {Report} report
 * @param {string} version
 */
export function toSarif(report, version) {
  const sarif = {
    $schema: 'https://json.schemastore.org/sarif-2.1.0.json',
    version: '2.1.0',
    runs: [{
      tool: {
        driver: {
          name: 'euready',
          version,
          informationUri: 'https://github.com/likeBloodMoon/euready',
          rules: Object.values(RULES).map((r) => ({
            id: r.id,
            shortDescription: { text: r.title },
            helpUri: r.url,
            help: { text: `${r.fix} (${r.ref})` },
            properties: { tags: ['eu-compliance', r.law] },
          })),
        },
      },
      results: report.findings.map((f) => ({
        ruleId: f.id,
        level: f.severity === 'error' ? 'error' : 'warning',
        message: { text: f.message },
        locations: [{
          physicalLocation: {
            // Code scanning needs a location, relative to the repository root (the working
            // directory in CI) even when only a subfolder was scanned. A missing file is
            // reported against the manifest.
            artifactLocation: { uri: relative(process.cwd(), join(report.root, f.file ?? 'package.json')).split(sep).join('/') },
            ...(f.line ? { region: { startLine: f.line } } : {}),
          },
        }],
      })),
    }],
  };
  return JSON.stringify(sarif, null, 2) + '\n';
}
