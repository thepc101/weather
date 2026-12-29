import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DailyCard } from './components/DailyCard';
import { ForecastFooter } from './components/ForecastFooter';
import { Hero } from './components/Hero';
import { HourlyCard } from './components/HourlyCard';
import { MetricCards } from './components/MetricCards';
import { SearchModal } from './components/SearchModal';
import { SettingsModal } from './components/SettingsModal';
import { Sidebar } from './components/Sidebar';
import { Toast, type ToastData } from './components/Toast';
import { TopBar } from './components/TopBar';
import { WeatherBackground } from './components/WeatherBackground';
import { Icon } from './components/icons';
import { useGeolocation } from './hooks/useGeolocation';
import { useLocationSummaries } from './hooks/useLocationSummaries';
import { useRadarFrames } from './hooks/useRadarFrames';
import { useWeather } from './hooks/useWeather';
import { loadPersistedState, savePersistedState } from './lib/storage';
import { themeFor } from './lib/weatherCodes';
import type { DetailKind, MapLayer, SavedLocation, UnitSettings } from './types/weather';

type ModalState =
  | { type: 'search' }
  | { type: 'settings' }
  | { type: 'detail'; detail: DetailKind }
  | { type: 'map'; layer: MapLayer }
  | null;

const MapPreviewCard = lazy(() =>
  import('./components/MapPreviewCard').then((module) => ({ default: module.MapPreviewCard })),
);
const DetailModal = lazy(() =>
  import('./components/DetailModal').then((module) => ({ default: module.DetailModal })),
);
const MapModal = lazy(() =>
  import('./components/MapModal').then((module) => ({ default: module.MapModal })),
);

function MapPreviewSkeleton() {
  return (
    <div className="glass-card map-card map-card--skeleton" aria-hidden="true">
      <div className="map-card__head">
        <span className="skeleton map-card__skeleton-label" />
      </div>
      <div className="skeleton map-card__skeleton-map" />
    </div>
  );
}

function sameCoordinates(a: SavedLocation, b: SavedLocation): boolean {
  return Math.abs(a.latitude - b.latitude) < 0.02 && Math.abs(a.longitude - b.longitude) < 0.02;
}

function ForecastSkeleton() {
  return (
    <div className="forecast-skeleton" aria-busy="true" aria-label="Loading forecast">
      <div className="forecast-skeleton__hero">
        <div className="skeleton forecast-skeleton__city" />
        <div className="skeleton forecast-skeleton__temp" />
        <div className="skeleton forecast-skeleton__line" />
        <div className="skeleton forecast-skeleton__line forecast-skeleton__line--short" />
      </div>
      <div className="glass-card forecast-skeleton__card">
        <div className="skeleton forecast-skeleton__label" />
        <div className="forecast-skeleton__hours">
          {Array.from({ length: 6 }, (_, index) => (
            <div key={index} className="forecast-skeleton__hour">
              <div className="skeleton forecast-skeleton__hour-label" />
              <div className="skeleton forecast-skeleton__hour-icon" />
              <div className="skeleton forecast-skeleton__hour-value" />
            </div>
          ))}
        </div>
      </div>
      <div className="glass-card forecast-skeleton__card">
        {Array.from({ length: 4 }, (_, index) => (
          <div key={index} className="forecast-skeleton__row">
            <div className="skeleton forecast-skeleton__row-day" />
            <div className="skeleton forecast-skeleton__row-icon" />
            <div className="skeleton forecast-skeleton__row-bar" />
            <div className="skeleton forecast-skeleton__row-high" />
          </div>
        ))}
      </div>
    </div>
  );
}

function ErrorState({
  message,
  onRetry,
  onSearch,
}: {
  message: string;
  onRetry: () => void;
  onSearch: () => void;
}) {
  return (
    <div className="error-state glass-card screen-enter" role="alert">
      <span className="error-state__icon">
        <Icon name="cloud" size={42} strokeWidth={1.5} />
      </span>
      <h2>Unable to load weather</h2>
      <p>{message}</p>
      <div className="error-state__actions">
        <button type="button" className="pill-button pill-button--solid" onClick={onRetry}>
          Try Again
        </button>
        <button type="button" className="pill-button" onClick={onSearch}>
          Search for a City
        </button>
      </div>
    </div>
  );
}

export default function App() {
  const [initial] = useState(() => loadPersistedState());
  const [locations, setLocations] = useState<SavedLocation[]>(initial.locations);
  const [selectedId, setSelectedId] = useState(initial.selectedId);
  const [settings, setSettings] = useState<UnitSettings>(initial.settings);
  const [modal, setModal] = useState<ModalState>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [toast, setToast] = useState<ToastData | null>(null);
  const toastId = useRef(0);
  const mainRef = useRef<HTMLElement>(null);

  const selectedLocation = useMemo(
    () => locations.find((location) => location.id === selectedId) ?? locations[0],
    [locations, selectedId],
  );

  const { data, loading, error, refreshing, refresh } = useWeather(selectedLocation);
  const summaries = useLocationSummaries(locations);
  const { radar, loading: radarLoading, error: radarError } = useRadarFrames();

  const showToast = useCallback((message: string, tone: ToastData['tone'] = 'info') => {
    toastId.current += 1;
    setToast({ id: toastId.current, message, tone });
  }, []);
  const dismissToast = useCallback(() => setToast(null), []);

  const handleLocationFound = useCallback((location: SavedLocation) => {
    setLocations((previous) => {
      const exists = previous.some((item) => item.id === 'my-location');
      if (exists) {
        return previous.map((item) => (item.id === 'my-location' ? { ...item, ...location } : item));
      }
      return [location, ...previous];
    });
    setSelectedId('my-location');
    setSidebarOpen(false);
    setEditMode(false);
    setModal((current) => (current?.type === 'search' ? null : current));
  }, []);
  const handleGeoError = useCallback(
    (message: string) =>
      showToast(
        message.startsWith('Location access is off')
          ? 'Location access is off — showing your saved cities instead.'
          : message,
        'error',
      ),
    [showToast],
  );
  const { locate } = useGeolocation({ onFound: handleLocationFound, onError: handleGeoError });

  // Ask for the visitor's location automatically on first load.
  const autoLocateRef = useRef(false);
  useEffect(() => {
    if (autoLocateRef.current) return;
    autoLocateRef.current = true;
    locate();
  }, [locate]);

  // Persist saved cities, selection and units.
  useEffect(() => {
    savePersistedState({ locations, selectedId, settings });
  }, [locations, selectedId, settings]);

  // Reset the scroll position when switching cities.
  useEffect(() => {
    mainRef.current?.scrollTo({ top: 0 });
  }, [selectedLocation.id]);

  // Surface background refresh failures without hiding the stale forecast.
  const lastErrorRef = useRef<string | null>(null);
  useEffect(() => {
    if (error && data && error !== lastErrorRef.current) {
      showToast(error, 'error');
      lastErrorRef.current = error;
    }
    if (!error) lastErrorRef.current = null;
  }, [error, data, showToast]);

  const openSearch = useCallback(() => {
    setSidebarOpen(false);
    setModal({ type: 'search' });
  }, []);

  // Keyboard shortcuts: "/" or Cmd/Ctrl+K opens search when no dialog is open.
  useEffect(() => {
    if (modal) return undefined;
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target?.isContentEditable === true;
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        openSearch();
      } else if (event.key === '/' && !typing && !event.metaKey && !event.ctrlKey && !event.altKey) {
        event.preventDefault();
        openSearch();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [modal, openSearch]);

  const handleSelect = useCallback((id: string) => {
    setSelectedId(id);
    setSidebarOpen(false);
    setEditMode(false);
  }, []);

  const handleSearchSelect = useCallback(
    (location: SavedLocation) => {
      const existing = locations.find(
        (item) => item.id === location.id || (!item.isCurrentLocation && !location.isCurrentLocation && sameCoordinates(item, location)),
      );
      if (existing) {
        setSelectedId(existing.id);
      } else {
        setLocations((previous) => [...previous, location]);
        setSelectedId(location.id);
      }
      setModal(null);
      setSidebarOpen(false);
      setEditMode(false);
    },
    [locations],
  );

  const handleRemove = useCallback(
    (id: string) => {
      if (locations.length <= 1) return;
      const index = locations.findIndex((location) => location.id === id);
      if (index < 0) return;
      const next = locations.filter((location) => location.id !== id);
      setLocations(next);
      if (id === selectedId) {
        const fallback = next[Math.min(index, next.length - 1)] ?? next[0];
        setSelectedId(fallback.id);
      }
    },
    [locations, selectedId],
  );

  const handleReorder = useCallback((dragId: string, targetId: string) => {
    setLocations((previous) => {
      const from = previous.findIndex((location) => location.id === dragId);
      const to = previous.findIndex((location) => location.id === targetId);
      if (from < 0 || to < 0 || from === to) return previous;
      const next = [...previous];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      return next;
    });
  }, []);

  const handleToggleEdit = useCallback(() => setEditMode((value) => !value), []);
  const handleSidebarClose = useCallback(() => {
    setSidebarOpen(false);
    setEditMode(false);
  }, []);

  const openDetail = useCallback((detail: DetailKind) => {
    setModal({ type: 'detail', detail });
  }, []);
  const openMap = useCallback((layer: MapLayer = 'precipitation') => {
    setModal({ type: 'map', layer });
  }, []);

  const theme = data ? themeFor(data.current.weatherCode, data.current.isDay) : 'clear-night';
  const conditionFamily = theme.split('-')[0];
  const isDay = theme.endsWith('-day');

  return (
    <div className="app" data-day={isDay} data-condition={conditionFamily} data-sky={theme}>
      <WeatherBackground theme={theme} />

      <Sidebar
        locations={locations}
        selectedId={selectedLocation.id}
        summaries={summaries}
        settings={settings}
        open={sidebarOpen}
        editMode={editMode}
        onSelect={handleSelect}
        onOpenSearch={openSearch}
        onOpenSettings={() => setModal({ type: 'settings' })}
        onToggleEdit={handleToggleEdit}
        onRemove={handleRemove}
        onReorder={handleReorder}
        onClose={handleSidebarClose}
      />

      <main className="app-main" ref={mainRef}>
        <TopBar onOpenSidebar={() => setSidebarOpen(true)} onOpenSearch={openSearch} />
        <div className="app-content">
          {loading && !data ? (
            <ForecastSkeleton />
          ) : error && !data ? (
            <ErrorState message={error} onRetry={refresh} onSearch={openSearch} />
          ) : data ? (
            <div
              className="forecast-column screen-enter"
              key={`${data.location.id}-${data.location.latitude.toFixed(2)}-${data.location.longitude.toFixed(2)}`}
            >
              <Hero data={data} settings={settings} />
              <div className="forecast-stack">
                <HourlyCard
                  data={data}
                  settings={settings}
                  onOpenConditions={() => openDetail('conditions')}
                />
                <DailyCard data={data} settings={settings} />
                <Suspense fallback={<MapPreviewSkeleton />}>
                  <MapPreviewCard
                    data={data}
                    settings={settings}
                    radar={radar}
                    radarLoading={radarLoading}
                    radarError={radarError}
                    onOpenMap={openMap}
                  />
                </Suspense>
                <MetricCards data={data} settings={settings} onOpenDetail={openDetail} />
              </div>
              <ForecastFooter
                data={data}
                settings={settings}
                refreshing={refreshing}
                refreshError={error}
                onRefresh={refresh}
              />
            </div>
          ) : null}
        </div>
      </main>

      {modal?.type === 'search' && (
        <SearchModal
          saved={locations}
          onSelect={handleSearchSelect}
          onClose={() => setModal(null)}
        />
      )}
      {modal?.type === 'settings' && (
        <SettingsModal
          settings={settings}
          onChange={setSettings}
          onClose={() => setModal(null)}
        />
      )}
      <Suspense fallback={null}>
        {modal?.type === 'detail' && data && (
          <DetailModal
            data={data}
            settings={settings}
            kind={modal.detail}
            onClose={() => setModal(null)}
            onOpenMap={openMap}
          />
        )}
        {modal?.type === 'map' && data && (
          <MapModal
            data={data}
            settings={settings}
            radar={radar}
            radarLoading={radarLoading}
            radarError={radarError}
            initialLayer={modal.layer}
            onClose={() => setModal(null)}
          />
        )}
      </Suspense>
      <Toast toast={toast} onDismiss={dismissToast} />
    </div>
  );
}
