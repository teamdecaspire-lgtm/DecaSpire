const FACETS: { points: string; fill: string }[] = [
  { points: '50,0 30,40 50,60', fill: '#FFA51F' },
  { points: '30,40 18,80 50,60', fill: '#FF7A1F' },
  { points: '18,80 50,100 50,60', fill: '#FF5A1F' },
  { points: '18,80 26,118 50,100', fill: '#D9431A' },
  { points: '26,118 50,140 50,100', fill: '#A8331A' },
  { points: '50,0 70,40 50,60', fill: '#FFC24D' },
  { points: '70,40 82,80 50,60', fill: '#FFA51F' },
  { points: '82,80 50,100 50,60', fill: '#FF7A1F' },
  { points: '82,80 74,118 50,100', fill: '#FF5A1F' },
  { points: '74,118 50,140 50,100', fill: '#D9431A' },
]

// The Decaspire ten-facet flame — the dev studio's own logo, not the artist's.
// Drawn bare (no dark chip) so the flame gets every pixel of `size` (its
// height); the brand sheet's minimum for the colour mark is 24px tall.
// Seams are paper-coloured and held at ~0.8 screen px whatever the size, so
// facets stay separate without eating into them.
// The flame's mass sits low (centroid at y≈76.6 of 140, not 70), so beside
// centred text it looks dropped; lifting it 4.7% of its height lines its
// visual centre up with the text's cap-height centre.
export function DecaspireLogo({ size = 28, className = '' }: { size?: number; className?: string }) {
  const seam = (140 / size) * 0.8

  return (
    <svg
      viewBox="0 0 100 140"
      height={size}
      width={(size * 100) / 140}
      role="img"
      aria-label="Decaspire"
      stroke="var(--color-paper)"
      strokeWidth={seam}
      strokeLinejoin="round"
      shapeRendering="geometricPrecision"
      style={{ transform: 'translateY(-4.7%)' }}
      className={`shrink-0 ${className}`}
    >
      {FACETS.map((f) => (
        <polygon key={f.points} points={f.points} fill={f.fill} />
      ))}
    </svg>
  )
}
