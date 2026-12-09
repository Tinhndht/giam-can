# Vừa Đủ – Đếm calo & giảm cân

App đếm calo và lập thực đơn giảm cân cho người Việt. Có nhật ký ăn uống với khoảng 190 món Việt và nguyên liệu, thực đơn 7 ngày tự lập theo mục tiêu, lịch tập tăng dần, nước uống, bước chân, nhịn ăn gián đoạn, theo dõi cân nặng và thống kê. Dữ liệu chỉ lưu trên điện thoại.

## Cài đặt

| Nền tảng | Cách cài |
|---|---|
| **Android** | Tải `VuaDu.apk`, mở để cài (cho phép cài từ nguồn không xác định). |
| **iPhone, không cần gì thêm** | Mở `https://tinhndht.github.io/giam-can/` bằng Safari → Chia sẻ → Thêm vào MH chính. |
| **iPhone, app thật (.ipa)** | Tải `VuaDu-unsigned.ipa` ở trang [Releases](../../releases/latest), cài bằng [Sideloadly](https://sideloadly.io) như dưới đây. |
| **TestFlight** | Cần tài khoản Apple Developer, xem mục cuối. |

### Cài file .ipa bằng Sideloadly (Windows, Apple ID miễn phí)
1. Cài iTunes và iCloud bản tải từ trang Apple (không dùng bản Microsoft Store), rồi cài Sideloadly.
2. Cắm iPhone vào máy tính, bấm "Tin cậy" trên iPhone.
3. Mở Sideloadly, kéo file `VuaDu-unsigned.ipa` vào, nhập Apple ID, bấm **Start**.
4. Trên iPhone: **Cài đặt → Cài đặt chung → VPN & Quản lý thiết bị** → chọn Apple ID của bạn → **Tin cậy**. Với iOS 16 trở lên, bật thêm **Cài đặt → Quyền riêng tư & Bảo mật → Chế độ nhà phát triển**.
5. Với Apple ID miễn phí, app hết hạn sau 7 ngày. Cắm máy và bấm Start lại trong Sideloadly để gia hạn; dữ liệu vẫn giữ.

### Đưa lên TestFlight (khi có tài khoản Apple Developer)
1. Trong App Store Connect, tạo app mới với Bundle ID `io.github.tinhndht.vuadu`.
2. Vào **Users and Access → Integrations → App Store Connect API**, tạo khóa quyền **App Manager** và tải file `.p8`.
3. Trong repo GitHub, vào **Settings → Secrets and variables → Actions**:
   - Secrets: `ASC_KEY_ID`, `ASC_ISSUER_ID`, `APPLE_TEAM_ID`, `ASC_KEY_P8_BASE64` (nội dung file .p8 mã hóa base64).
   - Variables: `ENABLE_TESTFLIGHT` = `true`.
4. Chạy lại workflow **iOS** (Actions → iOS → Run workflow). Bản build sẽ lên TestFlight sau vài phút xử lý.

## Cấu trúc mã nguồn

- `docs/` — toàn bộ app (HTML/JS), dùng chung cho cả 3 bản. GitHub Pages phục vụ từ thư mục này.
  - `foods.js` — dữ liệu món ăn, nguyên liệu, hoạt động.
  - `app.js` — giao diện và logic.
- `android/` — vỏ Android (WebView, nhắc nhở, cảm biến bước chân). Build bằng `bash build.sh` (cần JDK 17, Android build-tools 34).
- `ios/` — vỏ iOS (Swift, WKWebView, CoreMotion, thông báo). Project sinh bằng XcodeGen, build tự động bằng GitHub Actions (`.github/workflows/ios.yml`).
- `tools/gen-icons.js` — vẽ lại biểu tượng cho cả 3 nền tảng.

Số liệu dinh dưỡng là gần đúng. App chỉ đưa ra gợi ý chung, không thay cho tư vấn y tế.
