import { KiraModelConfig, ModelTestResult, RawKiraCatalogModel, ThinkingConfig } from './types';

export const DEFAULT_KIRA_BASE_URL = 'https://kiraai.vn/api/v1';

export function defaultKiraThinking(): ThinkingConfig {
  return {
    mode: 'enabled',
    efforts: ['low', 'medium', 'high', 'xhigh'],
    defaultLevel: 'high',
  };
}

export function normalizeBaseUrl(raw?: string): string {
  const trimmed = (raw || '').trim().replace(/\/+$/, '');
  return trimmed || DEFAULT_KIRA_BASE_URL;
}

export function normalizeKiraIconUrl(raw?: string): string {
  let s = (raw || '').trim();
  if (!s) {
    return '';
  }
  if (s.startsWith('//')) {
    s = 'https:' + s;
  } else if (s.startsWith('/')) {
    s = 'https://kiraai.vn' + s;
  } else if (s.toLowerCase().startsWith('http://kiraai.vn/')) {
    s = 'https://kiraai.vn/' + s.slice('http://kiraai.vn/'.length);
  }
  if (!s.toLowerCase().startsWith('https://')) {
    return '';
  }
  if (/[\s"'<>]/.test(s)) {
    return '';
  }
  return s;
}

export function sanitizeKiraIconSvg(raw?: string): string {
  const s = (raw || '').trim();
  if (!s || s.length > 32 * 1024) {
    return '';
  }
  const lower = s.toLowerCase();
  if (!lower.startsWith('<svg') || !lower.endsWith('</svg>')) {
    return '';
  }
  const blocked = [
    '<script',
    '<foreignobject',
    '<iframe',
    '<object',
    '<embed',
    'javascript:',
    'vbscript:',
    'onload=',
    'onerror=',
    'onclick=',
  ];
  for (const bad of blocked) {
    if (lower.includes(bad)) {
      return '';
    }
  }
  return s;
}

export function normalizeInputs(raw?: string[]): string[] {
  const allowed = new Set(['text', 'image', 'video', 'pdf', 'audio']);
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of raw || []) {
    const v = String(item || '').trim().toLowerCase();
    if (allowed.has(v) && !seen.has(v)) {
      seen.add(v);
      out.push(v);
    }
  }
  if (out.length === 0) {
    out.push('text');
  }
  return out;
}

export function isTextChatModel(m: RawKiraCatalogModel): boolean {
  const id = (m.id || '').trim();
  if (!id) {
    return false;
  }
  if ((m.type || '').trim().toLowerCase() !== 'chat') {
    return false;
  }
  const status = (m.status || '').trim().toLowerCase();
  if (status && status !== 'active') {
    return false;
  }
  const inputs = m.input_types || [];
  if (inputs.length === 0) {
    return true;
  }
  return inputs.some((x) => String(x || '').trim().toLowerCase() === 'text');
}

export function toKiraModelConfig(m: RawKiraCatalogModel): KiraModelConfig {
  const id = (m.id || '').trim();
  const name = (m.name || '').trim() || id;
  const inputs = normalizeInputs(m.input_types);
  const contextWindow = typeof m.input_limit === 'number' && m.input_limit > 0 ? m.input_limit : 128000;
  const maxOutputTokens = typeof m.output_limit === 'number' && m.output_limit > 0 ? m.output_limit : 32768;

  return {
    id,
    name,
    enabled: true,
    inputs,
    contextWindow,
    maxOutputTokens,
    toolCalling: true,
    vision: inputs.includes('image'),
    iconUrl: normalizeKiraIconUrl(m.icon_url),
    iconSvg: sanitizeKiraIconSvg(m.icon_svg),
    group: (m.group || '').trim(),
    description: (m.description || '').trim(),
    thinking: defaultKiraThinking(),
  };
}

export function mergeCatalogModels(
  existing: KiraModelConfig[],
  incoming: KiraModelConfig[]
): KiraModelConfig[] {
  const byId = new Map<string, KiraModelConfig>();
  for (const item of existing) {
    byId.set(item.id, item);
  }
  return incoming.map((fresh) => {
    const prev = byId.get(fresh.id);
    if (!prev) {
      return fresh;
    }
    return {
      ...fresh,
      enabled: prev.enabled,
      thinking: prev.thinking ? { ...prev.thinking, efforts: [...prev.thinking.efforts] } : fresh.thinking,
    };
  });
}

export async function fetchKiraCatalog(baseUrl: string, apiKey?: string): Promise<KiraModelConfig[]> {
  const url = `${normalizeBaseUrl(baseUrl)}/models`;
  const headers: Record<string, string> = {
    Accept: 'application/json',
  };
  if (apiKey && apiKey.trim()) {
    headers.Authorization = `Bearer ${apiKey.trim()}`;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20000);
  try {
    const res = await fetch(url, {
      method: 'GET',
      headers,
      signal: controller.signal,
    });
    if (!res.ok) {
      const body = await res.text().catch(() => '');
      throw new Error(`HTTP ${res.status}: ${body.slice(0, 200) || res.statusText}`);
    }
    const payload = (await res.json()) as { data?: RawKiraCatalogModel[] } | RawKiraCatalogModel[];
    const list = Array.isArray(payload) ? payload : Array.isArray(payload?.data) ? payload.data : [];
    const seen = new Set<string>();
    const models: KiraModelConfig[] = [];
    for (const raw of list) {
      if (!isTextChatModel(raw)) {
        continue;
      }
      const cfg = toKiraModelConfig(raw);
      if (!seen.has(cfg.id)) {
        seen.add(cfg.id);
        models.push(cfg);
      }
    }
    return models;
  } finally {
    clearTimeout(timer);
  }
}

export async function testKiraModel(
  baseUrl: string,
  apiKey: string,
  modelId: string
): Promise<ModelTestResult> {
  const started = Date.now();
  const url = `${normalizeBaseUrl(baseUrl)}/chat/completions`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 25000);

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey.trim()}`,
      },
      body: JSON.stringify({
        model: modelId,
        messages: [{ role: 'user', content: 'Reply with OK' }],
        max_tokens: 16,
        stream: false,
      }),
      signal: controller.signal,
    });
    const latencyMs = Date.now() - started;
    if (!res.ok) {
      const text = await res.text().catch(() => '');
      return {
        modelId,
        ok: false,
        latencyMs,
        status: res.status,
        error: extractErrorMessage(text) || `HTTP ${res.status}`,
      };
    }
    const data = (await res.json().catch(() => ({}))) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const preview = (data?.choices?.[0]?.message?.content || '').trim().slice(0, 80);
    return {
      modelId,
      ok: true,
      latencyMs,
      status: res.status,
      replyPreview: preview || 'OK',
    };
  } catch (err) {
    const latencyMs = Date.now() - started;
    const msg = err instanceof Error ? err.message : String(err);
    return {
      modelId,
      ok: false,
      latencyMs,
      error: msg,
    };
  } finally {
    clearTimeout(timer);
  }
}

function extractErrorMessage(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) {
    return '';
  }
  try {
    const parsed = JSON.parse(trimmed) as { error?: { message?: string } | string; message?: string };
    if (typeof parsed.error === 'string') {
      return parsed.error;
    }
    if (parsed.error && typeof parsed.error.message === 'string') {
      return parsed.error.message;
    }
    if (typeof parsed.message === 'string') {
      return parsed.message;
    }
  } catch {
    // plain text body
  }
  return trimmed.slice(0, 200);
}
