import { ListTodo } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '@/features/auth/auth-context'
import { formatDate, todayIso } from '@/lib/format'
import { useUserPrefs } from '@/features/settings/userPrefs'
import { isAssignedTo, isTaskOverdue, priorityColor, sortTasks } from './model'
import { useTasks } from './useTasks'
import { tx } from '@/lib/i18n'

const SHOWN = 5

/** Moje otvorené úlohy na prehľade (blok je tam stále, aj bez úloh). */
export function MyTasks({ companyId }: { companyId: string }) {
  const userId = useAuth().session?.user.id
  const tasks = useTasks(companyId)
  const { prefs } = useUserPrefs()
  const today = todayIso()
  const mine = sortTasks(
    (tasks.data ?? []).filter((task) => isAssignedTo(task, userId) && task.status !== 'done'),
    today,
  )
  return (
    <section aria-labelledby="my-tasks-heading" className="mb-6 rounded-xl border bg-surface p-4">
      <h2 id="my-tasks-heading" className="mb-2 flex items-center gap-2 font-medium">
        <ListTodo className="size-5 text-accent" aria-hidden />
        <Link to="/todos?show=mine" className="hover:underline">{tx('Moje úlohy (')}{mine.length})
        </Link>
      </h2>
      {mine.length === 0 && (
        <p className="py-2 text-sm text-muted-foreground">{tx('Nemáte žiadne otvorené úlohy.')}{' '}
          <Link to="/todos" className="text-accent hover:underline">{tx('Pridať úlohu')}</Link>
        </p>
      )}
      <ul className="divide-y">
        {mine.slice(0, SHOWN).map((task) => (
          <li key={task.id} className="flex items-center justify-between gap-4 py-2">
            <span className="flex min-w-0 items-center gap-2">
              <span className="size-2 shrink-0 rounded-full" style={{ background: priorityColor(task.priority, prefs.priorityColors) }} aria-hidden />
              <span className="truncate">{task.title}</span>
            </span>
            {task.dueOn && (
              <span className={isTaskOverdue(task, today) ? 'shrink-0 text-sm text-destructive' : 'shrink-0 text-sm text-muted-foreground'}>{tx('do')}{' '}{formatDate(task.dueOn)}
              </span>
            )}
          </li>
        ))}
      </ul>
      {mine.length > SHOWN && (
        <Link to="/todos?show=mine" className="mt-2 inline-block text-sm text-accent hover:underline">{tx('a ďalších')}{' '}{mine.length - SHOWN}
        </Link>
      )}
    </section>
  )
}
