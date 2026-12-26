/** Small drawings standing on the TV stand: a lamp and a plant. Decoration only. */

export function LampArt({ className }: { className: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 120 300" preserveAspectRatio="xMidYMax meet" className={className}>
      <defs>
        <linearGradient id="lamp-shade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f6dfb4" />
          <stop offset="1" stopColor="#fff3d6" />
        </linearGradient>
        <linearGradient id="lamp-brass" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#8b6230" />
          <stop offset=".45" stopColor="#ecc987" />
          <stop offset="1" stopColor="#7d5626" />
        </linearGradient>
        <radialGradient id="lamp-glow">
          <stop offset="0" stopColor="#ffd798" stopOpacity=".75" />
          <stop offset="1" stopColor="#ffd798" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="60" cy="96" rx="60" ry="96" fill="url(#lamp-glow)" />
      <rect x="57" y="108" width="6" height="180" fill="url(#lamp-brass)" />
      <path d="M30 288h60q4 0 4 6v6H26v-6q0-6 4-6z" fill="url(#lamp-brass)" />
      <path d="M36 36h48l22 76H14z" fill="url(#lamp-shade)" />
      <path d="M14 112h92l1 4H13z" fill="#c99a55" />
    </svg>
  )
}

/** One leaf from the pot's mouth, leaning by `turn` degrees. */
const LEAVES = [
  { turn: -46, size: 0.72, fill: '#3f6b45' },
  { turn: 44, size: 0.74, fill: '#3b6541' },
  { turn: -27, size: 0.92, fill: '#4d7d52' },
  { turn: 26, size: 0.9, fill: '#48774d' },
  { turn: -10, size: 1.08, fill: '#5a8c5d' },
  { turn: 10, size: 1, fill: '#527f55' },
]

export function PlantArt({ className }: { className: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 140 240" preserveAspectRatio="xMidYMax meet" className={className}>
      <defs>
        <linearGradient id="plant-pot" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#cfc0ac" />
          <stop offset=".4" stopColor="#f3eadc" />
          <stop offset="1" stopColor="#ab9a85" />
        </linearGradient>
      </defs>
      {LEAVES.map(({ turn, size, fill }) => (
        <g key={turn} transform={`translate(70 172) rotate(${turn}) scale(${size})`}>
          <path d="M0 0C-17-40-15-104 0-152 15-104 17-40 0 0z" fill={fill} />
          <path d="M0 0V-138" stroke="#fff" strokeOpacity=".22" strokeWidth="1.4" />
        </g>
      ))}
      <path d="M38 168h64l-7 66q-1 6-7 6H52q-6 0-7-6z" fill="url(#plant-pot)" />
      <path d="M35 162h70v10H35z" fill="url(#plant-pot)" />
    </svg>
  )
}
