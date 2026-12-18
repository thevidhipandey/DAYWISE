import { useTheme } from '@/features/theme/ThemeProvider'
import { useProfile } from './ProfileProvider'

/** The theme, plus a setter that saves to this device and to the signed-in account. */
export function useThemePreference() {
  const { theme } = useTheme()
  const { saveTheme } = useProfile()
  return { theme, chooseTheme: saveTheme }
}
