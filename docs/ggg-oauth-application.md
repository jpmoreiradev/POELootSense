# Aplicação OAuth — Grinding Gear Games

**Para enviar para:** `developer-form@grindinggear.com`
**Tempo de resposta esperado:** 1–4 semanas.

> Substitua os campos `[entre colchetes]` antes de enviar.
> Mantenha em inglês — eles respondem mais rápido.

---

**Subject:** OAuth application request — POELootSense (PoE2 loot tracker)

Hi,

I'd like to request OAuth client credentials for a third-party Path of Exile 2 desktop application I'm building.

**Application details**

- **Name:** POELootSense
- **Type:** Desktop application (Tauri / Rust + React, distributed as Windows binary)
- **Description:** A loot tracker for Path of Exile 2. It polls the user's stash tabs via the official API, computes drop statistics per map / atlas, and shows divines/hour metrics. All data is stored locally on the user's machine.
- **Source code:** [github.com/jpedro/POELootSense]  *(public, MIT-licensed)*  ← adjust if private
- **Author / Contact:** [Seu Nome] — [seu-email@dominio.com]
- **Account name on PoE:** [seu-account-name]

**Requested scopes**

- `account:profile` — to identify the connected user in the UI
- `account:stashes` — to read stash tab contents (the core feature)
- `account:characters` — to associate drops with the character that found them
- `account:leagues` — to populate the league selector

I have read the official API documentation at https://www.pathofexile.com/developer/docs and intend to comply with the rate limits and ToS. The application uses a per-user cookie / token (no shared API key), respects the `X-Rate-Limit-*` headers, and implements exponential backoff on 429 responses.

**Redirect URI**

For the desktop app's PKCE flow, I'd like to use `http://localhost:[PORTA]/callback` (loopback redirect, as recommended by RFC 8252 for native apps).

**Expected user base**

Initially a small group of friends and community members (< 100 users) during PoE 2 league 0.5. If well received, public release on GitHub.

**Privacy**

No user data leaves the user's machine. Stash tabs and drop history are stored in a local SQLite database. The app does not contact any third-party server other than the official GGG API and public price endpoints (poe.ninja / poe2scout).

Thanks for your time, and looking forward to hearing back.

Best regards,
[Seu Nome]

---

## Notas pra mim (não envie isso)

- Resposta deles vem com `client_id` (e às vezes `client_secret`). Pra app desktop, normalmente é só `client_id` + PKCE.
- Eles podem pedir prints / demo. Vale ter a tela de Settings + algo da Fase 2 rodando antes de enviar — mostra que é real.
- Se aprovar, o endpoint OAuth é `https://www.pathofexile.com/oauth/authorize`. Token em `/oauth/token`.
