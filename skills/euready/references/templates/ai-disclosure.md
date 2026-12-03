# AI disclosure strings

Show one of these where the conversation starts: the chat's empty state, or a line above the
input that stays visible. Pick the language of the page. Adjust the wording to the product,
but keep the fact that it is an AI and that it can be wrong.

| Language | Notice |
| --- | --- |
| English | You are chatting with an AI assistant. Its answers can be wrong. |
| German | Sie chatten mit einem KI-Assistenten. Seine Antworten können falsch sein. |
| French | Vous discutez avec un assistant IA. Ses réponses peuvent être erronées. |
| Spanish | Estás hablando con un asistente de IA. Sus respuestas pueden contener errores. |
| Italian | Stai parlando con un assistente IA. Le sue risposte possono essere errate. |
| Dutch | Je chat met een AI-assistent. De antwoorden kunnen onjuist zijn. |
| Polish | Rozmawiasz z asystentem opartym na sztucznej inteligencji. Odpowiedzi mogą zawierać błędy. |
| Portuguese | Está a conversar com um assistente de inteligência artificial. As respostas podem conter erros. |
| Hungarian | Egy mesterséges intelligencia alapú asszisztenssel beszélgetsz. A válaszai tévesek is lehetnek. |
| Croatian | Razgovarate s asistentom temeljenim na umjetnoj inteligenciji. Odgovori mogu biti netočni. |

Have a native speaker check any language you ship.

## React example

```tsx
export function AiNotice() {
  return (
    <p role="note" className="ai-notice">
      You are chatting with an AI assistant. Its answers can be wrong.
    </p>
  );
}
```

Render it at the top of the message list, so it is the first thing a screen reader announces
in the conversation, and keep it there after the first message.

## When the notice lives somewhere euready cannot see

If the text comes from a CMS or a translation service, leave a comment next to the component
that renders it, so the scanner and the next developer both know:

```tsx
{/* euready:ai-disclosure: the notice text comes from the CMS entry "chat.notice" */}
```
