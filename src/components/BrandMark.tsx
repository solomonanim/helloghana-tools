"use client";

import React from "react";

export function BrandMark({ size = 28 }: { size?: number }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/Toolx%20%20-%20HelloGhana%20-%20Logo.svg"
      alt="Toolx"
      width={size}
      height={size}
      style={{ width: size, height: size }}
      className="shrink-0 object-contain rounded-lg"
    />
  );
}
