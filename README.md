# euready

[![CI](https://github.com/likeBloodMoon/euready/actions/workflows/ci.yml/badge.svg)](https://github.com/likeBloodMoon/euready/actions/workflows/ci.yml)
[![npm](https://img.shields.io/npm/v/euready)](https://www.npmjs.com/package/euready)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

euready checks a web project against three EU laws that web developers now run into: the
European Accessibility Act, the Cyber Resilience Act and Article 50 of the AI Act. Each finding
names the file and the article behind it. You can run it in a terminal or in GitHub Actions,
or have your coding agent run it and fix what it finds.

```bash
npx euready            # scan this repository
npx euready --a11y     # also audit the built site for WCAG 2.2 AA
```

![euready scanning a Next.js chat app: a missing accessibility statement, no AI notice and unmarked generated images](docs/demo.png)

The full output for that example is in [examples/](examples/report.txt).

> euready is not legal advice. It finds evidence that is missing from a repository. A clean
> run means its checks found nothing, which is less than saying the project complies, and it
> cannot tell you whether a law applies to your business. Ask a lawyer for that.

## What it checks

| Law | Applies since | euready checks |
| --- | --- | --- |
| European Accessibility Act (Directive 2019/882) | 28 June 2025 | WCAG 2.2 AA in the built site, through [eaa-kit](https://github.com/likeBloodMoon/eaa-kit); an accessibility statement page |
| Cyber Resilience Act (Regulation 2024/2847) | Reporting since 11 September 2026, in full from 11 December 2027 | SECURITY.md, a vulnerability contact, a declared support period, an SBOM, automated dependency updates |
| AI Act, Art. 50 (Regulation 2024/1689) | 2 August 2026; marking grace period ended 2 December 2026 | A visible "you are talking to an AI" notice where there is a chat; C2PA or IPTC marks on generated images, audio and video |

Every check, what triggers it, and how to silence a false positive is in
[docs/checks.md](docs/checks.md).

## What applies to you

euready decides scope from the repository, and tells you what it decided:

- A project with Next.js, Astro, Nuxt, SvelteKit or another site framework, a static site
  generator (Eleventy, Hugo, Jekyll, Metalsmith and others), or an `index.html`, is a
  website. The `index.html` of an Electron or Tauri app does not count. The EAA checks run. Microenterprises and B2B-only services are
  outside the EAA. euready cannot see either, so the report says so.
- A package that is not `private` and has `bin`, `main` or `exports`, or an Electron, Tauri,
  React Native or Capacitor app, is software you distribute. The CRA checks run. A website on
  its own is generally outside the CRA, according to the Commission's July 2026 guidance, so
  for sites they are skipped. `--cra product` or `--cra site` overrides the guess.
- In a monorepo (npm, Yarn or pnpm workspaces), the workspace packages decide this, and
  examples and fixtures are ignored.
- The AI checks run when the code imports an AI SDK (OpenAI, Anthropic, the Vercel AI SDK,
  Google, Mistral, LangChain, Replicate, fal and others) or calls an AI API over HTTP.

## Use it from your coding agent

euready ships an [agent skill](skills/euready/SKILL.md). The agent runs the scan, asks you the
questions code cannot answer (do you sell to consumers, do you ship this software, how long
will you support it), fixes the findings with the smallest change, and scans again. It never
writes "compliant" anywhere.

Claude Code:

```
/plugin marketplace add likeBloodMoon/euready
/plugin install euready@euready
```

Claude Code, Codex, Cursor, Copilot and other agents that read skills:

```bash
npx skills add likeBloodMoon/euready --skill euready
```

Or copy `skills/euready/` into your agent's skills folder (`.claude/skills/` for Claude Code).
Then ask it something like "is this repo ready for EU users?".

## Use it in GitHub Actions

```yaml
name: EU readiness
on: [push, pull_request]

jobs:
  euready:
    runs-on: ubuntu-latest
    permissions:
      contents: read
      security-events: write   # for the code scanning upload
    steps:
      - uses: actions/checkout@v6
      # Build the site first if you want the WCAG audit, then pass a11y: true.
      - uses: likeBloodMoon/euready@v0
```

The Action writes a summary to the job page, uploads the findings to code scanning, and fails
the job on errors. Inputs: `path`, `fail-on` (`error`, `warning`, `never`), `cra`, `a11y`,
`upload-sarif` and `sarif-file`. See [action.yml](action.yml).

## Command line

```
euready [scan] [dir] [options]

--format <f>      text, json, sarif or markdown (default: text)
--output <path>   write the report to a file instead of stdout
--summary <path>  also write a Markdown summary, e.g. to $GITHUB_STEP_SUMMARY
--fail-on <s>     error, warning or never (default: error)
--cra <scope>     auto, product or site (default: auto)
--a11y            run eaa-kit through npx when it is not installed locally
```

Exit code 0 means nothing reached `--fail-on`, 1 means something did, and 2 is a usage error.
You need Node 22 or newer. euready has no runtime dependencies and never runs your build. The
WCAG audit runs on whatever eaa-kit finds already built (`dist/`, `out/`, `build/` and so on),
so build first.

The text report ends with a badge line for your README. It shows the share of checks that
pass:

![EU-ready](https://img.shields.io/badge/EU--ready-100%25-brightgreen)

## What it cannot tell you

- Whether a law applies to your business. Turnover, headcount, customers and how you make
  money decide that, and none of them are in the code.
- Most accessibility barriers. Automated tests catch a minority; keyboard use, screen readers
  and meaningful alt text need a person. `npx eaa-kit checklist` lists what to check by hand.
- Whether your security process works. A SECURITY.md shows that a policy exists; whether
  anybody follows it is outside what a scan can see.
- Whether an AI notice is good enough, or whether an AI is obvious enough to need none. The
  Commission reads that exception narrowly. euready accepts a visible notice, a "Chatbot"
  label or "Powered by" a named model, and leaves the final judgment to you.

The [skill's reference pages](skills/euready/references/) list what each law asks for beyond
what euready checks, with sources.

## Related tools

- [eaa-kit](https://github.com/likeBloodMoon/eaa-kit) does the WCAG audit and writes
  accessibility statements for fifteen countries. euready calls it; use it directly for
  baselines, watch mode and HTML reports.
- [ClearLabel](https://github.com/def217/clearlabel) checks live websites for AI disclosure.
  euready reads the source, so it can run before anything is deployed.

## Contributing

Bug reports with a small repository that reproduces a wrong finding are the most useful thing
you can send. See [CONTRIBUTING.md](CONTRIBUTING.md), and [ROADMAP.md](ROADMAP.md) for what
comes next. Security problems go through [SECURITY.md](SECURITY.md).

## License

MIT. See [LICENSE](LICENSE).
