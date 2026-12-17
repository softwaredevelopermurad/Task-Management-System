/**
 * pages/Login.jsx — giriş
 */
import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { useLoginMutation } from '../api/authApi'
import AuthCard, { PasswordInput } from '../components/AuthCard'
import Icon from '../components/Icon'
import { Spinner } from '../components/Spinner'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { getErrorMessage } from '../utils/errors'

export default function Login() {
  useDocumentTitle('Giriş')
  const [form, setForm] = useState({ email: '', password: '' })
  const [login, { isLoading, error }] = useLoginMutation()
  const navigate = useNavigate()
  const location = useLocation()

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }))

  async function handleSubmit(e) {
    e.preventDefault()
    try {
      await login({ email: form.email.trim(), password: form.password }).unwrap()
      navigate(location.state?.from ?? '/', { replace: true })
    } catch {
      // xəta aşağıda göstərilir
    }
  }

  return (
    <AuthCard
      title="Yenidən xoş gəlmisiniz"
      subtitle="Layihələrinizə qayıtmaq üçün hesabınıza daxil olun."
      footer={
        <>
          Hesabınız yoxdur? <Link to="/register">Hesab yaradın</Link>
        </>
      }
    >
      <form className="grid gap-4" onSubmit={handleSubmit}>
        {error && (
          <div className="alert alert-error" role="alert">
            <Icon name="alert" size={17} className="mt-px" />
            {getErrorMessage(error)}
          </div>
        )}
        <label className="field">
          <span>E-poçt</span>
          <input
            type="email"
            autoComplete="email"
            value={form.email}
            onChange={set('email')}
            placeholder="ad@sirket.az"
            required
            autoFocus
            className="min-h-11"
          />
        </label>
        <label className="field">
          <span>Şifrə</span>
          <PasswordInput
            autoComplete="current-password"
            value={form.password}
            onChange={set('password')}
            required
            className="min-h-11"
          />
        </label>
        <button type="submit" className="btn btn-primary btn-lg btn-block mt-2" disabled={isLoading}>
          {isLoading && <Spinner size={16} />}
          Daxil ol
        </button>
      </form>
    </AuthCard>
  )
}