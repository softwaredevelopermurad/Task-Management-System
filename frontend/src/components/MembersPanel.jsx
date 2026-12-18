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
// MANAGE_ROLES = ["owner", "manager", "admin"] — üzvləri idarə edə bilən rollar.
// getFieldErrors — sahələr üzrə validasiya xətaları; getErrorMessage — ümumi xəta mesajı.
import { MANAGE_ROLES } from '../utils/constants'
import { getErrorMessage, getFieldErrors } from '../utils/errors'
import Avatar from './Avatar'
import { RoleBadge } from './Badges'
import ConfirmDialog from './ConfirmDialog'
import Icon from './Icon'
import { Spinner } from './Spinner'

// Rolun izahı — tooltip-də (title atributu) göstərilir.
const ROLE_HELP = {
  owner: 'Layihəni silə, menecer təyin edə bilər',
  manager: 'Üzvləri və bütün tapşırıqları idarə edir',
  member: 'Tapşırıq yaradır, özünə aid olanları dəyişir',
}

// ─────────────────────────────────────────────────────────────
// AddMemberForm — e-poçtla komandaya üzv əlavə etmə forması.
// canAddManager — yalnız sahib və admin menecer təyin edə bilər.
// ─────────────────────────────────────────────────────────────
function AddMemberForm({ projectId, canAddManager }) {
  const [email, setEmail] = useState('')
  const [role, setRole] = useState('member')
  // reset — mutation-un vəziyyətini (xətanı) sıfırlayır.
  const [addMember, { isLoading, error, reset }] = useAddMemberMutation()
  const toast = useToast()

  // Uğurlu olsa: bildiriş və forma təmizlənir. Xəta olsa catch boşdur — xəta "error"dan oxunub aşağıda göstərilir.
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

  // Əvvəl email sahəsinin xətası, yoxdursa ümumi mesaj (məs. "Bu istifadəçi artıq layihənin üzvüdür.").
  const errorText = error ? getFieldErrors(error).email || getErrorMessage(error) : ''

  return (
    <form className="grid gap-2 border-b border-line p-4 sm:px-5" onSubmit={submit}>
      {/* htmlFor + id — label-ə klik input-u fokuslayır, ekran oxuyucu ikisini əlaqələndirir */}
      <label htmlFor="add-member-email" className="text-[13px] font-medium text-ink-2">
        Komandaya dəvət et
      </label>
      <div className="flex flex-wrap gap-2">
        <div className="relative flex min-w-0 flex-[1_1_240px] items-center">
          <Icon name="user" size={16} className="pointer-events-none absolute left-3 text-ink-3" />
          <input
            id="add-member-email"
            type="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value)
              // Yazmağa başlayanda köhnə xəta mesajı silinir.
              if (error) reset()
            }}
            placeholder="Qeydiyyatdan keçmiş istifadəçinin e-poçtu"
            className="pl-9"
            aria-invalid={Boolean(errorText)}
            required
          />
        </div>
        {/* Menecer variantı yalnız canAddManager olanda */}
        <select value={role} onChange={(e) => setRole(e.target.value)} aria-label="Rol" className="w-auto">
          <option value="member">Üzv</option>
          {canAddManager && <option value="manager">Menecer</option>}
        </select>
        <button type="submit" className="btn btn-primary min-h-10" disabled={isLoading || !email.trim()}>
          {isLoading ? <Spinner size={14} /> : <Icon name="plus" size={16} />}
          Əlavə et
        </button>
      </div>
      {errorText && (
        <small className="field-error">
          <Icon name="alert" size={13} /> {errorText}
        </small>
      )}
    </form>
  )
}

// ─────────────────────────────────────────────────────────────
// MembersPanel — props: project (üzvlərlə birlikdə), myRole (cari istifadəçinin rolu), currentUserId.
// ─────────────────────────────────────────────────────────────
export default function MembersPanel({ project, myRole, currentUserId }) {
  // pending — çıxarılması təsdiq gözləyən üzv; null olanda təsdiq pəncərəsi bağlıdır.
  const [pending, setPending] = useState(null) // { userId, name, isSelf }
  const [updateRole] = useUpdateMemberRoleMutation()
  const [removeMember, { isLoading: removing }] = useRemoveMemberMutation()
  const toast = useToast()
  const navigate = useNavigate()

  // isOwnerLike — sahib və ya sistem admini; canManage — üzv əlavə edə bilər; archived — arxivdə heç nə dəyişmir.
  const isOwnerLike = myRole === 'owner' || myRole === 'admin'
  const canManage = MANAGE_ROLES.includes(myRole)
  const archived = project.status === 'archived'

  // Kimi çıxarmaq olar (backend qaydaları ilə eyni):
  //   • sahibi heç kim çıxara bilməz
  //   • hər kəs özü layihəni tərk edə bilər
  //   • sahib və admin — istənilən üzvü
  //   • menecer — yalnız adi üzvləri
  function canRemove(member) {
    if (member.role === 'owner') return false
    if (member.user._id === currentUserId) return true // özü çıxa bilər
    if (isOwnerLike) return true
    return myRole === 'manager' && member.role === 'member'
  }

  // Rolu dəyiş; nəticə bildirişlə göstərilir. Siyahı projectsApi-dəki tag-lar sayəsində özü yenilənir.
  async function changeRole(userId, role) {
    try {
      await updateRole({ projectId: project._id, userId, role }).unwrap()
      toast.success('Rol dəyişdirildi')
    } catch (err) {
      toast.error(err)
    }
  }

  // Təsdiqdən sonra çıxarma. Özünü çıxarıbsa artıq bu layihəyə girişi yoxdur — layihələr siyahısına keçid.
  async function confirmRemove() {
    try {
      await removeMember({ projectId: project._id, userId: pending.userId }).unwrap()
      toast.success(pending.isSelf ? 'Layihədən çıxdınız' : 'Üzv çıxarıldı')
      // pending null ediləndən sonra isSelf itəcək, ona görə əvvəlcədən yadda saxlanılır.
      const wasSelf = pending.isSelf
      setPending(null)
      if (wasSelf) navigate('/projects', { replace: true })
    } catch (err) {
      toast.error(err)
    }
  }

  // Sahib əvvəldə, sonra menecerlər, sonra üzvlər
  const order = { owner: 0, admin: 1, manager: 2, member: 3 }
  // toSorted — massivin SIRALANMIŞ SURƏTİNİ qaytarır, orijinalı dəyişmir (sort isə yerində dəyişir).
  // RTK Query datası dəyişdirilə bilmədiyi (immutable) üçün bu vacibdir.
  // ?? 9 — naməlum rol ən sona düşür. Qeyd: toSorted 2023-dən əvvəlki brauzerlərdə yoxdur.
  const members = project.members.toSorted((a, b) => (order[a.role] ?? 9) - (order[b.role] ?? 9))

  return (
    <section className="overflow-hidden rounded-panel border border-line" aria-label="Üzvlər">
      {/* Əlavə etmə forması — yalnız idarə hüququ varsa və layihə arxivdə deyilsə */}
      {canManage && !archived && <AddMemberForm projectId={project._id} canAddManager={isOwnerLike} />}

      <ul className="grid">
        {members.map((m) => {
          // isSelf — bu sətir cari istifadəçinin özüdür?
          const isSelf = m.user._id === currentUserId
          return (
            <li
              key={m.user._id}
              className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-line px-4 py-3 last:border-b-0 sm:px-5"
            >
              <Avatar name={m.user.name} size={36} />
              <div className="grid min-w-0 flex-[1_1_180px] leading-snug">
                <strong className="truncate font-semibold">
                  {m.user.name} {isSelf && <span className="font-normal text-ink-3">(siz)</span>}
                </strong>
                <span className="truncate text-[13px] text-ink-2">{m.user.email}</span>
              </div>

              <div className="ml-auto flex items-center gap-1.5">
                {/* Sahib/admin başqalarının rolunu dəyişə bilər (sahibin rolu dəyişmir); digərləri sadəcə nişan görür */}
                {isOwnerLike && m.role !== 'owner' && !archived ? (
                  <select
                    className="select-inline"
                    value={m.role}
                    onChange={(e) => changeRole(m.user._id, e.target.value)}
                    aria-label={`${m.user.name} — rol`}
                    title={ROLE_HELP[m.role]}
                  >
                    <option value="member">Üzv</option>
                    <option value="manager">Menecer</option>
                  </select>
                ) : (
                  <span title={ROLE_HELP[m.role]}>
                    <RoleBadge role={m.role} />
                  </span>
                )}

                {/* Çıxarma düyməsi; icazə yoxdursa eyni ölçüdə boş yer — sətirlər düz düzülsün */}
                {canRemove(m) ? (
                  <button
                    type="button"
                    className="icon-btn icon-btn-sm hover:bg-danger-soft hover:text-danger"
                    onClick={() => setPending({ userId: m.user._id, name: m.user.name, isSelf })}
                    aria-label={isSelf ? 'Layihəni tərk et' : `${m.user.name} adlı üzvü çıxar`}
                    title={isSelf ? 'Layihəni tərk et' : 'Layihədən çıxar'}
                  >
                    <Icon name={isSelf ? 'logout' : 'x'} size={16} />
                  </button>
                ) : (
                  <span className="size-7" aria-hidden="true" />
                )}
              </div>
            </li>
          )
        })}
      </ul>

      {/* Təsdiq pəncərəsi. Boolean(pending) — pending obyektdirsə true, null-dursa false */}
      <ConfirmDialog
        open={Boolean(pending)}
        title={pending?.isSelf ? 'Layihəni tərk et' : 'Üzvü çıxar'}
        message={
          pending?.isSelf
            ? 'Layihədən çıxacaqsınız. Sizə təyin olunmuş tapşırıqlar "təyin edilməyib" olacaq.'
            : `${pending?.name ?? ''} layihədən çıxarılacaq. Ona təyin olunmuş tapşırıqlar "təyin edilməyib" olacaq.`
        }
        confirmLabel={pending?.isSelf ? 'Layihəni tərk et' : 'Üzvü çıxar'}
        danger
        loading={removing}
        onConfirm={confirmRemove}
        onClose={() => setPending(null)}
      />
    </section>
  )
}