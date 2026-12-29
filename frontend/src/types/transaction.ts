export type TransactionType = 'income' | 'expense'

export type TransactionCategory = string

export interface Transaction {
  id: string
  title: string
  description: string
  amount: number
  type: TransactionType
  category: TransactionCategory
  date: string
}

export type TransactionDraft = Omit<Transaction, 'id'>