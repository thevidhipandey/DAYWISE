import {
  BookOpen, Calendar, ChartColumn, FileText, House, ListTodo, RefreshCw, type LucideIcon,
} from 'lucide-react'

export type Section = {
  path: string
  label: string
  icon: LucideIcon
  eyebrow: string
  title: string
  subtitle: string
  /** Build phase that delivers the page's content. */
  phase: number
}

/** Order, icons and header copy come from the Figma frames. Home builds its own eyebrow and title. */
export const sections: Section[] = [
  { path: '/', label: 'Home', icon: House, eyebrow: '', title: '', subtitle: 'A little room for what matters today.', phase: 2 },
  { path: '/tasks', label: 'Tasks', icon: ListTodo, eyebrow: 'The task list', title: 'Tasks', subtitle: 'One list for everything you need to do.', phase: 3 },
  { path: '/planner', label: 'Planner', icon: Calendar, eyebrow: 'Your time', title: 'Planner', subtitle: 'See tasks, habits, and time blocks together.', phase: 3 },
  { path: '/habits', label: 'Habits', icon: RefreshCw, eyebrow: 'The daily rhythm', title: 'Habits', subtitle: 'Keep a rhythm that feels sustainable.', phase: 3 },
  { path: '/notes', label: 'Notes', icon: FileText, eyebrow: 'The notebook', title: 'Notes', subtitle: 'A place to put a thought before it slips away.', phase: 3 },
  { path: '/academics', label: 'Academics', icon: BookOpen, eyebrow: 'The study desk', title: 'Academics', subtitle: 'Assignments and exams, organized by subject.', phase: 3 },
  { path: '/wrapped', label: 'Wrapped', icon: ChartColumn, eyebrow: 'The week in review', title: 'Weekly Wrapped', subtitle: 'A quiet look at what you made time for.', phase: 4 },
]
