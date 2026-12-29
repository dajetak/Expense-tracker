import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { TransactionForm } from '../components/TransactionForm'
import { getTransactionById, updateTransaction } from '../services/transactions'
import type { Transaction, TransactionDraft } from '../types/transaction'

type EditTaskPageProps = {
  transactions?: Transaction[]
  tasks?: Transaction[]
  onUpdate?: (
    id: string,
    draftOrSaved: TransactionDraft | Transaction,
    updatedRecord?: Transaction,
  ) => void | Promise<void>
}

export function EditTaskPage({
  transactions,
  tasks,
  onUpdate,
}: EditTaskPageProps) {
  const { id } = useParams()
  const navigate = useNavigate()

  const sourceList = transactions ?? tasks
  const fallbackItem = sourceList?.find((item) => item.id === id) ?? null

  const [item, setItem] = useState<Transaction | null>(fallbackItem)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    if (!id) {
      setItem(null)
      setLoading(false)
      return
    }

    let active = true
    setLoading(true)
    setError('')

    getTransactionById(id)
      .then((data) => {
        if (!active) return
        setItem(data as Transaction | null)
      })
      .catch((err: unknown) => {
        if (!active) return
        setError(err instanceof Error ? err.message : 'Не удалось загрузить транзакцию.')
      })
      .finally(() => {
        if (active) {
          setLoading(false)
        }
      })

    return () => {
      active = false
    }
  }, [id])

  if (loading) {
    return (
      <section className="page">
        <p role="status" className="empty-message">
          Загружаем транзакцию...
        </p>
      </section>
    )
  }

  if (error && !item) {
    return (
      <section className="page error-page">
        <p role="alert" className="error-message">
          {error}
        </p>
        <div className="form-actions">
          <Link to="/transactions" className="btn-secondary">
            К списку
          </Link>
        </div>
      </section>
    )
  }

  if (!item) {
    return (
      <section className="page error-page">
        <h2>Транзакция не найдена</h2>
        <div className="form-actions">
          <Link to="/transactions" className="btn-secondary">
            К списку
          </Link>
        </div>
      </section>
    )
  }

  const initialValues: TransactionDraft = {
    title: item.title,
    description: item.description ?? '',
    amount: item.amount,
    type: item.type,
    category: item.category,
    date: item.date,
  }

  return (
    <section className="page">
      <h2>Редактирование транзакции</h2>

      {error && (
        <p role="alert" className="error-message">
          {error}
        </p>
      )}

      <TransactionForm
        key={item.id}
        initialValues={initialValues}
        onSave={async (draft: TransactionDraft) => {
          if (isSaving) return
          try {
            setIsSaving(true)
            setError('')
            const updated = (await updateTransaction(item.id, draft)) as Transaction
            setItem(updated)
            await onUpdate?.(item.id, updated, updated)
            navigate(`/transactions/${item.id}`, { replace: true })
          } catch (err: unknown) {
            setError(
              err instanceof Error ? err.message : 'Не удалось сохранить изменения.',
            )
          } finally {
            setIsSaving(false)
          }
        }}
        onCancel={() => navigate(`/transactions/${item.id}`)}
      />

      {isSaving && (
        <p role="status" className="empty-message">
          Сохраняем изменения...
        </p>
      )}
    </section>
  )
}