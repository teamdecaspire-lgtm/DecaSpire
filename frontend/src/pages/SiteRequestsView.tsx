import { Fragment, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../lib/apiClient'
import type { InquiryStatus, SiteRequest } from '../lib/types'
import { EmptyState, FilterTabs, PageHeader } from '../components/admin/ui'
import { Icon } from '../components/Icon'

type Filter = InquiryStatus | 'all'

const STATUS_STYLE: Record<InquiryStatus, string> = {
  new: 'bg-dark/15 text-accent',
  contacted: 'bg-warn/15 text-warn',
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
  const [open, setOpen] = useState<string | null>(null)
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
        count={counts.all || undefined}
        description={
          description ??
          'Visitors who want a custom website of their own, after seeing this one. Reply, then move them along as the conversation progresses.'
        }
        actions={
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
        }
      />

      <div className="mt-4">
        {requests && visible.length === 0 && (
          <EmptyState>{filter === 'new' ? 'No new requests — you’re all caught up.' : 'Nothing here.'}</EmptyState>
        )}
        {visible.length > 0 && (
          <div className="overflow-hidden rounded-lg border border-border">
            <table className="w-full text-left text-sm">
              <thead className="text-xs text-ink-soft">
                <tr className="border-b border-border">
                  <th className="px-4 py-2.5 font-medium">Client</th>
                  <th className="hidden px-4 py-2.5 font-medium md:table-cell">Project</th>
                  <th className="hidden px-4 py-2.5 font-medium lg:table-cell">Budget</th>
                  <th className="hidden px-4 py-2.5 font-medium lg:table-cell">Found via</th>
                  <th className="px-4 py-2.5 font-medium">Status</th>
                  <th className="px-4 py-2.5 text-right font-medium">
                    <span className="sr-only">Received</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {visible.map((r) => {
                  const isOpen = open === r.id
                  const subject = r.projectName ? `Re: your website for ${r.projectName}` : 'Re: your website request'
                  const greeting = `Hi ${r.name}, thank you for your interest in a custom website!`
                  return (
                    <Fragment key={r.id}>
                      <tr
                        onClick={() => setOpen(isOpen ? null : r.id)}
                        className={`cursor-pointer border-b border-border/60 transition last:border-0 ${isOpen ? 'bg-frame' : 'hover:bg-frame/60'}`}
                      >
                        <td className="px-4 py-3">
                          <button
                            type="button"
                            aria-expanded={isOpen}
                            aria-controls={`req-${r.id}`}
                            onClick={(e) => {
                              e.stopPropagation()
                              setOpen(isOpen ? null : r.id)
                            }}
                            className="flex items-center gap-2 text-left font-medium"
                          >
                            <Icon name="chevron" className={`size-3.5 text-ink-soft transition ${isOpen ? 'rotate-90' : ''}`} />
                            {r.name}
                          </button>
                          <div className="ml-5.5 mt-0.5 text-xs text-ink-soft md:hidden">{r.projectName ?? 'No project name'}</div>
                        </td>
                        <td className="hidden px-4 py-3 text-ink/80 md:table-cell">{r.projectName ?? <span className="text-ink-soft">—</span>}</td>
                        <td className="hidden px-4 py-3 tabular-nums text-ink/80 lg:table-cell">{r.budget ?? <span className="text-ink-soft">—</span>}</td>
                        <td className="hidden px-4 py-3 text-ink-soft lg:table-cell">{describeReferrer(r.referrer)}</td>
                        <td className="px-4 py-3">
                          <span className={`rounded px-2 py-0.5 text-xs font-medium capitalize ${STATUS_STYLE[r.status]}`}>{r.status}</span>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right text-xs text-ink-soft">{timeAgo(r.createdAt)}</td>
                      </tr>
                      {isOpen && (
                        <tr id={`req-${r.id}`} className="border-b border-border/60 bg-frame last:border-0">
                          <td colSpan={6} className="px-4 pb-5 pt-1 sm:pl-10">
                            <dl className="flex flex-wrap gap-x-5 gap-y-1 text-xs">
                              <div className="flex gap-1.5">
                                <dt className="text-ink-soft">Site</dt>
                                <dd className="font-medium">{r.source?.name ?? 'Unknown'}</dd>
                              </div>
                              <div className="flex gap-1.5">
                                <dt className="text-ink-soft">Budget</dt>
                                <dd className="font-medium">{r.budget ?? 'Not given'}</dd>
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

                            <p className="mt-3 max-w-prose whitespace-pre-line leading-relaxed">{r.message}</p>

                            {r.referenceUrl && (
                              <p className="mt-3 text-sm">
                                <span className="text-ink-soft">Reference: </span>
                                <a href={r.referenceUrl} target="_blank" rel="noreferrer" className="break-all underline underline-offset-2">
                                  {r.referenceUrl}
                                </a>
                              </p>
                            )}

                            {r.referenceImages?.length > 0 && (
                              <div className="mt-3 flex flex-wrap gap-2">
                                {r.referenceImages.map((url, n) => (
                                  <a key={url} href={url} target="_blank" rel="noreferrer" aria-label={`Open reference image ${n + 1}`}>
                                    <img src={url} alt={`Reference ${n + 1} from ${r.name}`} className="size-20 rounded-md object-cover ring-1 ring-border" />
                                  </a>
                                ))}
                              </div>
                            )}

                            <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
                              {r.phone && (
                                <a
                                  href={whatsappLink(r.phone, greeting)}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="rounded-md bg-dark px-3 py-1.5 font-semibold text-on-dark transition hover:bg-dark-soft"
                                >
                                  WhatsApp {r.phone}
                                </a>
                              )}
                              <a
                                href={`mailto:${r.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(greeting)}`}
                                className={
                                  r.phone
                                    ? 'btn-secondary !py-1.5 !text-xs'
                                    : 'rounded-md bg-dark px-3 py-1.5 font-semibold text-on-dark transition hover:bg-dark-soft'
                                }
                              >
                                Email {r.email}
                              </a>
                              <select
                                value={r.status}
                                onChange={(e) => setStatus(r.id, e.target.value as InquiryStatus)}
                                aria-label={`Status of website request from ${r.name}`}
                                className="rounded-md border border-border bg-paper-soft px-2.5 py-1.5 focus:border-ink-soft focus:outline-none"
                              >
                                <option value="new">New</option>
                                <option value="contacted">Contacted</option>
                                <option value="closed">Closed</option>
                              </select>
                              <button
                                type="button"
                                onClick={() => remove(r)}
                                aria-label={`Remove website request from ${r.name}`}
                                className="ml-auto font-medium text-danger hover:underline"
                              >
                                Remove
                              </button>
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
