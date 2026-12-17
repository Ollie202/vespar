<p align="center">
  <img src="web/public/logo.png" alt="Vespar Logo" width="96" />
</p>

<h1 align="center">Vespar</h1>

<p align="center">
  <strong>Trustless Bug Hunter Escrow Protocol Built Natively on Gno.land</strong>
</p>

<p align="center">
  <a href="https://vespar.site"><img src="https://img.shields.io/badge/Live%20App-vespar.site-E8FF2A?style=for-the-badge&logo=vercel&logoColor=000000" alt="Live App" /></a>
  <a href="https://gno.land/r/g1mfmmt56smh0e7fhj59y5d8q6vecz6xmc94hxzz/vespar"><img src="https://img.shields.io/badge/Gno.land%20Mainnet-r%2Fvespar-10b981?style=for-the-badge" alt="On-Chain Mainnet Realm" /></a>
  <img src="https://img.shields.io/badge/Gno%20Tests-22%2F22%20PASS-22c55e?style=for-the-badge" alt="22/22 Gno Tests Passing" />
  <img src="https://img.shields.io/badge/Wallet-Adena%20Native-111111?style=for-the-badge" alt="Adena Native" />
</p>

<p align="center">
  On-chain GNOT security escrow with browser-side <strong>SHA-256 commit-reveal proofs</strong>, a <strong>7-day anti-rug timelock</strong>, <strong>7-day anti-lowball severity escalation</strong>, <strong>2-of-3 Security Council arbitration</strong>, refundable on-chain anti-spam slots, and the composable <code>p/vesparseal</code> trust-mark package.
</p>

---

## Live Links & On-Chain Proof (Gno.land Mainnet `gnoland-1`)

| Resource | Link / Path |
| --- | --- |
| **Live Web App** | https://vespar.site |
| **Demo Video (YouTube)** | https://youtu.be/oiQ2bl_gUhI |
| **X (Twitter)** | https://x.com/vesparapp |
| **Mainnet Escrow Realm (`gnoweb` Home)** | https://gno.land/r/g1mfmmt56smh0e7fhj59y5d8q6vecz6xmc94hxzz/vespar |
| **Mainnet Active 3-Judge Council (`:judges`)** | https://gno.land/r/g1mfmmt56smh0e7fhj59y5d8q6vecz6xmc94hxzz/vespar:judges |
| **Mainnet Direct Zero-Frontend Console (`$help`)** | https://gno.land/r/g1mfmmt56smh0e7fhj59y5d8q6vecz6xmc94hxzz/vespar$help |
| **Mainnet Composable Package (`p/vesparseal`)** | https://gno.land/p/g1mfmmt56smh0e7fhj59y5d8q6vecz6xmc94hxzz/vesparseal |
| **Mainnet Realm Path** | `gno.land/r/g1mfmmt56smh0e7fhj59y5d8q6vecz6xmc94hxzz/vespar` |
| **Mainnet Package Path** | `gno.land/p/g1mfmmt56smh0e7fhj59y5d8q6vecz6xmc94hxzz/vesparseal` |

### Verified Gno.land Mainnet Transactions (`gnoland-1`)
| Action | Block Height | Transaction Hash |
| --- | --- | --- |
| Deploy `p/vesparseal` (Mainnet) | `2353942` | `uDvjAsdaLHPtz6pYRJF6P22cKxm2N5axveg6B3jBcPA=` |
| Deploy `r/vespar` (Mainnet — Judge #3 seated from Block 0) | `2353967` | `H5VwP7G61nwaN3lRUc/xfjG9CKpnu608+KzuUh8APaQ=` |

*(Prior Onyx Testnet seeded staging realm also live at `https://onyx.testnets.gno.land/r/g1mfmmt56smh0e7fhj59y5d8q6vecz6xmc94hxzz/v2/vespar`.)*

---

## Why Vespar?

Web3 bug bounties fail on **both sides** of the table:
1. **Researchers get burned:** Teams quietly patch zero-days and ghost, drain the reward wallet the moment a bug arrives, or admit a Critical exploit is valid while paying a \$50 "Low" reward to close the ticket.
2. **Early-stage protocols get priced out:** Legacy platforms demand massive upfront deposits and heavy fees, shutting out indie and emerging Gno.land teams.

**Vespar fixes both natively on Gno.land:**
- Protocols launch a verified, multi-winner bounty starting at just **\$500 USD in native GNOT** and manually customize exact payout caps for `Critical`, `High`, `Medium`, and `Low` findings.
- Every GNOT coin is locked inside non-custodial Gno realm custody (`chain/banker`), protected by a **7-day anti-rug withdrawal timelock** and **2-of-3 Security Council arbitration**.
- Even if our website ever went offline tomorrow, every escrow balance, withdrawal countdown, `vesparseal` badge, and judge rotation log stays **100% live and callable directly on-chain via `gnoweb`**.

---

## Protocol Flow

```mermaid
flowchart LR
    P["Protocol Owner"] -->|"Lock >= $500 GNOT + custom tiers"| E["r/vespar On-Chain Escrow"]
    P -.->|"PauseBounty / ResumeBounty"| E
    P -.->|"RequestWithdraw (7-day lock)"| E
    H["Bug Hunter"] -->|"Local SHA-256(report + salt)"| S["SubmitHash (Private Proof)"]
    S --> E
    E -->|"Honest 1-tx ApproveAndPay"| PAY["Instant GNOT Payout + Hacktivity"]
    E -->|"Ghosted OR Lowballed (< 7d)"| R["RevealAndDispute (SHA-256 Verified)"]
    R --> J["2-of-3 Security Council + 3-Way Mediation Chat"]
    J -->|"2/3 Approve (Auto-Delta Math)"| PAY
```

---

## Key Features & Gno-Native Primitives

### Smart Contract Layer (`r/vespar` & `p/vesparseal`)
- **Non-Custodial `chain/banker` Escrow (`CreateBounty`, `TopUpBounty`):** Locks 100% of the protocol's GNOT bounty pool inside realm custody with multi-winner per-severity payout tiers and live top-ups.
- **7-Day Anti-Rug Timelock (`RequestWithdraw` / `CancelWithdraw` / `ExecuteWithdraw`):** Owners must wait 7 full days (`604,800s`) to reclaim unspent funds, can cancel an accidental wind-down, and withdrawals automatically panic while any dispute is `OPEN`.
- **Safe Maintenance Lifecycle (`PauseBounty` / `ResumeBounty`):** Protocols can pause new bug submissions during major GitHub migrations (`PAUSED`) and resume afterwards (`ACTIVE`) — without ever bypassing the 7-day timelock or blocking payouts/disputes on pre-existing reports.
- **Private Go `crypto/sha256` Commit-Reveal (`SubmitHash` / `RevealAndDispute`):** Hunters never leak exploits via public PRs; only the 64-char SHA-256 commitment lands on-chain, with downloadable `.txt` Proof Receipts.
- **7-Day Anti-Lowball Severity Escalation:** If a protocol unfairly downgrades a Critical bug to Low, the hunter keeps the undisputed payout and has 7 days to escalate. Two approving `JudgeVote` calls automatically pay **only the unpaid delta** (`totalAward - priorPaid`) and revoke the protocol's unearned `"Paid On Time"` score.
- **Anti-Tamper 2-of-3 Security Council (`SetJudges`, Conservative Floor Math, Dispute Lock):** Once a report enters dispute, `ApproveAndPay` is locked so a rogue protocol cannot pay `1 ugnot` to hijack a trial; 2-of-3 `JudgeVote` settles at the **conservative minimum** of approving judges' amounts (so 1 rogue judge can never inflate a payout); every rotation is permanently logged in `judgeHistory` and `SetJudges` freezes whenever any dispute is open.
- **On-Chain Refundable Submission Slots (No Pay-to-Submit Credits):** Enforces merit-based active submission limits directly in `SubmitHash` (`Scout: 3`, `Researcher: 5`, `Sentinel: 10`), refunding slots immediately on valid payouts.
- **Embeddable `p/vesparseal` Trust-Mark Package:** Any Gno.land realm can `import "gno.land/p/.../vesparseal"` and embed a live **"Protected by Vespar"** escrow badge straight inside its own `Render()` Markdown UI.
- **Zero-Frontend `gnoweb` UI:** Complete `Render("")`, `Render("bounty/<id>")`, and `Render("judges")` views plus native `$help` transaction execution.

### Full-Stack Web App (`web/` + `api/` + Supabase)
- **Native Adena Wallet (`g1...`):** Atomic 2-message bounty creation (`/vm.m_call CreateBounty` + flat 2.5% `/bank.MsgSend` fee routing) and dynamic on-chain ID & judge hydration.
- **Immunefi & HackerOne-Standard Submission Flow:** 1-click In-Scope Asset picker, live severity tier cap preview, Impact-Based Severity Guide, structured Impact/PoC/Fix fields, Coordinated Disclosure Embargo checkbox, Payout Wallet confirmation, and downloadable `.txt` Proof Receipts.
- **Hacktivity & Semi-Social Leaderboard:** Live feed of settled payouts and post-patch coordinated disclosures, frosted-blur wallet gate, researcher PFPs, frozen payout-time USD accounting, per-user **Leaderboard & Hacktivity Privacy Toggles**, unique `@handle` reservation, and clickable researcher hiring profiles (direct X, GitHub & portfolio links).
- **Vespar Trust Score:** Live social-proof anti-sybil score (`GitHub +15`, `X +10`, `Portfolio +5`, `Verified Bugs`) wired behind a 1-flag Mainnet enforcement switch (`VITE_ENFORCE_TRUST_SCORE`).
- **Floating AI Support Assistant & Wallet-Gated Mediator Desk (`/api/support`):** OpenRouter-powered AI assistant for instant answers + one-click **Request Human Review** opening persistent Supabase **2-Way Support Tickets** or **3-Way Mediation Rooms** (`Hunter <-> Protocol <-> Mediator`), unlocking the full **Mediator Desk** inbox and Seat #3 on-chain ruling controls strictly for the seated Lead Mediator wallet.

---

## Repository Structure

```text
├── gnowork.toml                  # Gno workspace (p/vesparseal + r/vespar)
├── p/vesparseal/                 # Composable Gno trust-mark package (3 tests)
├── r/vespar/                     # Core Vespar escrow realm + gnoweb Render() (19 tests)
├── api/
│   ├── price.js                  # Redundant live GNOT/USD oracle (MEXC + CoinGecko)
│   ├── support.js                # Vercel serverless OpenRouter AI support endpoint
│   └── alerts.js                 # Vercel serverless bounty alert subscription API
├── web/                          # Vite + React + Tailwind web app (Adena + RPC + Supabase)
├── supabase/migrations/          # Postgres schema + RLS (7 tables incl. support & mediation)
├── vercel.json                   # Vercel SPA + serverless routing config
└── NOTES.md                      # Engineering decisions & architecture playbook
```

---

## Local Development & Verification

### 1. Run All 22 Gno Smart Contract & Security Audit Tests
```bash
gno test -v ./p/vesparseal ./r/vespar
```

Covers escrow creation, SHA-256 validation, honest payouts, 7-day timelock enforcement, dispute withdrawal freeze, fake vs. valid reveal + 2/3 judge payout, 7-day anti-lowball severity escalation (approved delta + rejected downgrade + expiry), immutable judge rotation history, anti-mid-dispute `SetJudges` freeze, refundable submission slots, `PauseBounty`/`ResumeBounty`, and `p/vesparseal` rendering.

### 2. Run the Web App Locally
```bash
cd web
cp .env.example .env
npm install
npm run dev
```

### 3. Build for Production (Vercel)
```bash
cd web
npm run build
```

> **1-Switch Mainnet Ready:** Set `VITE_GNO_CHAIN_ID=gnoland-1`, `VITE_GNO_RPC_URL=https://rpc.gno.land:443`, `VITE_GNOWEB_BASE_URL=https://gno.land`, `VITE_MAINNET_CLEAN=true`, `VITE_ENFORCE_TRUST_SCORE=true`, and `VITE_ONCHAIN_PAUSE=true` in Vercel to point live at Gno.land Mainnet with zero code edits.
