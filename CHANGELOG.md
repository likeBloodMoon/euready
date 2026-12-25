# Changelog

All notable changes, newest first. The project follows semantic versioning; while it is 0.x,
a minor release can change rule ids, the JSON report or Action inputs, and the entry says so.

## 0.1.1 (2026-12-26)

No changes to the checks. The first version published from GitHub Actions through npm trusted
publishing, so the package carries a provenance statement linking it to the commit it was
built from.

## 0.1.0 (2026-12-26)

First release.

- `euready scan` checks a repository against the European Accessibility Act, the Cyber
  Resilience Act and AI Act Art. 50 with nine checks: `EAA-WCAG`, `EAA-STATEMENT`,
  `CRA-POLICY`, `CRA-CONTACT`, `CRA-SUPPORT`, `CRA-SBOM`, `CRA-UPDATES`, `AI-DISCLOSE` and
  `AI-MARK`. See [docs/checks.md](docs/checks.md).
- Scope detection: website, distributed software, AI SDK or AI API use, including npm, Yarn
  and pnpm workspaces. `--cra product|site` overrides the CRA guess.
- Warnings in every report when something could not be scanned: an invalid package.json, an
  unreadable folder, or a repository past 100,000 files.
- WCAG 2.2 AA through eaa-kit when it is installed, or through npx with `--a11y`. euready
  never builds the project. Pages eaa-kit could not audit are reported as not checked, never
  as a pass, and when eaa-kit audits nothing the finding gives its reason and the command it
  suggests (usually the project's build).
- Output as text, JSON, SARIF 2.1.0 or Markdown; `--summary` for GitHub job summaries. The
  text report wraps to the terminal width and shows paths relative to where you run it.
- A GitHub Action that writes the job summary and uploads SARIF to code scanning. It installs
  Node only when the runner lacks Node 22, and a failed SARIF upload (a private repository
  without GitHub Advanced Security) is a warning, not a failed job.
- An agent skill with references for each law, fix templates and the scope questions to ask.
- A Claude Code plugin marketplace entry.
