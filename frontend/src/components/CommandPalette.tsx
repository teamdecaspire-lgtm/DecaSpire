import { useEffect, useMemo, useRef, useState } from 'react'
import { Icon, type IconName } from './Icon'

export interface Command {
  id: string
  label: string
  hint?: string
  icon: IconName
  run: () => void
}

/** Ctrl/⌘ K "jump to" box. A native <dialog>, so focus is trapped and Escape closes it. */
export function CommandPalette({ open, onClose, commands }: { open: boolean; onClose: () => void; commands: Command[] }) {
  const ref = useRef<HTMLDialogElement>(null)
  const [query, setQuery] = useState('')
  const [index, setIndex] = useState(0)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) {
      setQuery('')
      setIndex(0)
      dialog.showModal()
    } else if (!open && dialog.open) {
      dialog.close()
    }
  }, [open])

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase()
    return q ? commands.filter((c) => `${c.label} ${c.hint ?? ''}`.toLowerCase().includes(q)) : commands
  }, [commands, query])

  function choose(c: Command | undefined) {
    if (!c) return
    onClose()
    c.run()
  }

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      aria-label="Search or jump to"
      className="m-auto mt-[12vh] w-[min(560px,calc(100vw-2rem))] overflow-hidden rounded-xl border border-border bg-frame p-0 text-ink shadow-2xl backdrop:bg-black/60"
    >
      <div className="flex items-center gap-2.5 border-b border-border px-4">
        <Icon name="search" className="size-4 text-ink-soft" />
        <input
          autoFocus
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            setIndex(0)
          }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') {
              e.preventDefault()
              setIndex((i) => Math.min(i + 1, matches.length - 1))
            } else if (e.key === 'ArrowUp') {
              e.preventDefault()
              setIndex((i) => Math.max(i - 1, 0))
            } else if (e.key === 'Enter') {
              e.preventDefault()
              choose(matches[index])
            }
          }}
          placeholder="Search or jump to…"
          aria-label="Search or jump to"
          aria-controls="command-list"
          aria-activedescendant={matches[index] ? `cmd-${matches[index].id}` : undefined}
          role="combobox"
          aria-expanded="true"
          className="w-full bg-transparent py-3.5 text-sm outline-none placeholder:text-ink-soft"
        />
        <kbd className="rounded border border-border px-1.5 text-[11px] text-ink-soft">Esc</kbd>
      </div>
      <ul id="command-list" role="listbox" className="max-h-80 overflow-auto p-1.5">
        {matches.length === 0 && <li className="px-3 py-6 text-center text-sm text-ink-soft">No matches</li>}
        {matches.map((c, i) => (
          <li
            key={c.id}
            id={`cmd-${c.id}`}
            role="option"
            aria-selected={i === index}
            onMouseMove={() => setIndex(i)}
            onClick={() => choose(c)}
            className={`flex cursor-pointer items-center gap-3 rounded-md px-3 py-2 text-sm ${i === index ? 'bg-paper-soft text-ink' : 'text-ink-soft'}`}
          >
            <Icon name={c.icon} className="size-4" />
            <span className="flex-1 text-ink">{c.label}</span>
            {c.hint && <span className="text-xs">{c.hint}</span>}
          </li>
        ))}
      </ul>
    </dialog>
  )
}
