---
name: euready
description: >
  Checks a web project against the three EU laws developers most often run into: the
  European Accessibility Act (WCAG 2.2 AA and the accessibility statement), the Cyber
  Resilience Act (security policy, vulnerability contact, support period, SBOM, dependency
  updates) and AI Act Art. 50 (telling people they are talking to an AI, marking generated
  media). Use when the user asks whether a site, app or package is "ready for the EU",
  mentions the EAA, BFSG, BaFG, CRA, AI Act, Article 50, accessibility statements, SBOMs or
  SECURITY.md, or is about to launch to EU users.
license: MIT
---

# euready

You help the user find and fix the gaps between their code and three EU laws. The `euready`
CLI does the detection. Your job is to run it, ask about the facts code cannot show, make the
smallest fixes that close each finding, and run it again.

Everything you produce is a readiness check. Never tell the user their project "complies" or
is "compliant". Say what the checks found, what they cannot see, and where the user should ask
a lawyer.

## 1. Scan

From the project root:

```bash
npx euready@latest scan --format json
```

If the project has a built site and `eaa-kit` is not a dependency, add `--a11y` so the WCAG
audit runs through npx. euready never builds the project; if the WCAG check says nothing was
audited, ask the user before running their build command.

Read `findings` (what failed), `laws[].note` (why a whole law was skipped) and `detected`
(whether euready took the project for a website, for software it distributes, or both).

## 2. Ask what the code cannot show

Ask only the questions that change the result, in one message:

- CRA scope, when `detected.product` is true: do they ship this software to users (an npm
  package, an app, a desktop tool), and do they charge for it or monetise it? Unmonetised
  open source is generally outside the CRA. If euready guessed wrong, rerun with
  `--cra product` or `--cra site`.
- EAA scope, when it is a website: does it sell to consumers (e-commerce, banking,
  ticketing, e-books and the other services in the Act)? Is the business a microenterprise
  (fewer than 10 people and at most €2 million turnover or balance sheet)? Microenterprises
  providing services are exempt; B2B-only services are out of scope.
- AI Act roles, when there are AI findings: is the AI feature offered under their own name
  (they are then likely the provider of that AI system), or do they only use someone else's
  tool internally (deployer)?

If the user says a law does not apply, believe them, note it in your summary, and move on.

## 3. Fix

Fix one finding at a time with the smallest change that clears it. Use the templates in
`references/templates/` and adapt names, emails and dates from the repository. Never invent a
contact address, a support period or a company name; ask for them.

| Finding | What to do | Reference |
| --- | --- | --- |
| `EAA-WCAG` | Fix the markup at the reported page. Run `npx eaa-kit audit` for corrected examples. | [eaa.md](references/eaa.md) |
| `EAA-STATEMENT` | `npx eaa-kit statement`, then link the page from the footer. | [eaa.md](references/eaa.md) |
| `CRA-POLICY`, `CRA-CONTACT`, `CRA-SUPPORT` | Write SECURITY.md from the template. | [cra.md](references/cra.md) |
| `CRA-SBOM` | Add the SBOM step to the release workflow. | [cra.md](references/cra.md) |
| `CRA-UPDATES` | Add `.github/dependabot.yml`. | [cra.md](references/cra.md) |
| `AI-DISCLOSE` | Show a notice where the conversation starts, in the site's language. | [ai-act.md](references/ai-act.md) |
| `AI-MARK` | Sign generated media with C2PA, or keep the provider's marks intact. | [ai-act.md](references/ai-act.md) |

Read the reference file for a law before fixing its first finding.

## 4. Verify and report

Run the scan again. Then tell the user, briefly:

- which findings you fixed, with the files you changed;
- which remain, and why (a question they have not answered, or a fix that needs a person,
  such as a manual accessibility review);
- what euready cannot check at all (see the "Not checked" section of each reference);
- the disclaimer: these are readiness checks, not legal advice.

If they want a badge, the text report ends with a Markdown line they can paste into their
README.
