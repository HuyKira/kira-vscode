import * as crypto from 'crypto';
import * as vscode from 'vscode';
import { ApiKeyEntry, KeyRotation, KiraModelConfig, MaskedApiKey, ThinkingConfig } from './types';

const SECRET_KEYS_STORAGE = 'kira.apiKeys.v1';
const STATE_MODELS_KEY = 'kira.models.v1';
const STATE_ROTATION_KEY = 'kira.rotation.v1';

export function maskApiKey(key: string): string {
  const s = key.trim();
  if (s.length <= 8) {
    return '••••••';
  }
  const head = s.slice(0, 6);
  const tail = s.slice(-4);
  return `${head}…${tail}`;
}

export class StateStore {
  private rrIndex = 0;

  constructor(private readonly context: vscode.ExtensionContext) {}

  async getKeys(): Promise<ApiKeyEntry[]> {
    const raw = await this.context.secrets.get(SECRET_KEYS_STORAGE);
    if (!raw) {
      return [];
    }
    try {
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) {
        return [];
      }
      return parsed.filter(
        (item): item is ApiKeyEntry =>
          item && typeof item.id === 'string' && typeof item.key === 'string' && item.key.trim().length > 0
      );
    } catch {
      return [];
    }
  }

  async getMaskedKeys(): Promise<MaskedApiKey[]> {
    const keys = await this.getKeys();
    return keys.map((k) => ({
      id: k.id,
      label: k.label,
      masked: maskApiKey(k.key),
      createdAt: k.createdAt,
    }));
  }

  async addKey(rawKey: string, label?: string): Promise<ApiKeyEntry> {
    const key = rawKey.trim();
    if (!key) {
      throw new Error('API key is empty');
    }
    const existing = await this.getKeys();
    const dup = existing.find((k) => k.key === key);
    if (dup) {
      if (label && label.trim()) {
        dup.label = label.trim();
        await this.saveKeys(existing);
      }
      return dup;
    }
    const entry: ApiKeyEntry = {
      id: crypto.randomBytes(6).toString('hex'),
      label: (label || '').trim(),
      key,
      createdAt: new Date().toISOString(),
    };
    existing.push(entry);
    await this.saveKeys(existing);
    return entry;
  }

  async deleteKey(id: string): Promise<boolean> {
    const existing = await this.getKeys();
    const next = existing.filter((k) => k.id !== id);
    if (next.length === existing.length) {
      return false;
    }
    await this.saveKeys(next);
    return true;
  }

  async revealKey(id: string): Promise<string | undefined> {
    const existing = await this.getKeys();
    return existing.find((k) => k.id === id)?.key;
  }

  private async saveKeys(keys: ApiKeyEntry[]): Promise<void> {
    await this.context.secrets.store(SECRET_KEYS_STORAGE, JSON.stringify(keys));
  }

  getRotation(): KeyRotation {
    const val = this.context.globalState.get<string>(STATE_ROTATION_KEY);
    return val === 'random' ? 'random' : 'round_robin';
  }

  async setRotation(rotation: KeyRotation): Promise<void> {
    await this.context.globalState.update(STATE_ROTATION_KEY, rotation);
  }

  async pickApiKey(): Promise<string | undefined> {
    const keys = await this.getKeys();
    if (keys.length === 0) {
      return undefined;
    }
    if (keys.length === 1) {
      return keys[0].key;
    }
    const mode = this.getRotation();
    if (mode === 'random') {
      const idx = crypto.randomInt(0, keys.length);
      return keys[idx].key;
    }
    const idx = this.rrIndex % keys.length;
    this.rrIndex = (this.rrIndex + 1) % keys.length;
    return keys[idx].key;
  }

  getModels(): KiraModelConfig[] {
    const raw = this.context.globalState.get<KiraModelConfig[]>(STATE_MODELS_KEY);
    if (!Array.isArray(raw)) {
      return [];
    }
    return raw;
  }

  async setModels(models: KiraModelConfig[]): Promise<void> {
    await this.context.globalState.update(STATE_MODELS_KEY, models);
  }

  async updateEnabledModels(enabledIds: string[]): Promise<KiraModelConfig[]> {
    const set = new Set(enabledIds);
    const models = this.getModels().map((m) => ({
      ...m,
      enabled: set.has(m.id),
    }));
    await this.setModels(models);
    return models;
  }

  async updateModelThinking(modelId: string, thinking: ThinkingConfig): Promise<KiraModelConfig[]> {
    const cleanedEfforts = thinking.efforts
      .map((e) => e.trim().toLowerCase())
      .filter((e, i, arr) => e.length > 0 && arr.indexOf(e) === i);
    const mode: 'enabled' | 'disabled' =
      thinking.mode === 'disabled' || cleanedEfforts.length === 0 ? 'disabled' : 'enabled';
    const defaultLevel =
      mode === 'enabled'
        ? cleanedEfforts.includes(thinking.defaultLevel)
          ? thinking.defaultLevel
          : cleanedEfforts[0]
        : '';

    const models = this.getModels().map((m) =>
      m.id === modelId
        ? {
            ...m,
            thinking: {
              mode,
              efforts: cleanedEfforts,
              defaultLevel,
            },
          }
        : m
    );
    await this.setModels(models);
    return models;
  }
}
