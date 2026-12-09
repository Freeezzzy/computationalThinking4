// Colors are stored in the board state by key; the values are Tailwind classes.
export const STICKY_NOTE_COLORS = {
  yellow: 'bg-yellow-200',
  pink: 'bg-pink-200',
  green: 'bg-green-200',
} as const

export const CIRCLE_COLORS = {
  blue: 'bg-sky-200',
  purple: 'bg-violet-200',
  orange: 'bg-orange-200',
} as const

export type StickyNoteColor = keyof typeof STICKY_NOTE_COLORS
export type CircleColor = keyof typeof CIRCLE_COLORS

// Which object types have a color, and which colors they offer. Types without an entry have no color.
export const COLOR_PALETTES: Partial<Record<string, Record<string, string>>> = {
  'sticky-note': STICKY_NOTE_COLORS,
  'circle': CIRCLE_COLORS,
}

export const FONT_SIZES = { S: 14, M: 18, L: 24, XL: 32 } as const

// One color per person on the board, for their cursor, avatar ring and selection frame.
// Dark enough that white names on them stay readable (contrast at least 4.5:1).
const PEER_COLORS = ['#b91c1c', '#1d4ed8', '#15803d', '#7e22ce', '#c2410c', '#be185d', '#0f766e']

// The same id always gets the same color, on every screen.
export function peerColor(id: string) {
  const hash = [...id].reduce((sum, char) => sum + char.charCodeAt(0), 0)
  return PEER_COLORS[hash % PEER_COLORS.length]!
}
