# Estado atual do projeto — onde paramos

**Última atualização:** 2026-05-28 (véspera do lançamento da liga POE2 0.5)

> Este arquivo é o **ponto de entrada** pra retomar o trabalho.
> Lê isso primeiro, depois o `README.md` se quiser contexto geral.

---

## TL;DR

- ✅ **Fase 0** (setup completo)
- ✅ **Fase 1.1 – 1.6** (login GGG por POESESSID, persistência no keyring, listagem de ligas POE2)
- ⏳ **Próximo: Fase 1.7** — `list_stash_tabs(league)` + rate limiter
- 🧪 Falta o usuário **testar o fluxo de login com um POESESSID real** (ver "Validação pendente" abaixo)

---

## Como rodar a app agora

```bash
export PATH="$HOME/.nvm/versions/node/v22.22.3/bin:$PATH"
cd /home/jpedro/Github/POELootSense
npm run tauri dev
```

A janela deve abrir com sidebar dark (POELootSense / Início / Stash / Settings).

Se Rust pedir pra recompilar tudo do zero (ex: cache invalidado), demora 3-5 min. Caso contrário é segundos.

---

## Validação pendente (faltou testar antes de pausar)

Antes de seguir pra 1.7, **confirmar que estes passos funcionam**:

1. Abrir aba **Settings** → guia de POESESSID aparece com botão "abrir pathofexile.com"
2. Botão "abrir pathofexile.com" abre o **navegador padrão** (não dentro do app) na página `my-account`
3. Colar POESESSID válido + clicar "Testar conexão" → mostra `✓ Conectado como [nick]`
4. Após conectar, aparece card **"Liga ativa"** com dropdown listando ligas POE2 (Standard, Hardcore, e provavelmente a liga 0.5 — nome a confirmar quando lançar)
5. Fechar e reabrir o app → **continua conectado** (restaurou do keyring)
6. Clicar "Desconectar" → volta pro input. Reabrir o app → permanece desconectado (keyring limpo)

**Se algum desses não funciona,** ler `/tmp/claude-1001/-home-jpedro-Github-POELootSense/*/tasks/*.output` ou rodar `tail -F` no log do `npm run tauri dev` pra ver o erro.

### Erros conhecidos / "gotchas"
- **Build do Tauri demora MUITO na primeira vez** (300+ crates). Segunda vez é incremental.
- **POESESSID expira:** após algumas semanas inativo OU re-login no site, o cookie muda. App vai retornar `Unauthorized` — usuário re-cola.
- **Keyring no Linux** depende do GNOME Keyring estar rodando (default no Ubuntu desktop). Se falhar, dá erro "Platform secure storage failure" — usuário precisa abrir o app `seahorse` ou logar via DE.

---

## Próximo passo concreto — Fase 1.7

**Objetivo:** listar stash tabs do usuário da liga selecionada, respeitando rate limit.

### Sub-tarefas

1. **Endpoint:** `GET https://www.pathofexile.com/character-window/get-stash-items?accountName=<nick>&league=<league>&tabIndex=0&tabs=1&realm=poe2`
   - `tabs=1` no primeiro request retorna a **lista** de tabs (não os itens). É isso que queremos pra 1.7.
   - `accountName` vem de `profile.name` (já no `AppState`).
2. **Tipos Rust em `ggg.rs`:**
   ```rust
   pub struct StashTabsResponse {
       pub tabs: Vec<StashTab>,
       #[serde(rename = "numTabs")] pub num_tabs: u32,
   }
   pub struct StashTab {
       pub n: String,         // nome
       pub i: u32,            // index
       #[serde(rename = "type")] pub kind: String,  // "PremiumStash", "QuadStash", etc.
       pub colour: ColourRgb, // pro chip de cor
   }
   ```
3. **Rate limiter:** parsear o header `X-Rate-Limit-Account-State` (formato: `5:5:0,15:60:0`) e respeitar:
   - Se restante == 0, esperar até o reset
   - Em 429, ler `Retry-After`, sleep, retry com backoff
   - Implementar como `RateLimiter` struct dentro de `ggg.rs` ou módulo novo.
4. **Comando Tauri:** `list_stash_tabs(league: String) -> Vec<StashTab>`
5. **UI:** página **Stash** (`src/pages/StashPage.tsx`) renderiza grid das tabs (nome + tipo + cor).

### Decisões abertas
- Cachear lista de tabs ou refetch a cada visita? **Sugestão: cache em memória (`AppState`), botão "refresh" manual.**
- Onde escolher a liga? Settings tem o dropdown, mas Stash precisa saber qual. **Sugestão:** mover liga selecionada pro `AppState` + comando `set_league(name)`.

---

## Mapa do código

| Arquivo | O que tem |
|---|---|
| `src-tauri/src/lib.rs` | Tauri builder, registra plugins e commands |
| `src-tauri/src/state.rs` | `AppState { poesessid, profile }` com RwLock |
| `src-tauri/src/ggg.rs` | `GggClient`, `fetch_profile`, `fetch_leagues`, structs `Profile`/`League` |
| `src-tauri/src/commands.rs` | 5 commands: validate / restore / get_profile / disconnect / list_leagues |
| `src-tauri/src/keyring_store.rs` | save/load/delete POESESSID no OS keychain |
| `src-tauri/src/error.rs` | `AppError` enum com `impl Serialize` (vira string no JS) |
| `src/lib/ggg.ts` | Bindings TS (uma função pra cada command) |
| `src/pages/SettingsPage.tsx` | UI completa do login + leagues |
| `src/App.tsx` | Roteamento por estado entre 3 páginas |

---

## Quando o GGG aprovar o OAuth

1. Recebem email com `client_id` (e talvez `client_secret`)
2. Implementar fluxo PKCE em `src-tauri/src/oauth.rs`:
   - Gerar `code_verifier` + `code_challenge`
   - Spawnar HTTP server local em `http://localhost:<porta>/callback`
   - Abrir browser via `tauri_plugin_opener::open_url`
   - Receber `code`, trocar por `access_token` em `POST /oauth/token`
   - Salvar `refresh_token` no keyring
3. Refatorar `GggClient` pra aceitar enum `AuthMethod { Poesessid(String), OAuth(AccessToken) }`
4. Adicionar `Authorization: Bearer <token>` no header quando OAuth
5. Migrar endpoints pra `https://api.pathofexile.com/*` (OAuth-compatible)
6. POESESSID vira fallback opcional

Email draft pronto em `docs/ggg-oauth-application.md` — só substituir os `[colchetes]` e enviar.

---

## Notas pro próximo Claude

- Usuário fala **PT-BR**, está **aprendendo Rust/Tauri**. Explicar o "porquê" das decisões.
- Plataforma alvo: **Windows** (usuário joga POE2 lá). Dev acontece no Linux.
- Não criar features sem o usuário pedir. Cada fase é incremental, em pedaços pequenos.
- Tarefas estavam organizadas com `TaskCreate`. Recriar o backlog ao retomar.
- Se algo na app web do POE mudou (ex: API POE2 mudou paths na 0.5), confirmar com `curl` antes de chumbar no código.
