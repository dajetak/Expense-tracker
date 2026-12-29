// src/pages/NewTransactionPage.tsx
import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import {
  createTransaction,
  getTransactionById,
  updateTransaction,
  type Transaction,
  type TransactionType,
} from '../services/transactions'

type FormState = {
  title: string
  amount: string
  type: TransactionType
  category: string
  date: string
  description: string
}

type NewTransactionPageProps = {
  mode?: 'create' | 'edit'
  onSaved?: (tx: Transaction, mode: 'create' | 'edit') => void
}

function getTodayIso(): string {
  return new Date().toISOString().slice(0, 10)
}

export function NewTransactionPage({
  mode: explicitMode,
  onSaved,
}: NewTransactionPageProps) {
  const { id } = useParams()
  const navigate = useNavigate()
  const mode: 'create' | 'edit' = explicitMode ?? (id ? 'edit' : 'create')

  const [form, setForm] = useState<FormState>({
    title: '',
    amount: '',
    type: 'expense',
    category: 'food',
    date: getTodayIso(),
    description: '',
  })

  const [loadingInitial, setLoadingInitial] = useState(mode === 'edit')
  const [loadError, setLoadError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)

  useEffect(() => {
    if (mode !== 'edit' || !id) return

    let active = true
    setLoadingInitial(true)
    setLoadError(null)

    getTransactionById(id)
      .then((tx) => {
        if (!active) return
        if (!tx) {
          setLoadError('Транзакция не найдена или недоступна.')
          return
        }
        setForm({
          title: tx.title,
          amount: String(tx.amount),
          type: tx.type,
          category: tx.category,
          date: tx.date,
          description: tx.description ?? '',
        })
      })
      .catch((err: unknown) => {
        if (!active) return
        setLoadError(err instanceof Error ? err.message : 'Ошибка загрузки записи.')
      })
      .finally(() => {
        if (active) setLoadingInitial(false)
      })

    return () => {
      active = false
    }
  }, [mode, id])

  function updateField<K extends keyof FormState>(field: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [field]: value }))
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setSubmitError(null)

    const trimmedTitle = (form.title ?? '').trim()
    const trimmedCategory = (form.category ?? '').trim()
    const numericAmount = Number(form.amount)

    if (!trimmedTitle) {
      setSubmitError('Укажите название операции.')
      return
    }
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setSubmitError('Сумма должна быть больше нуля.')
      return
    }
    if (!trimmedCategory) {
      setSubmitError('Укажите категорию.')
      return
    }
    if (!form.date) {
      setSubmitError('Выберите дату операции.')
      return
    }

    setSaving(true)
    try {
      const input = {
        title: trimmedTitle,
        amount: numericAmount,
        type: form.type,
        category: trimmedCategory,
        date: form.date,
        description: form.description,
      }

      const saved =
        mode === 'edit' && id
          ? await updateTransaction(id, input)
          : await createTransaction(input)

      onSaved?.(saved, mode)
      navigate(mode === 'edit' && id ? `/transactions/${id}` : '/transactions', {
        replace: true,
      })
    } catch (err: unknown) {
      setSubmitError(
        err instanceof Error ? err.message : 'Не удалось сохранить запись. Попробуйте снова.',
      )
    } finally {
      setSaving(false)
    }
  }

  if (loadingInitial) {
    return (
      <section className="page">
        <p className="empty-message">Загрузка данных записи...</p>
      </section>
    )
  }

  if (loadError) {
    return (
      <section className="page">
        <div className="error-message">{loadError}</div>
        <div className="form-actions">
          <Link to="/transactions" className="btn-secondary">
            К списку
          </Link>
        </div>
      </section>
    )
  }

  return (
    <section className="page">
      <div className="page-header">
        <h2>{mode === 'edit' ? 'Редактировать запись' : 'Новая транзакция'}</h2>
        <Link to="/transactions" className="btn-secondary">
          Назад
        </Link>
      </div>

      <form className="transaction-form" onSubmit={handleSubmit} noValidate>
        <div className="form-group">
          <label htmlFor="tx-title">Название</label>
          <input
            id="tx-title"
            type="text"
            value={form.title}
            onChange={(e) => updateField('title', e.target.value)}
            placeholder="Например: Продукты в супермаркете"
            disabled={saving}
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="tx-amount">Сумма (₽)</label>
          <input
            id="tx-amount"
            type="number"
            step="0.01"
            min="0.01"
            value={form.amount}
            onChange={(e) => updateField('amount', e.target.value)}
            placeholder="0"
            disabled={saving}
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="tx-type">Тип операции</label>
          <select
            id="tx-type"
            value={form.type}
            onChange={(e) => updateField('type', e.target.value as TransactionType)}
            disabled={saving}
          >
            <option value="expense">Расход</option>
            <option value="income">Доход</option>
          </select>
        </div>

        <div className="form-group">
          <label htmlFor="tx-category">Категория</label>
          <input
            id="tx-category"
            type="text"
            value={form.category}
            onChange={(e) => updateField('category', e.target.value)}
            placeholder="food, salary, transport..."
            disabled={saving}
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="tx-date">Дата</label>
          <input
            id="tx-date"
            type="date"
            value={form.date}
            onChange={(e) => updateField('date', e.target.value)}
            disabled={saving}
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="tx-description">Описание (необязательно)</label>
          <textarea
            id="tx-description"
            rows={3}
            value={form.description}
            onChange={(e) => updateField('description', e.target.value)}
            placeholder="Комментарий к операции..."
            disabled={saving}
          />
        </div>

        {submitError && (
          <div className="error-message" role="alert">
            {submitError}
          </div>
        )}

        <div className="form-actions">
          <button type="submit" className="btn-primary" disabled={saving}>
            {saving
              ? 'Сохранение...'
              : mode === 'edit'
                ? 'Сохранить изменения'
                : 'Создать запись'}
          </button>
          <Link to="/transactions" className="btn-secondary">
            Отмена
          </Link>
        </div>
      </form>
    </section>
  )
}