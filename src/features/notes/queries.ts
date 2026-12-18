import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { fetchAll, unwrap } from '@/lib/query'
import { supabase } from '@/lib/supabase'
import type { Note } from '@/lib/types'
import { toPlainText } from './text'

export function useNotes() {
  return useQuery({
    queryKey: ['notes'],
    queryFn: () =>
      fetchAll<Note>((from, to) =>
        supabase.from('notes').select('id, title, content, tags, category, is_pinned, is_archived, updated_at')
          .order('is_pinned', { ascending: false }).order('updated_at', { ascending: false }).order('id').range(from, to),
      ),
  })
}

/** Makes an undated task from a note, then archives the note. Returns the task's id. */
export function useConvertNote() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: async (note: Pick<Note, 'id' | 'title' | 'content' | 'category'>) => {
      const firstLine = toPlainText(note.content).split('\n').find((line) => line.trim())
      const title = (note.title.trim() || firstLine?.trim() || 'Untitled note').slice(0, 300)
      const task = await unwrap<{ id: string }>(
        supabase.from('tasks').insert({ title, description: note.content || null, category: note.category }).select('id').single(),
      )
      await unwrap(supabase.from('notes').update({ is_archived: true, is_pinned: false }).eq('id', note.id))
      return task.id
    },
    onSettled: () => void client.invalidateQueries(),
  })
}
