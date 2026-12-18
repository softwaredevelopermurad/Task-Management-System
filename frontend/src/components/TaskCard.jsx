/**
 * components/TaskCard.jsx — Kanban lövhəsindəki tapşırıq kartı
 * Prioritet yığcam "siqnal" kimi göstərilir: kart sakit qalır, təcili olanlar seçilir.
 */
import { describeDue } from '../utils/format'
import Avatar from './Avatar'
import { DueDate, PriorityBadge, Tag } from './Badges'
import Icon from './Icon'

// ─────────────────────────────────────────────────────────────
// TaskCard — props: task, draggable, isDragging (bu kart sürüşdürülür), onOpen(id),
// onDragStart(task), onDragEnd.
// ─────────────────────────────────────────────────────────────
export default function TaskCard({ task, draggable, isDragging, onOpen, onDragStart, onDragEnd }) {
  // due — son tarixin mətni və rəngi (tarix yoxdursa null).
  const due = describeDue(task.dueDate, task.status)
  const done = task.status === 'done'

  return (
    // draggable — brauzerin öz sürüşdürmə imkanı. Sürüşdürülərkən kart solğun və kəsik xətli olur.
    <article
      className={`group rounded-card border bg-surface shadow-card transition-[border-color,box-shadow,opacity,transform] duration-150 ${draggable ? 'cursor-grab active:cursor-grabbing' : ''
        } ${isDragging
          ? 'scale-[0.98] border-dashed border-line-strong opacity-50 shadow-none'
          : 'border-line hover:border-line-strong hover:shadow-raise'
        }`}
      draggable={draggable}
      onDragStart={(e) => {
        // Sürüşdürülən məlumat — tapşırığın id-si; KanbanBoard onDrop-da onu oxuyur.
        e.dataTransfer.setData('text/plain', task._id)
        e.dataTransfer.effectAllowed = 'move'
        onDragStart?.(task)
      }}
      onDragEnd={() => onDragEnd?.()}
    >
      {/* Kartın məzmunu düymədir: klaviatura ilə də (Tab + Enter) açmaq olur. cursor-[inherit] — kursor kartdan gəlir */}
      <button
        type="button"
        className="grid w-full cursor-[inherit] gap-2.5 rounded-card p-3 text-left focus-visible:outline-offset-0"
        onClick={() => onOpen(task._id)}
      >
        <span
          className={`text-[14px] leading-[1.4] font-medium wrap-anywhere ${done ? 'text-ink-2 line-through decoration-ink-3/60' : 'text-ink'
            }`}
        >
          {task.title}
        </span>

        {/* Ən çox 3 teq; artıqdırsa "+N" */}
        {task.tags?.length > 0 && (
          <span className="flex flex-wrap gap-1">
            {task.tags.slice(0, 3).map((tag) => (
              <Tag key={tag}>{tag}</Tag>
            ))}
            {task.tags.length > 3 && <Tag>+{task.tags.length - 3}</Tag>}
          </span>
        )}

        <span className="flex min-h-6 items-center gap-2.5">
          <PriorityBadge priority={task.priority} compact />
          <DueDate due={due} />
          <span className="flex-1" />
          {/* İcraçı varsa avatar, yoxsa kəsik xətli boş dairə */}
          {task.assignee ? (
            <Avatar name={task.assignee.name} size={24} />
          ) : (
            <span
              className="grid size-6 place-items-center rounded-full border border-dashed border-line-strong text-ink-3"
              title="Təyin edilməyib"
            >
              <Icon name="user" size={13} />
            </span>
          )}
        </span>
      </button>
    </article>
  )
}