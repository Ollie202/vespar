import React, { useState } from 'react'
import { ArrowRight, ExternalLink, Github, Globe } from 'lucide-react'
import { GNOWEB_URL, VESPAR_GITHUB_URL, VESPAR_X_URL } from '../lib/vesparClient'
import { sendAlertRequest, subscribeAlertEmail } from '../lib/supabase'

function XSocialIcon({ className = 'w-4 h-4' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  )
}

export function Footer({ onNavigate, onOpenDocs, onOpenCreate }) {
  const [email, setEmail] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [statusMsg, setStatusMsg] = useState(null)

  const handleSubscribe = async (e) => {
    e.preventDefault()
    const trimmed = email.trim()
    if (!trimmed) return
    setSubmitting(true)
    setStatusMsg(null)
    try {
      const apiRes = await sendAlertRequest({ action: 'subscribe', email: trimmed })
      if (!apiRes?.saved) {
        await subscribeAlertEmail(trimmed)
      }
      setStatusMsg(
        apiRes?.emailSent
          ? 'Subscribed! Check your inbox for your Vespar welcome alert.'
          : 'Subscribed to Vespar security alerts.'
      )
      setEmail('')
    } catch {
      await subscribeAlertEmail(trimmed)
      setStatusMsg('Subscribed to Vespar security alerts.')
      setEmail('')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <footer className="bg-[#050506] text-zinc-400 border-t border-white/10">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-14 pb-10">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-10 pb-12">
          {/* Brand Column */}
          <div className="lg:col-span-4 space-y-4">
            <div className="flex items-center gap-2.5">
              <img
                src="/logo.png"
                alt="Vespar logo"
                className="w-8 h-8 rounded-[10px] object-cover bg-black border border-white/15 shrink-0"
              />
              <span className="text-base font-extrabold tracking-tight text-white">Vespar</span>
            </div>
            <p className="text-xs text-zinc-400 leading-relaxed max-w-xs">
              Trustless bug bounty escrow on Gno.land.
            </p>
            <div className="flex items-center gap-2.5 pt-1">
              <a
                href={VESPAR_X_URL}
                target="_blank"
                rel="noreferrer"
                aria-label="Follow Vespar on X"
                className="w-9 h-9 rounded-full bg-white/[0.05] border border-white/10 flex items-center justify-center text-zinc-300 hover:bg-white hover:text-black transition"
              >
                <XSocialIcon className="w-3.5 h-3.5" />
              </a>
              <a
                href={VESPAR_GITHUB_URL}
                target="_blank"
                rel="noreferrer"
                aria-label="Vespar on GitHub"
                className="w-9 h-9 rounded-full bg-white/[0.05] border border-white/10 flex items-center justify-center text-zinc-300 hover:bg-white hover:text-black transition"
              >
                <Github className="w-4 h-4" />
              </a>
              <a
                href={GNOWEB_URL}
                target="_blank"
                rel="noreferrer"
                aria-label="Explore on gnoweb"
                className="w-9 h-9 rounded-full bg-white/[0.05] border border-white/10 flex items-center justify-center text-zinc-300 hover:bg-white hover:text-black transition"
              >
                <Globe className="w-4 h-4" />
              </a>
            </div>
          </div>

          {/* Protocol Links */}
          <div className="lg:col-span-2 space-y-3">
            <h4 className="text-[11px] font-bold uppercase tracking-widest text-white">Protocol</h4>
            <ul className="space-y-2.5 text-xs">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('home')}
                  className="hover:text-white transition cursor-pointer"
                >
                  Active Bounties
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('leaderboard')}
                  className="hover:text-white transition cursor-pointer"
                >
                  Leaderboard
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('disclosures')}
                  className="hover:text-white transition cursor-pointer"
                >
                  Security Disclosures
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenCreate}
                  className="hover:text-white transition cursor-pointer"
                >
                  Launch a Bounty
                </button>
              </li>
            </ul>
          </div>

          {/* Resources Links */}
          <div className="lg:col-span-3 space-y-3">
            <h4 className="text-[11px] font-bold uppercase tracking-widest text-white">Resources</h4>
            <ul className="space-y-2.5 text-xs">
              <li>
                <button
                  type="button"
                  onClick={onOpenDocs}
                  className="hover:text-white transition cursor-pointer"
                >
                  How It Works
                </button>
              </li>
              <li>
                <a
                  href={GNOWEB_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 hover:text-white transition"
                >
                  On-Chain Realm <ExternalLink className="w-3 h-3" />
                </a>
              </li>
              <li>
                <a
                  href="https://docs.gno.land"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 hover:text-white transition"
                >
                  Gno.land Docs <ExternalLink className="w-3 h-3" />
                </a>
              </li>
              <li>
                <a
                  href={VESPAR_GITHUB_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 hover:text-white transition"
                >
                  GitHub <ExternalLink className="w-3 h-3" />
                </a>
              </li>
            </ul>
          </div>

          {/* Security Alerts Column */}
          <div className="lg:col-span-3 space-y-3">
            <h4 className="text-[11px] font-bold uppercase tracking-widest text-white">Security Alerts</h4>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Get notified when high-reward Gno.land escrows launch or disputes open.
            </p>
            <form onSubmit={handleSubscribe} className="relative">
              <input
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value)
                  setStatusMsg(null)
                }}
                placeholder="you@protocol.xyz"
                className="w-full h-10 pl-4 pr-11 rounded-full bg-white/[0.04] border border-white/15 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-white/40 transition"
              />
              <button
                type="submit"
                disabled={submitting}
                aria-label="Subscribe to alerts"
                className="absolute right-1.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-white text-black flex items-center justify-center hover:bg-[#E8FF2A] disabled:opacity-50 transition cursor-pointer"
              >
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </form>
            {statusMsg && (
              <p className="text-[11px] text-[#E8FF2A]">{statusMsg}</p>
            )}
          </div>
        </div>

        {/* Bottom Legal & Network Bar */}
        <div className="pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-zinc-500">
          <div>© 2026 Vespar Protocol. All rights reserved.</div>
          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
            <button type="button" onClick={onOpenDocs} className="hover:text-zinc-300 transition cursor-pointer">
              Terms of Service
            </button>
            <button type="button" onClick={onOpenDocs} className="hover:text-zinc-300 transition cursor-pointer">
              Privacy Policy
            </button>
            <button type="button" onClick={onOpenDocs} className="hover:text-zinc-300 transition cursor-pointer">
              Disclosure Policy
            </button>
            <span className="text-zinc-400 font-medium">Built on Gno.land</span>
          </div>
        </div>
      </div>
    </footer>
  )
}
