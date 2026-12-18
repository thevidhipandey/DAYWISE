// Row shapes from supabase/schema.sql. Dates are 'yyyy-MM-dd', times 'HH:mm:ss'.
export type Priority = 'low' | 'medium' | 'high'
export type TaskType = 'general' | 'assignment' | 'exam'

export type Task = {
  id: string
  title: string
  description: string | null
  task_type: TaskType
  priority: Priority
  status: 'todo' | 'done'
  due_date: string | null
  due_time: string | null
  subject_id: string | null
  category: string | null
  /** Set on the first task of a repeating series. Later ones point at it through recurrence_parent_id. */
  recurrence_rule: string | null
  recurrence_parent_id: string | null
  /** The date the pattern gave this task, kept even if the task is moved. */
  recurrence_date: string | null
  completed_at: string | null
  created_at: string
}

export type Subject = {
  id: string
  name: string
  code: string | null
  color: string | null
  description: string | null
  is_archived: boolean
}

export type Topic = { id: string; subject_id: string; title: string; is_completed: boolean; sort_order: number }

export type CalendarEvent = {
  id: string
  title: string
  description: string | null
  date: string
  start_time: string | null
  end_time: string | null
  subject_id: string | null
  linked_task_id: string | null
}

export type Habit = {
  id: string
  title: string
  description: string | null
  icon: string
  color: string | null
  /** ISO weekdays: 1 = Monday ... 7 = Sunday */
  frequency_days: number[]
  scheduled_time: string | null
  start_date: string
  /** Set when any days count, up to this many a week. */
  target_per_week: number | null
  is_paused: boolean
  is_archived: boolean
}

export type Note = {
  id: string
  title: string
  content: string
  tags: string[]
  category: string | null
  is_pinned: boolean
  is_archived: boolean
  updated_at: string
}

export type HabitLog = { habit_id: string; completed_date: string }
