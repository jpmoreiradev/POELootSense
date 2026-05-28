# Instruções para Claude (e contexto do projeto)

Este arquivo é lido automaticamente por Claude Code ao abrir o projeto. Mantém o contexto coerente entre sessões.

---

## 🔑 Ponto de entrada ao retomar

**Leia, nessa ordem:**
1. Este arquivo (`CLAUDE.md`) — contexto, convenções, decisões já tomadas
2. `docs/STATE.md` — onde paramos operacionalmente, próximo passo, validações pendentes
3. `README.md` — overview público do projeto

Se o usuário disser "continua de onde paramos", abrir `docs/STATE.md` e seguir a seção "Próximo passo concreto".

---

## Sobre o usuário

- Comunica-se em **português (Brasil)** — sempre responda em PT-BR. Não traduza nomes técnicos (commits, types, funções, crates).
- Está **aprendendo Rust + Tauri** — explique decisões de design, conceitos novos, e o "porquê" das escolhas. Não assuma conhecimento avançado da stack.
- Confortável com **JS/Node** — pode usar conceitos JS sem explicar.
- Joga **Path of Exile 2** e quer construir ferramentas para a comunidade.
- Pace de trabalho: prefere ver progresso visível em pedaços pequenos, com chance de testar manualmente entre eles. Não fazer Fase inteira de uma vez.

## Sobre o projeto

**POELootSense** — app desktop de Loot Tracker / Stash Analyzer para Path of Exile 2.

- **Why:** POE2 versão 0.5 lança em **2026-05-29** (projeto iniciado em 2026-05-28). Janela de oportunidade pra capturar usuários no início de liga.
- **Stack:** Tauri 2 (Rust backend) + React 19 + TypeScript + Tailwind v4. SQLite local pra histórico (Fase 2). API GGG por POESESSID (OAuth quando aprovar). Parse de `Client.txt` pra zona/mapa (Fase 3). Cruza drops com preços de poe2scout / poe.ninja (Fase 4).
- **Diferencial pretendido:** drops por mapa, divines/hora, gráficos de farm. Nicho de juicers/streamers.

## Plataforma alvo: Windows

Usuário joga POE2 no Windows. **Dev é feito no Linux** (Ubuntu 25.04), mas o binário final precisa rodar em Windows.

- Caminhos de `Client.txt` são Windows: `C:\Program Files (x86)\Grinding Gear Games\Path of Exile 2\logs\Client.txt` (ou path do Steam). **Nunca hardcodar paths Linux** no código de produção. Detectar com env vars / heurística.
- Build pra Windows: plano é GitHub Actions com runner `windows-latest`. Cross-compile via `x86_64-pc-windows-gnu` + `mingw-w64` é fallback.
- Watchers de arquivo (crate `notify`) funcionam em ambos OS.
- Para dev no Linux: usar um `Client.txt` fake em path configurável.

## Setup local (uma vez)

Já feito em 2026-05-28. Pra refazer em outra máquina:

```bash
# Rust (rustup)
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh -s -- -y

# Node 22 LTS via nvm (NÃO use Node 20.18.1 do apt — Vite 8 quebra)
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.1/install.sh | bash
nvm install --lts 22

# Deps Linux pra compilar Tauri
sudo apt-get install -y libwebkit2gtk-4.1-dev librsvg2-dev libxdo-dev libayatana-appindicator3-dev pkg-config

# Deps do projeto
npm install
```

## Como rodar o dev

```bash
export PATH="$HOME/.nvm/versions/node/v22.22.3/bin:$PATH"   # OBRIGATÓRIO antes de qualquer comando npm
npm run tauri dev                                           # primeira vez: 3-5 min; depois é incremental
```

Hot Module Reload funciona pro front (Vite). Mudanças em `src-tauri/src/**/*.rs` ou `Cargo.toml` disparam recompilação automática do Rust + reinício do binário.

---

## Arquitetura

```
┌─────────────────────────────────────┐    ┌─────────────────────────────┐
│  Frontend (React + TS)              │    │  Backend (Rust)             │
│  src/                               │    │  src-tauri/src/             │
│                                     │    │                             │
│  pages/SettingsPage.tsx             │    │  lib.rs (entry)             │
│       ↓ invoke()                    │    │     ↓ register              │
│  lib/ggg.ts (bindings)              │◄──►│  commands.rs                │
│                                     │    │     ↓ usa                   │
│                                     │    │  ggg.rs (HTTP client)       │
│                                     │    │  keyring_store.rs           │
│                                     │    │  state.rs (AppState)        │
│                                     │    │  error.rs (AppError)        │
└─────────────────────────────────────┘    └─────────────────────────────┘
                                                       │
                                                       ▼
                                            ┌─────────────────────────┐
                                            │ APIs externas / OS      │
                                            │ - api.pathofexile.com   │
                                            │ - GNOME Keyring / WCM   │
                                            └─────────────────────────┘
```

**Regra de ouro:** estado real vive no Rust (`AppState` com `RwLock`). Frontend só consulta via commands; não duplique estado em React Context.

### Boundary Rust ↔ JS

Tauri 2 expõe comandos Rust como funções JS via `invoke('command_name', args)`. Cada comando:

```rust
#[tauri::command]
pub async fn nome_do_comando(
    param: TipoSerializavel,
    state: State<'_, AppState>,
) -> AppResult<TipoRetorno> { ... }
```

E o binding em TS:

```typescript
export async function nomeDoComando(param: Tipo): Promise<TipoRetorno> {
  return invoke<TipoRetorno>('nome_do_comando', { param })
}
```

**Naming**: comando em snake_case no Rust, camelCase no TS. Argumentos viram um objeto JSON, então o nome do campo no objeto JS == nome do parâmetro Rust.

---

## Estrutura de arquivos detalhada

```
.
├── CLAUDE.md                          # este arquivo
├── README.md                          # overview público
├── docs/
│   ├── STATE.md                       # ponto de entrada operacional
│   └── ggg-oauth-application.md       # email pra developer-form@grindinggear.com
├── public/                            # favicon, ícones estáticos
├── src/                               # FRONTEND (React + TS + Tailwind)
│   ├── main.tsx                       # boot do React
│   ├── App.tsx                        # roteamento por estado (3 páginas)
│   ├── index.css                      # @import "tailwindcss" + @theme dark
│   ├── components/
│   │   └── Sidebar.tsx                # nav lateral com 3 abas
│   ├── pages/
│   │   ├── HomePage.tsx               # boas-vindas + status
│   │   ├── StashPage.tsx              # stub (Fase 1.7+)
│   │   └── SettingsPage.tsx           # login POESESSID + dropdown ligas
│   └── lib/
│       └── ggg.ts                     # bindings TS pros comandos Tauri
├── src-tauri/                         # BACKEND (Rust)
│   ├── Cargo.toml                     # deps Rust
│   ├── tauri.conf.json                # productName, identifier, dev URL 1420
│   ├── capabilities/
│   │   └── default.json               # permissões (opener pra pathofexile.com)
│   ├── icons/                         # ícones de bundle (PNG, ICO, ICNS)
│   ├── build.rs                       # tauri_build (gera bindings)
│   └── src/
│       ├── main.rs                    # entry binário (chama lib::run)
│       ├── lib.rs                     # builder Tauri, plugins, manage(state), register commands
│       ├── commands.rs                # #[tauri::command] handlers
│       ├── ggg.rs                     # GggClient + structs Profile/League
│       ├── keyring_store.rs           # save/load/delete POESESSID no OS keychain
│       ├── state.rs                   # AppState com RwLock<Inner>
│       └── error.rs                   # AppError + AppResult + impl Serialize
├── vite.config.ts                     # plugin React + Tailwind, porta 1420
├── tsconfig*.json
├── eslint.config.js
└── package.json
```

---

## Estado atual (2026-05-28)

- ✅ **Fase 0** — Setup completo (Vite + Tauri + Tailwind v4 + tudo compilando)
- ✅ **Fase 1.1–1.6** — Login GGG por POESESSID + keyring + ligas
- ⏳ **Fase 1.7** — `list_stash_tabs` + rate limiter (PRÓXIMO)
- 🔜 **Fases 2–5** — snapshot/diff, Client.txt, preços, dashboard

### Comandos Tauri implementados

| Comando | Args | Retorna | Função |
|---|---|---|---|
| `validate_session` | `poesessid: String` | `Profile` | testa cookie, salva no keyring, popula state |
| `restore_session` | — | `Option<Profile>` | tenta keyring → API; chamar no startup |
| `get_current_profile` | — | `Option<Profile>` | profile em memória |
| `disconnect` | — | `()` | limpa keyring + state |
| `list_leagues` | — | `Vec<League>` | ligas POE2 ativas |

### Tipos compartilhados

```rust
// Rust (src-tauri/src/ggg.rs)
pub struct Profile { pub name: String, pub uuid: Option<String>, pub realm: Option<String> }
pub struct League { pub id: String, pub realm: Option<String>, pub description: Option<String>, pub start_at: Option<String>, pub end_at: Option<String> }
```

```typescript
// TS (src/lib/ggg.ts)
export type Profile = { name: string; uuid?: string | null; realm?: string | null }
export type League = { id: string; realm?: string | null; description?: string | null; startAt?: string | null; endAt?: string | null }
```

---

## Convenções e padrões de código

### Rust

- **Erros:** sempre `AppResult<T>` (alias pra `Result<T, AppError>`). `AppError` é `thiserror` enum com `impl Serialize` → frontend recebe string.
- **Async:** Tauri 2 inclui tokio. Commands `async fn` funcionam direto. Pra IO use `await`.
- **State compartilhado:** `tauri::State<'_, AppState>` parameter. `AppState` internamente usa `tokio::sync::RwLock` (NÃO `std::sync::Mutex` — bloqueia o runtime).
- **HTTP:** `reqwest` com features `json`, `cookies`, `rustls-tls` (sem `native-tls` — evita dep de OpenSSL do sistema).
- **Serde:** structs com `#[serde(default)]` em campos opcionais; `#[serde(rename = "campoCamelCase")]` quando API GGG usar camelCase.
- **Logging:** `log::info!`, `log::error!`. Plugin `tauri-plugin-log` configurado em debug only.
- **Nunca** `unwrap()`/`expect()` em código async (só em testes e `main`).

### TypeScript

- **Strict mode** habilitado.
- **Tipos discriminados** pra status (ex: `Status = { kind: 'idle' } | { kind: 'loading' } | ...`). Evita `null` checks redundantes.
- **`type` sobre `interface`** pra tipos de dados.
- **Hooks** padrão React (useState, useEffect). Não introduzir libs de state management — `AppState` no Rust é o source of truth.
- **Tailwind**: usa tokens custom (`bg-bg`, `bg-surface`, `text-accent`) definidos em `@theme` no `index.css`. NÃO usar `bg-gray-800` etc — sempre tokens semânticos.

### Convenções de naming

- Commits em PT-BR ou EN, mas mensagem curta no imperativo. Prefixos `feat:`, `fix:`, `chore:`, `docs:`, `refactor:`.
- Branches: `main` é direto por enquanto. Quando crescer: `feat/<nome>`.
- Files Rust: `snake_case.rs`. Components TS: `PascalCase.tsx`. Libs TS: `camelCase.ts`.

---

## Decisões já tomadas (não revisitar sem motivo)

| Decisão | Por quê |
|---|---|
| **Tauri (não Electron)** | Binário ~10MB vs ~150MB, menos RAM, Rust |
| **React (não Svelte/Vue)** | Mais material em PT, usuário pode reaproveitar fora |
| **Tailwind v4 (não v3, não shadcn)** | Config em CSS é mais simples pra aprender |
| **POESESSID interino + OAuth depois** | GGG aprova OAuth em 1-4 semanas; liga é amanhã |
| **Keyring (não arquivo, não Stronghold)** | POESESSID = acesso à conta, tratar como secret |
| **rustls (não native-tls)** | Cross-compile pra Windows mais limpo |
| **Estado único no Rust** | Evita drift entre frontend e backend |
| **Node 22 via nvm** | Vite 8 requer ≥20.19; Node do apt (20.18.1) quebra |
| **`thiserror` (não `anyhow`)** | Errors tipados que serializam pro JS |
| **React Context evitado** | `AppState` no Rust é single source of truth |
| **Roteamento por state (não react-router)** | 3 páginas só; sem motivo pra lib |
| **Sem testes ainda** | MVP primeiro; testes quando arquitetura estabilizar (Fase 2+) |

## Decisões abertas (decidir quando chegar a hora)

- **SQLite ORM ou query bruta?** Provavelmente `sqlx` ou `rusqlite` direto. Decidir na Fase 2.
- **Como ID-ar drops únicos?** GGG dá `id` em cada item. Combinar com timestamp pra rastrear.
- **Persistência de "liga selecionada"** — em keyring? config file? AppState only? Decidir na Fase 1.7.
- **Detecção de zona via Client.txt** — `notify` watcher do fim do arquivo? Polling? Decidir na Fase 3.
- **Refresh interval de stash polling** — 60s? Configurável? Cuidado com rate limit.

---

## API GGG — referência

Base: `https://www.pathofexile.com` (legacy, usa cookie POESESSID).
Auth: header `Cookie: POESESSID=<value>`.

| Endpoint | Status | Notas |
|---|---|---|
| `GET /api/profile` | ✅ usado | `{ name, uuid, realm, locale, guild?, twitch? }` |
| `GET /api/leagues?realm=poe2&type=main` | ✅ usado | array de leagues POE2 |
| `GET /character-window/get-stash-items?accountName=&league=&tabIndex=0&tabs=1&realm=poe2` | ⏳ Fase 1.7 | `tabs=1` retorna lista; `tabs=0` retorna conteúdo |
| `GET /character-window/get-characters?accountName=&realm=poe2` | 🔜 | lista personagens |

### Rate limit

GGG retorna headers:
- `X-Rate-Limit-Account: 5:5:0,15:60:0` (formato: `requests:period_seconds:penalty,...`)
- `X-Rate-Limit-Account-State: 1:5:0,3:60:0` (estado atual: `used:period:penalty`)
- `Retry-After: <seconds>` (quando 429)

Implementar parsing + sleep até o reset + backoff exponencial em caso de 429.

### Erros comuns

- **401/403:** POESESSID inválido/expirado. `AppError::Unauthorized`. Limpar keyring, pedir re-login.
- **404:** endpoint ou recurso não existe. Pode ser que liga mudou de nome.
- **429:** rate limit excedido. Respeitar `Retry-After`.
- **500:** GGG instável (acontece com frequência no início da liga). Backoff longo.

---

## Roadmap detalhado

### Fase 0 — Setup ✅

Rustup, Node 22 via nvm, deps Linux, scaffold Vite + Tauri, Tailwind v4, layout base.

### Fase 1 — Login + Ligas

- ✅ 1.1 Tailwind v4 + layout (sidebar + main, dark)
- ✅ 1.2 Tela Settings com input POESESSID
- ✅ 1.3 Cliente HTTP Rust (`GggClient`)
- ✅ 1.4 Command `validate_session` + UI
- ✅ 1.5 Persistência via keyring
- ✅ 1.6 `list_leagues`
- ⏳ **1.7 `list_stash_tabs` + rate limiter** ← PRÓXIMO

### Fase 2 — Snapshot & Diff (core do tracker)

- 2.1 SQLite schema: `snapshots(id, timestamp, league)`, `items(id, snapshot_id, tab_index, raw_json)`
- 2.2 Command `take_snapshot(league)` → para cada tab, fetch itens, gravar
- 2.3 Command `diff_last_two_snapshots()` → retorna itens novos / removidos
- 2.4 UI: botão "Snapshot agora" + lista de diffs

### Fase 3 — Detecção de zona

- 3.1 Resolver path do `Client.txt` (Windows / WSL / config manual)
- 3.2 Tailing do arquivo via crate `notify` ou polling
- 3.3 Parser de linhas tipo `: You have entered <Zone>` (regex)
- 3.4 Event Tauri `zone-changed` → frontend reage
- 3.5 Associar drops do diff atual ao zone ativo

### Fase 4 — Preços

- 4.1 Cliente pra `poe2scout` (ou `poe.ninja`)
- 4.2 Cache local de preços (TTL ~10 min)
- 4.3 Match item → preço (por nome + tier + modifiers)
- 4.4 Calcular total `divines` por snapshot/zona

### Fase 5 — Dashboard

- 5.1 Página "Dashboard" com gráfico de divines/hora ao longo do tempo
- 5.2 Top mapas (média de divines/run, drops raros)
- 5.3 Filtros (período, liga, mapa)
- 5.4 Export CSV/JSON

### Pós-MVP

- OAuth oficial (quando GGG aprovar)
- Build pipeline pra Windows via GH Actions
- Telegram/Discord webhook em drops raros
- Item filter generator a partir do histórico

---

## Debugging recipes

| Problema | Onde olhar |
|---|---|
| App não abre / janela em branco | Console do webview (DevTools dentro do app: F12 ou view→toggle DevTools) |
| Comando Tauri falhando | Output do `npm run tauri dev` no terminal (logs do Rust ali) |
| Erro de keyring | Linux: ver se `gnome-keyring-daemon` está rodando (`ps aux | grep keyring`) |
| HMR não atualiza | Salvar de novo. Se não, restart do `tauri dev` |
| Rust não recompila no save | Watcher pode estar quebrado — touch um `.rs` ou restart `tauri dev` |
| `Cannot find module` no Vite | Apagar `node_modules` + `package-lock.json` e `npm install` de novo |
| GGG retorna 401 | POESESSID expirou — re-login no site, copiar de novo |

---

## Como trabalhar (regras pro Claude)

1. **Não commitar nada sem o usuário pedir explicitamente.**
2. **Não criar features que o usuário não pediu.** Bug fix ≠ refator geral. Não pré-abstraia.
3. **Cada Fase é incremental.** Quebrar em sub-tarefas com `TaskCreate`. Entregar pedaços testáveis.
4. **Antes de chumbar endpoint da API GGG**, validar com `curl` se a 0.5 mudou alguma coisa.
5. **Explicar o "porquê"** das decisões — usuário está aprendendo.
6. **Não duplicar estado** entre React e Rust. Rust é a fonte da verdade.
7. **Não esconder erros.** Se algo falha, mostra a mensagem real — não `try { ... } catch {}`.
8. **Não use emojis** em código ou commit messages (a menos que o usuário peça).
9. **Tarefas em `TaskCreate`** ao começar fases novas. Marca `in_progress` e `completed` na hora.
10. **Quando algo não compilar**, ler o erro do Rust com atenção. Geralmente o compilador é muito específico sobre o problema.
