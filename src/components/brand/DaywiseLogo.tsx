import { useId } from 'react'

type Props = {
  size?: number
  /** Drops the faint date numbers. On by default below 24px. */
  compact?: boolean
  className?: string
}

const NUMBERS = [
  ['1', 7.3, 18.8], ['2', 13.2, 18.8], ['3', 20, 18.8], ['4', 26.7, 18.8], ['5', 33.4, 18.8],
  ['6', 7.6, 24.4], ['7', 13.2, 24.4], ['8', 33.4, 26.7],
] as const

/** The Sun-Lit Calendar mark, traced from the Figma frames. Ink follows the theme. */
export function DaywiseLogo({ size = 28, compact = size < 24, className }: Props) {
  const sun = useId()
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 -1.6 44 44"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <linearGradient id={sun} x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="#FECF6A" />
          <stop offset="0.5" stopColor="#FFC3A0" />
          <stop offset="1" stopColor="#FF9A8B" />
        </linearGradient>
      </defs>

      <path
        d="M9.1 14.2V35M15.8 14.2V35M22.5 14.2V35M29.3 14.2V35M36 14.2V35M5.3 19.5H38.7M5.3 25.9H38.7M5.3 32.2H38.7"
        stroke="var(--ink-muted)"
        strokeWidth="0.8"
        opacity="0.33"
      />
      {!compact && (
        <g fill="var(--ink-muted)" opacity="0.58" fontSize="4.8">
          {NUMBERS.map(([n, x, y]) => (
            <text key={n} x={x} y={y} textAnchor="middle">
              {n}
            </text>
          ))}
        </g>
      )}

      <g stroke="var(--ink)" strokeWidth="1.6">
        {/* Page outline, left open where each spiral ring passes through. */}
        <path d="M7.85 4.7H5.2A3.4 3.4 0 0 0 1.8 8.1V35.6A3.4 3.4 0 0 0 5.2 39H38.7A3.4 3.4 0 0 0 42.1 35.6V8.1A3.4 3.4 0 0 0 38.7 4.7H36.15M10.55 4.7H14.25M16.95 4.7H20.65M23.35 4.7H27.05M29.75 4.7H33.45M1.8 11.5H42.1" />
        {[7.85, 14.25, 20.65, 27.05, 33.45].map((x) => (
          <rect key={x} x={x} y="1.7" width="2.7" height="5.8" rx="1.35" />
        ))}
        <path d="M5.6 27.6C11 28.2 13 21.2 17.5 21.2S22.8 26.5 26.8 26.5 33 19.2 38.6 19.2" />
        <path d="M16.1 39V38.6A5.9 5.9 0 0 1 27.9 38.6V39Z" fill={`url(#${sun})`} />
      </g>
      <path
        d="M21.9 30.3V31.4M15.3 31.5 16.6 32.7M28.4 31.5 27.1 32.7M12.2 35.2 14 35.7M31.5 35.2 29.7 35.7"
        stroke="#FF9A8B"
        strokeWidth="1.2"
      />
      <circle cx="29.3" cy="18.3" r="1.8" fill="#FF9A8B" />
    </svg>
  )
}
