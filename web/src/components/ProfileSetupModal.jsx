import React, { useEffect, useRef, useState } from 'react'
import {
  AlertCircle,
  ArrowRight,
  Building2,
  Camera,
  Check,
  EyeOff,
  Github,
  Globe,
  Loader2,
  Pencil,
  ShieldCheck,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react'
import { shortenAddr } from '../lib/vesparClient'
import { computeTrustScore } from '../lib/trustScore'
import { checkUsernameAvailability, normalizeHandle } from '../lib/supabase'

function XIcon({ className = 'w-3.5 h-3.5' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  )
}

export function ProfileAvatar({ profile, address, size = 'sm' }) {
  const dims =
    size === 'lg'
      ? 'w-16 h-16 rounded-2xl text-lg'
      : size === 'md'
        ? 'w-10 h-10 rounded-xl text-xs'
        : 'w-6 h-6 rounded-full text-[10px]'

  const imgSrc = profile?.avatarDataUrl || profile?.companyLogoUrl
  if (imgSrc) {
    return (
      <img
        src={imgSrc}
        alt={profile?.displayName || 'Profile'}
        className={`${dims} object-cover shrink-0 border border-white/15 bg-black`}
      />
    )
  }

  const initials = (profile?.displayName || address?.slice(2, 4) || 'P')
    .trim()
    .split(/\s+/)
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  return (
    <div
      className={`${dims} bg-[#18181B] text-white border border-white/15 font-bold flex items-center justify-center shrink-0 select-none`}
    >
      {initials}
    </div>
  )
}

export function ProfileSetupModal({
  isFirstTime = false,
  address,
  initialProfile,
  validPaidCount = 0,
  onSave,
  onClose,
  onApplyProtocolOwner,
}) {
  const [displayName, setDisplayName] = useState(
    isFirstTime ? '' : initialProfile?.displayName || ''
  )
  const [bio, setBio] = useState(isFirstTime ? '' : initialProfile?.bio || '')
  const [portfolioUrl, setPortfolioUrl] = useState(
    isFirstTime ? '' : initialProfile?.portfolioUrl || ''
  )
  const [github, setGithub] = useState(isFirstTime ? '' : initialProfile?.github || '')
  const [xHandle, setXHandle] = useState(isFirstTime ? '' : initialProfile?.xHandle || '')
  const [avatarDataUrl, setAvatarDataUrl] = useState(
    isFirstTime ? '' : initialProfile?.avatarDataUrl || ''
  )
  const [hideFromLeaderboard, setHideFromLeaderboard] = useState(
    isFirstTime ? false : Boolean(initialProfile?.hideFromLeaderboard)
  )
  const [hideFromHacktivity, setHideFromHacktivity] = useState(
    isFirstTime ? false : Boolean(initialProfile?.hideFromHacktivity)
  )
  const [nameStatus, setNameStatus] = useState({ state: 'idle', handle: '', reason: '' })
  const [error, setError] = useState('')
  const fileRef = useRef(null)

  useEffect(() => {
    const trimmed = displayName.trim()
    if (!trimmed) {
      setNameStatus({ state: 'idle', handle: '', reason: '' })
      return
    }
    const handle = normalizeHandle(trimmed)
    setNameStatus({ state: 'checking', handle, reason: '' })
    let alive = true
    const timer = setTimeout(async () => {
      const res = await checkUsernameAvailability(trimmed, address)
      if (!alive) return
      setNameStatus({
        state: res.available ? 'available' : 'taken',
        handle: res.handle,
        reason: res.reason,
      })
    }, 250)
    return () => {
      alive = false
      clearTimeout(timer)
    }
  }, [displayName, address])

  const handleFileChange = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 2 * 1024 * 1024) {
      setError('Image must be smaller than 2 MB.')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setAvatarDataUrl(reader.result)
        setError('')
      }
    }
    reader.readAsDataURL(file)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const trimmed = displayName.trim()
    if (!trimmed) {
      setError('Please enter a display name.')
      return
    }

    const check = await checkUsernameAvailability(trimmed, address)
    if (!check.available) {
      setNameStatus({ state: 'taken', handle: check.handle, reason: check.reason })
      setError(check.reason || 'That username is already taken. Choose another one.')
      return
    }

    const cleanHandle = check.handle
    const cleanUrl = portfolioUrl.trim()
      ? portfolioUrl.trim().startsWith('http')
        ? portfolioUrl.trim()
        : `https://${portfolioUrl.trim()}`
      : ''
    const cleanGithub = github
      .trim()
      .replace(/^@/, '')
      .replace(/^https?:\/\/(www\.)?github\.com\//i, '')
      .split('/')[0]
    const cleanXRaw = xHandle
      .trim()
      .replace(/^@/, '')
      .replace(/^https?:\/\/(www\.)?(x|twitter)\.com\//i, '')
      .split('/')[0]
    const cleanX = cleanXRaw ? `@${cleanXRaw}` : ''

    onSave({
      ...initialProfile,
      displayName: trimmed,
      handle: cleanHandle,
      role: isFirstTime ? 'hunter' : initialProfile?.role || 'hunter',
      bio: bio.trim(),
      portfolioUrl: isFirstTime ? '' : cleanUrl,
      github: isFirstTime ? '' : cleanGithub,
      githubConnected: !isFirstTime && Boolean(cleanGithub),
      xHandle: isFirstTime ? '' : cleanX,
      xConnected: !isFirstTime && Boolean(cleanX),
      avatarDataUrl,
      hideFromLeaderboard: isFirstTime ? false : hideFromLeaderboard,
      hideFromHacktivity: isFirstTime ? false : hideFromHacktivity,
    })
  }

  const previewProfile = {
    displayName: displayName || 'Vespar',
    avatarDataUrl,
  }

  const liveTrust = !isFirstTime
    ? computeTrustScore({
        connected: true,
        profile: { displayName, bio, github, xHandle, portfolioUrl },
        validPaidCount,
      })
    : null

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="relative w-full max-w-md rounded-3xl bg-[#0D0D10] border border-white/15 p-6 md:p-7 shadow-2xl text-white my-auto">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="absolute top-5 right-5 w-8 h-8 rounded-full bg-white/5 hover:bg-white/15 flex items-center justify-center text-zinc-400 hover:text-white transition cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-2.5 mb-1 pr-8">
          <div className="w-7 h-7 rounded-lg bg-white/10 text-white flex items-center justify-center">
            {isFirstTime ? <UserPlus className="w-4 h-4" /> : <Pencil className="w-3.5 h-3.5" />}
          </div>
          <h2 className="text-xl font-extrabold tracking-tight">
            {isFirstTime ? 'Create Bug Hunter Profile' : 'Edit Profile'}
          </h2>
        </div>
        <p className="text-xs text-zinc-400 mb-5">
          {isFirstTime
            ? `Set up your name and photo for ${shortenAddr(address)}. You can add links anytime in Edit Profile.`
            : `Updating profile for ${shortenAddr(address)}`}
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Profile Picture Upload */}
          <div className="flex items-center gap-4 p-3.5 rounded-2xl bg-white/[0.03] border border-white/10">
            <ProfileAvatar profile={previewProfile} address={address} size="lg" />
            <div className="flex-1 min-w-0">
              <div className="text-xs font-bold text-white">Profile Picture</div>
              <p className="text-[11px] text-zinc-500 mt-0.5">PNG or JPG, max 2 MB.</p>
              <div className="flex flex-wrap items-center gap-2 mt-2">
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="px-3 py-1.5 rounded-full bg-white text-black text-[11px] font-bold hover:bg-zinc-200 transition inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Camera className="w-3 h-3" /> Upload Photo
                </button>
                {avatarDataUrl && (
                  <button
                    type="button"
                    onClick={() => setAvatarDataUrl('')}
                    className="px-3 py-1.5 rounded-full bg-white/10 text-zinc-300 text-[11px] font-semibold hover:bg-red-500/20 hover:text-red-300 transition inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" /> Remove
                  </button>
                )}
              </div>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />
            </div>
          </div>

          {/* Display Name */}
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
              Display Name *
            </label>
            <input
              type="text"
              autoFocus
              value={displayName}
              onChange={(e) => {
                setDisplayName(e.target.value)
                setError('')
              }}
              placeholder="e.g. 0xCipher"
              className={`w-full h-11 px-4 rounded-xl bg-white/[0.04] border text-sm text-white placeholder:text-zinc-500 focus:outline-none transition ${
                nameStatus.state === 'taken'
                  ? 'border-red-500/60 focus:border-red-400'
                  : nameStatus.state === 'available'
                    ? 'border-emerald-500/40 focus:border-[#E8FF2A]'
                    : 'border-white/15 focus:border-[#E8FF2A]'
              }`}
            />
            {nameStatus.state === 'checking' && (
              <div className="mt-1.5 flex items-center gap-1.5 text-[11px] text-zinc-400">
                <Loader2 className="w-3 h-3 animate-spin" />
                Checking availability for <span className="font-mono text-zinc-200">{nameStatus.handle}</span>...
              </div>
            )}
            {nameStatus.state === 'available' && (
              <div className="mt-1.5 flex items-center gap-1.5 text-[11px] text-emerald-400 font-medium">
                <Check className="w-3 h-3" />
                <span className="font-mono">{nameStatus.handle}</span> is available
              </div>
            )}
            {nameStatus.state === 'taken' && (
              <div className="mt-1.5 flex items-center gap-1.5 text-[11px] text-red-400 font-medium">
                <AlertCircle className="w-3 h-3" />
                {nameStatus.reason}
              </div>
            )}
          </div>

          {/* Bio */}
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
              Bio (Optional)
            </label>
            <input
              type="text"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Security researcher on Gno.land"
              className="w-full h-10 px-4 rounded-xl bg-white/[0.04] border border-white/15 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#E8FF2A]"
            />
          </div>

          {/* Links — shown only inside Edit Profile, clean copy/paste inputs + live Vespar Trust Score */}
          {!isFirstTime && (
            <div className="space-y-3 pt-1">
              {liveTrust && (
                <div
                  className={`rounded-2xl border p-3.5 space-y-2 ${
                    liveTrust.meetsThreshold
                      ? 'bg-emerald-500/[0.07] border-emerald-500/25'
                      : 'bg-sky-500/[0.07] border-sky-500/25'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-white">
                      <ShieldCheck
                        className={`w-3.5 h-3.5 ${
                          liveTrust.meetsThreshold ? 'text-emerald-400' : 'text-sky-300'
                        }`}
                      />
                      Vespar Trust Score
                      {!liveTrust.isGateEnforced && (
                        <span className="text-[10px] font-normal text-zinc-400">(Enforced on Mainnet)</span>
                      )}
                    </span>
                    <span
                      className={`text-xs font-extrabold ${
                        liveTrust.meetsThreshold ? 'text-emerald-300' : 'text-sky-300'
                      }`}
                    >
                      {liveTrust.score} / {liveTrust.minRequired}
                    </span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        liveTrust.meetsThreshold ? 'bg-emerald-400' : 'bg-sky-400'
                      }`}
                      style={{
                        width: `${Math.min(100, Math.round((liveTrust.score / liveTrust.minRequired) * 100))}%`,
                      }}
                    />
                  </div>
                  <div className="flex flex-wrap gap-1.5 pt-0.5">
                    {liveTrust.stamps.map((s) => (
                      <span
                        key={s.id}
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                          s.earned
                            ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                            : 'bg-white/[0.04] text-zinc-400 border-white/10'
                        }`}
                      >
                        {s.earned && <Check className="w-2.5 h-2.5" />}
                        {s.label} +{s.points}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                Socials & Links (Boosts Trust Score)
              </div>

              <div className="relative">
                <Globe className="w-3.5 h-3.5 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={portfolioUrl}
                  onChange={(e) => setPortfolioUrl(e.target.value)}
                  placeholder="Portfolio website (https://...)"
                  className="w-full h-10 pl-9 pr-4 rounded-xl bg-white/[0.04] border border-white/15 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#E8FF2A]"
                />
              </div>

              <div className="relative">
                <Github className="w-3.5 h-3.5 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={github}
                  onChange={(e) => setGithub(e.target.value)}
                  placeholder="GitHub username or link"
                  className="w-full h-10 pl-9 pr-4 rounded-xl bg-white/[0.04] border border-white/15 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#E8FF2A]"
                />
              </div>

              <div className="relative">
                <XIcon className="w-3 h-3 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={xHandle}
                  onChange={(e) => setXHandle(e.target.value)}
                  placeholder="X handle or profile link (@handle)"
                  className="w-full h-10 pl-9 pr-4 rounded-xl bg-white/[0.04] border border-white/15 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#E8FF2A]"
                />
              </div>

              {/* Leaderboard Privacy Toggle */}
              <label className="flex items-start justify-between gap-3 rounded-2xl bg-white/[0.03] border border-white/10 p-3.5 cursor-pointer select-none">
                <div className="flex items-start gap-2.5">
                  <EyeOff className="w-4 h-4 text-zinc-400 mt-0.5 shrink-0" />
                  <div>
                    <div className="text-xs font-bold text-white">Hide stats from public Leaderboard</div>
                    <p className="text-[11px] text-zinc-500 leading-snug mt-0.5">
                      Masks your identity &amp; socials on the Leaderboard. Protocol owners whose bounties you contribute to can still view your profile.
                    </p>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={hideFromLeaderboard}
                  onChange={(e) => setHideFromLeaderboard(e.target.checked)}
                  className="mt-1 accent-[#E8FF2A] w-4 h-4 shrink-0 cursor-pointer"
                />
              </label>

              {/* Hacktivity Privacy Toggle */}
              <label className="flex items-start justify-between gap-3 rounded-2xl bg-white/[0.03] border border-white/10 p-3.5 cursor-pointer select-none">
                <div className="flex items-start gap-2.5">
                  <EyeOff className="w-4 h-4 text-zinc-400 mt-0.5 shrink-0" />
                  <div>
                    <div className="text-xs font-bold text-white">Stay anonymous on Hacktivity</div>
                    <p className="text-[11px] text-zinc-500 leading-snug mt-0.5">
                      Displays your settled findings as &quot;Discovered by Anonymous&quot; instead of linking to your public profile.
                    </p>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={hideFromHacktivity}
                  onChange={(e) => setHideFromHacktivity(e.target.checked)}
                  className="mt-1 accent-[#E8FF2A] w-4 h-4 shrink-0 cursor-pointer"
                />
              </label>
            </div>
          )}

          {error && (
            <div className="p-2.5 rounded-xl bg-red-500/15 border border-red-500/30 text-xs text-red-300">
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-full bg-white/5 hover:bg-white/10 text-xs font-semibold text-zinc-300 transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={nameStatus.state === 'taken' || nameStatus.state === 'checking'}
              className="px-6 py-2.5 rounded-full bg-[#E8FF2A] text-black text-xs font-bold hover:bg-[#d7ee1a] disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
            >
              {isFirstTime ? 'Sign Up as Bug Hunter' : 'Save Changes'}
            </button>
          </div>
        </form>

        {/* Apply as Protocol Owner CTA — shown ONLY during first-time signup as a clean emerald button */}
        {isFirstTime && onApplyProtocolOwner && (
          <div className="mt-5 pt-4 border-t border-white/10 space-y-2.5">
            <div className="text-[11px] text-zinc-400">
              Launching a bug bounty for your Gno.land protocol? Start a dedicated protocol account instead:
            </div>
            <button
              type="button"
              onClick={onApplyProtocolOwner}
              className="w-full py-2.5 px-4 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/35 text-emerald-300 text-xs font-bold flex items-center justify-between transition cursor-pointer"
            >
              <span className="inline-flex items-center gap-2">
                <Building2 className="w-4 h-4 text-emerald-400 shrink-0" />
                Apply as a Protocol Owner
              </span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
