import SwiftUI
import WebKit
import UserNotifications
#if canImport(DeclaredAgeRange)
import DeclaredAgeRange
#endif

/// Ponte entre o jogo (React, dentro do WKWebView) e o iPhone.
/// O JavaScript chama window.webkit.messageHandlers.trovino.postMessage({ action, id?, ... })
/// e, quando há `id`, recebe a resposta em window.__trovinoNativeReply(id, resultado).
/// Lado JS: src/game/native.js no repositório trovino-app.
@MainActor
final class NativeBridge: NSObject, WKScriptMessageHandler, WKUIDelegate {
    weak var webView: WKWebView?

    /// Script injetado antes do jogo carregar: avisa que está dentro do app.
    static var userScript: WKUserScript {
        let version = Bundle.main.object(forInfoDictionaryKey: "CFBundleShortVersionString") as? String ?? "1.0"
        let js = "window.__trovinoNative = { platform: 'ios', version: '\(version)', store: true };"
        return WKUserScript(source: js, injectionTime: .atDocumentStart, forMainFrameOnly: false)
    }

    // MARK: mensagens do JavaScript

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard let body = message.body as? [String: Any], let action = body["action"] as? String else { return }
        let id = body["id"] as? Int
        switch action {
        case "haptic":
            haptic(body["kind"] as? String ?? "light")
        case "share":
            share(text: body["text"] as? String, url: body["url"] as? String)
        case "open":
            if let s = body["url"] as? String, let url = URL(string: s) { UIApplication.shared.open(url) }
        case "notify-permission":
            Task { reply(id, await Reminders.status()) }
        case "notify-request":
            Task { reply(id, await Reminders.request()) }
        case "notify-schedule":
            let hour = body["hour"] as? Int ?? 19
            let minute = body["minute"] as? Int ?? 0
            let streak = body["streak"] as? Int ?? 0
            let doneToday = body["doneToday"] as? Bool ?? false
            Task { await Reminders.schedule(hour: hour, minute: minute, streak: streak, doneToday: doneToday) }
        case "notify-cancel":
            Reminders.cancel()
        case "age-range":
            Task { reply(id, await ageRange()) }
        // Trovino Premium (Store.swift)
        case "iap-products":
            Task { reply(id, await Store.shared.catalog()) }
        case "iap-status":
            Task { reply(id, await Store.shared.status()) }
        case "iap-buy":
            let product = body["product"] as? String ?? ""
            Task { reply(id, ["result": await Store.shared.buy(product)]) }
        case "iap-restore":
            Task { await Store.shared.restore(); reply(id, await Store.shared.status()) }
        case "iap-manage":
            Task { await Store.shared.manage() }
        default:
            reply(id, NSNull())
        }
    }

    /// Devolve um valor ao JavaScript (String, Bool, Int, dicionário/lista JSON ou nulo).
    private func reply(_ id: Int?, _ value: Any) {
        guard let id, let webView else { return }
        webView.evaluateJavaScript("window.__trovinoNativeReply && window.__trovinoNativeReply(\(id), \(Self.json(value)))")
    }

    static func json(_ value: Any) -> String {
        switch value {
        case let b as Bool: return b ? "true" : "false"
        case let n as Int: return String(n)
        case let s as String:
            if let d = try? JSONSerialization.data(withJSONObject: [s]), let t = String(data: d, encoding: .utf8) { return String(t.dropFirst().dropLast()) }
            return "null"
        case is [String: Any], is [Any]:
            if let d = try? JSONSerialization.data(withJSONObject: value), let t = String(data: d, encoding: .utf8) { return t }
            return "null"
        default: return "null"
        }
    }

    /// Liga o aviso de mudança da assinatura (chamado quando a WebView é criada).
    func startStore() {
        Store.shared.onChange = { [weak self] status in
            guard let web = self?.webView else { return }
            web.evaluateJavaScript("window.__trovinoPremium && window.__trovinoPremium(\(NativeBridge.json(status)))")
        }
        Store.shared.start()
    }

    // MARK: vibração (Taptic Engine)

    private func haptic(_ kind: String) {
        switch kind {
        case "success": UINotificationFeedbackGenerator().notificationOccurred(.success)
        case "warning": UINotificationFeedbackGenerator().notificationOccurred(.warning)
        case "error": UINotificationFeedbackGenerator().notificationOccurred(.error)
        case "select": UISelectionFeedbackGenerator().selectionChanged()
        case "heavy": UIImpactFeedbackGenerator(style: .heavy).impactOccurred()
        case "medium": UIImpactFeedbackGenerator(style: .medium).impactOccurred()
        default: UIImpactFeedbackGenerator(style: .light).impactOccurred()
        }
    }

    // MARK: compartilhar

    private func share(text: String?, url: String?) {
        var items: [Any] = []
        if let text, !text.isEmpty { items.append(text) }
        if let url, let u = URL(string: url) { items.append(u) }
        guard !items.isEmpty, let top = Self.topController() else { return }
        let sheet = UIActivityViewController(activityItems: items, applicationActivities: nil)
        sheet.popoverPresentationController?.sourceView = top.view // iPad
        sheet.popoverPresentationController?.sourceRect = CGRect(x: top.view.bounds.midX, y: top.view.bounds.maxY - 80, width: 1, height: 1)
        top.present(sheet, animated: true)
    }

    static func topController() -> UIViewController? {
        let scene = UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }.first { $0.activationState == .foregroundActive }
            ?? UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }.first
        var top = scene?.windows.first { $0.isKeyWindow }?.rootViewController ?? scene?.windows.first?.rootViewController
        while let next = top?.presentedViewController { top = next }
        return top
    }

    // MARK: faixa etária informada à Apple (Declared Age Range, iOS 26+)
    // 'adult' | 'minor' | 'declined' | 'unavailable'. Precisa do recurso "Declared Age Range" ligado no App ID.

    private func ageRange() async -> String {
        #if canImport(DeclaredAgeRange)
        if #available(iOS 26.0, *) {
            guard let top = Self.topController() else { return "unavailable" }
            do {
                let response = try await AgeRangeService.shared.requestAgeRange(ageGates: 18, in: top)
                switch response {
                case let .sharing(range):
                    if let upper = range.upperBound, upper < 18 { return "minor" }
                    if let lower = range.lowerBound, lower >= 18 { return "adult" }
                    return "unavailable"
                case .declinedSharing:
                    return "declined"
                @unknown default:
                    return "unavailable"
                }
            } catch {
                return "unavailable"
            }
        }
        #endif
        return "unavailable"
    }

    // MARK: alert/confirm do JavaScript (sem isto, window.confirm sempre responde "não" no WKWebView)

    func webView(_ webView: WKWebView, runJavaScriptAlertPanelWithMessage message: String,
                 initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping @MainActor () -> Void) {
        let alert = UIAlertController(title: nil, message: message, preferredStyle: .alert)
        alert.addAction(UIAlertAction(title: "OK", style: .default) { _ in completionHandler() })
        guard let top = Self.topController() else { completionHandler(); return }
        top.present(alert, animated: true)
    }

    func webView(_ webView: WKWebView, runJavaScriptConfirmPanelWithMessage message: String,
                 initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping @MainActor (Bool) -> Void) {
        let alert = UIAlertController(title: nil, message: message, preferredStyle: .alert)
        alert.addAction(UIAlertAction(title: "Cancelar", style: .cancel) { _ in completionHandler(false) })
        alert.addAction(UIAlertAction(title: "OK", style: .destructive) { _ in completionHandler(true) })
        guard let top = Self.topController() else { completionHandler(false); return }
        top.present(alert, animated: true)
    }
}

/// Lembrete diário da sequência ("chama"): notificações locais, sem servidor e sem push.
enum Reminders {
    static let prefix = "trovino-streak-"

    static func status() async -> String {
        let s = await UNUserNotificationCenter.current().notificationSettings()
        switch s.authorizationStatus {
        case .authorized, .provisional, .ephemeral: return "granted"
        case .denied: return "denied"
        default: return "notDetermined"
        }
    }

    static func request() async -> Bool {
        let center = UNUserNotificationCenter.current()
        let s = await center.notificationSettings()
        if s.authorizationStatus == .authorized || s.authorizationStatus == .provisional { return true }
        if s.authorizationStatus == .denied { return false }
        return (try? await center.requestAuthorization(options: [.alert, .sound, .badge])) ?? false
    }

    static func cancel() {
        let ids = (0..<8).map { "\(prefix)\($0)" }
        UNUserNotificationCenter.current().removePendingNotificationRequests(withIdentifiers: ids)
    }

    /// Agenda os próximos 7 dias (pula hoje se a lição do dia já foi feita).
    static func schedule(hour: Int, minute: Int, streak: Int, doneToday: Bool) async {
        cancel()
        guard await status() == "granted" else { return }
        let center = UNUserNotificationCenter.current()
        let cal = Calendar.current
        let now = Date()
        for day in 0..<7 {
            if day == 0 && doneToday { continue }
            guard let base = cal.date(byAdding: .day, value: day, to: now),
                  let fire = cal.date(bySettingHour: hour, minute: minute, second: 0, of: base),
                  fire > now else { continue }
            let content = UNMutableNotificationContent()
            let s = streak + (doneToday ? day : max(day - 1, 0))
            if day <= 1 && streak > 0 {
                content.title = "Sua chama de \(streak) \(streak == 1 ? "dia" : "dias") está acesa 🔥"
                content.body = "Uma lição de 5 minutos mantém a sequência viva. A adega te espera."
            } else {
                content.title = "Hora da sua lição do dia 🍇"
                content.body = s > 0 ? "Volte para a jornada e reacenda a chama." : "Uma lição rápida sobre vinho, do jeito que você gosta."
            }
            content.sound = .default
            let comps = cal.dateComponents([.year, .month, .day, .hour, .minute], from: fire)
            let trigger = UNCalendarNotificationTrigger(dateMatching: comps, repeats: false)
            try? await center.add(UNNotificationRequest(identifier: "\(prefix)\(day)", content: content, trigger: trigger))
        }
    }
}
