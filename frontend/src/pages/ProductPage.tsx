import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { api } from '../lib/apiClient'
import { panel } from '../components/admin/ui'

interface Snapshot {
  site: { name: string; url: string; contactEmail: string | null }
  numbers: {
    artworks: number
    availableArtworks: number
    soldArtworks: number
    newInquiries: number
    salesLast30: number
    pendingReviews: number
    requests: number
  }
  health: { database: boolean; siteMailConfigured: boolean; notifyEmail: string | null; lastRequestAt: string | null }
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className={`${panel} p-5`}>
      <div className="eyebrow text-ink-soft">{label}</div>
      <div className="mt-2 font-display text-4xl tabular-nums">{value}</div>
    </div>
  )
}

function Check({ ok, label, detail }: { ok: boolean; label: string; detail?: string }) {
  return (
    <li className="flex items-start gap-3 py-3">
      <span
        aria-hidden="true"
        className={`mt-1 grid size-5 shrink-0 place-items-center rounded-full text-[0.6875rem] font-bold ${ok ? 'bg-success/15 text-success' : 'bg-accent/15 text-accent'}`}
      >
        {ok ? '✓' : '!'}
      </span>
      <div>
        <div className="text-sm font-medium">
          {label} <span className="sr-only">{ok ? '(working)' : '(needs attention)'}</span>
        </div>
        {detail && <div className="text-xs text-ink-soft">{detail}</div>}
      </div>
    </li>
  )
}

/** Studio view of one connected client site: its link, health and read-only numbers. */
export function ProductPage() {
  const { data } = useQuery({
    queryKey: ['studio-product', 'artist-portfolio'],
    queryFn: async () => (await api.get('/studio/products/artist-portfolio')).data as Snapshot,
  })

  return (
    <div>
      <Link to="/" className="eyebrow text-ink-soft transition hover:text-ink">
        ← Studio
      </Link>
      <div className="mt-3 flex flex-wrap items-end justify-between gap-3 border-b border-border pb-6">
        <div>
          <h1 className="font-display text-4xl tracking-[-0.02em]">{data?.site.name ?? 'Artz by Gayathiri'}</h1>
          <p className="mt-2 text-sm text-ink-soft">Connected site · read-only snapshot, nothing here edits her data.</p>
        </div>
        {data && (
          <a href={data.site.url} target="_blank" rel="noreferrer" className="btn-secondary">
            Open site ↗
          </a>
        )}
      </div>

      <section aria-label="Numbers" className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Artworks" value={data?.numbers.artworks ?? 0} />
        <Stat label="Available" value={data?.numbers.availableArtworks ?? 0} />
        <Stat label="New inquiries" value={data?.numbers.newInquiries ?? 0} />
        <Stat label="Sales · 30 days" value={data?.numbers.salesLast30 ?? 0} />
        <Stat label="Sold" value={data?.numbers.soldArtworks ?? 0} />
        <Stat label="Reviews to approve" value={data?.numbers.pendingReviews ?? 0} />
        <Stat label="Website requests" value={data?.numbers.requests ?? 0} />
      </section>

      <section aria-label="Health" className={`${panel} mt-8 px-5 py-2`}>
        <h2 className="eyebrow pt-3 text-ink-soft">Site health</h2>
        <ul className="divide-y divide-border">
          <Check ok={data?.health.database ?? false} label="Database" detail="Answering queries" />
          <Check
            ok={data?.health.siteMailConfigured ?? false}
            label="Site mail"
            detail={data?.health.notifyEmail ? `Requests are sent to ${data.health.notifyEmail}` : 'No notify address set'}
          />
          <Check
            ok={Boolean(data?.health.lastRequestAt)}
            label="Website requests arriving"
            detail={
              data?.health.lastRequestAt
                ? `Latest on ${new Date(data.health.lastRequestAt).toLocaleString()}`
                : 'No request received yet'
            }
          />
        </ul>
      </section>
    </div>
  )
}
