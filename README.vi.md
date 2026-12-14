<p align="center">
  <img src="https://raw.githubusercontent.com/HuyKira/kira-vscode/main/docs/images/logo.png" alt="Kira AI" width="76" />
</p>

<h1 align="center">kira-vscode</h1>

<p align="center">
  <strong>Đưa các model chat của Kira AI vào VS Code Copilot Chat kèm giao diện Kira Studio</strong>
</p>

<p align="center">
  <a href="README.md">English</a> ·
  <a href="#tính-năng-nổi-bật">Tính năng</a> ·
  <a href="#hình-ảnh-giao-diện">Hình ảnh</a> ·
  <a href="#cài-đặt">Cài đặt</a> ·
  <a href="#bắt-đầu-nhanh">Bắt đầu nhanh</a> ·
  <a href="#lệnh-và-cấu-hình">Lệnh và cấu hình</a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/VS%20Code-%5E1.96.0-007ACC?logo=visualstudiocode&logoColor=white" alt="VS Code ^1.96.0" />
  <a href="https://marketplace.visualstudio.com/items?itemName=huykira.kira-vscode"><img src="https://img.shields.io/visual-studio-marketplace/v/huykira.kira-vscode?label=VS%20Code%20Marketplace&color=007ACC" alt="VS Code Marketplace Version" /></a>
  <a href="https://open-vsx.org/extension/huykira/kira-vscode"><img src="https://img.shields.io/open-vsx/v/huykira/kira-vscode?label=Open%20VSX&color=a60ee5" alt="Open VSX Version" /></a>
  <img src="https://img.shields.io/badge/license-MIT-green" alt="MIT License" />
</p>

---

**kira-vscode** là extension mã nguồn mở cho Visual Studio Code giúp đưa toàn bộ model chat của [Kira AI](https://kiraai.vn) vào **GitHub Copilot Chat** thông qua giao diện **Kira Studio** tích hợp sẵn và cơ chế đồng bộ an toàn vào file `chatLanguageModels.json`.

Chỉ cần dán API key Kira một lần — extension tự tải danh sách model text từ `https://kiraai.vn/api/v1/models` kèm đúng context window, max output, biểu tượng đầu vào, icon model và cấu hình thinking effort cho từng model.

## Tính năng nổi bật

- **Giao diện Kira Studio tích hợp sẵn**: mở trực tiếp ở **Activity Bar (Sidebar)**, phóng rộng thành **Editor Tab** hoặc mở nhanh từ **Status Bar**. Tự thích ứng theme sáng/tối/tương phản cao của VS Code và hỗ trợ chuyển đổi **Tiếng Việt / English**.
- **Đồng bộ file config VS Code an toàn**: tự động gộp provider `KiraAI` vào `chatLanguageModels.json` (tự nhận diện thư mục User của VS Code, Insiders và Cursor), tạo bản sao lưu `.kira-vscode.bak` trước lần ghi đầu tiên, ghi nguyên tử và giữ nguyên hoàn toàn các provider khác (như `Copilot`). Hỗ trợ tuỳ chọn đồng bộ thêm `github.copilot.chat.customOAIModels` trong `settings.json` cho bản Copilot cũ.
- **Local loopback proxy tích hợp (`127.0.0.1:24182`)**:
  - Mã hoá toàn bộ API key trong **VS Code SecretStorage** — không ghi key thật dạng plain text vào `chatLanguageModels.json`.
  - Hỗ trợ **nhiều API key (key pool)** với chế độ xoay vòng **Theo thứ tự (Round-robin)** hoặc **Ngẫu nhiên (Random)**.
  - Tự động chèn `reasoning_effort` theo cấu hình **Thinking effort** của từng model.
  - Có thể chuyển sang chế độ **Direct** (`https://kiraai.vn/api/v1/chat/completions`) bất kỳ lúc nào.
- **Quản lý danh mục và test trực tiếp**: tìm kiếm nhanh, bật/tắt từng model hoặc hàng loạt, chỉnh **Thinking effort** riêng cho từng model và bấm **Test** để đo độ trễ ngay trong Studio.
- **Nhẹ và độc lập**: viết thuần TypeScript, đóng gói thành 1 file `.vsix` khoảng 50 KB, không cần cài thêm binary ngoài.

## Hình ảnh giao diện

<p align="center">
  <img src="https://raw.githubusercontent.com/HuyKira/kira-vscode/main/docs/images/studio.png" alt="Giao diện Kira AI Studio trong VS Code" width="820" />
</p>

<p align="center">
  <img src="https://raw.githubusercontent.com/HuyKira/kira-vscode/main/docs/images/thinking-modal.png" alt="Popup chỉnh sửa mức thinking effort cho từng model" width="820" />
</p>

## Cài đặt

### Cách 1 — Cài trực tiếp từ kho Extension (khuyên dùng)

- **VS Code**: tìm **`Kira AI Studio`** (`huykira.kira-vscode`) trong mục Extensions hoặc cài tại [Visual Studio Marketplace](https://marketplace.visualstudio.com/items?itemName=huykira.kira-vscode).
- **Cursor / Windsurf / Antigravity IDE / VSCodium**: tìm **`Kira AI Studio`** trong mục Extensions hoặc cài tại [Open VSX Registry](https://open-vsx.org/extension/huykira/kira-vscode).

```bash
code --install-extension huykira.kira-vscode
```

### Cách 2 — Cài từ file `.vsix` (GitHub Releases)

Tải file `kira-vscode-0.1.0.vsix` tại mục [Releases](https://github.com/HuyKira/kira-vscode/releases) rồi chạy:

```bash
code --install-extension kira-vscode-0.1.0.vsix
```

Hoặc trong VS Code: mở **Extensions** (`Cmd+Shift+X` / `Ctrl+Shift+X`) → bấm **`...`** → **Install from VSIX...**.

### Cách 3 — Build từ mã nguồn

Yêu cầu **Node.js 20+**:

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

## Bắt đầu nhanh

1. Bấm biểu tượng **Kira AI** trên thanh **Activity Bar** bên trái (hoặc bấm **`Kira AI`** ở góc dưới bên phải **Status Bar**).
2. Dán API key lấy từ [kiraai.vn](https://kiraai.vn) rồi bấm **Thêm key** — Studio tự tải danh mục model chat và đồng bộ vào `chatLanguageModels.json`.
3. Bật những model bạn muốn dùng, bấm **Thinking** để tuỳ chỉnh mức `reasoning_effort` hoặc bấm **Test** để kiểm tra kết nối.
4. Bấm **Lưu & Đồng bộ**, sau đó chọn model Kira AI trong khung **GitHub Copilot Chat**.

## Lệnh và cấu hình

### Lệnh (Command Palette)

| Lệnh | Chức năng |
|---|---|
| `Kira AI: Open Kira Studio` | Mở Kira AI Studio dạng Editor Tab toàn màn hình |
| `Kira AI: Sync Models to VS Code Config` | Đồng bộ các model đang bật vào `chatLanguageModels.json` |
| `Kira AI: Refresh Model Catalog` | Làm mới danh mục model từ `https://kiraai.vn/api/v1/models` |
| `Kira AI: Open chatLanguageModels.json` | Mở trực tiếp file `chatLanguageModels.json` |
| `Kira AI: Remove Kira Models from VS Code Config` | Gỡ sạch provider `KiraAI` khỏi file config |

### Cấu hình (Settings)

| Tuỳ chọn | Mặc định | Mô tả |
|---|---|---|
| `kira.baseUrl` | `https://kiraai.vn/api/v1` | Base URL của API Kira AI (OpenAI-compatible) |
| `kira.providerName` | `KiraAI` | Tên provider ghi vào `chatLanguageModels.json` |
| `kira.connectionMode` | `proxy` | `proxy` (local proxy + SecretStorage) hoặc `direct` |
| `kira.proxyPort` | `24182` | Cổng loopback trên `127.0.0.1` cho proxy tích hợp |
| `kira.autoSync` | `true` | Tự động đồng bộ file config khi thay đổi trong Studio |
| `kira.syncLegacyCustomOAIModels` | `false` | Đồng bộ thêm `github.copilot.chat.customOAIModels` trong `settings.json` |
| `kira.language` | `auto` | Ngôn ngữ giao diện Studio (`auto`, `vi`, `en`) |
| `kira.chatLanguageModelsPath` | `""` | Tuỳ chọn đường dẫn riêng tới `chatLanguageModels.json` |

## Bảo mật

- **Chỉ bind loopback**: proxy cục bộ chỉ lắng nghe trên `127.0.0.1`, không mở ra mạng LAN.
- **Lưu key mã hoá**: toàn bộ API key lưu trong **VS Code SecretStorage** (macOS Keychain / Windows DPAPI / Linux Secret Service) và luôn được che trên giao diện.
- **Sửa config an toàn**: ghi file nguyên tử, tự tạo backup `.kira-vscode.bak` và không đụng tới các provider khác.

## Giấy phép

MIT — xem chi tiết tại [LICENSE](LICENSE).
