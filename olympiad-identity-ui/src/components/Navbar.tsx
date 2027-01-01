import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { Link, NavLink, useNavigate, useLocation } from 'react-router-dom'
import {
  LayoutDashboard,
  Bell,
  ShieldCheck,
  Users,
  Shield,
  Library,
  GraduationCap,
  BookOpen,
  Layers,
  BookMarked,
  FolderTree,
  ListTree,
  GitBranch,
  School,
  ClipboardList,
  FilePenLine,
  Files,
  FileText,
  History,
  CircleHelp,
  BookOpenCheck,
  Presentation,
  Blocks,
  CalendarClock,
  CalendarDays,
  UserPlus,
  UsersRound,
  Layout,
  User,
  LogOut,
  ChevronDown,
  ChevronUp,
  Menu,
  X,
  Sun,
  Moon,
  Monitor,
  Key,
  Book,
  BarChart,
  Plus,
  Inbox,
  UserCheck,
  BadgeCheck,
  CalendarCheck,
  Send,
  Globe,
  RotateCcw,
  CircleX,
} from 'lucide-react'

import { useAuth } from '../auth/useAuth'
import { normalizeRole, isStudent } from '../auth/roles'
import { buildNavigation, type NavigationItem } from '../config/navigation'
import { BrandLogo } from './BrandLogo'
import { ThemeToggle } from './ThemeToggle'
import { Tooltip } from './ui/tooltip'

const ICONS: Record<string, React.ComponentType<{ size?: number; strokeWidth?: number }>> = {
  LayoutDashboard,
  Bell,
  ShieldCheck,
  Users,
  Shield,
  Library,
  GraduationCap,
  BookOpen,
  Layers,
  BookMarked,
  FolderTree,
  ListTree,
  GitBranch,
  School,
  ClipboardList,
  FilePenLine,
  Files,
  FileText,
  History,
  CircleHelp,
  BookOpenCheck,
  Presentation,
  Blocks,
  CalendarClock,
  CalendarDays,
  UserPlus,
  UsersRound,
  Layout,
  User,
  LogOut,
  ChevronDown,
  ChevronUp,
  Menu,
  X,
  Sun,
  Moon,
  Monitor,
  Key,
  Book,
  BarChart,
  Plus,
  Inbox,
  UserCheck,
  BadgeCheck,
  CalendarCheck,
  Send,
  Globe,
  RotateCcw,
  CircleX,
}

function Icon({
  name,
  size = 16,
  strokeWidth = 2,
  decorative = false,
}: {
  name?: string
  size?: number
  strokeWidth?: number
  decorative?: boolean
}) {
  if (!name) return null
  const Comp = ICONS[name]
  if (!Comp) return null
  if (decorative) {
    return (
      <span aria-hidden="true">
        <Comp size={size} strokeWidth={strokeWidth} />
      </span>
    )
  }
  return <Comp size={size} strokeWidth={strokeWidth} />
}

/**
 * Primary navigation bar, WCAG 2.2 AA compliant.
 *
 * Landmark: <nav aria-label="Main"> wraps the entire bar.
 * Skip link: first focusable element, jumps to #main-content.
 *
 * Layout:
 *   Left:  logo + site name
 *   Center: grouped navigation (Dashboard direct, dropdowns for groups)
 *   Right: user dropdown + theme toggle
 *
 * Dropdown keyboard behaviour:
 *   - Enter / Space / ArrowDown on trigger: open, move focus to first item
 *   - ArrowUp / ArrowDown: move between menu items
 *   - ArrowLeft / ArrowRight: move between group triggers
 *   - Esc: close dropdown, return focus to trigger
 *   - Click outside: close all dropdowns
 *
 * Focus: 2px solid outline via :focus-visible on every interactive element.
 */
export function Navbar() {
  const { user, roles, hasPermission, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)
  const [userDropdownOpen, setUserDropdownOpen] = useState(false)
  const [expanded, setExpanded] = useState<Set<string>>(new Set())

  const [openGroup, setOpenGroup] = useState<string | null>(null)
  const hoverTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const containerRef = useRef<HTMLDivElement>(null)
  const triggerRefs = useRef<Map<string, HTMLButtonElement>>(new Map())
  const skipLinkRef = useRef<HTMLAnchorElement>(null)

  const setTriggerRef = useCallback((label: string) => (el: HTMLButtonElement | null) => {
    if (el) {
      triggerRefs.current.set(label, el)
    } else {
      triggerRefs.current.delete(label)
    }
  }, [])
  const [flippedGroups, setFlippedGroups] = useState<Set<string>>(new Set())

  const items = useMemo(
    () => buildNavigation({ roles, hasPermission }),
    [roles, hasPermission],
  )

  useEffect(() => {
    const close = () => {
      setOpenGroup(null)
      setUserDropdownOpen(false)
    }
    const timer = setTimeout(close, 0)
    return () => clearTimeout(timer)
  }, [location.pathname])

  useEffect(() => {
    return () => {
      if (hoverTimerRef.current) {
        clearTimeout(hoverTimerRef.current)
      }
    }
  }, [])

  useEffect(() => {
    if (!openGroup) return
    const trigger = document.querySelector<HTMLElement>(
      `[data-nav-trigger="${openGroup}"]`,
    )
    if (!trigger) return
    const dropdown = trigger.nextElementSibling as HTMLElement | null
    if (!dropdown) return
    const dropdownWidth = dropdown.offsetWidth
    const rect = trigger.getBoundingClientRect()
    const wouldOverflow = rect.left + dropdownWidth > window.innerWidth - 8
    const shouldFlip = wouldOverflow
    if (shouldFlip && !flippedGroups.has(openGroup)) {
      setTimeout(() => {
        setFlippedGroups((prev) => new Set(prev).add(openGroup))
      }, 0)
    } else if (!shouldFlip && flippedGroups.has(openGroup)) {
      setTimeout(() => {
        setFlippedGroups((prev) => {
          const next = new Set(prev)
          next.delete(openGroup)
          return next
        })
      }, 0)
    }
  }, [openGroup, flippedGroups])

  const clearHoverTimer = useCallback(() => {
    if (hoverTimerRef.current) {
      clearTimeout(hoverTimerRef.current)
      hoverTimerRef.current = null
    }
  }, [])

  const openGroupHandler = useCallback((label: string) => {
    clearHoverTimer()
    setOpenGroup(label)
  }, [clearHoverTimer])

  const closeGroupAfterDelay = useCallback((label: string) => {
    hoverTimerRef.current = setTimeout(() => {
      if (openGroup === label) {
        setOpenGroup(null)
      }
      hoverTimerRef.current = null
    }, 150)
  }, [openGroup])

  const closeAllDropdowns = useCallback(() => {
    clearHoverTimer()
    setOpenGroup(null)
    setUserDropdownOpen(false)
  }, [clearHoverTimer])

  const handleOutsideClick = useCallback(
    (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        closeAllDropdowns()
      }
    },
    [closeAllDropdowns],
  )

  const handleKey = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeAllDropdowns()
      }
    },
    [closeAllDropdowns],
  )

  useEffect(() => {
    document.addEventListener('click', handleOutsideClick)
    document.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('click', handleOutsideClick)
      document.removeEventListener('keydown', handleKey)
    }
  }, [handleOutsideClick, handleKey])

  const handleLogout = () => {
    logout()
    navigate('/login', { replace: true })
  }

  const userInitials = useMemo(() => {
    if (!user) return ''
    const first = user.firstName?.charAt(0) ?? ''
    const last = user.lastName?.charAt(0) ?? ''
    return (first + last).toUpperCase()
  }, [user])

  const isGroupOpen = (label: string) => openGroup === label

  const isChildActive = (child: NavigationItem): boolean => {
    if (!child.to) return false
    return (
      location.pathname === child.to ||
      location.pathname.startsWith(`${child.to}/`)
    )
  }

  const isGroupActive = (item: NavigationItem): boolean => {
    if (!item.children) return false
    return item.children.some((child) => isChildActive(child))
  }

  const isCoarsePointer = useMemo(() => {
    return window.matchMedia('(pointer: coarse)').matches
  }, [])

  // Lock body scroll when mobile drawer is open
  useEffect(() => {
    if (menuOpen) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
    }
    return () => {
      document.body.style.overflow = ''
    }
  }, [menuOpen])

  /* ── Group dropdown trigger keyboard handler ────────────────────── */
  const handleGroupKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLButtonElement>, label: string) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        setOpenGroup(null)
        return
      }
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        const itemWithTo = items.find((i) => i.isGroup && i.label === label)
        if (itemWithTo?.to) {
          navigate(itemWithTo.to)
          setOpenGroup(null)
          return
        }
        if (isCoarsePointer) {
          setOpenGroup((prev) => (prev === label ? null : label))
        } else {
          setOpenGroup(label)
        }
        return
      }
      if (e.key === 'ArrowDown') {
        e.preventDefault()
        setOpenGroup(label)
        // Move focus to first menu item after panel opens
        requestAnimationFrame(() => {
          const firstItem = document.querySelector<HTMLElement>(
            `[data-nav-trigger="${label}"] + [role="menu"] [role="menuitem"]`,
          )
          firstItem?.focus()
        })
        return
      }
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault()
        const labels = items.filter((i) => i.isGroup).map((i) => i.label)
        const idx = labels.indexOf(label)
        const dir = e.key === 'ArrowRight' ? 1 : -1
        const next = labels[(idx + dir + labels.length) % labels.length]!
        setOpenGroup(next)
        const nextTrigger = document.querySelector<HTMLElement>(
          `[data-nav-trigger="${next}"]`,
        )
        nextTrigger?.focus()
      }
    },
    [isCoarsePointer, items],
  )

  /* ── Dropdown item keyboard handler ─────────────────────────────── */
  const handleItemKeyDown = useCallback(
    (e: React.KeyboardEvent, groupLabel: string) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        closeAllDropdowns()
        triggerRefs.current.get(groupLabel)?.focus()
        return
      }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault()
        const items = document.querySelectorAll<HTMLElement>(
          `[data-nav-trigger="${groupLabel}"] + [role="menu"] [role="menuitem"]`,
        )
        const arr = Array.from(items)
        const idx = arr.indexOf(e.currentTarget as HTMLElement)
        const dir = e.key === 'ArrowDown' ? 1 : -1
        const next = arr[(idx + dir + arr.length) % arr.length]
        next?.focus()
      }
    },
    [closeAllDropdowns],
  )

  /* ── User dropdown keyboard handler ─────────────────────────────── */
  const handleUserKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLButtonElement>) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        setUserDropdownOpen(false)
        return
      }
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        setUserDropdownOpen((prev) => !prev)
        if (!userDropdownOpen) {
          requestAnimationFrame(() => {
            const firstItem = document.querySelector<HTMLElement>(
              '.navbar__user-menu [role="menuitem"]',
            )
            firstItem?.focus()
          })
        }
        return
      }
      if (e.key === 'ArrowDown') {
        e.preventDefault()
        setUserDropdownOpen(true)
        requestAnimationFrame(() => {
          const firstItem = document.querySelector<HTMLElement>(
            '.navbar__user-menu [role="menuitem"]',
          )
          firstItem?.focus()
        })
      }
    },
    [userDropdownOpen],
  )

  /* ── User menu item keyboard handler ────────────────────────────── */
  const handleUserItemKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        setUserDropdownOpen(false)
        const userTrigger = document.querySelector<HTMLButtonElement>(
          '.navbar__user-trigger',
        )
        userTrigger?.focus()
      }
    },
    [],
  )

  return (
    <nav ref={containerRef} className="navbar" aria-label="Main">
      {/* Skip to main content - first focusable element */}
      <a
        href="#main-content"
        className="skip-link"
        ref={skipLinkRef}
      >
        Skip to main content
      </a>

      <div className="navbar__inner">
        {/* Left: brand */}
        <Link className="navbar__brand" to="/dashboard" aria-label="Olympiad Learning Academy home">
          <BrandLogo size={36} title="Olympiad Learning Academy" />
          <span className="navbar__brand-text">Olympiad Learning Academy</span>
        </Link>

        {/* Center/left: primary navigation groups */}
        <nav id="primary-navigation" className="navbar__nav" aria-label="Primary">
          {items.map((item) => {
            // Direct link (Dashboard)
            if (!item.isGroup) {
              return (
                <NavLink
                  key={item.to ?? item.label}
                  className={`navbar__link${isChildActive(item) ? ' navbar__link--active' : ''}`}
                  to={item.to as string}
                  end={item.end}
                  onClick={() => closeAllDropdowns()}
                  aria-current={isChildActive(item) ? 'page' : undefined}
                  title={item.label}
                >
                  <Icon name={item.icon} decorative={true} />
                  <span className="navbar__link-label">{item.label}</span>
                </NavLink>
              )
            }

            // Group dropdown
            const children = item.children ?? []
            const open = isGroupOpen(item.label)
            const active = isGroupActive(item)
            const dropdownId = `nav-dropdown-${item.label}`

            return (
              <div
                key={item.label}
                className="navbar__group-wrapper"
                role="none"
                onMouseEnter={() => openGroupHandler(item.label)}
                onMouseLeave={() => closeGroupAfterDelay(item.label)}
              >
                <button
                  ref={setTriggerRef(item.label)}
                  type="button"
                  data-nav-trigger={item.label}
                  id={`nav-trigger-${item.label}`}
                  aria-controls={open ? dropdownId : undefined}
                  aria-expanded={open}
                  aria-haspopup="menu"
                  className={`navbar__group-trigger ${open ? 'navbar__group-trigger--open' : ''} ${active ? 'navbar__group-trigger--active' : ''}`}
                  onClick={(e) => {
                    e.stopPropagation()
                    if (item.to) {
                      navigate(item.to)
                      setOpenGroup(null)
                      return
                    }
                    if (isCoarsePointer) {
                      setOpenGroup((prev) => (prev === item.label ? null : item.label))
                    } else {
                      setOpenGroup(item.label)
                    }
                  }}
                  onKeyDown={(e) => handleGroupKeyDown(e, item.label)}
                  title={item.label}
                >
                  <Icon name={item.icon} decorative={true} />
                  <span className="navbar__group-label">{item.label}</span>
                  <Icon
                    name={open ? 'ChevronUp' : 'ChevronDown'}
                    size={14}
                    strokeWidth={2}
                    decorative={true}
                  />
                </button>

                <div
                  id={dropdownId}
                  className={`navbar__dropdown ${open ? 'navbar__dropdown--open' : ''} ${flippedGroups.has(item.label) ? 'flip-right' : ''}`}
                  role="menu"
                  aria-label={item.label}
                  style={{
                    visibility: open ? 'visible' : 'hidden',
                    opacity: open ? 1 : 0,
                    pointerEvents: open ? 'auto' : 'none',
                    transform: open ? 'translateY(0)' : 'translateY(-4px)',
                  }}
                >
                  {children.map((child) => {
                    const childActive = isChildActive(child)
                    return (
                      <NavLink
                        key={child.to ?? child.label}
                        className={`navbar__dropdown-item${childActive ? ' navbar__dropdown-item--active' : ''}`}
                        to={child.to ?? ''}
                        end={child.end}
                        onClick={(e) => {
                          e.preventDefault()
                          const target = child.to ?? ''
                          navigate(target)
                          closeAllDropdowns()
                        }}
                        onKeyDown={(e) => handleItemKeyDown(e, item.label)}
                        role="menuitem"
                        aria-current={childActive ? 'page' : undefined}
                        title={child.label}
                      >
                        <span className="navbar__dropdown-item-icon">
                          <Icon name={child.icon} decorative={true} />
                        </span>
                        <span className="navbar__dropdown-item-label">{child.label}</span>
                      </NavLink>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </nav>

        {/* Right: user dropdown + theme toggle */}
        <div className="navbar__user-section">
          {user ? (
            <div
              className="navbar__user-dropdown"
              role="none"
              onMouseEnter={() => setUserDropdownOpen(true)}
              onMouseLeave={() => {
                hoverTimerRef.current = setTimeout(() => {
                  setUserDropdownOpen(false)
                }, 150)
              }}
            >
              <Tooltip label="User account menu">
                <button
                  type="button"
                  className="navbar__user-trigger"
                  id="nav-user-trigger"
                  aria-controls={userDropdownOpen ? 'nav-user-menu' : undefined}
                  aria-expanded={userDropdownOpen}
                  aria-haspopup="menu"
                  onClick={(e) => {
                    e.stopPropagation()
                    setUserDropdownOpen((prev) => !prev)
                  }}
                  onKeyDown={handleUserKeyDown}
                  title={user.email}
                >
                  <div className="navbar__avatar" aria-hidden="true">
                    {userInitials}
                  </div>
                  <div className="navbar__user-info">
                    <span className="navbar__user-name">{user.firstName} {user.lastName}</span>
                    <span className="navbar__user-role">
                      {roles.length > 0 ? normalizeRole(roles[0] ?? '') : ''}
                    </span>
                  </div>
                  <Icon
                    name={userDropdownOpen ? 'ChevronUp' : 'ChevronDown'}
                    size={14}
                    strokeWidth={2}
                    decorative={true}
                  />
                </button>
              </Tooltip>

              <div
                id="nav-user-menu"
                className={`navbar__user-menu ${userDropdownOpen ? 'navbar__user-menu--open' : ''}`}
                role="menu"
                aria-label="User account"
                style={{
                  visibility: userDropdownOpen ? 'visible' : 'hidden',
                  opacity: userDropdownOpen ? 1 : 0,
                  pointerEvents: userDropdownOpen ? 'auto' : 'none',
                  transform: userDropdownOpen ? 'translateY(0)' : 'translateY(-4px)',
                }}
              >
                <NavLink
                  to="/profile"
                  className="navbar__user-menu-item"
                  onClick={() => setUserDropdownOpen(false)}
                  onKeyDown={handleUserItemKeyDown}
                  role="menuitem"
                >
                  <Icon name="User" size={16} strokeWidth={2} decorative={true} />
                  <span>Account</span>
                </NavLink>
                <button
                  type="button"
                  className="navbar__user-menu-item"
                  onClick={() => {
                    setUserDropdownOpen(false)
                  }}
                  onKeyDown={handleUserItemKeyDown}
                  role="menuitem"
                >
                  <Icon name="Sun" size={16} strokeWidth={2} decorative={true} />
                  <span>Theme</span>
                </button>
                <button
                  type="button"
                  className="navbar__user-menu-item navbar__user-menu-item--danger"
                  onClick={handleLogout}
                  onKeyDown={handleUserItemKeyDown}
                  role="menuitem"
                >
                  <Icon name="LogOut" size={16} strokeWidth={2} decorative={true} />
                  <span>Log out</span>
                </button>
              </div>
            </div>
          ) : null}

          <ThemeToggle
            showLabel={false}
            className="navbar__theme-toggle"
          />
        </div>

        {/* Mobile hamburger */}
        <button
          type="button"
          className="navbar__mobile-toggle"
          aria-expanded={menuOpen}
          aria-controls="mobile-navigation"
          onClick={() => setMenuOpen((open) => !open)}
          onClickCapture={(e) => e.stopPropagation()}
        >
          <Icon name={menuOpen ? 'X' : 'Menu'} size={20} strokeWidth={2} decorative={true} />
          <span className="sr-only">
            {menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          </span>
        </button>

        {/* Mobile drawer */}
        {menuOpen && (
          <button
            type="button"
            className="navbar__mobile-drawer-overlay"
            aria-label="Close navigation menu"
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                setMenuOpen(false)
              }
            }}
            onClickCapture={(e) => e.stopPropagation()}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                setMenuOpen(false)
              }
            }}
          >
            <div
              className="navbar__mobile-drawer"
            >
              <div className="navbar__mobile-drawer-header">
                <BrandLogo size={32} title="Olympiad Learning Academy" />
                <span className="navbar__brand-text">Olympiad Learning Academy</span>
                <button
                  type="button"
                  className="navbar__mobile-drawer-close"
                  onClick={() => setMenuOpen(false)}
                  aria-label="Close navigation menu"
                >
                  <Icon name="X" size={20} strokeWidth={2} decorative={true} />
                </button>
              </div>
              <nav
                id="mobile-navigation"
                className="navbar__mobile-nav"
                aria-label="Primary"
              >
                {/* Student direct items */}
                {isStudent(roles) && (
                  <>
                    <NavLink
                      to="/student/profile"
                      className="navbar__mobile-item"
                      onClick={() => setMenuOpen(false)}
                      end
                    >
                      <Icon name="User" size={16} strokeWidth={2} decorative={true} />
                      <span>My Profile</span>
                    </NavLink>
                    <NavLink
                      to="/student/courses"
                      className="navbar__mobile-item"
                      onClick={() => setMenuOpen(false)}
                    >
                      <Icon name="Book" size={16} strokeWidth={2} decorative={true} />
                      <span>My Courses</span>
                    </NavLink>
                  </>
                )}
                {/* Dashboard */}
                <NavLink
                  to="/dashboard"
                  className={`navbar__mobile-item${items[0] && isChildActive(items[0]) ? ' navbar__mobile-item--active' : ''}`}
                  onClick={() => setMenuOpen(false)}
                  end
                >
                  <Icon name="Layout" size={16} strokeWidth={2} decorative={true} />
                  <span>Dashboard</span>
                </NavLink>
                {/* Groups as accordions */}
                {items.map((item) => {
                  if (item.isGroup && item.children && item.children.length > 0) {
                    const mobileOpen = expanded.has(item.label)
                    return (
                      <div key={item.label} className="navbar__mobile-group">
                        <button
                          type="button"
                          className={`navbar__mobile-group-trigger ${mobileOpen ? 'navbar__mobile-group-trigger--open' : ''}`}
                          onClick={(e) => {
                            e.stopPropagation()
                            setExpanded((prev) => {
                              const next = new Set(prev)
                              if (next.has(item.label)) {
                                next.delete(item.label)
                              } else {
                                next.add(item.label)
                              }
                              return next
                            })
                          }}
                          aria-expanded={mobileOpen}
                          aria-haspopup="true"
                        >
                          <Icon name={item.icon} size={16} strokeWidth={2} decorative={true} />
                          <span>{item.label}</span>
                          <Icon
                            name={mobileOpen ? 'ChevronUp' : 'ChevronDown'}
                            size={14}
                            strokeWidth={2}
                            decorative={true}
                          />
                        </button>
                        {mobileOpen && (
                          <div className="navbar__mobile-dropdown">
                            {item.children.map((child) => (
                              <NavLink
                                key={child.to ?? child.label}
                                className={`navbar__mobile-item${isChildActive(child) ? ' navbar__mobile-item--active' : ''}`}
                                to={child.to ?? ''}
                                end={child.end}
                                onClick={() => setMenuOpen(false)}
                              >
                                <Icon name={child.icon} size={16} strokeWidth={2} decorative={true} />
                                <span>{child.label}</span>
                              </NavLink>
                            ))}
                          </div>
                        )}
                      </div>
                    )
                  }
                })}
              </nav>
              <div className="navbar__mobile-user">
                {user ? (
                  <div className="navbar__mobile-user-info">
                    <div className="navbar__avatar" aria-hidden="true">{userInitials}</div>
                    <div>
                      <div className="navbar__mobile-user-name">{user.firstName} {user.lastName}</div>
                      <div className="navbar__mobile-user-role">{roles.length > 0 ? normalizeRole(roles[0] ?? '') : ''}</div>
                    </div>
                  </div>
                ) : null}
                <ThemeToggle showLabel={false} className="navbar__mobile-theme-toggle" />
                <button
                  type="button"
                  className="navbar__mobile-logout"
                  onClick={handleLogout}
                >
                  <Icon name="LogOut" size={16} strokeWidth={2} decorative={true} />
                  <span>Log out</span>
                </button>
              </div>
            </div>
          </button>
        )}
      </div>
    </nav>
  )
}
