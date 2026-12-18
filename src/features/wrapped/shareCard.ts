import { formatRange, shiftDay } from '@/lib/dates'
import type { Theme } from '@/features/theme/ThemeProvider'
import { formatFocus, percent, type WeekStats } from './stats'

const GRADIENTS: Record<Theme, string[]> = {
  light: ['#FF9A8B', '#FFC3A0', '#FECF6A', '#A1E3FF'],
  dark: ['#6E1E2E', '#5C2345', '#D86C34', '#D4A24C'],
}
const INK: Record<Theme, { ink: string; muted: string; panel: string }> = {
  light: { ink: '#2D2633', muted: '#6A6173', panel: 'rgba(255,255,255,0.55)' },
  dark: { ink: '#F4E3C1', muted: '#C8AEA8', panel: 'rgba(18,14,16,0.72)' },
}

/** Draws the week as a 1080 x 1350 picture, ready to save or share. Text only, no outside images. */
export async function drawRecapCard(stats: WeekStats, theme: Theme) {
  await document.fonts.ready
  const [width, height] = [1080, 1350]
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const g = canvas.getContext('2d')!
  const { ink, muted, panel } = INK[theme]
  const font = (size: number, weight = 400, italic = false) => `${italic ? 'italic ' : ''}${weight} ${size}px Sentient, Georgia, serif`

  // The gradient runs at 110 degrees, as in the app.
  const angle = (110 * Math.PI) / 180
  const [dx, dy] = [Math.sin(angle), -Math.cos(angle)]
  const reach = (Math.abs(width * dx) + Math.abs(height * dy)) / 2
  const wash = g.createLinearGradient(width / 2 - dx * reach, height / 2 - dy * reach, width / 2 + dx * reach, height / 2 + dy * reach)
  GRADIENTS[theme].forEach((color, index, all) => wash.addColorStop(index / (all.length - 1), color))
  g.fillStyle = wash
  g.fillRect(0, 0, width, height)

  g.fillStyle = panel
  g.beginPath()
  g.roundRect(60, 60, width - 120, height - 120, 44)
  g.fill()

  const left = 130
  g.fillStyle = muted
  g.font = font(30, 500)
  g.fillText('WEEKLY WRAPPED', left, 180)
  g.font = font(34, 400, true)
  g.fillText(formatRange(stats.monday, shiftDay(stats.monday, 6)), left, 232)

  g.fillStyle = ink
  g.font = font(78, 500, true)
  wrap(g, stats.title ? `${stats.title.name}.` : 'Small steps add up.', left, 360, width - 2 * left, 90)

  const onTime = percent(stats.dueOnTime, stats.tasksDue)
  const tiles: [string, string][] = [
    [String(stats.tasksDone), 'Tasks done'],
    [String(stats.checkIns), 'Habit check-ins'],
    [stats.focusMinutes ? formatFocus(stats.focusMinutes) : '0h', 'Focus time'],
    [onTime === null ? '–' : `${onTime}%`, 'On time'],
  ]
  tiles.forEach(([value, label], index) => {
    const x = left + (index % 2) * 420
    const y = 640 + Math.floor(index / 2) * 260
    g.fillStyle = ink
    g.font = font(120, 700)
    g.fillText(value, x, y)
    g.fillStyle = muted
    g.font = font(34)
    g.fillText(label, x, y + 62)
  })

  g.fillStyle = ink
  g.font = font(32, 500)
  g.fillText('daywise.', left, height - 150)
  g.fillStyle = muted
  g.font = font(28, 400, true)
  g.fillText('Your days, thoughtfully planned.', left + 150, height - 150)

  return new Promise<Blob>((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('No image'))), 'image/png'))
}

function wrap(g: CanvasRenderingContext2D, text: string, x: number, y: number, max: number, line: number) {
  let row = ''
  for (const word of text.split(' ')) {
    const next = row ? `${row} ${word}` : word
    if (g.measureText(next).width > max && row) {
      g.fillText(row, x, y)
      row = word
      y += line
    } else row = next
  }
  g.fillText(row, x, y)
}

export async function downloadRecapCard(stats: WeekStats, theme: Theme) {
  const blob = await drawRecapCard(stats, theme)
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `daywise-week-${stats.monday}.png`
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
