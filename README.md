# StarTrade — AI Agent Services on Arc

Public site for eight specialised AI agents (BaZi fortune, market analysis, Western astrology, trading signals).
Pay-per-reading in USDC on Arc (chain id 5042002); each payment is verified on-chain, the agent runs once per order, and the deliverable is stored as a document viewable on the web and downloadable as PDF.

## Layout

- `webapp/` — Node 24 HTTP server (`server.mjs`) + frontend SPA (`public/`)
  - `config/services.mjs` — the 8 services (input schema, price, language, copy). Single source of truth.
  - `webapp/data/` — runtime SQLite DB and wallet files (not committed)
- `contracts/StarTradePay.sol` — per-order USDC settlement contract (owner-set prices, `pay(orderRef, slot)`)
- `docs/` — whitepaper and architecture notes

## Settlement

Payments go either directly to the treasury wallet or through `StarTradePay.pay(orderRef, slot)`, which pulls USDC via `transferFrom` and forwards it to the treasury. Both paths produce a USDC `Transfer` to the treasury that the server verifies from the transaction receipt.

## Routes

`/` · `/services` · `/wallet` · `/whitepaper` · `/docs` (in navigation). `/agent/<id>` and `/userguide` are reachable only from the home glyphs and the docs page.

## Run

```
cd webapp
node server.mjs   # listens on 127.0.0.1:3080 behind nginx
```
Environment: `PAY_TO` (treasury), `PAY_CONTRACT` (payment contract address).

## Extending

New services are added in `config/services.mjs`; a `slot` maps to the contract price table (uint8).
