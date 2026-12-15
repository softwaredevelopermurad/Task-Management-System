/**
 * pages/Home.jsx — ana səhifə (dashboard)
 */
import { useState } from 'react'
import { Link } from 'react-router'
import { useGetDashboardQuery } from '../api/dashboardApi'
import { DueDate, PriorityBadge, ProgressBar } from '../components/Badges'
import EmptyState from '../components/EmptyState'
import Icon from '../components/Icon'
import { Page, PageHeader, SectionTitle } from '../components/Page'
import { PageLoader } from '../components/Spinner'
import TaskDetailModal from '../components/TaskDetailModal'
import { useAuth } from '../hooks/useAuth'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { STATUS_STYLES, TASK_STATUSES } from '../utils/constants'
import { getErrorMessage } from '../utils/errors'
import { describeDue } from '../utils/format'

const statCard =
  'grid gap-1.5 rounded-[10px] border border-line bg-surface px-5 py-[18px] text-ink no-underline shadow-card transition hover:-translate-y-px hover:border-accent hover:no-underline'

function greeting() {
  const h = new Date().getHours()
  if (h < 12) return 'Sabahınız xeyir'
  if (h < 18) return 'Günortanız xeyir'
  return 'Axşamınız xeyir'
}

function Stat({ to, label, value, danger, children }) {
  return (
    <Link to={to} className={statCard}>
      <span className="text-[13.5px] font-medium text-ink-2">{label}</span>
      <strong className={`text-[34px] leading-[1.1] font-bold tracking-tight ${danger ? 'text-danger' : ''}`}>
        {value}
      </strong>
      {children}
    </Link>
  )
}

export default function Home() {
  useDocumentTitle('Ana səhifə')
  const { user } = useAuth()
  const { data, isLoading, isError, error, refetch } = useGetDashboardQuery()
  const [openTaskId, setOpenTaskId] = useState(null)

  if (isLoading) return <PageLoader />
  if (isError) {
    return (
      <Page>
        <div className="alert alert-error">
          {getErrorMessage(error)}{' '}
          <button type="button" className="link-btn" onClick={refetch}>
            Yenidən cəhd et
          </button>
        </div>
      </Page>
    )
  }

  const { myTasks, projectCount, dueSoon } = data
  const done = myTasks.byStatus.done ?? 0
  const active = myTasks.total - done
  const progress = myTasks.total ? Math.round((done / myTasks.total) * 100) : 0

  return (
    <Page>
      <PageHeader
        title={`${greeting()}, ${user?.name?.split(' ')[0] ?? ''}`}
        subtitle={active > 0 ? `Sizə təyin olunmuş ${active} aktiv tapşırıq var.` : 'Aktiv tapşırığınız yoxdur.'}
        actions={
          <Link to="/tasks?assignee=me" className="btn btn-primary">
            <Icon name="checklist" size={16} /> Tapşırıqlarım
          </Link>
        }
      />

      <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-3.5">
        <Stat to="/tasks?assignee=me" label="Mənim tapşırıqlarım" value={myTasks.total}>
          <ProgressBar percent={progress} label={`${progress}% tamamlanıb`} />
          <span className="text-[13px] text-ink-2">{progress}% tamamlanıb</span>
        </Stat>
        <Stat
          to="/tasks?assignee=me&overdue=true"
          label="Gecikənlər"
          value={myTasks.overdue}
          danger={myTasks.overdue > 0}
        >
          <span className="text-[13px] text-ink-2">
            {myTasks.overdue ? 'Diqqət tələb edir' : 'Hər şey vaxtındadır'}
          </span>
        </Stat>
        <Stat to="/projects" label="Layihələr" value={projectCount}>
          <span className="text-[13px] text-ink-2">Üzv olduğunuz</span>
        </Stat>
      </div>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,380px),1fr))] gap-4">
        <section className="panel">
          <SectionTitle>Statusa görə</SectionTitle>
          <ul className="grid gap-1">
            {TASK_STATUSES.map((s) => {
              const count = myTasks.byStatus[s.value] ?? 0
              const pct = myTasks.total ? (count / myTasks.total) * 100 : 0
              return (
                <li key={s.value}>
                  <Link
                    to={`/tasks?assignee=me&status=${s.value}`}
                    className="grid grid-cols-[96px_minmax(0,1fr)_32px] items-center gap-3 rounded-[7px] px-2 py-[7px] text-ink no-underline hover:bg-surface-2 hover:no-underline"
                  >
                    <span className="text-sm text-ink-2">{s.label}</span>
                    <span className="h-[9px] overflow-hidden rounded-full bg-surface-2">
                      <span
                        className={`block h-full rounded-full transition-[width] duration-500 ${STATUS_STYLES[s.value].dot}`}
                        style={{ width: `${pct}%` }}
                      />
                    </span>
                    <strong className="text-right">{count}</strong>
                  </Link>
                </li>
              )
            })}
          </ul>
        </section>

        <section className="panel">
          <SectionTitle>
            <Icon name="clock" size={17} /> Yaxın 7 gündə
          </SectionTitle>
          {dueSoon.length === 0 ? (
            <EmptyState icon="calendar" title="Təcili iş yoxdur" text="Yaxın 7 gündə bitməli tapşırığınız yoxdur." />
          ) : (
            <ul className="grid gap-1">
              {dueSoon.map((t) => (
                <li key={t._id}>
                  <button
                    type="button"
                    className="flex w-full items-center gap-2.5 rounded-[7px] px-2.5 py-[9px] text-left hover:bg-surface-2"
                    onClick={() => setOpenTaskId(t._id)}
                  >
                    <span className="grid min-w-0 flex-1">
                      <strong className="truncate font-medium">{t.title}</strong>
                      <span className="text-[13px] text-ink-2">{t.project?.name}</span>
                    </span>
                    <PriorityBadge priority={t.priority} />
                    <DueDate due={describeDue(t.dueDate, t.status)} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {projectCount === 0 && (
        <EmptyState
          icon="folder"
          title="İlk layihənizi yaradın"
          text="Tapşırıqlar layihələrin içində olur. Başlamaq üçün bir layihə yaradın."
          action={
            <Link to="/projects?new=1" className="btn btn-primary">
              <Icon name="plus" size={16} /> Layihə yarat
            </Link>
          }
        />
      )}

      <TaskDetailModal taskId={openTaskId} onClose={() => setOpenTaskId(null)} />
    </Page>
  )
}