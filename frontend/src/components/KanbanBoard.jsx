/**
 * components/KanbanBoard.jsx
 * ------------------------------------------------------------
 * 4 sütunlu lövhə. Kartı bir sütundan digərinə sürüşdürəndə status dəyişir.
 * Dəyişiklik ekranda dərhal görünür (optimistic update — api/tasksApi.js).
 * Telefonda sütunlar yana sürüşür (bir ekranda bir sütun); statusu dəyişmək
 * üçün tapşırığı açıb seçmək kifayətdir.
 */
import { useMemo, useState } from 'react'
import { statusStyle, TASK_STATUSES } from '../utils/constants'
import { Count } from './Badges'
import Icon from './Icon'
import TaskCard from './TaskCard'

export default function KanbanBoard({ tasks, canDrag, canCreate, onOpen, onStatusChange, onAdd }) {
  const [dragging, setDragging] = useState(null)
  const [overColumn, setOverColumn] = useState(null)

  const columns = useMemo(() => {
    const grouped = Object.fromEntries(TASK_STATUSES.map((s) => [s.value, []]))
    for (const task of tasks) grouped[task.status]?.push(task)
    return grouped
  }, [tasks])

  function handleDrop(e, status) {
    e.preventDefault()
    setOverColumn(null)
    const id = e.dataTransfer.getData('text/plain')
    const task = tasks.find((t) => t._id === id)
    if (task && task.status !== status) onStatusChange(task, status)
    setDragging(null)
  }

  return (
    <div className="-mx-[clamp(16px,3.2vw,40px)] grid snap-x snap-mandatory auto-cols-[min(86vw,320px)] grid-flow-col gap-3 overflow-x-auto px-[clamp(16px,3.2vw,40px)] pb-3 scrollbar-thin sm:snap-none md:auto-cols-[minmax(264px,1fr)]">
      {TASK_STATUSES.map(({ value, label }) => {
        const theme = statusStyle(value)
        const isOver = overColumn === value
        const isSource = dragging?.status === value
        const items = columns[value]

        return (
          <section
            key={value}
            data-status={value}
            className={`flex min-h-80 snap-start flex-col rounded-panel border transition-colors duration-150 ${
              isOver ? `${theme.over} border-dashed` : 'border-transparent bg-surface-2'
            }`}
            onDragOver={(e) => {
              if (!dragging) return
              e.preventDefault()
              e.dataTransfer.dropEffect = 'move'
              if (overColumn !== value) setOverColumn(value)
            }}
            onDragLeave={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget)) setOverColumn(null)
            }}
            onDrop={(e) => handleDrop(e, value)}
            aria-label={`${label}: ${items.length} tapşırıq`}
          >
            <header className="flex h-12 items-center gap-2 pr-2 pl-3.5">
              <span className={`size-2.5 rounded-full ${theme.dot}`} aria-hidden="true" />
              <h3 className="font-sans text-[14px] font-semibold">{label}</h3>
              <Count>{items.length}</Count>
              <span className="flex-1" />
              {canCreate && (
                <button
                  type="button"
                  className="icon-btn icon-btn-sm"
                  onClick={() => onAdd(value)}
                  aria-label={`"${label}" sütununa tapşırıq əlavə et`}
                  title="Tapşırıq əlavə et"
                >
                  <Icon name="plus" size={16} />
                </button>
              )}
            </header>

            <div className="grid max-h-[calc(100dvh-320px)] min-h-30 flex-1 content-start gap-2 overflow-y-auto px-2 pb-2 scrollbar-thin max-md:max-h-none">
              {items.map((task) => (
                <TaskCard
                  key={task._id}
                  task={task}
                  draggable={canDrag(task)}
                  isDragging={dragging?._id === task._id}
                  onOpen={onOpen}
                  onDragStart={setDragging}
                  onDragEnd={() => {
                    setDragging(null)
                    setOverColumn(null)
                  }}
                />
              ))}

              {items.length === 0 &&
                (dragging && !isSource ? (
                  <p className="grid h-24 place-items-center rounded-card border border-dashed border-line-strong text-[13px] text-ink-3">
                    Bura buraxın
                  </p>
                ) : canCreate ? (
                  <button
                    type="button"
                    className="flex h-11 items-center justify-center gap-1.5 rounded-card border border-dashed border-line-strong text-[13px] font-medium text-ink-3 transition-colors hover:border-ink-3 hover:text-ink"
                    onClick={() => onAdd(value)}
                  >
                    <Icon name="plus" size={15} /> Tapşırıq əlavə et
                  </button>
                ) : (
                  <p className="py-6 text-center text-[13px] text-ink-3">Boşdur</p>
                ))}
            </div>
          </section>
        )
      })}
    </div>
  )
}