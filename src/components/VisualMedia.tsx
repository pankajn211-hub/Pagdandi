import { useState } from 'react';
import { Compass, Mountain, Sparkles, Sun, Trees } from 'lucide-react';

interface VisualMediaProps {
  src?: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
  variant?: 'landscape' | 'avatar';
}

const SVG_THEMES: Record<
  string,
  { bg: string; stroke: string; accent: string; label: string; kind: 'desert' | 'ghats' | 'pine' | 'stars' | 'avatar' }
> = {
  'svg://rajasthan-aravalli': {
    bg: 'from-[#F5EDE2] via-[#E8D5BD] to-[#D9B891]',
    stroke: '#8A4F24',
    accent: '#C86D2D',
    label: 'Bundi & Aravalli Hills',
    kind: 'desert',
  },
  'svg://kerala-ghats': {
    bg: 'from-[#E4EFE8] via-[#C6DFCF] to-[#98C1A8]',
    stroke: '#1B4332',
    accent: '#2D6A4F',
    label: 'Wayanad & Western Ghats',
    kind: 'ghats',
  },
  'svg://northeast-ziro': {
    bg: 'from-[#E6ECE7] via-[#CBD9CF] to-[#A6BEB0]',
    stroke: '#132A1E',
    accent: '#40916C',
    label: 'Ziro Valley & Eastern Ranges',
    kind: 'pine',
  },
  'svg://exp-spiti-stars': {
    bg: 'from-[#0F1F1C] via-[#17302B] to-[#23473F]',
    stroke: '#94B8A7',
    accent: '#E9C46A',
    label: 'Spiti Bortle-1 Night Sky',
    kind: 'stars',
  },
  'svg://exp-jibhi-village': {
    bg: 'from-[#EDF1EA] via-[#D8E2D2] to-[#BCCBB3]',
    stroke: '#1B4332',
    accent: '#C86D2D',
    label: 'Jibhi Kath-Kuni Hamlets',
    kind: 'pine',
  },
  'svg://exp-tehri-ridge': {
    bg: 'from-[#EBF0EC] via-[#D4E0D7] to-[#B2C6B8]',
    stroke: '#132A1E',
    accent: '#2D6A4F',
    label: 'Tehri Ridge & Garhwal',
    kind: 'ghats',
  },
  'svg://exp-custom-trail': {
    bg: 'from-[#EEF2EC] via-[#DAE3D6] to-[#BFCDB9]',
    stroke: '#1B4332',
    accent: '#C86D2D',
    label: 'Local Experience',
    kind: 'pine',
  },
};

export function VisualMedia({
  src,
  alt,
  className = 'w-full h-full object-cover',
  fallbackLabel,
  variant = 'landscape',
}: VisualMediaProps) {
  const [failed, setFailed] = useState(false);

  if (src && src.startsWith('svg://avatar-')) {
    const initials = alt
      .replace(/\(Demo Host\)/i, '')
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((s) => s[0]?.toUpperCase() || '')
      .join('');
    return (
      <div
        aria-label={alt}
        className={`${className} flex items-center justify-center bg-gradient-to-br from-[#1B4332] to-[#2D6A4F] text-[#F9FAF8] font-display font-semibold tracking-tight select-none`}
      >
        <span className="text-lg sm:text-xl">{initials || 'PH'}</span>
      </div>
    );
  }

  if (src && src.startsWith('svg://') && SVG_THEMES[src]) {
    const theme = SVG_THEMES[src];
    const isDark = theme.kind === 'stars';
    return (
      <div
        aria-label={alt}
        className={`${className} relative overflow-hidden bg-gradient-to-br ${theme.bg} flex flex-col justify-between p-5`}
      >
        <svg
          viewBox="0 0 400 260"
          className="absolute inset-0 w-full h-full opacity-45 pointer-events-none"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {theme.kind === 'stars' ? (
            <>
              <circle cx="65" cy="48" r="2" fill={theme.accent} />
              <circle cx="145" cy="36" r="1.5" fill="#fff" />
              <circle cx="240" cy="62" r="2.2" fill={theme.accent} />
              <circle cx="320" cy="40" r="1.8" fill="#fff" />
              <circle cx="195" cy="95" r="1.4" fill="#fff" />
              <path d="M0 210 L90 140 L170 175 L270 115 L400 185 L400 260 L0 260 Z" fill={theme.stroke} opacity="0.35" />
            </>
          ) : (
            <>
              <path
                d="M0 195 Q 95 140, 190 175 T 400 155 L 400 260 L 0 260 Z"
                fill={theme.stroke}
                opacity="0.16"
              />
              <path
                d="M0 220 Q 120 175, 240 205 T 400 190 L 400 260 L 0 260 Z"
                fill={theme.stroke}
                opacity="0.22"
              />
              <circle cx="325" cy="58" r="26" fill={theme.accent} opacity="0.22" />
            </>
          )}
        </svg>
        <div className={`relative z-10 ${isDark ? 'text-white/80' : 'text-[#132A1E]/75'}`}>
          {theme.kind === 'stars' ? (
            <Sparkles className="w-5 h-5" />
          ) : theme.kind === 'desert' ? (
            <Sun className="w-5 h-5" />
          ) : (
            <Trees className="w-5 h-5" />
          )}
        </div>
        <div className="relative z-10">
          <p className={`text-xs font-medium tracking-wide ${isDark ? 'text-white/85' : 'text-[#132A1E]/85'}`}>
            {fallbackLabel || theme.label}
          </p>
        </div>
      </div>
    );
  }

  if (!src || failed) {
    if (variant === 'avatar') {
      const initials = alt
        .replace(/\(Demo Host\)/i, '')
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((s) => s[0]?.toUpperCase() || '')
        .join('');
      return (
        <div
          aria-label={alt}
          className={`${className} flex items-center justify-center bg-[#1B4332] text-white font-display font-semibold`}
        >
          <span>{initials || 'U'}</span>
        </div>
      );
    }

    return (
      <div
        aria-label={alt}
        className={`${className} flex flex-col items-center justify-center gap-2 bg-[#F1F3EF] text-[#4A5D52] p-4`}
      >
        {fallbackLabel ? <Mountain className="w-6 h-6 text-[#2D6A4F]" /> : <Compass className="w-6 h-6 text-[#2D6A4F]" />}
        <span className="text-xs font-medium text-center">{fallbackLabel || alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
