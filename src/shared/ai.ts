/**
 * Local AI — calls Anthropic Claude API directly from the extension.
 * No backend server needed.
 */
import { ANTHROPIC_API_KEY, ANTHROPIC_MODEL } from '../../config';

export async function callClaude(prompt: string, maxTokens: number = 4000): Promise<string> {
  if (!ANTHROPIC_API_KEY || ANTHROPIC_API_KEY.startsWith('YOUR_')) {
    throw new Error('Anthropic API key not configured. Edit config.ts and rebuild.');
  }

  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': ANTHROPIC_API_KEY,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true',
    },
    body: JSON.stringify({
      model: ANTHROPIC_MODEL,
      max_tokens: maxTokens,
      messages: [{ role: 'user', content: prompt }],
    }),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.error?.message || `Claude API error: ${response.status}`);
  }

  const data = await response.json();
  return data.content?.map((b: any) => b.text || '').join('') || '';
}
