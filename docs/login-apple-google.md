# Entrar com Apple e Google: o que configurar

O código já está pronto (PR "Entrar com Apple e Google"). Faltam as chaves nos consoles. Siga na ordem; leva uns 30 minutos.
Valores fixos do Trovino usados abaixo:

| O quê | Valor |
|---|---|
| Projeto Supabase | `yhdrhezjhuvpgdxettyv` |
| URL de retorno do Supabase | `https://yhdrhezjhuvpgdxettyv.supabase.co/auth/v1/callback` |
| Bundle ID do app | `com.vennberg.trovino` |
| Team ID da Apple | `2486JN33XM` |
| Services ID (login da Apple no site) | `io.trovino.web` (sugestão; pode ser outro, mas use o mesmo em todo lugar) |

---

## 1. Google Cloud (login com Google)

1. Abra https://console.cloud.google.com e crie (ou escolha) o projeto **Trovino**.
2. Menu **Google Auth Platform > Branding** (em consoles antigos: *APIs e serviços > Tela de consentimento OAuth*):
   - Nome do app: `Trovino`; e-mail de suporte: o seu; logo (opcional).
   - Página inicial `https://trovino.io`, privacidade `https://trovino.io/privacidade.html`, termos `https://trovino.io/termos.html`.
   - Domínios autorizados: `trovino.io` e `supabase.co`.
3. **Audience**: tipo *External*. Clique em **Publish app** (sair de "Testing"; senão só e-mails de teste conseguem entrar).
4. **Data Access**: deixe só os escopos básicos `openid`, `email`, `profile` (não pedem verificação do Google).
5. **Clients > Create client**:
   - Tipo: **Web application**, nome `Trovino Supabase`.
   - *Authorized JavaScript origins*: `https://trovino.io`
   - *Authorized redirect URIs*: `https://yhdrhezjhuvpgdxettyv.supabase.co/auth/v1/callback`
   - Crie e **copie o Client ID e o Client secret**.

> No iPhone o Google abre numa janela segura do sistema (não no WebView), então este mesmo client Web serve para o app. Não precisa de client iOS.

## 2. Apple Developer (Entrar com a Apple)

Em https://developer.apple.com/account/resources:

1. **Identifiers > App IDs > `com.vennberg.trovino`**: marque **Sign In with Apple** (*Enable as a primary App ID*) e salve. O Xcode vai pedir para atualizar o perfil de assinatura; aceite.
2. **Identifiers > + > Services IDs** (só para o login no site trovino.io):
   - Description `Trovino Web`, Identifier `io.trovino.web`. Registre.
   - Abra o Services ID, marque **Sign In with Apple > Configure**:
     - Primary App ID: `com.vennberg.trovino`
     - Domains and Subdomains: `yhdrhezjhuvpgdxettyv.supabase.co`
     - Return URLs: `https://yhdrhezjhuvpgdxettyv.supabase.co/auth/v1/callback`
   - Salve (Next > Done > Continue > Save).
3. **Keys > +**: nome `Trovino Sign in with Apple`, marque **Sign in with Apple > Configure** e escolha `com.vennberg.trovino`. Registre e **baixe o arquivo `AuthKey_XXXXXXXXXX.p8`** (a Apple só deixa baixar uma vez; guarde num lugar seguro). Anote o **Key ID** (os 10 caracteres do nome do arquivo).
4. Gere o segredo do site, no Mac, dentro da pasta do repositório:
   ```
   node scripts/apple-secret.mjs ~/Downloads/AuthKey_XXXXXXXXXX.p8 XXXXXXXXXX 2486JN33XM io.trovino.web
   ```
   Ele imprime um texto longo (o segredo) e a data em que vence. **Vence em 6 meses**: ponha um lembrete para rodar de novo e colar no Supabase (se vencer, só o login da Apple no site para; o do iPhone não usa este segredo).

## 3. Supabase (painel do projeto `yhdrhezjhuvpgdxettyv`)

1. **Authentication > Sign In / Providers > Google**: ligue, cole o Client ID e o Client secret do passo 1. Salve.
2. **Authentication > Sign In / Providers > Apple**: ligue.
   - *Client IDs*: `io.trovino.web,com.vennberg.trovino` (os dois, separados por vírgula: o primeiro é o site, o segundo o iPhone).
   - *Secret Key (for OAuth)*: o texto gerado no passo 2.4.
   - Salve.
3. **Authentication > Sign In / Providers** (ou *Settings*): ligue **Allow manual linking**. É isso que deixa uma conta antiga de usuário e senha ganhar Apple/Google sem perder o progresso.
4. **Authentication > URL Configuration**:
   - Site URL: `https://trovino.io/jogar/` (o jogo; a raiz do domínio é a página de apresentação)
   - Redirect URLs (adicione cada linha):
     ```
     https://trovino.io/**
     https://www.trovino.io/**
     https://vk.ia.br/trovino/**
     trovino://**
     http://localhost:5173/**
     ```
5. **SQL Editor**: rode o arquivo `supabase/apple-tokens.sql` do repositório (cria a tabela que guarda o token da Apple para revogar quando alguém apagar a conta).
6. **Edge Functions > Secrets**: crie
   - `APPLE_TEAM_ID` = `2486JN33XM`
   - `APPLE_KEY_ID` = o Key ID do passo 2.3
   - `APPLE_PRIVATE_KEY` = o conteúdo inteiro do `.p8` (abra no TextEdit e copie tudo, inclusive as linhas `-----BEGIN/END PRIVATE KEY-----`)
   - `APPLE_CLIENT_ID` = `com.vennberg.trovino`
7. **Edge Functions**:
   - Crie a função **`apple-token`** colando `supabase/functions/apple-token/index.ts` (verificação de JWT **ligada**).
   - Atualize a **`delete-account`** colando `supabase/functions/delete-account/index.ts` (agora revoga o token da Apple antes de apagar a conta; o resto é igual).

## 4. iPhone (Xcode)

- Copiar `ios/Sources/Trovino/NativeBridge.swift` para `~/Apps/Trovino` (e para o projeto do Xcode).
- Ligar o recurso **Sign in with Apple** no target (o arquivo `ios/Resources/Trovino.entitlements` tem a chave `com.apple.developer.applesignin`). No XcodeGen: `entitlements: path: ...` no target, ou *Signing & Capabilities > + Capability > Sign in with Apple*.
- Gerar o web de novo (`npm run build`) e copiar para a pasta `web` do app.

## 5. Teste rápido

1. Site (depois do merge, trovino.io): **Continuar com Google** e **Continuar com Apple** criam conta nova e caem no onboarding.
2. Conta antiga: entre com usuário e senha > **Perfil** > Apple ou Google > **Vincular**. Saia e entre de novo pelo botão da Apple/Google: o progresso tem que ser o mesmo.
3. iPhone: o botão da Apple abre a folha nativa (Face ID); o do Google abre uma janela segura do sistema e volta sozinho.
4. iPhone: **Perfil > Apagar minha conta** numa conta da Apple. Em Ajustes > [seu nome] > Entrar com a Apple, o Trovino some da lista (token revogado).

## Por que é assim

- **Regra 4.8 da App Store**: app que oferece login do Google precisa oferecer também "Entrar com a Apple". A Apple vem primeiro e com o mesmo destaque.
- **Google em WebView**: o Google bloqueia login dentro de WebView embutido (`disallowed_useragent`). Por isso o app usa `ASWebAuthenticationSession`.
- **Apagar conta (5.1.1(v))**: para contas da Apple, a Apple pede revogar o token ao apagar a conta. A função `apple-token` guarda o token no primeiro login; `delete-account` revoga.
- **Conta antiga vs. nova**: quem já tem usuário e senha e toca direto em "Continuar com Google" cria um caderno **novo e vazio**. A tela de login avisa para entrar com usuário e senha e vincular pelo Perfil.
