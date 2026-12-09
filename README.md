# Thực đơn giảm cân

App lập thực đơn và lịch vận động giảm cân theo từng tuần. Nhập chỉ số cơ thể, cân nặng mong muốn, thời gian, thực phẩm dễ mua và cách vận động; app tạo thực đơn 7 ngày (khối lượng từng món, calo từng bữa) và lịch tập. Hết tuần nhập số cân mới, app tính lại cho tuần sau.

- **iPhone / mọi điện thoại:** mở bằng Safari `https://tinhndht.github.io/giam-can/` → Chia sẻ → Thêm vào MH chính.
- **Android (APK):** chạy `bash build.sh` (cần JDK 17 và Android SDK build-tools 34).

Cấu trúc:
- `docs/` — toàn bộ app (một file `index.html`), manifest, service worker, biểu tượng. GitHub Pages phục vụ từ thư mục này.
- `android/` — vỏ WebView cho bản Android.

Dữ liệu chỉ lưu trên máy người dùng. App chỉ đưa ra gợi ý chung, không thay cho tư vấn y tế.
