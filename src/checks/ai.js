// @ts-check
import { sourceFiles, lineOf } from '../project.js';
/** @typedef {import('../project.js').Project} Project */
/** @typedef {import('../project.js').SourceFile} SourceFile */
/** @typedef {import('../scan.js').Result} Result */

const AI_PACKAGES = [
  'openai', '@anthropic-ai/sdk', 'ai', '@ai-sdk/[\\w-]+', '@google/genai', '@google/generative-ai',
  '@mistralai/mistralai', 'groq-sdk', 'cohere-ai', 'replicate', 'ollama', '@huggingface/inference',
  'langchain', '@langchain/[\\w-]+', 'together-ai', '@fal-ai/client', '@fal-ai/serverless-client',
  'elevenlabs', '@elevenlabs/elevenlabs-js', '@assistant-ui/react', '@copilotkit/[\\w-]+',
  '@chatscope/chat-ui-kit-react', 'deep-chat-react', '@nlux/react', '@openrouter/ai-sdk-provider',
];
const AI_IMPORT = new RegExp(`(?:from\\s*|require\\(\\s*|import\\(\\s*|import\\s+)['"](?:${AI_PACKAGES.join('|')})(?:/[\\w./-]*)?['"]`);
// Plenty of apps skip the SDK and call the HTTP API with fetch.
const AI_HOST = /https:\/\/(?:api\.openai\.com|api\.anthropic\.com|api\.replicate\.com|generativelanguage\.googleapis\.com|api\.mistral\.ai|api\.groq\.com|api\.together\.(?:xyz|ai)|(?:queue\.)?fal\.run|api\.elevenlabs\.io|openrouter\.ai\/api|api\.cohere\.(?:ai|com)|api\.deepseek\.com|api\.x\.ai|api\.perplexity\.ai|api\.stability\.ai|api\.bfl\.(?:ml|ai)|api\.ideogram\.ai|router\.huggingface\.co|api-inference\.huggingface\.co)\b/;
// Code in Markdown is documentation, not a feature of the app.
const CODE_FILE = /\.(?:[cm]?[jt]sx?|vue|svelte|astro)$/;

// Signs that a person talks to the system: chat hooks and widgets, or a chat call in a request handler.
const CHAT_UI = /\b(?:useChat|useAssistant|useCompletion|toDataStreamResponse|toUIMessageStreamResponse|toTextStreamResponse|streamUI|AssistantRuntimeProvider|CopilotChat|CopilotPopup|CopilotSidebar|MainContainer|DeepChat|AiChat)\b/;
const CHAT_CALL = /\b(?:chat\.completions\.create|responses\.create|messages\.(?:create|stream)|streamText|generateContentStream)\b|\/v1\/(?:chat\/completions|messages|responses)\b/;
const UI_FILE = /\.(?:[jt]sx|vue|svelte|astro|html?|mdx?)$/;
const ROUTE_FILE = /(?:^|\/)(?:app\/(?:.*\/)?route|pages\/api\/|api\/|server\/api\/|routes\/(?:.*\/)?\+server|functions\/)/;

const MODELS = 'GPT|ChatGPT|OpenAI|Claude|Anthropic|Gemini|Llama|Mistral|DeepSeek|Grok|Qwen|Together AI|LLMs?|language models?';
// shortcut: covers the EU languages we can read with confidence; add a language when a user reports a miss.
const DISCLOSURE = new RegExp([
  'euready:ai-disclosure',
  '\\b(?:AI|A\\.I\\.)[- ](?:assistant|chatbot|bot|agent|generated|powered|answer)',
  '(?:generated|written|created|powered|answered|produced) (?:by|with|using) (?:an? )?(?:AI|artificial intelligence|language model)',
  '(?:talking|chatting|speaking|interacting) (?:to|with) (?:an? )?(?:AI|bot|chatbot|virtual assistant)',
  "\\bI(?:'|’| a)m an? (?:AI|bot|virtual assistant)\\b",
  'artificial intelligence',
  // "Chatbot" or "the bot" as text on the page, not as a component or variable name.
  '>[^<>{}]*\\b(?:chat ?bot|bot)\\b[^<>{}]*<',
  // "Powered by <a>Llama</a> and Together AI": the model name can sit inside a link.
  `powered by[^\\n]{0,120}?\\b(?:${MODELS})\\b`,
  'KI-(?:Assistent|Chatbot|Bot|generiert|gestützt)', 'künstliche[rn]? Intelligenz', '(?:von|mit|durch) (?:einer )?KI ',
  'assistant (?:IA|virtuel)', 'intelligence artificielle', 'générée? par (?:l.|une )?IA',
  'inteligencia artificial', 'asistente (?:de IA|virtual)', 'intelligenza artificiale', 'assistente (?:IA|virtuale)',
  'inteligência artificial', 'kunstmatige intelligentie', 'AI-assistent', 'sztuczn\\w+ inteligencj\\w+',
  'mesterséges intelligencia', '(?:MI|AI)-asszisztens', 'umjetn\\w+ inteligencij\\w+', 'veštačk\\w+ inteligencij\\w+',
].join('|'), 'gi');
// "You are a friendly, helpful AI assistant" is a system prompt talking to the model, not to the user.
// The article is required: "You are chatting with an AI" is a disclosure, "You are an AI" in a prompt is not.
const SYSTEM_PROMPT = /\b(?:you are|act as|pretend to be|du bist|sie sind|tu es|vous êtes|eres|sei)\s+(?:an?|the|ein\w*|un\w*)\s+(?:[\w-]+,?\s+){0,4}$/i;

const MEDIA_CALL = /\b(?:images\.(?:generate|edit)|experimental_generateImage|generateImage|experimental_generateSpeech|generateSpeech|audio\.speech\.create|textToSpeech\.convert)\b|\/v1\/(?:images\/(?:generations|edits)|audio\/speech|text-to-speech)\b|['"](?:gpt-image-[\w.-]+|dall-e-[23]|imagen-[\w.-]+|tts-1(?:-hd)?|gpt-4o-mini-tts|sora-[\w.-]+|veo-[\w.-]+|black-forest-labs\/[\w.-]+|fal-ai\/[\w./-]+|stability-ai\/[\w.-]+)['"]|api\.(?:stability\.ai|bfl\.(?:ml|ai)|ideogram\.ai)/;
const MARKING_PACKAGES = ['@contentauth/c2pa-node', '@contentauth/c2pa-web', 'c2pa-node', 'c2pa-wasm', 'sign-ai-media', 'exiftool-vendored'];
const MARKING_TEXT = /euready:ai-marking|trainedAlgorithmicMedia|digitalsourcetype|\bc2pa\b/i;

/**
 * First disclosure in the text that is not part of a system prompt.
 * @param {string} text
 */
function findDisclosure(text) {
  for (const m of text.matchAll(DISCLOSURE)) {
    if (!SYSTEM_PROMPT.test(text.slice(Math.max(0, m.index - 80), m.index))) {
      return text.slice(0, m.index).split('\n').length;
    }
  }
  return undefined;
}

/**
 * AI Act Art. 50(1) and 50(2), for code that builds an AI feature into a product.
 * @param {Project} project
 * @returns {Result[]}
 */
export function checkAi(project) {
  const sources = sourceFiles(project);
  const aiFiles = sources.filter((f) => CODE_FILE.test(f.path) && (AI_IMPORT.test(f.text) || AI_HOST.test(f.text)));
  if (!aiFiles.length) return [{ id: 'AI', status: 'skip', message: 'No AI SDK imports or AI API calls found.' }];

  // Only what a user can see counts: UI components, pages and locale files. Plain .ts/.js is left
  // out because that is where system prompts live.
  /** @type {SourceFile[]} */
  const copy = [
    ...sources.filter((f) => UI_FILE.test(f.path) || /(?:^|\/)(?:locales?|messages|i18n|lang|translations|strings)\//.test(f.path)),
    ...project.files
      .filter((f) => /(?:^|\/)(?:locales?|messages|i18n|lang|translations|strings)\/.+\.json$/.test(f))
      .map((path) => ({ path, text: project.read(path) ?? '' })),
  ];

  /** @type {Result[]} */
  const results = [];

  // Prefer the component the user sees, since that is where the notice goes.
  const code = sources.filter((f) => CODE_FILE.test(f.path));
  const chat =
    code.find((f) => UI_FILE.test(f.path) && CHAT_UI.test(f.text)) ??
    code.find((f) => CHAT_UI.test(f.text) || (ROUTE_FILE.test(f.path) && aiFiles.includes(f) && CHAT_CALL.test(f.text)));
  if (!chat) {
    results.push({ id: 'AI-DISCLOSE', status: 'skip', message: 'AI is used, but no chat interface was found. Art. 50(1) covers systems people interact with directly.' });
  } else {
    let disclosed;
    for (const f of copy) {
      const line = findDisclosure(f.text);
      if (line) {
        disclosed = { path: f.path, line };
        break;
      }
    }
    results.push(disclosed
      ? { id: 'AI-DISCLOSE', status: 'pass', message: `AI disclosure text found in ${disclosed.path}.`, file: disclosed.path, line: disclosed.line }
      : {
          id: 'AI-DISCLOSE', status: 'fail', severity: 'error',
          message: `Chat with an AI system in ${chat.path}, and no text anywhere tells the user it is an AI. Required unless that is obvious to an ordinary user, which is read narrowly.`,
          file: chat.path, line: lineOf(chat.text, CHAT_UI.test(chat.text) ? CHAT_UI : CHAT_CALL),
        });
  }

  const media = aiFiles.find((f) => MEDIA_CALL.test(f.text));
  if (!media) {
    results.push({ id: 'AI-MARK', status: 'skip', message: 'No image, audio or video generation found.' });
  } else {
    const marked = MARKING_PACKAGES.some((p) => project.deps.has(p)) || code.some((f) => MARKING_TEXT.test(f.text));
    results.push(marked
      ? { id: 'AI-MARK', status: 'pass', message: 'C2PA or IPTC marking found.' }
      : {
          id: 'AI-MARK', status: 'fail', severity: 'error',
          message: `Generates media in ${media.path}, and nothing in the project writes C2PA or IPTC marks. Some providers mark their output, but resizing or re-encoding usually strips it.`,
          file: media.path, line: lineOf(media.text, MEDIA_CALL),
        });
  }

  return results;
}
