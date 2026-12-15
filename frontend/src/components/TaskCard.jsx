/**
 * components/TaskCard.jsx — Kanban lövhəsindəki tapşırıq kartı
 */
import { describeDue } from '../utils/format'
import Avatar from './Avatar'
import { DueDate, PriorityBadge, Tag } from './Badges'
import Icon from './Icon'

export default function TaskCard({ task, draggable, isDragging, onOpen, onDragStart, onDragEnd }) {
  const due = describeDue(task.dueDate, task.status)

  return (
    <article
      className={`rounded-[7px] border border-line bg-surface shadow-card transition hover:border-line-strong ${
        draggable ? 'cursor-grab' : ''
      } ${isDragging ? 'opacity-40' : ''}`}
      draggable={draggable}
      onDragStart={(e) => {
        e.dataTransfer.setData('text/plain', task._id)
        e.dataTransfer.effectAllowed = 'move'
        onDragStart?.(task)
      }}
      onDragEnd={() => onDragEnd?.()}
    >
      <button
        type="button"
        className="grid w-full cursor-[inherit] gap-[9px] p-3 text-left"
        onClick={() => onOpen(task._id)}
      >
        <span className="leading-[1.35] font-medium wrap-anywhere">{task.title}</span>

        {task.tags?.length > 0 && (
          <span className="flex flex-wrap gap-[5px]">
            {task.tags.slice(0, 3).map((tag) => (
              <Tag key={tag}>{tag}</Tag>
            ))}
          </span>
        )}

        <span className="flex items-center gap-2">
          <PriorityBadge priority={task.priority} />
          <DueDate due={due} icon />
          <span className="flex-1" />
          {task.assignee ? (
            <Avatar name={task.assignee.name} size={24} />
          ) : (
            <span
              className="grid size-6 place-items-center rounded-full border border-dashed border-line-strong text-ink-3"
              title="Təyin edilməyib"
            >
              <Icon name="user" size={14} />
            </span>
          )}
        </span>
      </button>
    </article>
  )
}