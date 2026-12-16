import React from 'react'

export const BANNER_THEMES = [
  { id: 'orange', label: 'Neon Orange', gradient: 'from-[#FF5432] via-[#FF3B1F] to-[#C81E12]' },
  { id: 'purple', label: 'Electric Purple', gradient: 'from-[#9B6BFF] via-[#7C3AED] to-[#4C1D95]' },
  { id: 'metallic', label: 'Obsidian', gradient: 'from-[#27272A] via-[#141417] to-[#09090B]' },
  { id: 'emerald', label: 'Emerald', gradient: 'from-[#10B981] via-[#059669] to-[#064E3B]' },
  { id: 'ocean', label: 'Cobalt', gradient: 'from-[#38BDF8] via-[#2563EB] to-[#1E3A8A]' },
  { id: 'rose', label: 'Crimson', gradient: 'from-[#FB7185] via-[#E11D48] to-[#881337]' },
  { id: 'gold', label: 'Solar Gold', gradient: 'from-[#FACC15] via-[#EA580C] to-[#7C2D12]' },
  { id: 'lime', label: 'Acid Lime', gradient: 'from-[#E8FF2A] via-[#84CC16] to-[#365314]' },
]

export function BountyCardVisual({ theme = 'orange', category = 'Protocol', logoUrl = '' }) {
  const themeObj = BANNER_THEMES.find((t) => t.id === theme) || BANNER_THEMES[0]

  if (logoUrl) {
    return (
      <div
        className={`relative w-full aspect-[16/9] rounded-[14px] overflow-hidden bg-gradient-to-br ${themeObj.gradient} flex items-center justify-center border border-white/10`}
      >
        <div
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage: 'radial-gradient(rgba(255,255,255,0.65) 1px, transparent 1px)',
            backgroundSize: '18px 18px',
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/15 to-transparent" />
        <div className="absolute top-3 left-3 z-10 px-2.5 py-0.5 rounded-full bg-black/50 backdrop-blur-md text-[10px] font-bold uppercase tracking-wider text-white border border-white/20">
          {category}
        </div>
        <div className="relative z-10 w-24 h-24 rounded-2xl overflow-hidden bg-black/80 border border-white/25 shadow-[0_14px_32px_rgba(0,0,0,0.55)] group-hover:scale-105 transition duration-300">
          <img
            src={logoUrl}
            alt="Protocol logo"
            className="w-full h-full object-cover"
          />
        </div>
      </div>
    )
  }

  if (theme !== 'orange' && theme !== 'purple' && theme !== 'metallic') {
    const accentByTheme = {
      emerald: { primary: '#A7F3D0', visor: '#10B981', badge: '#E8FF2A' },
      ocean: { primary: '#BAE6FD', visor: '#0284C7', badge: '#38BDF8' },
      rose: { primary: '#FECDD3', visor: '#E11D48', badge: '#FDE047' },
      gold: { primary: '#FEF08A', visor: '#EA580C', badge: '#FFFFFF' },
      lime: { primary: '#ECFCCB', visor: '#65A30D', badge: '#18181B' },
    }[theme] || { primary: '#FFFFFF', visor: '#27272A', badge: '#E8FF2A' }

    return (
      <div
        className={`relative w-full aspect-[16/9] rounded-[14px] overflow-hidden bg-gradient-to-br ${themeObj.gradient} flex items-center justify-center border border-white/10`}
      >
        <div
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(255,255,255,0.45) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.45) 1px, transparent 1px)',
            backgroundSize: '20px 20px',
          }}
        />
        <div className="absolute top-3 left-3 px-2.5 py-0.5 rounded-full bg-black/35 backdrop-blur-sm text-[10px] font-bold uppercase tracking-wider text-white border border-white/20">
          {category}
        </div>
        <svg
          viewBox="0 0 360 202"
          className="relative z-10 w-full h-full drop-shadow-[0_14px_20px_rgba(0,0,0,0.34)]"
          fill="none"
        >
          <circle cx="80" cy="70" r="10" stroke="#FFFFFF" strokeOpacity="0.35" strokeWidth="2" />
          <polygon points="292,122 276,108 280,132" fill={accentByTheme.badge} fillOpacity="0.85" />
          <path d="M114 202C114 162 142 144 180 144C218 144 246 162 246 202H114Z" fill="#18181B" />
          <path d="M132 202C132 174 152 158 180 158C208 158 228 174 228 202H132Z" fill="#27272A" />
          <rect x="114" y="46" width="132" height="92" rx="26" fill={accentByTheme.primary} />
          <rect x="122" y="54" width="116" height="76" rx="20" fill="#FFFFFF" fillOpacity="0.65" />
          <rect x="136" y="76" width="88" height="34" rx="17" fill="#18181B" />
          <circle cx="162" cy="93" r="6" fill={accentByTheme.visor} />
          <circle cx="198" cy="93" r="6" fill={accentByTheme.visor} />
          <circle cx="160" cy="91" r="2" fill="#FFFFFF" />
          <circle cx="196" cy="91" r="2" fill="#FFFFFF" />
          <text x="180" y="186" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="700" fontFamily="monospace" opacity="0.9">
            ESCROW // {category.toUpperCase()}
          </text>
        </svg>
      </div>
    )
  }

  if (theme === 'orange') {
    return (
      <div className="relative w-full aspect-[16/9] rounded-[14px] overflow-hidden bg-gradient-to-br from-[#FF5432] via-[#FF3B1F] to-[#C81E12] flex items-center justify-center">
        <div
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(255,255,255,0.5) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.5) 1px, transparent 1px)',
            backgroundSize: '20px 20px',
          }}
        />
        <div className="absolute top-3 left-3 px-2.5 py-0.5 rounded-full bg-black/30 backdrop-blur-sm text-[10px] font-bold uppercase tracking-wider text-white border border-white/20">
          {category}
        </div>
        <svg
          viewBox="0 0 360 202"
          className="relative z-10 w-full h-full drop-shadow-[0_14px_20px_rgba(0,0,0,0.32)]"
          fill="none"
        >
          {/* Accent geometric shards */}
          <polygon points="62,118 80,104 76,128" fill="#FDE047" />
          <polygon points="298,122 280,106 284,132" fill="#F472B6" />
          <circle cx="84" cy="64" r="5" fill="#FFFFFF" fillOpacity="0.4" />
          <circle cx="278" cy="68" r="6" fill="#FDE047" fillOpacity="0.5" />

          {/* Lower pedestal */}
          <path d="M114 202C114 162 142 144 180 144C218 144 246 162 246 202H114Z" fill="#18181B" />
          <path d="M132 202C132 174 152 158 180 158C208 158 228 174 228 202H132Z" fill="#27272A" />

          {/* Glossy 3D wide visor module */}
          <rect x="112" y="42" width="136" height="96" rx="26" fill="#FFF7F5" />
          <rect x="120" y="50" width="120" height="80" rx="20" fill="#FFE6DF" />
          <circle cx="139" cy="64" r="4.2" fill="#FF3B1F" />
          <circle cx="152" cy="64" r="4.2" fill="#FACC15" />
          <circle cx="165" cy="64" r="4.2" fill="#22C55E" />

          <rect x="134" y="80" width="40" height="30" rx="15" stroke="#18181B" strokeWidth="4.2" fill="#FFFFFF" />
          <rect x="186" y="80" width="40" height="30" rx="15" stroke="#18181B" strokeWidth="4.2" fill="#FFFFFF" />
          <path d="M174 94H186" stroke="#18181B" strokeWidth="4.2" />
          <circle cx="154" cy="95" r="5" fill="#18181B" />
          <circle cx="206" cy="95" r="5" fill="#18181B" />

          <text x="180" y="186" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="700" fontFamily="monospace" opacity="0.85">
            ESCROW // DEX
          </text>
        </svg>
      </div>
    )
  }

  if (theme === 'purple') {
    return (
      <div className="relative w-full aspect-[16/9] rounded-[14px] overflow-hidden bg-gradient-to-br from-[#9B6BFF] via-[#7C3AED] to-[#4C1D95] flex items-center justify-center">
        <div
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage: 'radial-gradient(rgba(255,255,255,0.65) 1px, transparent 1px)',
            backgroundSize: '16px 16px',
          }}
        />
        <div className="absolute top-3 left-3 px-2.5 py-0.5 rounded-full bg-black/30 backdrop-blur-sm text-[10px] font-bold uppercase tracking-wider text-white border border-white/20">
          {category}
        </div>
        <svg
          viewBox="0 0 360 202"
          className="relative z-10 w-full h-full drop-shadow-[0_14px_20px_rgba(0,0,0,0.34)]"
          fill="none"
        >
          <circle cx="78" cy="76" r="14" stroke="#E8FF2A" strokeWidth="2" strokeOpacity="0.35" />
          <circle cx="286" cy="112" r="10" stroke="#22D3EE" strokeWidth="2" strokeOpacity="0.4" />

          <path d="M116 202C116 164 144 146 180 146C216 146 244 164 244 202H116Z" fill="#0F172A" />
          <path d="M134 202C134 176 154 160 180 160C206 160 226 176 226 202H134Z" fill="#1E293B" />

          {/* Acid-lime top capsule */}
          <rect x="114" y="32" width="132" height="44" rx="22" fill="#52FF3B" />
          <rect x="124" y="39" width="112" height="12" rx="6" fill="#FFFFFF" fillOpacity="0.38" />

          {/* Electric cyan DAO core */}
          <rect x="116" y="84" width="128" height="58" rx="26" fill="#22A7FF" />
          <rect x="132" y="96" width="38" height="24" rx="10" fill="#FFFFFF" />
          <rect x="190" y="96" width="38" height="24" rx="10" fill="#FFFFFF" />
          <rect x="138" y="101" width="26" height="14" rx="6" fill="#EF4444" />
          <rect x="196" y="101" width="26" height="14" rx="6" fill="#2563EB" />
          <path d="M170 108H190" stroke="#0F172A" strokeWidth="4" />

          <text x="180" y="186" textAnchor="middle" fill="#52FF3B" fontSize="11" fontWeight="700" fontFamily="monospace">
            ESCROW // DAO
          </text>
        </svg>
      </div>
    )
  }

  return (
    <div className="relative w-full aspect-[16/9] rounded-[14px] overflow-hidden bg-gradient-to-br from-[#232329] via-[#151519] to-[#0B0B0D] flex items-center justify-center border border-white/10">
      <div
        className="absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(255,255,255,0.28) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.28) 1px, transparent 1px)',
          backgroundSize: '18px 18px',
        }}
      />
      <div className="absolute top-3 left-3 px-2.5 py-0.5 rounded-full bg-white/10 backdrop-blur-sm text-[10px] font-bold uppercase tracking-wider text-zinc-200 border border-white/15">
        {category}
      </div>
      <svg
        viewBox="0 0 360 202"
        className="relative z-10 w-full h-full drop-shadow-[0_14px_20px_rgba(0,0,0,0.6)]"
        fill="none"
      >
        <defs>
          <linearGradient id="chromeWide" x1="112" y1="50" x2="248" y2="140" gradientUnits="userSpaceOnUse">
            <stop stopColor="#F4F4F5" />
            <stop offset="0.45" stopColor="#A1A1AA" />
            <stop offset="1" stopColor="#52525B" />
          </linearGradient>
        </defs>
        <path d="M56 100H104M256 100H304" stroke="#E8FF2A" strokeWidth="1.5" strokeDasharray="4 4" strokeOpacity="0.45" />

        <path d="M114 202C114 162 142 144 180 144C218 144 246 162 246 202H114Z" fill="#B91C1C" />
        <path d="M132 202C132 174 152 158 180 158C208 158 228 174 228 202H132Z" fill="#DC2626" />

        <rect x="114" y="52" width="132" height="86" rx="22" fill="url(#chromeWide)" />
        <rect x="122" y="60" width="116" height="14" rx="7" fill="#FFFFFF" fillOpacity="0.4" />
        <circle cx="156" cy="100" r="10" fill="#18181B" />
        <circle cx="204" cy="100" r="10" fill="#18181B" />
        <circle cx="153" cy="97" r="3" fill="#FFFFFF" />
        <circle cx="201" cy="97" r="3" fill="#FFFFFF" />
        <path d="M172 106C175 113 185 113 188 106" stroke="#18181B" strokeWidth="3.8" strokeLinecap="round" />

        <rect x="246" y="84" width="10" height="24" rx="4" fill="#71717A" />
        <path d="M251 84V46" stroke="#A1A1AA" strokeWidth="3.8" strokeLinecap="round" />
        <circle cx="251" cy="44" r="5.5" fill="#E8FF2A" />

        <text x="180" y="186" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="700" fontFamily="monospace" opacity="0.9">
          ESCROW // BRIDGE
        </text>
      </svg>
    </div>
  )
}
