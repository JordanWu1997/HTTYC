/**
 * HTTYC Optional OpenAI-Compatible LLM Client
 * Connects standalone HTTYC Playground / future Linux Desktop Pet to Purrfolio's optional
 * read-only /v1/* gateway (disabled by default on Purrfolio) OR any OpenAI-compatible endpoint
 * (Ollama, llama.cpp, vLLM, LM Studio).
 */

export type ChatContentPart =
  | { type: 'text'; text: string }
  | { type: 'image_url'; image_url: { url: string } };

export interface OpenAiChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string | ChatContentPart[];
}

export interface HttycLlmClientOptions {
  baseUrl: string;
  apiKey?: string;
  model?: string;
  fetchImpl?: typeof fetch;
}

export interface OpenAiModelItem {
  id: string;
  object?: string;
  owned_by?: string;
}

function normalizeBase(url: string): string {
  return String(url || '').trim().replace(/\/+$/, '');
}

function buildHeaders(apiKey?: string): Record<string, string> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  const key = String(apiKey || '').trim();
  if (key) headers['Authorization'] = `Bearer ${key}`;
  return headers;
}

/**
 * Parse a single SSE `data:` line from an OpenAI `/v1/chat/completions` stream.
 * Returns `{ done: true }` for `[DONE]`, `{ delta }` for content chunks, or `null` to skip.
 */
export function parseOpenAiSseLine(line: string): { done?: boolean; delta?: string } | null {
  const trimmed = line.trim();
  if (!trimmed.startsWith('data:')) return null;
  const payload = trimmed.slice(5).trim();
  if (!payload) return null;
  if (payload === '[DONE]') return { done: true };
  try {
    const json = JSON.parse(payload);
    const delta = json?.choices?.[0]?.delta?.content;
    if (typeof delta === 'string') return { delta };
    return null;
  } catch {
    return null;
  }
}

export class HttycLlmClient {
  private baseUrl: string;
  private apiKey: string;
  private model: string;
  private fetchImpl: typeof fetch;

  constructor(opts: HttycLlmClientOptions) {
    this.baseUrl = normalizeBase(opts.baseUrl);
    this.apiKey = String(opts.apiKey || '').trim();
    this.model = String(opts.model || 'httyc-core').trim();
    this.fetchImpl = opts.fetchImpl || globalThis.fetch.bind(globalThis);
  }

  async listModels(): Promise<OpenAiModelItem[]> {
    const res = await this.fetchImpl(`${this.baseUrl}/models`, {
      method: 'GET',
      headers: buildHeaders(this.apiKey),
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}: ${await res.text().catch(() => res.statusText)}`);
    }
    const data = await res.json();
    return Array.isArray(data?.data) ? data.data : [];
  }

  async chat(
    messages: OpenAiChatMessage[],
    opts?: { model?: string; temperature?: number; maxTokens?: number; signal?: AbortSignal }
  ): Promise<string> {
    const res = await this.fetchImpl(`${this.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: buildHeaders(this.apiKey),
      signal: opts?.signal,
      body: JSON.stringify({
        model: opts?.model || this.model,
        messages,
        stream: false,
        ...(typeof opts?.temperature === 'number' ? { temperature: opts.temperature } : {}),
        ...(typeof opts?.maxTokens === 'number' ? { max_tokens: opts.maxTokens } : {}),
      }),
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}: ${await res.text().catch(() => res.statusText)}`);
    }
    const data = await res.json();
    return String(data?.choices?.[0]?.message?.content ?? '');
  }

  async streamChat(
    messages: OpenAiChatMessage[],
    onToken: (delta: string) => void,
    opts?: { model?: string; temperature?: number; maxTokens?: number; signal?: AbortSignal }
  ): Promise<string> {
    const res = await this.fetchImpl(`${this.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: buildHeaders(this.apiKey),
      signal: opts?.signal,
      body: JSON.stringify({
        model: opts?.model || this.model,
        messages,
        stream: true,
        ...(typeof opts?.temperature === 'number' ? { temperature: opts.temperature } : {}),
        ...(typeof opts?.maxTokens === 'number' ? { max_tokens: opts.maxTokens } : {}),
      }),
    });
    if (!res.ok || !res.body) {
      throw new Error(`HTTP ${res.status}: ${await res.text().catch(() => res.statusText)}`);
    }
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let full = '';
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split(/\r?\n/);
      buffer = lines.pop() ?? '';
      for (const line of lines) {
        const parsed = parseOpenAiSseLine(line);
        if (!parsed) continue;
        if (parsed.done) return full;
        if (parsed.delta) {
          full += parsed.delta;
          onToken(parsed.delta);
        }
      }
    }
    if (buffer.trim()) {
      const parsed = parseOpenAiSseLine(buffer);
      if (parsed?.delta) {
        full += parsed.delta;
        onToken(parsed.delta);
      }
    }
    return full;
  }
}
