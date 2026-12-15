import { useEffect, useRef, type InputHTMLAttributes, type ReactNode, type TextareaHTMLAttributes } from 'react'

/**
 * A failed submit must not be silent: the message is announced to screen
 * readers (role="alert") and takes focus, so keyboard users land on it too.
 */
export function FormError({ message, className = 'mt-4 text-sm' }: { message: string | null | undefined; className?: string }) {
  const ref = useRef<HTMLParagraphElement>(null)
  useEffect(() => {
    if (message) ref.current?.focus()
  }, [message])
  if (!message) return null
  return (
    <p ref={ref} role="alert" tabIndex={-1} className={`text-danger ${className}`}>
      {message}
    </p>
  )
}

/** Confirmation that replaces a submitted form: announced politely and focused. */
export function FormSuccess({ children, className = '' }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    ref.current?.focus()
  }, [])
  return (
    <div ref={ref} role="status" tabIndex={-1} className={`focus:outline-none ${className}`}>
      {children}
    </div>
  )
}

const control =
  'mt-2 block w-full border-0 border-b border-border bg-transparent px-0 py-2 text-[0.95rem] text-ink transition placeholder:text-ink-soft/50 focus:border-ink focus:outline-none'

function Label({ label, optional, children }: { label: string; optional?: boolean; children: ReactNode }) {
  return (
    <label className="block">
      <span className="eyebrow text-ink-soft">
        {label}
        {optional && <span className="ml-1.5 normal-case tracking-normal text-ink-soft/60">(optional)</span>}
      </span>
      {children}
    </label>
  )
}

export function TextField({
  label,
  optional,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { label: string; optional?: boolean }) {
  return (
    <Label label={label} optional={optional}>
      <input {...props} className={control} />
    </Label>
  )
}

export function TextArea({
  label,
  optional,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement> & { label: string; optional?: boolean }) {
  return (
    <Label label={label} optional={optional}>
      <textarea {...props} className={`${control} resize-none`} />
    </Label>
  )
}

export function SubmitButton({ busy, children }: { busy?: boolean; children: ReactNode }) {
  return (
    <button
      type="submit"
      disabled={busy}
      className="rounded-full bg-dark px-7 py-3.5 text-sm font-medium text-on-dark transition hover:bg-dark-soft disabled:opacity-50"
    >
      {children}
    </button>
  )
}
