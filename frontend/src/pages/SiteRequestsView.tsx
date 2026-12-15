import { useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../lib/apiClient'
import type { InquiryStatus, SiteRequest } from '../lib/types'
import { EmptyState, FilterTabs, PageHeader, panel } from '../components/admin/ui'

type Filter = InquiryStatus | 'all'

const STATUS_STYLE: Record<InquiryStatus, string> = {
  new: 'bg-accent/10 text-accent',
  contacted: 'bg-[#c58a2b]/15 text-[#8a5f17]',
  closed: 'bg-paper-soft text-ink-soft',
}

function whatsappLink(phone: string, text: string) {
  let digits = phone.replace(/\D/g, '')
  if (digits.length === 10) digits = `91${digits}`
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`
}

const REFERRER_NAMES: [RegExp, string][] = [
  [/(^|\.)instagram\.com$/, 'Instagram'],
  [/(^|\.)youtube\.com$|(^|\.)youtu\.be$/, 'YouTube'],
  [/(^|\.)google\./, 'Google'],
  [/(^|\.)facebook\.com$|(^|\.)fb\.com$/, 'Facebook'],
  [/(^|\.)whatsapp\.com$|^wa\.me$/, 'WhatsApp'],
  [/(^|\.)pinterest\./, 'Pinterest'],
]

/** "Instagram", "example.com", or "Direct" when no page sent the visitor. */
function describeReferrer(referrer: string | null) {
  if (!referrer) return 'Direct'
  try {
    const host = new URL(referrer).hostname.replace(/^www\./, '')
    return REFERRER_NAMES.find(([re]) => re.test(host))?.[1] ?? host
  } catch {
    return 'Direct'
  }
}

const relativeTime = new Intl.RelativeTimeFormat('en', { numeric: 'auto', style: 'short' })

function timeAgo(iso: string) {
  const mins = Math.round((new Date(iso).getTime() - Date.now()) / 60000)
  if (Math.abs(mins) < 1) return 'just now'
  if (Math.abs(mins) < 60) return relativeTime.format(mins, 'minute')
  const hours = Math.round(mins / 60)
  if (Math.abs(hours) < 24) return relativeTime.format(hours, 'hour')
  const days = Math.round(hours / 24)
  return Math.abs(days) < 30 ? relativeTime.format(days, 'day') : new Date(iso).toLocaleDateString()
}

export function SiteRequestsView({ base = '/studio/site-requests', title = 'Website requests', description }: { base?: string; title?: string; description?: string }) {
  const queryClient = useQueryClient()
  const { data: requests } = useQuery({
    queryKey: [base],
    queryFn: async () => (await api.get(base)).data as SiteRequest[],
  })
  const [params, setParams] = useSearchParams()
  const rawFilter = params.get('filter')
  const filter: Filter = rawFilter === 'contacted' || rawFilter === 'closed' || rawFilter === 'all' ? rawFilter : 'new'
  const setFilter = (value: Filter) => setParams(value === 'new' ? {} : { filter: value }, { replace: true })

  const counts = useMemo(() => {
    const c = { all: 0, new: 0, contacted: 0, closed: 0 }
    for (const r of requests ?? []) {
      c.all += 1
      c[r.status] += 1
    }
    return c
  }, [requests])

  const visible = (requests ?? []).filter((r) => filter === 'all' || r.status === filter)

  async function setStatus(id: string, status: InquiryStatus) {
    await api.patch(`${base}/${id}`, { status })
    queryClient.invalidateQueries({ queryKey: [base] })
    queryClient.invalidateQueries({ queryKey: ['studio-summary'] })
  }

  async function remove(r: SiteRequest) {
    if (!window.confirm(`Remove the website request from ${r.name}? This can't be undone.`)) return
    try {
      await api.delete(`${base}/${r.id}`)
    } catch {
      window.alert('Could not remove this request — please try again.')
      return
    }
    queryClient.invalidateQueries({ queryKey: [base] })
    queryClient.invalidateQueries({ queryKey: ['studio-summary'] })
  }

  return (
    <div>
      <PageHeader
        title={title}
        description={
          description ??
          'Visitors who want a custom website of their own, after seeing this one. Reply, then move them along as the conversation progresses.'
        }
      />

      <div className="mt-6">
        <FilterTabs<Filter>
          value={filter}
          onChange={setFilter}
          options={[
            { value: 'new', label: 'New', count: counts.new },
            { value: 'contacted', label: 'Contacted', count: counts.contacted },
            { value: 'closed', label: 'Closed', count: counts.closed },
            { value: 'all', label: 'All', count: counts.all },
          ]}
        />
      </div>

      <div className="mt-6 space-y-3">
        {requests && visible.length === 0 && (
          <EmptyState>{filter === 'new' ? 'No new requests — you’re all caught up.' : 'Nothing here.'}</EmptyState>
        )}
        {visible.map((r) => {
          const subject = r.projectName ? `Re: your website for ${r.projectName}` : 'Re: your website request'
          const greeting = `Hi ${r.name}, thank you for your interest in a custom website!`
          return (
            <article key={r.id} className={`${panel} p-5`}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium">{r.name}</span>
                    {r.projectName && (
                      <span className="rounded-full bg-ink px-2 py-0.5 text-[0.6875rem] font-medium text-paper">
                        {r.projectName}
                      </span>
                    )}
                    <span
                      className={`rounded-full px-2 py-0.5 text-[0.6875rem] font-medium capitalize ${STATUS_STYLE[r.status]}`}
                    >
                      {r.status}
                    </span>
                  </div>
                  <div className="mt-1 text-xs text-ink-soft">
                    {r.budget ? `Budget: ${r.budget}` : 'No budget given'} · {timeAgo(r.createdAt)}
                  </div>
                  <dl className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs">
                    <div className="flex gap-1.5">
                      <dt className="text-ink-soft">Site</dt>
                      <dd className="font-medium">{r.source?.name ?? 'Unknown'}</dd>
                    </div>
                    <div className="flex gap-1.5">
                      <dt className="text-ink-soft">Found via</dt>
                      <dd className="font-medium">{describeReferrer(r.referrer)}</dd>
                    </div>
                    {r.fromPage && (
                      <div className="flex gap-1.5">
                        <dt className="text-ink-soft">From page</dt>
                        <dd className="font-medium">{r.fromPage}</dd>
                      </div>
                    )}
                  </dl>
                </div>
                <select
                  value={r.status}
                  onChange={(e) => setStatus(r.id, e.target.value as InquiryStatus)}
                  aria-label={`Status of website request from ${r.name}`}
                  className="rounded-md border border-border bg-frame px-2.5 py-1.5 text-xs focus:border-ink focus:outline-none"
                >
                  <option value="new">New</option>
                  <option value="contacted">Contacted</option>
                  <option value="closed">Closed</option>
                </select>
              </div>

              {r.referenceUrl && (
                <p className="mt-3 text-sm">
                  <span className="text-ink-soft">Reference: </span>
                  <a href={r.referenceUrl} target="_blank" rel="noreferrer" className="text-ink underline underline-offset-2">
                    {r.referenceUrl}
                  </a>
                </p>
              )}

              <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-ink">{r.message}</p>

              {r.referenceImages?.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {r.referenceImages.map((url, n) => (
                    <a key={url} href={url} target="_blank" rel="noreferrer" aria-label={`Open reference image ${n + 1}`}>
                      <img
                        src={url}
                        alt={`Reference ${n + 1} from ${r.name}`}
                        className="size-24 rounded-md object-cover ring-1 ring-border"
                      />
                    </a>
                  ))}
                </div>
              )}

              <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-border pt-4 text-xs">
                <a
                  href={`mailto:${r.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(greeting)}`}
                  className="font-medium text-ink hover:underline"
                >
                  Email {r.email}
                </a>
                {r.phone && (
                  <a
                    href={whatsappLink(r.phone, greeting)}
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium text-success hover:underline"
                  >
                    WhatsApp {r.phone}
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => remove(r)}
                  aria-label={`Remove website request from ${r.name}`}
                  className="ml-auto font-medium text-accent hover:underline"
                >
                  Remove
                </button>
              </div>
            </article>
          )
        })}
      </div>
    </div>
  )
}
