import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { AlertCircle, Layers, MapPin, RotateCcw } from 'lucide-react';
import type { LocationItem, TempUnit, WeatherBundle } from '../types/weather';
import { formatTemp } from '../utils/weatherUtils';

interface WeatherMapViewProps {
  bundle: WeatherBundle;
  savedCities: LocationItem[];
  tempUnit: TempUnit;
  onSelectLocation: (loc: LocationItem) => void;
}

type BasemapMode = 'dark' | 'street' | 'radar';

const OSM_TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const OSM_ATTRIBUTION = '&copy; OpenStreetMap contributors';

export function WeatherMapView({
  bundle,
  savedCities,
  tempUnit,
  onSelectLocation,
}: WeatherMapViewProps) {
  const mapElRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileRef = useRef<L.TileLayer | null>(null);
  const markerGroupRef = useRef<L.LayerGroup | null>(null);
  const pinMarkerRef = useRef<L.CircleMarker | null>(null);

  const [layer, setLayer] = useState<BasemapMode>('street');
  const [pickedCoords, setPickedCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [tileErrorCount, setTileErrorCount] = useState(0);
  const [reloadTick, setReloadTick] = useState(0);

  // Mount Leaflet map once with standard OpenStreetMap tiles (no API key required)
  useEffect(() => {
    if (!mapElRef.current || mapRef.current) return;

    const map = L.map(mapElRef.current, {
      center: [bundle.location.latitude, bundle.location.longitude],
      zoom: 6,
      zoomControl: true,
    });

    const tile = L.tileLayer(OSM_TILE_URL, {
      attribution: OSM_ATTRIBUTION,
      maxZoom: 19,
      crossOrigin: true,
    });

    tile.on('tileerror', () => {
      setTileErrorCount((c) => c + 1);
    });

    tile.on('tileload', () => {
      setTileErrorCount(0);
    });

    tile.addTo(map);

    const group = L.layerGroup().addTo(map);

    map.on('click', (e: L.LeafletMouseEvent) => {
      const { lat, lng } = e.latlng;
      setPickedCoords({ lat, lng });

      if (pinMarkerRef.current) {
        pinMarkerRef.current.remove();
      }
      pinMarkerRef.current = L.circleMarker([lat, lng], {
        radius: 8,
        color: '#ffffff',
        weight: 2,
        fillColor: '#38bdf8',
        fillOpacity: 0.9,
      })
        .addTo(map)
        .bindPopup(
          `<strong>Selected Point</strong><br/>` +
            `Lat: ${lat.toFixed(4)}°<br/>` +
            `Lng: ${lng.toFixed(4)}°`
        )
        .openPopup();
    });

    mapRef.current = map;
    tileRef.current = tile;
    markerGroupRef.current = group;

    // Ensure responsive layout calculates container dimensions properly
    const resizeTimer = window.setTimeout(() => {
      map.invalidateSize();
    }, 150);

    return () => {
      window.clearTimeout(resizeTimer);
      map.remove();
      mapRef.current = null;
      tileRef.current = null;
      markerGroupRef.current = null;
      pinMarkerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Retry loading OSM tiles when requested
  useEffect(() => {
    if (reloadTick === 0 || !mapRef.current || !tileRef.current) return;
    setTileErrorCount(0);
    tileRef.current.redraw();
  }, [reloadTick]);

  // Update markers and center on active location change
  useEffect(() => {
    const map = mapRef.current;
    const group = markerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();

    const makeMarkerIcon = (isCurrent: boolean, label: string) =>
      L.divIcon({
        className: '',
        html: `<div style="
          display:inline-flex;align-items:center;gap:6px;
          padding:5px 10px;border-radius:999px;
          background:${isCurrent ? 'rgba(56,189,248,0.95)' : 'rgba(15,23,42,0.88)'};
          color:${isCurrent ? '#06101d' : '#f1f5f9'};
          border:1px solid ${isCurrent ? '#e0f2fe' : 'rgba(148,210,255,0.4)'};
          font-size:12px;font-weight:600;white-space:nowrap;
          box-shadow:0 8px 20px rgba(0,0,0,0.45);
        ">${label}</div>`,
        iconSize: [0, 0],
        iconAnchor: [42, 16],
      });

    const activeMarker = L.marker(
      [bundle.location.latitude, bundle.location.longitude],
      {
        icon: makeMarkerIcon(
          true,
          `${bundle.location.name} ${formatTemp(bundle.current.temperatureC, tempUnit, false)}`
        ),
      }
    ).addTo(group);

    activeMarker.bindPopup(
      `<strong>${bundle.location.name}, ${bundle.location.country}</strong><br/>` +
        `${bundle.current.condition} · ${formatTemp(bundle.current.temperatureC, tempUnit)}<br/>` +
        `Humidity ${Math.round(bundle.current.humidity)}%<br/>` +
        `Lat ${bundle.location.latitude.toFixed(3)}°, Lng ${bundle.location.longitude.toFixed(3)}°`
    );

    for (const city of savedCities) {
      if (city.id === bundle.location.id) continue;
      const m = L.marker([city.latitude, city.longitude], {
        icon: makeMarkerIcon(false, city.name),
      }).addTo(group);
      m.on('click', () => onSelectLocation(city));
    }

    map.setView([bundle.location.latitude, bundle.location.longitude], 5, {
      animate: true,
    });
  }, [bundle, savedCities, tempUnit, onSelectLocation]);

  return (
    <div className="view-enter space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-[var(--text-primary)] sm:text-3xl">
            Interactive Weather Map
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Powered by OpenStreetMap · Click any marker or tap the map to inspect coordinates
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-xl border border-white/10 bg-black/25 p-1">
          {(
            [
              { id: 'street', label: 'Standard map' },
              { id: 'dark', label: 'Dark terrain' },
              { id: 'radar', label: 'Radar (N/A)' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setLayer(item.id)}
              className={`whitespace-nowrap shrink-0 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                layer === item.id
                  ? 'bg-[var(--accent)] text-slate-950'
                  : 'text-[var(--text-secondary)] hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {layer === 'radar' && (
        <div className="glass-panel flex items-start gap-3 rounded-2xl border-amber-400/35 bg-amber-500/10 px-4 py-3 text-sm text-amber-100">
          <Layers size={18} className="mt-0.5 shrink-0" />
          <p>
            <strong>Live Doppler radar layer is unavailable:</strong> Open-Meteo does not provide raster radar tiles. AEROWAVE never displays fabricated radar overlays; station markers and OpenStreetMap cartography below are real.
          </p>
        </div>
      )}

      {tileErrorCount >= 3 && (
        <div
          className="glass-panel flex flex-wrap items-center justify-between gap-3 rounded-2xl border-amber-400/35 bg-amber-500/10 px-4 py-3 text-sm text-amber-100"
          role="status"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle size={18} className="mt-0.5 shrink-0" />
            <p>
              Some OpenStreetMap tiles failed to load right now. Check your connection or retry — markers and coordinate selection remain interactive.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setReloadTick((t) => t + 1)}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-amber-300/40 bg-amber-400/15 px-3 py-1.5 text-xs font-medium text-amber-100 hover:bg-amber-400/25"
          >
            <RotateCcw size={13} />
            Retry tiles
          </button>
        </div>
      )}

      <div className="glass-panel overflow-hidden rounded-3xl p-2">
        <div
          ref={mapElRef}
          className={`h-[360px] w-full rounded-2xl sm:h-[460px] lg:h-[520px] ${
            layer === 'dark' ? 'aw-map-dark' : ''
          }`}
          data-testid="aerowave-map"
        />
      </div>

      {pickedCoords && (
        <div className="glass-panel flex flex-wrap items-center justify-between gap-3 rounded-2xl px-5 py-3.5 text-sm">
          <div className="flex items-center gap-2 text-[var(--text-secondary)]">
            <MapPin size={16} className="text-[var(--accent)]" />
            <span>
              Selected coordinates:{' '}
              <strong className="font-mono-num text-[var(--text-primary)]">
                {pickedCoords.lat.toFixed(4)}°, {pickedCoords.lng.toFixed(4)}°
              </strong>
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              onSelectLocation({
                id: `pin-${pickedCoords.lat.toFixed(2)}-${pickedCoords.lng.toFixed(2)}`,
                name: `Pinned ${pickedCoords.lat.toFixed(2)}°, ${pickedCoords.lng.toFixed(2)}°`,
                country: 'Map Selection',
                latitude: pickedCoords.lat,
                longitude: pickedCoords.lng,
                timezone: 'auto',
              });
              setPickedCoords(null);
            }}
            className="accent-button rounded-xl px-4 py-2 text-xs font-semibold"
          >
            Load weather here
          </button>
        </div>
      )}

      {/* Quick switch chips for saved cities */}
      <div className="glass-panel rounded-3xl p-5">
        <h2 className="mb-3 font-display text-base font-semibold text-[var(--text-primary)]">
          Quick-Jump Markers
        </h2>
        <div className="flex flex-wrap gap-2">
          {savedCities.map((city) => (
            <button
              key={city.id}
              type="button"
              onClick={() => onSelectLocation(city)}
              className={`rounded-xl border px-3.5 py-2 text-xs font-medium transition-colors ${
                city.id === bundle.location.id
                  ? 'border-[var(--accent)] bg-[var(--accent)]/15 text-[var(--text-primary)]'
                  : 'border-white/10 bg-white/5 text-[var(--text-secondary)] hover:bg-white/10 hover:text-white'
              }`}
            >
              {city.name}, {city.country}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
