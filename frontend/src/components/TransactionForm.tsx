import { useState } from 'react'
import type { FormEvent } from 'react'
import type { TransactionDraft, TransactionType } from '../types/transaction'
import { useCategories } from '../hooks/useCategories'

type TransactionFormProps = {
  initialValues: TransactionDraft
  onSave: (draft: TransactionDraft) => void
  onCancel: () => void
}

export function TransactionForm({ initialValues, onSave, onCancel }: TransactionFormProps) {
  const [draft, setDraft] = useState<TransactionDraft>(() => ({ ...initialValues }))
  const [error, setError] = useState('')

  // 1. Подключаем хук загрузки категорий по HTTP
  const { load, retry } = useCategories()
  const categories = load.status === 'success' ? load.data : []

  // 2. Проверяем, существует ли выбранный в черновике ID категории в загруженном справочнике
  const selectedCategoryExists = categories.some((cat) => cat.id === draft.category)

  // 3. Сохранение разрешено только если справочник успешно загружен и категория выбрана корректно
  const canSave = load.status === 'success' && selectedCategoryExists

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    
    // Защита сохранения на случай обхода disabled
    if (!canSave) {
      setError('Дождитесь загрузки справочника и выберите доступную категорию.')
      return
    }

    const title = draft.title.trim()
    if (title.length < 3 || title.length > 100) {
      setError('Название должно содержать от 3 до 100 символов.')
      return
    }

    if (Number.isNaN(draft.amount) || draft.amount <= 0) {
      setError('Сумма должна быть положительным числом.')
      return
    }

    if (!draft.date) {
      setError('Укажите дату транзакции.')
      return
    }

    setError('')
    onSave({ ...draft, title })
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="transaction-form">
      <div className="form-group">
        <label htmlFor="tx-title">Название</label>
        <input 
          id="tx-title" 
          type="text"
          value={draft.title} 
          required
          onChange={(e) => setDraft({ ...draft, title: e.target.value })} 
        />
      </div>

      <div className="form-group">
        <label htmlFor="tx-amount">Сумма (₽)</label>
        <input 
          id="tx-amount" 
          type="number"
          step="0.01"
          value={draft.amount || ''} 
          required
          onChange={(e) => setDraft({ ...draft, amount: parseFloat(e.target.value) || 0 })} 
        />
      </div>

      <div className="form-group">
        <label htmlFor="tx-type">Тип операции</label>
        <select 
          id="tx-type" 
          value={draft.type}
          onChange={(e) => setDraft({ ...draft, type: e.target.value as TransactionType })}
        >
          <option value="expense">Расход</option>
          <option value="income">Доход</option>
        </select>
      </div>

      <div className="form-group">
        <label htmlFor="tx-category">Категория</label>
        <select 
          id="tx-category" 
          value={draft.category}
          required
          disabled={load.status !== 'success' || categories.length === 0}
          onChange={(e) => setDraft({ ...draft, category: e.target.value })}
        >
          <option value="">Выберите категорию</option>
          {/* Если старый id категории пока не найден в свежем справочнике, показываем его деактивированным */}
          {draft.category !== '' && !selectedCategoryExists && (
            <option value={draft.category} disabled>
              Текущий код: {draft.category}
            </option>
          )}
          {categories.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.name}
            </option>
          ))}
        </select>
      </div>

      {/* Отображение сетевых состояний загрузки, ошибки и пустого справочника */}
      {load.status === 'loading' && (
        <p role="status">Загружаем категории...</p>
      )}

      {load.status === 'error' && (
        <div className="error-block">
          <p role="alert">{load.message}</p>
          <button type="button" onClick={retry}>Повторить</button>
        </div>
      )}

      {load.status === 'success' && categories.length === 0 && (
        <div className="empty-block">
          <p role="status">Категорий пока нет. Сохранение недоступно.</p>
          <button type="button" onClick={retry}>Повторить</button>
        </div>
      )}

      <div className="form-group">
        <label htmlFor="tx-date">Дата</label>
        <input 
          id="tx-date" 
          type="date"
          value={draft.date} 
          required
          onChange={(e) => setDraft({ ...draft, date: e.target.value })} 
        />
      </div>

      <div className="form-group">
        <label htmlFor="tx-desc">Описание</label>
        <textarea 
          id="tx-desc" 
          value={draft.description}
          onChange={(e) => setDraft({ ...draft, description: e.target.value })} 
        />
      </div>

      {error && <p role="alert" className="error-message">{error}</p>}

      <div className="form-actions">
        {/* Кнопка отправки блокируется, пока справочник не готов или категория не выбрана */}
        <button type="submit" disabled={!canSave} className="btn-primary">Сохранить</button>
        <button type="button" onClick={onCancel} className="btn-secondary">Отмена</button>
      </div>
    </form>
  )
}