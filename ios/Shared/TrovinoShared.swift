import Foundation
#if canImport(ActivityKit)
import ActivityKit
#endif

/// Código usado pelo app E pela extensão de widgets (os dois alvos compilam este arquivo).
/// Os dois conversam pelo App Group: o app grava o retrato do jogo, os widgets leem;
/// o widget da Pergunta do dia grava a resposta, o app soma o XP quando abre.
enum TrovinoShared {
    static let appGroup = "group.com.vennberg.trovino"
    static var defaults: UserDefaults { UserDefaults(suiteName: appGroup) ?? .standard }

    // tipos de widget (para recarregar um só quando precisar)
    static let kindStreak = "TrovinoStreak"
    static let kindGoal = "TrovinoGoal"
    static let kindContinue = "TrovinoContinue"
    static let kindQuestion = "TrovinoQuestion"
    static let kindCuriosity = "TrovinoCuriosity"

    /// Chave de dia no formato do jogo (AAAA-MM-DD, fuso do iPhone).
    static func dayKey(_ date: Date = Date()) -> String {
        let c = Calendar.current.dateComponents([.year, .month, .day], from: date)
        return String(format: "%04d-%02d-%02d", c.year ?? 2026, c.month ?? 1, c.day ?? 1)
    }

    /// Meia-noite que encerra o dia de hoje (prazo da sequência).
    static func endOfDay(_ date: Date = Date()) -> Date {
        let cal = Calendar.current
        return cal.date(byAdding: .day, value: 1, to: cal.startOfDay(for: date)) ?? date.addingTimeInterval(86_400)
    }

    /// Número do dia (muda à meia-noite local), para sortear a pergunta e a curiosidade.
    static func dayNumber(_ date: Date = Date()) -> Int {
        let start = Calendar.current.startOfDay(for: date)
        return Int(start.timeIntervalSince1970 / 86_400 + 0.5)
    }
}

// MARK: - retrato do jogo (o que o JavaScript manda em 'widget-sync')

struct WidgetLesson: Codable, Hashable {
    var id: String
    var title: String
    var track: String
    var unit: Int
    var unitTitle: String
    var index: Int
    var count: Int
}

struct WidgetSnapshot: Codable, Hashable {
    var name: String = ""
    var streak: Int = 0
    var best: Int = 0
    var doneToday: Bool = false
    var xpToday: Int = 0
    var goal: Int = 30
    var lesson: WidgetLesson?
    var day: String = ""
    var at: Double = 0

    static let key = "trovino.widget.snapshot"

    static func load() -> WidgetSnapshot? {
        guard let data = TrovinoShared.defaults.data(forKey: key) else { return nil }
        return try? JSONDecoder().decode(WidgetSnapshot.self, from: data)
    }

    func save() {
        if let data = try? JSONEncoder().encode(self) { TrovinoShared.defaults.set(data, forKey: Self.key) }
    }

    /// O retrato foi feito noutro dia: a lição "de hoje" ainda não foi feita e a sequência pode ter
    /// quebrado (se o último dia feito não foi ontem).
    func adjusted(for date: Date = Date()) -> WidgetSnapshot {
        let today = TrovinoShared.dayKey(date)
        guard !day.isEmpty, day != today else { return self }
        var s = self
        let yesterday = TrovinoShared.dayKey(Calendar.current.date(byAdding: .day, value: -1, to: date) ?? date)
        // feito no dia do retrato e o retrato é de ontem: continua valendo, mas em risco
        if !(doneToday && day == yesterday) { s.streak = 0 }
        s.doneToday = false
        s.xpToday = 0
        s.day = today
        return s
    }

    /// Exemplo para a galeria de widgets e para quem ainda não abriu o app.
    static let sample = WidgetSnapshot(
        name: "", streak: 12, best: 12, doneToday: false, xpToday: 20, goal: 30,
        lesson: WidgetLesson(id: "", title: "Taninos sem medo", track: "ESCOLA DO VINHO", unit: 3, unitTitle: "Estrutura do vinho", index: 4, count: 6),
        day: "", at: 0)
}

// MARK: - Pergunta do dia (respondida no próprio widget)

struct DailyQuestion: Hashable {
    let text: String
    let options: [String]   // sempre 2
    let correct: Int
    let explain: String

    static func of(day: Int) -> DailyQuestion { bank[((day % bank.count) + bank.count) % bank.count] }

    static let bank: [DailyQuestion] = [
        .init(text: "Qual uva é a estrela de Mendoza?", options: ["Malbec", "Carménère"], correct: 0, explain: "Mendoza é a capital mundial do Malbec."),
        .init(text: "A Carménère virou símbolo de qual país?", options: ["Argentina", "Chile"], correct: 1, explain: "Foi redescoberta no Chile, onde era confundida com Merlot."),
        .init(text: "O Champagne de verdade vem de qual país?", options: ["França", "Itália"], correct: 0, explain: "Só a região de Champagne, na França, pode usar o nome."),
        .init(text: "De onde vêm a maior parte dos taninos do vinho tinto?", options: ["Do açúcar da uva", "Das cascas e sementes"], correct: 1, explain: "Cascas e sementes, e também a madeira da barrica."),
        .init(text: "O Prosecco é um espumante de qual país?", options: ["Itália", "Espanha"], correct: 0, explain: "Vem do nordeste da Itália, do Vêneto e de Friuli."),
        .init(text: "A Tannat é a uva símbolo de qual país?", options: ["Chile", "Uruguai"], correct: 1, explain: "O Uruguai adotou a Tannat como uva nacional."),
        .init(text: "Sauvignon Blanc é uma uva…", options: ["Branca", "Tinta"], correct: 0, explain: "É branca, de aromas cítricos e herbáceos."),
        .init(text: "Como guardar garrafas com rolha de cortiça?", options: ["Em pé", "Deitadas"], correct: 1, explain: "Deitadas, a rolha fica úmida e não deixa o ar entrar."),
        .init(text: "O Vale dos Vinhedos fica em qual estado?", options: ["Rio Grande do Sul", "Santa Catarina"], correct: 0, explain: "Fica na Serra Gaúcha, perto de Bento Gonçalves."),
        .init(text: "Qual a uva principal do Chianti?", options: ["Nebbiolo", "Sangiovese"], correct: 1, explain: "A Sangiovese é a base do Chianti, na Toscana."),
        .init(text: "Safra no rótulo quer dizer…", options: ["Ano da colheita", "Ano do engarrafamento"], correct: 0, explain: "É o ano em que as uvas foram colhidas."),
        .init(text: "O Barolo é feito com qual uva?", options: ["Merlot", "Nebbiolo"], correct: 1, explain: "Nebbiolo, no Piemonte, norte da Itália."),
        .init(text: "Vinho “seco” é aquele com…", options: ["Pouco açúcar", "Muito tanino"], correct: 0, explain: "Seco quer dizer pouco ou nenhum açúcar residual."),
        .init(text: "Syrah e Shiraz são…", options: ["Uvas diferentes", "A mesma uva"], correct: 1, explain: "É a mesma uva; Shiraz é o nome usado na Austrália."),
        .init(text: "A Torrontés é uma uva branca típica de qual país?", options: ["Argentina", "França"], correct: 0, explain: "Brilha em Salta, no norte da Argentina."),
        .init(text: "O espumante pelo método tradicional faz a segunda fermentação…", options: ["Num tanque", "Na garrafa"], correct: 1, explain: "Na própria garrafa, como em Champagne."),
        .init(text: "Pinot Noir é uma uva…", options: ["Tinta", "Branca"], correct: 0, explain: "Tinta, de casca fina, delicada e elegante."),
        .init(text: "Vinho laranja é…", options: ["Vinho com suco de laranja", "Branco feito com as cascas"], correct: 1, explain: "Uvas brancas fermentadas com as cascas, como um tinto."),
        .init(text: "A Cava é o espumante de qual país?", options: ["Espanha", "Portugal"], correct: 0, explain: "A maior parte vem da Catalunha, na Espanha."),
        .init(text: "Decantar um vinho serve para…", options: ["Gelar mais rápido", "Arejar e separar a borra"], correct: 1, explain: "O ar abre os aromas e a borra fica no fundo."),
        .init(text: "O Vinho do Porto é de qual país?", options: ["Portugal", "Espanha"], correct: 0, explain: "Vem do Vale do Douro, em Portugal."),
        .init(text: "Um vinho “encorpado” tem…", options: ["Mais bolhas", "Mais peso na boca"], correct: 1, explain: "Corpo é a sensação de peso e textura na boca."),
        .init(text: "O Vale de Colchagua fica em qual país?", options: ["Chile", "Argentina"], correct: 0, explain: "Fica no Vale Central do Chile, famoso pelos tintos."),
        .init(text: "O Riesling é mais ligado a qual país?", options: ["Argentina", "Alemanha"], correct: 1, explain: "A Alemanha é a casa clássica do Riesling."),
        .init(text: "O rosé costuma ser feito com uvas…", options: ["Tintas", "Brancas"], correct: 0, explain: "Tintas, com pouco tempo de contato com as cascas."),
        .init(text: "A Rioja é uma região de qual país?", options: ["Itália", "Espanha"], correct: 1, explain: "Fica no norte da Espanha; a uva-estrela é a Tempranillo."),
        .init(text: "Espumante se serve em qual temperatura?", options: ["6 a 8 °C", "18 a 20 °C"], correct: 0, explain: "Bem gelado, entre 6 e 8 °C."),
        .init(text: "A Serra Gaúcha é famosa principalmente por…", options: ["Vinho do Porto", "Espumantes"], correct: 1, explain: "Os espumantes da Serra Gaúcha são premiados no mundo todo."),
    ]
}

/// Respostas da Pergunta do dia e o XP que o app ainda não somou.
enum QuestionStore {
    static let answersKey = "trovino.widget.answers"   // dia -> opção escolhida
    static let pendingKey = "trovino.widget.pendingXP"
    static let reward = 5

    static func answer(for day: String) -> Int? {
        (TrovinoShared.defaults.dictionary(forKey: answersKey) as? [String: Int])?[day]
    }

    /// Grava a resposta (só a primeira do dia conta) e guarda o XP se acertou.
    static func record(day: String, choice: Int, correct: Bool) {
        let d = TrovinoShared.defaults
        var all = (d.dictionary(forKey: answersKey) as? [String: Int]) ?? [:]
        guard all[day] == nil else { return }
        all[day] = choice
        if all.count > 40 { for k in all.keys.sorted().prefix(all.count - 40) { all.removeValue(forKey: k) } }
        d.set(all, forKey: answersKey)
        if correct { d.set(d.integer(forKey: pendingKey) + reward, forKey: pendingKey) }
    }

    /// O app pega o XP pendente (e zera).
    static func takePendingXP() -> Int {
        let d = TrovinoShared.defaults
        let xp = d.integer(forKey: pendingKey)
        if xp > 0 { d.set(0, forKey: pendingKey) }
        return xp
    }
}

// MARK: - Curiosidade do Barrica (widget grande)

struct Curiosity: Hashable {
    let title: String
    let text: String

    static func of(day: Int) -> Curiosity { all[((day % all.count) + all.count) % all.count] }

    static let all: [Curiosity] = [
        .init(title: "Por que o vinho tinto “amarra” a boca?", text: "São os taninos da casca da uva e da madeira. Eles se prendem às proteínas da saliva."),
        .init(title: "Por que segurar a taça pela haste?", text: "A mão esquenta o vinho e deixa marcas no bojo. Pela haste ele fica na temperatura certa."),
        .init(title: "O que são as “lágrimas” na taça?", text: "Gotas que escorrem por causa do álcool que evapora. Não dizem nada sobre a qualidade."),
        .init(title: "Branco pode ser feito de uva tinta?", text: "Pode. O suco da maioria das uvas tintas é claro; a cor vem da casca. O Champagne usa Pinot Noir assim."),
        .init(title: "Por que girar o vinho na taça?", text: "O ar solta os aromas. Depois de girar, o nariz encontra bem mais coisas."),
        .init(title: "Rolha de rosca é ruim?", text: "Não. Ela protege bem o frescor e é comum em brancos e vinhos para beber jovens."),
        .init(title: "O que é a borra no fundo da garrafa?", text: "Pigmentos e taninos que se juntam com o tempo. É natural; decantar resolve."),
        .init(title: "Por que barrica de carvalho?", text: "A madeira deixa o ar entrar devagar e dá notas de baunilha, tosta e especiarias."),
        .init(title: "Vinho aberto dura quanto?", text: "Tampado e na geladeira, um tinto aguenta uns 3 a 5 dias. Espumante perde a bolha antes."),
        .init(title: "Por que o espumante faz tanta bolha?", text: "É gás carbônico da segunda fermentação, preso na garrafa sob pressão."),
        .init(title: "O que é “terroir”?", text: "Solo, clima, relevo e o jeito de cultivar: tudo que faz um vinho ter a cara do lugar."),
        .init(title: "Todo vinho melhora com o tempo?", text: "Não. A maioria é feita para beber jovem. Só alguns ganham com anos de garrafa."),
    ]
}

// MARK: - Atividade ao Vivo da sequência

#if canImport(ActivityKit)
struct StreakActivityAttributes: ActivityAttributes {
    struct ContentState: Codable, Hashable {
        var streak: Int
        var deadline: Date   // meia-noite de hoje
        var done: Bool       // lição feita: mostra "sequência salva" e encerra
    }
}
#endif
