import { Moon, Sun } from 'lucide-react'
import { useThemePreference } from '@/features/account/useThemePreference'

export function ThemeToggle() {
  const { theme, chooseTheme } = useThemePreference()
  const next = theme === 'dark' ? 'light' : 'dark'
  const Icon = theme === 'dark' ? Sun : Moon
  return (
    <button
      type="button"
      onClick={() => chooseTheme(next)}
      aria-label={`Switch to ${next} mode`}
      title={`Switch to ${next} mode`}
      className="grid size-[39px] place-items-center rounded-control border border-edge bg-control text-ink transition-opacity hover:opacity-85"
    >
      <Icon size={16} strokeWidth={1.5} />
    </button>
  )
}
