import * as React from 'react';

export const FAssurdBadge = ({ className = 'h-[16px] w-auto inline-block shrink-0 select-none' }: { className?: string }) => (
  <svg
    viewBox="0 0 112 30"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    role="img"
    aria-label="f Assurd"
  >
    {/* Blue Pill Body */}
    <path
      d="M15 3 H103 C107.5 3 110 5.5 110 10 V20 C110 24.5 107.5 27 103 27 H15 V3 Z"
      fill="#2874F0"
    />
    {/* Outer Blue Circle */}
    <circle cx="15" cy="15" r="14.2" fill="#2874F0" />
    {/* Inner Yellow Circle */}
    <circle cx="15" cy="15" r="11.6" fill="#FFE500" />
    {/* Speed Streaks + Italic Blue f */}
    <path
      d="M15.6 13.8 H18.5 C19.2 13.8 19.6 14.3 19.5 15 L19.1 17.1 C19 17.7 18.5 18.1 17.8 18.1 H14.8 L13.4 25.8 C13.2 26.5 12.7 26.8 12.1 26.8 H9.6 C8.9 26.8 8.5 26.3 8.6 25.6 L9.9 18.1 H6.3 L3.6 17.6 C3.3 17.5 3.3 17.2 3.6 17.1 L7.4 16.4 L5.2 15.9 C4.9 15.8 4.9 15.5 5.2 15.4 L7.8 14.9 L4.1 14.1 C3.8 14 3.8 13.7 4.1 13.6 L8.5 13.8 H10.7 L11.1 11.7 C11.9 7.1 14.7 4.2 19.3 4.2 C20.1 4.2 20.9 4.3 21.5 4.5 C22 4.7 22.3 5.2 22.2 5.8 L21.8 8 C21.6 8.6 21.1 8.9 20.5 8.8 C20 8.7 19.5 8.6 19 8.6 C16.9 8.6 16.1 9.8 15.7 12.1 L15.6 13.8 Z"
      fill="#1A5CE0"
    />
    {/* White Italic Text: Assurd */}
    <text
      x="33"
      y="20.8"
      fill="#FFFFFF"
      fontFamily="system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif"
      fontSize="16.5"
      fontWeight="800"
      fontStyle="italic"
      letterSpacing="-0.3"
    >
      Assurd
    </text>
  </svg>
);
