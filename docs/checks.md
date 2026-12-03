# Checks

Each check has an id that stays the same across releases. Reports, SARIF and the agent skill
all use it. A check passes, fails with an error or a warning, or is skipped with a reason.

Errors are findings where the law's text plainly asks for the missing thing. Warnings are
findings where the missing thing is the usual way to meet a duty, but not the only one.

The score in the report and the badge is the share of checks that ran and passed. Skipped
checks do not count either way.

## European Accessibility Act

Runs when euready takes the project for a website: a site framework (Next.js, Astro, Nuxt,
SvelteKit, Remix, Gatsby, Docusaurus, VitePress and others), a static site generator
(Eleventy, Hugo, Jekyll, Metalsmith, Hexo, VuePress), or an `index.html` in the root,
`public/` or `src/`. In an Electron, Tauri, React Native or Capacitor app, an `index.html` or
`react-router` is the app's own UI, so it does not count.

### EAA-WCAG

eaa-kit audits the built HTML against WCAG 2.2 AA with axe-core. euready reports one finding
per failing rule, with the first page it failed on. Critical and serious impacts are errors,
moderate and minor ones warnings.

eaa-kit runs if it is installed in the project (or in a parent `node_modules`, for
monorepos), or through npx with `--a11y`. euready passes `--no-build`, so it audits only what
is already built; if nothing is, the check is skipped and says so.

### EAA-STATEMENT

Passes when a page file or folder (`src/pages/accessibility.astro`, `app/barrierefreiheit/`),
or a link to a URL path in the source (`href="/accessibility"`), is named like an accessibility
statement in an EU language: `accessibility`, `accessibility-statement`, `barrierefreiheit`,
`erklaerung-zur-barrierefreiheit`, `accessibilite`, `declaration-accessibilite`,
`accesibilidad`, `accessibilita`, `acessibilidade`, `toegankelijkheid`, `dostepnosc`,
`deklaracja-dostepnosci`, `tillganglighet`, `tilgaengelighed`, `saavutettavuus`,
`pristupnost`, `akadalymentesseg`, `pristupacnost` and a few variants. Accents are ignored, so
`/erklärung-zur-barrierefreiheit` counts. A bare word does not: `'accessibility'` is also the
name of an operating system permission and an ARIA setting.

If your statement lives somewhere else (on another domain, or in a CMS with a different
slug), link to it from a component with one of those words in the URL, or ignore the warning.

## Cyber Resilience Act

Runs when euready takes the project for software you distribute (see the README for how it
decides), or with `--cra product`.

### CRA-POLICY

Passes when `SECURITY.md` exists in the root, `.github/` or `docs/`. GitHub's starter
template, with its "Use this section to tell people" placeholders, fails.

### CRA-CONTACT

Passes when that file contains an email address, a link, or GitHub's private reporting
("Report a vulnerability", `/security/advisories`). Only runs when CRA-POLICY passed.

### CRA-SUPPORT

Passes when SECURITY.md or README.md mentions a support period, supported versions, an end of
life or an end of support.

### CRA-SBOM

Passes when the repository has an SBOM file (`sbom.json`, `bom.json`, `*.cdx.json`,
`*.spdx.json` and similar), or a workflow in `.github/workflows/` runs CycloneDX, syft,
`npm sbom` or an SPDX export. `SPDX-License-Identifier` headers are license tags and do not
count.

### CRA-UPDATES

Passes when there is a `.github/dependabot.yml`, a Renovate config file, or a `renovate` key
in package.json.

## AI Act, Article 50

Runs when a source file imports an AI SDK: `openai`, `@anthropic-ai/sdk`, `ai`,
`@ai-sdk/*`, `@google/genai`, `@google/generative-ai`, `@mistralai/mistralai`, `groq-sdk`,
`cohere-ai`, `replicate`, `ollama`, `@huggingface/inference`, `langchain`, `@langchain/*`,
`together-ai`, `@fal-ai/client`, ElevenLabs, OpenRouter, or a chat UI kit
(`@assistant-ui/react`, `@copilotkit/*`, `@chatscope/chat-ui-kit-react`, `deep-chat-react`,
`@nlux/react`). Code that calls an AI API over HTTP counts too: OpenAI, Anthropic, Replicate,
Google Gemini, Mistral, Groq, Together, fal, ElevenLabs, OpenRouter, Cohere, DeepSeek, xAI,
Perplexity, Stability, Black Forest Labs, Ideogram and Hugging Face. Tests, fixtures, examples,
repository docs, code blocks in Markdown, and code samples kept for a docs page (files or
folders named like `code-examples.ts`, `snippets/` or `samples/`) are ignored.

### AI-DISCLOSE

Looks for a chat: AI SDK hooks (`useChat`, `useAssistant`, `useCompletion`), streamed chat
responses, chat widgets, or a chat completion call inside a request handler (`app/**/route`,
`pages/api/`, `server/api/`, `functions/`), including a `fetch` to a chat completions or
messages endpoint. AI used only in the background, such as a script that summarises
documents, does not count.

If there is a chat, it looks for a disclosure in what users see: `.tsx`, `.jsx`, `.vue`,
`.svelte`, `.astro`, `.html` and `.md(x)` files, and JSON or source files under `locales/`,
`messages/`, `i18n/`, `lang/`, `translations/` or `strings/`. Plain `.ts` and `.js` files are
left out, and so is any phrase that reads like a system prompt ("You are a friendly, helpful
AI assistant"), even inside a component. What counts:

- a sentence saying it is an AI: "You are chatting with an AI assistant", "AI-generated",
  "I'm an AI", "artificial intelligence";
- "Chatbot" or "bot" as text on the page, such as a "Support Chatbot" heading (a
  `<Chatbot />` component name does not count);
- "Powered by" followed by a model or provider: "Powered by Llama", "Powered by Gemini";
- `euready:ai-disclosure` (see below).

It recognises phrasings in English, German, French, Spanish, Italian, Portuguese, Dutch, Polish,
Hungarian, Croatian and Serbian; every notice in the
[template](../skills/euready/references/templates/ai-disclosure.md) is tested.

### AI-MARK

Looks for image, speech and video generation: `images.generate`, `images.edit`,
`generateImage`, `generateSpeech`, `audio.speech.create`, ElevenLabs text to speech, and model
names such as `gpt-image-*`, `dall-e-*`, `imagen-*`, `tts-1`, `sora-*`, `veo-*` and fal or
Replicate image models. If it finds one, it passes when the project depends on a C2PA or
metadata library (`@contentauth/c2pa-node`, `@contentauth/c2pa-web`, `c2pa-node`,
`sign-ai-media`, `exiftool-vendored`) or the source mentions C2PA or
`trainedAlgorithmicMedia`.

A Replicate model called by its version hash does not say what it makes, so image generation
done that way is missed. Add `euready:ai-marking` once the output is marked, or open an issue
with the model you use.

## False positives

These checks read code, and code does not say everything. When you have looked at a finding
and decided it is wrong, write down why where the next developer will see it:

```tsx
{/* euready:ai-disclosure: the notice comes from the CMS entry "chat.notice" */}
```

`euready:ai-disclosure` in any UI file passes AI-DISCLOSE, and `euready:ai-marking` anywhere
in the source passes AI-MARK. For the CRA, `--cra site` tells euready the project is not
distributed software. There is no general ignore list yet; it is on the
[roadmap](../ROADMAP.md).

Please also open an issue with a small reproduction, so the check can get better.
