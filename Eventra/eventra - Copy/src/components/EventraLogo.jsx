import React from 'react';

export default function EventraLogo({ size = 38, showText = true }) {
  return (
    <div className="flex items-center gap-2.5 group cursor-pointer select-none">
      {/* 3D Radiant Monogram "E" Ticket Icon */}
      <div className="relative flex-shrink-0 transition-transform duration-300 group-hover:scale-105 group-hover:rotate-[-2deg]">
        <svg
          width={size}
          height={size}
          viewBox="0 0 44 44"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="drop-shadow-md"
        >
          <defs>
            {/* Primary Poppy Gradient */}
            <linearGradient id="eventraPoppyGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#7c3aed" />
              <stop offset="45%" stopColor="#d946ef" />
              <stop offset="100%" stopColor="#f43f5e" />
            </linearGradient>

            {/* Inner Sheen */}
            <linearGradient id="eventraSheen" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.4" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
            </linearGradient>

            {/* Accent Shadow */}
            <filter id="glowDrop" x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="4" stdDeviation="4" floodColor="#7c3aed" floodOpacity="0.35" />
            </filter>
          </defs>

          {/* Background Rounded Shield / Ticket */}
          <rect
            x="2"
            y="2"
            width="40"
            height="40"
            rx="12"
            fill="url(#eventraPoppyGrad)"
            filter="url(#glowDrop)"
          />

          {/* Inner Highlight Layer */}
          <rect
            x="3"
            y="3"
            width="38"
            height="18"
            rx="10"
            fill="url(#eventraSheen)"
          />

          {/* Dynamic Stylized "E" Ticket Cutouts */}
          {/* Top Bar of E */}
          <rect x="12" y="11" width="20" height="4.5" rx="2.25" fill="#ffffff" />
          
          {/* Middle Bar with Ticket Notch Notch */}
          <rect x="12" y="19.5" width="14" height="4.5" rx="2.25" fill="#ffffff" />
          
          {/* Bottom Bar of E */}
          <rect x="12" y="28" width="20" height="4.5" rx="2.25" fill="#ffffff" />
          
          {/* Vertical Spine of E */}
          <rect x="12" y="11" width="5" height="21.5" rx="2.5" fill="#ffffff" />

          {/* Spark Star in Top-Right Corner */}
          <path
            d="M32 16L33 19L36 20L33 21L32 24L31 21L28 20L31 19L32 16Z"
            fill="#fef08a"
            className="animate-pulse"
          />
        </svg>
      </div>

      {showText && (
        <div className="flex flex-col">
          <div className="flex items-center gap-1.5 leading-none">
            <span className="font-display font-extrabold text-2xl tracking-tight bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-800 dark:from-white dark:via-slate-100 dark:to-slate-200 bg-clip-text text-transparent">
              Eventra
            </span>
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-fuchsia-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-gradient-to-r from-violet-600 to-fuchsia-600"></span>
            </span>
          </div>
          <span className="text-[10px] font-bold tracking-widest text-slate-400 uppercase font-mono mt-0.5">
            Campus Ecosystem
          </span>
        </div>
      )}
    </div>
  );
}
