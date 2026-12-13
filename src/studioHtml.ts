import * as crypto from 'crypto';
import * as vscode from 'vscode';

export function buildStudioHtml(
  webview: vscode.Webview,
  logoUri: vscode.Uri,
  isSidebar: boolean
): string {
  const nonce = crypto.randomBytes(16).toString('base64');
  const csp = [
    `default-src 'none'`,
    `img-src ${webview.cspSource} https: data:`,
    `style-src 'unsafe-inline'`,
    `script-src 'nonce-${nonce}'`,
    `font-src ${webview.cspSource} data:`,
  ].join('; ');

  return /* html */ `<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="utf-8" />
<meta http-equiv="Content-Security-Policy" content="${csp}" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Kira AI Studio</title>
<style>
  :root {
    color-scheme: light;
    --k-bg: #f6f7f9;
    --k-surface: #ffffff;
    --k-surface-2: #eceef1;
    --k-fg: #16181c;
    --k-accent: #0a67d0;
    --k-accent-fg: #ffffff;
    --k-danger: #cb3d3d;
    --k-ok: #2f9e62;
    --k-warn: #c77d0a;
    --k-elev: 0 1px 2px rgba(10, 16, 26, .04), 0 8px 24px -12px rgba(10, 16, 26, .12);
    --k-elev-sm: 0 1px 2px rgba(10, 16, 26, .06);
  }
  :root[data-theme="dark"] {
    color-scheme: dark;
    --k-bg: #101114;
    --k-surface: #191b1f;
    --k-surface-2: #23262b;
    --k-fg: #f2f4f8;
    --k-accent: #5aa2f7;
    --k-accent-fg: #08111f;
    --k-danger: #e26b6b;
    --k-ok: #59b880;
    --k-warn: #e5a93c;
    --k-elev: 0 1px 2px rgba(0, 0, 0, .3), 0 14px 34px -20px rgba(0, 0, 0, .8);
    --k-elev-sm: 0 1px 2px rgba(0, 0, 0, .35);
  }

  :root {
    --k-fg-2: color-mix(in srgb, var(--k-fg) 88%, var(--k-bg));
    --k-muted: color-mix(in srgb, var(--k-fg) 68%, var(--k-bg));
    --k-faint: color-mix(in srgb, var(--k-fg) 54%, var(--k-bg));
    --k-line: color-mix(in srgb, var(--k-fg) 14%, transparent);
    --k-line-2: color-mix(in srgb, var(--k-fg) 22%, transparent);
    --k-accent-soft: color-mix(in srgb, var(--k-accent) 14%, transparent);
    --k-accent-line: color-mix(in srgb, var(--k-accent) 38%, transparent);
    --k-ok-soft: color-mix(in srgb, var(--k-ok) 15%, transparent);
    --k-danger-soft: color-mix(in srgb, var(--k-danger) 15%, transparent);
    --k-warn-soft: color-mix(in srgb, var(--k-warn) 16%, transparent);
    --k-font: var(--vscode-font-family, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif);
    --k-mono: var(--vscode-editor-font-family, ui-monospace, SFMono-Regular, Menlo, monospace);
    --k-radius: 13px;
    --k-radius-sm: 8px;
    --k-pad: ${isSidebar ? '12px' : '20px'};
    --k-col: 860px;
    --k-gutter: max(var(--k-pad), calc((100% - var(--k-col)) / 2));
  }

  * { box-sizing: border-box; }
  html, body {
    margin: 0;
    padding: 0;
    background: var(--k-bg);
    color: var(--k-fg);
    font-family: var(--k-font);
    font-size: 13px;
    line-height: 1.5;
    -webkit-font-smoothing: antialiased;
  }
  button, input, select { font: inherit; color: inherit; }

  /* Hero */
  .hero {
    padding: ${isSidebar ? '14px' : '20px'} var(--k-gutter);
    border-bottom: 1px solid var(--k-line);
    background:
      radial-gradient(120% 140% at 8% -30%, var(--k-accent-soft) 0%, transparent 58%),
      radial-gradient(90% 120% at 100% 0%, var(--k-ok-soft) 0%, transparent 55%),
      var(--k-surface);
  }
  .hero-row { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
  .avatar {
    width: 36px; height: 36px; border-radius: 11px; flex: none;
    background: var(--k-surface); border: 1px solid var(--k-line-2);
    box-shadow: var(--k-elev-sm); display: grid; place-items: center;
  }
  .avatar img { width: 24px; height: 24px; display: block; border-radius: 6px; }
  .hero-title { font-size: 15px; font-weight: 650; letter-spacing: -.01em; line-height: 1.2; }
  .hero-sub { font-size: 11px; color: var(--k-muted); margin-top: 2px; }
  .hero-spacer { flex: 1; }
  .hero-pills { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
  .pill {
    display: inline-flex; align-items: center; gap: 6px;
    padding: 3px 9px; border-radius: 999px; font-size: 11px;
    color: var(--k-fg-2); background: var(--k-surface-2); border: 1px solid var(--k-line);
  }
  .pill.mono { font-family: var(--k-mono); }
  .dot { width: 7px; height: 7px; border-radius: 50%; background: var(--k-faint); }
  .dot.online { background: var(--k-ok); box-shadow: 0 0 0 3px var(--k-ok-soft); }
  .dot.offline { background: var(--k-danger); }
  .dot.warn { background: var(--k-warn); }

  /* Layout */
  main {
    padding: 14px var(--k-gutter) 48px;
    display: flex;
    flex-direction: column;
    gap: 14px;
  }
  .panel {
    background: var(--k-surface);
    border: 1px solid var(--k-line-2);
    border-radius: var(--k-radius);
    box-shadow: var(--k-elev);
    overflow: hidden;
  }
  .panel-head {
    display: flex; align-items: center; gap: 8px; flex-wrap: wrap;
    padding: 11px 14px; border-bottom: 1px solid var(--k-line);
    background: linear-gradient(to bottom, color-mix(in srgb, var(--k-surface-2) 55%, transparent), transparent);
  }
  .panel-title {
    display: flex; align-items: center; gap: 7px;
    font-size: 11.5px; font-weight: 650; letter-spacing: .04em; text-transform: uppercase;
    color: var(--k-fg-2);
  }
  .count-badge {
    font-family: var(--k-mono); font-size: 10px; letter-spacing: 0;
    padding: 1px 7px; border-radius: 999px;
    color: var(--k-accent); background: var(--k-accent-soft); border: 1px solid var(--k-accent-line);
  }
  .panel-body { padding: 13px 14px 14px; }
  .hint { color: var(--k-muted); font-size: 11.5px; margin: 0 0 10px; }
  .spacer { flex: 1; }

  /* Controls */
  .row { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
  .input {
    flex: 1; min-width: 140px; padding: 7px 10px;
    color: var(--k-fg); background: var(--k-surface-2);
    border: 1px solid var(--k-line); border-radius: var(--k-radius-sm);
    outline: none; transition: border-color .15s, box-shadow .15s, background .15s;
  }
  .input::placeholder { color: var(--k-faint); }
  .input:focus { border-color: var(--k-accent); background: var(--k-surface); box-shadow: 0 0 0 3px var(--k-accent-soft); }
  .label-input { flex: 0 1 130px; min-width: 100px; }

  .btn {
    display: inline-flex; align-items: center; justify-content: center; gap: 6px;
    padding: 6px 11px; border-radius: var(--k-radius-sm);
    border: 1px solid var(--k-line-2); background: var(--k-surface-2); color: var(--k-fg);
    font-size: 12px; font-weight: 550; cursor: pointer; white-space: nowrap;
    transition: background .12s, border-color .12s, opacity .12s;
  }
  .btn:hover:not(:disabled) { background: color-mix(in srgb, var(--k-fg) 8%, var(--k-surface-2)); }
  .btn:disabled { opacity: .5; cursor: not-allowed; }
  .btn.primary {
    background: var(--k-accent); color: var(--k-accent-fg); border-color: transparent;
  }
  .btn.primary:hover:not(:disabled) { filter: brightness(1.06); }
  .btn.danger { color: var(--k-danger); border-color: color-mix(in srgb, var(--k-danger) 35%, transparent); background: var(--k-danger-soft); }
  .btn.sm { padding: 4px 8px; font-size: 11px; border-radius: 7px; }
  .btn.ghost { background: transparent; border-color: transparent; color: var(--k-muted); }
  .btn.ghost:hover:not(:disabled) { background: var(--k-surface-2); color: var(--k-fg); }

  /* Segmented control */
  .seg {
    display: inline-flex; padding: 2px; border-radius: 9px;
    background: var(--k-surface-2); border: 1px solid var(--k-line);
  }
  .seg button {
    border: none; background: transparent; color: var(--k-muted);
    padding: 4px 10px; border-radius: 7px; font-size: 11.5px; font-weight: 550; cursor: pointer;
  }
  .seg button.active {
    background: var(--k-surface); color: var(--k-fg); box-shadow: var(--k-elev-sm);
  }

  /* Config sync card */
  .sync-grid {
    display: flex; flex-direction: column; gap: 10px;
  }
  .sync-path {
    font-family: var(--k-mono); font-size: 11px; color: var(--k-muted);
    background: var(--k-surface-2); border: 1px solid var(--k-line);
    padding: 7px 10px; border-radius: var(--k-radius-sm);
    word-break: break-all;
  }
  .sync-meta {
    display: flex; align-items: center; gap: 10px; flex-wrap: wrap;
    font-size: 12px;
  }
  .badge {
    display: inline-flex; align-items: center; gap: 5px;
    padding: 2px 8px; border-radius: 999px; font-size: 11px; font-weight: 600;
  }
  .badge.ok { color: var(--k-ok); background: var(--k-ok-soft); }
  .badge.warn { color: var(--k-warn); background: var(--k-warn-soft); }
  .badge.danger { color: var(--k-danger); background: var(--k-danger-soft); }
  .badge.neutral { color: var(--k-muted); background: var(--k-surface-2); }

  .toggle-line {
    display: inline-flex; align-items: center; gap: 7px; font-size: 12px; color: var(--k-fg-2); cursor: pointer;
  }

  /* Keys list */
  .key-list { display: flex; flex-direction: column; gap: 7px; margin-bottom: 11px; }
  .key-item {
    display: flex; align-items: center; gap: 8px; flex-wrap: wrap;
    padding: 8px 10px; border-radius: var(--k-radius-sm);
    background: var(--k-surface-2); border: 1px solid var(--k-line);
  }
  .key-val { font-family: var(--k-mono); font-size: 12px; word-break: break-all; }
  .key-label {
    font-size: 10.5px; padding: 1px 7px; border-radius: 999px;
    background: var(--k-accent-soft); color: var(--k-accent); font-weight: 600;
  }
  .empty {
    padding: 16px; text-align: center; color: var(--k-muted); font-size: 12px;
    background: var(--k-surface-2); border: 1px dashed var(--k-line-2); border-radius: var(--k-radius-sm);
  }

  /* Models list */
  .models-toolbar { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-bottom: 10px; }
  .model-list { display: flex; flex-direction: column; gap: 7px; }
  .model-row {
    display: flex; align-items: center; gap: 10px; flex-wrap: wrap;
    padding: 9px 11px; border-radius: var(--k-radius-sm);
    background: var(--k-surface-2); border: 1px solid var(--k-line);
    transition: border-color .12s, background .12s;
  }
  .model-row.enabled { border-color: var(--k-accent-line); background: color-mix(in srgb, var(--k-accent-soft) 35%, var(--k-surface-2)); }
  .model-check { width: 16px; height: 16px; accent-color: var(--k-accent); cursor: pointer; flex: none; }
  .model-icon {
    width: 26px; height: 26px; border-radius: 7px; flex: none;
    background: var(--k-surface); border: 1px solid var(--k-line);
    display: grid; place-items: center; overflow: hidden;
    font-size: 11px; font-weight: 700; color: var(--k-accent);
  }
  .model-icon img, .model-icon svg { width: 18px; height: 18px; object-fit: contain; display: block; }
  .model-main { flex: 1; min-width: 150px; }
  .model-name { font-weight: 600; font-size: 12.5px; line-height: 1.25; }
  .model-id { font-family: var(--k-mono); font-size: 10.5px; color: var(--k-muted); word-break: break-all; }
  .model-tags { display: flex; align-items: center; gap: 5px; flex-wrap: wrap; margin-top: 3px; }
  .tag {
    font-family: var(--k-mono); font-size: 10px; padding: 1px 6px; border-radius: 5px;
    background: var(--k-surface); border: 1px solid var(--k-line); color: var(--k-muted);
  }
  .tag.think { color: var(--k-accent); border-color: var(--k-accent-line); background: var(--k-accent-soft); }
  .model-actions { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
  .test-res { font-family: var(--k-mono); font-size: 10.5px; }
  .test-res.ok { color: var(--k-ok); }
  .test-res.fail { color: var(--k-danger); }

  /* Modal & Toast (replaces JS alert/confirm) */
  .modal-backdrop {
    position: fixed; inset: 0; background: rgba(0, 0, 0, .52);
    display: none; align-items: center; justify-content: center; padding: 16px; z-index: 100;
  }
  .modal-backdrop.open { display: flex; }
  .modal {
    width: 100%; max-width: 440px; background: var(--k-surface);
    border: 1px solid var(--k-line-2); border-radius: var(--k-radius);
    box-shadow: var(--k-elev); overflow: hidden;
  }
  .modal-head {
    display: flex; align-items: center; justify-content: space-between;
    padding: 12px 14px; border-bottom: 1px solid var(--k-line); font-weight: 650;
  }
  .modal-body { padding: 14px; display: flex; flex-direction: column; gap: 11px; }
  .modal-foot {
    display: flex; align-items: center; justify-content: flex-end; gap: 8px;
    padding: 10px 14px; border-top: 1px solid var(--k-line); background: var(--k-surface-2);
  }
  .chips { display: flex; gap: 6px; flex-wrap: wrap; }
  .chip {
    padding: 4px 10px; border-radius: 999px; font-size: 11.5px; font-weight: 600;
    border: 1px solid var(--k-line-2); background: var(--k-surface-2); color: var(--k-muted); cursor: pointer;
  }
  .chip.active { background: var(--k-accent-soft); color: var(--k-accent); border-color: var(--k-accent-line); }

  .toast-wrap {
    position: fixed; right: 14px; bottom: 14px; z-index: 200;
    display: flex; flex-direction: column; gap: 8px; max-width: 340px;
  }
  .toast {
    padding: 9px 13px; border-radius: 10px; font-size: 12px; font-weight: 500;
    background: var(--k-surface); color: var(--k-fg);
    border: 1px solid var(--k-line-2); box-shadow: var(--k-elev);
  }
  .toast.ok { border-color: var(--k-ok); }
  .toast.error { border-color: var(--k-danger); color: var(--k-danger); }
</style>
</head>
<body>
  <header class="hero">
    <div class="hero-row">
      <div class="avatar"><img src="${logoUri.toString()}" alt="Kira AI" /></div>
      <div>
        <div class="hero-title">Kira AI Studio</div>
        <div class="hero-sub" id="heroSub">VS Code Copilot Chat</div>
      </div>
      <div class="hero-spacer"></div>
      <div class="hero-pills">
        <span class="pill" id="proxyPill"><span class="dot" id="proxyDot"></span><span id="proxyText">...</span></span>
        <span class="pill mono" id="modelCounter">0/0</span>
        <button class="btn sm" id="langBtn" title="Switch language">VI</button>
        ${isSidebar ? '<button class="btn sm primary" id="openFullBtn">Studio ↗</button>' : ''}
      </div>
    </div>
  </header>

  <main>
    <!-- VS Code Config Sync Panel -->
    <section class="panel">
      <div class="panel-head">
        <div class="panel-title" id="syncPanelTitle">VS Code Config</div>
        <span class="badge neutral" id="syncBadge">...</span>
        <div class="spacer"></div>
        <div class="seg" id="modeSeg">
          <button type="button" data-mode="proxy" id="modeProxyBtn">Proxy</button>
          <button type="button" data-mode="direct" id="modeDirectBtn">Direct</button>
        </div>
      </div>
      <div class="panel-body sync-grid">
        <p class="hint" id="syncHint"></p>
        <div class="sync-path" id="syncPath"></div>
        <div class="sync-meta">
          <label class="toggle-line">
            <input type="checkbox" id="autoSyncCheck" />
            <span id="autoSyncLabel">Auto-sync</span>
          </label>
          <label class="toggle-line">
            <input type="checkbox" id="legacySyncCheck" />
            <span id="legacySyncLabel">Legacy customOAIModels</span>
          </label>
        </div>
        <div class="row">
          <button class="btn primary" id="syncNowBtn">Sync</button>
          <button class="btn" id="openConfigBtn">Open JSON</button>
          <button class="btn danger" id="unsyncBtn">Remove</button>
        </div>
      </div>
    </section>

    <!-- API Keys Panel -->
    <section class="panel">
      <div class="panel-head">
        <div class="panel-title"><span id="keysPanelTitle">API Keys</span> <span class="count-badge" id="keysCount">0</span></div>
        <div class="spacer"></div>
        <div class="seg" id="rotSeg">
          <button type="button" data-rot="round_robin" id="rotRRBtn">Round-robin</button>
          <button type="button" data-rot="random" id="rotRandBtn">Random</button>
        </div>
      </div>
      <div class="panel-body">
        <p class="hint" id="keysHint"></p>
        <div class="key-list" id="keyList"></div>
        <div class="row">
          <input class="input" type="password" id="keyInput" placeholder="sk-…" autocomplete="off" />
          <input class="input label-input" type="text" id="keyLabelInput" placeholder="Label" />
          <button class="btn primary" id="addKeyBtn">Add key</button>
        </div>
      </div>
    </section>

    <!-- Models Panel -->
    <section class="panel">
      <div class="panel-head">
        <div class="panel-title"><span id="modelsPanelTitle">Models</span> <span class="count-badge" id="modelsCount">0</span></div>
        <div class="spacer"></div>
        <button class="btn sm" id="refreshBtn">Refresh</button>
        <button class="btn sm" id="enableAllBtn">Enable all</button>
        <button class="btn sm primary" id="saveModelsBtn">Save &amp; Sync</button>
      </div>
      <div class="panel-body">
        <p class="hint" id="modelsHint"></p>
        <div class="models-toolbar">
          <input class="input" type="search" id="searchInput" placeholder="Search models…" />
        </div>
        <div class="model-list" id="modelList"></div>
      </div>
    </section>
  </main>

  <!-- Thinking Effort Modal -->
  <div class="modal-backdrop" id="thinkModal">
    <div class="modal" role="dialog" aria-modal="true">
      <div class="modal-head">
        <span id="thinkModalTitle">Thinking effort</span>
        <button class="btn sm ghost" id="thinkCloseBtn">✕</button>
      </div>
      <div class="modal-body">
        <div class="model-id" id="thinkModelId"></div>
        <label class="toggle-line">
          <input type="checkbox" id="thinkEnableCheck" />
          <span id="thinkEnableLabel">Enable thinking</span>
        </label>
        <div id="thinkOptionsWrap" style="display:flex;flex-direction:column;gap:10px;">
          <div>
            <div class="hint" style="margin-bottom:6px;" id="thinkEffortsHint"></div>
            <div class="chips" id="thinkChips"></div>
          </div>
          <input class="input" type="text" id="thinkEffortsInput" placeholder="low, medium, high, xhigh" />
          <div class="row">
            <label for="thinkDefaultSelect" style="font-size:12px;" id="thinkDefaultLabel">Default level</label>
            <select class="input" id="thinkDefaultSelect" style="flex:1;"></select>
          </div>
        </div>
      </div>
      <div class="modal-foot">
        <button class="btn sm" id="thinkResetBtn">Reset 4 levels</button>
        <div class="spacer"></div>
        <button class="btn sm" id="thinkCancelBtn">Cancel</button>
        <button class="btn sm primary" id="thinkSaveBtn">Save</button>
      </div>
    </div>
  </div>

  <!-- Custom Confirm Popup Modal -->
  <div class="modal-backdrop" id="confirmModal">
    <div class="modal" role="dialog" aria-modal="true">
      <div class="modal-head">
        <span id="confirmTitle">Confirm</span>
        <button class="btn sm ghost" id="confirmCloseBtn">✕</button>
      </div>
      <div class="modal-body">
        <div id="confirmMessage" style="font-size:12.5px;"></div>
      </div>
      <div class="modal-foot">
        <button class="btn sm" id="confirmCancelBtn">Cancel</button>
        <button class="btn sm danger" id="confirmOkBtn">Confirm</button>
      </div>
    </div>
  </div>

  <div class="toast-wrap" id="toastWrap"></div>

<script nonce="${nonce}">
(function () {
  const vscode = acquireVsCodeApi();

  const I18N = {
    vi: {
      heroSub: 'Đồng bộ model Kira AI vào VS Code Copilot Chat',
      proxyOnline: 'Proxy đang chạy',
      proxyOffline: 'Proxy chưa chạy',
      directMode: 'Kết nối trực tiếp',
      syncTitle: 'Cấu hình VS Code',
      synced: 'Đã đồng bộ',
      notSynced: 'Chưa đồng bộ',
      syncHintProxy: 'Ghi an toàn vào chatLanguageModels.json qua local proxy — API key được mã hoá trong VS Code SecretStorage, hỗ trợ xoay vòng nhiều key & thinking effort.',
      syncHintDirect: 'Ghi trực tiếp endpoint https://kiraai.vn/api/v1/chat/completions vào chatLanguageModels.json (không cần proxy cục bộ).',
      autoSync: 'Tự động đồng bộ khi lưu',
      legacySync: 'Đồng bộ thêm legacy customOAIModels',
      syncNow: 'Đồng bộ ngay',
      openConfig: 'Mở file JSON',
      unsync: 'Gỡ khỏi config',
      keysTitle: 'API Keys',
      keysHint: 'Thêm một hoặc nhiều API key từ kiraai.vn. Key được lưu mã hoá trong VS Code SecretStorage và xoay vòng tự động.',
      keyPlaceholder: 'Dán API key Kira (sk-…)',
      keyLabel: 'Nhãn (tuỳ chọn)',
      addKey: 'Thêm key',
      noKeys: 'Chưa có API key — hãy dán key bên dưới để tải danh mục model.',
      reveal: 'Hiện',
      hide: 'Ẩn',
      del: 'Xoá',
      rotRR: 'Theo thứ tự',
      rotRand: 'Ngẫu nhiên',
      modelsTitle: 'Models',
      modelsHint: 'Context window và max output lấy trực tiếp từ API Kira. Bật các model bạn muốn dùng trong Copilot Chat.',
      searchPlaceholder: 'Tìm theo tên hoặc ID model…',
      refresh: 'Làm mới',
      enableAll: 'Bật tất cả',
      disableAll: 'Tắt tất cả',
      saveSync: 'Lưu & Đồng bộ',
      noModels: 'Chưa có model — hãy thêm API key hoặc bấm Làm mới.',
      noMatch: 'Không có model nào khớp từ khoá tìm kiếm.',
      edit: 'Thinking',
      test: 'Test',
      testing: 'Đang test…',
      thinkOff: 'Thinking: Tắt',
      thinkTitle: 'Cấu hình Thinking effort',
      thinkEnable: 'Bật thinking (inject reasoning_effort qua Proxy)',
      thinkEffortsHint: 'Bấm để chọn nhanh hoặc nhập cách nhau bằng dấu phẩy (vd: low, high, max).',
      thinkDefault: 'Mức mặc định',
      thinkReset: 'Mặc định 4 mức',
      cancel: 'Huỷ',
      save: 'Lưu',
      confirmTitle: 'Xác nhận',
      confirmDeleteKey: 'Bạn có chắc muốn xoá API key này không?',
      confirmUnsync: 'Gỡ toàn bộ model Kira AI khỏi file chatLanguageModels.json? Các provider khác (như Copilot) sẽ được giữ nguyên.',
      needKey: 'Vui lòng dán API key Kira trước.',
    },
    en: {
      heroSub: 'Sync Kira AI models into VS Code Copilot Chat',
      proxyOnline: 'Proxy online',
      proxyOffline: 'Proxy offline',
      directMode: 'Direct mode',
      syncTitle: 'VS Code Config',
      synced: 'In sync',
      notSynced: 'Not synced',
      syncHintProxy: 'Safely merges into chatLanguageModels.json via local loopback proxy — keeps keys encrypted in VS Code SecretStorage and enables multi-key rotation & thinking effort.',
      syncHintDirect: 'Writes https://kiraai.vn/api/v1/chat/completions directly into chatLanguageModels.json without local proxy.',
      autoSync: 'Auto-sync on save',
      legacySync: 'Also sync legacy customOAIModels',
      syncNow: 'Sync now',
      openConfig: 'Open JSON',
      unsync: 'Remove',
      keysTitle: 'API Keys',
      keysHint: 'Add one or more Kira AI keys. Keys are encrypted in VS Code SecretStorage and rotated automatically.',
      keyPlaceholder: 'Paste Kira API key (sk-…)',
      keyLabel: 'Label (optional)',
      addKey: 'Add key',
      noKeys: 'No API keys yet — paste a key below to load the Kira model catalog.',
      reveal: 'Reveal',
      hide: 'Hide',
      del: 'Delete',
      rotRR: 'Round-robin',
      rotRand: 'Random',
      modelsTitle: 'Models',
      modelsHint: 'Context window and max output come directly from Kira API. Enable the models you want in Copilot Chat.',
      searchPlaceholder: 'Search models by name or ID…',
      refresh: 'Refresh',
      enableAll: 'Enable all',
      disableAll: 'Disable all',
      saveSync: 'Save & Sync',
      noModels: 'No models loaded yet — add an API key or click Refresh.',
      noMatch: 'No models match your search.',
      edit: 'Thinking',
      test: 'Test',
      testing: 'Testing…',
      thinkOff: 'Thinking: Off',
      thinkTitle: 'Thinking effort',
      thinkEnable: 'Enable thinking (injects reasoning_effort via Proxy)',
      thinkEffortsHint: 'Click chips or type comma-separated levels (e.g. low, high, max).',
      thinkDefault: 'Default level',
      thinkReset: 'Reset 4 levels',
      cancel: 'Cancel',
      save: 'Save',
      confirmTitle: 'Confirm',
      confirmDeleteKey: 'Delete this API key?',
      confirmUnsync: 'Remove Kira AI models from chatLanguageModels.json? Other providers (like Copilot) remain untouched.',
      needKey: 'Please paste a Kira API key first.',
    }
  };

  let state = null;
  let draftEnabled = new Set();
  let revealedKeys = {};
  let testResults = {};
  let testingIds = new Set();
  let editingModelId = null;
  let pendingConfirm = null;

  function t(key) {
    const lang = state?.language === 'en' ? 'en' : 'vi';
    return (I18N[lang] && I18N[lang][key]) || I18N.en[key] || key;
  }

  function applyVsCodeTheme() {
    const isDark =
      document.body.classList.contains('vscode-dark') ||
      document.body.classList.contains('vscode-high-contrast');
    document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
  }
  applyVsCodeTheme();
  new MutationObserver(applyVsCodeTheme).observe(document.body, {
    attributes: true,
    attributeFilter: ['class'],
  });

  function showToast(msg, kind = 'ok') {
    const wrap = document.getElementById('toastWrap');
    const el = document.createElement('div');
    el.className = 'toast ' + kind;
    el.textContent = msg;
    wrap.appendChild(el);
    setTimeout(() => {
      el.remove();
    }, 3600);
  }

  function openConfirm(message, onOk) {
    pendingConfirm = onOk;
    document.getElementById('confirmTitle').textContent = t('confirmTitle');
    document.getElementById('confirmMessage').textContent = message;
    document.getElementById('confirmCancelBtn').textContent = t('cancel');
    document.getElementById('confirmOkBtn').textContent = t('del');
    document.getElementById('confirmModal').classList.add('open');
  }

  function closeConfirm() {
    pendingConfirm = null;
    document.getElementById('confirmModal').classList.remove('open');
  }

  function fmtTokens(n) {
    if (!n || n <= 0) return '-';
    if (n >= 1000000) return (n / 1000000).toFixed(n % 1000000 === 0 ? 0 : 1) + 'M';
    if (n >= 1000) return Math.round(n / 1000) + 'K';
    return String(n);
  }

  function escapeHtml(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function render() {
    if (!state) return;

    document.getElementById('heroSub').textContent = t('heroSub');
    document.getElementById('langBtn').textContent = state.language === 'vi' ? 'VI' : 'EN';

    // Proxy/mode pill
    const dot = document.getElementById('proxyDot');
    const proxyText = document.getElementById('proxyText');
    if (state.connectionMode === 'direct') {
      dot.className = 'dot online';
      proxyText.textContent = t('directMode');
    } else if (state.proxyRunning) {
      dot.className = 'dot online';
      proxyText.textContent = t('proxyOnline') + ' :' + state.proxyPort;
    } else {
      dot.className = 'dot offline';
      proxyText.textContent = t('proxyOffline');
    }

    const totalModels = state.models.length;
    const enabledCount = state.models.filter((m) => draftEnabled.has(m.id)).length;
    document.getElementById('modelCounter').textContent = enabledCount + '/' + totalModels;

    // Sync section
    document.getElementById('syncPanelTitle').textContent = t('syncTitle');
    const syncBadge = document.getElementById('syncBadge');
    if (state.syncStatus.note) {
      syncBadge.className = 'badge danger';
      syncBadge.textContent = state.syncStatus.note;
    } else if (state.syncStatus.inSync) {
      syncBadge.className = 'badge ok';
      syncBadge.textContent = t('synced') + ' (' + state.syncStatus.syncedModelCount + ')';
    } else {
      syncBadge.className = 'badge warn';
      syncBadge.textContent = t('notSynced');
    }
    document.getElementById('syncHint').textContent =
      state.connectionMode === 'proxy' ? t('syncHintProxy') : t('syncHintDirect');
    document.getElementById('syncPath').textContent = state.syncStatus.configPath;
    document.getElementById('modeProxyBtn').classList.toggle('active', state.connectionMode === 'proxy');
    document.getElementById('modeDirectBtn').classList.toggle('active', state.connectionMode === 'direct');
    document.getElementById('autoSyncCheck').checked = Boolean(state.autoSync);
    document.getElementById('autoSyncLabel').textContent = t('autoSync');
    document.getElementById('legacySyncCheck').checked = Boolean(state.syncLegacyCustomOAIModels);
    document.getElementById('legacySyncLabel').textContent = t('legacySync');
    document.getElementById('syncNowBtn').textContent = t('syncNow');
    document.getElementById('openConfigBtn').textContent = t('openConfig');
    document.getElementById('unsyncBtn').textContent = t('unsync');

    // Keys section
    document.getElementById('keysPanelTitle').textContent = t('keysTitle');
    document.getElementById('keysCount').textContent = String(state.keys.length);
    document.getElementById('keysHint').textContent = t('keysHint');
    document.getElementById('keyInput').placeholder = t('keyPlaceholder');
    document.getElementById('keyLabelInput').placeholder = t('keyLabel');
    document.getElementById('addKeyBtn').textContent = t('addKey');
    document.getElementById('rotRRBtn').textContent = t('rotRR');
    document.getElementById('rotRandBtn').textContent = t('rotRand');
    document.getElementById('rotRRBtn').classList.toggle('active', state.rotation === 'round_robin');
    document.getElementById('rotRandBtn').classList.toggle('active', state.rotation === 'random');

    const keyList = document.getElementById('keyList');
    if (state.keys.length === 0) {
      keyList.innerHTML = '<div class="empty">' + escapeHtml(t('noKeys')) + '</div>';
    } else {
      keyList.innerHTML = state.keys
        .map((k) => {
          const shown = revealedKeys[k.id] || k.masked;
          const isRev = Boolean(revealedKeys[k.id]);
          return (
            '<div class="key-item">' +
            '<span class="key-val">' + escapeHtml(shown) + '</span>' +
            (k.label ? '<span class="key-label">' + escapeHtml(k.label) + '</span>' : '') +
            '<div class="spacer"></div>' +
            '<button class="btn sm" data-action="reveal" data-id="' + escapeHtml(k.id) + '">' +
            escapeHtml(isRev ? t('hide') : t('reveal')) +
            '</button>' +
            '<button class="btn sm danger" data-action="delKey" data-id="' + escapeHtml(k.id) + '">' +
            escapeHtml(t('del')) +
            '</button>' +
            '</div>'
          );
        })
        .join('');
    }

    // Models section
    document.getElementById('modelsPanelTitle').textContent = t('modelsTitle');
    document.getElementById('modelsCount').textContent = String(totalModels);
    document.getElementById('modelsHint').textContent = t('modelsHint');
    document.getElementById('searchInput').placeholder = t('searchPlaceholder');
    document.getElementById('refreshBtn').textContent = t('refresh');
    const allEnabled = totalModels > 0 && enabledCount === totalModels;
    document.getElementById('enableAllBtn').textContent = allEnabled ? t('disableAll') : t('enableAll');
    document.getElementById('saveModelsBtn').textContent = t('saveSync');

    renderModels();
  }

  function renderModels() {
    if (!state) return;
    const listEl = document.getElementById('modelList');
    if (state.models.length === 0) {
      listEl.innerHTML = '<div class="empty">' + escapeHtml(t('noModels')) + '</div>';
      return;
    }

    const q = (document.getElementById('searchInput').value || '').trim().toLowerCase();
    const filtered = state.models.filter((m) => {
      if (!q) return true;
      return (
        m.id.toLowerCase().includes(q) ||
        m.name.toLowerCase().includes(q) ||
        (m.group || '').toLowerCase().includes(q)
      );
    });

    if (filtered.length === 0) {
      listEl.innerHTML = '<div class="empty">' + escapeHtml(t('noMatch')) + '</div>';
      return;
    }

    listEl.innerHTML = filtered
      .map((m) => {
        const checked = draftEnabled.has(m.id);
        const iconHtml = m.iconSvg
          ? m.iconSvg
          : m.iconUrl
          ? '<img src="' + escapeHtml(m.iconUrl) + '" alt="" />'
          : escapeHtml((m.name || m.id).slice(0, 2).toUpperCase());

        const inputsHtml = (m.inputs || ['text'])
          .map((inp) => '<span class="tag">' + escapeHtml(inp) + '</span>')
          .join('');

        const thinkLabel =
          m.thinking && m.thinking.mode === 'enabled' && m.thinking.defaultLevel
            ? 'Thinking: ' + m.thinking.defaultLevel
            : t('thinkOff');

        const isTesting = testingIds.has(m.id);
        const tr = testResults[m.id];
        const testHtml = isTesting
          ? '<span class="test-res">' + escapeHtml(t('testing')) + '</span>'
          : tr
          ? tr.ok
            ? '<span class="test-res ok">OK · ' + tr.latencyMs + 'ms</span>'
            : '<span class="test-res fail" title="' + escapeHtml(tr.error || '') + '">ERR</span>'
          : '';

        return (
          '<div class="model-row ' + (checked ? 'enabled' : '') + '">' +
          '<input class="model-check" type="checkbox" data-action="toggleModel" data-id="' +
          escapeHtml(m.id) +
          '" ' +
          (checked ? 'checked' : '') +
          ' />' +
          '<div class="model-icon">' + iconHtml + '</div>' +
          '<div class="model-main">' +
          '<div class="model-name">' + escapeHtml(m.name) + '</div>' +
          '<div class="model-id">' + escapeHtml(m.id) + '</div>' +
          '<div class="model-tags">' +
          '<span class="tag">Ctx ' + fmtTokens(m.contextWindow) + '</span>' +
          '<span class="tag">Out ' + fmtTokens(m.maxOutputTokens) + '</span>' +
          inputsHtml +
          '<span class="tag think">' + escapeHtml(thinkLabel) + '</span>' +
          '</div>' +
          '</div>' +
          '<div class="model-actions">' +
          testHtml +
          '<button class="btn sm" data-action="editThink" data-id="' + escapeHtml(m.id) + '">' +
          escapeHtml(t('edit')) +
          '</button>' +
          '<button class="btn sm" data-action="testModel" data-id="' + escapeHtml(m.id) + '"' +
          (isTesting ? ' disabled' : '') +
          '>' +
          escapeHtml(t('test')) +
          '</button>' +
          '</div>' +
          '</div>'
        );
      })
      .join('');
  }

  // Thinking Modal
  const STANDARD_EFFORTS = ['low', 'medium', 'high', 'xhigh'];

  function openThinkModal(modelId) {
    const model = state?.models.find((m) => m.id === modelId);
    if (!model) return;
    editingModelId = modelId;
    const th = model.thinking || { mode: 'enabled', efforts: [...STANDARD_EFFORTS], defaultLevel: 'high' };

    document.getElementById('thinkModalTitle').textContent = t('thinkTitle');
    document.getElementById('thinkModelId').textContent = model.name + ' (' + model.id + ')';
    document.getElementById('thinkEnableLabel').textContent = t('thinkEnable');
    document.getElementById('thinkEffortsHint').textContent = t('thinkEffortsHint');
    document.getElementById('thinkDefaultLabel').textContent = t('thinkDefault');
    document.getElementById('thinkResetBtn').textContent = t('thinkReset');
    document.getElementById('thinkCancelBtn').textContent = t('cancel');
    document.getElementById('thinkSaveBtn').textContent = t('save');

    const enableCheck = document.getElementById('thinkEnableCheck');
    enableCheck.checked = th.mode !== 'disabled';
    document.getElementById('thinkEffortsInput').value = (th.efforts || STANDARD_EFFORTS).join(', ');
    syncThinkModalControls(th.defaultLevel || 'high');
    document.getElementById('thinkModal').classList.add('open');
  }

  function parseEffortsInput() {
    return document
      .getElementById('thinkEffortsInput')
      .value.split(',')
      .map((s) => s.trim().toLowerCase())
      .filter((s, i, arr) => s && arr.indexOf(s) === i);
  }

  function syncThinkModalControls(preferredDefault) {
    const enabled = document.getElementById('thinkEnableCheck').checked;
    document.getElementById('thinkOptionsWrap').style.display = enabled ? 'flex' : 'none';
    const efforts = parseEffortsInput();
    const chipsEl = document.getElementById('thinkChips');
    chipsEl.innerHTML = STANDARD_EFFORTS.map((e) => {
      const active = efforts.includes(e);
      return '<button type="button" class="chip ' + (active ? 'active' : '') + '" data-chip="' + e + '">' + e + '</button>';
    }).join('');

    const sel = document.getElementById('thinkDefaultSelect');
    const cur = preferredDefault || sel.value;
    sel.innerHTML = (efforts.length ? efforts : ['high'])
      .map((e) => '<option value="' + escapeHtml(e) + '">' + escapeHtml(e) + '</option>')
      .join('');
    if (efforts.includes(cur)) {
      sel.value = cur;
    }
  }

  function closeThinkModal() {
    editingModelId = null;
    document.getElementById('thinkModal').classList.remove('open');
  }

  // Event bindings
  const openFullBtn = document.getElementById('openFullBtn');
  if (openFullBtn) {
    openFullBtn.addEventListener('click', () => vscode.postMessage({ type: 'openFullStudio' }));
  }

  document.getElementById('langBtn').addEventListener('click', () => {
    const next = state?.language === 'vi' ? 'en' : 'vi';
    vscode.postMessage({ type: 'setLanguage', language: next });
  });

  document.getElementById('modeSeg').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-mode]');
    if (!btn) return;
    vscode.postMessage({ type: 'setConnectionMode', mode: btn.dataset.mode });
  });

  document.getElementById('autoSyncCheck').addEventListener('change', (e) => {
    vscode.postMessage({ type: 'setAutoSync', enabled: e.target.checked });
  });

  document.getElementById('legacySyncCheck').addEventListener('change', (e) => {
    vscode.postMessage({ type: 'setLegacySync', enabled: e.target.checked });
  });

  document.getElementById('syncNowBtn').addEventListener('click', () => {
    vscode.postMessage({ type: 'saveAndSync', enabledIds: Array.from(draftEnabled) });
  });

  document.getElementById('openConfigBtn').addEventListener('click', () => {
    vscode.postMessage({ type: 'openConfigFile' });
  });

  document.getElementById('unsyncBtn').addEventListener('click', () => {
    openConfirm(t('confirmUnsync'), () => {
      vscode.postMessage({ type: 'unsyncConfig' });
    });
  });

  document.getElementById('rotSeg').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-rot]');
    if (!btn) return;
    vscode.postMessage({ type: 'setRotation', rotation: btn.dataset.rot });
  });

  document.getElementById('addKeyBtn').addEventListener('click', () => {
    const keyInput = document.getElementById('keyInput');
    const labelInput = document.getElementById('keyLabelInput');
    const key = keyInput.value.trim();
    if (!key) {
      showToast(t('needKey'), 'error');
      return;
    }
    vscode.postMessage({ type: 'addKey', key, label: labelInput.value.trim() });
    keyInput.value = '';
    labelInput.value = '';
  });

  document.getElementById('keyList').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-action]');
    if (!btn) return;
    const id = btn.dataset.id;
    if (btn.dataset.action === 'reveal') {
      if (revealedKeys[id]) {
        delete revealedKeys[id];
        render();
      } else {
        vscode.postMessage({ type: 'revealKey', id });
      }
    } else if (btn.dataset.action === 'delKey') {
      openConfirm(t('confirmDeleteKey'), () => {
        vscode.postMessage({ type: 'deleteKey', id });
      });
    }
  });

  document.getElementById('searchInput').addEventListener('input', () => renderModels());

  document.getElementById('refreshBtn').addEventListener('click', () => {
    vscode.postMessage({ type: 'refreshModels' });
  });

  document.getElementById('enableAllBtn').addEventListener('click', () => {
    if (!state) return;
    const allEnabled = state.models.length > 0 && state.models.every((m) => draftEnabled.has(m.id));
    if (allEnabled) {
      draftEnabled.clear();
    } else {
      state.models.forEach((m) => draftEnabled.add(m.id));
    }
    render();
  });

  document.getElementById('saveModelsBtn').addEventListener('click', () => {
    vscode.postMessage({ type: 'saveAndSync', enabledIds: Array.from(draftEnabled) });
  });

  document.getElementById('modelList').addEventListener('change', (e) => {
    const el = e.target.closest('input[data-action="toggleModel"]');
    if (!el) return;
    const id = el.dataset.id;
    if (el.checked) draftEnabled.add(id);
    else draftEnabled.delete(id);
    render();
  });

  document.getElementById('modelList').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-action]');
    if (!btn) return;
    const id = btn.dataset.id;
    if (btn.dataset.action === 'editThink') {
      openThinkModal(id);
    } else if (btn.dataset.action === 'testModel') {
      testingIds.add(id);
      renderModels();
      vscode.postMessage({ type: 'testModel', modelId: id });
    }
  });

  // Thinking modal events
  document.getElementById('thinkEnableCheck').addEventListener('change', () => syncThinkModalControls());
  document.getElementById('thinkEffortsInput').addEventListener('input', () => syncThinkModalControls());
  document.getElementById('thinkChips').addEventListener('click', (e) => {
    const chip = e.target.closest('button[data-chip]');
    if (!chip) return;
    const val = chip.dataset.chip;
    const cur = parseEffortsInput();
    const next = cur.includes(val) ? cur.filter((x) => x !== val) : [...cur, val];
    document.getElementById('thinkEffortsInput').value = next.join(', ');
    syncThinkModalControls();
  });
  document.getElementById('thinkResetBtn').addEventListener('click', () => {
    document.getElementById('thinkEnableCheck').checked = true;
    document.getElementById('thinkEffortsInput').value = STANDARD_EFFORTS.join(', ');
    syncThinkModalControls('high');
  });
  document.getElementById('thinkCloseBtn').addEventListener('click', closeThinkModal);
  document.getElementById('thinkCancelBtn').addEventListener('click', closeThinkModal);
  document.getElementById('thinkSaveBtn').addEventListener('click', () => {
    if (!editingModelId) return;
    const enabled = document.getElementById('thinkEnableCheck').checked;
    const efforts = parseEffortsInput();
    const defaultLevel = document.getElementById('thinkDefaultSelect').value || efforts[0] || '';
    vscode.postMessage({
      type: 'saveThinking',
      modelId: editingModelId,
      thinking: {
        mode: enabled && efforts.length ? 'enabled' : 'disabled',
        efforts,
        defaultLevel,
      },
    });
    closeThinkModal();
  });

  // Confirm modal events
  document.getElementById('confirmCloseBtn').addEventListener('click', closeConfirm);
  document.getElementById('confirmCancelBtn').addEventListener('click', closeConfirm);
  document.getElementById('confirmOkBtn').addEventListener('click', () => {
    const cb = pendingConfirm;
    closeConfirm();
    if (cb) cb();
  });

  // Messages from extension
  window.addEventListener('message', (event) => {
    const msg = event.data;
    if (!msg) return;
    if (msg.type === 'state') {
      state = msg.state;
      draftEnabled = new Set((state.models || []).filter((m) => m.enabled).map((m) => m.id));
      render();
    } else if (msg.type === 'toast') {
      showToast(msg.message, msg.kind || 'ok');
    } else if (msg.type === 'keyRevealed') {
      if (msg.id && msg.key) {
        revealedKeys[msg.id] = msg.key;
        render();
      }
    } else if (msg.type === 'testResult') {
      const r = msg.result;
      if (r && r.modelId) {
        testingIds.delete(r.modelId);
        testResults[r.modelId] = r;
        renderModels();
        if (r.ok) {
          showToast(r.modelId + ': OK (' + r.latencyMs + 'ms)', 'ok');
        } else {
          showToast(r.modelId + ': ' + (r.error || 'Failed'), 'error');
        }
      }
    }
  });

  vscode.postMessage({ type: 'ready' });
})();
</script>
</body>
</html>`;
}
