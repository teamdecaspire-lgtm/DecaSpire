import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../lib/apiClient'
import { EmptyState, Field, PageHeader, PrimaryButton, adminInput, panel } from '../components/admin/ui'

interface Payment {
  id: string
  productKey: string
  productName: string
  description: string
  amount: number
  status: 'pending' | 'paid'
  dueDate: string | null
  paidAt: string | null
}
const rupees = (n: number) => `₹${n.toLocaleString('en-IN')}`

export function PaymentsPage() {
  const queryClient = useQueryClient()
  const [productKey, setProductKey] = useState('artist-portfolio')
  const [description, setDescription] = useState('')
  const [amount, setAmount] = useState('')
  const [dueDate, setDueDate] = useState('')
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['studio-payments'] })

  const { data } = useQuery({
    queryKey: ['studio-payments'],
    queryFn: async () => (await api.get('/studio/payments')).data as { totals: { pending: number; paid: number }; payments: Payment[] },
  })
  const add = useMutation({
    mutationFn: () => api.post('/studio/payments', { productKey, description, amount: Number(amount), dueDate: dueDate || undefined }),
    onSuccess: () => {
      setDescription('')
      setAmount('')
      setDueDate('')
      refresh()
    },
  })
  const setStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) => api.patch(`/studio/payments/${id}`, { status }),
    onSuccess: refresh,
  })
  const remove = useMutation({ mutationFn: (id: string) => api.delete(`/studio/payments/${id}`), onSuccess: refresh })

  return (
    <div>
      <PageHeader title="Payments" description="What customers owe Decaspire, and what has been paid." />
      <div className="mt-4 grid grid-cols-2 gap-3 sm:max-w-md">
        <div className={`${panel} p-4`}>
          <div className="eyebrow text-ink-soft">Pending</div>
          <div className="mt-1 text-3xl font-semibold tabular-nums text-accent">{rupees(data?.totals.pending ?? 0)}</div>
        </div>
        <div className={`${panel} p-4`}>
          <div className="eyebrow text-ink-soft">Received</div>
          <div className="mt-1 text-3xl font-semibold tabular-nums">{rupees(data?.totals.paid ?? 0)}</div>
        </div>
      </div>

      <form
        className={`${panel} mt-6 grid gap-3 p-4 sm:grid-cols-[1fr_2fr_1fr_1fr_auto] sm:items-end`}
        onSubmit={(e) => {
          e.preventDefault()
          add.mutate()
        }}
      >
        <Field label="Customer">
          <select className={adminInput} value={productKey} onChange={(e) => setProductKey(e.target.value)}>
            <option value="artist-portfolio">Artz by Gayathiri</option>
            <option value="commission-tracker">Commission Tracker</option>
            <option value="skilltree">SkillTree</option>
          </select>
        </Field>
        <Field label="For">
          <input className={adminInput} value={description} onChange={(e) => setDescription(e.target.value)} required minLength={2} placeholder="e.g. Website build, 50% advance" />
        </Field>
        <Field label="Amount (₹)">
          <input className={adminInput} type="number" min={1} value={amount} onChange={(e) => setAmount(e.target.value)} required />
        </Field>
        <Field label="Due">
          <input className={adminInput} type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
        </Field>
        <PrimaryButton type="submit" busy={add.isPending}>Add</PrimaryButton>
      </form>

      {data && data.payments.length === 0 && <EmptyState>No payments tracked yet.</EmptyState>}
      <ul className="mt-4 grid gap-2">
        {data?.payments.map((p) => {
          const overdue = p.status === 'pending' && p.dueDate && new Date(p.dueDate) < new Date()
          return (
            <li key={p.id} className={`${panel} flex flex-wrap items-center justify-between gap-3 p-4`}>
              <div>
                <div className="font-medium">{p.description}</div>
                <div className="text-xs text-ink-soft">
                  {p.productName}
                  {p.dueDate && ` · due ${new Date(p.dueDate).toLocaleDateString()}`}
                  {p.paidAt && ` · paid ${new Date(p.paidAt).toLocaleDateString()}`}
                  {overdue && <span className="ml-1 text-danger"> · overdue</span>}
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-semibold tabular-nums">{rupees(p.amount)}</span>
                <button
                  type="button"
                  onClick={() => setStatus.mutate({ id: p.id, status: p.status === 'paid' ? 'pending' : 'paid' })}
                  className={`rounded-full border px-3 py-1 text-xs ${p.status === 'paid' ? 'border-success text-success' : 'border-border'}`}
                >
                  {p.status === 'paid' ? 'Paid ✓' : 'Mark paid'}
                </button>
                <button type="button" onClick={() => confirm('Delete this payment?') && remove.mutate(p.id)} className="text-xs text-ink-soft hover:text-danger">
                  Delete
                </button>
              </div>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
