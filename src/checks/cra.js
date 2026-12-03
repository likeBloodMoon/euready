// @ts-check
/** @typedef {import('../project.js').Project} Project */
/** @typedef {import('../scan.js').Result} Result */

const SECURITY_MD = /^(?:\.github\/|docs\/)?security\.md$/i;
const CONTACT = /[\w.+-]+@[\w-]+\.[\w.-]+|https?:\/\/\S+|\/security\/advisories|report a vulnerability/i;
const SUPPORT = /support(?:ed)?\s+(?:period|versions?|until|ends?)|end[- ]of[- ](?:life|support)|\bEOL\b|security (?:updates|fixes) (?:until|through|for)/i;
const SBOM_FILE = /(?:^|\/)(?:sbom[\w.-]*|bom|[\w.-]+\.cdx|[\w.-]+\.spdx)\.(?:json|xml|spdx)$/i;
// SPDX alone is not enough: SPDX-License-Identifier headers are license tags, not an SBOM.
const SBOM_CI = /cyclonedx|\bsyft\b|sbom-action|npm sbom|\bsbom\b|spdx[-.](?:json|tag|sbom)|format[=: ]+spdx/i;
const UPDATES = /^(?:\.github\/dependabot\.ya?ml|renovate\.json5?|\.renovaterc(?:\.json5?)?|\.github\/renovate\.json5?)$/;

/**
 * Readiness hygiene for software placed on the EU market. These checks look for the evidence
 * a manufacturer will be asked for, not for conformity, which no scanner can establish.
 * @param {Project} project
 * @returns {Result[]}
 */
export function checkCra(project) {
  if (!project.isProduct) {
    return [{
      id: 'CRA', status: 'skip',
      message: 'Looks like a website or private app, not software you distribute. Browser-only sites are generally outside the CRA. Use --cra product if you do ship it.',
    }];
  }

  const { files, read } = project;
  const found = files.find((f) => SECURITY_MD.test(f));
  // GitHub's starter SECURITY.md would pass every text check below while saying nothing.
  const template = !!found && /Use this section to tell people/i.test(read(found) ?? '');
  const policy = template ? undefined : found;
  const policyText = policy ? read(policy) ?? '' : '';
  const readme = files.find((f) => /^readme\.md$/i.test(f));
  const workflows = files.filter((f) => /^\.github\/workflows\/.+\.ya?ml$/.test(f));

  /** @type {Result[]} */
  const results = [{
    id: 'CRA', status: 'skip',
    message: 'Open source that is not monetised is generally outside the CRA. The checks are good practice either way.',
  }];
  results.push(policy
    ? { id: 'CRA-POLICY', status: 'pass', message: `${policy} found.`, file: policy }
    : template
      ? { id: 'CRA-POLICY', status: 'fail', severity: 'error', message: `${found} is still GitHub's unfilled template.`, file: found }
      : { id: 'CRA-POLICY', status: 'fail', severity: 'error', message: 'No SECURITY.md in the root, .github/ or docs/.' });

  if (policy) {
    results.push(CONTACT.test(policyText)
      ? { id: 'CRA-CONTACT', status: 'pass', message: 'SECURITY.md names a way to report.', file: policy }
      : { id: 'CRA-CONTACT', status: 'fail', severity: 'error', message: 'SECURITY.md has no email address or reporting link.', file: policy });
  }

  const supportIn = [policy, readme].find((f) => f && SUPPORT.test(read(f) ?? ''));
  results.push(supportIn
    ? { id: 'CRA-SUPPORT', status: 'pass', message: `Support period stated in ${supportIn}.`, file: supportIn }
    : { id: 'CRA-SUPPORT', status: 'fail', severity: 'warning', message: 'Neither SECURITY.md nor README.md says how long versions get security fixes.' });

  const sbom = files.find((f) => SBOM_FILE.test(f)) ?? workflows.find((f) => SBOM_CI.test(read(f) ?? ''));
  results.push(sbom
    ? { id: 'CRA-SBOM', status: 'pass', message: `SBOM found or generated in ${sbom}.`, file: sbom }
    : { id: 'CRA-SBOM', status: 'fail', severity: 'warning', message: 'No SBOM file, and no workflow mentions CycloneDX, SPDX or syft.' });

  const updates = files.find((f) => UPDATES.test(f)) ?? (project.pkg?.renovate ? 'package.json' : undefined);
  results.push(updates
    ? { id: 'CRA-UPDATES', status: 'pass', message: `Dependency updates configured in ${updates}.`, file: updates }
    : { id: 'CRA-UPDATES', status: 'fail', severity: 'warning', message: 'No Dependabot or Renovate configuration.' });

  return results;
}
