import Foundation
import WidgetKit
import ActivityKit

/// Lado do app dos widgets: recebe o retrato do jogo (JS 'widget-sync'), grava no App Group,
/// redesenha os widgets, cuida da Atividade ao Vivo da sequência e devolve ao jogo o XP da
/// Pergunta do dia e a tela pedida por um toque num widget.
/// Lado JS: src/game/widgets.js. Código comum: Shared/TrovinoShared.swift.
@MainActor
enum WidgetBridge {
    /// Tela pedida por um toque num widget (trovino://open/licao) antes do jogo carregar.
    static var pendingRoute: String?

    /// A Atividade ao Vivo só aparece nas últimas horas do dia, quando falta a lição.
    nonisolated static let liveFromHour = 16

    static func sync(_ raw: [String: Any]?) -> [String: Any] {
        if let raw, let data = try? JSONSerialization.data(withJSONObject: raw),
           let snap = try? JSONDecoder().decode(WidgetSnapshot.self, from: data) {
            snap.save()
            WidgetCenter.shared.reloadAllTimelines() // o JS só manda quando algo mudou
            Task { await updateLiveActivity(snap) }
        }
        var out: [String: Any] = ["xp": QuestionStore.takePendingXP()]
        if let r = pendingRoute { out["route"] = r; pendingRoute = nil }
        return out
    }

    /// trovino://open/<tela>: abre a tela no jogo (ou guarda para quando ele carregar).
    static func handle(url: URL, bridge: NativeBridge?) {
        guard url.scheme == appScheme, url.host == "open" else { return }
        let route = url.pathComponents.dropFirst().first ?? "inicio"
        if let web = bridge?.webView, !web.isLoading {
            web.evaluateJavaScript("window.__trovinoOpen ? (window.__trovinoOpen('\(route)'), true) : false") { result, _ in
                if (result as? Bool) != true { pendingRoute = route }
            }
        } else {
            pendingRoute = route
        }
    }

    // MARK: Atividade ao Vivo

    nonisolated static func updateLiveActivity(_ snap: WidgetSnapshot) async {
        let current = Activity<StreakActivityAttributes>.activities
        let deadline = TrovinoShared.endOfDay()

        // lição feita: mostra "sequência salva" e some em 1 minuto
        if snap.doneToday {
            for a in current where !a.content.state.done {
                let st = StreakActivityAttributes.ContentState(streak: snap.streak, deadline: deadline, done: true)
                await a.end(ActivityContent(state: st, staleDate: nil), dismissalPolicy: .after(Date().addingTimeInterval(60)))
            }
            return
        }

        // de outro dia (ficou aberta): encerra
        for a in current where a.content.state.deadline != deadline {
            await a.end(nil, dismissalPolicy: .immediate)
        }

        let hour = Calendar.current.component(.hour, from: Date())
        guard snap.streak > 0, hour >= liveFromHour,
              ActivityAuthorizationInfo().areActivitiesEnabled else { return }
        let st = StreakActivityAttributes.ContentState(streak: snap.streak, deadline: deadline, done: false)
        let live = Activity<StreakActivityAttributes>.activities.filter { $0.activityState == .active }
        if let a = live.first {
            if a.content.state != st { await a.update(ActivityContent(state: st, staleDate: deadline)) }
            return
        }
        _ = try? Activity.request(attributes: StreakActivityAttributes(),
                                  content: ActivityContent(state: st, staleDate: deadline),
                                  pushType: nil)
    }
}
