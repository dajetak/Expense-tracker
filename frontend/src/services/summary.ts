import { supabase } from '../lib/supabase';

export interface CategorySummary {
  category: string;
  amount: number;
  share: number;
}

export interface SummaryResponse {
  user?: {
    id: string;
    email?: string;
  };
  count: number;
  totalIncome: number;
  totalExpense: number;
  balance: number;
  savingsRate: number;
  avgTransaction: number;
  topExpenseCategory: CategorySummary | null;
  expenseByCategory: CategorySummary[];
}

const API_BASE_URL =
  import.meta.env.VITE_API_URL || 'http://localhost:3001';

export async function fetchAuthorizedSummary(): Promise<SummaryResponse> {
  const {
    data: { session },
    error: sessionError,
  } = await supabase.auth.getSession();

  if (sessionError || !session?.access_token) {
    throw new Error('Нет активной сессии Supabase. Войдите в аккаунт.');
  }

  const response = await fetch(`${API_BASE_URL}/api/summary`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${session.access_token}`,
    },
  });

  if (!response.ok) {
    const errBody = await response.json().catch(() => ({}));
    throw new Error(errBody.error || `Ошибка сервера: ${response.status}`);
  }

  return response.json();
}
