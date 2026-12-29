import { useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router'
import { useAuth } from '../auth/AuthContext'

export function AppLayout() {
  const { user, signOut } = useAuth()
  const navigate = useNavigate()
  const [signingOut, setSigningOut] = useState(false)

  async function handleLogout() {
    setSigningOut(true)
    try {
      await signOut()
      navigate('/auth', { replace: true })
    } finally {
      setSigningOut(false)
    }
  }

  return (
    <div className="app">
      <header className="app-header">
        <div className="app-header-inner">
          <div className="brand">
            <span className="logo-icon">💰</span>
            <span className="brand-name">Expense Tracker</span>
          </div>

          {user && (
            <div className="header-right">
              <nav className="app-nav" aria-label="Основная навигация">
                <NavLink to="/transactions" end>
                  Транзакции
                </NavLink>
                <NavLink to="/transactions/new">
                  + Создать
                </NavLink>
              </nav>

              <div className="auth-bar">
                <span className="user-email">{user.email}</span>
                <button
                  type="button"
                  className="btn-logout"
                  onClick={handleLogout}
                  disabled={signingOut}
                >
                  {signingOut ? 'Выход...' : 'Выйти'}
                </button>
              </div>
            </div>
          )}
        </div>
      </header>

      <main className="app-content">
        <Outlet />
      </main>

      <footer className="app-footer">
        <p>Expense Tracker — ПГУ им. Т.Г. Шевченко, ФТИ 2026</p>
      </footer>
    </div>
  )
}