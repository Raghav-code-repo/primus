import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
} from 'react'
import ReactDOM from 'react-dom'
import { MoreHorizontal } from 'lucide-react'

export type RowActionKey = 'activate' | 'delete'

export interface RowActionItem {
  key: RowActionKey
  label: string
  disabled?: boolean
}

export interface RowActionsMenuProps {
  id: number
  status: string
  type: 'program' | 'grade' | 'subject'
  onAction: (key: RowActionKey, id: number) => void
  className?: string
}

const MENU_MIN_WIDTH = 200
const MENU_GAP = 8

function menuItemsFor(
  type: 'program' | 'grade' | 'subject',
  status: string,
): RowActionItem[] {
  const items: RowActionItem[] = []
  const labelMap: Record<'program' | 'grade' | 'subject', string> = {
    program: 'Program',
    grade: 'Grade',
    subject: 'Subject',
  }
  const noun = labelMap[type]
  if (status !== 'ACTIVE') {
    items.push({ key: 'activate', label: `Activate ${noun}` })
  }
  items.push({ key: 'delete', label: `Delete ${noun}` })
  return items
}

/**
 * Three-dot row menu.
 *
 * Notes on the implementation:
 * - The trigger is a native <button>. The shared <Button> is a plain function
 *   component, so a `ref` passed to it is not attached on React 18 and the
 *   menu could never be positioned (it silently never opened).
 * - The menu is rendered in a portal, i.e. outside the trigger's DOM subtree.
 *   The outside-click handler therefore has to ignore clicks inside the menu
 *   itself; otherwise the menu unmounts on `mousedown`, before the item's
 *   `click` fires, and no action ever runs.
 */
export function RowActionsMenu({
  id,
  status,
  type,
  onAction,
  className,
}: RowActionsMenuProps) {
  const [open, setOpen] = useState(false)
  const anchorRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const [position, setPosition] = useState<{ x: number; y: number } | null>(
    null,
  )

  const items = menuItemsFor(type, status)

  const place = useCallback(() => {
    const anchor = anchorRef.current
    if (!anchor) return
    const rect = anchor.getBoundingClientRect()
    const menuEl = menuRef.current
    const width = menuEl?.offsetWidth || MENU_MIN_WIDTH
    const height = menuEl?.offsetHeight || items.length * 36 + 8

    let x = rect.left
    let y = rect.bottom + MENU_GAP

    // Keep the menu inside the viewport horizontally...
    if (x + width > window.innerWidth - MENU_GAP) {
      x = Math.max(MENU_GAP, rect.right - width)
    }
    // ...and flip above the trigger when there is no room below.
    if (y + height > window.innerHeight - MENU_GAP) {
      y = Math.max(MENU_GAP, rect.top - height - MENU_GAP)
    }
    setPosition({ x, y })
  }, [items.length])

  const close = useCallback(() => setOpen(false), [])

  // Position before paint so the menu does not flash at the wrong spot.
  useLayoutEffect(() => {
    if (open) place()
  }, [open, place])

  useEffect(() => {
    if (!open) return undefined

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false)
        anchorRef.current?.focus()
      }
    }

    const handleOutside = (e: Event) => {
      const target = e.target as Node | null
      if (!target) return
      if (anchorRef.current?.contains(target)) return
      if (menuRef.current?.contains(target)) return
      setOpen(false)
    }

    window.addEventListener('scroll', close, true)
    window.addEventListener('resize', close)
    document.addEventListener('keydown', handleKeyDown)
    document.addEventListener('mousedown', handleOutside)
    document.addEventListener('touchstart', handleOutside)
    return () => {
      window.removeEventListener('scroll', close, true)
      window.removeEventListener('resize', close)
      document.removeEventListener('keydown', handleKeyDown)
      document.removeEventListener('mousedown', handleOutside)
      document.removeEventListener('touchstart', handleOutside)
    }
  }, [open, close])

  const handleSelect = useCallback(
    (key: RowActionKey) => {
      setOpen(false)
      void onAction(key, id)
    },
    [onAction, id],
  )

  const handleToggle = (e: ReactMouseEvent<HTMLButtonElement>) => {
    e.stopPropagation()
    setOpen((current) => !current)
  }

  const menu = open ? (
    <div
      ref={menuRef}
      role="menu"
      className={`row-actions-menu ${className ?? ''}`}
      style={{
        left: position?.x ?? 0,
        top: position?.y ?? 0,
        minWidth: MENU_MIN_WIDTH,
        zIndex: 1000,
        // Hidden until measured so it never flashes at 0,0.
        visibility: position ? 'visible' : 'hidden',
      }}
      onClick={(e) => e.stopPropagation()}
    >
      {items.map((item) => (
        <button
          key={item.key}
          type="button"
          role="menuitem"
          disabled={item.disabled}
          className={`row-actions-menu__item${
            item.disabled ? ' row-actions-menu__item--disabled' : ''
          }`}
          onClick={() => handleSelect(item.key)}
        >
          {item.label}
        </button>
      ))}
    </div>
  ) : null

  return (
    <>
      <button
        ref={anchorRef}
        type="button"
        className="button button--ghost button--sm more-actions"
        aria-label="More actions"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={handleToggle}
      >
        <MoreHorizontal size={14} strokeWidth={2} />
      </button>
      {menu ? ReactDOM.createPortal(menu, document.body) : null}
    </>
  )
}
