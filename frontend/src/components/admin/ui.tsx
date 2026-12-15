import type { ReactNode } from 'react'

export const adminInput =
  'w-full rounded-md border border-border bg-frame px-3 py-2.5 text-sm text-ink transition placeholder:text-ink-soft/50 focus:border-ink focus:outline-none'

export const panel = 'rounded-lg border border-border bg-frame'

export function PageHeader({
  title,
  description,
  count,
  actions,
}: {
  title: string
  description?: string
  count?: number
  actions?: ReactNode
}) {
  return (
    <div className="flex flex-col gap-4 border-b border-border pb-6 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="font-display text-4xl tracking-[-0.02em]">
          {title}
          {count !== undefined && <span className="ml-3 align-middle text-base text-ink-soft tabular-nums">{count}</span>}
        </h1>
        {description && <p className="mt-2 max-w-xl text-sm text-ink-soft">{description}</p>}
      </div>
      {actions && (
        <div className="flex min-w-0 flex-1 items-center justify-end gap-2 [&>button]:shrink-0 [&>button]:whitespace-nowrap">
          {actions}
        </div>
      )}
    </div>
  )
}

export function FilterTabs<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string; count?: number }[]
  value: T
  onChange: (value: T) => void
}) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          aria-pressed={value === o.value}
          className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
            value === o.value ? 'bg-dark text-on-dark' : 'text-ink-soft hover:bg-paper-soft hover:text-ink'
          }`}
        >
          {o.label}
          {o.count !== undefined && <span className="ml-1.5 tabular-nums opacity-60">{o.count}</span>}
        </button>
      ))}
    </div>
  )
}

export function PrimaryButton({
  children,
  busy,
  type = 'button',
  onClick,
}: {
  children: ReactNode
  busy?: boolean
  type?: 'button' | 'submit'
  onClick?: () => void
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={busy}
      className="rounded-full bg-dark px-5 py-2.5 text-sm font-medium text-on-dark transition hover:bg-dark-soft disabled:opacity-50"
    >
      {children}
    </button>
  )
}

export function Field({ label, children, className = '' }: { label: string; children: ReactNode; className?: string }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1.5 block text-xs font-medium text-ink-soft">{label}</span>
      {children}
    </label>
  )
}

export function EmptyState({ children }: { children: ReactNode }) {
  return <div className={`${panel} px-6 py-14 text-center text-sm text-ink-soft`}>{children}</div>
}
