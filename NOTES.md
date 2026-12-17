# Vespar — Engineering Notes, Design Decisions & Judgment-Day Playbook

> **Living Document:** Every major architectural choice, security edge case we solved, Gno-native feature, and UX refinement is logged here so we never lose track of *what* we built, *why* we built it that way, and *how* to explain it cleanly on Judgment Day (**Fri, Dec 18, 2026 at 2:00 AM WAT**).

---

## 1. The 30-Second Pitch

**Vespar** is a trustless **Bug Hunter Escrow protocol** built natively for **Gno.land**.

**The Problem:** Today, whitehat hackers who discover critical smart contract bugs face three massive risks:
1. **Ghosting / Theft:** A protocol silently patches the bug and refuses to pay.
2. **Rug-Pulling the Bounty Pool:** A protocol drains its bounty wallet the moment a hunter reports a bug.
3. **Unfair Severity Lowballing:** A protocol admits a Critical exploit is valid, pays a tiny "Low" reward, and force-closes the ticket.

**The Vespar Solution:** Protocols lock native **GNOT** on-chain inside `r/vespar` under a **7-day anti-rug timelock**. Hunters anchor a secret **SHA-256 commit-reveal proof** (keeping 0-days 100% private), earn instant 1-tx payouts when protocols act honestly, and have a **2-of-3 Judge Arbitration & 7-Day Anti-Lowball Escalation** safety net if a protocol ghosts or underpays them. Any Gno.land protocol can also import our pure package **`p/vesparseal`** to display a live, tamper-proof Security Seal right inside its own `gnoweb` page.

---

## 2. Why Gno.land? (Gno-Native Tech Highlights for Judges)

Vespar is **not** a Solidity app ported to Go — it leans directly into capabilities unique to Gno.land:

| Gno.land Primitive | How Vespar Uses It | Why Judges Care |
| --- | --- | --- |
| **Pure Composable Package (`p/vesparseal`)** | Any Gno realm (`r/fluxdex`, `r/agoradao`, etc.) can `import "gno.land/p/.../vesparseal"` and render a live on-chain **Security Escrow Seal** showing locked GNOT + `Paid On Time` count. | Creates a real Gno ecosystem network effect using Gno's native package composability. |
| **Zero-Backend `gnoweb` `Render()`** | `Render("")`, `Render("bounty/<id>")`, and `Render("judges")` expose all bounties, 7-day countdowns, revealed disputes, active judges, and immutable judge history as pure on-chain Markdown. | Even if the web frontend disappears tomorrow, every escrow, proof, and arbitration record stays 100% verifiable and usable directly on-chain. |
| **Native Go `crypto/sha256` inside GnoVM** | `RevealAndDispute` hashes `reportText + salt` natively with Go's standard library right inside the realm. | Zero external precompiles or brittle assembly — clean, auditable Go cryptography. |
| **`chain/banker` Non-Custodial Escrow** | `banker.NewBanker(banker.BankerTypeRealmSend, cur)` holds locked `ugnot` strictly inside realm custody and only releases via owner payout, 2/3 judge quorum, or expired 7-day timelock. | Funds are mathematically protected by Gno's native coin banker. |
| **`chain.Emit` On-Chain Audit Events** | Emits structured events (`BountyCreated`, `ReportHashSubmitted`, `BountyPaid`, `WithdrawRequested`, `WithdrawExecuted`, `DisputeOpened`, `JudgeVoted`, `DisputeResolved`, `JudgesUpdated`). | Enables off-chain indexers, notifications, and transparent audit trails. |
| **`cross(cur)` Cross-Realm Governance Path** | `SetJudges` is cleanly scoped to `admin` and designed to hand off directly to Gno's native DAO (`r/gov/dao`) on Mainnet via cross-realm calls. | Clear, realistic path from hackathon Security Council to community-governed arbitration. |

---

## 3. Feature & Architecture Log (What We Built, Why, & Competitive Advantage)

### A. Commit-Reveal Private Bug Reports (No Public PRs!)
- **What we did:** Hunters never open a public GitHub PR (which leaks a live 0-day exploit for attackers to front-run). Instead, they fill out an Immunefi/Sherlock-style private form (**Proposed Severity**, **Vulnerability Title**, **Affected Contract/File**, **PoC & Repro Steps**, **Optional Private Gist/Commit Ref**, plus a **Random Salt** generator). The browser hashes `report + salt` locally with **SHA-256**, sends *only the 64-char hash* to `SubmitHash()`, and gives the hunter a 1-click **Copy Proof Receipt** button.
- **Why:** Protects protocols from public 0-day leaks while giving hunters cryptographic, timestamped proof of first discovery on-chain.
- **Advantage over Web2 platforms (Immunefi/HackerOne):** No centralized middleman owns the timestamp or can silently alter submission records.

### B. 7-Day Anti-Rug Withdrawal Timelock + Dispute Freeze
- **What we did:** Bounty owners cannot instantly pull funds out of escrow. Calling `RequestWithdraw()` starts a mandatory **7-day (`WithdrawTimelock`) countdown** visible on-chain and in the UI. `ExecuteWithdraw()` panics if `< 7 days` have elapsed **OR** if `hasActiveDispute(bountyID)` is true.
- **Why:** Prevents a rogue protocol from draining the bounty pool the moment a hunter privately discloses a critical bug.
- **Advantage:** Hunters have a guaranteed 7-day window to spot a withdrawal attempt and freeze the pool by revealing their proof.

### C. Anti-Lowball 7-Day Severity Escalation (Real Exploit We Caught & Patched!)
- **What we did:** Originally, calling `ApproveAndPay(reportID, 1)` (paying 1 `ugnot`!) could mark a report `Paid` and permanently lock out `RevealAndDispute`. We upgraded `r/vespar` so:
  1. Honest payouts stay **fast 1-click transactions** (`ApproveAndPay`).
  2. If a protocol unfairly downgrades/lowballs a bug (e.g., pays Low instead of Critical), the hunter keeps the undisputed payout and has **7 days (`EscalationWindow`)** to call `RevealAndDispute`.
  3. On escalation, judges vote on the **total fair award**, and `JudgeVote` automatically pays **only the unpaid difference (`totalAward - PriorPaid`)** — preventing double-payment — and **revokes** the protocol's unearned `"Paid On Time"` badge.
  4. If the protocol *rightfully* downgraded an exaggerated bug, 2-of-3 judges reject the escalation, no extra GNOT leaves escrow, and the protocol keeps its `"Paid On Time"` credit.
- **Why:** Solves the #1 real-world dispute on Immunefi and Sherlock (severity disagreements) while protecting both honest protocols and honest hunters.
- **Advantage:** Shows judges we actually red-teamed our own smart contract's game theory and patched an economic exploit before Mainnet.

### D. Transparent 2-of-3 Judge Arbitration + Immutable Audit Log + Anti-Mid-Dispute Freeze
- **What we did:**
  1. Stored an immutable `judgeHistory []JudgeChangeRecord` (timestamp, caller, old panel, new panel) plus per-judge vote counts (`judgeVoteCounts`).
  2. Added an **anti-tamper freeze** in `SetJudges`: if `hasAnyOpenDispute()` is true, `SetJudges` **panics** (`cannot change judges while an active dispute is open`) so nobody can swap judges mid-trial.
  3. Built a dedicated on-chain `gnoweb` route (`Render("judges")`) AND a live **Active 3-Judge Arbitration Panel & Immutable Change Log** card in the web app's Disputes page.
- **Why:** Answers the hardest trust question ("Who are the judges and how do I know you didn't secretly swap them?").
- **Advantage:** Radical transparency — every rotation is permanent on-chain, visible without our frontend, and mathematically frozen during active cases.

### E. Embeddable `p/vesparseal` Trust Mark Package
- **What we did:** Built a standalone pure Gno package (`p/vesparseal`) that formats GNOT balances and renders a clean Markdown/badge security seal (`RenderSeal` + `InlineBadge`).
- **Why:** Protocols paying for security want users to *see* they have locked escrow and a verified `Paid On Time` track record.
- **Advantage:** Turns Vespar from an isolated dApp into shared security infrastructure across all of Gno.land.

### F. Protocol Economics & Multi-Winner Escrow Pools
- **What we did:**
  - Enforced a **$500 USD minimum escrow lock** (prevents spam/dust bounties) and a **2.5% flat platform fee** (vs. **10%** on Immunefi — **4x cheaper** for protocols).
  - Structured severity tiers dynamically based on locked pool size (e.g. Critical / High / Medium / Low percentages) so a single bounty pool can fund **multiple winners** rather than draining 100% on one payout.
  - Added **frozen historical USD accounting (`paidAmountUsd`, `hackerEarningsUsd`)** recorded at the exact moment of payout alongside live `$GNOT/USD` pricing (polled every 5 minutes) and bracketed GNOT amounts, so past hunter earnings never distort if GNOT's price fluctuates later.

### G. Clickable Audit Targets, Threat-Level Cards & Full-Stack Polish
- **What we did:**
  - Every bounty explicitly lists clickable **Targets In Scope**: **GitHub Repo**, **Website URL**, and **Live Gno.land Realm Path** (`gnoweb` link), plus **4 color-coded Rewards by Threat Level cards** (`Critical`, `High`, `Medium`, `Low`) and live program metrics (**Total Paid**, **Assets in Scope**, **Report Count**).
  - Connected **Adena Wallet** (`onyx-1`) for real on-chain signing, **Supabase** (5 Postgres tables with RLS: `profiles`, `bounties`, `reports`, `disputes`, `alert_subscribers`) for rich off-chain metadata/profiles, **Vercel** (`https://vespar.vercel.app`, auto-deploying from GitHub via `vercel.json`) as the primary production gateway, plus a **1-click Sandbox Wallet** fallback so judges without Adena installed can still test every single flow in 30 seconds.
  - Default user identity is **Bug Hunter**; cancelling first-time signup keeps users cleanly on `Connect Wallet` without cluttering profiles.

### H. On-Chain Anti-Spam Submission Slots & Researcher Ranks (Zero Pay-to-Submit Credits!)
- **What we did:** Instead of charging researchers centralized "submission credits" like Web2 bounty platforms, `r/vespar` enforces **refundable active submission slots** directly inside `SubmitHash`:
  - **Scout (0 valid bugs):** `3` active pending slots
  - **Researcher (1–2 valid bugs):** `5` active pending slots
  - **Sentinel (3+ valid bugs):** `10` active pending slots
  - Confirmed & paid findings **immediately refund the slot** and count toward unlocking higher ranks.
- **Why:** Stops AI-slop / low-signal report spam from flooding protocol teams without creating a pay-to-play barrier for legit whitehats.
- **Advantage:** Pure meritocracy enforced directly on-chain (`GetHackerSlotStatus`), mirrored live in the submission UI and Profile page.

### I. Vespar Trust Score (Social Proof Identity Filter — Ready for Mainnet Switch)
- **What we did:** Built a live **Vespar Trust Score (`0–100`, threshold `25+`)** powered by connected developer/social identity (`Gno Wallet +5`, `Name & Bio +5`, `GitHub +15`, `X +10`, `Portfolio +5`, `Verified Paid Bug +10`), wired cleanly behind a single feature flag (`FEATURE_FLAGS.ENFORCE_TRUST_SCORE_GATE` in `web/src/config.js`, currently `false` for Testnet preview).
- **Why:** Encourages researchers to link their GitHub/X/Portfolio (building real accountability and filtering burner spam accounts) while keeping Testnet/hackathon judging friction-free with an explicit **`(Enforced on Mainnet)`** preview notice. Flipping one boolean (or setting `VITE_ENFORCE_TRUST_SCORE=true`) activates strict submission gating on Mainnet.

---

## 4. Hard Questions Judges Will Ask (Quick Cheat Sheet)

1. **"Who are the 3 judges and what stops you from swapping them to your friends during a dispute?"**
   - *Answer:* Right now on Testnet, they are 3 distinct Security Council addresses publicly listed at `:judges` on `gnoweb` and in our Disputes page. Every rotation is permanently logged in `judgeHistory` on-chain, `SetJudges` is **hard-locked by code** whenever any dispute is open, and on Mainnet we hand the admin seat to Gno's native DAO (`r/gov/dao`).
2. **"What if a hunter submits a Critical bug, and the protocol pays them $100 (Low) to close the ticket?"**
   - *Answer:* They can't silence the hunter. Every `ApproveAndPay` starts a **7-day severity escalation window**. The hunter keeps the $100 and calls `RevealAndDispute`. If 2-of-3 judges agree it was Critical, Vespar automatically pays the **remaining delta** from escrow and revokes the protocol's `"Paid On Time"` badge. If the protocol was right, judges reject and zero extra funds move.
3. **"Why not just have hunters submit a GitHub Pull Request?"**
   - *Answer:* A public PR leaks the exploit to attackers before the protocol can patch. Like Immunefi and Sherlock, Vespar keeps the PoC 100% private and only puts a browser-computed **SHA-256 hash** on-chain as timestamped proof of discovery.
4. **"What happens if your website/Railway server goes down?"**
   - *Answer:* Nothing breaks. Every GNOT coin, bounty, 7-day timelock, dispute, and judge log lives in `r/vespar` on Gno.land and renders natively through `gnoweb` (`Render("")`, `:bounty/<id>`, `:judges`).
5. **"Why did you name it Vespar?"**
   - *Answer:* Short, memorable, inspired by a bug/wasp hunting vulnerabilities (matches our minimalist black-and-white escrow bug logo), and follows the Gno ecosystem guideline of never prefixing project names with "Gno".

---

## 5. Live Deployment & Verification Proof

- **Live Web App:** https://vespar.site (Vercel mirror: https://vespar.vercel.app)
- **Gno.land Mainnet Realm (`gnoland-1`):** https://gno.land/r/g1mfmmt56smh0e7fhj59y5d8q6vecz6xmc94hxzz/vespar (Height `2353967`, TX `H5VwP7G61nwaN3lRUc/xfjG9CKpnu608+KzuUh8APaQ=`)
- **Gno.land Mainnet Judge Audit Log (`:judges`):** https://gno.land/r/g1mfmmt56smh0e7fhj59y5d8q6vecz6xmc94hxzz/vespar:judges
- **Gno.land Mainnet Package (`p/vesparseal`):** https://gno.land/p/g1mfmmt56smh0e7fhj59y5d8q6vecz6xmc94hxzz/vesparseal (Height `2353942`, TX `uDvjAsdaLHPtz6pYRJF6P22cKxm2N5axveg6B3jBcPA=`)
- **Onyx Testnet Staging Realm (`v2/vespar`):** https://onyx.testnets.gno.land/r/g1mfmmt56smh0e7fhj59y5d8q6vecz6xmc94hxzz/v2/vespar (Height `1910227`, TX `VMmpG4VrUkTB9GyEeAGFet6S3HMUVSWLvW0gjEb8tVw=`)
- **Gno Unit & Security Tests:** `22/22 PASS` (`3/3` in `p/vesparseal`, `19/19` in `r/vespar` via `gno test -v ./p/vesparseal ./r/vespar`)
- **Supabase Project:** `Vespar` (`zcoudxamrurvfhgzdsjs` — 7 live tables with RLS enabled: `profiles`, `bounties`, `reports`, `disputes`, `alert_subscribers`, `support_tickets`, `support_messages`)
- **Lead Mediator (Council Seat #3 on-chain):** `g1xgh6ug69xzft3x3m7dm7306rvcykjt8mh3vhqa` (Seated live on Onyx Testnet `v2/vespar` at Height `1925201`, TX `ERd6Jhy9wEGyxcCEzpKvakDi8NPCmRrjEJlc9RNRLCs=`)

---

## 6. Living Changelog

- **2026-12-14:** Built Day 1 & Day 2 escrow realm (`CreateBounty`, `SubmitHash`, `ApproveAndPay`, 7-day `RequestWithdraw`/`ExecuteWithdraw`, `RevealAndDispute`, 2-of-3 `JudgeVote`, `Render()`), plus initial React/Tailwind frontend with Adena + Sandbox fallback and custom bug logo.
- **2026-12-15:** Rebranded cleanly to **Vespar** (`r/vespar` + `p/vesparseal`), added frozen USD historical payout tracking, live 5-min GNOT price polling, dynamic multi-winner severity tiers, custom visual banner pickers, streamlined first-time Bug Hunter onboarding, and connected GitHub, Supabase, and Railway.
- **2026-12-16 (Early AM):** Deployed `p/vesparseal` and `r/vespar` to **Onyx Testnet (`onyx-1`)** and seeded 3 live bounties + 1 honest payout + 1 resolved 2/3 judge dispute on-chain.
- **2026-12-16 (Morning):**
  - Added clickable **Targets In Scope** (`GitHub Repo`, `Website`, `Gno.land Realm`) to bounties & creation modal, plus Immunefi/Sherlock-style structured private PoC submission form with random salt + copyable Proof Receipt.
  - Applied live **Supabase** Postgres schema (`profiles`, `bounties`, `reports`, `disputes`, `alert_subscribers`) via Management API.
  - Upgraded `r/vespar` & frontend with **Anti-Lowball 7-Day Severity Escalation**, **Immutable `JudgeChangeLog`**, **Anti-Mid-Dispute `SetJudges` Freeze**, `Render("judges")` `gnoweb` route, **17/17 passing Gno tests**, and created this living `NOTES.md` playbook.
  - Added **On-Chain Anti-Spam Submission Slots & Ranks** (`Scout 3 -> Researcher 5 -> Sentinel 10`, refundable on valid payouts, **`18/18` Gno tests passing**), **4 Color-Coded Rewards by Threat Level Cards + Program Metrics**, and the **Vespar Trust Score** social verification engine (with `FEATURE_FLAGS.ENFORCE_TRUST_SCORE_GATE = false` preview switch ready for Mainnet enforcement).
  - Migrated primary web hosting to **Vercel** (`https://vespar.vercel.app`) with `vercel.json`, connected to GitHub `Ollie202/vespar` for automatic production deploys, and synced all 7 Supabase + Onyx Testnet environment variables.
  - Upgraded bounties to a **full dedicated 2-column Bounty Page** with studio-generated company logos, bios, and realistic multi-winner `$15k–$100k` payout slot allocations across 6 protocols (`Kestrel Finance`, `AtlasBridge`, `Meridian Protocol`, `Aegis Security`, `FluxDEX`, `AgoraDAO`).
  - Turned the **Leaderboard** into a **semi-social security researcher talent directory** with clickable **Public Researcher Profile pages** (`PublicProfileView.jsx`) showing verified payout track records, signal rates, ranks, and 1-click **Reach Out on X / GitHub / Portfolio** links so protocols can hire top auditors directly.
  - Completed a **full-stack pre-submission code audit**: fixed Footer realm-path overflow, fixed `vercel.json` rewrite rule to exclude `/api/*`, added **full bidirectional Supabase hydration** (bounties, reports, disputes, and profiles now persist across reloads/devices and sync on every payout, vote, and withdrawal), upgraded Disputes cards to show clickable researcher names, added automatic multi-winner slot estimates on newly launched bounties, and built the **Vercel Serverless Email Alerts backend (`/api/alerts.js`)** wired to both footer signups and live new-bounty broadcasts (including exact protocol name, `$USD` + `GNOT` locked pool, severity tiers, and audit links).
  - Aligned UX with **HackerOne & Immunefi** best practices: replaced public "Disputes" nav tab with **Security Disclosures (Hacktivity)** (`ActivityView.jsx`, showcasing settled payouts, post-patch coordinated disclosures, and the Security Council `:judges` tab while keeping active mediations strictly private), moved **Private Mediation** into the bounty workspace and user Profile, added an expandable **Impact-Based Severity Classification Guide** + **Coordinated Disclosure & Embargo Policy** checkbox on submission, and deployed upgraded **`v2/vespar`** live to Onyx Testnet (`onyx-1`, Height `1910227`).
- **2026-12-17:**
  - Removed Sandbox Wallet for pure production **Adena Wallet** (`g1...`) authentication; added frosted-blur Leaderboard wallet gate, per-user **Leaderboard & Hacktivity Privacy Toggles** (`hide_from_leaderboard`, `hide_from_hacktivity`), live global **Username Taken (`@handle`) reservation**, and signup-only emerald **"Apply as a Protocol Owner"** flow.
  - Seated main wallet **`g1xgh6ug69xzft3x3m7dm7306rvcykjt8mh3vhqa`** live on Onyx Testnet `v2/vespar` as **Council Seat #3 (Lead Tie-Breaking Mediator)** via `SetJudges` (Height `1925201`, TX `ERd6Jhy9wEGyxcCEzpKvakDi8NPCmRrjEJlc9RNRLCs=`) and set as default Vespar Treasury for the atomic 2.5% platform fee.
  - Built the **Floating AI Support Chatbot & Wallet-Gated Mediator Desk (`SupportWidget.jsx` + `/api/support.js`)**:
    - Powered by **OpenRouter** (`OPENROUTER_API_KEY` stored strictly server-side on Vercel) trained on the full Vespar smart contract & web app spec.
    - Regular users chat with Vespar AI and can click **Request Human Review** to open a persistent **2-Way Support Ticket** or **3-Way Bounty Mediation Room** (`Hunter <-> Protocol <-> Mediator`, auto-opened on `RevealAndDispute`) stored in Supabase (`support_tickets`, `support_messages`).
    - Connecting **`g1xgh6ug69xzft3x3m7dm7306rvcykjt8mh3vhqa`** unlocks the **Mediator Desk** inbox listing every 2-way & 3-way case across Vespar with live chat + inline **Seat #3 On-Chain Ruling controls** (`Pay Hunter` / `Rule for Protocol` calling `JudgeVote` directly via Adena).
  - Hardened **$500 USD minimum GNOT escrow lock enforcement** (UI + live validation + tx handler) and upgraded **manual per-criticality payout customization** (`Critical`, `High`, `Medium`, `Low`) with free-typing inputs, live GNOT equivalents, and transparent atomic 2-message Adena escrow/fee breakdown.
  - Pre-Mainnet Final Upgrade (**19/19 Gno tests passing**): added on-chain **`PauseBounty` / `ResumeBounty`** (`PAUSED` / `ACTIVE` / `ENDING` / `ENDED` lifecycle so protocols can pause new reports during codebase migrations without bypassing the 7-day timelock or blocking payouts/disputes on existing reports), simplified protocol onboarding rules with 1-click sample rules, and aligned hunter bug submissions 1-for-1 with **Immunefi & HackerOne** standards (1-click In-Scope Asset picker, live selected-tier cap preview, dedicated **Impact Summary** + **Recommended Fix** fields, Payout Wallet confirmation, and 1-click **Download `.txt` Proof Receipt**).
