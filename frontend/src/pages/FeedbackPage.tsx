import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../lib/apiClient'
import { EmptyState, FilterTabs, PageHeader, panel } from '../components/admin/ui'

interface Item {
  id: string
  kind: 'bug' | 'feature'
  title: string
  details: string
  pageUrl: string | null
  status: 'new' | 'contacted' | 'closed'
  createdAt: string
  source: { name: string }
}
type Filter = 'all' | 'bug' | 'feature'

export function FeedbackPage() {
  const queryClient = useQueryClient()
  const [filter, setFilter] = useState<Filter>('all')
  const { data, isError } = useQuery({
    queryKey: ['studio-feedback'],
    queryFn: async () => (await api.get('/studio/feedback')).data as Item[],
  })
  const setStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) => api.patch(`/studio/feedback/${id}`, { status }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['studio-feedback'] }),
  })
  const remove = useMutation({
    mutationFn: (id: string) => api.delete(`/studio/feedback/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['studio-feedback'] }),
  })
  const items = (data ?? []).filter((i) => filter === 'all' || i.kind === filter)

  return (
    <div>
      <PageHeader title="Bugs & ideas" description="Reports customers send from their own admin." count={data?.length} />
      <div className="mt-4">
        <FilterTabs
          value={filter}
          onChange={setFilter}
          options={[
            { value: 'all', label: 'All', count: data?.length ?? 0 },
            { value: 'bug', label: 'Bugs', count: data?.filter((i) => i.kind === 'bug').length ?? 0 },
            { value: 'feature', label: 'Ideas', count: data?.filter((i) => i.kind === 'feature').length ?? 0 },
          ]}
        />
      </div>
      {isError && <p className="mt-4 text-sm text-danger">Could not reach the product.</p>}
      {data && items.length === 0 && <EmptyState>Nothing here yet.</EmptyState>}
      <ul className="mt-4 grid gap-3">
        {items.map((i) => (
          <li key={i.id} className={`${panel} p-4`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className={`rounded-full px-2 py-0.5 text-xs ${i.kind === 'bug' ? 'bg-accent-soft text-accent' : 'bg-paper-soft'}`}>
                  {i.kind === 'bug' ? 'Bug' : 'Idea'}
                </span>
                <span className="font-medium">{i.title}</span>
              </div>
              <select
                value={i.status}
                onChange={(e) => setStatus.mutate({ id: i.id, status: e.target.value })}
                className="rounded border border-border bg-frame px-2 py-1 text-sm"
                aria-label="Status"
              >
                <option value="new">New</option>
                <option value="contacted">In progress</option>
                <option value="closed">Done</option>
              </select>
            </div>
            <p className="mt-1 text-xs text-ink-soft">
              {i.source.name} · {new Date(i.createdAt).toLocaleString()}
              {i.pageUrl ? ` · on ${i.pageUrl}` : ''}
            </p>
            <p className="mt-2 whitespace-pre-wrap text-sm">{i.details}</p>
            <button
              type="button"
              disabled={remove.isPending}
              onClick={() => {
                if (window.confirm(`Delete “${i.title}”? It is removed for the customer too and cannot be undone.`)) {
                  remove.mutate(i.id)
                }
              }}
              className="mt-3 text-xs text-danger hover:underline disabled:opacity-60"
            >
              Delete
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
