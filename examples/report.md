## euready: 0% EU-ready

| Law | Result |
| --- | --- |
| European Accessibility Act | 0/1 checks pass |
| Cyber Resilience Act | Skipped. Looks like a website or private app, not software you distribute. Browser-only sites are generally outside the CRA. Use --cra product if you do ship it. |
| AI Act, Art. 50 | 0/2 checks pass |

| | Check | Where | Finding | Fix |
| --- | --- | --- | --- | --- |
| ⚠️ | EAA-STATEMENT |  | No page or link named like an accessibility statement (accessibility, barrierefreiheit, accessibilite, …). | Publish a page that says how the service meets the accessibility requirements. `npx eaa-kit statement` writes one for fifteen countries. (Directive (EU) 2019/882, Art. 13(2) and Annex V) |
| ❌ | AI-DISCLOSE | app/page.tsx:2 | Chat with an AI system in app/page.tsx, and no text anywhere tells the user it is an AI. Required unless that is obvious to an ordinary user, which is read narrowly. | Show a clear notice at the start of the conversation, e.g. "You are chatting with an AI assistant." (Regulation (EU) 2024/1689, Art. 50(1)) |
| ❌ | AI-MARK | lib/avatar.ts:4 | Generates media in lib/avatar.ts, and nothing in the project writes C2PA or IPTC marks. Some providers mark their output, but resizing or re-encoding usually strips it. | Embed a C2PA manifest or IPTC DigitalSourceType "trainedAlgorithmicMedia" in generated files, and keep it through any resizing. (Regulation (EU) 2024/1689, Art. 50(2)) |

_Readiness checks, not legal advice. A clean run means these checks found nothing, not that the project complies._
