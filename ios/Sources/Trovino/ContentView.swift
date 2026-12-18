import SwiftUI
import WebKit
import UniformTypeIdentifiers

/// O jogo (Trovino 3) vai embutido no app, na pasta `web`, e é servido por um
/// esquema próprio. Assim o app abre sem depender do site; só o login e a
/// sincronização do progresso usam a internet (Supabase).
let appScheme = "trovino"
let trovinoURL = URL(string: "\(appScheme)://app/index.html")!

/// Pergaminho (#FBF7F1) e bordô (#5B132B) do design "Trovino Expedition".
let pergaminho = Color(red: 251 / 255, green: 247 / 255, blue: 241 / 255)
let bordo = Color(red: 91 / 255, green: 19 / 255, blue: 43 / 255)

struct ContentView: View {
    @State private var loading = true
    @State private var failed = false
    @State private var reloadToken = 0

    var body: some View {
        ZStack {
            pergaminho.ignoresSafeArea()
            TrovinoWebView(loading: $loading, failed: $failed, reloadToken: reloadToken)
                .ignoresSafeArea(edges: .bottom)
                .opacity(failed ? 0 : 1)
                // toque num widget ou na Atividade ao Vivo: trovino://open/licao | trilha | inicio
                .onOpenURL { url in WidgetBridge.handle(url: url, bridge: NativeBridge.current) }
            if loading && !failed {
                VStack(spacing: 14) {
                    ProgressView().tint(bordo)
                    Text("Abrindo a adega…")
                        .font(.system(size: 15, weight: .semibold))
                        .foregroundStyle(bordo)
                }
            }
            if failed {
                VStack(spacing: 18) {
                    Text("Não foi possível abrir")
                        .font(.system(size: 26, weight: .bold, design: .serif))
                        .foregroundStyle(bordo)
                    Text("O jogo embutido não carregou. Tente de novo; se continuar, reinstale o app.")
                        .font(.system(size: 15))
                        .multilineTextAlignment(.center)
                        .foregroundStyle(Color(red: 0.32, green: 0.26, blue: 0.27))
                        .padding(.horizontal, 32)
                    Button {
                        failed = false
                        loading = true
                        reloadToken += 1
                    } label: {
                        Text("Tentar de novo")
                            .font(.system(size: 16, weight: .heavy))
                            .padding(.horizontal, 28)
                            .padding(.vertical, 14)
                            .background(bordo)
                            .foregroundStyle(pergaminho)
                            .clipShape(RoundedRectangle(cornerRadius: 14))
                    }
                }
            }
        }
    }
}

/// Pasta `web` dentro do app. O SwiftPM a coloca no bundle de recursos do módulo;
/// se o empacotamento a deixar no bundle principal, também é encontrada.
func webRoot() -> URL? {
    var candidates: [URL?] = []
    #if SWIFT_PACKAGE
    candidates.append(Bundle.module.resourceURL?.appendingPathComponent("web"))
    #endif
    candidates.append(Bundle.main.resourceURL?.appendingPathComponent("web"))
    candidates.append(Bundle.main.resourceURL?.appendingPathComponent("Trovino_Trovino.bundle/web"))
    for c in candidates {
        if let c, FileManager.default.fileExists(atPath: c.appendingPathComponent("index.html").path) {
            return c
        }
    }
    return nil
}

/// Serve os arquivos da pasta `web` para `trovino://app/...`.
final class BundleSchemeHandler: NSObject, WKURLSchemeHandler {
    let root: URL?
    override init() {
        root = webRoot()
        super.init()
    }

    private func mime(_ ext: String) -> String {
        switch ext.lowercased() {
        case "html": return "text/html; charset=utf-8"
        case "js", "mjs": return "text/javascript; charset=utf-8"
        case "css": return "text/css; charset=utf-8"
        case "json": return "application/json; charset=utf-8"
        case "svg": return "image/svg+xml"
        case "webp": return "image/webp"
        case "png": return "image/png"
        case "jpg", "jpeg": return "image/jpeg"
        case "woff2": return "font/woff2"
        default: return UTType(filenameExtension: ext)?.preferredMIMEType ?? "application/octet-stream"
        }
    }

    func webView(_ webView: WKWebView, start task: any WKURLSchemeTask) {
        guard let url = task.request.url, let root else {
            task.didFailWithError(URLError(.fileDoesNotExist))
            return
        }
        var path = url.path
        if path.isEmpty || path == "/" { path = "/index.html" }
        let file = root.appendingPathComponent(String(path.dropFirst())).standardizedFileURL
        guard file.path.hasPrefix(root.standardizedFileURL.path),
              let data = try? Data(contentsOf: file) else {
            let r = HTTPURLResponse(url: url, statusCode: 404, httpVersion: "HTTP/1.1", headerFields: nil)!
            task.didReceive(r)
            task.didFinish()
            return
        }
        let headers = [
            "Content-Type": mime(file.pathExtension),
            "Content-Length": String(data.count),
            "Cache-Control": "no-cache",
            "Access-Control-Allow-Origin": "*",
        ]
        let r = HTTPURLResponse(url: url, statusCode: 200, httpVersion: "HTTP/1.1", headerFields: headers)!
        task.didReceive(r)
        task.didReceive(data)
        task.didFinish()
    }

    func webView(_ webView: WKWebView, stop task: any WKURLSchemeTask) {}
}

struct TrovinoWebView: UIViewRepresentable {
    @Binding var loading: Bool
    @Binding var failed: Bool
    var reloadToken: Int

    func makeCoordinator() -> Coordinator { Coordinator(self) }

    func makeUIView(context: Context) -> WKWebView {
        let config = WKWebViewConfiguration()
        config.websiteDataStore = .default()          // mantém login e progresso salvos
        config.allowsInlineMediaPlayback = true
        config.mediaTypesRequiringUserActionForPlayback = []
        config.setURLSchemeHandler(BundleSchemeHandler(), forURLScheme: appScheme)
        // ponte nativa: vibração, lembretes, compartilhar, idade (ver NativeBridge.swift)
        config.userContentController.addUserScript(NativeBridge.userScript)
        config.userContentController.add(context.coordinator.bridge, name: "trovino")

        let web = WKWebView(frame: .zero, configuration: config)
        web.isOpaque = false
        web.backgroundColor = UIColor(red: 251 / 255, green: 247 / 255, blue: 241 / 255, alpha: 1)
        web.scrollView.backgroundColor = web.backgroundColor
        web.scrollView.bounces = false
        web.scrollView.contentInsetAdjustmentBehavior = .never
        web.allowsBackForwardNavigationGestures = false
        web.navigationDelegate = context.coordinator
        web.uiDelegate = context.coordinator.bridge
        context.coordinator.bridge.webView = web
        context.coordinator.bridge.startStore()
        web.load(URLRequest(url: trovinoURL))
        context.coordinator.lastToken = reloadToken
        return web
    }

    func updateUIView(_ web: WKWebView, context: Context) {
        if context.coordinator.lastToken != reloadToken {
            context.coordinator.lastToken = reloadToken
            web.load(URLRequest(url: trovinoURL))
        }
    }

    @MainActor final class Coordinator: NSObject, WKNavigationDelegate {
        let parent: TrovinoWebView
        var lastToken = 0
        let bridge = NativeBridge()
        init(_ parent: TrovinoWebView) { self.parent = parent }

        func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
            parent.loading = false
        }
        func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
            parent.loading = false
            parent.failed = true
        }
        func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
            parent.loading = false
            parent.failed = true
        }
        // Links para fora do jogo abrem no Safari.
        func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
                     decisionHandler: @escaping @MainActor (WKNavigationActionPolicy) -> Void) {
            if let url = action.request.url, url.scheme != appScheme,
               action.navigationType == .linkActivated || ["mailto", "tel"].contains(url.scheme ?? "") {
                UIApplication.shared.open(url)
                decisionHandler(.cancel)
                return
            }
            decisionHandler(.allow)
        }
    }
}
