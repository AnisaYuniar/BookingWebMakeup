"use client";

import React, { useId } from "react";

const LETTERS = [
  { letter: "N", x: 0, width: 240 },
  { letter: "I", x: 258, width: 100 },
  { letter: "C", x: 376, width: 230 },
  { letter: "H", x: 624, width: 240 },
  // Leave room for the serif's ink overhang beyond its typographic advance.
  { letter: "A", x: 878, width: 214 },
];

export function FooterWordmark() {
  const id = useId().replace(/:/g, "");
  const patternId = `nicha-botanical-${id}`;

  return (
    <div data-testid="footer-wordmark" className="footer-wordmark">
      <svg viewBox="0 0 1100 250" role="img" aria-label="Nicha" className="block h-auto w-full overflow-hidden">
        <defs>
          <pattern id={patternId} patternUnits="userSpaceOnUse" width="150" height="170" patternTransform="rotate(-12)">
            <rect width="150" height="170" fill="var(--footer-petal)" />
            <g fill="none" stroke="var(--bg-ethos)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              {/* Original climbing stems, folded leaves, and five-petal atelier flowers. */}
              <path d="M23 180C68 140 14 111 60 76S100 21 80-12M115 180C88 143 144 111 117 75S131 22 158-8" />
              <path d="M43 142C9 148 4 121 7 109C30 109 46 123 43 142ZM45 117C80 116 83 96 81 84C58 86 45 99 45 117ZM75 56C43 57 36 32 40 19C61 22 77 36 75 56ZM124 124C147 125 156 105 152 94C134 96 121 109 124 124ZM120 65C92 66 85 45 89 31C110 33 122 47 120 65Z" />
              <path d="M10 114L40 138M48 113L77 89M44 24L72 51M128 118L148 99M94 37L117 60" strokeWidth="0.8" />
              <path d="M59 77C33 68 31 53 40 48C48 42 59 55 62 63C56 41 64 31 73 36C84 42 76 58 69 66C86 49 100 53 98 63C97 74 80 77 70 75C93 82 95 97 84 100C73 102 65 87 64 80C63 102 49 109 44 99C38 89 50 81 59 77Z" />
              <circle cx="65" cy="73" r="5" fill="var(--bg-ethos)" />
              <path d="M116 155C96 147 94 134 102 130C109 125 118 137 119 143C115 125 122 117 130 122C138 128 131 140 125 146C140 133 151 138 148 146C145 154 132 155 126 153C144 161 143 173 135 174C125 174 121 163 121 158C118 175 106 179 103 170C100 162 110 156 116 155Z" />
              <circle cx="122" cy="151" r="3.5" fill="var(--bg-ethos)" />
            </g>
          </pattern>
        </defs>
        <g aria-hidden="true" fill={`url(#${patternId})`} fontFamily="var(--font-newsreader), Georgia, serif" fontSize="300" fontWeight="400">
          {LETTERS.map(({ letter, x, width }) => (
            <g key={letter} data-wordmark-letter>
              <text x={x} y="225" textLength={width} lengthAdjust="spacingAndGlyphs">{letter}</text>
            </g>
          ))}
        </g>
      </svg>
    </div>
  );
}
