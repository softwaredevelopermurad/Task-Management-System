/**
 * components/Comments.jsx — tapşırıq şərhləri (oxu, yaz, redaktə, sil)
 */
import { useState } from 'react'
import {
  useAddCommentMutation,
  useDeleteCommentMutation,
  useGetCommentsQuery,
  useUpdateCommentMutation,
} from '../api/commentsApi'
import { useToast } from '../hooks/useToast'
import { formatDateTime } from '../utils/format'
import Avatar from './Avatar'
import { Count } from './Badges'
import ConfirmDialog from './ConfirmDialog'
import Icon from './Icon'
import { SectionTitle } from './Page'
import { Spinner } from './Spinner'

function CommentItem({ comment, taskId, canEdit, canDelete, readOnly }) {
  const [editing, setEditing] = useState(false)
  const [text, setText] = useState(comment.content)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [updateComment, { isLoading: saving }] = useUpdateCommentMutation()
  const [deleteComment, { isLoading: deleting }] = useDeleteCommentMutation()
  const toast = useToast()

  async function save() {
    if (!text.trim()) return
    try {
      await updateComment({ taskId, commentId: comment._id, content: text.trim() }).unwrap()
      setEditing(false)
    } catch (err) {
      toast.error(err)
    }
  }

  async function remove() {
    try {
      await deleteComment({ taskId, commentId: comment._id }).unwrap()
      setConfirmOpen(false)
    } catch (err) {
      toast.error(err)
    }
  }

  return (
    <li className="flex gap-2.5">
      <Avatar name={comment.author?.name} size={30} />
      <div className="grid min-w-0 flex-1 gap-1">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[13.5px]">
          <strong>{comment.author?.name ?? 'Silinmiş istifadəçi'}</strong>
          <span className="text-ink-2">
            {formatDateTime(comment.createdAt)}
            {comment.editedAt && ' · redaktə edilib'}
          </span>
          {!readOnly && !editing && (canEdit || canDelete) && (
            <span className="ml-auto flex">
              {canEdit && (
                <button
                  type="button"
                  className="icon-btn icon-btn-sm"
                  onClick={() => setEditing(true)}
                  aria-label="Redaktə et"
                >
                  <Icon name="edit" size={15} />
                </button>
              )}
              {canDelete && (
                <button
                  type="button"
                  className="icon-btn icon-btn-sm"
                  onClick={() => setConfirmOpen(true)}
                  aria-label="Sil"
                >
                  <Icon name="trash" size={15} />
                </button>
              )}
            </span>
          )}
        </div>

        {editing ? (
          <div className="grid gap-2">
            <textarea value={text} onChange={(e) => setText(e.target.value)} rows={3} maxLength={2000} autoFocus />
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" className="btn btn-primary btn-sm" onClick={save} disabled={saving || !text.trim()}>
                {saving && <Spinner size={12} />} Yadda saxla
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  setText(comment.content)
                  setEditing(false)
                }}
              >
                Ləğv et
              </button>
            </div>
          </div>
        ) : (
          <p className="text-[14.5px] whitespace-pre-wrap wrap-anywhere">{comment.content}</p>
        )}
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Şərhi sil"
        message="Bu şərh birdəfəlik silinəcək."
        confirmLabel="Sil"
        danger
        loading={deleting}
        onConfirm={remove}
        onClose={() => setConfirmOpen(false)}
      />
    </li>
  )
}

export default function Comments({ taskId, currentUserId, canModerate, readOnly }) {
  const { data, isLoading, isError, refetch } = useGetCommentsQuery({ taskId })
  const [addComment, { isLoading: adding }] = useAddCommentMutation()
  const [text, setText] = useState('')
  const toast = useToast()

  async function submit(e) {
    e?.preventDefault()
    const content = text.trim()
    if (!content || adding) return
    try {
      await addComment({ taskId, content }).unwrap()
      setText('')
    } catch (err) {
      toast.error(err)
    }
  }

  const comments = data?.comments ?? []

  return (
    <section className="border-t border-line pt-4">
      <SectionTitle as="h3">
        <Icon name="message" size={17} /> Şərhlər {data?.meta?.total ? <Count>{data.meta.total}</Count> : null}
      </SectionTitle>

      {isLoading && <Spinner />}
      {isError && (
        <p className="text-ink-2">
          Şərhlər yüklənmədi.{' '}
          <button type="button" className="link-btn" onClick={refetch}>
            Yenidən cəhd et
          </button>
        </p>
      )}

      {!isLoading && !isError && comments.length === 0 && <p className="text-ink-2">Hələ şərh yoxdur.</p>}

      <ul className="mb-3.5 grid gap-3.5">
        {comments.map((c) => {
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

      {!readOnly && (
        <form className="flex items-end gap-2.5" onSubmit={submit}>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) submit()
            }}
            rows={2}
            maxLength={2000}
            placeholder="Şərh yazın… (Ctrl+Enter — göndər)"
            aria-label="Yeni şərh"
          />
          <button type="submit" className="btn btn-primary" disabled={adding || !text.trim()}>
            {adding && <Spinner size={14} />} Göndər
          </button>
        </form>
      )}
    </section>
  )
}