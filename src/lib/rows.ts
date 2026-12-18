import { useMutation, useQueryClient } from '@tanstack/react-query'
import { unwrap } from './query'
import { supabase } from './supabase'

type Table = 'events' | 'habits' | 'notes' | 'subjects' | 'syllabus_topics'

/** Adds a row, or updates one when given its id, then refreshes what is on screen. Tasks have their own version. */
export function useSaveRow(table: Table) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: ({ id, values }: { id?: string; values: Record<string, unknown> }) => {
      const rows = supabase.from(table)
      return unwrap<{ id: string }>((id ? rows.update(values).eq('id', id) : rows.insert(values)).select('id').single())
    },
    onSuccess: () => client.invalidateQueries(),
  })
}

export function useDeleteRow(table: Table) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => unwrap(supabase.from(table).delete().eq('id', id)),
    // Not awaited, so an open editor can close before its row disappears.
    onSuccess: () => void client.invalidateQueries(),
  })
}
