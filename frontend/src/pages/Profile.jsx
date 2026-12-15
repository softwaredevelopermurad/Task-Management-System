/**
 * pages/Profile.jsx — profil, şifrə dəyişmə, bütün cihazlardan çıxış
 */
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { useLogoutAllMutation } from '../api/authApi'
import { useChangePasswordMutation, useUpdateMeMutation } from '../api/usersApi'
import Avatar from '../components/Avatar'
import ConfirmDialog from '../components/ConfirmDialog'
import { Page, PageHeader, SectionTitle } from '../components/Page'
import { Spinner } from '../components/Spinner'
import { useAuth } from '../hooks/useAuth'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { useToast } from '../hooks/useToast'
import { getErrorMessage, getFieldErrors } from '../utils/errors'

function ProfileForm({ user }) {
  const [name, setName] = useState(user?.name ?? '')
  const [updateMe, { isLoading, error }] = useUpdateMeMutation()
  const toast = useToast()

  async function submit(e) {
    e.preventDefault()
    if (name.trim().length < 2) return
    try {
      await updateMe({ name: name.trim() }).unwrap()
      toast.success('Profil yeniləndi')
    } catch {
      // aşağıda göstərilir
    }
  }

  return (
    <form className="panel grid gap-4" onSubmit={submit}>
      <SectionTitle>Şəxsi məlumatlar</SectionTitle>
      <div className="flex items-center gap-3.5">
        <Avatar name={user?.name} size={56} />
        <div className="grid justify-items-start gap-0.5">
          <strong>{user?.name}</strong>
          <span className="text-ink-2">{user?.email}</span>
          {user?.role === 'admin' && <span className="badge border-transparent bg-danger-soft text-danger">Admin</span>}
        </div>
      </div>
      {error && <div className="alert alert-error">{getErrorMessage(error)}</div>}
      <label className="field">
        <span>Ad, soyad</span>
        <input value={name} onChange={(e) => setName(e.target.value)} minLength={2} maxLength={50} required />
      </label>
      <label className="field">
        <span>E-poçt</span>
        <input value={user?.email ?? ''} disabled />
        <small className="hint">E-poçtu dəyişmək mümkün deyil</small>
      </label>
      <div className="flex justify-end">
        <button
          type="submit"
          className="btn btn-primary"
          disabled={isLoading || name.trim() === user?.name || name.trim().length < 2}
        >
          {isLoading && <Spinner size={14} />} Yadda saxla
        </button>
      </div>
    </form>
  )
}

function PasswordForm() {
  const empty = { currentPassword: '', newPassword: '', confirm: '' }
  const [form, setForm] = useState(empty)
  const [localError, setLocalError] = useState('')
  const [changePassword, { isLoading, error }] = useChangePasswordMutation()
  const toast = useToast()

  const set = (field) => (e) => setForm((v) => ({ ...v, [field]: e.target.value }))

  async function submit(e) {
    e.preventDefault()
    const { currentPassword, newPassword, confirm } = form
    if (newPassword.length < 8 || !/[A-Za-z]/.test(newPassword) || !/\d/.test(newPassword)) {
      setLocalError('Yeni şifrə ən azı 8 simvol, bir hərf və bir rəqəmdən ibarət olmalıdır')
      return
    }
    if (newPassword !== confirm) {
      setLocalError('Şifrələr eyni deyil')
      return
    }
    setLocalError('')
    try {
      await changePassword({ currentPassword, newPassword }).unwrap()
      toast.success('Şifrə dəyişdirildi. Digər cihazlardakı sessiyalar bağlandı.')
      setForm(empty)
    } catch {
      // aşağıda göstərilir
    }
  }

  const serverErrors = getFieldErrors(error)
  const message =
    localError || serverErrors.newPassword || serverErrors.currentPassword || (error ? getErrorMessage(error) : '')

  return (
    <form className="panel grid gap-4" onSubmit={submit}>
      <SectionTitle>Şifrəni dəyiş</SectionTitle>
      {message && <div className="alert alert-error">{message}</div>}
      <label className="field">
        <span>Hazırkı şifrə</span>
        <input
          type="password"
          value={form.currentPassword}
          onChange={set('currentPassword')}
          autoComplete="current-password"
          required
        />
      </label>
      <label className="field">
        <span>Yeni şifrə</span>
        <input
          type="password"
          value={form.newPassword}
          onChange={set('newPassword')}
          autoComplete="new-password"
          maxLength={72}
          required
        />
      </label>
      <label className="field">
        <span>Yeni şifrəni təkrarlayın</span>
        <input
          type="password"
          value={form.confirm}
          onChange={set('confirm')}
          autoComplete="new-password"
          maxLength={72}
          required
        />
      </label>
      <div className="flex justify-end">
        <button
          type="submit"
          className="btn btn-primary"
          disabled={isLoading || !form.currentPassword || !form.newPassword}
        >
          {isLoading && <Spinner size={14} />} Şifrəni dəyiş
        </button>
      </div>
    </form>
  )
}

export default function Profile() {
  useDocumentTitle('Profil')
  const { user } = useAuth()
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [logoutAll, { isLoading }] = useLogoutAllMutation()
  const navigate = useNavigate()

  async function handleLogoutAll() {
    await logoutAll()
      .unwrap()
      .catch(() => {})
    navigate('/login', { replace: true })
  }

  return (
    <Page width="narrow">
      <PageHeader title="Profil" subtitle="Hesab məlumatlarınız və təhlükəsizlik." />

      <ProfileForm key={user?.name} user={user} />
      <PasswordForm />

      <section className="panel grid justify-items-start gap-3">
        <SectionTitle>Sessiyalar</SectionTitle>
        <p className="-mt-2 text-ink-2">Telefon, iş kompüteri və s. — bütün cihazlardakı girişləri bağlayır.</p>
        <button type="button" className="btn btn-ghost text-danger" onClick={() => setConfirmOpen(true)}>
          Bütün cihazlardan çıx
        </button>
      </section>

      <ConfirmDialog
        open={confirmOpen}
        title="Bütün cihazlardan çıx"
        message="Bu cihaz da daxil olmaqla bütün sessiyalar bağlanacaq. Yenidən daxil olmalı olacaqsınız."
        confirmLabel="Çıx"
        danger
        loading={isLoading}
        onConfirm={handleLogoutAll}
        onClose={() => setConfirmOpen(false)}
      />
    </Page>
  )
}