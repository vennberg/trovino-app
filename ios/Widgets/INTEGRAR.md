# Widgets e Atividade ao Vivo: como entrar no projeto Xcode do Mac

O projeto que vai para a loja fica em `~/Apps/Trovino/Xcode` (XcodeGen, `project.yml`).
Arquivos novos desta pasta e o que muda no app:

| Arquivo | Alvo |
|---|---|
| `ios/Shared/TrovinoShared.swift` | app **e** extensão (App Group, retrato do jogo, Pergunta do dia, curiosidades, atributos da Atividade ao Vivo) |
| `ios/Widgets/TrovinoWidgets.swift` | extensão (5 widgets + Atividade ao Vivo) |
| `ios/Widgets/Mascots/*.png` | extensão (recursos) |
| `ios/Widgets/Info.plist`, `TrovinoWidgets.entitlements` | extensão |
| `ios/Sources/Trovino/WidgetBridge.swift` | app (ação `widget-sync`, deep link, Atividade ao Vivo) |
| `NativeBridge.swift`, `ContentView.swift` | app (caso `widget-sync`, `NativeBridge.current`, `.onOpenURL`) |
| `Info.plist` do app | `CFBundleURLTypes` (`trovino`) e `NSSupportsLiveActivities = YES` |
| entitlements do app | `com.apple.security.application-groups` = `group.com.vennberg.trovino` |

Trecho do `project.yml` (ajustar caminhos ao que já existe lá):

```yaml
targets:
  Trovino:
    # ... o que já existe ...
    sources:
      - Sources/Trovino          # já existe
      - Shared                   # NOVO
    dependencies:
      - target: TrovinoWidgets   # NOVO: embute a extensão
  TrovinoWidgets:
    type: app-extension
    platform: iOS
    deploymentTarget: "17.0"
    sources:
      - Widgets/TrovinoWidgets.swift
      - Shared
      - path: Widgets/Mascots
        buildPhase: resources
    info:
      path: Widgets/Info.plist
    entitlements:
      path: Widgets/TrovinoWidgets.entitlements
    settings:
      base:
        PRODUCT_BUNDLE_IDENTIFIER: com.vennberg.trovino.widgets
        DEVELOPMENT_TEAM: 2486JN33XM
        CODE_SIGN_STYLE: Automatic
        TARGETED_DEVICE_FAMILY: "1"
        SWIFT_VERSION: "6.0"
        MARKETING_VERSION: <igual ao app>
        CURRENT_PROJECT_VERSION: <igual ao app>
```

Assinatura automática cria o App ID `com.vennberg.trovino.widgets` e o App Group `group.com.vennberg.trovino`
(Xcode com a conta logada). Se não criar, ligar "App Groups" nos dois App IDs no Apple Developer.

Teste rápido: instalar, abrir o app (manda o primeiro retrato), segurar a tela inicial › + › Trovino.
A Atividade ao Vivo aparece a partir das 16h se a sequência for maior que zero e a lição de hoje faltar
(abrir o app nesse horário). Ela some 1 minuto depois da lição feita.
