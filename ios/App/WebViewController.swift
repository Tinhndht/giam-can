import UIKit
import WebKit
import CoreMotion
import UserNotifications

/// Hiển thị app web đóng gói trong thư mục www và cung cấp các chức năng gốc:
/// lưu dữ liệu ra tệp, đọc số bước chân, đặt nhắc nhở, sao chép.
final class WebViewController: UIViewController, WKScriptMessageHandler, WKUIDelegate, UNUserNotificationCenterDelegate {
    private var web: WKWebView!
    private let pedometer = CMPedometer()

    private var stateURL: URL {
        let dir = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0]
        return dir.appendingPathComponent("state.json")
    }

    override func loadView() {
        let ucc = WKUserContentController()
        ucc.add(WeakHandler(self), name: "native")
        // Nạp dữ liệu đã lưu trước khi trang chạy, phòng khi bộ nhớ web bị xóa.
        if let saved = try? String(contentsOf: stateURL, encoding: .utf8), saved != "null",
           let data = try? JSONSerialization.data(withJSONObject: [saved]),
           let literal = String(data: data, encoding: .utf8) {
            ucc.addUserScript(WKUserScript(source: "window.__NATIVE_STATE = \(literal)[0];",
                                           injectionTime: .atDocumentStart, forMainFrameOnly: true))
        }
        let cfg = WKWebViewConfiguration()
        cfg.userContentController = ucc
        cfg.websiteDataStore = .default()
        web = WKWebView(frame: .zero, configuration: cfg)
        web.uiDelegate = self
        web.scrollView.contentInsetAdjustmentBehavior = .never
        web.scrollView.bounces = false
        web.isOpaque = false
        web.backgroundColor = UIColor(red: 0.95, green: 0.96, blue: 0.95, alpha: 1)
        view = web
    }

    override func viewDidLoad() {
        super.viewDidLoad()
        UNUserNotificationCenter.current().delegate = self
        guard let www = Bundle.main.url(forResource: "www", withExtension: nil) else { return }
        web.loadFileURL(www.appendingPathComponent("index.html"), allowingReadAccessTo: www)
    }

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard let body = message.body as? [String: Any], let cmd = body["cmd"] as? String else { return }
        switch cmd {
        case "save":
            guard let text = body["data"] as? String else { return }
            try? FileManager.default.createDirectory(at: stateURL.deletingLastPathComponent(), withIntermediateDirectories: true)
            try? text.write(to: stateURL, atomically: true, encoding: .utf8)
        case "copy":
            UIPasteboard.general.string = body["text"] as? String
        case "steps":
            readSteps()
        case "reminders":
            schedule(body["list"] as? [[String: Any]] ?? [])
        default:
            break
        }
    }

    private func readSteps() {
        guard CMPedometer.isStepCountingAvailable() else { return }
        let start = Calendar.current.startOfDay(for: Date())
        pedometer.queryPedometerData(from: start, to: Date()) { [weak self] data, _ in
            guard let steps = data?.numberOfSteps.intValue else { return }
            DispatchQueue.main.async {
                self?.web.evaluateJavaScript("window.__onSteps && window.__onSteps(\(steps))", completionHandler: nil)
            }
        }
    }

    private func schedule(_ list: [[String: Any]]) {
        let center = UNUserNotificationCenter.current()
        center.removeAllPendingNotificationRequests()
        guard !list.isEmpty else { return }
        center.requestAuthorization(options: [.alert, .sound, .badge]) { granted, _ in
            guard granted else { return }
            for item in list {
                let content = UNMutableNotificationContent()
                content.title = item["title"] as? String ?? ""
                content.body = item["body"] as? String ?? ""
                content.sound = .default
                var when = DateComponents()
                when.hour = (item["hour"] as? NSNumber)?.intValue
                when.minute = (item["minute"] as? NSNumber)?.intValue
                if let weekday = (item["weekday"] as? NSNumber)?.intValue, weekday > 0 { when.weekday = weekday }
                let id = (item["id"] as? NSNumber)?.intValue ?? 0
                center.add(UNNotificationRequest(identifier: "nhac-\(id)", content: content,
                                                 trigger: UNCalendarNotificationTrigger(dateMatching: when, repeats: true)))
            }
        }
    }

    // Hiện thông báo cả khi đang mở app
    func userNotificationCenter(_ center: UNUserNotificationCenter, willPresent notification: UNNotification,
                                withCompletionHandler completionHandler: @escaping (UNNotificationPresentationOptions) -> Void) {
        completionHandler([.banner, .sound])
    }

    // alert() và confirm() của trang web
    func webView(_ webView: WKWebView, runJavaScriptAlertPanelWithMessage message: String,
                 initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping () -> Void) {
        let a = UIAlertController(title: nil, message: message, preferredStyle: .alert)
        a.addAction(UIAlertAction(title: "OK", style: .default) { _ in completionHandler() })
        present(a, animated: true)
    }

    func webView(_ webView: WKWebView, runJavaScriptConfirmPanelWithMessage message: String,
                 initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (Bool) -> Void) {
        let a = UIAlertController(title: nil, message: message, preferredStyle: .alert)
        a.addAction(UIAlertAction(title: "Hủy", style: .cancel) { _ in completionHandler(false) })
        a.addAction(UIAlertAction(title: "Đồng ý", style: .destructive) { _ in completionHandler(true) })
        present(a, animated: true)
    }
}

/// Tránh vòng giữ tham chiếu giữa WKUserContentController và view controller.
private final class WeakHandler: NSObject, WKScriptMessageHandler {
    weak var target: WKScriptMessageHandler?
    init(_ target: WKScriptMessageHandler) { self.target = target }
    func userContentController(_ c: WKUserContentController, didReceive m: WKScriptMessage) {
        target?.userContentController(c, didReceive: m)
    }
}
