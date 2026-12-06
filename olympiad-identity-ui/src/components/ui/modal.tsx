import {
  useEffect,
  useRef,
  useState,
} from 'react'

import { X } from 'lucide-react'

interface ModalProps {
  open: boolean
  onClose: () => void
  title?: string
  subtitle?: string
  children: React.ReactNode
  footer?: React.ReactNode
  className?: string
}

/**
 * Centered modal dialog with backdrop, focus trap, Esc-to-close, and
 * body-scroll lock. The backdrop covers the entire page including the navbar.
 */
export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
  className,
}: ModalProps) {
  const [mounted, setMounted] = useState(false)
  const prevFocusRef = useRef<HTMLElement | null>(null)

  useEffect(() => {
    if (open) {
      setMounted(true)
      prevFocusRef.current = document.activeElement as HTMLElement
      document.body.style.overflow = 'hidden'
    } else if (!open && mounted) {
      setMounted(false)
      document.body.style.overflow = ''
      prevFocusRef.current?.focus()
    }
    return () => {
      document.body.style.overflow = ''
    }
  }, [open, mounted])

  // Trap focus inside the modal while open
  useEffect(() => {
    if (!open) return
    const focusable = document.querySelectorAll<HTMLElement>(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
    )
    const first = focusable[0]
    const last = focusable[focusable.length - 1]

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
        return
      }
      if (e.key === 'Tab') {
        e.preventDefault()
        if (e.shiftKey) {
          last?.focus()
        } else {
          first?.focus()
        }
      }
    }

    document.addEventListener('keydown', handleKey)
    first?.focus()
    return () => document.removeEventListener('keydown', handleKey)
  }, [open, onClose])

  if (!open && !mounted) return null

  return (
    <>
      <div
        className={`modal__backdrop ${open ? 'modal__backdrop--open' : ''}`}
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        className={`modal ${open ? 'modal--open' : ''} ${className ?? ''}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        aria-describedby="modal-subtitle"
      >
        <div className="modal__header">
          {title && (
            <>
              <h2 id="modal-title" className="modal__title">
                {title}
              </h2>
              {subtitle && (
                <p id="modal-subtitle" className="modal__subtitle">
                  {subtitle}
                </p>
              )}
            </>
          )}
          <button
            type="button"
            className="modal__close"
            onClick={onClose}
            aria-label="Close"
          >
            <X size={20} strokeWidth={2} />
          </button>
        </div>
        <div className="modal__body">{children}</div>
        {footer && <div className="modal__footer">{footer}</div>}
      </div>
    </>
  )
}
