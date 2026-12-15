package vespar

import (
	"strconv"
	"strings"
	"time"
)

// Render serves the gnoweb Markdown UI for Vespar.
//   - ""            -> Overview, resolved payout stats, and active bounties list
//   - "bounty/<id>" -> Single bounty rules, withdrawal countdown, and reports table
func Render(path string) string {
	path = strings.TrimSpace(path)
	if strings.HasPrefix(path, "bounty/") {
		idStr := strings.TrimPrefix(path, "bounty/")
		id, err := strconv.ParseUint(idStr, 10, 64)
		if err != nil {
			return "# Vespar â€” Invalid Bounty ID\n\n[â† Back to all bounties](/r/vespar)\n"
		}
		return renderBountyDetail(id)
	}
	return renderHome()
}

func renderHome() string {
	var sb strings.Builder

	var activeBounties []*Bounty
	for _, b := range bounties {
		if b.Status == BountyStatusActive || b.Status == BountyStatusWithdrawPending {
			activeBounties = append(activeBounties, b)
		}
	}

	sb.WriteString("# Vespar â€” Bug Hunter Escrow\n\n")
	sb.WriteString("Trustless commit-reveal bug bounty escrow with 7-day anti-rug timelock and 2-of-3 judge arbitration on Gno.land.\n\n")

	sb.WriteString("## Protocol Summary\n\n")
	sb.WriteString("- **Total GNOT Locked:** **" + formatGNOT(TotalLockedUGNOT()) + "**\n")
	sb.WriteString("- **Active Bounties:** " + strconv.Itoa(len(activeBounties)) + "\n")
	sb.WriteString("- **Resolved Payouts:** " + strconv.FormatUint(totalResolvedPayouts, 10) +
		" payout(s) totaling **" + formatGNOT(totalPaidUGNOT) + "**\n")
	sb.WriteString("- **Total Reports Submitted:** " + strconv.Itoa(len(reports)) + "\n\n")

	sb.WriteString("## Active Bounties\n\n")
	if len(activeBounties) == 0 {
		sb.WriteString("_No active bounties yet. Lock GNOT via `CreateBounty` to launch the first escrow._\n")
		return sb.String()
	}

	sb.WriteString("| ID | Bounty | Locked Balance | Status | Severity Tiers | Reports | Owner (Paid On Time) |\n")
	sb.WriteString("| --- | --- | --- | --- | --- | --- | --- |\n")

	for _, b := range activeBounties {
		idStr := strconv.FormatUint(b.ID, 10)
		reportCount := strconv.Itoa(len(reportsByBounty[b.ID]))
		paidCount := strconv.FormatUint(ownerPaidOnTime[b.Owner], 10)
		sb.WriteString("| #" + idStr +
			" | [" + escapeCell(b.Title) + "](/r/vespar:bounty/" + idStr + ")" +
			" | **" + formatGNOT(b.LockedAmount) + "**" +
			" | `" + string(b.Status) + "`" +
			" | " + escapeCell(b.SeverityTiers) +
			" | " + reportCount +
			" | `" + shortenAddr(b.Owner.String()) + "` (" + paidCount + ") |\n")
	}

	return sb.String()
}

func renderBountyDetail(id uint64) string {
	b, exists := bountyByID[id]
	if !exists {
		return "# Vespar â€” Bounty Not Found\n\nNo bounty exists with ID #" + strconv.FormatUint(id, 10) + ".\n\n[â† Back to all bounties](/r/vespar)\n"
	}

	var sb strings.Builder
	idStr := strconv.FormatUint(b.ID, 10)

	sb.WriteString("# Bounty #" + idStr + ": " + b.Title + "\n\n")
	sb.WriteString("[â† Back to all bounties](/r/vespar)\n\n")
	sb.WriteString("- **Status:** `" + string(b.Status) + "`\n")
	sb.WriteString("- **Locked Escrow:** **" + formatGNOT(b.LockedAmount) + "** (`" + strconv.FormatInt(b.LockedAmount, 10) + "ugnot`)\n")
	sb.WriteString("- **Owner:** `" + b.Owner.String() + "` (Paid On Time: **" + strconv.FormatUint(ownerPaidOnTime[b.Owner], 10) + "**)\n")
	sb.WriteString("- **Severity Tiers:** " + b.SeverityTiers + "\n")
	sb.WriteString("- **Withdrawal Countdown:** " + formatWithdrawStatus(b) + "\n\n")

	sb.WriteString("## Scope & Rules\n\n")
	sb.WriteString(b.Rules + "\n\n")

	bReports := reportsByBounty[b.ID]
	sb.WriteString("## Submitted Reports (" + strconv.Itoa(len(bReports)) + ")\n\n")
	if len(bReports) == 0 {
		sb.WriteString("_No bug reports submitted yet. Commit a SHA-256 hash via `SubmitHash`._\n")
		return sb.String()
	}

	sb.WriteString("| Report ID | Hacker | Commit Hash | Status | Payout | Revealed Text |\n")
	sb.WriteString("| --- | --- | --- | --- | --- | --- |\n")
	for _, r := range bReports {
		payoutStr := "-"
		if r.PaidAmount > 0 {
			payoutStr = "**" + formatGNOT(r.PaidAmount) + "**"
		}
		revealedStr := "_Hidden (committed)_"
		if r.RevealedText != "" {
			revealedStr = escapeCell(r.RevealedText)
		}
		sb.WriteString("| #" + strconv.FormatUint(r.ID, 10) +
			" | `" + shortenAddr(r.Hacker.String()) + "`" +
			" | `" + shortenHash(r.CommitHash) + "`" +
			" | `" + string(r.Status) + "`" +
			" | " + payoutStr +
			" | " + revealedStr + " |\n")
	}

	return sb.String()
}

func formatWithdrawStatus(b *Bounty) string {
	switch b.Status {
	case BountyStatusClosed:
		return "Closed (escrow emptied)"
	case BountyStatusActive:
		return "No withdrawal requested (7-day anti-rug timelock protects hackers)"
	case BountyStatusWithdrawPending:
		unlockAt := b.WithdrawRequestedAt + WithdrawTimelock
		remaining := unlockAt - time.Now().Unix()
		if hasActiveDispute(b.ID) {
			return "Blocked by active dispute (funds frozen until judge resolution)"
		}
		if remaining <= 0 {
			return "7-day timelock elapsed â€” ready for `ExecuteWithdraw`"
		}
		days := remaining / (24 * 60 * 60)
		hours := (remaining % (24 * 60 * 60)) / (60 * 60)
		return "Withdrawal pending â€” **" + strconv.FormatInt(days, 10) + "d " + strconv.FormatInt(hours, 10) + "h** remaining"
	default:
		return string(b.Status)
	}
}

// formatGNOT formats ugnot as a human-readable GNOT string (e.g. 2500000 -> "2.5 GNOT").
func formatGNOT(ugnot int64) string {
	whole := ugnot / UGNOTPerGNOT
	frac := ugnot % UGNOTPerGNOT
	if frac < 0 {
		frac = -frac
	}
	if frac == 0 {
		return strconv.FormatInt(whole, 10) + " GNOT"
	}

	fracStr := strconv.FormatInt(frac, 10)
	for len(fracStr) < 6 {
		fracStr = "0" + fracStr
	}
	fracStr = strings.TrimRight(fracStr, "0")
	return strconv.FormatInt(whole, 10) + "." + fracStr + " GNOT"
}

func shortenAddr(addr string) string {
	if len(addr) <= 14 {
		return addr
	}
	return addr[:8] + "..." + addr[len(addr)-4:]
}

func shortenHash(h string) string {
	if len(h) <= 18 {
		return h
	}
	return h[:10] + "..." + h[len(h)-6:]
}

func escapeCell(s string) string {
	s = strings.ReplaceAll(s, "\n", " ")
	s = strings.ReplaceAll(s, "|", "\\|")
	return s
}
