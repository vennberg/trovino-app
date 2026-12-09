// swift-tools-version: 6.0

import PackageDescription

let package = Package(
    name: "Trovino",
    platforms: [
        .iOS(.v17),
        .macOS(.v14),
    ],
    products: [
        // Um projeto xtool tem exatamente um produto library: o app.
        .library(
            name: "Trovino",
            targets: ["Trovino"]
        ),
    ],
    targets: [
        .target(
            name: "Trovino",
            // O jogo (build do Vite) vai embutido no app.
            resources: [.copy("web"), .copy("PrivacyInfo.xcprivacy")],
            // Marca o app como feito com o SDK atual do iOS (27.2), para o iPhone Duo
            // aberto não abrir o app em modo de compatibilidade (encolhido).
            linkerSettings: [.unsafeFlags(["-Xlinker", "-platform_version", "-Xlinker", "ios", "-Xlinker", "17.0", "-Xlinker", "27.2"])]
        ),
    ]
)
