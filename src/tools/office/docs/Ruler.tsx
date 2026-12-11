"use client";

import React, { useRef, useState } from "react";
import { LEFT_MARGIN_DEFAULT, RIGHT_MARGIN_DEFAULT, useDocsEditorStore } from "./store";

export const Ruler = ({ pageWidthPx }: { pageWidthPx: number }) => {
  const { leftMargin, rightMargin, setLeftMargin, setRightMargin } = useDocsEditorStore();
  const [isDraggingLeft, setIsDraggingLeft] = useState(false);
  const [isDraggingRight, setIsDraggingRight] = useState(false);
  const rulerRef = useRef<HTMLDivElement>(null);

  const handleMouseMove = (e: React.MouseEvent) => {
    const PAGE_WIDTH = pageWidthPx;
    const MINIMUM_SPACE = 100;

    if ((isDraggingLeft || isDraggingRight) && rulerRef.current) {
      const container = rulerRef.current.querySelector("#hg-ruler-container");
      if (container) {
        const containerRect = container.getBoundingClientRect();
        const relativeX = e.clientX - containerRect.left;
        const rawPosition = Math.max(0, Math.min(PAGE_WIDTH, relativeX));

        if (isDraggingLeft) {
          const maxLeftPosition = PAGE_WIDTH - rightMargin - MINIMUM_SPACE;
          setLeftMargin(Math.min(rawPosition, maxLeftPosition));
        } else if (isDraggingRight) {
          const maxRightPosition = PAGE_WIDTH - (leftMargin + MINIMUM_SPACE);
          const newRightPosition = Math.max(PAGE_WIDTH - rawPosition, 0);
          setRightMargin(Math.min(newRightPosition, maxRightPosition));
        }
      }
    }
  };

  const handleMouseUp = () => {
    setIsDraggingLeft(false);
    setIsDraggingRight(false);
  };

  return (
    <div
      ref={rulerRef}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
      className="mx-auto h-6 border-b border-gray-300 dark:border-white/15 flex items-end relative select-none print:hidden"
      style={{ width: pageWidthPx }}
    >
      <div id="hg-ruler-container" className="w-full h-full relative">
        <Marker
          position={leftMargin}
          isLeft={true}
          isDragging={isDraggingLeft}
          onMouseDown={() => setIsDraggingLeft(true)}
          onDoubleClick={() => setLeftMargin(LEFT_MARGIN_DEFAULT)}
        />
        <Marker
          position={rightMargin}
          isLeft={false}
          isDragging={isDraggingRight}
          onMouseDown={() => setIsDraggingRight(true)}
          onDoubleClick={() => setRightMargin(RIGHT_MARGIN_DEFAULT)}
        />
        <div className="absolute inset-x-0 bottom-0 h-full">
          <div className="relative h-full" style={{ width: pageWidthPx }}>
            {Array.from({ length: Math.ceil(pageWidthPx / 10) + 1 }, (_, marker) => {
              const position = marker * 10;
              if (position > pageWidthPx) return null;
              return (
                <div key={marker} className="absolute bottom-0" style={{ left: `${position}px` }}>
                  {marker % 10 === 0 && (
                    <>
                      <div className="absolute bottom-0 w-[1px] h-2 bg-neutral-500" />
                      <span className="absolute bottom-2 text-[10px] text-neutral-500 transform -translate-x-1/2">
                        {marker / 10 + 1}
                      </span>
                    </>
                  )}
                  {marker % 5 === 0 && marker % 10 !== 0 && (
                    <div className="absolute bottom-0 w-[1px] h-1.5 bg-neutral-500" />
                  )}
                  {marker % 5 !== 0 && (
                    <div className="absolute bottom-0 w-[1px] h-1 bg-neutral-500" />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

interface MarkerProps {
  position: number;
  isLeft: boolean;
  isDragging: boolean;
  onMouseDown: () => void;
  onDoubleClick: () => void;
}

const Marker = ({ position, isLeft, isDragging, onMouseDown, onDoubleClick }: MarkerProps) => {
  return (
    <div
      className="absolute top-0 w-4 h-full cursor-ew-resize z-[5] group -ml-2"
      style={{ [isLeft ? "left" : "right"]: `${position}px` }}
      onMouseDown={onMouseDown}
      onDoubleClick={onDoubleClick}
      title="Drag to adjust margin (double-click to reset)"
    >
      <svg
        viewBox="0 0 12 10"
        className="absolute left-1/2 top-0.5 w-3 h-3 fill-blue-500 transform -translate-x-1/2"
      >
        <polygon points="0,0 12,0 6,10" />
      </svg>
      <div
        className="absolute left-1/2 top-4 transform -translate-x-1/2 pointer-events-none"
        style={{
          height: "100vh",
          width: "1px",
          transform: "scaleX(0.5)",
          backgroundColor: "#3b72f6",
          display: isDragging ? "block" : "none",
        }}
      />
    </div>
  );
};
