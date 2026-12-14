import React from 'react'

export function ParleyLogoIcon({ size = 'md' }) {
  const dim = size === 'sm' ? 'w-7 h-7 rounded-lg' : 'w-8 h-8 rounded-[10px]'
  return (
    <img
      src="/logo.png"
      alt="Parley logo"
      className={`${dim} object-cover bg-black border border-black/15 shadow-xs shrink-0`}
    />
  )
}

export function HeroFloatingBadges() {
  return (
    <>
      {/* Top-Left: Obsidian Squircle with 3D Gold Padlock */}
      <div
        className="hidden md:flex absolute top-8 left-[14%] lg:left-[18%] w-16 h-16 rounded-[18px] bg-gradient-to-b from-[#1E1E22] to-[#08080A] border border-white/15 squircle-shadow items-center justify-center animate-float-slow select-none"
        title="Escrow Vault"
      >
        <svg viewBox="0 0 48 48" className="w-10 h-10" fill="none">
          <defs>
            <linearGradient id="goldLock" x1="12" y1="20" x2="36" y2="40" gradientUnits="userSpaceOnUse">
              <stop stopColor="#FDE047" />
              <stop offset="0.55" stopColor="#F59E0B" />
              <stop offset="1" stopColor="#B45309" />
            </linearGradient>
          </defs>
          <path
            d="M17 22V16.5C17 12.6 20.1 9.5 24 9.5C27.9 9.5 31 12.6 31 16.5V22"
            stroke="#E5E7EB"
            strokeWidth="3.6"
            strokeLinecap="round"
          />
          <rect x="12" y="21" width="24" height="19" rx="5" fill="url(#goldLock)" />
          <rect x="14" y="23" width="20" height="4" rx="2" fill="white" fillOpacity="0.28" />
          <circle cx="24" cy="30" r="2.6" fill="#18181B" />
          <rect x="22.8" y="31.5" width="2.4" height="4.2" rx="1.2" fill="#18181B" />
        </svg>
      </div>

      {/* Mid-Left: Matte Black Squircle with Holographic Shield Globe */}
      <div
        className="hidden md:flex absolute top-[40%] left-[4%] lg:left-[8%] w-24 h-24 rounded-[24px] bg-gradient-to-b from-[#17171A] to-[#060607] border border-white/15 squircle-shadow items-center justify-center animate-float-delayed select-none"
        title="Commit-Reveal Cryptography"
      >
        <svg viewBox="0 0 64 64" className="w-14 h-14" fill="none">
          <defs>
            <linearGradient id="holoGlobe" x1="10" y1="10" x2="54" y2="54" gradientUnits="userSpaceOnUse">
              <stop stopColor="#FF5E7E" />
              <stop offset="0.5" stopColor="#38BDF8" />
              <stop offset="1" stopColor="#A3E635" />
            </linearGradient>
          </defs>
          <circle cx="32" cy="32" r="21" stroke="url(#holoGlobe)" strokeWidth="3.2" />
          <ellipse cx="32" cy="32" rx="10.5" ry="21" stroke="url(#holoGlobe)" strokeWidth="2.4" />
          <path d="M12 26H52M12 38H52" stroke="url(#holoGlobe)" strokeWidth="2.4" />
          <circle cx="26" cy="30" r="2.3" fill="#FFFFFF" />
          <circle cx="38" cy="30" r="2.3" fill="#FFFFFF" />
          <path d="M29 35C30 37 34 37 35 35" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      </div>

      {/* Bottom-Left: Frosted Silver Squircle with 3D SHA-256 Hash Block */}
      <div
        className="hidden lg:flex absolute bottom-8 left-[15%] w-24 h-24 rounded-[24px] bg-gradient-to-br from-[#F3F4F6] via-[#E5E7EB] to-[#D1D5DB] border border-white/80 squircle-shadow items-center justify-center animate-float-alt select-none"
        title="SHA-256 Proof"
      >
        <svg viewBox="0 0 64 64" className="w-15 h-15" fill="none">
          <rect x="14" y="16" width="22" height="22" rx="6" fill="#FFFFFF" stroke="#D1D5DB" strokeWidth="1.5" />
          <rect x="28" y="26" width="22" height="22" rx="6" fill="#18181B" />
          <text x="25" y="31" textAnchor="middle" fill="#111827" fontSize="12" fontWeight="800" fontFamily="monospace">#</text>
          <text x="39" y="41" textAnchor="middle" fill="#E8FF2A" fontSize="10" fontWeight="700" fontFamily="monospace">256</text>
        </svg>
      </div>

      {/* Top-Right: Electric Purple Squircle with 3D Judge Arbitration Badge */}
      <div
        className="hidden md:flex absolute top-14 right-[10%] lg:right-[15%] w-20 h-20 rounded-[22px] bg-gradient-to-br from-[#A78BFA] via-[#8B5CF6] to-[#6D28D9] border border-white/30 squircle-shadow-purple items-center justify-center animate-float-delayed select-none"
        title="2-of-3 Judge Arbitration"
      >
        <svg viewBox="0 0 56 56" className="w-12 h-12" fill="none">
          <rect x="14" y="36" width="28" height="6" rx="3" fill="#1E1B4B" />
          <rect x="17" y="37" width="22" height="2" rx="1" fill="#A78BFA" fillOpacity="0.6" />
          <g transform="rotate(-28 28 24)">
            <rect x="16" y="15" width="22" height="11" rx="4" fill="#FFFFFF" />
            <rect x="18" y="17" width="18" height="3" rx="1.5" fill="#DDD6FE" />
            <rect x="25" y="26" width="5" height="14" rx="2.5" fill="#FDE047" />
          </g>
        </svg>
      </div>

      {/* Bottom-Right: Vibrant Acid-Lime Squircle with 3D Bug Hunter Shield */}
      <div
        className="hidden md:flex absolute bottom-6 right-[6%] lg:right-[11%] w-28 h-28 rounded-[28px] bg-gradient-to-br from-[#F0FF4B] via-[#E4FF1A] to-[#C6EB00] border border-white/60 squircle-shadow-lime items-center justify-center animate-float-slow select-none"
        title="Verified Bug Hunter Payouts"
      >
        <svg viewBox="0 0 72 72" className="w-18 h-18" fill="none">
          <path
            d="M36 11L56 19V35C56 47.5 47.4 57.6 36 61C24.6 57.6 16 47.5 16 35V19L36 11Z"
            fill="#141417"
          />
          <path
            d="M36 16L51 22V35C51 44.5 44.6 52.3 36 55.2C27.4 52.3 21 44.5 21 35V22L36 16Z"
            fill="#27272A"
          />
          <circle cx="30" cy="34" r="3" fill="#E8FF2A" />
          <circle cx="42" cy="34" r="3" fill="#E8FF2A" />
          <path d="M31.5 41C33.2 43.2 38.8 43.2 40.5 41" stroke="#E8FF2A" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M27 25L31 28M45 25L41 28" stroke="#A3E635" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      </div>
    </>
  )
}
