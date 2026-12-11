import { useState } from 'react';
import { Diamond } from 'lucide-react';

export function DiamondEmblem({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M9.5 4H22.5L29 12.5L16 29L3 12.5L9.5 4Z"
        fill="url(#ffDiamondOuter)"
        stroke="#F87171"
        strokeWidth="1.25"
        strokeLinejoin="round"
      />
      <path
        d="M9.5 4L12.5 12.5L16 29L19.5 12.5L22.5 4"
        stroke="#FCA5A5"
        strokeOpacity="0.55"
        strokeWidth="1"
        strokeLinejoin="round"
      />
      <path d="M3 12.5H29" stroke="#FECACA" strokeOpacity="0.6" strokeWidth="1" />
      <path
        d="M16 4L12.5 12.5L16 29L19.5 12.5L16 4Z"
        fill="#FFFFFF"
        fillOpacity="0.16"
      />
      <defs>
        <linearGradient id="ffDiamondOuter" x1="3" y1="4" x2="29" y2="29" gradientUnits="userSpaceOnUse">
          <stop stopColor="#38BDF8" />
          <stop offset="0.55" stopColor="#2563EB" />
          <stop offset="1" stopColor="#DC2626" />
        </linearGradient>
      </defs>
    </svg>
  );
}

export function TierCrystalBadge({
  diamonds,
  className = 'w-5 h-5',
}: {
  diamonds: number;
  className?: string;
}) {
  const isHighTier = diamonds >= 1080;
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M6.5 3H17.5L22 9.5L12 21L2 9.5L6.5 3Z"
        fill={isHighTier ? 'url(#highTierGrad)' : 'url(#stdTierGrad)'}
        stroke={isHighTier ? '#FCA5A5' : '#7DD3FC'}
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <path d="M2 9.5H22" stroke="#FFFFFF" strokeOpacity="0.45" strokeWidth="0.9" />
      <path d="M9.5 3L8.5 9.5L12 21L15.5 9.5L14.5 3" stroke="#FFFFFF" strokeOpacity="0.35" strokeWidth="0.9" />
      <defs>
        <linearGradient id="stdTierGrad" x1="2" y1="3" x2="22" y2="21" gradientUnits="userSpaceOnUse">
          <stop stopColor="#60A5FA" />
          <stop offset="1" stopColor="#1D4ED8" />
        </linearGradient>
        <linearGradient id="highTierGrad" x1="2" y1="3" x2="22" y2="21" gradientUnits="userSpaceOnUse">
          <stop stopColor="#38BDF8" />
          <stop offset="0.55" stopColor="#EF4444" />
          <stop offset="1" stopColor="#991B1B" />
        </linearGradient>
      </defs>
    </svg>
  );
}

export function ResilientImage({
  src,
  alt,
  className,
  fallbackTitle,
}: {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle: string;
}) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-zinc-900 via-zinc-950 to-red-950/50 text-zinc-400 p-4 ${className || ''}`}
      >
        <Diamond className="w-8 h-8 text-red-500 mb-2" />
        <span className="text-xs font-medium text-zinc-300 text-center">{fallbackTitle}</span>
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
