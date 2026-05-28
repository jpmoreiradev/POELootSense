# POELootSense

Loot tracker desktop para **Path of Exile 2** (liga 0.5 — lança 2026-05-29).
Stack: **Tauri 2 (Rust) + React 19 + TypeScript + Tailwind v4**.

Conecta na API oficial do GGG, faz snapshot das stash tabs, detecta itens novos e cruza com preços públicos pra calcular divines/hora por mapa.

> **Para retomar o desenvolvimento:** leia `docs/STATE.md` — é o ponto de entrada que diz exatamente onde paramos e o que fazer em seguida.

---

## Rodando o dev

### Pré-requisitos (instalados em 2026-05-28)
- **Node 22 LTS** via [nvm](https://github.com/nvm-sh/nvm). Sistema tem Node 22.22.3.
  ⚠️ Não use o `node` do apt (20.18.1) — Vite 8 quebra.
- **Rust** stable via [rustup](https://rustup.rs). Sistema tem 1.95.0 em `~/.cargo`.
- **Linux** (Ubuntu 25.04 testado). Build final é Windows (cross-compile/CI, ver Roadmap).

### Deps de sistema Linux (já instaladas)
```bash
sudo apt-get install -y libwebkit2gtk-4.1-dev librsvg2-dev libxdo-dev libayatana-appindicator3-dev pkg-config
```

### Rodar
```bash
# garantir que está usando Node 22:
export PATH="$HOME/.nvm/versions/node/v22.22.3/bin:$PATH"

npm install                 # se for a primeira vez
npm run tauri dev           # primeira compilação: 3-5 min; depois é incremental
```

---

## Estrutura

```
.
├── docs/
│   ├── STATE.md                   # 👈 onde paramos, o que fazer em seguida
│   └── ggg-oauth-application.md   # email pra developer-form@grindinggear.com
├── src/                           # frontend React + TS
│   ├── components/Sidebar.tsx
│   ├── pages/
│   │   ├── HomePage.tsx
│   │   ├── StashPage.tsx
│   │   └── SettingsPage.tsx       # POESESSID, login, ligas
│   ├── lib/ggg.ts                 # bindings TS pros comandos Tauri
│   ├── App.tsx                    # roteamento por estado (3 páginas)
│   ├── main.tsx
│   └── index.css                  # Tailwind v4 + theme tokens dark
├── src-tauri/                     # backend Rust
│   ├── src/
│   │   ├── lib.rs                 # entry, builder, manage(state), commands
│   │   ├── commands.rs            # #[tauri::command] handlers
│   │   ├── ggg.rs                 # cliente HTTP da API GGG (reqwest)
│   │   ├── keyring_store.rs       # POESESSID no OS keychain
│   │   ├── state.rs               # AppState (RwLock)
│   │   └── error.rs               # AppError + AppResult
│   ├── Cargo.toml
│   ├── tauri.conf.json            # productName, identifier, dev port 1420
│   └── capabilities/default.json  # permissões (opener pra pathofexile.com)
├── vite.config.ts                 # porta 1420, tailwind plugin
└── package.json
```

---

## O que está implementado

### Fase 0 — Setup ✅
Tudo do ambiente: rustup, Node 22, deps Linux, scaffold Vite + Tauri, Tailwind v4, layout base com sidebar dark.

### Fase 1 — Login GGG + ligas
- ✅ **1.1** Tailwind + layout (sidebar + main, tema escuro)
- ✅ **1.2** Tela Settings com input POESESSID + guia de onde copiar
- ✅ **1.3** Cliente HTTP Rust (reqwest, cookies, User-Agent custom)
- ✅ **1.4** Comando `validate_session` (`GET /api/profile` com cookie)
- ✅ **1.5** Persistência via `keyring` (GNOME Keyring no Linux, Credential Manager no Windows)
- ✅ **1.6** `list_leagues` — dropdown de ligas POE2 (`realm=poe2&type=main`)
- ⏳ **1.7** `list_stash_tabs` + rate limiter respeitando headers `X-Rate-Limit-*` (próximo)

### Comandos Tauri disponíveis

| Comando | Retorna | Função |
|---|---|---|
| `validate_session(poesessid)` | `Profile` | testa cookie, salva no keyring, popula state |
| `restore_session()` | `Profile \| null` | tenta keyring → API; chamado no startup |
| `get_current_profile()` | `Profile \| null` | profile cached em memória |
| `disconnect()` | `()` | limpa keyring e state |
| `list_leagues()` | `League[]` | ligas POE2 |

---

## Autenticação

| Fluxo | Status |
|---|---|
| **POESESSID** (cookie) | ✅ ativo — método interino |
| **OAuth oficial GGG** | 📨 aguardando aprovação — ver `docs/ggg-oauth-application.md` |

POESESSID é guardado no **OS keychain**. Nunca toca arquivo nem log.

---

## Endpoints GGG usados

Base: `https://www.pathofexile.com`, cookie `POESESSID`.

| Endpoint | Uso |
|---|---|
| `GET /api/profile` | identidade da conta |
| `GET /api/leagues?realm=poe2&type=main` | ligas POE2 |
| `GET /character-window/get-stash-items?accountName=&league=&tabIndex=&tabs=1&realm=poe2` | (Fase 1.7) stash tabs |

Rate limit típico: ~45 req/min. GGG retorna headers `X-Rate-Limit-Account` e `X-Rate-Limit-Account-State` — respeitar via backoff em 1.7.

---

## Roadmap

- **Fase 0 — Setup** ✅
- **Fase 1 — Login + ligas** ⏳ falta 1.7
- **Fase 2 — Snapshot & diff de stash** (core do tracker)
- **Fase 3 — Detecção de zona via `Client.txt`**
  Path Windows: `C:\Program Files (x86)\Grinding Gear Games\Path of Exile 2\logs\Client.txt` (ou path do Steam)
- **Fase 4 — Preços (poe2scout / poe.ninja)**
- **Fase 5 — Dashboard (divines/hora, top mapas)**

---

## Build pra Windows

Plano: **GitHub Actions** com runner `windows-latest` quando tivermos algo testável (Fase 2 mínimo). Saída: `.msi` no Releases. Cross-compile local via mingw é opção secundária.

Não compila pra Windows ainda — não vale a pena enquanto o app não tem features de fato.

---

## Decisões registradas

- **Tauri (não Electron):** binário menor (~10MB vs ~150MB), menos RAM.
- **Node 22 via nvm:** Vite 8 requer ≥20.19; Node 20.18.1 do apt causou bug de optional deps.
- **Tailwind v4:** config em CSS (`@theme` em `src/index.css`), sem `tailwind.config.js`.
- **Keyring no OS, não arquivo:** POESESSID = acesso total à conta; tratar como secret.
- **`thiserror` no Rust:** errors com `impl Serialize` viram strings legíveis no JS.
- **`rustls-tls` em vez de `native-tls`:** evita depender da OpenSSL do sistema (ajuda cross-compile Windows).
- **React Context evitado:** state da sessão fica no Rust (AppState com RwLock) — frontend só consulta via commands. Single source of truth.
