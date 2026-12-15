/**
 * pages/Login.jsx — giriş
 */
import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { useLoginMutation } from '../api/authApi'
import AuthCard from '../components/AuthCard'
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
      title="Xoş gəlmisiniz"
      subtitle="Davam etmək üçün hesabınıza daxil olun."
      footer={
        <>
          Hesabınız yoxdur? <Link to="/register">Qeydiyyatdan keçin</Link>
        </>
      }
    >
      {error && <div className="alert alert-error">{getErrorMessage(error)}</div>}

      <form className="mt-1 grid gap-4" onSubmit={handleSubmit}>
        <label className="field">
          <span>E-poçt</span>
          <input type="email" autoComplete="email" value={form.email} onChange={set('email')} required autoFocus />
        </label>
        <label className="field">
          <span>Şifrə</span>
          <input
            type="password"
            autoComplete="current-password"
            value={form.password}
            onChange={set('password')}
            required
          />
        </label>
        <button type="submit" className="btn btn-primary btn-block" disabled={isLoading}>
          {isLoading && <Spinner size={16} />}
          Daxil ol
        </button>
      </form>
    </AuthCard>
  )
}