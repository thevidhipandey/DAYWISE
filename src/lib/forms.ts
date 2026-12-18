/** Reads a text field from a submitted form, trimmed, with empty values as null. */
export function formReader(form: HTMLFormElement) {
  const data = new FormData(form)
  return (name: string) => String(data.get(name) ?? '').trim() || null
}

export const SAVE_FAILED = 'That did not save. Your text is still here, so try again.'

export function parseTags(text: string | null) {
  const tags = (text ?? '').split(',').map((tag) => tag.trim().replace(/^#/, '')).filter(Boolean)
  return [...new Set(tags)]
}
