// @ts-check
import { resolve } from 'node:path';
import { loadProject } from './project.js';
import { checkEaa } from './checks/eaa.js';
import { checkCra } from './checks/cra.js';
import { checkAi } from './checks/ai.js';
import { RULES } from './rules.js';

/**
 * @typedef {{
 *   id: string,
 *   status: 'pass' | 'fail' | 'skip',
 *   severity?: 'error' | 'warning',
 *   message: string,
 *   file?: string,
 *   line?: number,
 * }} Result
 * @typedef {{ law: 'eaa' | 'cra' | 'ai', passed: number, failed: number, skipped: boolean, note?: string }} LawSummary
 * @typedef {ReturnType<typeof scan>} Report
 */

/**
 * @param {string} dir
 * @param {{ cra?: 'auto' | 'product' | 'site', a11y?: boolean }} [options]
 */
export function scan(dir, options = {}) {
  const root = resolve(dir);
  const project = loadProject(root, { cra: options.cra });
  const byLaw = {
    eaa: checkEaa(project, { a11y: options.a11y }),
    cra: checkCra(project),
    ai: checkAi(project),
  };

  /** @type {LawSummary[]} */
  const laws = [];
  for (const [law, results] of Object.entries(byLaw)) {
    // A check counts once, however many findings it produced.
    const ids = new Set(results.filter((r) => r.status !== 'skip').map((r) => r.id));
    const failedIds = new Set(results.filter((r) => r.status === 'fail').map((r) => r.id));
    const whole = results.find((r) => r.status === 'skip' && !RULES[r.id]);
    laws.push({
      law: /** @type {LawSummary['law']} */ (law),
      passed: ids.size - failedIds.size,
      failed: failedIds.size,
      skipped: !ids.size,
      note: whole?.message,
    });
  }

  const results = Object.values(byLaw).flat();
  const evaluated = laws.reduce((n, l) => n + l.passed + l.failed, 0);
  const passed = laws.reduce((n, l) => n + l.passed, 0);
  return {
    root,
    detected: { site: project.isSite, product: project.isProduct, filesTruncated: project.truncated },
    warnings: project.warnings,
    score: evaluated ? Math.round((passed / evaluated) * 100) : null,
    laws,
    results,
    findings: results.filter((r) => r.status === 'fail'),
  };
}
