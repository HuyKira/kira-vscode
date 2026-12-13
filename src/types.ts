export type KeyRotation = 'round_robin' | 'random';

export type ConnectionMode = 'proxy' | 'direct';

export interface ApiKeyEntry {
  id: string;
  label: string;
  key: string;
  createdAt: string;
}

export interface MaskedApiKey {
  id: string;
  label: string;
  masked: string;
  createdAt: string;
}

export interface ThinkingConfig {
  mode: 'enabled' | 'disabled';
  efforts: string[];
  defaultLevel: string;
}

export interface KiraModelConfig {
  id: string;
  name: string;
  enabled: boolean;
  inputs: string[];
  contextWindow: number;
  maxOutputTokens: number;
  toolCalling: boolean;
  vision: boolean;
  iconUrl: string;
  iconSvg: string;
  group: string;
  description: string;
  thinking: ThinkingConfig;
}

export interface RawKiraCatalogModel {
  id?: string;
  name?: string;
  type?: string;
  status?: string;
  input_types?: string[];
  input_limit?: number;
  output_limit?: number;
  group?: string;
  tags?: string[];
  description?: string;
  icon_url?: string;
  icon_svg?: string;
}

export interface SyncStatus {
  configPath: string;
  configExists: boolean;
  backupExists: boolean;
  inSync: boolean;
  syncedModelCount: number;
  providerName: string;
  mode: ConnectionMode;
  proxyRunning: boolean;
  proxyUrl: string;
  legacySynced: boolean;
  note?: string;
}

export interface ModelTestResult {
  modelId: string;
  ok: boolean;
  latencyMs: number;
  status?: number;
  replyPreview?: string;
  error?: string;
}

export interface StudioState {
  language: 'vi' | 'en';
  baseUrl: string;
  providerName: string;
  connectionMode: ConnectionMode;
  proxyPort: number;
  proxyRunning: boolean;
  proxyUrl: string;
  autoSync: boolean;
  syncLegacyCustomOAIModels: boolean;
  rotation: KeyRotation;
  keys: MaskedApiKey[];
  models: KiraModelConfig[];
  syncStatus: SyncStatus;
}
