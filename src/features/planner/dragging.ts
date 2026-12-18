import { createContext, use, useState, type DragEvent } from 'react'
import type { Task } from '@/lib/types'

/** Moves a task to a day, and to a time if one is given. null clears the time, undefined keeps it. */
export type MoveTask = (taskId: string, date: string, time?: string | null) => void

export const MoveContext = createContext<MoveTask>(() => {})
const TYPE = 'application/x-daywise-task'

export const dragTask = (task: Task | undefined) =>
  task && {
    draggable: true,
    onDragStart: (event: DragEvent) => {
      event.dataTransfer.setData(TYPE, task.id)
      event.dataTransfer.effectAllowed = 'move'
    },
  }

export function useDropTarget(date: string, time?: string | null) {
  const move = use(MoveContext)
  const [over, setOver] = useState(false)
  return {
    over,
    target: {
      onDragOver: (event: DragEvent) => {
        if (!event.dataTransfer.types.includes(TYPE)) return
        event.preventDefault()
        setOver(true)
      },
      onDragLeave: () => setOver(false),
      onDrop: (event: DragEvent) => {
        event.preventDefault()
        setOver(false)
        const id = event.dataTransfer.getData(TYPE)
        if (id) move(id, date, time)
      },
    },
  }
}
