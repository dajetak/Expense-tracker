import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { createClient } from '@supabase/supabase-js';

const app = express();
const PORT = process.env.PORT || 3001;

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('Не заданы SUPABASE_URL или SUPABASE_ANON_KEY в backend/.env');
  process.exit(1);
}

const authClient = createClient(supabaseUrl, supabaseAnonKey);

app.use(cors());
app.use(express.json());

// Middleware проверки JWT-токена Supabase
async function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const match = authHeader.match(/^Bearer\s+(.+)$/i);

  if (!match) {
    return res.status(401).json({ error: 'Требуется заголовок Authorization: Bearer <token>' });
  }

  const token = match[1].trim();
  const { data, error } = await authClient.auth.getUser(token);

  if (error || !data.user) {
    return res.status(401).json({ error: 'Недействительный или просроченный токен' });
  }

  req.user = data.user;
  req.accessToken = token;

  // Клиент с токеном пользователя, чтобы соблюдались политики RLS в Supabase
  req.userSupabase = createClient(supabaseUrl, supabaseAnonKey, {
    global: {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
  });

  next();
}

function calculateSummary(transactions) {
  let totalIncome = 0;
  let totalExpense = 0;
  const byCategory = {};

  for (const tx of transactions) {
    const amount = Number(tx.amount) || 0;
    const category =
      String(tx.category ?? tx.category_id ?? 'Без категории').trim() || 'Без категории';

    if (tx.type === 'income') {
      totalIncome += amount;
    } else if (tx.type === 'expense') {
      totalExpense += amount;
      byCategory[category] = (byCategory[category] || 0) + amount;
    }
  }

  const balance = totalIncome - totalExpense;
  const savingsRate =
    totalIncome > 0 ? Math.round((balance / totalIncome) * 100) : 0;

  const expenseByCategory = Object.entries(byCategory)
    .map(([category, amount]) => ({
      category,
      amount: Number(amount.toFixed(2)),
      share:
        totalExpense > 0
          ? Number(((amount / totalExpense) * 100).toFixed(1))
          : 0,
    }))
    .sort((a, b) => b.amount - a.amount);

  const topExpenseCategory = expenseByCategory[0] || null;
  const avgTransaction =
    transactions.length > 0
      ? Number(
          (
            transactions.reduce((sum, tx) => sum + (Number(tx.amount) || 0), 0) /
            transactions.length
          ).toFixed(2)
        )
      : 0;

  return {
    count: transactions.length,
    totalIncome: Number(totalIncome.toFixed(2)),
    totalExpense: Number(totalExpense.toFixed(2)),
    balance: Number(balance.toFixed(2)),
    savingsRate,
    avgTransaction,
    topExpenseCategory,
    expenseByCategory,
  };
}

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', message: 'Express API работает' });
});

// Авторизованный расчёт сводки по данным текущего пользователя из Supabase
app.get('/api/summary', requireAuth, async (req, res) => {
  try {
    const { data, error } = await req.userSupabase
      .from('transactions')
      .select('id, title, amount, type, category, date, description')
      .eq('owner_id', req.user.id);

    if (error) {
      return res.status(500).json({ error: error.message || 'Ошибка чтения из Supabase' });
    }

    const summary = calculateSummary(data ?? []);
    res.json({
      user: {
        id: req.user.id,
        email: req.user.email,
      },
      ...summary,
    });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Внутренняя ошибка сервера',
    });
  }
});

// Запасной POST-эндпоинт для расчёта переданного массива (также защищён токеном)
app.post('/api/summary', requireAuth, (req, res) => {
  const { transactions } = req.body;
  if (!Array.isArray(transactions)) {
    return res.status(400).json({ error: 'Поле transactions должно быть массивом' });
  }
  res.json(calculateSummary(transactions));
});

app.listen(PORT, () => {
  console.log(`Server started on http://localhost:${PORT}`);
});
