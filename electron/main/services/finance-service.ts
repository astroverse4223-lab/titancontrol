import type { Prisma } from '@prisma/client'
import { prisma } from './db'
import { toBudgetDTO, toTransactionDTO } from './mappers'
import { logActivity } from './activity-service'
import type { BudgetDTO, SeriesPoint, TransactionDTO } from '@shared/types/models'
import type {
  BudgetInput,
  FinanceSummary,
  TransactionCreateInput,
  TransactionListQuery,
  TransactionUpdateInput
} from '@shared/types/api'

const MONTH_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

// ───────────────────────────── Transactions ─────────────────────────────

export async function listTransactions(query: TransactionListQuery = {}): Promise<TransactionDTO[]> {
  const where: Prisma.TransactionWhereInput = {}
  if (query.type && query.type !== 'ALL') where.type = query.type
  if (query.category && query.category.trim()) where.category = query.category.trim()
  if (query.search?.trim()) {
    const s = query.search.trim()
    where.OR = [{ label: { contains: s } }, { notes: { contains: s } }]
  }
  const rows = await prisma.transaction.findMany({ where, orderBy: { date: 'desc' } })
  return rows.map(toTransactionDTO)
}

export async function createTransaction(input: TransactionCreateInput): Promise<TransactionDTO> {
  const tx = await prisma.transaction.create({
    data: {
      label: input.label.trim(),
      type: input.type,
      category: input.category?.trim() || 'General',
      amount: input.amount,
      date: input.date ? new Date(input.date) : new Date(),
      notes: input.notes?.trim() ?? ''
    }
  })
  await logActivity({ action: 'transaction.created', entity: 'Transaction', detail: tx.label })
  return toTransactionDTO(tx)
}

export async function updateTransaction(input: TransactionUpdateInput): Promise<TransactionDTO> {
  const data: Prisma.TransactionUpdateInput = {}
  if (input.label !== undefined) data.label = input.label.trim()
  if (input.type !== undefined) data.type = input.type
  if (input.category !== undefined) data.category = input.category.trim() || 'General'
  if (input.amount !== undefined) data.amount = input.amount
  if (input.date !== undefined) data.date = new Date(input.date)
  if (input.notes !== undefined) data.notes = input.notes.trim()

  const tx = await prisma.transaction.update({ where: { id: input.id }, data })
  return toTransactionDTO(tx)
}

export async function deleteTransaction(id: string): Promise<{ id: string }> {
  await prisma.transaction.delete({ where: { id } })
  return { id }
}

// ───────────────────────────── Budgets ─────────────────────────────

export async function listBudgets(): Promise<BudgetDTO[]> {
  const rows = await prisma.budget.findMany({ orderBy: { category: 'asc' } })
  return rows.map(toBudgetDTO)
}

/** Upsert a budget by category (category is unique). */
export async function saveBudget(input: BudgetInput): Promise<BudgetDTO> {
  const category = input.category.trim()
  const budget = await prisma.budget.upsert({
    where: { category },
    create: { category, limit: input.limit, period: input.period ?? 'MONTHLY' },
    update: { limit: input.limit, period: input.period ?? 'MONTHLY' }
  })
  return toBudgetDTO(budget)
}

export async function deleteBudget(id: string): Promise<{ id: string }> {
  await prisma.budget.delete({ where: { id } })
  return { id }
}

// ───────────────────────────── Summary ─────────────────────────────

export async function financeSummary(): Promise<FinanceSummary> {
  const transactions = await prisma.transaction.findMany({
    select: { type: true, amount: true, category: true, date: true }
  })

  let income = 0
  let expense = 0
  const categoryTotals = new Map<string, number>()

  // Last 6 months of income vs expense.
  const now = new Date()
  const months: { key: string; label: string; income: number; expense: number }[] = []
  const monthIndex = new Map<string, number>()
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    const key = `${d.getFullYear()}-${d.getMonth()}`
    monthIndex.set(key, months.length)
    months.push({ key, label: MONTH_LABELS[d.getMonth()], income: 0, expense: 0 })
  }

  for (const t of transactions) {
    if (t.type === 'INCOME') income += t.amount
    else {
      expense += t.amount
      categoryTotals.set(t.category, (categoryTotals.get(t.category) ?? 0) + t.amount)
    }
    const idx = monthIndex.get(`${t.date.getFullYear()}-${t.date.getMonth()}`)
    if (idx !== undefined) {
      if (t.type === 'INCOME') months[idx].income += t.amount
      else months[idx].expense += t.amount
    }
  }

  const byCategory: SeriesPoint[] = [...categoryTotals.entries()]
    .map(([label, value]) => ({ label, value: Math.round(value) }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 8)

  return {
    income: Math.round(income),
    expense: Math.round(expense),
    net: Math.round(income - expense),
    byCategory,
    monthly: months.map((m) => ({
      label: m.label,
      income: Math.round(m.income),
      expense: Math.round(m.expense)
    }))
  }
}
