import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import {
  deleteTransaction,
  getTransactionById,
  type Transaction,
} from '../services/transactions'

interface TransactionDetailsPageProps {
  transactions?: Transaction[]
  tasks?: Transaction[]
  onDelete?: (id: string) => void | Promise<void>
}

export function TransactionDetailsPage({
  transactions,
  tasks,
  onDelete,
}: TransactionDetailsPageProps) {
  const { id } = useParams()
  const navigate = useNavigate()

  const sourceList = transactions ?? tasks
  const fallbackItem = sourceList?.find((item) => item.id === id) ?? null

  const [item, setItem] = useState<Transaction | null>(fallbackItem)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [isDeleting, setIsDeleting] = useState(false)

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
        setItem(data)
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

  async function handleDelete() {
    if (!item || isDeleting) return
    try {
      setIsDeleting(true)
      setError('')
      await deleteTransaction(item.id)
      await onDelete?.(item.id)
      navigate('/transactions', { replace: true })
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Не удалось удалить транзакцию.')
    } finally {
      setIsDeleting(false)
    }
  }

  if (loading) {
    return (
      <section className="page">
        <p role="status" className="empty-message">
          Загружаем данные транзакции...
        </p>
      </section>
    )
  }

  if (error) {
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

  return (
    <section className="page transaction-details">
      <h2>Детали транзакции</h2>

      <div className="card">
        <h3>{item.title}</h3>
        <p>
          <strong>Сумма:</strong> {item.amount} ₽
        </p>
        <p>
          <strong>Тип:</strong> {item.type === 'income' ? 'Доход' : 'Расход'}
        </p>
        <p>
          <strong>Категория:</strong> {item.category}
        </p>
        <p>
          <strong>Дата:</strong> {item.date}
        </p>
        <p>
          <strong>Описание:</strong> {item.description || 'Нет описания'}
        </p>
      </div>

      <div className="form-actions">
        <Link to={`/transactions/${item.id}/edit`} className="btn-primary">
          Редактировать
        </Link>
        <button
          type="button"
          disabled={isDeleting}
          onClick={() => void handleDelete()}
          className="btn-danger"
        >
          {isDeleting ? 'Удаление...' : 'Удалить'}
        </button>
        <Link to="/transactions" className="btn-secondary">
          Назад
        </Link>
      </div>
    </section>
  )
}