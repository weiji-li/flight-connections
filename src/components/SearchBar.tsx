import { useState, useMemo, useRef, useEffect, KeyboardEvent } from 'react'
import type { Airport } from '../types'

interface SearchBarProps {
  airports: Airport[]
  onSelect: (iata: string | null) => void
}

export function SearchBar({ airports, onSelect }: SearchBarProps) {
  const [query, setQuery] = useState('')
  const [isOpen, setIsOpen] = useState(false)
  const [activeIdx, setActiveIdx] = useState(-1)
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLUListElement>(null)

  const filtered = useMemo(() => {
    if (query.length < 1) return []
    const q = query.toLowerCase()
    return airports
      .filter(
        a =>
          a.iata.toLowerCase().startsWith(q) ||
          a.name.toLowerCase().includes(q) ||
          a.municipality.toLowerCase().includes(q)
      )
      .slice(0, 20)
  }, [query, airports])

  useEffect(() => {
    setActiveIdx(-1)
  }, [filtered])

  function select(airport: Airport) {
    setQuery(`${airport.iata} — ${airport.name}`)
    setIsOpen(false)
    onSelect(airport.iata)
  }

  function clear() {
    setQuery('')
    setIsOpen(false)
    onSelect(null)
    inputRef.current?.focus()
  }

  function handleKey(e: KeyboardEvent<HTMLInputElement>) {
    if (!isOpen || filtered.length === 0) return
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActiveIdx(i => Math.min(i + 1, filtered.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActiveIdx(i => Math.max(i - 1, 0))
    } else if (e.key === 'Enter' && activeIdx >= 0) {
      e.preventDefault()
      select(filtered[activeIdx])
    } else if (e.key === 'Escape') {
      setIsOpen(false)
    }
  }

  return (
    <div style={{ position: 'relative', width: '420px' }}>
      <div className="search-box">
        <span className="search-icon">✈</span>
        <input
          ref={inputRef}
          type="text"
          placeholder="Search airport (e.g. JFK, London, Heathrow)"
          value={query}
          onChange={e => {
            setQuery(e.target.value)
            setIsOpen(true)
          }}
          onFocus={() => query.length > 0 && setIsOpen(true)}
          onBlur={() => setTimeout(() => setIsOpen(false), 150)}
          onKeyDown={handleKey}
          className="search-input"
          autoComplete="off"
          spellCheck={false}
        />
        {query && (
          <button className="search-clear" onClick={clear} aria-label="Clear">
            ✕
          </button>
        )}
      </div>

      {isOpen && filtered.length > 0 && (
        <ul ref={listRef} className="search-dropdown">
          {filtered.map((airport, idx) => (
            <li
              key={airport.iata}
              className={`search-item${idx === activeIdx ? ' active' : ''}`}
              onMouseDown={() => select(airport)}
            >
              <span className="search-item-iata">{airport.iata}</span>
              <span className="search-item-name">
                {airport.name}
                {airport.municipality ? `, ${airport.municipality}` : ''}
              </span>
              <span className="search-item-country">{airport.country}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
