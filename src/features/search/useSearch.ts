import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { formatDay } from '@/lib/dates'
import { unwrap } from '@/lib/query'
import { supabase } from '@/lib/supabase'

export type SearchResult = { id: string; group: string; title: string; meta: string; path: string }
const LIMIT = 5

/** A "contains" filter over several columns, with the search text escaped for LIKE and then for PostgREST. */
export function containsFilter(columns: string[], text: string) {
  const like = text.replace(/[\\%_]/g, '\\$&')
  const quoted = `"%${like.replace(/[\\"]/g, '\\$&')}%"`
  return columns.map((column) => `${column}.ilike.${quoted}`).join(',')
}

async function search(text: string): Promise<SearchResult[]> {
  const [tasks, notes, events, subjects, topics] = await Promise.all([
    unwrap(supabase.from('tasks').select('id, title, due_date, status')
      .or(containsFilter(['title', 'description', 'category'], text))
      .order('status', { ascending: false }).order('due_date', { ascending: false, nullsFirst: false }).limit(LIMIT)),
    unwrap(supabase.from('notes').select('id, title, content')
      .or(containsFilter(['title', 'content'], text)).order('updated_at', { ascending: false }).limit(LIMIT)),
    unwrap(supabase.from('events').select('id, title, date')
      .or(containsFilter(['title', 'description'], text)).order('date', { ascending: false }).limit(LIMIT)),
    unwrap(supabase.from('subjects').select('id, name, code')
      .or(containsFilter(['name', 'code'], text)).order('name').limit(LIMIT)),
    unwrap(supabase.from('syllabus_topics').select('id, title, is_completed')
      .or(containsFilter(['title'], text)).order('title').limit(LIMIT)),
  ])
  return [
    ...tasks.map((t) => ({
      id: t.id, group: 'Tasks', title: t.title, path: '/tasks',
      meta: t.status === 'done' ? 'Completed' : t.due_date ? formatDay(t.due_date) : 'No date',
    })),
    ...notes.map((n) => ({
      id: n.id, group: 'Notes', title: n.title || 'Untitled', path: '/notes', meta: n.content.slice(0, 60),
    })),
    ...events.map((e) => ({ id: e.id, group: 'Events', title: e.title, path: '/planner', meta: formatDay(e.date) })),
    ...subjects.map((s) => ({ id: s.id, group: 'Subjects', title: s.name, path: '/academics', meta: s.code ?? '' })),
    ...topics.map((t) => ({
      id: t.id, group: 'Syllabus', title: t.title, path: '/academics', meta: t.is_completed ? 'Completed' : '',
    })),
  ]
}

export function useSearch(text: string) {
  return useQuery({
    queryKey: ['search', text],
    queryFn: () => search(text),
    enabled: text.length >= 2,
    placeholderData: keepPreviousData,
  })
}
