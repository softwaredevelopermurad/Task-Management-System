/**
 * components/Comments.jsx — tapşırıq şərhləri (oxu, yaz, redaktə, sil)
 */
// useState — komponentin daxili vəziyyəti. Aşağıdakı hook-lar commentsApi-dən (RTK Query) avtomatik yaradılıb.
import { useState } from 'react'
import {
  useAddCommentMutation,
  useDeleteCommentMutation,
  useGetCommentsQuery,
  useUpdateCommentMutation,
} from '../api/commentsApi'
// useAuth — cari istifadəçi (Redux-dan); useToast — ekranın küncündə bildiriş.
import { useAuth } from '../hooks/useAuth'
import { useToast } from '../hooks/useToast'
import { formatDateTime } from '../utils/format'
import Avatar from './Avatar'
import { Count } from './Badges'
import ConfirmDialog from './ConfirmDialog'
import Icon from './Icon'
import { SectionTitle } from './Page'
import { Skeleton, Spinner } from './Spinner'

// ─────────────────────────────────────────────────────────────
// CommentItem — bir şərh: müəllif, tarix, mətn, redaktə və silmə düymələri.
//   comment   — şərhin datası
//   taskId    — API sorğuları üçün
//   canEdit   — redaktə edə bilər (yalnız müəllif)
//   canDelete — silə bilər (müəllif və ya moderator)
//   readOnly  — arxiv layihəsi: heç nə dəyişmək olmaz
// ─────────────────────────────────────────────────────────────
function CommentItem({ comment, taskId, canEdit, canDelete, readOnly }) {
  // editing — redaktə rejimi açıqdır? text — redaktə olunan mətn (ilkin dəyəri şərhin özüdür).
  // confirmOpen — "Şərhi sil" təsdiq pəncərəsi açıqdır?
  const [editing, setEditing] = useState(false)
  const [text, setText] = useState(comment.content)
  const [confirmOpen, setConfirmOpen] = useState(false)
  // Mutation hook-u [çağırış funksiyası, vəziyyət] qaytarır. "isLoading: saving" — ad dəyişmə:
  // iki mutation-un isLoading-i bir-birinə qarışmasın.
  const [updateComment, { isLoading: saving }] = useUpdateCommentMutation()
  const [deleteComment, { isLoading: deleting }] = useDeleteCommentMutation()
  const toast = useToast()

  // Redaktəni yadda saxla. .unwrap() xəta olanda throw edir, catch-də bildiriş göstərilir.
  // Uğurlu olanda şərhlər siyahısı commentsApi-dəki invalidatesTags sayəsində özü yenilənir.
  async function save() {
    if (!text.trim()) return
    try {
      await updateComment({ taskId, commentId: comment._id, content: text.trim() }).unwrap()
      setEditing(false)
    } catch (err) {
      toast.error(err)
    }
  }

  // Şərhi sil; uğurlu olsa təsdiq pəncərəsi bağlanır.
  async function remove() {
    try {
      await deleteComment({ taskId, commentId: comment._id }).unwrap()
      setConfirmOpen(false)
    } catch (err) {
      toast.error(err)
    }
  }

  // Ləğv: mətni ilkin vəziyyətə qaytar və redaktə rejimindən çıx.
  function cancel() {
    setText(comment.content)
    setEditing(false)
  }

  return (
    // "group" — içəridəki elementlər "group-hover:" ilə bu li-nin hover vəziyyətinə reaksiya verir.
    <li className="group flex gap-3">
      <Avatar name={comment.author?.name} size={30} />
      <div className="grid min-w-0 flex-1 gap-1">
        <div className="flex min-h-7 flex-wrap items-center gap-x-2 gap-y-0.5 text-[13.5px]">
          {/* Müəllifin hesabı silinibsə author boş gəlir — "Silinmiş istifadəçi" yazılır */}
          <strong className="font-semibold">{comment.author?.name ?? 'Silinmiş istifadəçi'}</strong>
          <span className="text-[12.5px] text-ink-3">{formatDateTime(comment.createdAt)}</span>
          {comment.editedAt && <span className="text-[12.5px] text-ink-3">(redaktə edilib)</span>}
          {/* Düymələr — yalnız icazə varsa və redaktə rejimində deyilsə. */}
          {/* Böyük ekranda (sm:) gizlidir (opacity-0); siçan şərhin üstünə gələndə və ya fokusda görünür. */}
          {/* Telefonda hover olmadığı üçün həmişə görünür. */}
          {!readOnly && !editing && (canEdit || canDelete) && (
            <span className="ml-auto flex transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 sm:opacity-0">
              {canEdit && (
                <button
                  type="button"
                  className="icon-btn icon-btn-sm"
                  onClick={() => setEditing(true)}
                  aria-label="Şərhi redaktə et"
                  title="Redaktə et"
                >
                  <Icon name="edit" size={15} />
                </button>
              )}
              {canDelete && (
                <button
                  type="button"
                  className="icon-btn icon-btn-sm hover:bg-danger-soft hover:text-danger"
                  onClick={() => setConfirmOpen(true)}
                  aria-label="Şərhi sil"
                  title="Sil"
                >
                  <Icon name="trash" size={15} />
                </button>
              )}
            </span>
          )}
        </div>

        {/* Redaktə rejimi: textarea + düymələr; əks halda şərhin mətni */}
        {editing ? (
          <div className="grid gap-2">
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                // Ctrl+Enter (Mac-da Cmd+Enter) — yadda saxla.
                if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) save()
                // Esc — ləğv. stopPropagation: Esc yuxarıdakı pəncərəyə (Modal) çatıb onu bağlamasın.
                if (e.key === 'Escape') {
                  e.stopPropagation()
                  cancel()
                }
              }}
              rows={3}
              maxLength={2000}
              autoFocus
              aria-label="Şərhin mətni"
            />
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" className="btn btn-primary btn-sm" onClick={save} disabled={saving || !text.trim()}>
                {saving && <Spinner size={12} />} Yadda saxla
              </button>
              <button type="button" className="btn btn-quiet btn-sm" onClick={cancel}>
                Ləğv et
              </button>
            </div>
          </div>
        ) : (
          // whitespace-pre-wrap — sətir keçidləri saxlanılır; wrap-anywhere — uzun link sətri dağıtmasın.
          <p className="max-w-[68ch] text-[14.5px] leading-relaxed whitespace-pre-wrap wrap-anywhere">
            {comment.content}
          </p>
        )}
      </div>

      {/* Silməni təsdiqləmə pəncərəsi */}
      <ConfirmDialog
        open={confirmOpen}
        title="Şərhi sil"
        message="Bu şərh birdəfəlik silinəcək."
        confirmLabel="Şərhi sil"
        danger
        loading={deleting}
        onConfirm={remove}
        onClose={() => setConfirmOpen(false)}
      />
    </li>
  )
}

// ─────────────────────────────────────────────────────────────
// Comments — tapşırığın şərhləri + yeni şərh forması.
//   taskId        — hansı tapşırıq
//   currentUserId — şərhin müəllifini tanımaq üçün
//   canModerate   — menecer/sahib başqasının şərhini də silə bilər
//   readOnly      — arxiv layihəsi
// ─────────────────────────────────────────────────────────────
export default function Comments({ taskId, currentUserId, canModerate, readOnly }) {
  const { user } = useAuth()
  // Şərhlər avtomatik yüklənir və keşlənir. refetch — "Yenidən cəhd et" düyməsi üçün.
  const { data, isLoading, isError, refetch } = useGetCommentsQuery({ taskId })
  const [addComment, { isLoading: adding }] = useAddCommentMutation()
  const [text, setText] = useState('')
  const toast = useToast()

  // Yeni şərhi göndər. Həm formanın submit-indən (e var), həm Ctrl+Enter-dən (e yoxdur) çağırılır,
  // ona görə "e?.preventDefault()" — e yoxdursa xəta vermir.
  async function submit(e) {
    e?.preventDefault()
    const content = text.trim()
    // Boş mətn və ya artıq göndərilirsə — ikinci dəfə göndərilmir.
    if (!content || adding) return
    try {
      await addComment({ taskId, content }).unwrap()
      setText('')
    } catch (err) {
      toast.error(err)
    }
  }

  // Data hələ gəlməyibsə boş massiv. total — serverin verdiyi ümumi say (yoxdursa siyahının uzunluğu).
  const comments = data?.comments ?? []
  const total = data?.meta?.total ?? comments.length

  return (
    <section className="grid gap-1 border-t border-line pt-5">
      <SectionTitle as="h3">
        Şərhlər {total ? <Count>{total}</Count> : null}
      </SectionTitle>

      {/* Yüklənərkən — şərhin "skeleti" (boz formalar) */}
      {isLoading && (
        <div className="flex gap-3" role="status" aria-label="Şərhlər yüklənir">
          <Skeleton className="size-7.5 rounded-full" />
          <div className="grid flex-1 gap-2 pt-1">
            <Skeleton className="h-3.5 w-40" />
            <Skeleton className="h-3.5 w-full" />
          </div>
        </div>
      )}

      {/* Xəta — mesaj və "Yenidən cəhd et" */}
      {isError && (
        <p className="text-[14px] text-ink-2">
          Şərhləri yükləmək olmadı.{' '}
          <button type="button" className="link-btn" onClick={refetch}>
            Yenidən cəhd et
          </button>
        </p>
      )}

      {/* Hələ şərh yoxdur */}
      {!isLoading && !isError && comments.length === 0 && (
        <p className="pb-2 text-[14px] text-ink-3">
          {readOnly ? 'Şərh yoxdur.' : 'Hələ şərh yoxdur. Sual verin və ya yeniliyi bölüşün.'}
        </p>
      )}

      {comments.length > 0 && (
        <ul className="mb-4 grid gap-5">
          {comments.map((c) => {
            // Redaktə — yalnız müəllifə; silmə — müəllifə və ya moderatora (canModerate).
            const isAuthor = c.author?._id === currentUserId
            return (
              <CommentItem
                key={c._id}
                comment={c}
                taskId={taskId}
                canEdit={isAuthor}
                canDelete={isAuthor || canModerate}
                readOnly={readOnly}
              />
            )
          })}
        </ul>
      )}

      {/* Yeni şərh forması (arxiv layihəsində göstərilmir) */}
      {!readOnly && (
        <form className="flex gap-3" onSubmit={submit}>
          <Avatar name={user?.name} size={30} />
          {/* focus-within — içindəki textarea fokusda olanda bütün qutu vurğulanır */}
          <div className="grid flex-1 overflow-hidden rounded-card border border-line-strong bg-surface transition-[border-color,box-shadow] focus-within:border-accent focus-within:ring-3 focus-within:ring-accent/20">
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                // Ctrl/Cmd + Enter — göndər. Adi Enter isə yeni sətir açır.
                if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) submit()
              }}
              rows={2}
              maxLength={2000}
              placeholder="Şərh yazın…"
              aria-label="Yeni şərh"
              className="min-h-16 resize-none border-0 shadow-none focus:ring-0"
            />
            <div className="flex items-center justify-between gap-2 px-2 pb-2 pl-3">
              <span className="flex items-center gap-1 text-[12px] text-ink-3 max-sm:hidden">
                <kbd className="kbd">Ctrl</kbd>+<kbd className="kbd">Enter</kbd> göndərir
              </span>
              <button type="submit" className="btn btn-primary btn-sm ml-auto" disabled={adding || !text.trim()}>
                {adding ? <Spinner size={12} /> : <Icon name="send" size={14} />} Göndər
              </button>
            </div>
          </div>
        </form>
      )}
    </section>
  )
}