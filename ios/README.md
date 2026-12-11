# Trovino para iPhone (cópia versionada)

O projeto que compila fica no Mac mini em `~/Apps/Trovino` (Swift + WKWebView, empacotado com xtool 1.24).
Esta pasta guarda uma cópia dos arquivos nativos para histórico e revisão. A pasta `web` (build do React)
não vem para cá: ela é gerada com `npm run build:app` e o conteúdo de `dist/jogar/` é copiado para `Sources/Trovino/web`
(`npm run build` monta só o site trovino.io, sem o jogo).

- `Sources/Trovino/ContentView.swift`: WebView que serve o jogo embutido pelo esquema `trovino://`.
- `Sources/Trovino/NativeBridge.swift`: ponte com o JavaScript (`src/game/native.js`): vibração, lembrete
  diário (notificação local), compartilhar, faixa etária da Apple (Declared Age Range), alert/confirm.
- `NativeBridge.swift` também faz o login: "Entrar com a Apple" nativo (`apple-signin`, folha da Apple) e o
  login do Google fora do WebView (`web-auth`, ASWebAuthenticationSession que volta em `trovino://auth-callback`).
- `Resources/Trovino.entitlements`: recurso Sign in with Apple (`com.apple.developer.applesignin`). O App ID
  `com.vennberg.trovino` precisa do recurso "Sign in with Apple" ligado no Apple Developer.
- `Sources/Trovino/PrivacyInfo.xcprivacy`: manifesto de privacidade (bate com o App Store Connect).
- `Resources/Info.plist`: textos de permissão de câmera e fotos, `ITSAppUsesNonExemptEncryption = false`.

Para a App Store o envio precisa sair do Xcode (Archive > Distribute), não do `xtool dev`.
Ver o checklist da App Store no projeto.
