import React from 'react';

export function SignalBarsIcon({
  level,
  className = 'w-5 h-5',
}: {
  level: number;
  className?: string;
}) {
  // level 1..6 maps to 1..4 highlighted bars
  const activeBars = Math.min(4, Math.max(1, Math.ceil((level / 6) * 4)));
  const heights = [6, 10, 14, 18];
  return (
    <svg viewBox="0 0 24 22" fill="none" className={className} aria-hidden="true">
      {heights.map((h, i) => {
        const active = i < activeBars;
        return (
          <rect
            key={h}
            x={2 + i * 5.5}
            y={20 - h}
            width="3.8"
            height={h}
            rx="1.2"
            fill="currentColor"
            opacity={active ? 1 : 0.28}
          />
        );
      })}
    </svg>
  );
}

export function LondonHeroArtwork({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 560 240"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="londonSky" x1="0" y1="0" x2="560" y2="240" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1D1B58" stopOpacity="0" />
          <stop offset="35%" stopColor="#263B9E" stopOpacity="0.82" />
          <stop offset="75%" stopColor="#3B55C8" stopOpacity="0.92" />
          <stop offset="100%" stopColor="#1A1852" stopOpacity="0.96" />
        </linearGradient>
        <radialGradient id="sunGlow" cx="0.6" cy="0.32" r="0.5">
          <stop offset="0%" stopColor="#93C5FD" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#3B82F6" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="towerGold" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FDE68A" />
          <stop offset="50%" stopColor="#D97706" />
          <stop offset="100%" stopColor="#92400E" />
        </linearGradient>
        <linearGradient id="busRed" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#EF4444" />
          <stop offset="100%" stopColor="#B91C1C" />
        </linearGradient>
        <clipPath id="flagWaveClip">
          <path d="M292 16 C355 4, 415 28, 495 10 L495 148 C425 162, 355 135, 292 152 Z" />
        </clipPath>
      </defs>

      {/* Sky & atmospheric glow */}
      <rect width="560" height="240" fill="url(#londonSky)" />
      <rect width="560" height="240" fill="url(#sunGlow)" />

      {/* Soft stylized clouds */}
      <ellipse cx="145" cy="64" rx="75" ry="22" fill="#BFDBFE" opacity="0.16" />
      <ellipse cx="220" cy="48" rx="60" ry="18" fill="#E0F2FE" opacity="0.18" />
      <ellipse cx="95" cy="95" rx="58" ry="14" fill="#C7D2FE" opacity="0.12" />

      {/* Flowing Union Jack flag behind skyline */}
      <g clipPath="url(#flagWaveClip)" opacity="0.93">
        <rect x="285" y="0" width="225" height="170" fill="#1E3A8A" />
        {/* White diagonals */}
        <path d="M285 5 L510 158 M510 5 L285 158" stroke="#FFFFFF" strokeWidth="26" />
        {/* Red diagonals */}
        <path d="M285 5 L510 158 M510 5 L285 158" stroke="#DC2626" strokeWidth="12" />
        {/* White cross */}
        <path d="M396 0 V170 M285 82 H510" stroke="#FFFFFF" strokeWidth="36" />
        {/* Red cross */}
        <path d="M396 0 V170 M285 82 H510" stroke="#DC2626" strokeWidth="20" />
        {/* Fabric shadow wave */}
        <path
          d="M285 0 Q340 24 395 10 T510 12 V170 H285 Z"
          fill="#0F172A"
          opacity="0.16"
        />
      </g>

      {/* Distant Westminster Palace silhouette */}
      <g fill="#312E81" opacity="0.9">
        <rect x="65" y="154" width="165" height="86" />
        <polygon points="88,154 96,112 104,154" />
        <polygon points="122,154 128,125 134,154" />
        <polygon points="158,154 167,108 176,154" />
        <polygon points="196,154 202,130 208,154" />
        {/* Lit warm palace windows */}
        {[78, 94, 110, 126, 142, 158, 174, 190, 206].map((wx) => (
          <g key={wx}>
            <rect x={wx} y="168" width="6" height="11" rx="3" fill="#FDE68A" opacity="0.7" />
            <rect x={wx} y="186" width="6" height="11" rx="3" fill="#FBBF24" opacity="0.55" />
          </g>
        ))}
      </g>

      {/* Elizabeth Tower (Big Ben) */}
      <g>
        {/* Spire */}
        <polygon points="264,12 252,58 276,58" fill="#475569" />
        <polygon points="264,12 264,58 276,58" fill="#334155" />
        <circle cx="264" cy="11" r="2.5" fill="#FDE047" />
        {/* Belfry */}
        <rect x="249" y="58" width="30" height="16" fill="#B45309" />
        <rect x="253" y="61" width="5" height="10" rx="2" fill="#FEF08A" />
        <rect x="261.5" y="61" width="5" height="10" rx="2" fill="#FEF08A" />
        <rect x="270" y="61" width="5" height="10" rx="2" fill="#FEF08A" />
        {/* Clock housing */}
        <rect x="242" y="74" width="44" height="44" rx="2" fill="url(#towerGold)" stroke="#FEF3C7" strokeWidth="1" />
        {/* Clock face */}
        <circle cx="264" cy="96" r="15" fill="#FEFCE8" stroke="#78350F" strokeWidth="2.5" />
        <circle cx="264" cy="96" r="11.5" fill="none" stroke="#B45309" strokeWidth="0.8" strokeDasharray="2 2.5" />
        {/* Hands */}
        <line x1="264" y1="96" x2="264" y2="87" stroke="#0F172A" strokeWidth="2.2" strokeLinecap="round" />
        <line x1="264" y1="96" x2="271" y2="96" stroke="#0F172A" strokeWidth="1.8" strokeLinecap="round" />
        <circle cx="264" cy="96" r="2" fill="#0F172A" />
        {/* Shaft */}
        <rect x="245" y="118" width="38" height="122" fill="url(#towerGold)" />
        {/* Vertical gothic ribs */}
        {[251, 258, 265, 272, 278].map((rx) => (
          <line key={rx} x1={rx} y1="120" x2={rx} y2="240" stroke="#78350F" strokeWidth="1.2" opacity="0.55" />
        ))}
        {/* Illuminated vertical lancets */}
        {[130, 152, 174, 196].map((ry) => (
          <g key={ry}>
            <rect x="252" y={ry} width="5" height="14" rx="2" fill="#FEF08A" opacity="0.7" />
            <rect x="261.5" y={ry} width="5" height="14" rx="2" fill="#FEF08A" opacity="0.8" />
            <rect x="271" y={ry} width="5" height="14" rx="2" fill="#FEF08A" opacity="0.7" />
          </g>
        ))}
      </g>

      {/* River Thames / Street foreground band */}
      <rect x="0" y="218" width="560" height="22" fill="#0F172A" opacity="0.75" />

      {/* Iconic Red London Double-Decker Bus */}
      <g transform="translate(320, 134)">
        {/* Drop shadow */}
        <ellipse cx="64" cy="98" rx="66" ry="7" fill="#020617" opacity="0.55" />
        {/* Bus Body */}
        <rect x="4" y="6" width="122" height="86" rx="12" fill="url(#busRed)" stroke="#FCA5A5" strokeWidth="1.2" />
        {/* Destination display */}
        <rect x="26" y="12" width="76" height="11" rx="3" fill="#0F172A" />
        <text x="64" y="20" textAnchor="middle" fill="#FDE047" fontSize="7.5" fontWeight="700" fontFamily="monospace">
          FLUENT • A1–C2
        </text>
        {/* Upper deck windows */}
        {[12, 34, 56, 78, 100].map((wx) => (
          <rect key={wx} x={wx} y="27" width="18" height="20" rx="3" fill="#DBEAFE" opacity="0.9" />
        ))}
        {/* White center stripe */}
        <rect x="4" y="51" width="122" height="6" fill="#FEF2F2" opacity="0.92" />
        {/* Lower deck windows */}
        {[12, 36, 60, 84].map((wx) => (
          <rect key={wx} x={wx} y="61" width="20" height="18" rx="3" fill="#BAE6FD" opacity="0.88" />
        ))}
        {/* Entry door */}
        <rect x="108" y="60" width="14" height="28" rx="2" fill="#1E293B" />
        {/* Headlights */}
        <circle cx="14" cy="84" r="3.5" fill="#FEF08A" />
        <circle cx="114" cy="84" r="3.5" fill="#FEF08A" />
        {/* Wheels */}
        <circle cx="30" cy="92" r="10" fill="#0F172A" stroke="#CBD5E1" strokeWidth="2.5" />
        <circle cx="30" cy="92" r="4" fill="#94A3B8" />
        <circle cx="98" cy="92" r="10" fill="#0F172A" stroke="#CBD5E1" strokeWidth="2.5" />
        <circle cx="98" cy="92" r="4" fill="#94A3B8" />
      </g>

      {/* Subtle sparkle stars */}
      <circle cx="185" cy="28" r="2" fill="#FEF08A" opacity="0.85" />
      <circle cx="308" cy="40" r="1.8" fill="#FFFFFF" opacity="0.8" />
      <circle cx="115" cy="45" r="1.5" fill="#93C5FD" opacity="0.8" />
    </svg>
  );
}

export function LevelSpotlightArtwork({
  cefr,
  className = '',
}: {
  cefr: string;
  className?: string;
}) {
  const themes: Record<
    string,
    { skyA: string; skyB: string; accent: string; badge: string; landmark: 'liberty' | 'london' | 'travel' | 'business' | 'oxford' | 'global' }
  > = {
    A1: { skyA: '#0EA5E9', skyB: '#1E3A8A', accent: '#34D399', badge: 'START HERE • A1', landmark: 'liberty' },
    A2: { skyA: '#06B6D4', skyB: '#1D4ED8', accent: '#38BDF8', badge: 'DAILY LIFE • A2', landmark: 'london' },
    B1: { skyA: '#2563EB', skyB: '#312E81', accent: '#60A5FA', badge: 'REAL WORLD • B1', landmark: 'travel' },
    B2: { skyA: '#6D28D9', skyB: '#1E1B4B', accent: '#A78BFA', badge: 'FLUENCY • B2', landmark: 'business' },
    C1: { skyA: '#A21CAF', skyB: '#3B0764', accent: '#F472B6', badge: 'MASTERY • C1', landmark: 'oxford' },
    C2: { skyA: '#BE123C', skyB: '#3B0A2A', accent: '#FB7185', badge: 'EXECUTIVE • C2', landmark: 'global' },
  };
  const t = themes[cefr] || themes.A1;

  return (
    <svg viewBox="0 0 360 220" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`spotBg-${cefr}`} x1="0" y1="0" x2="360" y2="220" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={t.skyA} />
          <stop offset="100%" stopColor={t.skyB} />
        </linearGradient>
      </defs>
      <rect width="360" height="220" fill={`url(#spotBg-${cefr})`} />

      {/* Warm sun / atmospheric light */}
      <circle cx="290" cy="48" r="56" fill="#FFFFFF" opacity="0.16" />
      <circle cx="290" cy="48" r="28" fill="#FEF08A" opacity="0.32" />

      {/* Soft horizon clouds */}
      <ellipse cx="78" cy="54" rx="52" ry="15" fill="#FFFFFF" opacity="0.22" />
      <ellipse cx="215" cy="70" rx="64" ry="16" fill="#FFFFFF" opacity="0.14" />

      {/* City skyline silhouette in background */}
      <g fill="#0F172A" opacity="0.28">
        <rect x="0" y="138" width="38" height="82" />
        <rect x="44" y="118" width="32" height="102" />
        <rect x="82" y="148" width="44" height="72" />
        <rect x="235" y="128" width="34" height="92" />
        <rect x="276" y="106" width="40" height="114" />
        <rect x="322" y="134" width="38" height="86" />
      </g>

      {/* Right-side landmark (Statue of Liberty / Skyline / Globe) */}
      {t.landmark === 'liberty' && (
        <g transform="translate(242, 34)">
          {/* Torch & arm */}
          <path d="M52 24 L42 66" stroke="#5EEAD4" strokeWidth="7" strokeLinecap="round" />
          <circle cx="54" cy="18" r="7" fill="#FDE047" />
          {/* Crown */}
          <path d="M22 60 L34 48 L46 60" stroke="#99F6E4" strokeWidth="3" fill="#2DD4BF" />
          <line x1="34" y1="48" x2="34" y2="36" stroke="#CCFBF1" strokeWidth="2" />
          <line x1="26" y1="53" x2="18" y2="44" stroke="#CCFBF1" strokeWidth="2" />
          <line x1="42" y1="53" x2="50" y2="44" stroke="#CCFBF1" strokeWidth="2" />
          {/* Head & robe */}
          <circle cx="34" cy="64" r="9" fill="#5EEAD4" />
          <path d="M18 76 Q34 70 50 76 L58 186 H10 Z" fill="#14B8A6" />
          <path d="M24 84 L18 186 M36 82 L38 186 M46 86 L50 186" stroke="#99F6E4" strokeWidth="1.5" opacity="0.5" />
        </g>
      )}

      {t.landmark !== 'liberty' && (
        <g transform="translate(232, 46)">
          <circle cx="58" cy="66" r="46" fill="#FFFFFF" opacity="0.16" stroke={t.accent} strokeWidth="2" />
          <ellipse cx="58" cy="66" rx="22" ry="46" stroke="#FFFFFF" strokeWidth="1.5" opacity="0.45" />
          <line x1="12" y1="66" x2="104" y2="66" stroke="#FFFFFF" strokeWidth="1.5" opacity="0.45" />
          <line x1="20" y1="42" x2="96" y2="42" stroke="#FFFFFF" strokeWidth="1.2" opacity="0.35" />
          <line x1="20" y1="90" x2="96" y2="90" stroke="#FFFFFF" strokeWidth="1.2" opacity="0.35" />
          <circle cx="58" cy="66" r="8" fill={t.accent} />
        </g>
      )}

      {/* Stylized modern student with headphones (left-center focal) */}
      <g transform="translate(36, 46)">
        {/* Warm shoulder & denim jacket */}
        <path d="M18 174 C22 128, 48 112, 84 112 C120 112, 146 128, 150 174 Z" fill="#1D4ED8" />
        <path d="M56 114 L84 152 L112 114" fill="#F8FAFC" />
        <path d="M36 124 L56 174 M132 124 L112 174" stroke="#60A5FA" strokeWidth="2" opacity="0.5" />
        {/* Hair backdrop */}
        <path d="M40 72 C36 28, 130 22, 128 74 C132 104, 122 120, 114 126 H52 C42 118, 36 100, 40 72 Z" fill="#3B1D0F" />
        {/* Neck & face */}
        <rect x="74" y="96" width="20" height="22" rx="8" fill="#F2B893" />
        <circle cx="84" cy="70" r="30" fill="#F6C3A0" />
        {/* Smile & eyes */}
        <circle cx="74" cy="67" r="3" fill="#1E293B" />
        <circle cx="96" cy="67" r="3" fill="#1E293B" />
        <path d="M74 80 Q85 90 96 80" stroke="#9A3412" strokeWidth="2.8" strokeLinecap="round" fill="none" />
        {/* Hair bangs */}
        <path d="M54 64 C58 38, 108 36, 114 62 C98 52, 74 52, 54 64 Z" fill="#4A2512" />
        {/* Crisp White Studio Headphones */}
        <path d="M48 68 C48 32, 120 32, 120 68" stroke="#F8FAFC" strokeWidth="7" strokeLinecap="round" fill="none" />
        <rect x="42" y="58" width="14" height="28" rx="7" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.5" />
        <rect x="112" y="58" width="14" height="28" rx="7" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.5" />
        {/* Floating sound wave arcs */}
        <path d="M138 56 Q146 66 138 76" stroke="#FDE047" strokeWidth="2.5" strokeLinecap="round" fill="none" />
        <path d="M146 49 Q158 66 146 83" stroke="#34D399" strokeWidth="2.5" strokeLinecap="round" fill="none" opacity="0.85" />
      </g>

      {/* Bottom subtle vignette */}
      <rect y="170" width="360" height="50" fill="#0F172A" opacity="0.28" />
    </svg>
  );
}

export function LessonThumbnailArt({
  index,
  cefr,
  title,
  className = '',
}: {
  index: number;
  cefr: string;
  title: string;
  className?: string;
}) {
  const variant = index % 6;
  const lower = title.toLowerCase();

  // Pick visual theme smartly by lesson keyword or index
  const mode =
    lower.includes('alphabet') || lower.includes('spell') || lower.includes('sound')
      ? 'abc'
      : lower.includes('number') || lower.includes('count') || lower.includes('price')
        ? 'numbers'
        : lower.includes('countr') || lower.includes('national') || lower.includes('travel') || lower.includes('world')
          ? 'flags'
          : lower.includes('family') || lower.includes('friend') || lower.includes('people')
            ? 'family'
            : lower.includes('routine') || lower.includes('time') || lower.includes('daily') || lower.includes('schedule')
              ? 'routine'
              : (['greetings', 'abc', 'numbers', 'flags', 'family', 'routine'] as const)[variant];

  if (mode === 'abc') {
    return (
      <svg viewBox="0 0 220 120" fill="none" className={className} aria-hidden="true">
        <defs>
          <linearGradient id={`abcBg-${index}`} x1="0" y1="0" x2="220" y2="120" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#92400E" />
            <stop offset="100%" stopColor="#451A03" />
          </linearGradient>
        </defs>
        <rect width="220" height="120" fill={`url(#abcBg-${index})`} />
        <rect x="14" y="14" width="192" height="92" rx="10" fill="#B45309" opacity="0.35" />
        {/* Colorful 3D letter blocks */}
        <g transform="translate(22, 26) rotate(-7)">
          <rect width="50" height="58" rx="10" fill="#FACC15" />
          <text x="25" y="42" textAnchor="middle" fill="#78350F" fontSize="34" fontWeight="900" fontFamily="sans-serif">A</text>
        </g>
        <g transform="translate(84, 30) rotate(4)">
          <rect width="50" height="58" rx="10" fill="#FB7185" />
          <text x="25" y="42" textAnchor="middle" fill="#FFFFFF" fontSize="34" fontWeight="900" fontFamily="sans-serif">B</text>
        </g>
        <g transform="translate(148, 22) rotate(8)">
          <rect width="50" height="58" rx="10" fill="#38BDF8" />
          <text x="25" y="42" textAnchor="middle" fill="#0C4A6E" fontSize="34" fontWeight="900" fontFamily="sans-serif">C</text>
        </g>
      </svg>
    );
  }

  if (mode === 'numbers') {
    return (
      <svg viewBox="0 0 220 120" fill="none" className={className} aria-hidden="true">
        <rect width="220" height="120" fill="#F1F5F9" />
        <circle cx="40" cy="24" r="36" fill="#E0F2FE" />
        <circle cx="190" cy="96" r="44" fill="#FEF3C7" />
        <text x="48" y="84" fill="#10B981" fontSize="58" fontWeight="900" fontFamily="sans-serif" transform="rotate(-8 48 84)">1</text>
        <text x="95" y="88" fill="#F59E0B" fontSize="58" fontWeight="900" fontFamily="sans-serif" transform="rotate(4 95 88)">2</text>
        <text x="148" y="82" fill="#EC4899" fontSize="58" fontWeight="900" fontFamily="sans-serif" transform="rotate(-5 148 82)">3</text>
      </svg>
    );
  }

  if (mode === 'flags') {
    return (
      <svg viewBox="0 0 220 120" fill="none" className={className} aria-hidden="true">
        <defs>
          <linearGradient id={`flagBg-${index}`} x1="0" y1="0" x2="220" y2="120" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#1E3A8A" />
            <stop offset="100%" stopColor="#0F172A" />
          </linearGradient>
        </defs>
        <rect width="220" height="120" fill={`url(#flagBg-${index})`} />
        {/* Subtle bokeh lights */}
        <circle cx="32" cy="94" r="16" fill="#FDE047" opacity="0.22" />
        <circle cx="188" cy="28" r="20" fill="#38BDF8" opacity="0.22" />
        {/* US mini flag */}
        <g transform="translate(22, 22) rotate(-7)">
          <rect width="78" height="52" rx="5" fill="#FFFFFF" />
          {[0, 10, 20, 30, 40].map((y) => (
            <rect key={y} x="0" y={y} width="78" height="5" fill="#DC2626" />
          ))}
          <rect width="36" height="27" fill="#1D4ED8" />
          <circle cx="10" cy="9" r="2" fill="#FFFFFF" />
          <circle cx="20" cy="9" r="2" fill="#FFFFFF" />
          <circle cx="28" cy="9" r="2" fill="#FFFFFF" />
          <circle cx="15" cy="18" r="2" fill="#FFFFFF" />
          <circle cx="25" cy="18" r="2" fill="#FFFFFF" />
        </g>
        {/* UK mini flag */}
        <g transform="translate(116, 30) rotate(7)">
          <rect width="78" height="52" rx="5" fill="#1E3A8A" />
          <path d="M0 0 L78 52 M78 0 L0 52" stroke="#FFFFFF" strokeWidth="9" />
          <path d="M0 0 L78 52 M78 0 L0 52" stroke="#DC2626" strokeWidth="4" />
          <path d="M39 0 V52 M0 26 H78" stroke="#FFFFFF" strokeWidth="14" />
          <path d="M39 0 V52 M0 26 H78" stroke="#DC2626" strokeWidth="8" />
        </g>
      </svg>
    );
  }

  if (mode === 'family') {
    return (
      <svg viewBox="0 0 220 120" fill="none" className={className} aria-hidden="true">
        <defs>
          <linearGradient id={`famBg-${index}`} x1="0" y1="0" x2="220" y2="120" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#15803D" />
            <stop offset="100%" stopColor="#064E3B" />
          </linearGradient>
        </defs>
        <rect width="220" height="120" fill={`url(#famBg-${index})`} />
        <circle cx="110" cy="18" r="52" fill="#FDE047" opacity="0.24" />
        {/* 3 friendly stylized portraits */}
        <g transform="translate(26, 26)">
          <circle cx="32" cy="30" r="16" fill="#F6C3A0" />
          <path d="M12 86 C14 58, 50 58, 52 86 Z" fill="#3B82F6" />
          <circle cx="84" cy="24" r="17" fill="#E9AE87" />
          <path d="M62 86 C64 54, 104 54, 106 86 Z" fill="#F59E0B" />
          <circle cx="136" cy="34" r="15" fill="#F8CFB2" />
          <path d="M118 86 C120 62, 152 62, 154 86 Z" fill="#EC4899" />
          {/* Little heart badge */}
          <path d="M84 52 C80 46 72 48 72 54 C72 60 84 67 84 67 C84 67 96 60 96 54 C96 48 88 46 84 52 Z" fill="#F43F5E" />
        </g>
      </svg>
    );
  }

  if (mode === 'routine') {
    return (
      <svg viewBox="0 0 220 120" fill="none" className={className} aria-hidden="true">
        <rect width="220" height="120" fill="#78350F" />
        <rect width="220" height="120" fill="#F59E0B" opacity="0.22" />
        {/* Alarm clock */}
        <g transform="translate(22, 24)">
          <circle cx="34" cy="40" r="28" fill="#FEFCE8" stroke="#1E293B" strokeWidth="5" />
          <circle cx="14" cy="14" r="9" fill="#CBD5E1" />
          <circle cx="54" cy="14" r="9" fill="#CBD5E1" />
          <line x1="34" y1="40" x2="34" y2="23" stroke="#0F172A" strokeWidth="3.2" strokeLinecap="round" />
          <line x1="34" y1="40" x2="46" y2="44" stroke="#DC2626" strokeWidth="2.8" strokeLinecap="round" />
          <circle cx="34" cy="40" r="3" fill="#0F172A" />
        </g>
        {/* Routine notebook */}
        <g transform="translate(106, 16) rotate(4)">
          <rect width="92" height="88" rx="8" fill="#FFFBEB" />
          <text x="12" y="24" fill="#0F172A" fontSize="10" fontWeight="800" fontFamily="sans-serif">My Routine</text>
          <line x1="12" y1="36" x2="78" y2="36" stroke="#CBD5E1" strokeWidth="3" strokeLinecap="round" />
          <line x1="12" y1="50" x2="70" y2="50" stroke="#10B981" strokeWidth="3" strokeLinecap="round" />
          <line x1="12" y1="64" x2="76" y2="64" stroke="#CBD5E1" strokeWidth="3" strokeLinecap="round" />
          <line x1="12" y1="76" x2="58" y2="76" stroke="#8B5CF6" strokeWidth="3" strokeLinecap="round" />
        </g>
      </svg>
    );
  }

  // Default: Greetings / Conversation scene
  return (
    <svg viewBox="0 0 220 120" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`greetBg-${index}`} x1="0" y1="0" x2="220" y2="120" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#312E81" />
          <stop offset="100%" stopColor="#0F766E" />
        </linearGradient>
      </defs>
      <rect width="220" height="120" fill={`url(#greetBg-${index})`} />
      {/* Speech bubbles */}
      <rect x="18" y="16" width="88" height="32" rx="12" fill="#FFFFFF" />
      <text x="62" y="36" textAnchor="middle" fill="#1E1B4B" fontSize="13" fontWeight="800" fontFamily="sans-serif">
        Hello! 👋
      </text>
      <rect x="108" y="54" width="96" height="32" rx="12" fill="#FDE047" />
      <text x="156" y="74" textAnchor="middle" fill="#1E1B4B" fontSize="12" fontWeight="800" fontFamily="sans-serif">
        Nice to meet!
      </text>
      <text x="20" y="106" fill="#A5F3FC" fontSize="10" fontWeight="700" fontFamily="monospace">
        {cefr} • IMMERSION
      </text>
    </svg>
  );
}
