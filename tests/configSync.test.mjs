import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { build } from 'esbuild';

// Bundle pure configSync + kiraApi for Node unit testing without vscode runtime
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kira-vscode-test-'));
const syncBundle = path.join(tmpDir, 'configSync.cjs');
const apiBundle = path.join(tmpDir, 'kiraApi.cjs');

await build({
  entryPoints: ['src/configSync.ts'],
  bundle: true,
  platform: 'node',
  format: 'cjs',
  outfile: syncBundle,
});

await build({
  entryPoints: ['src/kiraApi.ts'],
  bundle: true,
  platform: 'node',
  format: 'cjs',
  outfile: apiBundle,
});

const {
  syncChatLanguageModels,
  removeFromChatLanguageModels,
  getSyncStatus,
  mergeLegacyCustomOAIModels,
  LOCAL_PROXY_API_KEY_PLACEHOLDER,
} = await import(syncBundle);

const {
  isTextChatModel,
  toKiraModelConfig,
  mergeCatalogModels,
  sanitizeKiraIconSvg,
  normalizeKiraIconUrl,
} = await import(apiBundle);

const sampleModels = [
  {
    id: 'kira-3.5-pro',
    name: 'Kira 3.5 Pro',
    enabled: true,
    inputs: ['text', 'image'],
    contextWindow: 200000,
    maxOutputTokens: 32768,
    toolCalling: true,
    vision: true,
    iconUrl: '',
    iconSvg: '',
    group: 'Kira',
    description: '',
    thinking: { mode: 'enabled', efforts: ['low', 'medium', 'high', 'xhigh'], defaultLevel: 'high' },
  },
  {
    id: 'kira-disabled',
    name: 'Kira Disabled',
    enabled: false,
    inputs: ['text'],
    contextWindow: 128000,
    maxOutputTokens: 16384,
    toolCalling: true,
    vision: false,
    iconUrl: '',
    iconSvg: '',
    group: 'Kira',
    description: '',
    thinking: { mode: 'disabled', efforts: [], defaultLevel: '' },
  },
];

test('syncChatLanguageModels preserves existing Copilot entry and creates backup', () => {
  const workDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kira-sync-'));
  const cfgPath = path.join(workDir, 'chatLanguageModels.json');

  const initial = [
    {
      name: 'Copilot',
      vendor: 'copilot',
      settings: { 'gpt-5-mini': { reasoningEffort: 'high' } },
    },
    {
      name: 'KiraAI',
      vendor: 'customendpoint',
      apiKey: '${input:chat.lm.secret.-1a75450}',
      apiType: 'chat-completions',
      models: [{ id: 'old-model', name: 'Old', url: 'https://kiraai.vn/api/v1/chat/completions' }],
    },
  ];
  fs.writeFileSync(cfgPath, JSON.stringify(initial, null, 2), 'utf8');

  const opts = {
    configPath: cfgPath,
    providerName: 'KiraAI',
    mode: 'proxy',
    baseUrl: 'https://kiraai.vn/api/v1',
    proxyUrl: 'http://127.0.0.1:24182/v1/chat/completions',
    proxyRunning: true,
    models: sampleModels,
  };

  const status = syncChatLanguageModels(opts);
  assert.equal(status.inSync, true);
  assert.equal(status.syncedModelCount, 1);
  assert.equal(status.backupExists, true);
  assert.equal(fs.existsSync(`${cfgPath}.kira-vscode.bak`), true);

  const written = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
  assert.equal(written.length, 2);
  assert.equal(written[0].vendor, 'copilot');
  assert.equal(written[1].name, 'KiraAI');
  assert.equal(written[1].apiKey, LOCAL_PROXY_API_KEY_PLACEHOLDER);
  assert.equal(written[1].models.length, 1);
  assert.equal(written[1].models[0].id, 'kira-3.5-pro');
  assert.equal(written[1].models[0].url, 'http://127.0.0.1:24182/v1/chat/completions');
  assert.equal(written[1].models[0].vision, true);
  assert.equal(written[1].models[0].maxInputTokens, 200000);

  // Remove only KiraAI entry
  const afterRemove = removeFromChatLanguageModels(opts);
  assert.equal(afterRemove.inSync, false);
  assert.equal(afterRemove.syncedModelCount, 0);
  const afterWritten = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
  assert.equal(afterWritten.length, 1);
  assert.equal(afterWritten[0].vendor, 'copilot');
});

test('direct mode preserves existing VS Code secret reference', () => {
  const workDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kira-direct-'));
  const cfgPath = path.join(workDir, 'chatLanguageModels.json');

  fs.writeFileSync(
    cfgPath,
    JSON.stringify([
      {
        name: 'KiraAI',
        vendor: 'customendpoint',
        apiKey: '${input:chat.lm.secret.abc}',
        apiType: 'chat-completions',
        models: [],
      },
    ]),
    'utf8'
  );

  syncChatLanguageModels({
    configPath: cfgPath,
    providerName: 'KiraAI',
    mode: 'direct',
    baseUrl: 'https://kiraai.vn/api/v1',
    proxyUrl: 'http://127.0.0.1:24182/v1/chat/completions',
    proxyRunning: false,
    directApiKey: 'sk-should-not-overwrite-secret-ref',
    models: sampleModels,
  });

  const written = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
  assert.equal(written[0].apiKey, '${input:chat.lm.secret.abc}');
  assert.equal(written[0].models[0].url, 'https://kiraai.vn/api/v1/chat/completions');
});

test('mergeLegacyCustomOAIModels preserves unrelated models', () => {
  const merged = mergeLegacyCustomOAIModels(
    {
      'other-local-llm': {
        name: 'Ollama Llama',
        url: 'http://localhost:11434/v1/chat/completions',
      },
    },
    {
      configPath: '',
      providerName: 'KiraAI',
      mode: 'proxy',
      baseUrl: 'https://kiraai.vn/api/v1',
      proxyUrl: 'http://127.0.0.1:24182/v1/chat/completions',
      proxyRunning: true,
      models: sampleModels,
    }
  );
  assert.ok(merged['other-local-llm']);
  assert.ok(merged['kira-3.5-pro']);
  assert.equal(merged['kira-disabled'], undefined);
});

test('kiraApi filters non-chat models, preserves user config on refresh, and sanitizes icons', () => {
  assert.equal(isTextChatModel({ id: 'a', type: 'chat', status: 'active', input_types: ['text'] }), true);
  assert.equal(isTextChatModel({ id: 'b', type: 'image', status: 'active', input_types: ['text'] }), false);
  assert.equal(isTextChatModel({ id: 'c', type: 'chat', status: 'deprecated', input_types: ['text'] }), false);

  const fresh = toKiraModelConfig({
    id: 'kira-3.5-pro',
    name: 'Kira 3.5 Pro New',
    type: 'chat',
    input_types: ['text', 'image'],
    input_limit: 256000,
    output_limit: 65536,
  });
  const merged = mergeCatalogModels(
    [{ ...sampleModels[0], enabled: false, thinking: { mode: 'enabled', efforts: ['low', 'max'], defaultLevel: 'max' } }],
    [fresh]
  );
  assert.equal(merged[0].enabled, false);
  assert.equal(merged[0].contextWindow, 256000);
  assert.equal(merged[0].thinking.defaultLevel, 'max');

  assert.equal(sanitizeKiraIconSvg('<svg><script>alert(1)</script></svg>'), '');
  assert.equal(sanitizeKiraIconSvg('<svg viewBox="0 0 24 24"></svg>'), '<svg viewBox="0 0 24 24"></svg>');
  assert.equal(normalizeKiraIconUrl('/files/icon.png'), 'https://kiraai.vn/files/icon.png');
  assert.equal(normalizeKiraIconUrl('javascript:alert(1)'), '');
});
