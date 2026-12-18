import { useQuery } from '@tanstack/react-query'
import { fetchAll, unwrap } from '@/lib/query'
import { supabase } from '@/lib/supabase'
import type { Subject, Task, Topic } from '@/lib/types'

export function useSubjects() {
  return useQuery({
    queryKey: ['subjects'],
    queryFn: () =>
      unwrap<Subject[]>(supabase.from('subjects').select('id, name, code, color, description, is_archived').order('name')),
  })
}

export function useTopics() {
  return useQuery({
    queryKey: ['topics'],
    queryFn: () =>
      fetchAll<Topic>((start, end) =>
        supabase.from('syllabus_topics').select('id, subject_id, title, is_completed, sort_order')
          .order('sort_order').order('created_at').order('id').range(start, end),
      ),
  })
}

export const TYPE_LABEL = { general: '', assignment: 'Assignment', exam: 'Exam' }

/** The quiet second line of a task: its subject, else its category, else its type. */
export function useTaskContext() {
  const { data: subjects } = useSubjects()
  return (task: Pick<Task, 'subject_id' | 'category' | 'task_type'>) =>
    subjects?.find((subject) => subject.id === task.subject_id)?.name || task.category || TYPE_LABEL[task.task_type]
}
