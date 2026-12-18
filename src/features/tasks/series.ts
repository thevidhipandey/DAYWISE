import { shiftDay } from '@/lib/dates'
import { unwrap } from '@/lib/query'
import { supabase } from '@/lib/supabase'
import type { Task } from '@/lib/types'
import { datesUntil, firstDate, nextDates, parseRule } from './recurrence'

/*
 * How repeating tasks work
 *
 * The first task of a series (the root) holds the rule. Later occurrences are ordinary rows that point
 * at it and keep their original date in recurrence_date. The database allows one row per root and date,
 * so two devices can add occurrences at once without making duplicates.
 *
 * New occurrences are only ever added after the latest one, which is why a deleted occurrence never
 * comes back. Deleting the latest one first adds the one after it, to keep that true.
 *
 * Steps run in an order where stopping halfway ends a series early rather than doubling it up.
 */

export const TASK_COLUMNS =
  'id, title, description, task_type, priority, status, due_date, due_time, subject_id, category, recurrence_rule, recurrence_parent_id, recurrence_date, completed_at, created_at'

/** How far ahead repeating tasks are written. The Planner asks for more when it shows later dates. */
export const DAYS_AHEAD = 60

export type Scope = 'one' | 'future'
export type TaskValues = Pick<
  Task,
  'title' | 'description' | 'task_type' | 'priority' | 'due_date' | 'due_time' | 'subject_id' | 'category' | 'recurrence_rule'
>

const tasks = () => supabase.from('tasks')
const update = (id: string, values: Partial<Task>) => unwrap(tasks().update(values).eq('id', id).select('id').single())
const anchorOf = (root: Task) => root.recurrence_date ?? root.due_date!

// Series changes take several steps, so they run one at a time.
let queue: Promise<unknown> = Promise.resolve()
function inTurn<T>(work: () => Promise<T>): Promise<T> {
  const run = queue.then(work)
  queue = run.catch(() => undefined)
  return run
}

async function latestDate(root: Task) {
  const rows = await unwrap<Pick<Task, 'recurrence_date'>[]>(
    tasks().select('recurrence_date').eq('recurrence_parent_id', root.id)
      .order('recurrence_date', { ascending: false }).limit(1),
  )
  return rows[0]?.recurrence_date ?? anchorOf(root)
}

async function addOccurrences(root: Task, dates: string[]) {
  if (dates.length === 0) return
  const { title, description, task_type, priority, due_time, subject_id, category } = root
  await unwrap(
    tasks().upsert(
      dates.map((date) => ({
        title, description, task_type, priority, due_time, subject_id, category,
        due_date: date, recurrence_date: date, recurrence_parent_id: root.id,
      })),
      { onConflict: 'recurrence_parent_id,recurrence_date', ignoreDuplicates: true },
    ),
  )
}

/** Days already gone are skipped, so time away never turns into a pile of old tasks. */
async function extend(root: Task, today: string, until: string, after?: string) {
  const yesterday = shiftDay(today, -1)
  const from = after ?? (await latestDate(root))
  const dates = datesUntil(root.recurrence_rule!, anchorOf(root), from > yesterday ? from : yesterday, until)
  await addOccurrences(root, dates)
  return dates.length
}

/** Writes any missing occurrences up to a date. Returns how many were due. */
export const extendAllSeries = (today: string, until: string) =>
  inTurn(async () => {
    const roots = await unwrap<Task[]>(tasks().select(TASK_COLUMNS).not('recurrence_rule', 'is', null))
    const counts = await Promise.all(roots.map((root) => extend(root, today, until)))
    return counts.reduce((sum, count) => sum + count, 0)
  })

/** The live series a task belongs to, or null for a one-off or a series that has ended. */
async function findRoot(task: Task) {
  if (task.recurrence_rule) return task
  if (!task.recurrence_parent_id) return null
  const [root] = await unwrap<Task[]>(tasks().select(TASK_COLUMNS).eq('id', task.recurrence_parent_id))
  return root?.recurrence_rule ? root : null
}

/** Turns the root into a one-off and hands its series to the next occurrence. */
async function detachRoot(root: Task) {
  const load = () =>
    unwrap<Task[]>(
      tasks().select(TASK_COLUMNS).eq('recurrence_parent_id', root.id).order('recurrence_date').limit(2),
    )
  let children = await load()
  if (children.length < 2) {
    // The new root needs one later occurrence, so there is always a latest date to continue from.
    await addOccurrences(
      root,
      nextDates(root.recurrence_rule!, anchorOf(root), await latestDate(root), 2 - children.length),
    )
    children = await load()
  }
  const heir = children[0]
  await update(root.id, { recurrence_rule: null, recurrence_date: null })
  await unwrap(tasks().update({ recurrence_parent_id: heir.id }).eq('recurrence_parent_id', root.id).neq('id', heir.id))
  await update(heir.id, {
    recurrence_rule: root.recurrence_rule,
    recurrence_parent_id: null,
    due_date: heir.due_date ?? heir.recurrence_date,
    // Monthly series keep counting from the original day, such as the 31st.
    recurrence_date: parseRule(root.recurrence_rule!).frequency === 'MONTHLY' ? anchorOf(root) : heir.recurrence_date,
  })
}

/** Ends a series at a task: it stops repeating, and later open occurrences are removed. Finished ones stay. */
async function endSeriesAt(task: Task, root: Task) {
  await update(root.id, { recurrence_rule: null })
  const from = task.id === root.id ? anchorOf(root) : task.recurrence_date!
  await unwrap(
    tasks().delete().eq('recurrence_parent_id', root.id).eq('status', 'todo').gt('recurrence_date', from),
  )
  return from
}

type Save = { task?: Task; values: TaskValues; scope: Scope; today: string }

async function startSeries(id: string, today: string) {
  const [root] = await unwrap<Task[]>(tasks().select(TASK_COLUMNS).eq('id', id))
  await extend(root, today, shiftDay(today, DAYS_AHEAD), anchorOf(root))
}

export const saveTask = ({ task, values, scope, today }: Save) =>
  inTurn(async () => {
    const rule = values.recurrence_rule
    const due = rule && values.due_date ? firstDate(rule, values.due_date) : values.due_date
    const whole = { ...values, due_date: due, recurrence_date: rule ? due : null }

    if (!task) {
      const { id } = await unwrap<{ id: string }>(tasks().insert(whole).select('id').single())
      if (rule) await startSeries(id, today)
      return id
    }

    const root = await findRoot(task)
    if (root && scope === 'one') {
      if (root.id === task.id) await detachRoot(root)
      const { recurrence_rule: _rule, ...fields } = values
      await update(task.id, fields)
      return task.id
    }
    if (root) {
      const from = await endSeriesAt(task, root)
      if (root.id !== task.id) {
        // Occurrences finished ahead of time move along, so the new series does not repeat them.
        await unwrap(
          tasks().update({ recurrence_parent_id: task.id }).eq('recurrence_parent_id', root.id).gt('recurrence_date', from),
        )
      }
    }
    if (root || rule) await update(task.id, { ...whole, recurrence_parent_id: null })
    else await update(task.id, values)
    if (rule) await startSeries(task.id, today)
    return task.id
  })

/** Moves one task to another day or time. The rest of its series stays where it is. */
export const moveTask = (task: Task, to: { due_date: string | null; due_time: string | null }) =>
  inTurn(async () => {
    // Only the date can change on a root: the rule needs one, and later occurrences copy the time.
    if (task.recurrence_rule && (!to.due_date || to.due_time !== task.due_time)) await detachRoot(task)
    await update(task.id, to)
  })

export const deleteTask = (task: Task, scope: Scope) =>
  inTurn(async () => {
    const root = await findRoot(task)
    if (root && scope === 'future') await endSeriesAt(task, root)
    else if (root?.id === task.id) await detachRoot(root)
    else if (root && (await latestDate(root)) === task.recurrence_date) {
      await addOccurrences(root, nextDates(root.recurrence_rule!, anchorOf(root), task.recurrence_date!, 1))
    }
    await unwrap(tasks().delete().eq('id', task.id))
  })
