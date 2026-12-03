import OpenAI from 'openai';

export async function makeAvatar(prompt: string) {
  const res = await new OpenAI().images.generate({ model: 'gpt-image-2', prompt, size: '1024x1024' });
  return res.data?.[0]?.b64_json;
}
