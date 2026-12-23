import { useCallback, useEffect, useMemo, useState } from 'react';
import { Bell, Menu, Search, X } from 'lucide-react';
import type {
  LocationItem,
  NavSection,
  UserSettings,
  WeatherBundle,
} from './types/weather';
import { PRESET_CITIES, createSampleWeatherBundle } from './data/sampleWeather';
import { fetchWeatherBundle } from './services/openMeteoService';
import { buildInsights } from './utils/weatherUtils';
import { WeatherAtmosphere } from './components/WeatherAtmosphere';
import { OverviewView } from './components/OverviewView';
import { ForecastView } from './components/ForecastView';
import { WeatherMapView } from './components/WeatherMapView';
import { AirQualityView } from './components/AirQualityView';
import { AlertsView } from './components/AlertsView';
import { SavedCitiesView } from './components/SavedCitiesView';
import { SettingsView } from './components/SettingsView';
import { SearchOverlay } from './components/SearchOverlay';
import { ShareModal } from './components/ShareModal';

const STORAGE_SETTINGS_KEY = 'aerowave_settings_v1';
const STORAGE_SAVED_KEY = 'aerowave_saved_cities_v1';

const DEFAULT_SETTINGS: UserSettings = {
  tempUnit: 'C',
  windUnit: 'km/h',
  autoWeatherTheme: true,
  manualTheme: 'rain',
  defaultCityId: 'bengaluru-in',
  animationsEnabled: true,
  reducedMotion: false,
  inAppAlerts: {
    heavyRain: true,
    extremeHeat: true,
    highWind: true,
    thunderstorm: true,
    poorAqi: true,
  },
};

const NAV_ITEMS: Array<{ id: NavSection; label: string }> = [
  { id: 'overview', label: 'Overview' },
  { id: 'forecast', label: 'Forecast' },
  { id: 'map', label: 'Map' },
  { id: 'air-quality', label: 'Air Quality' },
  { id: 'alerts', label: 'Alerts' },
  { id: 'saved', label: 'Saved' },
  { id: 'settings', label: 'Settings' },
];

function loadSettings(): UserSettings {
  try {
    const raw = localStorage.getItem(STORAGE_SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function loadSavedCities(): LocationItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_SAVED_KEY);
    if (!raw) return PRESET_CITIES.slice(0, 4);
    const parsed = JSON.parse(raw) as LocationItem[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : PRESET_CITIES.slice(0, 4);
  } catch {
    return PRESET_CITIES.slice(0, 4);
  }
}

export default function App() {
  const [settings, setSettings] = useState<UserSettings>(loadSettings);
  const [savedCities, setSavedCities] = useState<LocationItem[]>(loadSavedCities);
  const [activeNav, setActiveNav] = useState<NavSection>('overview');
  const [searchOpen, setSearchOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);

  const initialCity = useMemo(() => {
    return (
      savedCities.find((c) => c.id === settings.defaultCityId) ??
      PRESET_CITIES.find((c) => c.id === settings.defaultCityId) ??
      PRESET_CITIES[0]
    );
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const [activeCity, setActiveCity] = useState<LocationItem>(initialCity);
  const [bundle, setBundle] = useState<WeatherBundle>(() =>
    createSampleWeatherBundle(initialCity)
  );
  const [cityWeatherMap, setCityWeatherMap] = useState<Record<string, WeatherBundle>>({});

  // Persist settings
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // Ignore quota errors
    }
  }, [settings]);

  // Persist saved cities
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_SAVED_KEY, JSON.stringify(savedCities));
    } catch {
      // Ignore quota errors
    }
  }, [savedCities]);

  // Fetch active city weather
  const loadCityWeather = useCallback(
    async (city: LocationItem) => {
      setLoading(true);
      setActiveCity(city);
      const data = await fetchWeatherBundle(city);
      setBundle(data);
      setCityWeatherMap((prev) => ({ ...prev, [city.id]: data }));
      setLoading(false);

      // In-app alert notification check
      if (data.alerts.length > 0) {
        const match = data.alerts.find(
          (a) =>
            (a.category === 'Storm' && settings.inAppAlerts.thunderstorm) ||
            (a.category === 'Rain' && settings.inAppAlerts.heavyRain) ||
            (a.category === 'Wind' && settings.inAppAlerts.highWind) ||
            (a.category === 'Temperature' && settings.inAppAlerts.extremeHeat)
        );
        if (match) {
          setToast(`${city.name}: ${match.title}`);
        }
      } else if (settings.inAppAlerts.poorAqi && data.airQuality.available && data.airQuality.aqi > 100) {
        setToast(`${city.name}: Air quality index is ${data.airQuality.aqi} (${data.airQuality.level}).`);
      }
    },
    [settings.inAppAlerts]
  );

  useEffect(() => {
    void loadCityWeather(initialCity);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Hydrate saved cities for comparison table when Saved view opens
  useEffect(() => {
    if (activeNav !== 'saved') return;
    let cancelled = false;
    (async () => {
      const missing = savedCities.filter((c) => !cityWeatherMap[c.id]);
      for (const city of missing) {
        const data = await fetchWeatherBundle(city);
        if (!cancelled) {
          setCityWeatherMap((prev) => ({ ...prev, [city.id]: data }));
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [activeNav, savedCities, cityWeatherMap]);

  // Auto dismiss toast
  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 5000);
    return () => window.clearTimeout(t);
  }, [toast]);

  // Keyboard shortcut: "/" opens search
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === '/' && !searchOpen && document.activeElement?.tagName !== 'INPUT') {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [searchOpen]);

  // Re-compute insights with current temperature unit
  const displayBundle = useMemo<WeatherBundle>(() => {
    return {
      ...bundle,
      insights: buildInsights(
        bundle.current,
        bundle.hourly,
        bundle.daily,
        bundle.history,
        settings.tempUnit
      ),
    };
  }, [bundle, settings.tempUnit]);

  const activeTheme = settings.autoWeatherTheme
    ? bundle.current.theme
    : settings.manualTheme;

  const isSaved = savedCities.some((c) => c.id === activeCity.id);

  const toggleSaveCity = () => {
    if (isSaved) {
      setSavedCities((prev) => prev.filter((c) => c.id !== activeCity.id));
    } else {
      setSavedCities((prev) => [activeCity, ...prev]);
    }
  };

  const handleSelectCity = (city: LocationItem) => {
    setActiveNav('overview');
    void loadCityWeather(city);
  };

  const handleAddPreset = (city: LocationItem) => {
    if (!savedCities.some((c) => c.id === city.id)) {
      setSavedCities((prev) => [...prev, city]);
    }
  };

  const handleRemoveCity = (id: string) => {
    setSavedCities((prev) => prev.filter((c) => c.id !== id));
  };

  return (
    <div
      data-weather-theme={activeTheme}
      className={`atmosphere-shell ${settings.reducedMotion ? 'reduced-motion' : ''}`}
    >
      <WeatherAtmosphere
        theme={activeTheme}
        enabled={settings.animationsEnabled && !settings.reducedMotion}
      />

      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[var(--bg-base)]/55 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-6 px-4 py-3.5 sm:px-6 lg:px-8">
          {/* Zone 1: Wordmark */}
          <button
            type="button"
            onClick={() => setActiveNav('overview')}
            className="font-display shrink-0 whitespace-nowrap text-xl font-bold tracking-wider text-[var(--text-primary)]"
          >
            AEROWAVE
          </button>

          {/* Zone 2: Primary nav links */}
          <nav
            className="hidden items-center gap-5 lg:flex"
            aria-label="Primary navigation"
          >
            {NAV_ITEMS.map((item) => {
              const active = activeNav === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveNav(item.id)}
                  className={`relative shrink-0 whitespace-nowrap py-1 text-sm font-medium transition-colors ${
                    active
                      ? 'text-[var(--text-primary)]'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span
                      className="absolute inset-x-0 -bottom-0.5 h-0.5 rounded-full"
                      style={{ background: 'var(--accent)' }}
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single search action + mobile menu trigger */}
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="accent-button inline-flex items-center gap-2 whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-semibold sm:px-4"
            >
              <Search size={14} />
              <span>Search city</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              aria-expanded={mobileMenuOpen}
              className="rounded-xl border border-white/15 p-2 text-[var(--text-primary)] lg:hidden"
            >
              {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>

        {/* Mobile navigation drawer */}
        {mobileMenuOpen && (
          <nav
            className="grid grid-cols-2 gap-1.5 border-t border-white/10 px-4 py-3 lg:hidden"
            aria-label="Mobile navigation"
          >
            {NAV_ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveNav(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`rounded-xl px-3 py-2 text-left text-sm font-medium transition-colors ${
                  activeNav === item.id
                    ? 'bg-[var(--accent)]/20 text-[var(--text-primary)]'
                    : 'text-[var(--text-secondary)] hover:bg-white/5'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>
        )}
      </header>

      {/* Main Content */}
      <main className="relative z-10 mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        {loading ? (
          <div className="space-y-6" aria-busy="true" aria-label="Loading weather data">
            <div className="glass-panel rounded-[2rem] p-8 sm:p-10">
              <div className="skeleton-box mb-4 h-4 w-48 rounded" />
              <div className="skeleton-box mb-6 h-10 w-72 rounded-xl" />
              <div className="skeleton-box h-24 w-44 rounded-2xl" />
            </div>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="glass-panel h-24 rounded-2xl p-4">
                  <div className="skeleton-box h-full w-full rounded-xl" />
                </div>
              ))}
            </div>
          </div>
        ) : (
          <>
            {activeNav === 'overview' && (
              <OverviewView
                bundle={displayBundle}
                tempUnit={settings.tempUnit}
                windUnit={settings.windUnit}
                isSaved={isSaved}
                onToggleSave={toggleSaveCity}
                onOpenShare={() => setShareOpen(true)}
                onNavigateForecast={() => setActiveNav('forecast')}
                animationsEnabled={settings.animationsEnabled && !settings.reducedMotion}
              />
            )}

            {activeNav === 'forecast' && (
              <ForecastView
                bundle={displayBundle}
                tempUnit={settings.tempUnit}
                windUnit={settings.windUnit}
                animationsEnabled={settings.animationsEnabled && !settings.reducedMotion}
              />
            )}

            {activeNav === 'map' && (
              <WeatherMapView
                bundle={displayBundle}
                savedCities={savedCities}
                tempUnit={settings.tempUnit}
                onSelectLocation={handleSelectCity}
              />
            )}

            {activeNav === 'air-quality' && (
              <AirQualityView bundle={displayBundle} />
            )}

            {activeNav === 'alerts' && (
              <AlertsView bundle={displayBundle} settings={settings} />
            )}

            {activeNav === 'saved' && (
              <SavedCitiesView
                savedCities={savedCities}
                cityWeatherMap={cityWeatherMap}
                activeCityId={activeCity.id}
                tempUnit={settings.tempUnit}
                windUnit={settings.windUnit}
                onSelectCity={handleSelectCity}
                onRemoveCity={handleRemoveCity}
                onAddPreset={handleAddPreset}
                presetCities={PRESET_CITIES}
              />
            )}

            {activeNav === 'settings' && (
              <SettingsView
                settings={settings}
                savedCities={savedCities}
                onChange={setSettings}
                onReset={() => setSettings(DEFAULT_SETTINGS)}
              />
            )}
          </>
        )}
      </main>

      {/* Quiet Footer */}
      <footer className="relative z-10 mt-10 border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-5 text-xs text-[var(--text-muted)] sm:px-6 lg:px-8">
          <span>
            AEROWAVE · CODTECH IT Solutions Java Development Internship (Intern ID: CIS908)
          </span>
          <span>Weather data powered by Open-Meteo · Theme: {activeTheme}</span>
        </div>
      </footer>

      {/* In-app alert toast notification */}
      {toast && (
        <div
          className="glass-panel view-enter fixed bottom-5 right-5 z-40 flex max-w-sm items-center gap-3 rounded-2xl border-[var(--accent)]/40 px-4 py-3 text-sm text-[var(--text-primary)]"
          role="status"
        >
          <Bell size={16} className="shrink-0 text-[var(--accent)]" />
          <span className="flex-1">{toast}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Dismiss notification"
            className="text-[var(--text-muted)] hover:text-white"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {searchOpen && (
        <SearchOverlay
          onSelect={handleSelectCity}
          onClose={() => setSearchOpen(false)}
        />
      )}

      {shareOpen && (
        <ShareModal
          bundle={displayBundle}
          tempUnit={settings.tempUnit}
          windUnit={settings.windUnit}
          onClose={() => setShareOpen(false)}
        />
      )}
    </div>
  );
}
