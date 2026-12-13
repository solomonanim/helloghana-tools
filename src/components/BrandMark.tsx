"use client";

import React, { useId } from "react";

export function BrandMark({ size = 28 }: { size?: number }) {
  const uid = useId().replace(/:/g, "");
  const bgId = `toolx-bg-${uid}`;
  const faceId = `toolx-face-${uid}`;
  const clipId = `toolx-clip-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Toolx"
      style={{ width: size, height: size }}
      className="shrink-0"
    >
      <defs>
        <linearGradient id={bgId} x1="50" y1="0" x2="50" y2="100" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#00B8FF" />
          <stop offset="100%" stopColor="#0062FF" />
        </linearGradient>
        <radialGradient
          id={faceId}
          cx="50"
          cy="56"
          r="46"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#FFF07A" />
          <stop offset="65%" stopColor="#FFD43B" />
          <stop offset="100%" stopColor="#F59F00" />
        </radialGradient>
        <clipPath id={clipId}>
          <rect x="0" y="0" width="100" height="100" rx="24" />
        </clipPath>
      </defs>

      <g clipPath={`url(#${clipId})`}>
        {/* Blue gradient squircle background */}
        <rect x="0" y="0" width="100" height="100" fill={`url(#${bgId})`} />

        {/* Large peeking 3D yellow emoji rising from the bottom */}
        <circle cx="50" cy="74" r="46" fill={`url(#${faceId})`} />

        {/* Subtle glossy top rim on emoji */}
        <ellipse cx="50" cy="40" rx="24" ry="8" fill="white" fillOpacity="0.24" />

        {/* Happy curved eyes */}
        <path
          d="M27 56C29.5 51 36.5 51 39 56"
          stroke="#7C2D12"
          strokeWidth="4.2"
          strokeLinecap="round"
        />
        <path
          d="M61 56C63.5 51 70.5 51 73 56"
          stroke="#7C2D12"
          strokeWidth="4.2"
          strokeLinecap="round"
        />

        {/* Joyful open smile */}
        <path
          d="M28 66C32 82 68 82 72 66C64 68.5 36 68.5 28 66Z"
          fill="#6B210E"
        />
        {/* Teeth highlight */}
        <path
          d="M31 66.8C38 68.6 62 68.6 69 66.8C67.2 71.2 63.5 72.5 50 72.5C36.5 72.5 32.8 71.2 31 66.8Z"
          fill="#FFFFFF"
        />
        {/* Tongue */}
        <ellipse cx="50" cy="76.5" rx="10.5" ry="4.5" fill="#FB7185" />
      </g>
    </svg>
  );
}
