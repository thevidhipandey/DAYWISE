import { Search } from 'lucide-react'
import { useEffect, useState, type KeyboardEvent } from 'react'
import { useNavigate } from 'react-router'
import { sections } from '@/app/navigation'
import { Dialog } from '@/components/ui/Dialog'
import { cn } from '@/lib/cn'
import { useSearch, type SearchResult } from './useSearch'

const PAGES: SearchResult[] = sections.map(({ path, label }) => ({ id: path, group: 'Go to', title: label, meta: '', path }))

export function SearchDialog({ onClose }: { onClose: () => void }) {
  const navigate = useNavigate()
  const [input, setInput] = useState('')
  const [text, setText] = useState('')
  const [active, setActive] = useState(0)

  useEffect(() => {
    const timer = setTimeout(() => setText(input.trim()), 180)
    return () => clearTimeout(timer)
  }, [input])

  const query = input.trim()
  const { data, isError, isPlaceholderData, refetch } = useSearch(text)
  const searching = query.length >= 2
  const settled = text === query && !isPlaceholderData
  const pages = PAGES.filter((page) => page.title.toLowerCase().includes(query.toLowerCase()))
  const results = searching ? [...pages, ...(data ?? [])] : pages
  const current = Math.min(active, results.length - 1)

  function open(result: SearchResult) {
    onClose()
    navigate(result.path)
  }

  function onKeyDown(event: KeyboardEvent) {
    if (results.length === 0) return
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      const step = event.key === 'ArrowDown' ? 1 : -1
      const next = (current + step + results.length) % results.length
      setActive(next)
      document.getElementById(`search-${next}`)?.scrollIntoView({ block: 'nearest' })
    } else if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
      event.preventDefault()
      open(results[current])
    }
  }

  return (
    <Dialog label="Search everything" title={false} onClose={onClose} className="max-w-[600px]">
      <div className="sticky top-0 z-10 flex items-center gap-3 border-b border-hairline bg-popover px-5">
        <Search size={17} strokeWidth={1.5} aria-hidden="true" className="shrink-0" />
        <input
          autoFocus
          role="combobox"
          aria-expanded={results.length > 0}
          aria-controls="search-results"
          aria-activedescendant={results.length > 0 ? `search-${current}` : undefined}
          aria-label="Search everything"
          placeholder="Tasks, notes, events, subjects, topics"
          autoComplete="off"
          value={input}
          onChange={(event) => {
            setInput(event.target.value)
            setActive(0)
          }}
          onKeyDown={onKeyDown}
          className="h-14 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted placeholder:italic"
        />
        <button type="button" onClick={onClose} className="h-10 rounded-control px-2 text-xs text-muted">Close</button>
      </div>

      <div id="search-results" role="listbox" aria-label="Results" className="px-2 pb-2">
        {results.map((result, index) => (
          <div key={result.group + result.id} role="presentation">
            {result.group !== results[index - 1]?.group && (
              <p role="presentation" className="eyebrow px-3 pt-4 pb-2">{result.group}</p>
            )}
            <div
              id={`search-${index}`}
              role="option"
              aria-selected={index === current}
              onClick={() => open(result)}
              onMouseMove={() => setActive(index)}
              className={cn(
                'flex min-h-11 cursor-pointer items-center justify-between gap-4 rounded-control px-3 py-2',
                index === current && 'bg-selected text-selected-ink',
              )}
            >
              <span className="min-w-0 truncate">{result.title}</span>
              <span className={cn('max-w-[45%] shrink-0 truncate text-xs italic', index !== current && 'text-muted')}>
                {result.meta}
              </span>
            </div>
          </div>
        ))}
      </div>

      <div role="status" className="px-5 text-muted italic">
        {searching && isError && (
          <p className="pb-5">
            Search did not load.{' '}
            <button type="button" onClick={() => refetch()} className="text-ink underline underline-offset-4">Try again</button>
          </p>
        )}
        {searching && !isError && !settled && results.length === 0 && <p className="py-5">Looking</p>}
        {searching && !isError && settled && data && results.length === 0 && (
          <p className="py-5">Nothing matches “{query}”. Try a shorter word.</p>
        )}
      </div>
    </Dialog>
  )
}
