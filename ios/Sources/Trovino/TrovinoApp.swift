import SwiftUI
import AVFoundation

@main
struct TrovinoApp: App {
    init() {
        // Os sons do jogo tocam mesmo com a chave de silencioso ligada, sem parar a música de outros apps.
        let session = AVAudioSession.sharedInstance()
        try? session.setCategory(.playback, mode: .default, options: [.mixWithOthers])
        try? session.setActive(true)
    }

    var body: some Scene {
        WindowGroup {
            ContentView()
                .preferredColorScheme(.light)
        }
    }
}
