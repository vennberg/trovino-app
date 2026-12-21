import SwiftUI
import WebKit
import UserNotifications
import AuthenticationServices
import CryptoKit
import StoreKit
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
    /// Ponte ativa (para abrir a tela pedida por um toque num widget).
    static weak var current: NativeBridge?
    override init() { super.init(); NativeBridge.current = self }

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
            share(text: body["text"] as? String, url: body["url"] as? String, image: body["image"] as? String)
        case "review":
            // pedido de avaliação nativo: o iOS decide se mostra (no máximo 3 vezes por ano)
            if let scene = UIApplication.shared.connectedScenes.first(where: { $0.activationState == .foregroundActive }) as? UIWindowScene {
                AppStore.requestReview(in: scene)
            }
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
        case "notify-at":
            // avisos da adega: troca todos os pendentes por [{ id, at (segundos desde 1970), title, body }]
            let items = body["items"] as? [[String: Any]] ?? []
            Task { await Reminders.clear(prefix: "trovino-cellar-"); await Reminders.scheduleAt(items) }
        case "notify-clear":
            let prefix = body["prefix"] as? String ?? "trovino-cellar-"
            Task { await Reminders.clear(prefix: prefix) }
        case "widget-sync":
            // widgets e Atividade ao Vivo (WidgetBridge.swift): grava o retrato do jogo e devolve XP/tela
            reply(id, WidgetBridge.sync(body["snapshot"] as? [String: Any]))
        case "age-range":
            Task { reply(id, await ageRange()) }
        case "apple-signin":
            // nonce cru vindo do JS; a Apple recebe o SHA-256 e o Supabase confere com o cru
            let raw = body["nonce"] as? String ?? ""
            Task { reply(id, await AppleSignIn.run(nonce: raw)) }
        case "web-auth":
            // login do Google (e vínculo de conta) numa sessão segura do sistema, fora do WebView
            guard let s = body["url"] as? String, let url = URL(string: s) else { reply(id, NSNull()); break }
            let scheme = body["scheme"] as? String ?? appScheme
            Task {
                if let back = await WebAuth.run(url: url, scheme: scheme) { reply(id, back) } else { reply(id, NSNull()) }
            }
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

    /// Devolve um valor ao JavaScript (String, Bool, Int, dicionário ou nulo), sempre como JSON válido.
    private func reply(_ id: Int?, _ value: Any) {
        guard let id, let webView else { return }
        var json = "null"
        if !(value is NSNull), JSONSerialization.isValidJSONObject([value]),
           let data = try? JSONSerialization.data(withJSONObject: [value]),
           let arr = String(data: data, encoding: .utf8) {
            json = String(arr.dropFirst().dropLast()) // tira os colchetes: [valor] -> valor
        }
        webView.evaluateJavaScript("window.__trovinoNativeReply && window.__trovinoNativeReply(\(id), \(json))")
    }

    static func json(_ value: Any) -> String {
        guard !(value is NSNull), JSONSerialization.isValidJSONObject([value]),
              let data = try? JSONSerialization.data(withJSONObject: [value]),
              let arr = String(data: data, encoding: .utf8) else { return "null" }
        return String(arr.dropFirst().dropLast())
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

    private func share(text: String?, url: String?, image: String? = nil) {
        var items: [Any] = []
        // imagem do cartão do vinho (PNG em base64), vai primeiro: no WhatsApp vira foto com legenda
        if let image, let data = Data(base64Encoded: image), let img = UIImage(data: data) { items.append(img) }
        if let text, !text.isEmpty { items.append(text) }
        if let url, let u = URL(string: url) { items.append(u) }
        guard !items.isEmpty, let top = Self.topController() else { return }
        let sheet = UIActivityViewController(activityItems: items, applicationActivities: nil)
        sheet.popoverPresentationController?.sourceView = top.view // iPad
        sheet.popoverPresentationController?.sourceRect = CGRect(x: top.view.bounds.midX, y: top.view.bounds.maxY - 80, width: 1, height: 1)
        top.present(sheet, animated: true)
    }

    /// Janela principal, para apresentar as folhas da Apple e do login web.
    static func keyWindow() -> UIWindow {
        let scenes = UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }
        if let w = scenes.flatMap(\.windows).first(where: \.isKeyWindow) { return w }
        if let scene = scenes.first { return scene.windows.first ?? UIWindow(windowScene: scene) }
        return ASPresentationAnchor()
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

    /// Câmera ao vivo no leitor de rótulos: libera a câmera sem perguntar de novo a cada abertura
    /// (o iOS ainda pede a permissão de câmera do app uma vez). Microfone nunca.
    func webView(_ webView: WKWebView, requestMediaCapturePermissionFor origin: WKSecurityOrigin, initiatedByFrame frame: WKFrameInfo,
                 type: WKMediaCaptureType, decisionHandler: @escaping @MainActor (WKPermissionDecision) -> Void) {
        decisionHandler(type == .camera ? .grant : .deny)
    }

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

/// Lembrete diário da sequência ("taça cheia"): notificações locais, sem servidor e sem push.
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

    /// Avisos em data marcada (adega): cada item vira uma notificação única no dia e hora pedidos.
    static func scheduleAt(_ items: [[String: Any]]) async {
        guard await status() == "granted" else { return }
        let center = UNUserNotificationCenter.current()
        let now = Date()
        for item in items.prefix(20) {
            guard let id = item["id"] as? String, id.hasPrefix("trovino-cellar-"),
                  let secs = item["at"] as? Double ?? (item["at"] as? Int).map(Double.init) else { continue }
            let when = Date(timeIntervalSince1970: secs)
            guard when > now else { continue }
            let content = UNMutableNotificationContent()
            content.title = item["title"] as? String ?? "Trovino"
            content.body = item["body"] as? String ?? ""
            content.sound = .default
            let comps = Calendar.current.dateComponents([.year, .month, .day, .hour, .minute], from: when)
            let trigger = UNCalendarNotificationTrigger(dateMatching: comps, repeats: false)
            try? await center.add(UNNotificationRequest(identifier: id, content: content, trigger: trigger))
        }
    }

    /// Apaga os avisos pendentes que começam com o prefixo (ex.: todos os da adega, antes de reagendar).
    static func clear(prefix: String) async {
        let center = UNUserNotificationCenter.current()
        let ids = await center.pendingNotificationRequests().map(\.identifier).filter { $0.hasPrefix(prefix) }
        center.removePendingNotificationRequests(withIdentifiers: ids)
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
                content.title = "Não deixe sua taça de \(streak) \(streak == 1 ? "dia" : "dias") esvaziar 🍷"
                content.body = "Uma lição de 5 minutos mantém a sequência viva. A adega te espera."
            } else {
                content.title = "Hora da sua lição do dia 🍇"
                content.body = s > 0 ? "Uma lição rápida enche a taça de hoje." : "Uma lição rápida sobre vinho, do jeito que você gosta."
            }
            content.sound = .default
            let comps = cal.dateComponents([.year, .month, .day, .hour, .minute], from: fire)
            let trigger = UNCalendarNotificationTrigger(dateMatching: comps, repeats: false)
            try? await center.add(UNNotificationRequest(identifier: "\(prefix)\(day)", content: content, trigger: trigger))
        }
    }
}


// MARK: - Entrar com a Apple (nativo)

/// Mostra a folha "Entrar com a Apple" e devolve ao JS:
/// { idToken, code, givenName?, familyName?, email? } ou { error: "canceled" | "failed" }.
/// O idToken vai para o Supabase (signInWithIdToken); o code vai para a função apple-token,
/// que guarda o token de atualização para revogar quando a pessoa apagar a conta.
@MainActor
final class AppleSignIn: NSObject {
    private static var current: AppleSignIn?
    private var done: (([String: String]) -> Void)?
    private var controller: ASAuthorizationController?

    static func run(nonce raw: String) async -> [String: String] {
        await withCheckedContinuation { (c: CheckedContinuation<[String: String], Never>) in
            let me = AppleSignIn()
            current = me
            me.done = { value in c.resume(returning: value) }
            let request = ASAuthorizationAppleIDProvider().createRequest()
            request.requestedScopes = [.fullName, .email]
            if !raw.isEmpty {
                request.nonce = SHA256.hash(data: Data(raw.utf8)).map { String(format: "%02x", $0) }.joined()
            }
            let controller = ASAuthorizationController(authorizationRequests: [request])
            controller.delegate = me
            controller.presentationContextProvider = me
            me.controller = controller
            controller.performRequests()
        }
    }

    fileprivate func finish(_ value: [String: String]) {
        let d = done
        done = nil
        controller = nil
        AppleSignIn.current = nil
        d?(value)
    }
}

extension AppleSignIn: @preconcurrency ASAuthorizationControllerDelegate, @preconcurrency ASAuthorizationControllerPresentationContextProviding {
    func presentationAnchor(for controller: ASAuthorizationController) -> ASPresentationAnchor {
        NativeBridge.keyWindow()
    }

    func authorizationController(controller: ASAuthorizationController, didCompleteWithAuthorization authorization: ASAuthorization) {
        guard let cred = authorization.credential as? ASAuthorizationAppleIDCredential,
              let tokenData = cred.identityToken, let token = String(data: tokenData, encoding: .utf8) else {
            finish(["error": "failed"])
            return
        }
        var out: [String: String] = ["idToken": token]
        if let c = cred.authorizationCode, let code = String(data: c, encoding: .utf8) { out["code"] = code }
        if let g = cred.fullName?.givenName { out["givenName"] = g }
        if let f = cred.fullName?.familyName { out["familyName"] = f }
        if let e = cred.email { out["email"] = e }
        finish(out)
    }

    func authorizationController(controller: ASAuthorizationController, didCompleteWithError error: Error) {
        let canceled = (error as? ASAuthorizationError)?.code == .canceled
        finish(["error": canceled ? "canceled" : "failed"])
    }
}

// MARK: - Login web do Google (ASWebAuthenticationSession)

/// O Google bloqueia login dentro de WebView embutido. Esta sessão do sistema abre a página do
/// Supabase/Google e volta para trovino://auth-callback?code=... Devolve a URL de retorno,
/// "canceled" ou nil.
@MainActor
final class WebAuth: NSObject {
    private static var current: WebAuth?
    private var session: ASWebAuthenticationSession?

    static func run(url: URL, scheme: String) async -> String? {
        await withCheckedContinuation { (c: CheckedContinuation<String?, Never>) in
            let me = WebAuth()
            current = me
            let session = ASWebAuthenticationSession(url: url, callbackURLScheme: scheme) { @Sendable callback, error in
                let result: String?
                if let callback {
                    result = callback.absoluteString
                } else if let e = error as? ASWebAuthenticationSessionError, e.code == .canceledLogin {
                    result = "canceled"
                } else {
                    result = nil
                }
                Task { @MainActor in WebAuth.current = nil }
                c.resume(returning: result)
            }
            session.presentationContextProvider = me
            session.prefersEphemeralWebBrowserSession = false
            me.session = session
            if !session.start() {
                current = nil
                c.resume(returning: nil)
            }
        }
    }

}

extension WebAuth: @preconcurrency ASWebAuthenticationPresentationContextProviding {
    func presentationAnchor(for session: ASWebAuthenticationSession) -> ASPresentationAnchor {
        NativeBridge.keyWindow()
    }
}
