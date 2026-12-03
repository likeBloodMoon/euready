import { streamText, convertToModelMessages } from 'ai';
import { openai } from '@ai-sdk/openai';

export async function POST(req: Request) {
  const { messages } = await req.json();
  const result = streamText({ model: openai('gpt-6.1-terra'), messages: convertToModelMessages(messages) });
  return result.toUIMessageStreamResponse();
}
