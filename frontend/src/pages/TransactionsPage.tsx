import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router'
import type { Transaction, TransactionType } from '../services/transactions'
import {
  fetchAuthorizedSummary,
  type SummaryResponse,
} from '../services/summary'

type TypeFilter = 'all' | TransactionType

type TransactionsPageProps = {
  transactions: Transaction[]
  loading?: boolean
  error?: string | null
  onReload?: () => void | Promise<void>
}

export function TransactionsPage({
  transactions,
  loading = false,
  error = null,
  onReload,
}: TransactionsPageProps) {
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [apiSummary, setApiSummary] = useState<SummaryResponse | null>(null)
  const [summaryLoading, setSummaryLoading] = useState(false)
  const [summaryError, setSummaryError] = useState<string | null>(null)

  const filteredTransactions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()

    return transactions.filter((tx) => {
      const matchesType = typeFilter === 'all' || tx.type === typeFilter
      if (!matchesType) return false

      if (!q) return true

      const inTitle = (tx.title ?? '').toLowerCase().includes(q)
      const inCategory = (tx.category ?? '').toLowerCase().includes(q)
      const inDescription = (tx.description ?? '').toLowerCase().includes(q)
      return inTitle || inCategory || inDescription
    })
  }, [transactions, typeFilter, searchQuery])

  useEffect(() => {
    let cancelled = false

    async function loadSummary() {
      setSummaryLoading(true)
      setSummaryError(null)
      try {
        const data = await fetchAuthorizedSummary()
        if (!cancelled) {
          setApiSummary(data)
        }
      } catch (err) {
        if (!cancelled) {
          setSummaryError(
            err instanceof Error ? err.message : 'Ошибка загрузки авторизованной сводки'
          )
        }
      } finally {
        if (!cancelled) {
          setSummaryLoading(false)
        }
      }
    }

    void loadSummary()

    return () => {
      cancelled = true
    }
  }, [transactions])

  const hasActiveFilters = typeFilter !== 'all' || searchQuery.trim().length > 0

  function handleResetFilters() {
    setTypeFilter('all')
    setSearchQuery('')
  }

  const income = apiSummary?.totalIncome ?? 0
  const expense = apiSummary?.totalExpense ?? 0
  const balance = apiSummary?.balance ?? 0

  return (
    <section className="page">
      <div className="page-header">
        <h2>Мои транзакции</h2>
        <Link to="/transactions/new" className="btn-primary">
          + Добавить запись
        </Link>
      </div>

      <div className="summary-grid">
        <div className="summary-card">
          <span className="summary-label">Доходы</span>
          <strong className="summary-value income-text">+{income} ₽</strong>
        </div>
        <div className="summary-card">
          <span className="summary-label">Расходы</span>
          <strong className="summary-value expense-text">-{expense} ₽</strong>
        </div>
        <div className="summary-card">
          <span className="summary-label">Баланс</span>
          <strong className={`summary-value ${balance >= 0 ? 'income-text' : 'expense-text'}`}>
            {balance >= 0 ? `+${balance}` : balance} ₽
          </strong>
        </div>
      </div>

      {summaryLoading && <p className="empty-message">Загрузка сводки через защищённый API...</p>}
      {summaryError && <p className="error-message">{summaryError}</p>}
      {apiSummary && !summaryError && (
        <p className="empty-message">
          Пользователь: {apiSummary.user?.email ?? 'авторизован'} | Операций: {apiSummary.count} | Норма сбережений: {apiSummary.savingsRate}%
          {apiSummary.topExpenseCategory
            ? ` | Топ расход: ${apiSummary.topExpenseCategory.category} (${apiSummary.topExpenseCategory.amount} ₽)`
            : ''}
        </p>
      )}

      <div className="filter-panel">
        <label>
          <span>Тип:</span>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as TypeFilter)}
          >
            <option value="all">Все операции</option>
            <option value="income">Доходы</option>
            <option value="expense">Расходы</option>
          </select>
        </label>

        <label className="search-field">
          <span>Поиск:</span>
          <input
            type="search"
            placeholder="Название, категория или описание..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </label>

        {hasActiveFilters && (
          <button type="button" className="btn-reset" onClick={handleResetFilters}>
            Сбросить
          </button>
        )}
      </div>

      {loading && <p className="empty-message">Загрузка транзакций...</p>}

      {error && (
        <div className="error-message">
          <p>{error}</p>
          {onReload && (
            <button type="button" className="btn-secondary" onClick={() => void onReload()}>
              Повторить
            </button>
          )}
        </div>
      )}

      {!loading && !error && filteredTransactions.length === 0 && (
        <p className="empty-message">
          {hasActiveFilters
            ? 'По заданным фильтрам ничего не найдено.'
            : 'Записей пока нет. Добавьте первую транзакцию.'}
        </p>
      )}

      {!loading && !error && filteredTransactions.length > 0 && (
        <div className="transaction-list">
          {filteredTransactions.map((tx) => {
            const isIncome = tx.type === 'income'
            return (
              <article
                key={tx.id}
                className={`transaction-card ${isIncome ? 'income' : 'expense'}`}
              >
                <div className="card-header">
                  <h3>{tx.title}</h3>
                  <span className={`amount ${isIncome ? 'income-text' : 'expense-text'}`}>
                    {isIncome ? `+${tx.amount} ₽` : `-${tx.amount} ₽`}
                  </span>
                </div>

                {tx.description && <p className="description">{tx.description}</p>}

                <div className="card-footer">
                  <span className="badge">{tx.category ?? 'Без категории'}</span>
                  <span className="date">Дата: {tx.date}</span>
                  <Link to={`/transactions/${tx.id}`} className="details-link">
                    Подробнее →
                  </Link>
                </div>
              </article>
            )
          })}
        </div>
      )}
    </section>
  )
}
