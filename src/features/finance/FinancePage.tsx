import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  FiArrowDownCircle,
  FiArrowUpCircle,
  FiDollarSign,
  FiEdit2,
  FiPlus,
  FiPieChart,
  FiTarget,
  FiTrash2,
  FiTrendingUp
} from 'react-icons/fi'
import { PageHeader } from '@/components/ui/PageHeader'
import { GlassPanel } from '@/components/ui/GlassPanel'
import { Button } from '@/components/ui/Button'
import { Select } from '@/components/ui/Field'
import { Badge } from '@/components/ui/Badge'
import { StatCard } from '@/components/ui/StatCard'
import { ChartCard } from '@/components/ui/ChartCard'
import { BarChart, PieChart } from '@/components/charts/Charts'
import { EmptyState } from '@/components/ui/EmptyState'
import { Spinner } from '@/components/ui/Loader'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { TransactionFormModal } from './TransactionFormModal'
import { BudgetModal } from './BudgetModal'
import { formatCompactCurrency, formatCurrency, formatDate } from '@/lib/format'
import { cn } from '@/lib/utils'
import { toast } from '@/stores/toast-store'
import type { BudgetDTO, TransactionDTO, TxType } from '@shared/types/models'
import type { FinanceSummary } from '@shared/types/api'

export default function FinancePage() {
  const [transactions, setTransactions] = useState<TransactionDTO[]>([])
  const [budgets, setBudgets] = useState<BudgetDTO[]>([])
  const [summary, setSummary] = useState<FinanceSummary | null>(null)
  const [loading, setLoading] = useState(true)
  const [typeFilter, setTypeFilter] = useState<TxType | 'ALL'>('ALL')

  const [txForm, setTxForm] = useState(false)
  const [editingTx, setEditingTx] = useState<TransactionDTO | null>(null)
  const [deletingTx, setDeletingTx] = useState<TransactionDTO | null>(null)

  const [budgetForm, setBudgetForm] = useState(false)
  const [editingBudget, setEditingBudget] = useState<BudgetDTO | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [tx, b, s] = await Promise.all([
        window.titan.finance.listTransactions({ type: typeFilter }),
        window.titan.finance.listBudgets(),
        window.titan.finance.summary()
      ])
      setTransactions(tx)
      setBudgets(b)
      setSummary(s)
    } finally {
      setLoading(false)
    }
  }, [typeFilter])

  useEffect(() => {
    void load()
  }, [load])

  const monthlyNet = useMemo(
    () => (summary ? summary.monthly.map((m) => ({ label: m.label, value: m.income - m.expense })) : []),
    [summary]
  )

  const spentByCategory = useMemo(() => {
    const map = new Map<string, number>()
    if (summary) for (const c of summary.byCategory) map.set(c.label, c.value)
    return map
  }, [summary])

  const confirmDeleteTx = async () => {
    if (!deletingTx) return
    try {
      await window.titan.finance.removeTransaction(deletingTx.id)
      toast.success('Transaction deleted')
      void load()
    } catch (err) {
      toast.error('Delete failed', err instanceof Error ? err.message : undefined)
    }
  }

  const removeBudget = async (b: BudgetDTO) => {
    try {
      await window.titan.finance.removeBudget(b.id)
      toast.success('Budget removed', b.category)
      void load()
    } catch (err) {
      toast.error('Remove failed', err instanceof Error ? err.message : undefined)
    }
  }

  return (
    <div>
      <PageHeader
        title="Finance"
        subtitle="Revenue, expenses, and budgets"
        icon={<FiDollarSign />}
        actions={
          <Button onClick={() => { setEditingTx(null); setTxForm(true) }}>
            <FiPlus /> New transaction
          </Button>
        }
      />

      {summary && (
        <div className="mb-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatCard label="Total income" value={summary.income} icon={<FiArrowUpCircle />} tone="emerald" index={0} format={formatCompactCurrency} />
          <StatCard label="Total expense" value={summary.expense} icon={<FiArrowDownCircle />} tone="rose" index={1} format={formatCompactCurrency} />
          <StatCard label="Net profit" value={summary.net} icon={<FiTrendingUp />} tone="cyan" index={2} format={formatCompactCurrency} />
          <StatCard label="Budgets set" value={budgets.length} icon={<FiTarget />} tone="violet" index={3} />
        </div>
      )}

      <div className="mb-5 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <ChartCard title="Net by month" subtitle="Income minus expense, last 6 months" index={0}>
          {monthlyNet.length > 0 ? (
            <BarChart data={monthlyNet} color="cyan" format={formatCompactCurrency} />
          ) : (
            <EmptyState icon={<FiTrendingUp />} title="No data yet" />
          )}
        </ChartCard>
        <ChartCard title="Expenses by category" subtitle="Where the money goes" index={1}>
          {summary && summary.byCategory.length > 0 ? (
            <PieChart data={summary.byCategory} />
          ) : (
            <EmptyState icon={<FiPieChart />} title="No expenses yet" />
          )}
        </ChartCard>
      </div>

      {/* Budgets */}
      <GlassPanel className="mb-5 p-5">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="font-display text-base font-semibold text-content-primary">Budgets</h3>
          <Button variant="secondary" size="sm" onClick={() => { setEditingBudget(null); setBudgetForm(true) }}>
            <FiPlus /> Add budget
          </Button>
        </div>
        {budgets.length === 0 ? (
          <p className="py-4 text-center text-sm text-content-muted">
            No budgets set. Add one to track spending against a limit.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {budgets.map((b) => {
              const spent = spentByCategory.get(b.category) ?? 0
              const pct = b.limit > 0 ? Math.min(100, (spent / b.limit) * 100) : 0
              const over = spent > b.limit
              return (
                <div key={b.id} className="rounded-xl border border-surface-border/60 bg-surface-overlay/30 p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-content-primary">{b.category}</span>
                    <div className="flex items-center gap-1">
                      <button onClick={() => { setEditingBudget(b); setBudgetForm(true) }} className="text-content-muted hover:text-content-primary" aria-label="Edit budget">
                        <FiEdit2 size={14} />
                      </button>
                      <button onClick={() => void removeBudget(b)} className="text-content-muted hover:text-titan-rose" aria-label="Remove budget">
                        <FiTrash2 size={14} />
                      </button>
                    </div>
                  </div>
                  <div className="mt-2 flex items-center justify-between text-xs">
                    <span className={cn(over ? 'text-titan-rose' : 'text-content-secondary')}>
                      {formatCurrency(spent)} of {formatCurrency(b.limit)}
                    </span>
                    {over && <Badge tone="rose">Over budget</Badge>}
                  </div>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-overlay">
                    <div className={cn('h-full rounded-full', over ? 'bg-titan-rose' : 'bg-titan-emerald')} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </GlassPanel>

      {/* Transactions */}
      <GlassPanel className="overflow-hidden">
        <div className="flex items-center justify-between border-b border-surface-border/50 p-4">
          <h3 className="font-display text-base font-semibold text-content-primary">Transactions</h3>
          <Select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value as TxType | 'ALL')} className="w-40">
            <option value="ALL">All types</option>
            <option value="INCOME">Income</option>
            <option value="EXPENSE">Expense</option>
          </Select>
        </div>

        {loading ? (
          <div className="flex h-48 items-center justify-center">
            <Spinner className="h-7 w-7" />
          </div>
        ) : transactions.length === 0 ? (
          <EmptyState icon={<FiDollarSign />} title="No transactions" message="Add income or expenses to see them here." />
        ) : (
          <div>
            <div className="grid grid-cols-[1.6fr_1fr_1fr_0.8fr_0.5fr] gap-4 border-b border-surface-border/50 px-5 py-3 text-xs font-medium uppercase tracking-wide text-content-muted">
              <span>Label</span>
              <span>Category</span>
              <span>Date</span>
              <span className="text-right">Amount</span>
              <span className="text-right">Actions</span>
            </div>
            {transactions.map((t) => (
              <div key={t.id} className="grid grid-cols-[1.6fr_1fr_1fr_0.8fr_0.5fr] items-center gap-4 border-b border-surface-border/30 px-5 py-3 transition-colors hover:bg-surface-overlay/40">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-lg', t.type === 'INCOME' ? 'bg-titan-emerald/15 text-titan-emerald' : 'bg-titan-rose/15 text-titan-rose')}>
                    {t.type === 'INCOME' ? <FiArrowUpCircle size={16} /> : <FiArrowDownCircle size={16} />}
                  </span>
                  <span className="truncate text-sm font-medium text-content-primary">{t.label}</span>
                </div>
                <div className="text-sm text-content-secondary">{t.category}</div>
                <div className="text-sm text-content-muted">{formatDate(t.date)}</div>
                <div className={cn('text-right text-sm font-semibold', t.type === 'INCOME' ? 'text-titan-emerald' : 'text-titan-rose')}>
                  {t.type === 'INCOME' ? '+' : '−'}
                  {formatCurrency(t.amount)}
                </div>
                <div className="flex justify-end gap-1">
                  <Button variant="ghost" size="icon" onClick={() => { setEditingTx(t); setTxForm(true) }} aria-label="Edit">
                    <FiEdit2 />
                  </Button>
                  <Button variant="ghost" size="icon" onClick={() => setDeletingTx(t)} aria-label="Delete" className="hover:text-titan-rose">
                    <FiTrash2 />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </GlassPanel>

      <TransactionFormModal open={txForm} onClose={() => setTxForm(false)} editing={editingTx} onSaved={load} />
      <BudgetModal open={budgetForm} onClose={() => setBudgetForm(false)} editing={editingBudget} onSaved={load} />
      <ConfirmDialog
        open={!!deletingTx}
        onClose={() => setDeletingTx(null)}
        onConfirm={confirmDeleteTx}
        title="Delete transaction"
        message={`Delete "${deletingTx?.label}"? This cannot be undone.`}
        confirmLabel="Delete"
        danger
      />
    </div>
  )
}
