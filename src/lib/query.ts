import { QueryClient } from '@tanstack/react-query'

export const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 30_000, retry: 1 } },
})

type Response<T> = { data: T | null; error: { message: string } | null }

/** Turns a Supabase response into data or a thrown error, which is what TanStack Query expects. */
export async function unwrap<T>(request: PromiseLike<Response<T>>): Promise<T> {
  const { data, error } = await request
  if (error) throw new Error(error.message)
  return data as T
}

const PAGE = 1000 // Supabase returns at most 1000 rows per request by default.

export async function fetchAll<T>(page: (from: number, to: number) => PromiseLike<Response<T[]>>) {
  const rows: T[] = []
  for (;;) {
    const batch = await unwrap(page(rows.length, rows.length + PAGE - 1))
    rows.push(...batch)
    if (batch.length < PAGE) return rows
  }
}

/** A "contains" filter over several columns, with the search text escaped for LIKE and then for PostgREST. */
export function containsFilter(columns: string[], text: string) {
  const like = text.replace(/[\\%_]/g, '\\$&')
  const quoted = `"%${like.replace(/[\\"]/g, '\\$&')}%"`
  return columns.map((column) => `${column}.ilike.${quoted}`).join(',')
}
