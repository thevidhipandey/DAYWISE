export const TINTS = ['sky', 'lilac', 'coral', 'peach', 'butter', 'mint'] as const

export const tintOf = (color: string | null | undefined) =>
  TINTS.some((tint) => tint === color) ? `var(--tint-${color})` : undefined
