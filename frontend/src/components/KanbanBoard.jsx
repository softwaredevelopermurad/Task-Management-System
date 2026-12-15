/**
 * components/KanbanBoard.jsx
 * ------------------------------------------------------------
 * 4 sütunlu lövhə. Kartı bir sütundan digərinə sürüşdürəndə status dəyişir.
 * Dəyişiklik ekranda dərhal görünür (optimistic update — api/tasksApi.js).
 * Mobil cihazlarda sürüşdürmə əvəzinə tapşırığı açıb statusu seçmək olar.
 */
import { useMemo, useState } from 'react'
import { STATUS_STYLES, TASK_STATUSES } from '../utils/constants'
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
    <div className="grid grid-cols-[repeat(4,minmax(250px,1fr))] gap-3.5 overflow-x-auto pb-1.5">
      {TASK_STATUSES.map(({ value, label }) => (
        <section
          key={value}
          data-status={value}
          className={`flex min-h-[300px] flex-col rounded-[10px] border transition-colors ${
            overColumn === value ? STATUS_STYLES[value].over : 'border-line bg-surface-2'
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
          aria-label={label}
        >
          <header className="flex items-center gap-2 py-3 pr-2.5 pl-3.5">
            <span className={`size-[9px] rounded-full ${STATUS_STYLES[value].dot}`} aria-hidden="true" />
            <h3 className="flex-1 text-sm font-semibold">{label}</h3>
            <Count>{columns[value].length}</Count>
            {canCreate && (
              <button
                type="button"
                className="icon-btn icon-btn-sm"
                onClick={() => onAdd(value)}
                aria-label={`${label} sütununa tapşırıq əlavə et`}
                title="Tapşırıq əlavə et"
              >
                <Icon name="plus" size={16} />
              </button>
            )}
          </header>

          <div className="grid max-h-[calc(100vh-300px)] min-h-[120px] flex-1 content-start gap-2 overflow-y-auto px-2.5 pb-3">
            {columns[value].map((task) => (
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
            {columns[value].length === 0 && <p className="py-6 text-center text-[13px] text-ink-3">Boşdur</p>}
          </div>
        </section>
      ))}
    </div>
  )
}