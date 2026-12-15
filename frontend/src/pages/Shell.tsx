import { Link, Outlet, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { api } from '../lib/apiClient'
import { useAuth } from '../lib/AuthContext'
import { DecaspireLogo } from '../components/DecaspireLogo'
import { panel } from '../components/admin/ui'
import { SiteRequestsView } from './SiteRequestsView'

interface Summary {
  requests: { new: number; contacted: number; closed: number; total: number }
  products: { key: string; name: string; connected: boolean }[]
}

function Tile({ label, value, tone = '' }: { label: string; value: number; tone?: string }) {
  return (
    <div className={`${panel} p-5`}>
      <div className="eyebrow text-ink-soft">{label}</div>
      <div className={`mt-2 font-display text-4xl tabular-nums ${tone}`}>{value}</div>
    </div>
  )
}

/** Decaspire's studio: a login of its own, separate from any client's admin. Header + page outlet. */
export function Shell() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  function signOut() {
    logout()
    navigate('/login')
  }

  return (
    <div className="min-h-screen bg-paper text-ink">
      <header className="border-b border-border bg-frame">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-4">
          <Link to="/" className="flex items-center gap-2.5">
            <DecaspireLogo size={30} />
            <span className="font-display text-xl">Decaspire Studio</span>
          </Link>
          <nav className="flex items-center gap-4 text-sm">
            <Link to="/" className="hover:underline">Overview</Link>
            <Link to="/feedback" className="hover:underline">Bugs &amp; ideas</Link>
            <Link to="/payments" className="hover:underline">Payments</Link>
          </nav>
          <div className="flex items-center gap-4 text-sm">
            <span className="hidden text-ink-soft sm:inline">{user?.email}</span>
            <button type="button" onClick={signOut} className="eyebrow text-ink-soft transition hover:text-ink">
              Sign out
            </button>
          </div>
        </div>
      </header>
      <main id="main" className="mx-auto max-w-5xl px-5 py-8">
        <Outlet />
      </main>
    </div>
  )
}

export function HomePage() {
  const { data } = useQuery({
    queryKey: ['studio-summary'],
    queryFn: async () => (await api.get('/studio/summary')).data as Summary,
  })

  return (
    <>
    <section aria-label="Overview" className="grid gap-3 sm:grid-cols-4">
      <Tile label="New requests" value={data?.requests.new ?? 0} tone="text-accent" />
      <Tile label="Contacted" value={data?.requests.contacted ?? 0} />
      <Tile label="Closed" value={data?.requests.closed ?? 0} />
      <Tile label="All time" value={data?.requests.total ?? 0} />
    </section>

    <section aria-label="Products" className="mt-6">
      <h2 className="eyebrow text-ink-soft">Connected products</h2>
      <ul className="mt-3 flex flex-wrap gap-2">
        {(data?.products ?? []).map((p) => (
          <li key={p.key}>
            {p.connected ? (
              <Link
                to={`/products/${p.key}`}
                className="block rounded-full border border-ink bg-ink px-3.5 py-1.5 text-xs font-medium text-paper transition hover:opacity-80"
              >
                {p.name} →
              </Link>
            ) : (
              <span className="block rounded-full border border-border px-3.5 py-1.5 text-xs font-medium text-ink-soft">
                {p.name}
                <span className="ml-1.5 opacity-70">· not connected yet</span>
              </span>
            )}
          </li>
        ))}
      </ul>
    </section>

    <section aria-label="Website requests" className="mt-10">
      <SiteRequestsView
        base="/studio/site-requests"
        title="Website requests"
        description="People who asked for a site like Artz by Gayathiri. Reply, then move each one along."
      />
    </section>
    </>
  )
}
