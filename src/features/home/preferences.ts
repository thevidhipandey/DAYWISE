import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/features/auth/AuthProvider'
import { useToast } from '@/components/ui/Toast'
import { unwrap } from '@/lib/query'
import { supabase } from '@/lib/supabase'

export const WIDGETS = {
  tasks: 'Today’s tasks',
  calendar: 'Calendar',
  habits: 'Habits',
  due: 'Due soon',
  wrapped: 'Weekly Wrapped',
} as const
export type WidgetId = keyof typeof WIDGETS
export type Layout = { order: WidgetId[]; hidden: WidgetId[] }

const ALL = Object.keys(WIDGETS) as WidgetId[]
export const DEFAULT_LAYOUT: Layout = { order: ALL, hidden: [] }
const KEY = ['dashboard-preferences']

const isWidget = (id: unknown): id is WidgetId => ALL.includes(id as WidgetId)

/** Saved layouts survive widgets being added or removed later: unknown ids go, new ones join the end. */
function toLayout(row: { widget_order: unknown; hidden_widgets: string[] } | null): Layout {
  const saved = Array.isArray(row?.widget_order) ? row.widget_order.filter(isWidget) : []
  return { order: [...new Set([...saved, ...ALL])], hidden: row?.hidden_widgets.filter(isWidget) ?? [] }
}

export function useDashboardLayout() {
  return useQuery({
    queryKey: KEY,
    queryFn: async () =>
      toLayout(
        await unwrap(supabase.from('dashboard_preferences').select('widget_order, hidden_widgets').maybeSingle()),
      ),
  })
}

export function useSaveLayout() {
  const client = useQueryClient()
  const toast = useToast()
  const userId = useAuth().session?.user.id
  return useMutation({
    scope: { id: 'dashboard-layout' }, // quick successive moves are saved in order
    mutationFn: ({ order, hidden }: Layout) =>
      unwrap(
        supabase.from('dashboard_preferences').upsert(
          { user_id: userId, widget_order: order, hidden_widgets: hidden },
          { onConflict: 'user_id' },
        ),
      ),
    onMutate: async (layout) => {
      await client.cancelQueries({ queryKey: KEY })
      client.setQueryData(KEY, layout)
    },
    onError: () => {
      toast('Your layout did not save. Check your connection and try again.')
      return client.invalidateQueries({ queryKey: KEY })
    },
  })
}
