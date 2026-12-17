import { useQuery } from '@tanstack/react-query'
import { unwrap } from '@/lib/query'
import { supabase } from '@/lib/supabase'
import type { Subject, Task } from '@/lib/types'

export function useSubjects() {
  return useQuery({
    queryKey: ['subjects'],
    queryFn: () =>
      unwrap<Subject[]>(supabase.from('subjects').select('id, name, code, color, is_archived').order('name')),
  })
}

const TYPE_LABEL = { general: '', assignment: 'Assignment', exam: 'Exam' }

/** The quiet second line of a task: its subject, else its category, else its type. */
export function useTaskContext() {
  const { data: subjects } = useSubjects()
  return (task: Pick<Task, 'subject_id' | 'category' | 'task_type'>) =>
    subjects?.find((subject) => subject.id === task.subject_id)?.name || task.category || TYPE_LABEL[task.task_type]
}
