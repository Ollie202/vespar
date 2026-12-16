<p align="center">
  <img src="web/public/logo.png" alt="Vespar Logo" width="96" />
</p>

<h1 align="center">Vespar — Trustless Bug Hunter Escrow for Gno.land</h1>

<p align="center">
  On-chain security escrow with SHA-256 commit-reveal proofs, a 7-day anti-rug withdrawal timelock, 2-of-3 judge arbitration, and embeddable <code>vesparseal</code> trust badges.
</p>

---

## Live Deployments

- **Live Web App (Vercel):** https://vespar.vercel.app
- **Onyx Testnet Escrow Realm (`onyx-1`, v2):** https://onyx.testnets.gno.land/r/g1mfmmt56smh0e7fhj59y5d8q6vecz6xmc94hxzz/v2/vespar
- **Onyx Testnet Judge Audit Log (`:judges`):** https://onyx.testnets.gno.land/r/g1mfmmt56smh0e7fhj59y5d8q6vecz6xmc94hxzz/v2/vespar:judges
- **Onyx Testnet `vesparseal` Package (`onyx-1`):** https://onyx.testnets.gno.land/p/g1mfmmt56smh0e7fhj59y5d8q6vecz6xmc94hxzz/vesparseal
- **GitHub Repository:** https://github.com/Ollie202/vespar

### Onyx Testnet (`onyx-1`) Deployment Transactions
| Package | On-Chain Path | Block Height | TX Hash |
| --- | --- | --- | --- |
| `p/vesparseal` | `gno.land/p/g1mfmmt56smh0e7fhj59y5d8q6vecz6xmc94hxzz/vesparseal` | `1892691` | `wzDTNLN0qnZy9z1Zv69XO5gaLdQ39zVpSDhQ/yJ2ibE=` |
| `r/vespar` (v2) | `gno.land/r/g1mfmmt56smh0e7fhj59y5d8q6vecz6xmc94hxzz/v2/vespar` | `1910227` | `VMmpG4VrUkTB9GyEeAGFet6S3HMUVSWLvW0gjEb8tVw=` |

---

## Architecture

Vespar solves the two biggest trust failures in Web3 bug bounties — **protocols quietly draining bounty funds** and **companies ghosting researchers after receiving a vulnerability report**:

1. **7-Day Anti-Rug Escrow Timelock (`CreateBounty`, `RequestWithdraw`, `ExecuteWithdraw`)**
   - Protocols lock native `ugnot` directly inside `r/vespar`.
   - Owners cannot withdraw immediately: `RequestWithdraw` starts a mandatory 7-day public countdown (`604,800s`), hackers can still submit reports during the window, and `ExecuteWithdraw` automatically reverts while any dispute is open.
2. **Private SHA-256 Commit-Reveal Proofs (`SubmitHash`)**
   - Security researchers compute `sha256(reportText + salt)` locally in their browser and anchor a timestamped 64-character hex commitment on-chain without exposing the exploit.
3. **Honest Instant Payouts & On-Chain Reputation (`ApproveAndPay`)**
   - Protocols pay verified findings directly from escrow, incrementing the researcher's verified earnings and the protocol's on-chain **"Paid On Time"** score.
4. **2-of-3 Judge Arbitration (`RevealAndDispute`, `JudgeVote`)**
   - If a protocol ghosts a researcher, the researcher calls `RevealAndDispute(reportID, reportText, salt)`. The realm verifies `sha256(reportText + salt) == commitHash` on-chain and escalates the revealed report to 3 trusted judges. Once **2 of 3 judges** approve, payout releases automatically from escrow.
5. **Embeddable `vesparseal` Trust-Mark Package (`p/vesparseal`)**
   - Any Gno.land realm (DEX, DAO, Bridge) can import `gno.land/p/g1mfmmt56smh0e7fhj59y5d8q6vecz6xmc94hxzz/vesparseal` and render a live **Vespar Security Seal** directly in its own `Render()` Markdown UI.

---

## Repository Layout

```text
├── gnowork.toml                  # Gno workspace covering p/vesparseal and r/vespar
├── p/vesparseal/                 # Embeddable Markdown security trust-mark package (3 tests)
├── r/vespar/                     # Core Vespar escrow realm + gnoweb Render() UI (15 tests)
├── supabase/migrations/          # Postgres schema + RLS policies for profiles & alerts
├── web/                          # Vite + React + Tailwind web app (Adena + Onyx RPC + Supabase)
├── vercel.json                   # Primary Vercel production deployment manifest
├── NOTES.md                      # Living engineering decisions & Judgment-Day pitch playbook
├── Dockerfile                    # Node 22 fallback container build
└── railway.json                  # Optional Railway fallback manifest
```

---

## Local Testing & Development

### 1. Run Gno Contract Unit Tests (18 Tests)
```bash
gno test -v ./p/vesparseal ./r/vespar
```

### 2. Run the Web Frontend Locally
```bash
cd web
cp .env.example .env
npm install
npm run dev
```

### 3. Build for Production
```bash
cd web
npm run build
node server.js
```
