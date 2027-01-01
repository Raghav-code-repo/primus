import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
} from 'react'

import { Search, ChevronDown, X, Loader2 } from 'lucide-react'

import type { CatalogStatus } from '../types/academicCatalog'

interface AcademicEntitySelectOption {
  label: string
  value: string | number
  disabled?: boolean
  status?: CatalogStatus
}

interface AcademicEntitySelectProps {
  id: string
  label: string
  options: AcademicEntitySelectOption[]
  value: string | number | null
  onChange: (value: string | number | null) => void
  disabled?: boolean
  loading?: boolean
  searchPlaceholder?: string
  noResultsMessage?: string
}

const STATUS_BADGE_MAP: Record<CatalogStatus, string> = {
  DRAFT: 'badge--warning',
  ACTIVE: 'badge--success',
  ARCHIVED: 'badge--muted',
}

const STATUS_LABEL_MAP: Record<CatalogStatus, string> = {
  DRAFT: 'Draft',
  ACTIVE: 'Active',
  ARCHIVED: 'Archived',
}

/**
 * Reusable searchable entity select dropdown for Academic Catalog entities.
 *
 * Provides consistent searchable dropdown behavior for Program, Grade, Subject,
 * Curriculum Version, Topic, and Subtopic dropdowns across the Question Bank
 * and Curriculum Studio screens.
 */
export function AcademicEntitySelect({
  id,
  label,
  options,
  value,
  onChange,
  disabled = false,
  loading = false,
  searchPlaceholder = 'Search…',
  noResultsMessage = 'No matching options found',
}: AcademicEntitySelectProps) {
  const [open, setOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [highlightedIndex, setHighlightedIndex] = useState(-1)
  const anchorRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLUListElement>(null)

  const filteredOptions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return options
    return options.filter((o) => o.label.toLowerCase().includes(q))
  }, [options, searchQuery])

  const selectedOption = useMemo(() => {
    return options.find((o) => String(o.value) === String(value))
  }, [options, value])

  const renderStatusBadge = useCallback((status?: CatalogStatus) => {
    if (!status) return null
    return (
      <span
        className={`badge--xs ${STATUS_BADGE_MAP[status]}`}
        style={{
          fontSize: '0.68rem',
          padding: '2px 6px',
          borderRadius: '4px',
          textTransform: 'uppercase',
          letterSpacing: '0.04em',
        }}
      >
        {STATUS_LABEL_MAP[status]}
      </span>
    )
  }, [])

  const clearSelection = useCallback(() => {
    setOpen(false)
    setSearchQuery('')
    setHighlightedIndex(-1)
    onChange(null)
  }, [onChange])

  const selectOption = useCallback(
    (option: AcademicEntitySelectOption) => {
      setOpen(false)
      setSearchQuery(option.label)
      setHighlightedIndex(-1)
      onChange(option.value)
    },
    [onChange],
  )

  const handleKeyDown = useCallback(
    (e: KeyboardEvent<HTMLInputElement>) => {
      if (!open) {
        if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown') {
          e.preventDefault()
          setOpen(true)
          setHighlightedIndex(0)
        }
        return
      }

      if (e.key === 'Escape') {
        e.preventDefault()
        setOpen(false)
        setHighlightedIndex(-1)
        return
      }

      if (e.key === 'ArrowDown') {
        e.preventDefault()
        setHighlightedIndex((prev) =>
          prev >= filteredOptions.length - 1 ? 0 : prev + 1,
        )
        return
      }

      if (e.key === 'ArrowUp') {
        e.preventDefault()
        setHighlightedIndex((prev) =>
          prev <= 0 ? filteredOptions.length - 1 : prev - 1,
        )
        return
      }

      if (e.key === 'Enter') {
        e.preventDefault()
        const opt = filteredOptions[highlightedIndex]
        if (opt && !opt.disabled) {
          selectOption(opt)
        }
        return
      }
    },
    [open, filteredOptions, highlightedIndex, selectOption],
  )

  const handleOutsideClick = (e: MouseEvent) => {
    if (anchorRef.current && !anchorRef.current.contains(e.target as Node)) {
      setOpen(false)
      setHighlightedIndex(-1)
    }
  }

  useEffect(() => {
    document.addEventListener('mousedown', handleOutsideClick as unknown as EventListener)
    return () => document.removeEventListener('mousedown', handleOutsideClick as unknown as EventListener)
  }, [handleOutsideClick])

  useEffect(() => {
    if (open && inputRef.current) {
      inputRef.current.focus()
    }
  }, [open])

  const scrollHighlightIntoView = useCallback(() => {
    if (highlightedIndex < 0 || !listRef.current) return
    const list = listRef.current
    const items = list.querySelectorAll<HTMLLIElement>(
      '.entity-select__option',
    )
    const item = items[highlightedIndex]
    if (item) {
      const listRect = list.getBoundingClientRect()
      const itemRect = item.getBoundingClientRect()
      if (
        itemRect.top < listRect.top ||
        itemRect.bottom > listRect.bottom
      ) {
        item.scrollIntoView({ block: 'nearest' })
      }
    }
  }, [highlightedIndex])

  useEffect(() => {
    scrollHighlightIntoView()
  }, [highlightedIndex, scrollHighlightIntoView])

  const renderOption = useCallback(
    (option: AcademicEntitySelectOption, index: number) => {
      const isHighlighted = index === highlightedIndex
      const isSelected = String(option.value) === String(value)
      return (
        <li
          key={`${option.label}-${index}`}
          role="option"
          aria-selected={isSelected}
          className={`entity-select__option ${
            isHighlighted ? 'entity-select__option--highlighted' : ''
          } ${isSelected ? 'entity-select__option--selected' : ''} ${
            option.disabled ? 'entity-select__option--disabled' : ''
          }`}
          onMouseEnter={() => setHighlightedIndex(index)}
          onClick={() => {
            if (!option.disabled) selectOption(option)
          }}
        >
          <span className="entity-select__option-label">
            {option.label}
          </span>
          {renderStatusBadge(option.status)}
          {isSelected && (
            <span className="entity-select__selected-mark">✓</span>
          )}
        </li>
      )
    },
    [value, selectOption, highlightedIndex, renderStatusBadge],
  )

  return (
    <div
      ref={anchorRef}
      className="entity-select"
      data-state={open ? 'open' : 'closed'}
    >
      <div className="entity-select__trigger" onClick={() => {
        if (disabled) return
        setOpen((prev) => !prev)
        if (!open && inputRef.current) {
          inputRef.current.focus()
        }
      }}>
        <div className={`entity-select__value-container ${disabled ? 'entity-select__value-container--disabled' : ''}`}>
          {loading ? (
            <Loader2 className="entity-select__loader" size={16} />
          ) : selectedOption ? (
            <>
              <span className="entity-select__selected-label">
                {selectedOption.label}
              </span>
              {renderStatusBadge(selectedOption.status)}
              {!disabled && (
                <button
                  type="button"
                  className="entity-select__clear"
                  onClick={(e) => {
                    e.stopPropagation()
                    clearSelection()
                  }}
                  aria-label="Clear selection"
                >
                  <X size={14} strokeWidth={2} />
                </button>
              )}
            </>
          ) : (
            <span className="entity-select__placeholder">
              Select a {label.toLowerCase()}…
            </span>
          )}
          <ChevronDown
            className={`entity-select__chevron ${open ? 'entity-select__chevron--open' : ''}`}
            size={16}
            strokeWidth={2}
          />
        </div>
      </div>

      {open && !loading ? (
        <div className="entity-select__menu">
          <div className="entity-select__search-wrapper">
            <Search size={16} strokeWidth={2} aria-hidden="true" />
            <input
              ref={inputRef}
              id={`${id}-search`}
              className="entity-select__search-input"
              type="text"
              placeholder={searchPlaceholder}
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value)
                setHighlightedIndex(-1)
              }}
              onKeyDown={handleKeyDown}
              disabled={disabled}
              autoComplete="off"
              spellCheck={false}
            />
          </div>
          <ul ref={listRef} className="entity-select__options" role="listbox">
            {filteredOptions.length === 0 ? (
              <li
                role="option"
                className="entity-select__option entity-select__option--empty"
              >
                {noResultsMessage}
              </li>
            ) : (
              filteredOptions.map((opt, idx) => renderOption(opt, idx))
            )}
          </ul>
        </div>
      ) : null}

      <input
        type="hidden"
        id={id}
        name={id}
        value={value ?? ''}
      />
    </div>
  )
}
