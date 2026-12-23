import { useEffect, useRef, useState } from 'react';
import { Loader2, MapPin, Search, X } from 'lucide-react';
import type { LocationItem } from '../types/weather';
import { searchLocations } from '../services/openMeteoService';
import { PRESET_CITIES } from '../data/sampleWeather';

interface SearchOverlayProps {
  onSelect: (loc: LocationItem) => void;
  onClose: () => void;
}

export function SearchOverlay({ onSelect, onClose }: SearchOverlayProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<LocationItem[]>(PRESET_CITIES);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults(PRESET_CITIES);
      setErrorMsg(null);
      setLoading(false);
      return;
    }

    const timer = window.setTimeout(async () => {
      setLoading(true);
      setErrorMsg(null);
      try {
        const hits = await searchLocations(trimmed);
        setResults(hits);
        if (hits.length === 0) {
          setErrorMsg(`No matching locations found for "${trimmed}". Try another city or country.`);
        }
      } catch {
        setErrorMsg('Location search is temporarily unavailable.');
      } finally {
        setLoading(false);
      }
    }, 320);

    return () => window.clearTimeout(timer);
  }, [query]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/65 px-4 pt-20 backdrop-blur-sm sm:pt-28"
      role="dialog"
      aria-modal="true"
      aria-label="Search location"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="glass-panel w-full max-w-xl overflow-hidden rounded-3xl">
        <div className="flex items-center gap-3 border-b border-white/10 px-5 py-4">
          <Search size={18} className="shrink-0 text-[var(--accent)]" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search any city, region, or country..."
            aria-label="Search any city, region, or country"
            className="w-full bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none"
          />
          {loading && <Loader2 size={16} className="shrink-0 animate-spin text-[var(--accent)]" />}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-white/10 hover:text-white"
          >
            <X size={18} />
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto p-2">
          {errorMsg ? (
            <p className="px-4 py-8 text-center text-sm text-[var(--text-secondary)]">
              {errorMsg}
            </p>
          ) : (
            <ul className="space-y-1">
              {results.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => {
                      onSelect(item);
                      onClose();
                    }}
                    className="flex w-full items-center justify-between gap-3 rounded-2xl px-4 py-3 text-left transition-colors hover:bg-white/10"
                  >
                    <div className="flex items-center gap-3">
                      <MapPin size={16} className="shrink-0 text-[var(--accent)]" />
                      <div>
                        <p className="text-sm font-medium text-[var(--text-primary)]">
                          {item.name}
                        </p>
                        <p className="text-xs text-[var(--text-muted)]">
                          {item.admin1 ? `${item.admin1}, ` : ''}
                          {item.country}
                        </p>
                      </div>
                    </div>
                    <span className="font-mono-num text-[11px] text-[var(--text-muted)]">
                      {item.latitude.toFixed(2)}°, {item.longitude.toFixed(2)}°
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
