/**
 * pages/Profile.jsx — profil, şifrə, görünüş, bütün cihazlardan çıxış
 * Hər bölmə: solda nə olduğu, sağda forma (geniş ekranda iki sütun).
 */
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { useLogoutAllMutation } from '../api/authApi'
import { useChangePasswordMutation, useUpdateMeMutation } from '../api/usersApi'
import Avatar from '../components/Avatar'
import ConfirmDialog from '../components/ConfirmDialog'
import { PasswordInput, PasswordRules } from '../components/AuthCard'
import Icon from '../components/Icon'
import { Page, PageHeader } from '../components/Page'
import { ThemeSwitch } from '../components/Segmented'
import { Spinner } from '../components/Spinner'
import { useAuth } from '../hooks/useAuth'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { useToast } from '../hooks/useToast'
import { PASSWORD_RULES } from '../utils/constants'
import { getErrorMessage, getFieldErrors } from '../utils/errors'

// Section — profil bölməsi: solda başlıq və izah, sağda məzmun. md-dən genişdə iki sütun, dar ekranda alt-alta.
function Section({ title, description, children, danger = false }) {
  return (
    <section className="grid gap-x-10 gap-y-4 border-t border-line pt-7 md:grid-cols-[240px_minmax(0,1fr)]">
      <div className="grid content-start gap-1">
        <h2 className={`font-sans text-[15px] font-semibold ${danger ? 'text-danger' : ''}`}>{title}</h2>
        {description && <p className="text-[13.5px] text-ink-2">{description}</p>}
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  )
}

// ProfileForm — ad dəyişmə forması.
function ProfileForm({ user }) {
  const [name, setName] = useState(user?.name ?? '')
  const [updateMe, { isLoading, error }] = useUpdateMeMutation()
  const toast = useToast()
  // changed — ad həqiqətən dəyişibsə "Yadda saxla" aktiv olur.
  const changed = name.trim() !== user?.name

  // usersApi.updateMe həm keşi (getMe), həm də auth state-dəki adı yeniləyir.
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
    <form className="grid max-w-130 gap-4" onSubmit={submit}>
      {error && (
        <div className="alert alert-error">
          <Icon name="alert" size={17} className="mt-px" />
          {getErrorMessage(error)}
        </div>
      )}
      <label className="field">
        <span>Ad, soyad</span>
        <input value={name} onChange={(e) => setName(e.target.value)} minLength={2} maxLength={50} required />
      </label>
      <label className="field">
        <span>E-poçt</span>
        <span className="relative flex items-center">
          {/* E-poçt yalnız göstərilir, dəyişdirilmir (disabled) */}
          <input value={user?.email ?? ''} disabled className="pr-9" />
          <Icon name="lock" size={15} className="pointer-events-none absolute right-3 text-ink-3" />
        </span>
        <small className="hint">E-poçt giriş üçün istifadə olunur və dəyişdirilmir</small>
      </label>
      <div className="flex items-center gap-2">
        <button type="submit" className="btn btn-primary" disabled={isLoading || !changed || name.trim().length < 2}>
          {isLoading && <Spinner size={14} />} Yadda saxla
        </button>
        {changed && (
          <button type="button" className="btn btn-quiet" onClick={() => setName(user?.name ?? '')}>
            Ləğv et
          </button>
        )}
      </div>
    </form>
  )
}

// PasswordForm — şifrə dəyişmə forması.
function PasswordForm() {
  // empty — formanın boş vəziyyəti (uğurdan sonra sıfırlamaq üçün).
  const empty = { currentPassword: '', newPassword: '', confirm: '' }
  const [form, setForm] = useState(empty)
  const [localError, setLocalError] = useState('')
  const [changePassword, { isLoading, error }] = useChangePasswordMutation()
  const toast = useToast()

  const set = (field) => (e) => setForm((v) => ({ ...v, [field]: e.target.value }))

  async function submit(e) {
    e.preventDefault()
    const { currentPassword, newPassword, confirm } = form
    // every — bütün qaydalar ödənilirmi? Bu yoxlamalar serverə getməzdən əvvəldir.
    if (!PASSWORD_RULES.every((r) => r.test(newPassword))) {
      setLocalError('Yeni şifrə ən azı 8 simvol, bir hərf və bir rəqəmdən ibarət olmalıdır')
      return
    }
    if (newPassword !== confirm) {
      setLocalError('Yeni şifrələr eyni deyil')
      return
    }
    setLocalError('')
    try {
      // confirm serverə göndərilmir — yalnız lokal yoxlama üçündür.
      // Uğurlu olsa usersApi yeni access token-i store-a yazır, istifadəçi bu cihazda sistemdə qalır.
      await changePassword({ currentPassword, newPassword }).unwrap()
      toast.success('Şifrə dəyişdirildi. Digər cihazlardakı sessiyalar bağlandı.')
      setForm(empty)
    } catch {
      // aşağıda göstərilir
    }
  }

  // Yalnız bir mesaj göstərilir: lokal xəta → yeni şifrə xətası → hazırkı şifrə xətası → ümumi xəta.
  const serverErrors = getFieldErrors(error)
  const message =
    localError || serverErrors.newPassword || serverErrors.currentPassword || (error ? getErrorMessage(error) : '')

  return (
    <form className="grid max-w-130 gap-4" onSubmit={submit}>
      {message && (
        <div className="alert alert-error">
          <Icon name="alert" size={17} className="mt-px" />
          {message}
        </div>
      )}
      <label className="field">
        <span>Hazırkı şifrə</span>
        <PasswordInput
          value={form.currentPassword}
          onChange={set('currentPassword')}
          autoComplete="current-password"
          aria-invalid={Boolean(serverErrors.currentPassword)}
          required
        />
      </label>
      <label className="field">
        <span>Yeni şifrə</span>
        <PasswordInput
          value={form.newPassword}
          onChange={set('newPassword')}
          autoComplete="new-password"
          maxLength={72}
          required
        />
        {/* Qaydalar yalnız yazmağa başlayanda görünür */}
        {form.newPassword && <PasswordRules password={form.newPassword} />}
      </label>
      <label className="field">
        <span>Yeni şifrəni təkrarlayın</span>
        <PasswordInput
          value={form.confirm}
          onChange={set('confirm')}
          autoComplete="new-password"
          maxLength={72}
          required
        />
      </label>
      <div>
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

// ─────────────────────────────────────────────────────────────
// Profile — profil səhifəsi: şəxsi məlumatlar, şifrə, tema və sessiyalar.
// ─────────────────────────────────────────────────────────────
export default function Profile() {
  useDocumentTitle('Profil')
  const { user } = useAuth()
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [logoutAll, { isLoading }] = useLogoutAllMutation()
  const navigate = useNavigate()

  // Bütün cihazlardan çıxış. .catch(() => { }) — server cavab verməsə də davam edilir:
  // authApi-dəki clearSession lokal sessiyanı onsuz da təmizləyir.
  async function handleLogoutAll() {
    await logoutAll()
      .unwrap()
      .catch(() => { })
    navigate('/login', { replace: true })
  }

  return (
    <Page width="narrow">
      <PageHeader
        leading={<Avatar name={user?.name} size={56} />}
        title={user?.name ?? 'Profil'}
        meta={
          <>
            <span className="text-ink-2">{user?.email}</span>
            {user?.role === 'admin' && <span className="badge bg-ink text-surface">Admin</span>}
          </>
        }
      />

      <div className="grid gap-7">
        <Section title="Şəxsi məlumatlar" description="Adınız layihə üzvlərinə, tapşırıqlarda və şərhlərdə görünür.">
          {/* key={user?.name} — ad dəyişəndə React formanı sıfırdan yaradır, input-un ilkin dəyəri yenilənir */}
          <ProfileForm key={user?.name} user={user} />
        </Section>

        <Section
          title="Şifrə"
          description="Şifrəni dəyişəndə digər cihazlardakı bütün sessiyalar avtomatik bağlanır."
        >
          <PasswordForm />
        </Section>

        <Section title="Görünüş" description="Seçim bu brauzerdə yadda saxlanılır.">
          <div className="flex items-center justify-between gap-4 rounded-panel border border-line px-4 py-3 sm:max-w-130">
            <span className="text-[14px]">Tema</span>
            <ThemeSwitch />
          </div>
        </Section>

        <Section
          title="Sessiyalar"
          description="Telefonu itirmisinizsə və ya başqasının kompüterindən daxil olmusunuzsa."
          danger
        >
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-panel border border-danger/30 p-4 sm:max-w-130">
            <p className="max-w-[36ch] text-[14px] text-ink-2">
              Bu cihaz da daxil olmaqla bütün cihazlardakı girişlər bağlanacaq.
            </p>
            <button
              type="button"
              className="btn btn-ghost border-danger/40 text-danger hover:bg-danger-soft"
              onClick={() => setConfirmOpen(true)}
            >
              <Icon name="logout" size={16} /> Bütün cihazlardan çıx
            </button>
          </div>
        </Section>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Bütün cihazlardan çıx"
        message="Bu cihaz da daxil olmaqla bütün sessiyalar bağlanacaq. Yenidən daxil olmalı olacaqsınız."
        confirmLabel="Hamısından çıx"
        danger
        loading={isLoading}
        onConfirm={handleLogoutAll}
        onClose={() => setConfirmOpen(false)}
      />
    </Page>
  )
}