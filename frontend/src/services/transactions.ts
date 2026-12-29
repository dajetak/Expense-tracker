import { supabase } from '../lib/supabase'

export type TransactionType = 'income' | 'expense'

export type Transaction = {
  id: string
  owner_id: string
  title: string
  amount: number
  type: TransactionType
  category: string
  date: string
  description: string | null
  created_at?: string
}

export type TransactionInput = {
  title: string
  amount: number
  type: TransactionType
  category: string
  date: string
  description?: string | null
}

export async function getTransactions(): Promise<Transaction[]> {
  const { data, error } = await supabase
    .from('transactions')
    .select('*')
    .order('date', { ascending: false })
    .order('created_at', { ascending: false })

  if (error) {
    throw new Error(error.message)
  }

  return (data ?? []) as Transaction[]
}

export async function getTransactionById(id: string): Promise<Transaction | null> {
  const { data, error } = await supabase
    .from('transactions')
    .select('*')
    .eq('id', id)
    .maybeSingle()

  if (error) {
    throw new Error(error.message)
  }

  return (data as Transaction | null) ?? null
}

export async function createTransaction(input: TransactionInput): Promise<Transaction> {
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser()

  if (userError || !user) {
    throw new Error('Сессия пользователя не найдена. Войдите заново.')
  }

  const payload = {
    owner_id: user.id,
    title: input.title.trim(),
    amount: input.amount,
    type: input.type,
    category: input.category.trim(),
    date: input.date,
    description: input.description?.trim() ? input.description.trim() : null,
  }

  const { data, error } = await supabase
    .from('transactions')
    .insert(payload)
    .select('*')
    .single()

  if (error) {
    throw new Error(error.message)
  }

  return data as Transaction
}

export async function updateTransaction(
  id: string,
  input: Partial<TransactionInput>,
): Promise<Transaction> {
  const patch: Record<string, unknown> = {}

  if (input.title !== undefined) patch.title = input.title.trim()
  if (input.amount !== undefined) patch.amount = input.amount
  if (input.type !== undefined) patch.type = input.type
  if (input.category !== undefined) patch.category = input.category.trim()
  if (input.date !== undefined) patch.date = input.date
  if (input.description !== undefined) {
    patch.description = input.description?.trim() ? input.description.trim() : null
  }

  const { data, error } = await supabase
    .from('transactions')
    .update(patch)
    .eq('id', id)
    .select('*')
    .single()

  if (error) {
    throw new Error(error.message)
  }

  return data as Transaction
}

export async function deleteTransaction(id: string): Promise<void> {
  const { error } = await supabase
    .from('transactions')
    .delete()
    .eq('id', id)

  if (error) {
    throw new Error(error.message)
  }
}