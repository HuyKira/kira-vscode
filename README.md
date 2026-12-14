<p align="center">
  <img src="https://raw.githubusercontent.com/HuyKira/kira-vscode/main/docs/images/logo.png" alt="Kira AI" width="76" />
</p>

<h1 align="center">kira-vscode</h1>

<p align="center">
  <strong>Bring Kira AI chat models into VS Code Copilot Chat with Kira Studio</strong>
</p>

<p align="center">
  <a href="README.vi.md">Tiếng Việt</a> ·
  <a href="#features">Features</a> ·
  <a href="#screenshots">Screenshots</a> ·
  <a href="#installation">Installation</a> ·
  <a href="#quick-start">Quick Start</a> ·
  <a href="#commands--settings">Commands &amp; Settings</a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/VS%20Code-%5E1.96.0-007ACC?logo=visualstudiocode&logoColor=white" alt="VS Code ^1.96.0" />
  <a href="https://marketplace.visualstudio.com/items?itemName=huykira.kira-vscode"><img src="https://img.shields.io/visual-studio-marketplace/v/huykira.kira-vscode?label=VS%20Code%20Marketplace&color=007ACC" alt="VS Code Marketplace Version" /></a>
  <a href="https://open-vsx.org/extension/huykira/kira-vscode"><img src="https://img.shields.io/open-vsx/v/huykira/kira-vscode?label=Open%20VSX&color=a60ee5" alt="Open VSX Version" /></a>
  <img src="https://img.shields.io/badge/license-MIT-green" alt="MIT License" />
</p>

---

**kira-vscode** is an open-source Visual Studio Code extension that brings [Kira AI](https://kiraai.vn) chat models directly into **GitHub Copilot Chat** via an integrated **Kira Studio** UI and safe config syncing into `chatLanguageModels.json`.

Paste your Kira API key once — the extension loads text chat models directly from `https://kiraai.vn/api/v1/models` with accurate context windows, max output limits, input capability tags, model icons, and per-model thinking effort controls.

## Features

- **Integrated Kira Studio UI**: available in the **Activity Bar (Sidebar)**, expandable as a full **Editor Tab**, and accessible from the **Status Bar**. Automatically adapts to VS Code dark/light/high-contrast themes with built-in **Vietnamese / English** switching.
- **Safe VS Code config sync**: cleanly merges a `KiraAI` provider into `chatLanguageModels.json` (auto-detected across VS Code, Insiders, and Cursor), creates a `.kira-vscode.bak` backup before the first write, uses atomic file replacement, and never touches other providers (such as `Copilot`). Optional sync to legacy `github.copilot.chat.customOAIModels` in `settings.json`.
- **Built-in loopback proxy (`127.0.0.1:24182`)**:
  - Stores all API keys encrypted in **VS Code SecretStorage** — real keys are never written in plain text to `chatLanguageModels.json`.
  - Supports **multi-key pool rotation** (**Round-robin** or **Random**).
  - Automatically injects per-model `reasoning_effort` (thinking effort) on chat completion requests.
  - Switchable to **Direct mode** (`https://kiraai.vn/api/v1/chat/completions`) at any time.
- **Live catalog management & testing**: search models, toggle models individually or in bulk, edit per-model thinking effort levels, and test live latency directly from Studio.
- **Zero runtime dependencies**: pure TypeScript bundled into a single ~50 KB `.vsix` package.

## Screenshots

<p align="center">
  <img src="https://raw.githubusercontent.com/HuyKira/kira-vscode/main/docs/images/studio.png" alt="Kira AI Studio in VS Code" width="820" />
</p>

<p align="center">
  <img src="https://raw.githubusercontent.com/HuyKira/kira-vscode/main/docs/images/thinking-modal.png" alt="Per-model Thinking effort modal" width="820" />
</p>

## Installation

### Option 1 — Install from Marketplace (Recommended)

- **VS Code**: search **`Kira AI Studio`** (`huykira.kira-vscode`) in Extensions, or install from [Visual Studio Marketplace](https://marketplace.visualstudio.com/items?itemName=huykira.kira-vscode).
- **Cursor / Windsurf / Antigravity IDE / VSCodium**: search **`Kira AI Studio`** in Extensions, or install from [Open VSX Registry](https://open-vsx.org/extension/huykira/kira-vscode).

```bash
code --install-extension huykira.kira-vscode
```

### Option 2 — Install from `.vsix` (GitHub Releases)

Download `kira-vscode-0.1.0.vsix` from [Releases](https://github.com/HuyKira/kira-vscode/releases) and install:

```bash
code --install-extension kira-vscode-0.1.0.vsix
```

Or in VS Code: **Extensions** (`Cmd+Shift+X` / `Ctrl+Shift+X`) → **`...`** → **Install from VSIX...**.

### Option 3 — Build from source

Requires **Node.js 20+**:

```bash
git clone https://github.com/HuyKira/kira-vscode.git
cd kira-vscode
npm install
npm run typecheck
npm run build
npm test
npm run package
code --install-extension kira-vscode-0.1.0.vsix
```

## Quick Start

1. Click the **Kira AI** icon in the VS Code **Activity Bar** (or click **`Kira AI`** in the bottom-right **Status Bar**).
2. Paste your API key from [kiraai.vn](https://kiraai.vn) and click **Add key** — Kira Studio automatically fetches the chat model catalog and syncs `chatLanguageModels.json`.
3. Toggle the models you want, click **Thinking** to customize per-model `reasoning_effort`, or click **Test** to verify latency.
4. Click **Save & Sync**, then pick your Kira AI model inside **GitHub Copilot Chat**.

## Commands & Settings

### Commands

| Command | Description |
|---|---|
| `Kira AI: Open Kira Studio` | Open Kira AI Studio in a full Editor Tab |
| `Kira AI: Sync Models to VS Code Config` | Sync enabled models into `chatLanguageModels.json` |
| `Kira AI: Refresh Model Catalog` | Reload chat models from `https://kiraai.vn/api/v1/models` |
| `Kira AI: Open chatLanguageModels.json` | Open the target VS Code model config file |
| `Kira AI: Remove Kira Models from VS Code Config` | Cleanly remove only the `KiraAI` provider entry |

### Settings

| Setting | Default | Description |
|---|---|---|
| `kira.baseUrl` | `https://kiraai.vn/api/v1` | Kira AI OpenAI-compatible API base URL |
| `kira.providerName` | `KiraAI` | Provider name written to `chatLanguageModels.json` |
| `kira.connectionMode` | `proxy` | `proxy` (loopback proxy + SecretStorage) or `direct` |
| `kira.proxyPort` | `24182` | Loopback port on `127.0.0.1` for the built-in proxy |
| `kira.autoSync` | `true` | Automatically sync config on changes in Studio |
| `kira.syncLegacyCustomOAIModels` | `false` | Also sync `github.copilot.chat.customOAIModels` in `settings.json` |
| `kira.language` | `auto` | Studio UI language (`auto`, `vi`, `en`) |
| `kira.chatLanguageModelsPath` | `""` | Optional custom path override for `chatLanguageModels.json` |

## Security

- **Loopback-only proxy**: binds strictly to `127.0.0.1` (never exposed to LAN).
- **Encrypted key storage**: API keys are stored in VS Code `SecretStorage` (macOS Keychain / Windows DPAPI / Linux Secret Service) and masked in the UI.
- **Safe config edits**: atomic writes, automatic `.kira-vscode.bak` backup, and strict preservation of unrelated entries.

## License

MIT — see [LICENSE](LICENSE).
