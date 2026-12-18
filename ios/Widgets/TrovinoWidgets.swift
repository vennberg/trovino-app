import WidgetKit
import SwiftUI
import AppIntents
import ActivityKit

// Extensão de widgets do Trovino: tela inicial, tela bloqueada e Atividade ao Vivo da sequência.
// Visual pastel do app (rosa, creme, petróleo, lilás) com os mascotes. Dados vêm do App Group
// (ver Shared/TrovinoShared.swift), gravados pelo app a cada mudança no jogo.

@main
struct TrovinoWidgetBundle: WidgetBundle {
    var body: some Widget {
        StreakWidget()
        GoalWidget()
        ContinueWidget()
        QuestionWidget()
        CuriosityWidget()
        StreakLiveActivity()
    }
}

// MARK: - paleta e utilidades

enum Pz {
    static let ink = Color(red: 0x1E / 255, green: 0x1A / 255, blue: 0x1D / 255)
    static let ink2 = Color(red: 0x4A / 255, green: 0x42 / 255, blue: 0x46 / 255)
    static let pink = Color(red: 0xF7 / 255, green: 0xA8 / 255, blue: 0xB8 / 255)
    static let cream = Color(red: 0xFB / 255, green: 0xF6 / 255, blue: 0xD9 / 255)
    static let creamDeep = Color(red: 0xEA / 255, green: 0xDF / 255, blue: 0xB0 / 255)
    static let teal = Color(red: 0x2F / 255, green: 0x7A / 255, blue: 0x72 / 255)
    static let tealSoft = Color(red: 0xD6 / 255, green: 0xEF / 255, blue: 0xEA / 255)
    static let lilac = Color(red: 0xA9 / 255, green: 0xA3 / 255, blue: 0xF2 / 255)
    static let yellow = Color(red: 0xFF / 255, green: 0xD3 / 255, blue: 0x6E / 255)
    static let wine = Color(red: 0x5B / 255, green: 0x2E / 255, blue: 0x37 / 255)
    static let alert = Color(red: 0xC2 / 255, green: 0x41 / 255, blue: 0x2D / 255)
    static let orange = Color(red: 0xFF / 255, green: 0xB3 / 255, blue: 0x6B / 255)
    static let mint = Color(red: 0x5F / 255, green: 0xC7 / 255, blue: 0xB9 / 255)
}

extension Font {
    static func pz(_ size: CGFloat, _ weight: Font.Weight = .bold) -> Font { .system(size: size, weight: weight, design: .rounded) }
}

/// Mascote (PNG que vai junto da extensão).
struct Mascot: View {
    let name: String
    var body: some View {
        if let ui = UIImage(named: name) {
            Image(uiImage: ui).resizable().scaledToFit()
        } else {
            Color.clear
        }
    }
}

struct Kicker: View {
    let text: String
    var color: Color = Pz.ink
    var body: some View {
        Text(text.uppercased()).font(.pz(11, .heavy)).kerning(0.8).foregroundStyle(color).lineLimit(1)
    }
}

enum Links {
    static let lesson = URL(string: "trovino://open/licao")!
    static let trail = URL(string: "trovino://open/trilha")!
    static let home = URL(string: "trovino://open/inicio")!
}

/// Faixa da contagem regressiva (nunca invertida, mesmo se a meia-noite já passou).
func countdown(_ deadline: Date) -> ClosedRange<Date> { let now = Date(); return now...max(now, deadline) }

func plural(_ n: Int, _ one: String, _ many: String) -> String { n == 1 ? one : many }

// MARK: - linha do tempo comum (agora e meia-noite, quando o dia vira)

struct GameEntry: TimelineEntry {
    let date: Date
    let snap: WidgetSnapshot
    let isSample: Bool
}

struct GameProvider: TimelineProvider {
    func placeholder(in context: Context) -> GameEntry { GameEntry(date: Date(), snap: .sample, isSample: true) }

    func getSnapshot(in context: Context, completion: @escaping (GameEntry) -> Void) {
        completion(entry(at: Date(), preview: context.isPreview))
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<GameEntry>) -> Void) {
        let now = Date()
        let midnight = TrovinoShared.endOfDay(now)
        let entries = [entry(at: now, preview: false), entry(at: midnight.addingTimeInterval(1), preview: false)]
        completion(Timeline(entries: entries, policy: .after(midnight.addingTimeInterval(60))))
    }

    private func entry(at date: Date, preview: Bool) -> GameEntry {
        if let s = WidgetSnapshot.load() { return GameEntry(date: date, snap: s.adjusted(for: date), isSample: false) }
        return GameEntry(date: date, snap: .sample, isSample: preview)
    }
}

// MARK: - 1. Sequência (pequeno + tela bloqueada)

struct StreakWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: TrovinoShared.kindStreak, provider: GameProvider()) { e in
            StreakView(e: e).widgetURL(Links.lesson)
        }
        .configurationDisplayName("Sequência")
        .description("Seus dias seguidos e se a lição de hoje já foi feita.")
        .supportedFamilies([.systemSmall, .accessoryCircular, .accessoryInline])
    }
}

struct StreakView: View {
    @Environment(\.widgetFamily) var family
    let e: GameEntry
    var s: WidgetSnapshot { e.snap }

    var body: some View {
        switch family {
        case .accessoryCircular:
            ZStack {
                AccessoryWidgetBackground()
                VStack(spacing: 0) {
                    Image(systemName: "wineglass").font(.system(size: 13, weight: .bold))
                    Text("\(s.streak)").font(.pz(20, .heavy)).minimumScaleFactor(0.6)
                }
            }
            .containerBackground(for: .widget) { Color.clear }
        case .accessoryInline:
            Text(s.doneToday ? "🍷 \(s.streak) \(plural(s.streak, "dia", "dias")) · feito hoje"
                             : "🍷 \(s.streak) \(plural(s.streak, "dia", "dias")) · falta a lição")
                .containerBackground(for: .widget) { Color.clear }
        default:
            ZStack(alignment: .bottomTrailing) {
                VStack(alignment: .leading, spacing: 2) {
                    Kicker(text: "Sequência")
                    HStack(alignment: .firstTextBaseline, spacing: 4) {
                        Text("\(s.streak)").font(.pz(52, .heavy)).minimumScaleFactor(0.5).lineLimit(1)
                        Text(plural(s.streak, "dia", "dias")).font(.pz(15, .semibold))
                    }
                    Spacer(minLength: 0)
                    Text(s.doneToday ? "Feito hoje!" : (s.streak > 0 ? "Falta a lição de hoje" : "Comece hoje"))
                        .font(.pz(12, .semibold)).frame(maxWidth: 74, alignment: .leading).lineLimit(2)
                }
                .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
                Mascot(name: s.doneToday ? "uva-jump" : "uva-sleep")
                    .frame(width: 70, height: 70).offset(x: 10, y: 8)
            }
            .foregroundStyle(Pz.ink)
            .containerBackground(for: .widget) { Pz.pink }
        }
    }
}

// MARK: - 2. Meta do dia (pequeno + circular)

struct GoalWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: TrovinoShared.kindGoal, provider: GameProvider()) { e in
            GoalView(e: e).widgetURL(Links.lesson)
        }
        .configurationDisplayName("Meta do dia")
        .description("Quanto XP você já ganhou hoje.")
        .supportedFamilies([.systemSmall, .accessoryCircular])
    }
}

struct GoalView: View {
    @Environment(\.widgetFamily) var family
    let e: GameEntry
    var s: WidgetSnapshot { e.snap }
    var pct: Double { s.goal > 0 ? min(1, Double(s.xpToday) / Double(s.goal)) : 0 }

    var body: some View {
        switch family {
        case .accessoryCircular:
            Gauge(value: pct) {
                Text("XP")
            } currentValueLabel: {
                Text("\(s.xpToday)").font(.pz(16, .heavy))
            }
            .gaugeStyle(.accessoryCircularCapacity)
            .containerBackground(for: .widget) { Color.clear }
        default:
            VStack(spacing: 6) {
                Kicker(text: "Meta do dia").frame(maxWidth: .infinity, alignment: .leading)
                ZStack {
                    Circle().stroke(Pz.creamDeep, lineWidth: 11)
                    Circle().trim(from: 0, to: pct)
                        .stroke(Pz.teal, style: StrokeStyle(lineWidth: 11, lineCap: .round))
                        .rotationEffect(.degrees(-90))
                    VStack(spacing: 0) {
                        Text("\(s.xpToday)").font(.pz(24, .heavy))
                        Text("de \(s.goal) XP").font(.pz(11, .semibold)).foregroundStyle(Pz.ink2)
                    }
                }
                .frame(width: 84, height: 84)
                Text(s.xpToday >= s.goal ? "Meta batida!" : "faltam \(s.goal - s.xpToday) XP")
                    .font(.pz(12, .semibold)).foregroundStyle(Pz.teal)
            }
            .foregroundStyle(Pz.ink)
            .containerBackground(for: .widget) { Pz.cream }
        }
    }
}

// MARK: - 3. Continuar lição (médio + retangular da tela bloqueada)

struct ContinueWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: TrovinoShared.kindContinue, provider: GameProvider()) { e in
            ContinueView(e: e).widgetURL(Links.lesson)
        }
        .configurationDisplayName("Continuar lição")
        .description("A próxima lição da sua trilha, a um toque.")
        .supportedFamilies([.systemMedium, .accessoryRectangular])
    }
}

struct ContinueView: View {
    @Environment(\.widgetFamily) var family
    let e: GameEntry
    var s: WidgetSnapshot { e.snap }

    var body: some View {
        let l = s.lesson
        let progress = l.map { Double($0.index - 1) / Double(max($0.count, 1)) } ?? 1
        switch family {
        case .accessoryRectangular:
            VStack(alignment: .leading, spacing: 3) {
                Text(l?.title ?? "Trilha concluída").font(.pz(14, .bold)).lineLimit(1)
                ProgressView(value: progress)
                Text(l.map { "Lição \($0.index) de \($0.count) · \(s.xpToday)/\(s.goal) XP" } ?? "Veja a trilha").font(.pz(12, .medium)).lineLimit(1)
            }
            .containerBackground(for: .widget) { Color.clear }
        default:
            ZStack(alignment: .bottomTrailing) {
                VStack(alignment: .leading, spacing: 0) {
                    Kicker(text: l.map { "\($0.track) · Unidade \($0.unit)" } ?? "Trovino", color: Pz.tealSoft)
                    Text(l?.title ?? "Tudo concluído!").font(.pz(21, .bold)).lineLimit(2)
                        .frame(maxWidth: 200, alignment: .leading).padding(.top, 5)
                    if let l {
                        HStack(spacing: 8) {
                            ZStack(alignment: .leading) {
                                Capsule().fill(.white.opacity(0.25))
                                GeometryReader { g in Capsule().fill(Pz.yellow).frame(width: g.size.width * progress) }
                            }
                            .frame(height: 8)
                            Text("\(l.index - 1)/\(l.count)").font(.pz(12, .semibold))
                        }
                        .frame(width: 190).padding(.top, 8)
                    }
                    Spacer(minLength: 0)
                    Text(l == nil ? "Ver trilha" : "Continuar · 3 min")
                        .font(.pz(14, .bold)).foregroundStyle(Pz.ink)
                        .padding(.horizontal, 16).padding(.vertical, 8)
                        .background(Capsule().fill(Pz.yellow))
                }
                .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
                Mascot(name: "taca-hello").frame(width: 112, height: 128).offset(x: 6, y: 10)
            }
            .foregroundStyle(.white)
            .containerBackground(for: .widget) { Pz.teal }
        }
    }
}

// MARK: - 4. Pergunta do dia (médio, interativo: responde sem abrir o app)

struct AnswerQuestionIntent: AppIntent {
    static var title: LocalizedStringResource = "Responder a pergunta do dia"
    static var isDiscoverable: Bool = false

    @Parameter(title: "Dia") var day: String
    @Parameter(title: "Número do dia") var dayNumber: Int
    @Parameter(title: "Opção") var choice: Int

    init() {}
    init(day: String, dayNumber: Int, choice: Int) {
        self.day = day
        self.dayNumber = dayNumber
        self.choice = choice
    }

    func perform() async throws -> some IntentResult {
        let q = DailyQuestion.of(day: dayNumber)
        QuestionStore.record(day: day, choice: choice, correct: choice == q.correct)
        WidgetCenter.shared.reloadTimelines(ofKind: TrovinoShared.kindQuestion)
        return .result()
    }
}

struct QuestionEntry: TimelineEntry {
    let date: Date
    let day: String
    let dayNumber: Int
    let question: DailyQuestion
    let answer: Int?
}

struct QuestionProvider: TimelineProvider {
    func placeholder(in context: Context) -> QuestionEntry { make(Date()) }
    func getSnapshot(in context: Context, completion: @escaping (QuestionEntry) -> Void) { completion(make(Date())) }
    func getTimeline(in context: Context, completion: @escaping (Timeline<QuestionEntry>) -> Void) {
        let now = Date(), midnight = TrovinoShared.endOfDay(now)
        completion(Timeline(entries: [make(now), make(midnight.addingTimeInterval(1))], policy: .after(midnight.addingTimeInterval(60))))
    }
    private func make(_ date: Date) -> QuestionEntry {
        let n = TrovinoShared.dayNumber(date), key = TrovinoShared.dayKey(date)
        return QuestionEntry(date: date, day: key, dayNumber: n, question: DailyQuestion.of(day: n), answer: QuestionStore.answer(for: key))
    }
}

struct QuestionWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: TrovinoShared.kindQuestion, provider: QuestionProvider()) { e in
            QuestionView(e: e)
        }
        .configurationDisplayName("Pergunta do dia")
        .description("Uma pergunta por dia. Responda aqui mesmo e ganhe XP.")
        .supportedFamilies([.systemMedium])
    }
}

struct QuestionView: View {
    let e: QuestionEntry

    var body: some View {
        let q = e.question
        if let a = e.answer {
            let ok = a == q.correct
            HStack(spacing: 10) {
                Mascot(name: ok ? "taca-jump" : "barril-think").frame(width: 88, height: 124)
                VStack(alignment: .leading, spacing: 4) {
                    Kicker(text: ok ? "Acertou · +\(QuestionStore.reward) XP" : "Quase!", color: Pz.tealSoft)
                    Text(ok ? "\(q.options[q.correct])!" : "Era \(q.options[q.correct]).").font(.pz(18, .bold))
                    Text(q.explain + " Amanhã tem outra.").font(.pz(13, .medium)).foregroundStyle(.white.opacity(0.9)).lineLimit(3)
                }
                .frame(maxWidth: .infinity, alignment: .leading)
            }
            .foregroundStyle(.white)
            .containerBackground(for: .widget) { ok ? Pz.teal : Pz.wine }
            .widgetURL(Links.home)
        } else {
            HStack(spacing: 10) {
                Mascot(name: "barril-think").frame(width: 88, height: 124)
                VStack(alignment: .leading, spacing: 0) {
                    Kicker(text: "Pergunta do dia · +\(QuestionStore.reward) XP")
                    Text(q.text).font(.pz(15, .bold)).lineLimit(3).minimumScaleFactor(0.85).padding(.top, 5)
                    Spacer(minLength: 6)
                    HStack(spacing: 8) {
                        ForEach(0..<q.options.count, id: \.self) { i in
                            Button(intent: AnswerQuestionIntent(day: e.day, dayNumber: e.dayNumber, choice: i)) {
                                Text(q.options[i]).font(.pz(14, .bold)).lineLimit(1).minimumScaleFactor(0.7)
                                    .frame(maxWidth: .infinity, minHeight: 40)
                                    .background(RoundedRectangle(cornerRadius: 14).fill(.white))
                            }
                            .buttonStyle(.plain)
                        }
                    }
                }
                .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
            }
            .foregroundStyle(Pz.ink)
            .containerBackground(for: .widget) { Pz.lilac }
        }
    }
}

// MARK: - 5. Curiosidade do Barrica (grande)

struct CuriosityEntry: TimelineEntry {
    let date: Date
    let item: Curiosity
}

struct CuriosityProvider: TimelineProvider {
    func placeholder(in context: Context) -> CuriosityEntry { CuriosityEntry(date: Date(), item: Curiosity.all[0]) }
    func getSnapshot(in context: Context, completion: @escaping (CuriosityEntry) -> Void) {
        completion(CuriosityEntry(date: Date(), item: Curiosity.of(day: TrovinoShared.dayNumber())))
    }
    func getTimeline(in context: Context, completion: @escaping (Timeline<CuriosityEntry>) -> Void) {
        let now = Date(), midnight = TrovinoShared.endOfDay(now)
        let entries = [CuriosityEntry(date: now, item: Curiosity.of(day: TrovinoShared.dayNumber(now))),
                       CuriosityEntry(date: midnight.addingTimeInterval(1), item: Curiosity.of(day: TrovinoShared.dayNumber(midnight.addingTimeInterval(1))))]
        completion(Timeline(entries: entries, policy: .after(midnight.addingTimeInterval(60))))
    }
}

struct CuriosityWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: TrovinoShared.kindCuriosity, provider: CuriosityProvider()) { e in
            ZStack(alignment: .bottomTrailing) {
                VStack(alignment: .leading, spacing: 0) {
                    Kicker(text: "Você sabia? · troca todo dia", color: Pz.wine)
                    Text(e.item.title).font(.pz(22, .heavy)).padding(.top, 10).lineLimit(3)
                    Text(e.item.text).font(.pz(15, .regular)).foregroundStyle(Pz.ink2)
                        .frame(maxWidth: 190, alignment: .leading).padding(.top, 10)
                    Spacer(minLength: 0)
                    Text("Abrir o Trovino").font(.pz(14, .bold)).foregroundStyle(.white)
                        .padding(.horizontal, 16).padding(.vertical, 9)
                        .background(Capsule().fill(Pz.ink))
                }
                .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
                Mascot(name: "barril-hello").frame(width: 136, height: 166).offset(x: 10, y: 8)
            }
            .foregroundStyle(Pz.ink)
            .containerBackground(for: .widget) { Pz.cream }
            .widgetURL(Links.home)
        }
        .configurationDisplayName("Curiosidade do Barrica")
        .description("Uma curiosidade de vinho por dia.")
        .supportedFamilies([.systemLarge])
    }
}

// MARK: - 6. Atividade ao Vivo: sequência em risco (tela bloqueada + Ilha Dinâmica)

struct StreakLiveActivity: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: StreakActivityAttributes.self) { ctx in
            LiveLockView(state: ctx.state)
                .activityBackgroundTint(Pz.cream)
                .activitySystemActionForegroundColor(Pz.ink)
                .widgetURL(Links.lesson)
        } dynamicIsland: { ctx in
            let st = ctx.state
            return DynamicIsland {
                DynamicIslandExpandedRegion(.leading) {
                    Mascot(name: st.done ? "taca-jump-sm" : "uva-hello-sm").frame(width: 52, height: 52)
                }
                DynamicIslandExpandedRegion(.trailing) {
                    if st.done {
                        Image(systemName: "checkmark.circle.fill").font(.system(size: 26)).foregroundStyle(Pz.mint)
                    } else {
                        Text(timerInterval: countdown(st.deadline), countsDown: true)
                            .font(.pz(24, .heavy)).monospacedDigit().foregroundStyle(Pz.orange)
                            .frame(maxWidth: 96).multilineTextAlignment(.trailing)
                    }
                }
                DynamicIslandExpandedRegion(.center) {
                    VStack(alignment: .leading, spacing: 2) {
                        Text(st.done ? "\(st.streak) \(plural(st.streak, "dia", "dias"))! Sequência salva" : "Sequência de \(st.streak) \(plural(st.streak, "dia", "dias"))")
                            .font(.pz(14, .semibold)).foregroundStyle(Pz.pink).lineLimit(1)
                        Text(st.done ? "Até amanhã" : "Falta 1 lição para salvar hoje")
                            .font(.pz(13, .regular)).foregroundStyle(.white.opacity(0.85)).lineLimit(1)
                    }
                    .frame(maxWidth: .infinity, alignment: .leading)
                }
                DynamicIslandExpandedRegion(.bottom) {
                    if !st.done {
                        Link(destination: Links.lesson) {
                            Text("Jogar agora").font(.pz(14, .bold)).foregroundStyle(Pz.ink)
                                .frame(maxWidth: .infinity, minHeight: 36)
                                .background(Capsule().fill(Pz.yellow))
                        }
                    }
                }
            } compactLeading: {
                HStack(spacing: 3) {
                    Image(systemName: "wineglass").font(.system(size: 13, weight: .bold))
                    Text("\(st.streak)").font(.pz(14, .heavy))
                }
                .foregroundStyle(Pz.pink)
            } compactTrailing: {
                if st.done {
                    Image(systemName: "checkmark.circle.fill").foregroundStyle(Pz.mint)
                } else {
                    Text(timerInterval: countdown(st.deadline), countsDown: true)
                        .font(.pz(14, .bold)).monospacedDigit().foregroundStyle(Pz.orange)
                        .frame(maxWidth: 64)
                }
            } minimal: {
                Image(systemName: st.done ? "checkmark" : "wineglass").font(.system(size: 13, weight: .bold)).foregroundStyle(Pz.pink)
            }
            .widgetURL(Links.lesson)
            .keylineTint(Pz.pink)
        }
    }
}

struct LiveLockView: View {
    let state: StreakActivityAttributes.ContentState

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            HStack(spacing: 6) {
                Image(systemName: "wineglass").font(.system(size: 12, weight: .bold))
                Text(state.done ? "TROVINO · SEQUÊNCIA SALVA" : "TROVINO · SEQUÊNCIA EM RISCO").font(.pz(11, .heavy)).kerning(0.8)
            }
            .foregroundStyle(Pz.wine)
            HStack(alignment: .bottom, spacing: 10) {
                VStack(alignment: .leading, spacing: 2) {
                    if state.done {
                        Text("\(state.streak) \(plural(state.streak, "dia", "dias")) seguidos!").font(.pz(28, .heavy))
                        Text("Lição de hoje feita. Até amanhã!").font(.pz(14, .medium)).foregroundStyle(Pz.ink2)
                    } else {
                        Text("Seus \(state.streak) \(plural(state.streak, "dia", "dias")) acabam em").font(.pz(15, .semibold))
                        Text(timerInterval: countdown(state.deadline), countsDown: true)
                            .font(.pz(42, .heavy)).monospacedDigit().foregroundStyle(Pz.alert)
                    }
                }
                .frame(maxWidth: .infinity, alignment: .leading)
                Mascot(name: state.done ? "taca-jump-sm" : "uva-hello-sm").frame(width: 78, height: 78)
            }
            if !state.done {
                HStack(spacing: 10) {
                    Text("Uma lição de 3 min salva o dia").font(.pz(12, .medium)).foregroundStyle(Pz.ink2)
                    Spacer(minLength: 0)
                    Text("Jogar agora").font(.pz(14, .bold)).foregroundStyle(.white)
                        .padding(.horizontal, 16).padding(.vertical, 9)
                        .background(Capsule().fill(Pz.ink))
                }
            }
        }
        .foregroundStyle(Pz.ink)
        .padding(16)
    }
}
