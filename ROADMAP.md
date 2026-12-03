# Roadmap

What is planned and why. The target months are estimates, and anything here can be cut once
it turns out to be wrong; when that happens, the reasoning stays in this file. Through every
release, euready reports what it found and what it never looked at, and nothing on this list
may make a run look more complete than it was.

## Why these three laws, and why now

A small web team in the EU now answers to three laws that reach into its code, and their
dates cluster in the twelve months around this release:

| Date | What happens |
| --- | --- |
| 28 June 2025 | European Accessibility Act obligations apply to products and consumer services |
| 2 August 2026 | AI Act Art. 50 applies: chatbots must say they are AI, generated media must be marked |
| 11 September 2026 | CRA: manufacturers must report actively exploited vulnerabilities and severe incidents to ENISA's Single Reporting Platform |
| 2 December 2026 | End of the Art. 50(2) marking grace period for generative systems already on the market |
| 11 December 2027 | CRA applies in full: essential requirements, conformity, CE marking, open-source steward duties |

The Digital Omnibus on AI (Regulation (EU) 2026/1744, in force 27 July 2026) moved the
high-risk AI rules to December 2027 and August 2028. It did not move Article 50, apart from
that grace period. Plenty of developers read "the AI Act was delayed" as "everything was
delayed", which is wrong for Article 50.

ClearLabel scanned 883 EU websites in August 2026. Of the
667 it could read, 8.8% ran a chat or AI widget, and 94.9% of those showed no AI disclosure;
among independent online shops the figure was 97.0%. Only 0.4% of readable sites carried any
machine-readable AI marking. Scanners and agent skills exist for the CRA alone and for the AI
Act alone, and eaa-kit and axe-core cover accessibility, but a developer still needs three
tools to answer one question: is this repository ready for the EU?

euready answers it in one run over the source code, before anything is deployed, and hands
the fixes to the coding agent the developer already uses.

## 0.1.0: one run, three laws (December 2026)

*The first release, on npm and the GitHub Marketplace.*

- Nine checks across the three laws, each tied to an article: `EAA-WCAG`, `EAA-STATEMENT`,
  `CRA-POLICY`, `CRA-CONTACT`, `CRA-SUPPORT`, `CRA-SBOM`, `CRA-UPDATES`, `AI-DISCLOSE`,
  `AI-MARK`.
- Scope detection: website, distributed software or both (monorepo workspaces included), and
  whether an AI SDK or AI API is used. CRA checks are skipped for browser-only sites,
  following the Commission's July 2026 guidance.
- WCAG 2.2 AA through eaa-kit, never building the project.
- Text, JSON, SARIF and Markdown output; a README badge.
- A GitHub Action with a job summary and code scanning upload.
- An agent skill for Claude Code, Codex, Cursor and Copilot, with law references, templates
  and the questions code cannot answer.
- Zero runtime dependencies.

## 0.2.0: answers that stick (January 2027)

The first users will hit the same two problems: euready asks the same scope questions on every
run, and a finding they have already judged keeps coming back.

- A `euready` section in package.json (or `euready.config.json`) that records the answers:
  CRA scope, whether the EAA microenterprise or B2B exclusion applies, the AI Act role. The
  agent skill writes it after asking once. Each answer is printed in the report, so a reader
  sees what was assumed.
- Per-check ignores that require a reason, printed in every report. An accepted finding is
  listed as accepted and does not count as a pass.
- Pull request comments from the Action, showing only what the pull request made worse.
- A shields.io endpoint file, so the badge updates from CI instead of being pasted by hand.
- Python projects: the `openai`, `anthropic` and `google-genai` packages, Django and FastAPI
  templates, `pyproject.toml` for CRA scope. A large share of AI web apps are Python.

## 0.3.0: the CRA beyond the files (March 2027)

The CRA's evidence is mostly process, and some of it can be checked. By March, nine months
before full application, manufacturers will be building their technical files.

- SBOM contents: CycloneDX or SPDX, valid, and listing at least the top-level dependencies in
  package.json, which is the minimum Annex I Part II(1) asks for.
- Support period dates: parse the end date, and warn when it is in the past or less than five
  years after the release, the Art. 13(8) default.
- A reporting runbook template for Art. 14: early warning within 24 hours of becoming aware of
  an actively exploited vulnerability, a notification within 72 hours, and a final report,
  sent through ENISA's Single Reporting Platform. The skill asks who is on call for it.
- The Commission's open-source questions in the skill: is the project monetised (a price,
  paid support tied to it, personal data used for more than security), and is the publisher a
  steward. Unmonetised open source is generally outside the CRA.
- A pointer to the important and critical product classes (Annexes III and IV), which change
  the conformity route. Deciding the class stays with the manufacturer.

## 0.4.0: more of Article 50 (Q2 2027)

- Art. 50(4) for deployers: find pipelines that publish AI-written text (generated posts,
  MDX written by a model, CMS writes) and ask whether a person reviews it before it goes out.
  Without that review, text on matters of public interest must be labelled.
- Art. 50(3): emotion recognition and biometric categorisation SDKs, which need their own
  notice.
- The EU's labelling icons in the disclosure templates.
- Disclosure placement: with eaa-kit's browser mode, check that the notice is visible when
  the chat opens. 0.1 only checks that the text exists somewhere in the source.
- Text marking, once the Code of Practice signatories settle on a format.

## 1.0.0: findings people can rely on

1.0 is the release where a rule id, the JSON report and the Action inputs stop changing
under semver, and where the claim that a check works is backed by something anyone can run.

- A nightly run over popular public starters (AI chat templates, Astro and Next.js starters,
  npm CLIs), with the expected result for each recorded, so a regression in a check shows up
  as a diff.
- Every rule text and citation reviewed by an EU lawyer, and the review recorded in
  `docs/citations.md` the way eaa-kit records its statement citations.
- Reports in German, French, Spanish, Italian and Hungarian.
- A public dataset: euready run over a few hundred public repositories, published with the
  method, so the base rate is measured instead of guessed.

## Not planned

- A verdict on whether a law applies. That depends on turnover, headcount, customers and
  money, which are not in the code, so euready asks the questions and leaves the answer to
  the user.
- Auto-fixing in the CLI. Fixes need judgment about the project (which contact address, what
  support period, where the notice goes), which is what the agent skill is for.
- Crawling live sites for AI disclosure. ClearLabel does that.

## Sources

- AI Act Art. 50 and its application date: https://ai-act-service-desk.ec.europa.eu/en/ai-act/article-50 and https://digital-strategy.ec.europa.eu/en/faqs/transparency-obligations-under-article-50-ai-act
- Digital Omnibus on AI, Art. 50(2) transition: https://artificialintelligenceact.eu/ai-act-explorer/digital-omnibus/
- Code of Practice on transparency of AI-generated content, 10 June 2026: https://digital-strategy.ec.europa.eu/en/news/commission-publishes-code-practice-marking-and-labelling-ai-generated-content
- CRA, Regulation (EU) 2024/2847: https://eur-lex.europa.eu/eli/reg/2024/2847/oj
- Commission CRA guidance, 27 July 2026: https://digital-strategy.ec.europa.eu/en/library/commission-publishes-new-guidance-support-timely-cyber-resilience-act-implementation
- CRA reporting: https://digital-strategy.ec.europa.eu/en/policies/cra-reporting
- European Accessibility Act, Directive (EU) 2019/882: https://eur-lex.europa.eu/eli/dir/2019/882/oj
- ClearLabel study of 883 EU sites, August 2026: https://github.com/def217/clearlabel
