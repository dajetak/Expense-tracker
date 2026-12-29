import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { Navigate, Route, Routes } from 'react-router'
import { AuthProvider, useAuth } from './auth/AuthContext'
import { AppLayout } from './app/AppLayout'
import { AuthPage } from './pages/AuthPage'
import { TransactionsPage } from './pages/TransactionsPage'
import { TransactionDetailsPage } from './pages/TransactionDetailsPage'
import { NewTransactionPage } from './pages/NewTransactionPage'
import { NotFoundPage } from './pages/NotFoundPage'
import {
  deleteTransaction,
  getTransactions,
  type Transaction,
} from './services/transactions'
import './App.css'

function ProtectedRoute({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth()

  if (loading) {
    return <p className="empty-message">Проверка сессии...</p>
  }

  if (!user) {
    return <Navigate to="/auth" replace />
  }

  return <>{children}</>
}

function AuthenticatedWorkspace({ userId }: { userId: string }) {
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [loadingTransactions, setLoadingTransactions] = useState(true)
  const [transactionsError, setTransactionsError] = useState<string | null>(null)

  const loadTransactions = useCallback(async () => {
    setLoadingTransactions(true)
    setTransactionsError(null)
    try {
      const items = await getTransactions()
      setTransactions(items)
    } catch (err: unknown) {
      setTransactionsError(
        err instanceof Error ? err.message : 'Ошибка загрузки транзакций.',
      )
    } finally {
      setLoadingTransactions(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    setLoadingTransactions(true)
    setTransactionsError(null)

    getTransactions()
      .then((items) => {
        if (!active) return
        setTransactions(items)
      })
      .catch((err: unknown) => {
        if (!active) return
        setTransactionsError(
          err instanceof Error ? err.message : 'Ошибка загрузки транзакций.',
        )
      })
      .finally(() => {
        if (active) {
          setLoadingTransactions(false)
        }
      })

    return () => {
      active = false
    }
  }, [userId])

  function handleTransactionSaved(saved: Transaction, mode: 'create' | 'edit') {
    setTransactions((current) =>
      mode === 'edit'
        ? current.map((item) => (item.id === saved.id ? saved : item))
        : [saved, ...current],
    )
  }

  async function handleDeleteTransaction(id: string): Promise<void> {
    await deleteTransaction(id)
    setTransactions((current) => current.filter((item) => item.id !== id))
  }

  return (
    <Routes>
      <Route index element={<Navigate to="/transactions" replace />} />
      <Route
        path="transactions"
        element={
          <TransactionsPage
            transactions={transactions}
            loading={loadingTransactions}
            error={transactionsError}
            onReload={loadTransactions}
          />
        }
      />
      <Route
        path="transactions/new"
        element={
          <NewTransactionPage
            mode="create"
            onSaved={handleTransactionSaved}
          />
        }
      />
      <Route
        path="transactions/:id"
        element={
          <TransactionDetailsPage
            transactions={transactions}
            onDelete={handleDeleteTransaction}
          />
        }
      />
      <Route
        path="transactions/:id/edit"
        element={
          <NewTransactionPage
            mode="edit"
            onSaved={handleTransactionSaved}
          />
        }
      />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}

function AppRoutes() {
  const { user, loading } = useAuth()

  return (
    <Routes>
      <Route element={<AppLayout />} path="/">
        <Route path="auth" element={<AuthPage />} />
        <Route
          path="*"
          element={
            <ProtectedRoute>
              {loading ? (
                <p className="empty-message">Проверка сессии...</p>
              ) : user ? (
                <AuthenticatedWorkspace key={user.id} userId={user.id} />
              ) : (
                <Navigate to="/auth" replace />
              )}
            </ProtectedRoute>
          }
        />
      </Route>
    </Routes>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <AppRoutes />
    </AuthProvider>
  )
}