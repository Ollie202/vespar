import React, { useState } from 'react'
import { ArrowRight, ExternalLink, Github } from 'lucide-react'
import { GNOWEB_URL, REALM_PATH } from '../lib/parleyClient'

export function Footer({ onOpenDocs }) {
  const [email, setEmail] = useState('')
  const [subscribed, setSubscribed] = useState(false)

  const handleSubscribe = (e) => {
    e.preventDefault()
    if (!email.trim()) return
    setSubscribed(true)
    setEmail('')
  }

  return (
    <footer className="relative overflow-hidden bg-[#050506] border-t border-white/10 pt-14 pb-12 px-6">
      {/* Subtle curved vector track lines matching reference footer */}
      <svg
        viewBox="0 0 1440 220"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 w-full h-full opacity-20"
        fill="none"
      >
        <path d="M0 40H320C380 40 410 110 470 110H970C1030 110 1060 40 1120 40H1440" stroke="white" strokeWidth="1" />
        <path d="M0 175H260C330 175 370 120 440 120H1000C1070 120 1110 175 1180 175H1440" stroke="white" strokeWidth="1" />
        <circle cx="110" cy="110" r="24" stroke="white" strokeWidth="1" />
        <circle cx="1330" cy="110" r="24" stroke="white" strokeWidth="1" />
      </svg>

      <div className="relative z-10 max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-10 items-start">
        {/* Left */}
        <div className="space-y-3">
          <div className="flex items-center gap-2.5 text-xs font-semibold tracking-widest uppercase text-zinc-400">
            <img
              src="/logo.png"
              alt="Parley logo"
              className="w-7 h-7 rounded-lg object-cover bg-black border border-white/15 shrink-0"
            />
            <span>© 2026 PARLEY</span>
          </div>
          <p className="text-xs text-zinc-500 max-w-xs leading-relaxed">
            Trustless commit-reveal bug bounty escrow built natively for Gno.land.
          </p>
          <div className="flex flex-wrap items-center gap-4 pt-1 text-[11px] font-semibold tracking-wider uppercase text-zinc-400">
            <a
              href={GNOWEB_URL}
              target="_blank"
              rel="noreferrer"
              className="hover:text-white transition inline-flex items-center gap-1"
            >
              View Realm <ExternalLink className="w-3 h-3" />
            </a>
            <a
              href="https://github.com/gnolang/gno"
              target="_blank"
              rel="noreferrer"
              className="hover:text-white transition inline-flex items-center gap-1"
            >
              Gno.land <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>

        {/* Center */}
        <div className="space-y-3">
          <div className="text-[11px] font-semibold tracking-widest uppercase text-zinc-400">
            Bounty Alerts
          </div>
          <form onSubmit={handleSubscribe} className="relative max-w-xs">
            <input
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value)
                setSubscribed(false)
              }}
              placeholder="Email Address"
              className="w-full h-10 pl-4 pr-11 rounded-full bg-transparent border border-white/25 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-white/60 transition"
            />
            <button
              type="submit"
              aria-label="Subscribe"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full flex items-center justify-center text-zinc-300 hover:bg-white/10 hover:text-white transition"
            >
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </form>
          {subscribed && (
            <p className="text-[11px] text-[#E8FF2A]">Subscribed to new Parley escrow alerts.</p>
          )}
        </div>

        {/* Right */}
        <div className="space-y-3 md:text-right">
          <div className="text-[11px] font-semibold tracking-widest uppercase text-zinc-400">
            On-Chain Contract
          </div>
          <div className="flex flex-wrap md:justify-end gap-2">
            <a
              href={GNOWEB_URL}
              target="_blank"
              rel="noreferrer"
              className="px-4 py-1.5 rounded-full border border-white/25 text-xs font-medium text-white hover:bg-white hover:text-black transition"
            >
              {REALM_PATH}
            </a>
            <button
              type="button"
              onClick={onOpenDocs}
              className="px-4 py-1.5 rounded-full border border-white/25 text-xs font-medium text-zinc-200 hover:bg-white hover:text-black transition cursor-pointer"
            >
              Protocol Docs
            </button>
          </div>
          <div className="flex md:justify-end items-center gap-3 pt-1 text-zinc-400">
            <a
              href="https://github.com/gnolang/gno"
              target="_blank"
              rel="noreferrer"
              className="hover:text-white transition"
              aria-label="GitHub"
            >
              <Github className="w-4 h-4" />
            </a>
          </div>
        </div>
      </div>
    </footer>
  )
}
