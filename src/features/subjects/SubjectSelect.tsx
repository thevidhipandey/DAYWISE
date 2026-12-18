import { SelectField } from '@/components/ui/Field'
import { useSubjects } from './queries'

/** Subject picker for forms. Hidden until there is a subject to pick. */
export function SubjectSelect({ defaultValue }: { defaultValue?: string | null }) {
  const { data: subjects } = useSubjects()
  const options = subjects?.filter((subject) => !subject.is_archived || subject.id === defaultValue) ?? []
  if (options.length === 0) return defaultValue ? <input type="hidden" name="subject_id" value={defaultValue} /> : null
  return (
    <SelectField label="Subject" name="subject_id" defaultValue={defaultValue ?? ''}>
      <option value="">None</option>
      {options.map((subject) => (
        <option key={subject.id} value={subject.id}>{subject.name}</option>
      ))}
    </SelectField>
  )
}
