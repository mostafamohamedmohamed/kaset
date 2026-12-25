import { useId } from 'react';
import type { ArtworkSpec } from '../types';

interface ArtworkProps {
  spec: ArtworkSpec;
  size?: number | string;
  alt?: string;
  className?: string;
}

export function Artwork({ spec, size = '100%', alt = '', className = '' }: ArtworkProps) {
  const uid = useId().replace(/:/g, '');
  const gradId = `g-${uid}`;
  const grad2Id = `g2-${uid}`;
  const clipId = `c-${uid}`;
  const { style, bg, primary, secondary, accent, seed } = spec;
  const shift = ((seed % 7) - 3) * 6;

  return (
    <svg
      viewBox="0 0 200 200"
      width={size}
      height={size}
      role={alt ? 'img' : undefined}
      aria-label={alt || undefined}
      aria-hidden={alt ? undefined : true}
      className={className}
      style={{ display: 'block', width: size, height: size, flexShrink: 0 }}
    >
      <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={bg} />
          <stop offset="100%" stopColor={secondary} />
        </linearGradient>
        <radialGradient id={grad2Id} cx="50%" cy="40%" r="65%">
          <stop offset="0%" stopColor={accent} stopOpacity="0.95" />
          <stop offset="60%" stopColor={primary} stopOpacity="0.6" />
          <stop offset="100%" stopColor={bg} stopOpacity="0" />
        </radialGradient>
        <clipPath id={clipId}>
          <rect width="200" height="200" />
        </clipPath>
      </defs>

      <g clipPath={`url(#${clipId})`}>
        <rect width="200" height="200" fill={`url(#${gradId})`} />

        {style === 'horizon' && (
          <>
            <circle cx={100 + shift} cy="92" r="56" fill={accent} opacity="0.9" />
            <circle cx={100 + shift} cy="92" r="82" fill={`url(#${grad2Id})`} opacity="0.4" />
            <rect x="0" y="114" width="200" height="86" fill={bg} opacity="0.72" />
            <rect x="26" y="128" width="148" height="3" rx="1.5" fill={primary} opacity="0.55" />
            <rect x="44" y="140" width="112" height="2.5" rx="1.25" fill={accent} opacity="0.45" />
            <rect x="66" y="152" width="68" height="2" rx="1" fill={primary} opacity="0.32" />
            <rect x="82" y="164" width="36" height="2" rx="1" fill={accent} opacity="0.25" />
          </>
        )}

        {style === 'rings' && (
          <>
            <circle cx={100 + shift} cy="100" r="92" fill="none" stroke={primary} strokeWidth="14" opacity="0.28" />
            <circle cx={100 + shift} cy="100" r="68" fill="none" stroke={accent} strokeWidth="10" opacity="0.65" />
            <circle cx={100 + shift} cy="100" r="46" fill="none" stroke={primary} strokeWidth="8" opacity="0.88" />
            <circle cx={100 + shift} cy="100" r="24" fill={accent} />
            <circle cx={100 + shift} cy="100" r="6" fill={bg} />
          </>
        )}

        {style === 'blocks' && (
          <>
            <rect x="20" y="20" width="84" height="106" rx="14" fill={primary} opacity="0.88" />
            <rect x="116" y="20" width="64" height="64" rx="32" fill={accent} opacity="0.92" />
            <rect x="116" y="96" width="64" height="84" rx="12" fill={secondary} opacity="0.9" />
            <rect x="20" y="138" width="84" height="42" rx="10" fill={accent} opacity="0.4" />
            <circle cx="62" cy="72" r="18" fill={bg} opacity="0.65" />
          </>
        )}

        {style === 'prism' && (
          <>
            <polygon points="100,18 182,172 18,172" fill={primary} opacity="0.35" />
            <polygon points={`100,44 ${160 + shift},164 ${40 + shift},164`} fill={accent} opacity="0.8" />
            <polygon points="100,78 138,156 62,156" fill={bg} opacity="0.58" />
            <line x1="0" y1="126" x2="200" y2="86" stroke={primary} strokeWidth="3" opacity="0.6" />
          </>
        )}

        {style === 'waves' && (
          <>
            <path
              d={`M-10,${76 + shift} Q50,${34 - shift} 110,${78 + shift} T215,${66 - shift} L215,210 L-10,210 Z`}
              fill={primary}
              opacity="0.48"
            />
            <path
              d={`M-10,${112 - shift} Q60,${68 + shift} 120,${118 - shift} T215,${106 + shift} L215,210 L-10,210 Z`}
              fill={accent}
              opacity="0.72"
            />
            <path
              d={`M-10,148 Q50,118 110,152 T215,144 L215,210 L-10,210 Z`}
              fill={bg}
              opacity="0.82"
            />
            <circle cx={146 - shift} cy="52" r="18" fill={accent} opacity="0.85" />
          </>
        )}

        {style === 'orbit' && (
          <>
            <circle cx="100" cy="100" r="100" fill={`url(#${grad2Id})`} opacity="0.5" />
            <ellipse
              cx="100"
              cy="100"
              rx="78"
              ry="28"
              fill="none"
              stroke={primary}
              strokeWidth="4"
              transform={`rotate(${-24 + shift} 100 100)`}
              opacity="0.72"
            />
            <ellipse
              cx="100"
              cy="100"
              rx="78"
              ry="28"
              fill="none"
              stroke={accent}
              strokeWidth="2.5"
              transform={`rotate(${32 - shift} 100 100)`}
              opacity="0.55"
            />
            <circle cx="100" cy="100" r="32" fill={accent} />
            <circle cx="158" cy="72" r="9" fill={primary} />
          </>
        )}

        {style === 'duet' && (
          <>
            <circle cx={78 + shift} cy="100" r="56" fill={primary} opacity="0.82" />
            <circle cx={126 - shift} cy="100" r="56" fill={accent} opacity="0.72" />
            <path
              d={`M${102},52 A56,56 0 0,1 ${102},148 A56,56 0 0,1 ${102},52`}
              fill={bg}
              opacity="0.28"
            />
          </>
        )}

        {style === 'dusk' && (
          <>
            <rect x="0" y="0" width="200" height="200" fill={`url(#${grad2Id})`} opacity="0.45" />
            <path d="M0,144 L54,96 L94,132 L138,82 L200,142 L200,200 L0,200 Z" fill={bg} opacity="0.75" />
            <path d="M0,162 L66,124 L118,158 L168,118 L200,152 L200,200 L0,200 Z" fill={secondary} opacity="0.88" />
            <circle cx={58 - shift} cy="56" r="20" fill={accent} opacity="0.9" />
          </>
        )}

        {/* Subtle analog vinyl sheen */}
        <rect width="200" height="200" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="2" />
      </g>
    </svg>
  );
}
