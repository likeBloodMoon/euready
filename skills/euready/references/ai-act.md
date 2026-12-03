# AI Act, Article 50

Regulation (EU) 2024/1689. Article 50 has applied since 2 August 2026. The Digital Omnibus on
AI (Regulation (EU) 2026/1744) delayed the high-risk rules but not Article 50. Its only change
here was a grace period for the machine-readable marking in Art. 50(2), for generative systems
already on the market before 2 August 2026, and that ended on 2 December 2026.

## Who it covers

The obligations depend on the role:

- A provider develops an AI system, or has it developed, and offers it under its own name or
  trademark. A company that puts a chatbot or image generator on its own site under its own
  brand is likely the provider of that system, even when the model underneath comes from
  OpenAI, Anthropic or Google.
- A deployer uses an AI system under its own authority in a professional context.

Open-source AI systems are not exempt from Article 50.

## What euready checks

`AI-DISCLOSE`, Art. 50(1). Providers must design systems that interact directly with people so
that those people are told they are dealing with an AI, from the first interaction, unless it
is obvious to a reasonably well-informed, observant person. The Commission's guidelines say
the "obvious" exception is read narrowly. euready looks for a chat interface (AI SDK hooks
such as `useChat`, chat widgets, or a chat completion in a request handler). If it finds one,
it looks for a disclosure in what users can see: components, pages and locale files. Text in
plain `.ts` or `.js` files is ignored, and so is anything phrased like a system prompt. A
visible "Chatbot" label or "Powered by <model>" counts; whether that is enough for this
product is a judgment to make with the user.

`AI-MARK`, Art. 50(2). Providers of systems that generate synthetic audio, images, video or
text must mark the output in a machine-readable way that can be detected. euready looks for
image, speech and video generation calls, then for C2PA or IPTC marking in the project (the
`@contentauth/c2pa-*` packages, `sign-ai-media`, `exiftool-vendored`, or the string
`trainedAlgorithmicMedia`).

Both checks can be wrong. If the user has a disclosure euready cannot see (from a CMS, say),
or has decided it is obvious, they can put the comment `euready:ai-disclosure` next to the
reason in the code. `euready:ai-marking` does the same for marking.

## Fixing

`AI-DISCLOSE`: show the notice where the conversation starts, in the language of the site,
for example as the chat's empty state or a line above the input. Use the strings in
`templates/ai-disclosure.md`. A notice only in the terms of service is not enough. Keep it
visible to screen readers.

`AI-MARK`: in order of preference:

1. Sign generated files with a C2PA manifest whose digital source type is
   `http://cv.iptc.org/newscodes/digitalsourcetype/trainedAlgorithmicMedia`. The Content
   Authenticity Initiative's `@contentauth/c2pa-node` does this (Node 22+). `sign-ai-media`
   wraps it for the common case.
2. If the provider already marks its output, keep those marks. Resizing or re-encoding (sharp,
   Next.js image optimisation, a CDN) strips metadata and breaks C2PA signatures. Sign again
   after processing.
3. As a minimum, write IPTC `DigitalSourceType` into the file's XMP, for example with
   `exiftool -XMP-iptcExt:DigitalSourceType="http://cv.iptc.org/newscodes/digitalsourcetype/trainedAlgorithmicMedia" out.png`.
   The final Code of Practice expects metadata to be signed and time-stamped, so plain IPTC
   alone is likely not enough.

Do not hand-write C2PA signing code from memory. Read the library's current README first.

## Not checked

- Marking of generated text (Art. 50(2) covers text too; there is no common format yet).
- Art. 50(3): telling people about emotion recognition or biometric categorisation.
- Art. 50(4): deployers labelling deepfakes, and AI-generated text published to inform the
  public on matters of public interest, unless a person reviewed it and holds editorial
  responsibility. The EU has published icons for this labelling.
- Anything about high-risk AI systems or general-purpose AI models.

## Sources

- Regulation (EU) 2024/1689, Art. 50: https://ai-act-service-desk.ec.europa.eu/en/ai-act/article-50
- Commission guidelines on Article 50: https://digital-strategy.ec.europa.eu/policies/guidelines-transparency-ai-generated-content
- Commission FAQ on Article 50: https://digital-strategy.ec.europa.eu/en/faqs/transparency-obligations-under-article-50-ai-act
- Code of Practice on transparency of AI-generated content (final, 10 June 2026): https://digital-strategy.ec.europa.eu/en/policies/code-practice-ai-generated-content
- IPTC guidance on digital source type: https://iptc.org/news/iptc-publishes-metadata-guidance-for-ai-generated-synthetic-media/
- C2PA Node.js library: https://opensource.contentauthenticity.org/docs/node-landing
