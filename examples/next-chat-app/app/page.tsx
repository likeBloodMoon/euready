'use client';
import { useChat } from '@ai-sdk/react';

export default function Page() {
  const { messages, sendMessage } = useChat();
  return (
    <main>
      {messages.map((m) => <p key={m.id}>{m.parts.map((p) => (p.type === 'text' ? p.text : '')).join('')}</p>)}
      <form onSubmit={(e) => { e.preventDefault(); sendMessage({ text: new FormData(e.currentTarget).get('q') as string }); }}>
        <input name="q" aria-label="Your question" />
      </form>
    </main>
  );
}
