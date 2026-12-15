/**
 * components/MembersPanel.jsx
 * ------------------------------------------------------------
 * Layihə üzvləri: siyahı, əlavə etmə, rol dəyişmə, çıxarma, layihəni tərk etmə.
 * İcazə qaydaları backend-dəki ilə eynidir (utils/projectAccess.js).
 */
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { useAddMemberMutation, useRemoveMemberMutation, useUpdateMemberRoleMutation } from '../api/projectsApi'
import { useToast } from '../hooks/useToast'
import { MANAGE_ROLES } from '../utils/constants'
import { getErrorMessage, getFieldErrors } from '../utils/errors'
import Avatar from './Avatar'
import { Count, RoleBadge } from './Badges'
import ConfirmDialog from './ConfirmDialog'
import Icon from './Icon'
import { SectionTitle } from './Page'
import { Spinner } from './Spinner'

function AddMemberForm({ projectId, canAddManager }) {
  const [email, setEmail] = useState('')
  const [role, setRole] = useState('member')
  const [addMember, { isLoading, error, reset }] = useAddMemberMutation()
  const toast = useToast()

  async function submit(e) {
    e.preventDefault()
    if (!email.trim()) return
    try {
      await addMember({ projectId, email: email.trim(), role }).unwrap()
      toast.success('Üzv əlavə edildi')
      setEmail('')
      setRole('member')
    } catch {
      // aşağıda göstərilir
    }
  }

  const errorText = error ? getFieldErrors(error).email || getErrorMessage(error) : ''

  return (
    <form className="mb-4 grid gap-1.5" onSubmit={submit}>
      <div className="flex flex-wrap gap-2">
        <input
          type="email"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value)
            if (error) reset()
          }}
          placeholder="istifadeci@mail.com"
          className="w-auto flex-[1_1_220px]"
          aria-label="Üzvün e-poçtu"
          required
        />
        <select value={role} onChange={(e) => setRole(e.target.value)} aria-label="Rol" className="w-auto">
          <option value="member">Üzv</option>
          {canAddManager && <option value="manager">Menecer</option>}
        </select>
        <button type="submit" className="btn btn-primary" disabled={isLoading || !email.trim()}>
          {isLoading ? <Spinner size={14} /> : <Icon name="plus" size={16} />}
          Əlavə et
        </button>
      </div>
      {errorText && <small className="field-error">{errorText}</small>}
    </form>
  )
}

export default function MembersPanel({ project, myRole, currentUserId }) {
  const [pending, setPending] = useState(null) // { userId, name, isSelf }
  const [updateRole] = useUpdateMemberRoleMutation()
  const [removeMember, { isLoading: removing }] = useRemoveMemberMutation()
  const toast = useToast()
  const navigate = useNavigate()

  const isOwnerLike = myRole === 'owner' || myRole === 'admin'
  const canManage = MANAGE_ROLES.includes(myRole)
  const archived = project.status === 'archived'

  function canRemove(member) {
    if (member.role === 'owner') return false
    if (member.user._id === currentUserId) return true // özü çıxa bilər
    if (isOwnerLike) return true
    return myRole === 'manager' && member.role === 'member'
  }

  async function changeRole(userId, role) {
    try {
      await updateRole({ projectId: project._id, userId, role }).unwrap()
      toast.success('Rol dəyişdirildi')
    } catch (err) {
      toast.error(err)
    }
  }

  async function confirmRemove() {
    try {
      await removeMember({ projectId: project._id, userId: pending.userId }).unwrap()
      toast.success(pending.isSelf ? 'Layihədən çıxdınız' : 'Üzv çıxarıldı')
      const wasSelf = pending.isSelf
      setPending(null)
      if (wasSelf) navigate('/projects', { replace: true })
    } catch (err) {
      toast.error(err)
    }
  }

  return (
    <section className="panel">
      <SectionTitle as="h3">
        <Icon name="users" size={17} /> Üzvlər <Count>{project.members.length}</Count>
      </SectionTitle>

      {canManage && !archived && <AddMemberForm projectId={project._id} canAddManager={isOwnerLike} />}

      <ul className="grid">
        {project.members.map((m) => {
          const isSelf = m.user._id === currentUserId
          return (
            <li key={m.user._id} className="flex items-center gap-3 border-t border-line py-[11px]">
              <Avatar name={m.user.name} size={34} />
              <div className="grid min-w-0 flex-1">
                <strong>
                  {m.user.name} {isSelf && <span className="text-ink-2">(siz)</span>}
                </strong>
                <span className="truncate text-[13px] text-ink-2">{m.user.email}</span>
              </div>

              {isOwnerLike && m.role !== 'owner' && !archived ? (
                <select
                  className="select-inline"
                  value={m.role}
                  onChange={(e) => changeRole(m.user._id, e.target.value)}
                  aria-label={`${m.user.name} rolu`}
                >
                  <option value="member">Üzv</option>
                  <option value="manager">Menecer</option>
                </select>
              ) : (
                <RoleBadge role={m.role} />
              )}

              {canRemove(m) && (
                <button
                  type="button"
                  className="icon-btn icon-btn-sm"
                  onClick={() => setPending({ userId: m.user._id, name: m.user.name, isSelf })}
                  aria-label={isSelf ? 'Layihəni tərk et' : `${m.user.name} adlı üzvü çıxar`}
                  title={isSelf ? 'Layihəni tərk et' : 'Çıxar'}
                >
                  <Icon name={isSelf ? 'logout' : 'x'} size={16} />
                </button>
              )}
            </li>
          )
        })}
      </ul>

      <ConfirmDialog
        open={Boolean(pending)}
        title={pending?.isSelf ? 'Layihəni tərk et' : 'Üzvü çıxar'}
        message={
          pending?.isSelf
            ? 'Layihədən çıxacaqsınız. Sizə təyin olunmuş tapşırıqlar "təyin edilməyib" olacaq.'
            : `${pending?.name ?? ''} layihədən çıxarılacaq. Ona təyin olunmuş tapşırıqlar "təyin edilməyib" olacaq.`
        }
        confirmLabel={pending?.isSelf ? 'Tərk et' : 'Çıxar'}
        danger
        loading={removing}
        onConfirm={confirmRemove}
        onClose={() => setPending(null)}
      />
    </section>
  )
}