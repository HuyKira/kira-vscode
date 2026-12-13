import * as vscode from 'vscode';
import {
  getSyncStatus,
  mergeLegacyCustomOAIModels,
  removeFromChatLanguageModels,
  resolveChatLanguageModelsPath,
  syncChatLanguageModels,
  SyncOptions,
} from './configSync';
import { fetchKiraCatalog, mergeCatalogModels, normalizeBaseUrl, testKiraModel } from './kiraApi';
import { LocalKiraProxy } from './localProxy';
import { StateStore } from './stateStore';
import { buildStudioHtml } from './studioHtml';
import { ConnectionMode, KeyRotation, StudioState, ThinkingConfig } from './types';

interface WebviewMessage {
  type: string;
  key?: string;
  label?: string;
  id?: string;
  rotation?: KeyRotation;
  enabledIds?: string[];
  modelId?: string;
  thinking?: ThinkingConfig;
  mode?: ConnectionMode;
  enabled?: boolean;
  language?: 'vi' | 'en';
}

export class StudioController implements vscode.WebviewViewProvider {
  public static readonly viewType = 'kira.studioView';

  private sidebarView: vscode.WebviewView | undefined;
  private editorPanel: vscode.WebviewPanel | undefined;
  private onStateChangedCallback: (() => void) | undefined;

  constructor(
    private readonly context: vscode.ExtensionContext,
    private readonly store: StateStore,
    private readonly proxy: LocalKiraProxy,
    private readonly log: (msg: string) => void
  ) {}

  onStateChanged(cb: () => void): void {
    this.onStateChangedCallback = cb;
  }

  getConfig() {
    const cfg = vscode.workspace.getConfiguration('kira');
    const langSetting = cfg.get<string>('language', 'auto');
    let language: 'vi' | 'en' = 'vi';
    if (langSetting === 'en' || langSetting === 'vi') {
      language = langSetting;
    } else {
      language = vscode.env.language.toLowerCase().startsWith('vi') ? 'vi' : 'en';
    }

    const connectionMode: ConnectionMode =
      cfg.get<string>('connectionMode', 'proxy') === 'direct' ? 'direct' : 'proxy';
    const proxyPort = cfg.get<number>('proxyPort', 24182);
    const baseUrl = normalizeBaseUrl(cfg.get<string>('baseUrl', 'https://kiraai.vn/api/v1'));
    const providerName = (cfg.get<string>('providerName', 'KiraAI') || 'KiraAI').trim();
    const autoSync = cfg.get<boolean>('autoSync', true);
    const syncLegacyCustomOAIModels = cfg.get<boolean>('syncLegacyCustomOAIModels', false);
    const customPath = cfg.get<string>('chatLanguageModelsPath', '');
    const configPath = resolveChatLanguageModelsPath(customPath, this.context.globalStorageUri.fsPath);

    return {
      language,
      connectionMode,
      proxyPort,
      baseUrl,
      providerName,
      autoSync,
      syncLegacyCustomOAIModels,
      configPath,
    };
  }

  async ensureProxyState(): Promise<void> {
    const cfg = this.getConfig();
    if (cfg.connectionMode === 'proxy') {
      await this.proxy.start(cfg.proxyPort);
    } else {
      await this.proxy.stop();
    }
  }

  async buildSyncOptions(): Promise<SyncOptions> {
    const cfg = this.getConfig();
    const firstKey = await this.store.pickApiKey();
    return {
      configPath: cfg.configPath,
      providerName: cfg.providerName,
      mode: cfg.connectionMode,
      baseUrl: cfg.baseUrl,
      proxyUrl: this.proxy.getChatCompletionsUrl(),
      proxyRunning: this.proxy.isRunning(),
      directApiKey: firstKey,
      models: this.store.getModels(),
      legacySynced: cfg.syncLegacyCustomOAIModels,
    };
  }

  async buildStudioState(): Promise<StudioState> {
    const cfg = this.getConfig();
    const syncOpts = await this.buildSyncOptions();
    return {
      language: cfg.language,
      baseUrl: cfg.baseUrl,
      providerName: cfg.providerName,
      connectionMode: cfg.connectionMode,
      proxyPort: cfg.proxyPort,
      proxyRunning: this.proxy.isRunning(),
      proxyUrl: this.proxy.getChatCompletionsUrl(),
      autoSync: cfg.autoSync,
      syncLegacyCustomOAIModels: cfg.syncLegacyCustomOAIModels,
      rotation: this.store.getRotation(),
      keys: await this.store.getMaskedKeys(),
      models: this.store.getModels(),
      syncStatus: getSyncStatus(syncOpts),
    };
  }

  async broadcastState(): Promise<void> {
    const state = await this.buildStudioState();
    const msg = { type: 'state', state };
    this.sidebarView?.webview.postMessage(msg);
    this.editorPanel?.webview.postMessage(msg);
    this.onStateChangedCallback?.();
  }

  private postToast(target: vscode.Webview | undefined, message: string, kind: 'ok' | 'error' = 'ok'): void {
    const msg = { type: 'toast', message, kind };
    if (target) {
      target.postMessage(msg);
    } else {
      this.sidebarView?.webview.postMessage(msg);
      this.editorPanel?.webview.postMessage(msg);
    }
  }

  resolveWebviewView(webviewView: vscode.WebviewView): void {
    this.sidebarView = webviewView;
    const mediaUri = vscode.Uri.joinPath(this.context.extensionUri, 'media');
    webviewView.webview.options = {
      enableScripts: true,
      localResourceRoots: [mediaUri],
    };
    const logoUri = webviewView.webview.asWebviewUri(vscode.Uri.joinPath(mediaUri, 'logo.png'));
    webviewView.webview.html = buildStudioHtml(webviewView.webview, logoUri, true);

    webviewView.webview.onDidReceiveMessage((msg: WebviewMessage) => {
      void this.handleMessage(webviewView.webview, msg);
    });
    webviewView.onDidDispose(() => {
      if (this.sidebarView === webviewView) {
        this.sidebarView = undefined;
      }
    });
  }

  openEditorPanel(): void {
    if (this.editorPanel) {
      this.editorPanel.reveal(vscode.ViewColumn.Active);
      return;
    }
    const mediaUri = vscode.Uri.joinPath(this.context.extensionUri, 'media');
    const panel = vscode.window.createWebviewPanel(
      'kira.studioPanel',
      'Kira AI Studio',
      vscode.ViewColumn.Active,
      {
        enableScripts: true,
        retainContextWhenHidden: true,
        localResourceRoots: [mediaUri],
      }
    );
    panel.iconPath = vscode.Uri.joinPath(mediaUri, 'logo.png');
    const logoUri = panel.webview.asWebviewUri(vscode.Uri.joinPath(mediaUri, 'logo.png'));
    panel.webview.html = buildStudioHtml(panel.webview, logoUri, false);

    panel.webview.onDidReceiveMessage((msg: WebviewMessage) => {
      void this.handleMessage(panel.webview, msg);
    });
    panel.onDidDispose(() => {
      if (this.editorPanel === panel) {
        this.editorPanel = undefined;
      }
    });
    this.editorPanel = panel;
  }

  async syncNow(showNotification = false): Promise<void> {
    await this.ensureProxyState();
    const cfg = this.getConfig();
    const opts = await this.buildSyncOptions();
    const status = syncChatLanguageModels(opts);

    if (cfg.syncLegacyCustomOAIModels) {
      const copilotCfg = vscode.workspace.getConfiguration('github.copilot.chat');
      const current = copilotCfg.get<Record<string, unknown>>('customOAIModels');
      const merged = mergeLegacyCustomOAIModels(current, opts, false);
      await copilotCfg.update('customOAIModels', merged, vscode.ConfigurationTarget.Global);
    }

    this.log(`Synced ${status.syncedModelCount} Kira models to ${status.configPath}`);
    await this.broadcastState();
    if (showNotification) {
      const msg =
        cfg.language === 'vi'
          ? `Đã đồng bộ ${status.syncedModelCount} model Kira vào chatLanguageModels.json`
          : `Synced ${status.syncedModelCount} Kira models to chatLanguageModels.json`;
      vscode.window.showInformationMessage(msg);
    }
  }

  async unsyncConfig(showNotification = false): Promise<void> {
    const cfg = this.getConfig();
    const opts = await this.buildSyncOptions();
    removeFromChatLanguageModels(opts);

    if (cfg.syncLegacyCustomOAIModels) {
      const copilotCfg = vscode.workspace.getConfiguration('github.copilot.chat');
      const current = copilotCfg.get<Record<string, unknown>>('customOAIModels');
      const cleaned = mergeLegacyCustomOAIModels(current, opts, true);
      await copilotCfg.update('customOAIModels', cleaned, vscode.ConfigurationTarget.Global);
    }

    this.log(`Removed Kira provider from ${opts.configPath}`);
    await this.broadcastState();
    if (showNotification) {
      const msg =
        cfg.language === 'vi'
          ? 'Đã gỡ model Kira AI khỏi chatLanguageModels.json'
          : 'Removed Kira AI models from chatLanguageModels.json';
      vscode.window.showInformationMessage(msg);
    }
  }

  async refreshCatalog(silent = false): Promise<number> {
    const cfg = this.getConfig();
    const apiKey = await this.store.pickApiKey();
    const incoming = await fetchKiraCatalog(cfg.baseUrl, apiKey);
    const merged = mergeCatalogModels(this.store.getModels(), incoming);
    await this.store.setModels(merged);
    this.log(`Refreshed ${merged.length} chat models from ${cfg.baseUrl}/models`);
    if (cfg.autoSync && merged.some((m) => m.enabled)) {
      await this.syncNow(false);
    } else {
      await this.broadcastState();
    }
    if (!silent) {
      const msg =
        cfg.language === 'vi'
          ? `Đã tải ${merged.length} model chat từ Kira AI`
          : `Loaded ${merged.length} chat models from Kira AI`;
      vscode.window.showInformationMessage(msg);
    }
    return merged.length;
  }

  async openConfigFile(): Promise<void> {
    const cfg = this.getConfig();
    const uri = vscode.Uri.file(cfg.configPath);
    try {
      const doc = await vscode.workspace.openTextDocument(uri);
      await vscode.window.showTextDocument(doc, { preview: false });
    } catch {
      const msg =
        cfg.language === 'vi'
          ? `Chưa có file ${cfg.configPath}. Hãy bấm "Đồng bộ ngay" để tạo.`
          : `File ${cfg.configPath} does not exist yet. Click "Sync now" to create it.`;
      vscode.window.showWarningMessage(msg);
    }
  }

  private async handleMessage(webview: vscode.Webview, msg: WebviewMessage): Promise<void> {
    const cfg = this.getConfig();
    const vi = cfg.language === 'vi';
    try {
      switch (msg.type) {
        case 'ready':
          await this.broadcastState();
          break;

        case 'openFullStudio':
          this.openEditorPanel();
          break;

        case 'setLanguage':
          if (msg.language === 'vi' || msg.language === 'en') {
            await vscode.workspace
              .getConfiguration('kira')
              .update('language', msg.language, vscode.ConfigurationTarget.Global);
            await this.broadcastState();
          }
          break;

        case 'setConnectionMode':
          if (msg.mode === 'proxy' || msg.mode === 'direct') {
            await vscode.workspace
              .getConfiguration('kira')
              .update('connectionMode', msg.mode, vscode.ConfigurationTarget.Global);
            await this.ensureProxyState();
            if (this.getConfig().autoSync && this.store.getModels().some((m) => m.enabled)) {
              await this.syncNow(false);
            } else {
              await this.broadcastState();
            }
            this.postToast(
              webview,
              vi
                ? `Đã chuyển sang chế độ ${msg.mode === 'proxy' ? 'Local Proxy' : 'Direct'}.`
                : `Switched to ${msg.mode === 'proxy' ? 'Local Proxy' : 'Direct'} mode.`
            );
          }
          break;

        case 'setAutoSync':
          await vscode.workspace
            .getConfiguration('kira')
            .update('autoSync', Boolean(msg.enabled), vscode.ConfigurationTarget.Global);
          await this.broadcastState();
          break;

        case 'setLegacySync':
          await vscode.workspace
            .getConfiguration('kira')
            .update('syncLegacyCustomOAIModels', Boolean(msg.enabled), vscode.ConfigurationTarget.Global);
          await this.broadcastState();
          break;

        case 'setRotation':
          if (msg.rotation === 'round_robin' || msg.rotation === 'random') {
            await this.store.setRotation(msg.rotation);
            await this.broadcastState();
            this.postToast(webview, vi ? 'Đã lưu chế độ xoay vòng key.' : 'Key rotation saved.');
          }
          break;

        case 'addKey':
          if (msg.key && msg.key.trim()) {
            await this.store.addKey(msg.key, msg.label);
            try {
              const count = await this.refreshCatalog(true);
              this.postToast(
                webview,
                vi
                  ? `Đã lưu API key & tải ${count} model từ Kira.`
                  : `Saved API key & loaded ${count} models from Kira.`
              );
            } catch (err) {
              await this.broadcastState();
              this.postToast(
                webview,
                vi
                  ? `Đã lưu API key nhưng lỗi tải danh mục: ${err instanceof Error ? err.message : String(err)}`
                  : `Saved API key, but catalog fetch failed: ${err instanceof Error ? err.message : String(err)}`,
                'error'
              );
            }
          }
          break;

        case 'deleteKey':
          if (msg.id) {
            await this.store.deleteKey(msg.id);
            await this.broadcastState();
            this.postToast(webview, vi ? 'Đã xoá API key.' : 'API key deleted.');
          }
          break;

        case 'revealKey':
          if (msg.id) {
            const key = await this.store.revealKey(msg.id);
            if (key) {
              webview.postMessage({ type: 'keyRevealed', id: msg.id, key });
            }
          }
          break;

        case 'refreshModels': {
          const count = await this.refreshCatalog(true);
          this.postToast(
            webview,
            vi ? `Đã làm mới ${count} model từ Kira AI.` : `Refreshed ${count} models from Kira AI.`
          );
          break;
        }

        case 'saveAndSync': {
          if (Array.isArray(msg.enabledIds)) {
            await this.store.updateEnabledModels(msg.enabledIds);
          }
          await this.syncNow(false);
          const enabledCount = this.store.getModels().filter((m) => m.enabled).length;
          this.postToast(
            webview,
            vi
              ? `Đã lưu & đồng bộ ${enabledCount} model vào chatLanguageModels.json.`
              : `Saved & synced ${enabledCount} models to chatLanguageModels.json.`
          );
          break;
        }

        case 'saveThinking':
          if (msg.modelId && msg.thinking) {
            await this.store.updateModelThinking(msg.modelId, msg.thinking);
            await this.broadcastState();
            this.postToast(
              webview,
              vi ? 'Đã lưu cấu hình thinking effort.' : 'Thinking effort configuration saved.'
            );
          }
          break;

        case 'testModel':
          if (msg.modelId) {
            const key = await this.store.pickApiKey();
            if (!key) {
              webview.postMessage({
                type: 'testResult',
                result: {
                  modelId: msg.modelId,
                  ok: false,
                  latencyMs: 0,
                  error: vi ? 'Chưa có API key Kira.' : 'No Kira API key configured.',
                },
              });
              break;
            }
            const res = await testKiraModel(cfg.baseUrl, key, msg.modelId);
            webview.postMessage({ type: 'testResult', result: res });
          }
          break;

        case 'openConfigFile':
          await this.openConfigFile();
          break;

        case 'unsyncConfig':
          await this.unsyncConfig(false);
          this.postToast(
            webview,
            vi ? 'Đã gỡ model Kira khỏi file config.' : 'Removed Kira models from config file.'
          );
          break;
      }
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : String(err);
      this.log(`Studio action "${msg.type}" error: ${errMsg}`);
      this.postToast(webview, errMsg, 'error');
    }
  }
}
