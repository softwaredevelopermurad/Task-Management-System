/**
 * pages/Home.jsx — ana səhifə
 * Əsas sual: "Bu gün nə etməliyəm?"
 *
 * İki vəziyyət:
 *  - Tapşırığınız var  → işinizin axını (mərhələlər üzrə bölgü) + günlərə görə gündəm
 *  - Hələ tapşırıq yox → "İşə başlayın": 3 addım (layihə → tapşırıq → komanda),
 *                         hər addım real dataya görə özü "hazır" olur
 */
import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { useGetDashboardQuery } from '../api/dashboardApi'
import { useGetProjectsQuery } from '../api/projectsApi'
import { ProjectMark } from '../components/Avatar'
import { DueDate, FlowBar, PriorityBadge, StatusDot } from '../components/Badges'
import EmptyState from '../components/EmptyState'
import Icon from '../components/Icon'
import { Page, PageHeader, SectionTitle } from '../components/Page'
import { Skeleton } from '../components/Spinner'
import TaskDetailModal from '../components/TaskDetailModal'
import { useAuth } from '../hooks/useAuth'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { statusStyle, TASK_STATUSES } from '../utils/constants'
import { getErrorMessage } from '../utils/errors'
import { describeDue } from '../utils/format'

function greeting() {
  const h = new Date().getHours()
  if (h < 5) return 'Gecəniz xeyrə qalsın'
  if (h < 12) return 'Sabahınız xeyir'
  if (h < 18) return 'Günortanız xeyir'
  return 'Axşamınız xeyir'
}

// Bəzi brauzerlərdə "az" lokalı yoxdur — adları özümüz yazırıq
const WEEKDAYS = ['Bazar', 'Bazar ertəsi', 'Çərşənbə axşamı', 'Çərşənbə', 'Cümə axşamı', 'Cümə', 'Şənbə']
const MONTHS = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avqust', 'sentyabr', 'oktyabr', 'noyabr', 'dekabr']

function today() {
  const d = new Date()
  return `${WEEKDAYS[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()]}`
}

const DAY = 864e5
const startOfDay = (d) => new Date(new Date(d).setHours(0, 0, 0, 0))

/** Gündəm qrupları: Gecikir → Bu gün → Sabah → Bu həftə */
function groupByDay(tasks) {
  const groups = [
    { key: 'overdue', label: 'Gecikir', tone: 'text-danger', items: [] },
    { key: 'today', label: 'Bu gün', tone: 'text-ink', items: [] },
    { key: 'tomorrow', label: 'Sabah', tone: 'text-ink', items: [] },
    { key: 'later', label: 'Bu həftə', tone: 'text-ink', items: [] },
  ]
  const base = startOfDay(Date.now())
  for (const t of tasks) {
    const diff = Math.round((startOfDay(t.dueDate) - base) / DAY)
    const g = diff < 0 ? 0 : diff === 0 ? 1 : diff === 1 ? 2 : 3
    groups[g].items.push(t)
  }
  return groups.filter((g) => g.items.length)
}

function HomeSkeleton() {
  return (
    <Page>
      <div className="grid gap-2">
        <Skeleton className="h-8 w-72" />
        <Skeleton className="h-4 w-48" />
      </div>
      <Skeleton className="h-42 w-full rounded-panel" />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Skeleton className="h-72 rounded-panel" />
        <Skeleton className="h-72 rounded-panel" />
      </div>
    </Page>
  )
}

/* ---------------- Yeni istifadəçi: İşə başlayın ---------------- */

function Step({ number, done, title, text, action }) {
  return (
    <li
      className={`grid content-start gap-3 rounded-card border p-4 transition-colors ${
        done ? 'border-transparent bg-surface-2' : 'border-line bg-surface'
      }`}
    >
      <div className="flex items-center gap-2.5">
        {done ? (
          <span className="grid size-7 place-items-center rounded-full bg-success text-white dark:text-[#06210f]">
            <Icon name="check" size={15} stroke={2.4} />
          </span>
        ) : (
          <span className="grid size-7 place-items-center rounded-full border border-line-strong font-display text-[13px] font-bold text-ink-2 tabular-nums">
            {number}
          </span>
        )}
        <strong className={`font-semibold ${done ? 'text-ink-2 line-through decoration-ink-3/50' : ''}`}>
          {title}
        </strong>
      </div>
      <p className="text-[13.5px] leading-relaxed text-ink-2">{text}</p>
      <div className="mt-auto">
        {done ? <span className="text-[13px] font-medium text-success">Hazırdır</span> : action}
      </div>
    </li>
  )
}

function GettingStarted({ projects }) {
  const first = projects[0]
  const steps = [
    {
      title: 'Layihə yaradın',
      text: 'Tapşırıqlar layihələrin içində olur. Hər iş istiqaməti üçün ayrıca layihə açın.',
      done: projects.length > 0,
      action: (
        <Link to="/projects?new=1" className="btn btn-primary btn-sm">
          <Icon name="plus" size={15} /> Layihə yarat
        </Link>
      ),
    },
    {
      title: 'Özünüzə tapşırıq təyin edin',
      text: 'Layihədə "Tapşırıq əlavə et" düyməsini basın və icraçı olaraq özünüzü seçin.',
      done: false,
      action: first ? (
        <Link to={`/projects/${first._id}`} className="btn btn-ghost btn-sm">
          <ProjectMark name={first.name} size={18} />
          <span className="max-w-40 truncate">{first.name}</span>
        </Link>
      ) : (
        <span className="text-[13px] text-ink-3">Əvvəlcə layihə yaradın</span>
      ),
    },
    {
      title: 'Komandanı dəvət edin',
      text: 'Layihənin "Üzvlər" bölməsində həmkarlarınızı e-poçtla əlavə edin.',
      done: projects.some((p) => (p.memberCount ?? 1) > 1),
      action: first ? (
        <Link to={`/projects/${first._id}?tab=members`} className="btn btn-ghost btn-sm">
          <Icon name="users" size={15} /> Üzv əlavə et
        </Link>
      ) : (
        <span className="text-[13px] text-ink-3">Əvvəlcə layihə yaradın</span>
      ),
    },
  ]
  const doneCount = steps.filter((s) => s.done).length

  return (
    <section className="grid gap-5 rounded-panel border border-line p-5 sm:p-6" aria-labelledby="start-title">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="grid max-w-[60ch] gap-1">
          <h2 id="start-title" className="text-[20px] leading-tight font-bold tracking-[-0.02em]">
            İşə başlayın
          </h2>
          <p className="text-[14px] text-ink-2">
            Sizə hələ tapşırıq təyin olunmayıb. Bu addımlardan sonra burada işinizin gedişatı və yaxın son tarixlər
            görünəcək.
          </p>
        </div>
        <div className="grid min-w-40 gap-1.5">
          <span className="text-[13px] text-ink-2 tabular-nums">
            <strong className="font-semibold text-ink">{doneCount}</strong> / {steps.length} addım
          </span>
          <span className="flex gap-1" aria-hidden="true">
            {steps.map((s) => (
              <span key={s.title} className={`h-1.5 flex-1 rounded-full ${s.done ? 'bg-success' : 'bg-surface-3'}`} />
            ))}
          </span>
        </div>
      </div>

      <ol className="grid gap-3 md:grid-cols-3">
        {steps.map((s, i) => (
          <Step key={s.title} number={i + 1} {...s} />
        ))}
      </ol>
    </section>
  )
}

/* ---------------- Layihələr siyahısı ---------------- */

function ProjectList({ projects, total }) {
  return (
    <section aria-labelledby="projects-title">
      <SectionTitle
        action={
          <Link to="/projects" className="text-[13px] font-medium text-ink-2 hover:text-ink">
            Hamısı ({total})
          </Link>
        }
      >
        <span id="projects-title">Layihələrim</span>
      </SectionTitle>
      <ul className="overflow-hidden rounded-panel border border-line">
        {projects.map((p) => (
          <li key={p._id} className="border-b border-line last:border-b-0">
            <Link
              to={`/projects/${p._id}`}
              className="flex items-center gap-3 px-3.5 py-2.5 text-ink no-underline transition-colors hover:bg-surface-2 hover:no-underline"
            >
              <ProjectMark name={p.name} size={28} />
              <span className="grid min-w-0 flex-1">
                <span className="truncate font-medium">{p.name}</span>
                {p.description && <span className="truncate text-[12.5px] text-ink-3">{p.description}</span>}
              </span>
              {p.memberCount != null && (
                <span className="inline-flex items-center gap-1 text-[12.5px] text-ink-3" title="Üzvlərin sayı">
                  <Icon name="users" size={14} /> {p.memberCount}
                </span>
              )}
              <Icon name="chevronRight" size={16} className="text-ink-3" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

/* ---------------- Səhifə ---------------- */

export default function Home() {
  useDocumentTitle('Ana səhifə')
  const { user } = useAuth()
  const { data, isLoading, isError, error, refetch } = useGetDashboardQuery()
  // Yan menyu ilə eyni sorğu — keşdən gəlir
  const { data: projectsData } = useGetProjectsQuery({ limit: 100, sort: 'name' })
  const [openTaskId, setOpenTaskId] = useState(null)

  const agenda = useMemo(() => groupByDay(data?.dueSoon ?? []), [data?.dueSoon])

  if (isLoading) return <HomeSkeleton />
  if (isError) {
    return (
      <Page>
        <div className="alert alert-error">
          <Icon name="alert" size={17} className="mt-px" />
          <span>
            {getErrorMessage(error)}{' '}
            <button type="button" className="link-btn" onClick={refetch}>
              Yenidən cəhd et
            </button>
          </span>
        </div>
      </Page>
    )
  }

  const { myTasks, projectCount, dueSoon } = data
  const done = myTasks.byStatus.done ?? 0
  const active = myTasks.total - done
  const progress = myTasks.total ? Math.round((done / myTasks.total) * 100) : 0
  const activeProjects = (projectsData?.projects ?? []).filter((p) => p.status !== 'archived')
  const firstName = user?.name?.split(' ')[0] ?? ''
  const isNew = myTasks.total === 0

  return (
    <Page>
      <PageHeader
        title={`${greeting()}, ${firstName}`}
        subtitle={today()}
        actions={
          !isNew && (
            <Link to="/tasks?assignee=me" className="btn btn-ghost">
              <Icon name="checklist" size={16} /> Bütün tapşırıqlarım
            </Link>
          )
        }
      />

      {isNew ? (
        <>
          <GettingStarted projects={activeProjects} />
          {activeProjects.length > 0 && (
            <ProjectList projects={activeProjects.slice(0, 6)} total={projectCount || activeProjects.length} />
          )}
        </>
      ) : (
        <>
          {/* İşimin axını */}
          <section className="grid gap-5 rounded-panel border border-line p-5 sm:p-6" aria-labelledby="flow-title">
            <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
              <div className="grid gap-1">
                <h2 id="flow-title" className="font-sans text-[15px] font-semibold">
                  Mənə təyin olunanlar
                </h2>
                <p className="text-[14px] text-ink-2">
                  {active > 0
                    ? `${active} aktiv tapşırıq, ${myTasks.total} tapşırıqdan ${done}-i tamamlanıb.`
                    : 'Bütün tapşırıqlarınız tamamlanıb.'}
                </p>
              </div>
              <p className="font-display text-[28px] leading-none font-bold tracking-[-0.03em] tabular-nums">
                {progress}%
                <span className="ml-1.5 font-sans text-[13px] font-medium tracking-normal text-ink-3">hazır</span>
              </p>
            </div>

            <FlowBar counts={myTasks.byStatus} height={12} label="Tapşırıqlarımın mərhələlər üzrə bölgüsü" />

            <ul className="-mx-2 grid grid-cols-2 gap-1 sm:grid-cols-4">
              {TASK_STATUSES.map((s) => (
                <li key={s.value}>
                  <Link
                    to={`/tasks?assignee=me&status=${s.value}`}
                    className="grid gap-1 rounded-card px-2 py-2 text-ink no-underline transition-colors hover:bg-surface-2 hover:no-underline"
                  >
                    <span className="flex items-center gap-2 text-[13px] text-ink-2">
                      <span className={`size-2 rounded-full ${statusStyle(s.value).dot}`} aria-hidden="true" />
                      {s.label}
                    </span>
                    <strong className="font-display text-[24px] leading-tight font-bold tracking-[-0.02em] tabular-nums">
                      {myTasks.byStatus[s.value] ?? 0}
                    </strong>
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
            {/* Gündəm */}
            <section aria-labelledby="agenda-title">
              <SectionTitle
                action={
                  dueSoon.length > 0 && <span className="text-[13px] text-ink-3">{dueSoon.length} tapşırıq</span>
                }
              >
                <span id="agenda-title">Yaxın 7 gün</span>
              </SectionTitle>

              {dueSoon.length === 0 ? (
                <div className="flex items-center gap-3.5 rounded-panel border border-dashed border-line-strong px-4 py-4">
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-surface-3 text-ink-3">
                    <Icon name="calendar" size={18} />
                  </span>
                  <span className="grid">
                    <strong className="font-semibold">Bu həftə son tarix yoxdur</strong>
                    <span className="text-[13.5px] text-ink-2">
                      Yaxın 7 gündə bitməli tapşırığınız yoxdur.{' '}
                      <Link to="/tasks?assignee=me">Tapşırıqlarıma bax</Link>
                    </span>
                  </span>
                </div>
              ) : (
                <div className="grid gap-4">
                  {agenda.map((group) => (
                    <div key={group.key}>
                      <h3 className={`mb-1 px-1 font-sans text-[13px] font-semibold ${group.tone}`}>
                        {group.label} <span className="font-normal text-ink-3">{group.items.length}</span>
                      </h3>
                      <ul className="overflow-hidden rounded-panel border border-line">
                        {group.items.map((t) => (
                          <li key={t._id} className="border-b border-line last:border-b-0">
                            <button
                              type="button"
                              className="flex w-full items-center gap-3 px-3.5 py-3 text-left transition-colors hover:bg-surface-2"
                              onClick={() => setOpenTaskId(t._id)}
                            >
                              <StatusDot status={t.status} />
                              <span className="grid min-w-0 flex-1 gap-0.5">
                                <span className="truncate text-[14.5px] font-medium">{t.title}</span>
                                <span className="flex min-w-0 items-center gap-1.5 text-[13px] text-ink-2">
                                  <ProjectMark name={t.project?.name} size={16} />
                                  <span className="truncate">{t.project?.name}</span>
                                </span>
                              </span>
                              <PriorityBadge priority={t.priority} compact />
                              <span className="w-23 text-right max-sm:hidden">
                                <DueDate due={describeDue(t.dueDate, t.status)} />
                              </span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <div className="grid gap-5">
              {/* Gecikənlər */}
              {myTasks.overdue > 0 ? (
                <Link
                  to="/tasks?assignee=me&overdue=true"
                  className="group flex items-center gap-3.5 rounded-panel border border-danger/25 bg-danger-soft p-4 text-ink no-underline hover:no-underline"
                >
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-danger text-white dark:text-[#2a0907]">
                    <Icon name="alert" size={19} />
                  </span>
                  <span className="grid flex-1">
                    <strong className="font-semibold text-danger">{myTasks.overdue} tapşırığın vaxtı keçib</strong>
                    <span className="text-[13.5px] text-ink-2">Son tarixi dəyişin və ya bu gün bitirin</span>
                  </span>
                  <Icon
                    name="chevronRight"
                    size={18}
                    className="text-danger transition-transform group-hover:translate-x-0.5"
                  />
                </Link>
              ) : (
                <div className="flex items-center gap-3.5 rounded-panel border border-line p-4">
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-success-soft text-success">
                    <Icon name="checkCircle" size={20} />
                  </span>
                  <span className="grid">
                    <strong className="font-semibold">Gecikən tapşırıq yoxdur</strong>
                    <span className="text-[13.5px] text-ink-2">Hər şey vaxtındadır</span>
                  </span>
                </div>
              )}

              {activeProjects.length > 0 && (
                <ProjectList projects={activeProjects.slice(0, 5)} total={projectCount || activeProjects.length} />
              )}
            </div>
          </div>
        </>
      )}

      {projectCount === 0 && activeProjects.length === 0 && !isNew && (
        <div className="rounded-panel border border-dashed border-line-strong">
          <EmptyState
            icon="folder"
            title="İlk layihənizi yaradın"
            text="Tapşırıqlar layihələrin içində olur. Layihə yaradın və komandanızı dəvət edin."
            action={
              <Link to="/projects?new=1" className="btn btn-primary">
                <Icon name="plus" size={16} /> Layihə yarat
              </Link>
            }
          />
        </div>
      )}

      <TaskDetailModal taskId={openTaskId} onClose={() => setOpenTaskId(null)} />
    </Page>
  )
}