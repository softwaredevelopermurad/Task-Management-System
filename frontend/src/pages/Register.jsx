/**
 * pages/Register.jsx — qeydiyyat
 * Şifrə qaydaları backend ilə eynidir: 8–72 simvol, ən azı bir hərf və bir rəqəm.
 */
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { useRegisterMutation } from '../api/authApi'
import AuthCard from '../components/AuthCard'
import { Spinner } from '../components/Spinner'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { getErrorMessage, getFieldErrors } from '../utils/errors'

function validate({ name, email, password, confirm }) {
  const errors = {}
  if (name.trim().length < 2) errors.name = 'Ad ən azı 2 simvol olmalıdır'
  if (!/^\S+@\S+\.\S+$/.test(email.trim())) errors.email = 'Düzgün e-poçt daxil edin'
  if (password.length < 8) errors.password = 'Şifrə ən azı 8 simvol olmalıdır'
  else if (!/[A-Za-z]/.test(password) || !/\d/.test(password))
    errors.password = 'Şifrədə ən azı bir hərf və bir rəqəm olmalıdır'
  if (confirm !== password) errors.confirm = 'Şifrələr eyni deyil'
  return errors
}

export default function Register() {
  useDocumentTitle('Qeydiyyat')
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' })
  const [errors, setErrors] = useState({})
  const [register, { isLoading, error }] = useRegisterMutation()
  const navigate = useNavigate()

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }))

  async function handleSubmit(e) {
    e.preventDefault()
    const localErrors = validate(form)
    setErrors(localErrors)
    if (Object.keys(localErrors).length) return

    try {
      await register({ name: form.name.trim(), email: form.email.trim(), password: form.password }).unwrap()
      navigate('/', { replace: true })
    } catch {
      // xəta aşağıda göstərilir
    }
  }

  const serverFieldErrors = getFieldErrors(error)
  const fieldError = (f) => errors[f] || serverFieldErrors[f]
  const generalError = error && !Object.keys(serverFieldErrors).length ? getErrorMessage(error) : ''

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
      {generalError && <div className="alert alert-error">{generalError}</div>}

      <form className="mt-1 grid gap-4" onSubmit={handleSubmit} noValidate>
        <label className="field">
          <span>Ad, soyad</span>
          <input value={form.name} onChange={set('name')} autoComplete="name" maxLength={50} autoFocus />
          {fieldError('name') && <small className="field-error">{fieldError('name')}</small>}
        </label>
        <label className="field">
          <span>E-poçt</span>
          <input type="email" value={form.email} onChange={set('email')} autoComplete="email" />
          {fieldError('email') && <small className="field-error">{fieldError('email')}</small>}
        </label>
        <label className="field">
          <span>Şifrə</span>
          <input
            type="password"
            value={form.password}
            onChange={set('password')}
            autoComplete="new-password"
            maxLength={72}
          />
          {fieldError('password') ? (
            <small className="field-error">{fieldError('password')}</small>
          ) : (
            <small className="hint">Ən azı 8 simvol, bir hərf və bir rəqəm</small>
          )}
        </label>
        <label className="field">
          <span>Şifrəni təkrarlayın</span>
          <input
            type="password"
            value={form.confirm}
            onChange={set('confirm')}
            autoComplete="new-password"
            maxLength={72}
          />
          {fieldError('confirm') && <small className="field-error">{fieldError('confirm')}</small>}
        </label>
        <button type="submit" className="btn btn-primary btn-block" disabled={isLoading}>
          {isLoading && <Spinner size={16} />}
          Qeydiyyatdan keç
        </button>
      </form>
    </AuthCard>
  )
}