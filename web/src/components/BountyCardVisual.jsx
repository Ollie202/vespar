import React from 'react'

export function BountyCardVisual({ theme = 'orange', category = 'Protocol' }) {
  if (theme === 'orange') {
    return (
      <div className="relative w-full aspect-[4/4.15] rounded-[16px] overflow-hidden bg-gradient-to-b from-[#FF5432] via-[#FF3B1F] to-[#D92616] flex items-center justify-center">
        {/* Subtle technical grid */}
        <div
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(255,255,255,0.5) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.5) 1px, transparent 1px)',
            backgroundSize: '22px 22px',
          }}
        />
        {/* Floating geometric accents */}
        <div className="absolute top-4 left-4 px-2.5 py-1 rounded-full bg-black/25 backdrop-blur-sm text-[10px] font-semibold uppercase tracking-wider text-white/95 border border-white/20">
          {category}
        </div>
        <svg viewBox="0 0 220 220" className="relative z-10 w-44 h-44 drop-shadow-[0_18px_24px_rgba(0,0,0,0.35)]" fill="none">
          {/* Dark hoodie-like pedestal matching reference silhouette */}
          <path d="M44 210C44 166 74 146 110 146C146 146 176 166 176 210H44Z" fill="#18181B" />
          <path d="M62 210C62 178 83 162 110 162C137 162 158 178 158 210H62Z" fill="#27272A" />
          {/* Glossy 3D terminal head */}
          <rect x="44" y="54" width="132" height="92" rx="28" fill="#FFF7F5" />
          <rect x="52" y="62" width="116" height="76" rx="22" fill="#FFE6DF" />
          {/* Top status dots */}
          <circle cx="72" cy="75" r="4.5" fill="#FF3B1F" />
          <circle cx="86" cy="75" r="4.5" fill="#FACC15" />
          <circle cx="100" cy="75" r="4.5" fill="#22C55E" />
          {/* Stylized swap / visor glasses */}
          <rect x="66" y="90" width="38" height="28" rx="14" stroke="#18181B" strokeWidth="4.5" fill="#FFFFFF" />
          <rect x="116" y="90" width="38" height="28" rx="14" stroke="#18181B" strokeWidth="4.5" fill="#FFFFFF" />
          <path d="M104 103H116" stroke="#18181B" strokeWidth="4.5" />
          <circle cx="85" cy="104" r="5" fill="#18181B" />
          <circle cx="135" cy="104" r="5" fill="#18181B" />
          {/* Accent triangles */}
          <polygon points="32,124 44,116 42,134" fill="#FDE047" />
          <polygon points="188,128 174,118 176,138" fill="#F472B6" />
          <text x="110" y="192" textAnchor="middle" fill="#FFFFFF" fontSize="12" fontWeight="700" fontFamily="monospace" opacity="0.85">
            ESCROW // DEX
          </text>
        </svg>
      </div>
    )
  }

  if (theme === 'purple') {
    return (
      <div className="relative w-full aspect-[4/4.15] rounded-[16px] overflow-hidden bg-gradient-to-b from-[#9B6BFF] via-[#7C3AED] to-[#5B21B6] flex items-center justify-center">
        <div
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage: 'radial-gradient(rgba(255,255,255,0.65) 1px, transparent 1px)',
            backgroundSize: '18px 18px',
          }}
        />
        <div className="absolute top-4 left-4 px-2.5 py-1 rounded-full bg-black/25 backdrop-blur-sm text-[10px] font-semibold uppercase tracking-wider text-white/95 border border-white/20">
          {category}
        </div>
        <svg viewBox="0 0 220 220" className="relative z-10 w-44 h-44 drop-shadow-[0_18px_24px_rgba(0,0,0,0.35)]" fill="none">
          {/* Base pedestal */}
          <path d="M46 210C46 168 75 148 110 148C145 148 174 168 174 210H46Z" fill="#0F172A" />
          <path d="M62 210C62 178 84 162 110 162C136 162 158 178 158 210H62Z" fill="#1E293B" />
          {/* Acid-lime 3D top cap */}
          <rect x="46" y="42" width="128" height="46" rx="23" fill="#52FF3B" />
          <rect x="56" y="49" width="108" height="14" rx="7" fill="#FFFFFF" fillOpacity="0.35" />
          {/* Electric cyan DAO core */}
          <rect x="48" y="94" width="124" height="58" rx="26" fill="#22A7FF" />
          <rect x="64" y="106" width="38" height="24" rx="10" fill="#FFFFFF" />
          <rect x="118" y="106" width="38" height="24" rx="10" fill="#FFFFFF" />
          <rect x="70" y="111" width="26" height="14" rx="6" fill="#EF4444" />
          <rect x="124" y="111" width="26" height="14" rx="6" fill="#2563EB" />
          <path d="M102 118H118" stroke="#0F172A" strokeWidth="4" />
          <text x="110" y="192" textAnchor="middle" fill="#52FF3B" fontSize="12" fontWeight="700" fontFamily="monospace">
            ESCROW // DAO
          </text>
        </svg>
      </div>
    )
  }

  return (
    <div className="relative w-full aspect-[4/4.15] rounded-[16px] overflow-hidden bg-gradient-to-b from-[#232329] via-[#151519] to-[#0B0B0D] flex items-center justify-center border border-white/10">
      <div
        className="absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(255,255,255,0.28) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.28) 1px, transparent 1px)',
          backgroundSize: '20px 20px',
        }}
      />
      <div className="absolute top-4 left-4 px-2.5 py-1 rounded-full bg-white/10 backdrop-blur-sm text-[10px] font-semibold uppercase tracking-wider text-zinc-200 border border-white/15">
        {category}
      </div>
      <svg viewBox="0 0 220 220" className="relative z-10 w-44 h-44 drop-shadow-[0_18px_24px_rgba(0,0,0,0.6)]" fill="none">
        <defs>
          <linearGradient id="chromeMetal" x1="48" y1="62" x2="172" y2="148" gradientUnits="userSpaceOnUse">
            <stop stopColor="#F4F4F5" />
            <stop offset="0.45" stopColor="#A1A1AA" />
            <stop offset="1" stopColor="#52525B" />
          </linearGradient>
        </defs>
        {/* Crimson pedestal matching 3rd card in reference */}
        <path d="M44 210C44 166 74 146 110 146C146 146 176 166 176 210H44Z" fill="#B91C1C" />
        <path d="M62 210C62 178 83 162 110 162C137 162 158 178 158 210H62Z" fill="#DC2626" />
        {/* Brushed metallic relayer head */}
        <rect x="46" y="64" width="128" height="84" rx="22" fill="url(#chromeMetal)" />
        <rect x="54" y="72" width="112" height="14" rx="7" fill="#FFFFFF" fillOpacity="0.4" />
        <circle cx="88" cy="112" r="10" fill="#18181B" />
        <circle cx="132" cy="112" r="10" fill="#18181B" />
        <circle cx="85" cy="109" r="3" fill="#FFFFFF" />
        <circle cx="129" cy="109" r="3" fill="#FFFFFF" />
        <path d="M102 116C105 123 115 123 118 116" stroke="#18181B" strokeWidth="4" strokeLinecap="round" />
        {/* Side antenna */}
        <rect x="174" y="96" width="10" height="24" rx="4" fill="#71717A" />
        <path d="M179 96V56" stroke="#A1A1AA" strokeWidth="4" strokeLinecap="round" />
        <circle cx="179" cy="54" r="5.5" fill="#E8FF2A" />
        <text x="110" y="192" textAnchor="middle" fill="#FFFFFF" fontSize="11.5" fontWeight="700" fontFamily="monospace" opacity="0.9">
          ESCROW // BRIDGE
        </text>
      </svg>
    </div>
  )
}
