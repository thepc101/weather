import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { searchLocations } from '../lib/api';
import type { SavedLocation } from '../types/weather';
import { Icon } from './icons';
import { GlassSurface } from './GlassSurface';
import { Modal } from './Modal';

interface SearchModalProps {
  saved: SavedLocation[];
  onSelect: (location: SavedLocation) => void;
  onClose: () => void;
}

type SearchStatus = 'idle' | 'loading' | 'done' | 'error';

function regionLine(location: SavedLocation): string {
  return [location.admin1, location.country].filter(Boolean).join(', ') || 'Saved location';
}

export function SearchModal({ saved, onSelect, onClose }: SearchModalProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SavedLocation[]>([]);
  const [status, setStatus] = useState<SearchStatus>('idle');
  const [error, setError] = useState<string | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [retryKey, setRetryKey] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const trimmed = query.trim();
  const showQuick = trimmed.length === 0;
  const showHint = trimmed.length === 1;
  const showResults = trimmed.length >= 2;
  const options = showResults && status === 'done' && !error ? results : [];
  const itemCount = showQuick ? saved.length : options.length;

  useEffect(() => {
    if (!showResults) {
      setResults([]);
      setStatus('idle');
      setError(null);
      setActiveIndex(0);
      return undefined;
    }
    setStatus('loading');
    setError(null);
    setActiveIndex(0);
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      searchLocations(trimmed, controller.signal)
        .then((found) => {
          if (controller.signal.aborted) return;
          setResults(found);
          setStatus('done');
        })
        .catch((err: unknown) => {
          if (controller.signal.aborted) return;
          if (err instanceof Error && err.name === 'AbortError') return;
          setError(err instanceof Error ? err.message : 'Search is unavailable right now.');
          setStatus('error');
        });
    }, 240);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [trimmed, showResults, retryKey]);

  useEffect(() => {
    if (itemCount === 0) return;
    const active = Math.min(activeIndex, itemCount - 1);
    document.getElementById(`search-option-${active}`)?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex, itemCount]);

  const chooseIndex = (index: number) => {
    const picked = showQuick ? saved[index] : options[index];
    if (picked) onSelect(picked);
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (showResults && status === 'loading') return;
    if (itemCount > 0) chooseIndex(Math.min(activeIndex, itemCount - 1));
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown' && itemCount > 0) {
      event.preventDefault();
      setActiveIndex((index) => (index + 1) % itemCount);
    } else if (event.key === 'ArrowUp' && itemCount > 0) {
      event.preventDefault();
      setActiveIndex((index) => (index - 1 + itemCount) % itemCount);
    }
  };

  return (
    <Modal
      onClose={onClose}
      ariaLabel="Search for a city"
      variant="search"
      className="search-panel-host"
      initialFocusRef={inputRef}
    >
      <GlassSurface hostClassName="search-glass-host" cornerRadius={28}>
        <div className="search-panel">
          <form className="search-panel__bar" onSubmit={handleSubmit}>
            <div className="search-field">
              <Icon name="search" size={17} strokeWidth={1.9} />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Search for a city or airport"
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="words"
                spellCheck={false}
                role="combobox"
                aria-expanded={itemCount > 0}
                aria-controls="search-results"
                aria-autocomplete="list"
                aria-activedescendant={
                  itemCount > 0 ? `search-option-${Math.min(activeIndex, itemCount - 1)}` : undefined
                }
                aria-label="City or airport"
                enterKeyHint="search"
              />
              {query.length > 0 && (
                <button
                  type="button"
                  className="search-field__clear"
                  onClick={() => {
                    setQuery('');
                    inputRef.current?.focus();
                  }}
                  aria-label="Clear search"
                >
                  <Icon name="xmark" size={11} strokeWidth={2.4} />
                </button>
              )}
            </div>
            <button type="button" className="search-panel__cancel" onClick={onClose}>
              Cancel
            </button>
          </form>

          <div
            className="search-panel__body"
            id="search-results"
            role="listbox"
            aria-label="Search results"
          >
            {showQuick && (
              <>
                <div className="search-section-label">Saved Locations</div>
                {saved.map((location, index) => (
                  <button
                    key={location.id}
                    type="button"
                    id={`search-option-${index}`}
                    role="option"
                    aria-selected={activeIndex === index}
                    className={`search-row${activeIndex === index ? ' is-active' : ''}`}
                    onClick={() => chooseIndex(index)}
                    onMouseEnter={() => setActiveIndex(index)}
                  >
                    <span className="search-row__copy">
                      <span className="search-row__title">{location.name}</span>
                      <span className="search-row__sub">{regionLine(location)}</span>
                    </span>
                  </button>
                ))}
              </>
            )}

            {showHint && (
              <div className="search-empty search-empty--hint">
                <p className="search-empty__title">Keep typing to search</p>
                <p>Enter at least two letters to find cities around the world.</p>
              </div>
            )}

            {showResults && status === 'loading' && (
              <div className="search-empty search-empty--loading" role="status">
                <span className="spinner spinner--sm" />
                <p>Searching…</p>
              </div>
            )}

            {showResults && status === 'error' && (
              <div className="search-empty" role="alert">
                <p className="search-empty__title">Couldn’t search right now</p>
                <p>{error}</p>
                <button
                  type="button"
                  className="search-retry"
                  onClick={() => setRetryKey((value) => value + 1)}
                >
                  Try Again
                </button>
              </div>
            )}

            {showResults && status === 'done' && !error && options.length === 0 && (
              <div className="search-empty">
                <p className="search-empty__title">No Results</p>
                <p>No cities matched “{trimmed}”. Check the spelling or try a nearby city.</p>
              </div>
            )}

            {showResults && status === 'done' && !error && options.length > 0 && (
              <>
                <div className="search-section-label">Cities</div>
                {options.map((location, index) => (
                  <button
                    key={location.id}
                    type="button"
                    id={`search-option-${index}`}
                    role="option"
                    aria-selected={activeIndex === index}
                    className={`search-row${activeIndex === index ? ' is-active' : ''}`}
                    onClick={() => chooseIndex(index)}
                    onMouseEnter={() => setActiveIndex(index)}
                  >
                    <span className="search-row__copy">
                      <span className="search-row__title">{location.name}</span>
                      <span className="search-row__sub">{[location.admin1, location.country].filter(Boolean).join(', ')}</span>
                    </span>
                  </button>
                ))}
              </>
            )}
          </div>
        </div>
      </GlassSurface>
    </Modal>
  );
}
