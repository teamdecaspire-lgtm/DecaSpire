import { useEffect, useMemo, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { api } from '../lib/apiClient'
import { useAuth } from '../lib/AuthContext'
import { DecaspireLogo } from '../components/DecaspireLogo'
import { Icon, type IconName } from '../components/Icon'
import { CommandPalette, type Command } from '../components/CommandPalette'
import { useTheme, type ThemePref } from '../lib/theme'
import { SiteRequestsView } from './SiteRequestsView'

interface Summary {
  requests: { new: number; contacted: number; closed: number; total: number }
  products: { key: string; name: string; connected: boolean; reachable?: boolean }[]
}

const useSummary = () =>
  useQuery({
    queryKey: ['studio-summary'],
    queryFn: async () => (await api.get('/studio/summary')).data as Summary,
  })

const NAV: { to: string; label: string; icon: IconName; end?: boolean }[] = [
  { to: '/', label: 'Overview', icon: 'home', end: true },
  { to: '/feedback', label: 'Bugs & ideas', icon: 'bug' },
  { to: '/payments', label: 'Payments', icon: 'wallet' },
  { to: '/products/artist-portfolio', label: 'Artz by Gayathiri', icon: 'box' },
]

const THEMES: { pref: ThemePref; label: string; icon: IconName }[] = [
  { pref: 'system', label: 'System', icon: 'monitor' },
  { pref: 'light', label: 'Light', icon: 'sun' },
  { pref: 'dark', label: 'Dark', icon: 'moon' },
]

const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform)

/** Decaspire's studio: icon rail (bottom tab bar on phones), top bar with Ctrl K, page outlet. */
export function Shell() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const { data } = useSummary()
  const [paletteOpen, setPaletteOpen] = useState(false)
  const { pref, setPref } = useTheme()
  const theme = THEMES.find((t) => t.pref === pref)!
  const nextTheme = THEMES[(THEMES.indexOf(theme) + 1) % THEMES.length]
  const newCount = data?.requests.new ?? 0
  const current = NAV.find((n) => (n.end ? pathname === n.to : pathname.startsWith(n.to)))

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setPaletteOpen((o) => !o)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  function signOut() {
    logout()
    navigate('/login')
  }

  const commands = useMemo<Command[]>(
    () => [
      ...NAV.map((n) => ({ id: n.to, label: n.label, icon: n.icon, hint: 'Page', run: () => navigate(n.to) })),
      ...(['new', 'contacted', 'closed', 'all'] as const).map((f) => ({
        id: `req-${f}`,
        label: `Website requests: ${f[0].toUpperCase()}${f.slice(1)}`,
        icon: 'inbox' as const,
        hint: 'Filter',
        run: () => navigate(f === 'new' ? '/' : `/?filter=${f}`),
      })),
      ...THEMES.map((t) => ({ id: `theme-${t.pref}`, label: `Theme: ${t.label}`, icon: t.icon, hint: 'Appearance', run: () => setPref(t.pref) })),
      { id: 'sign-out', label: 'Sign out', icon: 'logout', run: signOut },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [navigate, setPref],
  )

  return (
    <div className="min-h-screen bg-paper text-ink sm:flex">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded focus:bg-frame focus:px-3 focus:py-2">
        Skip to content
      </a>

      <aside className="hidden w-16 shrink-0 flex-col items-center gap-1.5 border-r border-border py-4 sm:sticky sm:top-0 sm:flex sm:h-screen">
        <Link to="/" aria-label="Decaspire Studio home" className="mb-4 grid size-10 place-items-center">
          <DecaspireLogo size={28} />
        </Link>
        <nav aria-label="Main" className="contents">
          {NAV.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.end}
              title={n.label}
              aria-label={n.to === '/' && newCount ? `${n.label}, ${newCount} new requests` : n.label}
              className={({ isActive }) =>
                `relative grid size-10 place-items-center rounded-lg transition ${isActive ? 'bg-paper-soft text-ink' : 'text-ink-soft hover:bg-paper-soft/60 hover:text-ink'}`
              }
            >
              <Icon name={n.icon} className="size-5" />
              {n.to === '/' && newCount > 0 && <span className="absolute right-1.5 top-1.5 size-2 rounded-full bg-dark" />}
            </NavLink>
          ))}
        </nav>
        <button
          type="button"
          onClick={() => setPref(nextTheme.pref)}
          title={`Theme: ${theme.label} (click for ${nextTheme.label})`}
          aria-label={`Theme: ${theme.label}. Switch to ${nextTheme.label}`}
          className="mt-auto grid size-10 place-items-center rounded-lg text-ink-soft transition hover:bg-paper-soft/60 hover:text-ink"
        >
          <Icon name={theme.icon} className="size-5" />
        </button>
        <button
          type="button"
          onClick={signOut}
          title={`Sign out ${user?.email ?? ''}`}
          aria-label="Sign out"
          className="grid size-10 place-items-center rounded-lg text-ink-soft transition hover:bg-paper-soft/60 hover:text-ink"
        >
          <Icon name="logout" className="size-5" />
        </button>
      </aside>

      <div className="min-w-0 flex-1 pb-20 sm:pb-0">
        <header className="sticky top-0 z-20 flex items-center gap-4 border-b border-border bg-paper/90 px-4 py-3 backdrop-blur sm:px-6">
          <Link to="/" className="sm:hidden" aria-label="Decaspire Studio home">
            <DecaspireLogo size={24} />
          </Link>
          <span className="text-sm font-semibold">{current?.label ?? 'Studio'}</span>
          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            className="ml-auto flex w-full max-w-sm items-center gap-2 rounded-md border border-border bg-paper-soft/60 px-3 py-1.5 text-sm text-ink-soft transition hover:border-ink-soft"
          >
            <Icon name="search" className="size-4" />
            <span className="truncate">Search or jump to…</span>
            <kbd className="ml-auto hidden rounded border border-border px-1.5 text-[11px] sm:inline">{isMac ? '⌘' : 'Ctrl'} K</kbd>
          </button>
          <button
            type="button"
            onClick={() => setPref(nextTheme.pref)}
            aria-label={`Theme: ${theme.label}. Switch to ${nextTheme.label}`}
            className="grid size-8 shrink-0 place-items-center rounded-md text-ink-soft hover:text-ink sm:hidden"
          >
            <Icon name={theme.icon} className="size-[18px]" />
          </button>
          <span className="hidden max-w-48 truncate text-xs text-ink-soft lg:inline" title={user?.email}>
            {user?.email}
          </span>
        </header>

        <main id="main" className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
          <Outlet />
        </main>
      </div>

      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-4 border-t border-border bg-paper/95 backdrop-blur sm:hidden">
        {NAV.map((n) => (
          <NavLink
            key={n.to}
            to={n.to}
            end={n.end}
            className={({ isActive }) =>
              `relative flex flex-col items-center gap-1 py-2.5 text-[11px] ${isActive ? 'text-ink' : 'text-ink-soft'}`
            }
          >
            <Icon name={n.icon} className="size-5" />
            <span className="max-w-full truncate px-1">{n.to.startsWith('/products') ? 'Product' : n.label}</span>
            {n.to === '/' && newCount > 0 && <span className="absolute left-1/2 top-2 ml-2 size-2 rounded-full bg-dark" />}
          </NavLink>
        ))}
      </nav>

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} commands={commands} />
    </div>
  )
}

export function HomePage() {
  const { data } = useSummary()
  const r = data?.requests
  const tiles: { label: string; value: number; sub: string; hot?: boolean }[] = [
    { label: 'New requests', value: r?.new ?? 0, sub: r?.new ? 'waiting for a reply' : 'all caught up', hot: true },
    { label: 'Contacted', value: r?.contacted ?? 0, sub: 'in conversation' },
    { label: 'Closed', value: r?.closed ?? 0, sub: 'done' },
    { label: 'All time', value: r?.total ?? 0, sub: 'requests received' },
  ]

  return (
    <>
      <section aria-label="Summary" className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border bg-border lg:grid-cols-4">
        {tiles.map((t) => (
          <div key={t.label} className="bg-paper p-4">
            <div className="eyebrow text-ink-soft">{t.label}</div>
            <div className={`mt-1 text-3xl font-semibold tabular-nums ${t.hot && t.value > 0 ? 'text-flame' : ''}`}>{t.value}</div>
            <div className="mt-1 text-xs text-ink-soft">{t.sub}</div>
          </div>
        ))}
      </section>

      <section aria-label="Products" className="mt-4 flex flex-wrap items-center gap-2 text-sm">
        {(data?.products ?? []).map((p) =>
          p.connected ? (
            <Link
              key={p.key}
              to={`/products/${p.key}`}
              className="flex items-center gap-2 rounded-md border border-border px-3 py-1.5 transition hover:border-ink-soft"
            >
              <span
                className={`size-1.5 rounded-full ${p.reachable === false ? 'bg-danger' : 'bg-success'}`}
                aria-label={p.reachable === false ? 'Not reachable' : 'Connected'}
              />
              {p.name}
              <Icon name="chevron" className="size-3.5 text-ink-soft" />
            </Link>
          ) : (
            <span key={p.key} className="flex items-center gap-2 rounded-md border border-dashed border-border px-3 py-1.5 text-ink-soft">
              <span className="size-1.5 rounded-full bg-border" />
              {p.name}
              <span className="text-xs">· not connected yet</span>
            </span>
          ),
        )}
      </section>

      <section aria-label="Website requests" className="mt-8">
        <SiteRequestsView
          base="/studio/site-requests"
          title="Website requests"
          description="People who asked for a site like Artz by Gayathiri. Open a row to reply, then move it along."
        />
      </section>
    </>
  )
}
