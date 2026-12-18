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

// ─────────────────────────────────────────────────────────────
// KanbanBoard — props:
//   tasks          — göstəriləcək tapşırıqlar
//   canDrag(task)  — bu kartı sürüşdürmək olarmı (funksiyadır)
//   canCreate      — "+" düymələri görünsün?
//   onOpen(id)     — karta klik
//   onStatusChange(task, status) — kart başqa sütuna atılanda
//   onAdd(status)  — sütunun "+" düyməsi
// Sürüşdürmə üçün kitabxana yoxdur — brauzerin öz HTML5 Drag and Drop API-si işlədilir.
// Bu API toxunuşlu ekranlarda etibarlı işləmir, ona görə telefonda status tapşırığın içindən dəyişdirilir.
// ─────────────────────────────────────────────────────────────
export default function KanbanBoard({ tasks, canDrag, canCreate, onOpen, onStatusChange, onAdd }) {
  // dragging — hazırda sürüşdürülən tapşırıq (yoxdursa null).
  // overColumn — kartın üstündə olduğu sütunun statusu (o sütunu vurğulamaq üçün).
  const [dragging, setDragging] = useState(null)
  const [overColumn, setOverColumn] = useState(null)

  // Tapşırıqlar statuslara görə qruplaşdırılır: { todo: [...], in_progress: [...], ... }.
  // useMemo — hesablama yalnız tasks dəyişəndə təkrarlanır, hər render-də yox.
  const columns = useMemo(() => {
    const grouped = Object.fromEntries(TASK_STATUSES.map((s) => [s.value, []]))
    // "?." — naməlum statuslu tapşırıq (grouped-da belə açar yoxdur) sadəcə ötürülür.
    for (const task of tasks) grouped[task.status]?.push(task)
    return grouped
  }, [tasks])

  // Kart sütuna buraxılanda: kartın id-si dataTransfer-dən oxunur (TaskCard onDragStart-da yazır),
  // tapşırıq tapılır və status həqiqətən dəyişibsə valideynə xəbər verilir.
  function handleDrop(e, status) {
    // preventDefault — brauzerin standart davranışını (məs. buraxılan linki açmaq) dayandırır.
    e.preventDefault()
    setOverColumn(null)
    const id = e.dataTransfer.getData('text/plain')
    const task = tasks.find((t) => t._id === id)
    if (task && task.status !== status) onStatusChange(task, status)
    setDragging(null)
  }

  // Sütunlar yan-yana düzülür (grid-flow-col). Telefonda sütunun eni ekranın ~86%-idir və
  // snap-x snap-mandatory sayəsində sürüşdürəndə sütun ekrana "yapışır".
  // -mx-[...] + px-[...] — lövhə səhifənin kənar boşluqlarına qədər uzanır, scroll kənardan başlayır.
  return (
    <div className="-mx-[clamp(16px,3.2vw,40px)] grid snap-x snap-mandatory auto-cols-[min(86vw,320px)] grid-flow-col gap-3 overflow-x-auto px-[clamp(16px,3.2vw,40px)] pb-3 scrollbar-thin sm:snap-none md:auto-cols-[minmax(264px,1fr)]">
      {/* Hər status üçün bir sütun */}
      {TASK_STATUSES.map(({ value, label }) => {
        // theme — sütunun rəngləri. isOver — kart bu sütunun üstündədir? isSource — kart bu sütundan götürülüb?
        const theme = statusStyle(value)
        const isOver = overColumn === value
        const isSource = dragging?.status === value
        const items = columns[value]

        return (
          // onDragOver — kart sütunun üstündə hərəkət etdikcə dəfələrlə çağırılır;
          // onDragLeave — kart sütundan çıxanda; onDrop — kart buraxılanda.
          <section
            key={value}
            data-status={value}
            className={`flex min-h-80 snap-start flex-col rounded-panel border transition-colors duration-150 ${isOver ? `${theme.over} border-dashed` : 'border-transparent bg-surface-2'
              }`}
            onDragOver={(e) => {
              // Bizim kart deyilsə (məs. fayl sürüşdürülür) — reaksiya vermirik.
              if (!dragging) return
              // preventDefault ŞƏRTDİR: onsuz brauzer bu elementə "drop" etməyə icazə vermir.
              e.preventDefault()
              // Kursor "köçürmə" işarəsini göstərir.
              e.dataTransfer.dropEffect = 'move'
              // Eyni dəyər təkrar yazılmır — lazımsız render olmasın.
              if (overColumn !== value) setOverColumn(value)
            }}
            onDragLeave={(e) => {
              // dragleave sütunun içindəki elementlər arasında keçəndə də baş verir. relatedTarget — kursorun
              // keçdiyi yeni element; o hələ sütunun içindədirsə, vurğu söndürülmür.
              if (!e.currentTarget.contains(e.relatedTarget)) setOverColumn(null)
            }}
            onDrop={(e) => handleDrop(e, value)}
            aria-label={`${label}: ${items.length} tapşırıq`}
          >
            {/* Sütun başlığı: rəngli nöqtə, ad, say və "+" düyməsi */}
            <header className="flex h-12 items-center gap-2 pr-2 pl-3.5">
              <span className={`size-2.5 rounded-full ${theme.dot}`} aria-hidden="true" />
              <h3 className="font-sans text-[14px] font-semibold">{label}</h3>
              <Count>{items.length}</Count>
              {/* flex-1 — boş yeri tutur, "+" düyməsini sağa itələyir */}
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

            {/* Kartlar siyahısı: böyük ekranda öz daxilində scroll olur (max-h), telefonda (max-md) hündürlük məhdud deyil */}
            <div className="grid max-h-[calc(100dvh-320px)] min-h-30 flex-1 content-start gap-2 overflow-y-auto px-2 pb-2 scrollbar-thin max-md:max-h-none">
              {/* draggable — kartı sürüşdürmək olarmı (icazədən asılıdır). */}
              {/* onDragStart={setDragging} — TaskCard tapşırığın özünü ötürür, biz onu state-ə yazırıq. */}
              {/* onDragEnd — sürüşdürmə bitəndə (buraxanda və ya ləğv edəndə) hər şey sıfırlanır. */}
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

              {/* Sütun boşdursa: */}
              {/*   • kart sürüşdürülür və bu başqa sütundursa — "Bura buraxın" */}
              {/*   • yaratmaq icazəsi varsa — "Tapşırıq əlavə et" düyməsi */}
              {/*   • yoxsa — "Boşdur" */}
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