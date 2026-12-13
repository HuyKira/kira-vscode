import * as vscode from 'vscode';
import { LocalKiraProxy } from './localProxy';
import { StateStore } from './stateStore';
import { StudioController } from './studioController';

let activeProxy: LocalKiraProxy | undefined;

export async function activate(context: vscode.ExtensionContext): Promise<void> {
  const output = vscode.window.createOutputChannel('Kira AI');
  const log = (msg: string) => {
    output.appendLine(`[${new Date().toISOString()}] ${msg}`);
  };

  const store = new StateStore(context);
  const proxy = new LocalKiraProxy(
    store,
    () => vscode.workspace.getConfiguration('kira').get<string>('baseUrl', 'https://kiraai.vn/api/v1'),
    log
  );
  activeProxy = proxy;

  const controller = new StudioController(context, store, proxy, log);

  // Status Bar item
  const statusBar = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 100);
  statusBar.command = 'kira.openStudio';
  const updateStatusBar = () => {
    const cfg = controller.getConfig();
    const models = store.getModels();
    const enabledCount = models.filter((m) => m.enabled).length;
    const proxyOn = proxy.isRunning();

    if (cfg.connectionMode === 'proxy') {
      statusBar.text = `$(sparkle) Kira AI (${enabledCount})`;
      statusBar.tooltip = proxyOn
        ? `Kira AI Studio — Proxy online at 127.0.0.1:${cfg.proxyPort} (${enabledCount}/${models.length} models enabled). Click to open Studio.`
        : `Kira AI Studio — Proxy offline. Click to open Studio.`;
    } else {
      statusBar.text = `$(sparkle) Kira AI (${enabledCount})`;
      statusBar.tooltip = `Kira AI Studio — Direct mode (${enabledCount}/${models.length} models enabled). Click to open Studio.`;
    }
    statusBar.show();
  };

  controller.onStateChanged(updateStatusBar);

  // Start local proxy if in proxy mode
  await controller.ensureProxyState();
  updateStatusBar();

  // Register Sidebar WebviewView
  context.subscriptions.push(
    output,
    statusBar,
    vscode.window.registerWebviewViewProvider(StudioController.viewType, controller, {
      webviewOptions: { retainContextWhenHidden: true },
    })
  );

  // Register Commands
  context.subscriptions.push(
    vscode.commands.registerCommand('kira.openStudio', () => {
      controller.openEditorPanel();
    }),
    vscode.commands.registerCommand('kira.syncConfig', async () => {
      try {
        await controller.syncNow(true);
      } catch (err) {
        vscode.window.showErrorMessage(
          `Kira AI sync failed: ${err instanceof Error ? err.message : String(err)}`
        );
      }
    }),
    vscode.commands.registerCommand('kira.refreshModels', async () => {
      try {
        await controller.refreshCatalog(false);
      } catch (err) {
        vscode.window.showErrorMessage(
          `Kira AI refresh failed: ${err instanceof Error ? err.message : String(err)}`
        );
      }
    }),
    vscode.commands.registerCommand('kira.openConfigFile', async () => {
      await controller.openConfigFile();
    }),
    vscode.commands.registerCommand('kira.unsyncConfig', async () => {
      try {
        await controller.unsyncConfig(true);
      } catch (err) {
        vscode.window.showErrorMessage(
          `Kira AI unsync failed: ${err instanceof Error ? err.message : String(err)}`
        );
      }
    }),
    vscode.workspace.onDidChangeConfiguration(async (e) => {
      if (e.affectsConfiguration('kira')) {
        await controller.ensureProxyState();
        await controller.broadcastState();
      }
    })
  );

  log('Kira AI Studio extension activated.');
}

export async function deactivate(): Promise<void> {
  if (activeProxy) {
    await activeProxy.stop();
    activeProxy = undefined;
  }
}
