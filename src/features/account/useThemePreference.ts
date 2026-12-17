import { useTheme, type Theme } from '@/features/theme/ThemeProvider'
import { useProfile } from './ProfileProvider'

/** The theme, plus a setter that saves to this device and to the signed-in account. */
export function useThemePreference() {
  const { theme, setTheme } = useTheme()
  const { updateProfile } = useProfile()
  function chooseTheme(next: Theme) {
    setTheme(next)
    void updateProfile({ theme_preference: next })
  }
  return { theme, chooseTheme }
}
