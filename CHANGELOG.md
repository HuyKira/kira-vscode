# Changelog

## v0.1.0 — 2026-12-13

- Initial release of **Kira AI Studio** for VS Code (`kira-vscode`).
- Integrated **Kira Studio** webview in Activity Bar Sidebar, full Editor Tab, and Status Bar with dark/light theme sync and VI/EN i18n.
- Safe atomic merge & backup sync into VS Code `chatLanguageModels.json` (plus optional legacy `github.copilot.chat.customOAIModels`).
- Built-in loopback proxy (`127.0.0.1:24182`) with encrypted VS Code `SecretStorage`, multi-key rotation (Round-robin / Random), and per-model `reasoning_effort` thinking injection.
- Live Kira AI catalog fetch (`https://kiraai.vn/api/v1/models`), search, bulk toggle, Thinking effort modal, and per-model latency testing.
