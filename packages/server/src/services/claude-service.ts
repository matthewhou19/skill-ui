import Anthropic from '@anthropic-ai/sdk';
import fs from 'fs';
import path from 'path';
import os from 'os';

const MODEL = 'claude-sonnet-4-5-20250929';

let client: Anthropic | null = null;

interface ClaudeCredentials {
  claudeAiOauth?: {
    accessToken: string;
    refreshToken: string;
    expiresAt: number;
  };
}

/**
 * Read the API key from (in priority order):
 * 1. ANTHROPIC_API_KEY environment variable
 * 2. Claude Code's OAuth token from ~/.claude/.credentials.json
 */
function getApiKey(): string {
  // 1. Environment variable
  if (process.env.ANTHROPIC_API_KEY) {
    return process.env.ANTHROPIC_API_KEY;
  }

  // 2. Claude Code credentials file
  const credPath = path.join(os.homedir(), '.claude', '.credentials.json');
  try {
    const raw = fs.readFileSync(credPath, 'utf-8');
    const creds: ClaudeCredentials = JSON.parse(raw);
    if (creds.claudeAiOauth?.accessToken) {
      return creds.claudeAiOauth.accessToken;
    }
  } catch {
    // file doesn't exist or can't be parsed
  }

  throw new Error(
    'No API key found. Either set ANTHROPIC_API_KEY in .env, or run "claude setup-token" to configure Claude Code authentication.'
  );
}

function getClient(): Anthropic {
  // Re-read credentials each time in case the token was refreshed
  const apiKey = getApiKey();
  if (!client) {
    client = new Anthropic({ apiKey });
  } else {
    // Update the key in case it changed (token refresh)
    client = new Anthropic({ apiKey });
  }
  return client;
}

/** Send a prompt to Claude and return the text response */
export async function askClaude(prompt: string): Promise<string> {
  const anthropic = getClient();
  const message = await anthropic.messages.create({
    model: MODEL,
    max_tokens: 4096,
    messages: [{ role: 'user', content: prompt }],
  });

  const block = message.content.find((b) => b.type === 'text');
  return block ? block.text : '';
}

/**
 * Send a prompt to Claude with web search enabled.
 * Used for discovering skills from the internet.
 */
export async function askClaudeWithSearch(prompt: string): Promise<string> {
  const anthropic = getClient();
  const message = await anthropic.messages.create({
    model: MODEL,
    max_tokens: 8192,
    tools: [{ type: 'web_search_20250305', name: 'web_search', max_uses: 10 }],
    messages: [{ role: 'user', content: prompt }],
  });

  // Extract all text blocks from the response (web search returns multiple content blocks)
  const texts = message.content
    .filter((b): b is Anthropic.TextBlock => b.type === 'text')
    .map((b) => b.text);
  return texts.join('\n');
}

/**
 * Send a prompt and parse JSON from the response.
 * Strips markdown code fences if present.
 */
export async function askClaudeJSON<T>(
  prompt: string,
  useSearch = false
): Promise<T> {
  const raw = useSearch
    ? await askClaudeWithSearch(prompt)
    : await askClaude(prompt);

  let text = raw.trim();

  // Strip markdown code fence if present
  const jsonMatch = text.match(/```(?:json)?\s*\n([\s\S]*?)\n```/);
  if (jsonMatch) {
    text = jsonMatch[1].trim();
  }

  // Try to find JSON array or object if there's surrounding text
  if (!text.startsWith('[') && !text.startsWith('{')) {
    const arrayMatch = text.match(/(\[[\s\S]*\])/);
    const objMatch = text.match(/(\{[\s\S]*\})/);
    if (arrayMatch) text = arrayMatch[1];
    else if (objMatch) text = objMatch[1];
  }

  try {
    return JSON.parse(text) as T;
  } catch {
    throw new Error(
      `Failed to parse Claude JSON response. Raw output (first 500 chars): ${raw.slice(0, 500)}`
    );
  }
}
