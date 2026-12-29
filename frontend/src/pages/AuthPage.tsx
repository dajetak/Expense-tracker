import { useState, type FormEvent } from 'react'
import { Navigate, useNavigate } from 'react-router'
import { useAuth } from '../auth/AuthContext'

export function AuthPage() {
  const { user, loading, signIn, signUp } = useAuth()
  const navigate = useNavigate()

  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [infoMsg, setInfoMsg] = useState<string | null>(null)

  if (!loading && user) {
    return <Navigate to="/transactions" replace />
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setErrorMsg(null)
    setInfoMsg(null)
    setSubmitting(true)

    try {
      if (mode === 'login') {
        await signIn(email.trim(), password)
        navigate('/transactions', { replace: true })
      } else {
        const { needsEmailConfirmation } = await signUp(email.trim(), password)
        if (needsEmailConfirmation) {
          setInfoMsg('Регистрация прошла. Подтвердите email по ссылке из письма, затем войдите.')
        } else {
          navigate('/transactions', { replace: true })
        }
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Ошибка авторизации')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="auth-page">
      <h1>{mode === 'login' ? 'Вход в аккаунт' : 'Регистрация'}</h1>

      <div className="auth-switch">
        <button
          type="button"
          onClick={() => {
            setMode('login')
            setErrorMsg(null)
            setInfoMsg(null)
          }}
          disabled={mode === 'login' || submitting}
        >
          Вход
        </button>
        <button
          type="button"
          onClick={() => {
            setMode('register')
            setErrorMsg(null)
            setInfoMsg(null)
          }}
          disabled={mode === 'register' || submitting}
        >
          Регистрация
        </button>
      </div>

      <form onSubmit={handleSubmit} className="auth-form">
        <label>
          Email
          <input
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="user@example.com"
          />
        </label>

        <label>
          Пароль
          <input
            type="password"
            required
            minLength={6}
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Минимум 6 символов"
          />
        </label>

        {errorMsg && <p className="error-text">{errorMsg}</p>}
        {infoMsg && <p className="info-text">{infoMsg}</p>}

        <button type="submit" disabled={submitting}>
          {submitting
            ? 'Подождите...'
            : mode === 'login'
              ? 'Войти'
              : 'Зарегистрироваться'}
        </button>
      </form>
    </div>
  )
}