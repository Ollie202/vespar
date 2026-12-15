# Vespar — Trustless Bug Hunter Escrow for Gno.land

**Vespar** is an on-chain bug bounty escrow built natively for **Gno.land** (`gno.land/r/vespar`). It eliminates rug pulls and ghosted vulnerability reports with a 7-day anti-rug withdrawal timelock, SHA-256 commit-reveal proofs, honest on-time reputation tracking, and 2-of-3 judge arbitration.

## Architecture

- **`r/vespar/`** — Gno.land smart contract realm (`gno = "0.9"`, 10 passing unit tests)
  - `CreateBounty`: locks native `ugnot` into escrow with rules & severity tiers.
  - `SubmitHash`: commits a timestamped 64-char SHA-256 hash of a researcher's bug report without revealing the exploit.
  - `ApproveAndPay`: owner-only honest payout from escrow + on-chain "Paid On Time" reputation.
  - `RequestWithdraw` / `ExecuteWithdraw`: mandatory 7-day anti-rug timelock; withdrawals freeze automatically while any dispute is open.
  - `RevealAndDispute` / `JudgeVote`: verifies `sha256(reportText + salt)` on-chain and automatically pays out once 2 of 3 trusted judges approve.
  - `Render(path)`: native `gnoweb` Markdown UI for home & per-bounty pages.
- **`web/`** — Custom Vite + React + Tailwind CSS frontend
  - Adena Wallet integration + instant Sandbox Wallet mode.
  - Live `$GNOT/USD` price feed (refreshed every 5 minutes) with frozen payout-time USD history.
  - Client-side Web Crypto SHA-256 hashing, multi-winner bounty pool caps, Leaderboard, Disputes, and Profile dashboard.
- **`supabase/`** — PostgreSQL schema & RLS migrations for off-chain profiles, company logo thumbnails, and security alert subscriptions.

## Quick Start

### 1. Test the Gno Realm
```bash
cd r/vespar
gno test -v .
```

### 2. Run Locally with `gnodev` + Web App
```bash
# Terminal 1: local Gno.land node
gnodev local ./r/vespar

# Terminal 2: Vespar web frontend
cd web
npm install
npm run dev
```

### 3. Deploy to Railway + Supabase
1. Run `supabase/migrations/001_initial_schema.sql` on your Supabase project.
2. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in Railway environment variables.
3. Railway automatically builds `web/` and runs `node web/server.js` via `railway.json`.
