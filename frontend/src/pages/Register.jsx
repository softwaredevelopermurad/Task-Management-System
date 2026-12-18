/**
 * pages/Register.jsx — qeydiyyat
 * Şifrə qaydaları backend ilə eynidir: 8–72 simvol, ən azı bir hərf və bir rəqəm.
 * Qaydalar yazdıqca canlı yoxlanılır — istifadəçi göndərməzdən əvvəl görür.
 */
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { useRegisterMutation } from '../api/authApi'
import AuthCard, { PasswordInput, PasswordRules } from '../components/AuthCard'
import Icon from '../components/Icon'
import { Spinner } from '../components/Spinner'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { PASSWORD_RULES } from '../utils/constants'
import { getErrorMessage, getFieldErrors } from '../utils/errors'

// validate — lokal yoxlama. Xətaları { sahə: mesaj } obyekti kimi qaytarır; boş obyekt — hər şey qaydasındadır.
function validate({ name, email, password, confirm }) {
  const errors = {}
  if (name.trim().length < 2) errors.name = 'Ad ən azı 2 simvol olmalıdır'
  // Sadə e-poçt yoxlaması: "boşluqsuz mətn @ boşluqsuz mətn . boşluqsuz mətn". Dəqiq yoxlamanı backend edir.
  if (!/^\S+@\S+\.\S+$/.test(email.trim())) errors.email = 'E-poçtu tam yazın, məs.: ad@sirket.az'
  if (!PASSWORD_RULES.every((r) => r.test(password))) errors.password = 'Şifrə aşağıdakı tələblərə cavab vermir'
  if (confirm !== password) errors.confirm = 'Şifrələr eyni deyil'
  return errors
}

function FieldError({ children }) {
  if (!children) return null
  return (
    <small className="field-error">
      <Icon name="alert" size={13} /> {children}
    </small>
  )
}

// ─────────────────────────────────────────────────────────────
// Register — qeydiyyat səhifəsi.
// ─────────────────────────────────────────────────────────────
export default function Register() {
  useDocumentTitle('Qeydiyyat')
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' })
  const [errors, setErrors] = useState({})
  const [register, { isLoading, error }] = useRegisterMutation()
  const navigate = useNavigate()

  // Sahəni yenilə və həmin sahənin xətası varsa sil.
  // ({ [field]: _removed, ...rest }) => rest — obyektdən bir açarı çıxarmaq üsulu:
  // field açarı ayrılır (_removed), qalanlar (rest) yeni state olur.
  const set = (field) => (e) => {
    setForm((f) => ({ ...f, [field]: e.target.value }))
    if (errors[field]) setErrors(({ [field]: _removed, ...rest }) => rest)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    // Lokal xəta varsa serverə sorğu göndərilmir.
    const localErrors = validate(form)
    setErrors(localErrors)
    if (Object.keys(localErrors).length) return

    try {
      await register({ name: form.name.trim(), email: form.email.trim(), password: form.password }).unwrap()
      // authApi-dəki storeCredentials istifadəçini artıq daxil edib — ana səhifəyə keçid.
      navigate('/', { replace: true })
    } catch {
      // xəta aşağıda göstərilir
    }
  }

  // Sahə xətası: əvvəl lokal, sonra serverin. generalError — heç bir sahəyə aid olmayan server xətası.
  const serverFieldErrors = getFieldErrors(error)
  const fieldError = (f) => errors[f] || serverFieldErrors[f]
  const generalError = error && !Object.keys(serverFieldErrors).length ? getErrorMessage(error) : ''
  // Təkrar şifrə eynidirsə yaşıl "Şifrələr eynidir" göstərilir.
  const confirmMatches = form.confirm && form.confirm === form.password

  return (
    <AuthCard
      title="Hesab yaradın"
      subtitle="Layihələrinizi və komandanızı bir yerdə idarə edin."
      footer={
        <>
          Artıq hesabınız var? <Link to="/login">Daxil olun</Link>
        </>
      }
    >
      {/* noValidate — brauzerin öz xəta baloncukları yox, bizim mesajlar göstərilir */}
      <form className="grid gap-3.5" onSubmit={handleSubmit} noValidate>
        {generalError && (
          <div className="alert alert-error" role="alert">
            <Icon name="alert" size={17} className="mt-px" />
            {generalError}
          </div>
        )}
        <label className="field">
          <span>Ad, soyad</span>
          <input
            value={form.name}
            onChange={set('name')}
            autoComplete="name"
            maxLength={50}
            autoFocus
            aria-invalid={Boolean(fieldError('name'))}
          />
          <FieldError>{fieldError('name')}</FieldError>
        </label>
        <label className="field">
          <span>E-poçt</span>
          <input
            type="email"
            value={form.email}
            onChange={set('email')}
            autoComplete="email"
            placeholder="ad@sirket.az"
            aria-invalid={Boolean(fieldError('email'))}
          />
          <FieldError>{fieldError('email')}</FieldError>
        </label>
        <label className="field">
          <span>Şifrə</span>
          <PasswordInput
            value={form.password}
            onChange={set('password')}
            autoComplete="new-password"
            maxLength={72}
            aria-invalid={Boolean(fieldError('password'))}
          />
          {/* Qaydalar yazdıqca canlı yoxlanılır */}
          <PasswordRules password={form.password} />
          {serverFieldErrors.password && <FieldError>{serverFieldErrors.password}</FieldError>}
        </label>
        <label className="field">
          <span>Şifrəni təkrarlayın</span>
          <PasswordInput
            value={form.confirm}
            onChange={set('confirm')}
            autoComplete="new-password"
            maxLength={72}
            aria-invalid={Boolean(fieldError('confirm'))}
          />
          {/* Xəta varsa — xəta; yoxsa şifrələr eynidirsə — yaşıl təsdiq */}
          {fieldError('confirm') ? (
            <FieldError>{fieldError('confirm')}</FieldError>
          ) : (
            confirmMatches && (
              <small className="inline-flex items-center gap-1 text-[12.5px] text-success">
                <Icon name="checkCircle" size={13} stroke={2} /> Şifrələr eynidir
              </small>
            )
          )}
        </label>
        <button type="submit" className="btn btn-primary btn-lg btn-block mt-2" disabled={isLoading}>
          {isLoading && <Spinner size={16} />}
          Hesab yarat
        </button>
      </form>
    </AuthCard>
  )
}