import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { normalizeBaseUrl } from './kiraApi';
import { ConnectionMode, KiraModelConfig, SyncStatus } from './types';

export const LOCAL_PROXY_API_KEY_PLACEHOLDER = 'kira-vscode-local';

export interface ChatLanguageModelItem {
  id: string;
  name: string;
  url: string;
  toolCalling: boolean;
  vision: boolean;
  streaming?: boolean;
  maxInputTokens: number;
  maxOutputTokens: number;
}

export interface ChatLanguageProviderEntry {
  name: string;
  vendor: string;
  apiKey?: string;
  apiType?: string;
  models?: ChatLanguageModelItem[];
  settings?: Record<string, unknown>;
  [key: string]: unknown;
}

export interface SyncOptions {
  configPath: string;
  providerName: string;
  mode: ConnectionMode;
  baseUrl: string;
  proxyUrl: string;
  proxyRunning: boolean;
  directApiKey?: string;
  models: KiraModelConfig[];
  legacySynced?: boolean;
}

export function resolveChatLanguageModelsPath(
  customPath: string | undefined,
  globalStorageFsPath: string | undefined
): string {
  const trimmed = (customPath || '').trim();
  if (trimmed) {
    return trimmed;
  }
  if (globalStorageFsPath) {
    // <user-data-dir>/User/globalStorage/<publisher>.<name> -> <user-data-dir>/User/chatLanguageModels.json
    const userDir = path.resolve(globalStorageFsPath, '..', '..');
    return path.join(userDir, 'chatLanguageModels.json');
  }
  const home = os.homedir();
  if (process.platform === 'darwin') {
    return path.join(home, 'Library', 'Application Support', 'Code', 'User', 'chatLanguageModels.json');
  }
  if (process.platform === 'win32') {
    const appData = process.env.APPDATA || path.join(home, 'AppData', 'Roaming');
    return path.join(appData, 'Code', 'User', 'chatLanguageModels.json');
  }
  const xdg = process.env.XDG_CONFIG_HOME || path.join(home, '.config');
  return path.join(xdg, 'Code', 'User', 'chatLanguageModels.json');
}

function isKiraProviderEntry(entry: ChatLanguageProviderEntry, providerName: string): boolean {
  if (!entry || typeof entry !== 'object') {
    return false;
  }
  if (entry.vendor !== 'customendpoint' && entry.vendor !== 'customoai') {
    return false;
  }
  const name = String(entry.name || '').trim().toLowerCase();
  const target = providerName.trim().toLowerCase();
  return name === target || name === 'kiraai' || name === 'kira ai';
}

export function buildKiraProviderEntry(
  opts: SyncOptions,
  existingEntry?: ChatLanguageProviderEntry
): ChatLanguageProviderEntry {
  const enabledModels = opts.models.filter((m) => m.enabled);
  const endpointUrl =
    opts.mode === 'proxy'
      ? opts.proxyUrl
      : `${normalizeBaseUrl(opts.baseUrl)}/chat/completions`;

  let apiKey = LOCAL_PROXY_API_KEY_PLACEHOLDER;
  if (opts.mode === 'direct') {
    const existingSecretRef =
      typeof existingEntry?.apiKey === 'string' && existingEntry.apiKey.startsWith('${input:')
        ? existingEntry.apiKey
        : '';
    if (existingSecretRef) {
      apiKey = existingSecretRef;
    } else if (opts.directApiKey && opts.directApiKey.trim()) {
      apiKey = opts.directApiKey.trim();
    } else {
      apiKey = '';
    }
  }

  const models: ChatLanguageModelItem[] = enabledModels.map((m) => ({
    id: m.id,
    name: m.name,
    url: endpointUrl,
    toolCalling: m.toolCalling !== false,
    vision: Boolean(m.vision),
    streaming: true,
    maxInputTokens: m.contextWindow,
    maxOutputTokens: m.maxOutputTokens,
  }));

  return {
    name: opts.providerName.trim() || 'KiraAI',
    vendor: 'customendpoint',
    apiKey,
    apiType: 'chat-completions',
    models,
  };
}

export function readChatLanguageModels(configPath: string): {
  exists: boolean;
  entries: ChatLanguageProviderEntry[];
  error?: string;
} {
  if (!fs.existsSync(configPath)) {
    return { exists: false, entries: [] };
  }
  try {
    const raw = fs.readFileSync(configPath, 'utf8').trim();
    if (!raw) {
      return { exists: true, entries: [] };
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return { exists: true, entries: [], error: 'chatLanguageModels.json root must be a JSON array.' };
    }
    return { exists: true, entries: parsed as ChatLanguageProviderEntry[] };
  } catch (err) {
    return {
      exists: true,
      entries: [],
      error: `Failed to parse chatLanguageModels.json: ${err instanceof Error ? err.message : String(err)}`,
    };
  }
}

export function writeChatLanguageModelsAtomic(
  configPath: string,
  entries: ChatLanguageProviderEntry[]
): void {
  const dir = path.dirname(configPath);
  fs.mkdirSync(dir, { recursive: true });

  const backupPath = `${configPath}.kira-vscode.bak`;
  if (fs.existsSync(configPath) && !fs.existsSync(backupPath)) {
    fs.copyFileSync(configPath, backupPath);
  }

  const tmpPath = `${configPath}.tmp-${process.pid}-${Date.now()}`;
  const content = JSON.stringify(entries, null, 2) + '\n';
  fs.writeFileSync(tmpPath, content, 'utf8');
  fs.renameSync(tmpPath, configPath);
}

export function syncChatLanguageModels(opts: SyncOptions): SyncStatus {
  const read = readChatLanguageModels(opts.configPath);
  if (read.error) {
    throw new Error(read.error);
  }

  const entries = [...read.entries];
  const existingIdx = entries.findIndex((e) => isKiraProviderEntry(e, opts.providerName));
  const existingEntry = existingIdx >= 0 ? entries[existingIdx] : undefined;
  const nextEntry = buildKiraProviderEntry(opts, existingEntry);

  if (existingIdx >= 0) {
    entries[existingIdx] = nextEntry;
  } else {
    entries.push(nextEntry);
  }

  writeChatLanguageModelsAtomic(opts.configPath, entries);
  return getSyncStatus(opts);
}

export function removeFromChatLanguageModels(opts: SyncOptions): SyncStatus {
  const read = readChatLanguageModels(opts.configPath);
  if (read.error) {
    throw new Error(read.error);
  }
  if (!read.exists) {
    return getSyncStatus(opts);
  }
  const filtered = read.entries.filter((e) => !isKiraProviderEntry(e, opts.providerName));
  if (filtered.length !== read.entries.length) {
    writeChatLanguageModelsAtomic(opts.configPath, filtered);
  }
  return getSyncStatus(opts);
}

export function getSyncStatus(opts: SyncOptions): SyncStatus {
  const backupExists = fs.existsSync(`${opts.configPath}.kira-vscode.bak`);
  const read = readChatLanguageModels(opts.configPath);

  if (read.error) {
    return {
      configPath: opts.configPath,
      configExists: read.exists,
      backupExists,
      inSync: false,
      syncedModelCount: 0,
      providerName: opts.providerName,
      mode: opts.mode,
      proxyRunning: opts.proxyRunning,
      proxyUrl: opts.proxyUrl,
      legacySynced: Boolean(opts.legacySynced),
      note: read.error,
    };
  }

  const entry = read.entries.find((e) => isKiraProviderEntry(e, opts.providerName));
  const syncedModels = Array.isArray(entry?.models) ? entry.models : [];
  const enabledModels = opts.models.filter((m) => m.enabled);
  const expectedUrl =
    opts.mode === 'proxy'
      ? opts.proxyUrl
      : `${normalizeBaseUrl(opts.baseUrl)}/chat/completions`;

  const enabledIds = enabledModels.map((m) => m.id).sort();
  const syncedIds = syncedModels.map((m) => m.id).sort();
  const sameIds =
    enabledIds.length === syncedIds.length &&
    enabledIds.every((id, idx) => id === syncedIds[idx]);
  const sameUrl = syncedModels.every((m) => m.url === expectedUrl);
  const inSync = Boolean(entry) && sameIds && sameUrl && enabledIds.length > 0;

  return {
    configPath: opts.configPath,
    configExists: read.exists,
    backupExists,
    inSync,
    syncedModelCount: syncedModels.length,
    providerName: opts.providerName,
    mode: opts.mode,
    proxyRunning: opts.proxyRunning,
    proxyUrl: opts.proxyUrl,
    legacySynced: Boolean(opts.legacySynced),
  };
}

export interface LegacyCustomOAIModelEntry {
  name: string;
  url: string;
  requiresAPIKey: boolean;
  maxInputTokens: number;
  maxOutputTokens: number;
  toolCalling: boolean;
  vision: boolean;
}

export function mergeLegacyCustomOAIModels(
  current: Record<string, unknown> | undefined,
  opts: SyncOptions,
  removeOnly = false
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  const knownIds = new Set(opts.models.map((m) => m.id));

  if (current && typeof current === 'object') {
    for (const [k, v] of Object.entries(current)) {
      const obj = v as Record<string, unknown> | undefined;
      const url = typeof obj?.url === 'string' ? obj.url : '';
      const isManagedKira =
        knownIds.has(k) ||
        url.includes('kiraai.vn') ||
        url.startsWith(opts.proxyUrl);
      if (!isManagedKira) {
        out[k] = v;
      }
    }
  }

  if (removeOnly) {
    return out;
  }

  const endpointUrl =
    opts.mode === 'proxy'
      ? opts.proxyUrl
      : `${normalizeBaseUrl(opts.baseUrl)}/chat/completions`;

  for (const m of opts.models) {
    if (!m.enabled) {
      continue;
    }
    const item: LegacyCustomOAIModelEntry = {
      name: `${m.name} (Kira)`,
      url: endpointUrl,
      requiresAPIKey: opts.mode === 'direct',
      maxInputTokens: m.contextWindow,
      maxOutputTokens: m.maxOutputTokens,
      toolCalling: m.toolCalling !== false,
      vision: Boolean(m.vision),
    };
    out[m.id] = item;
  }

  return out;
}
