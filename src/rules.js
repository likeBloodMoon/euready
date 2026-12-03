// @ts-check
// One entry per check. The id is what reports, SARIF and the skill refer to,
// so an id never changes meaning once released.

const EAA = 'https://eur-lex.europa.eu/eli/dir/2019/882/oj';
const CRA = 'https://eur-lex.europa.eu/eli/reg/2024/2847/oj';
const AIA = 'https://eur-lex.europa.eu/eli/reg/2024/1689/oj';

/** @typedef {'eaa' | 'cra' | 'ai'} Law */
/** @typedef {{ id: string, law: Law, title: string, ref: string, url: string, fix: string }} Rule */

/** @type {Record<string, Rule>} */
export const RULES = {
  'EAA-WCAG': {
    id: 'EAA-WCAG',
    law: 'eaa',
    title: 'WCAG 2.2 AA violations in the built site',
    ref: 'Directive (EU) 2019/882, Art. 4 and Annex I; EN 301 549',
    url: EAA,
    fix: 'Fix the markup eaa-kit points at. Run `npx eaa-kit audit` for the full report with corrected examples.',
  },
  'EAA-STATEMENT': {
    id: 'EAA-STATEMENT',
    law: 'eaa',
    title: 'No accessibility statement page found',
    ref: 'Directive (EU) 2019/882, Art. 13(2) and Annex V',
    url: EAA,
    fix: 'Publish a page that says how the service meets the accessibility requirements. `npx eaa-kit statement` writes one for fifteen countries.',
  },
  'CRA-POLICY': {
    id: 'CRA-POLICY',
    law: 'cra',
    title: 'No coordinated vulnerability disclosure policy (SECURITY.md)',
    ref: 'Regulation (EU) 2024/2847, Annex I Part II(5)',
    url: CRA,
    fix: 'Add SECURITY.md saying how to report a vulnerability and what happens next.',
  },
  'CRA-CONTACT': {
    id: 'CRA-CONTACT',
    law: 'cra',
    title: 'Security policy names no contact for vulnerability reports',
    ref: 'Regulation (EU) 2024/2847, Art. 13(17), Annex I Part II(6), Annex II(2)',
    url: CRA,
    fix: 'Put an email address or a private reporting link (GitHub: /security/advisories/new) in SECURITY.md.',
  },
  'CRA-SUPPORT': {
    id: 'CRA-SUPPORT',
    law: 'cra',
    title: 'No declared support period',
    ref: 'Regulation (EU) 2024/2847, Art. 13(8) and Annex II(7)',
    url: CRA,
    fix: 'Say which versions get security fixes and until when, for example a "Supported versions" table with an end date.',
  },
  'CRA-SBOM': {
    id: 'CRA-SBOM',
    law: 'cra',
    title: 'No software bill of materials, and none generated in CI',
    ref: 'Regulation (EU) 2024/2847, Annex I Part II(1)',
    url: CRA,
    fix: 'Generate a CycloneDX or SPDX SBOM on release, e.g. `npm sbom --sbom-format cyclonedx` or `npx @cyclonedx/cyclonedx-npm`.',
  },
  'CRA-UPDATES': {
    id: 'CRA-UPDATES',
    law: 'cra',
    title: 'No automated dependency updates',
    ref: 'Regulation (EU) 2024/2847, Annex I Part II(2)',
    url: CRA,
    fix: 'Add .github/dependabot.yml or a Renovate config so vulnerable dependencies get fixed without waiting for someone to notice.',
  },
  'AI-DISCLOSE': {
    id: 'AI-DISCLOSE',
    law: 'ai',
    title: 'People chat with an AI system but nothing tells them so',
    ref: 'Regulation (EU) 2024/1689, Art. 50(1)',
    url: AIA,
    fix: 'Show a clear notice at the start of the conversation, e.g. "You are chatting with an AI assistant."',
  },
  'AI-MARK': {
    id: 'AI-MARK',
    law: 'ai',
    title: 'AI-generated media with no machine-readable marking',
    ref: 'Regulation (EU) 2024/1689, Art. 50(2)',
    url: AIA,
    fix: 'Embed a C2PA manifest or IPTC DigitalSourceType "trainedAlgorithmicMedia" in generated files, and keep it through any resizing.',
  },
};

export const LAWS = /** @type {const} */ ({
  eaa: 'European Accessibility Act',
  cra: 'Cyber Resilience Act',
  ai: 'AI Act, Art. 50',
});
