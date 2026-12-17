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
  completed_at: string | null
  created_at: string
}

export type Subject = { id: string; name: string; code: string | null; color: string | null; is_archived: boolean }

export type CalendarEvent = {
  id: string
  title: string
  description: string | null
  date: string
  start_time: string | null
  end_time: string | null
  subject_id: string | null
}

export type Habit = {
  id: string
  title: string
  icon: string
  color: string | null
  /** ISO weekdays: 1 = Monday ... 7 = Sunday */
  frequency_days: number[]
  scheduled_time: string | null
  start_date: string
}

export type HabitLog = { habit_id: string; completed_date: string }
