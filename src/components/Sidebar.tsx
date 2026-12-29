import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import type { SummaryState } from '../hooks/useLocationSummaries';
import { formatLocalNow, formatTime } from '../lib/time';
import { formatTemp } from '../lib/units';
import { themeFor, weatherKind, weatherLabel } from '../lib/weatherCodes';
import type { SavedLocation, UnitSettings } from '../types/weather';
import { Icon } from './icons';
import { WeatherIcon } from './WeatherIcon';

interface SidebarProps {
  locations: SavedLocation[];
  selectedId: string;
  summaries: Record<string, SummaryState>;
  settings: UnitSettings;
  open: boolean;
  editMode: boolean;
  onSelect: (id: string) => void;
  onOpenSearch: () => void;
  onOpenSettings: () => void;
  onToggleEdit: () => void;
  onRemove: (id: string) => void;
  onReorder: (dragId: string, targetId: string) => void;
  onClose: () => void;
}

interface LocationTileProps {
  location: SavedLocation;
  summaryState?: SummaryState;
  selected: boolean;
  editMode: boolean;
  settings: UnitSettings;
  total: number;
  previousId?: string;
  nextId?: string;
  onSelect: () => void;
  onRemove: () => void;
  onReorder: (dragId: string, targetId: string) => void;
}

function LocationTile({
  location,
  summaryState,
  selected,
  editMode,
  settings,
  total,
  previousId,
  nextId,
  onSelect,
  onRemove,
  onReorder,
}: LocationTileProps) {
  const summary = summaryState?.summary;
  const theme = summary ? themeFor(summary.weatherCode, summary.isDay) : 'clear-night';
  const timeFormat = settings.timeFormat;
  const localTime = summary
    ? formatTime(summary.time, timeFormat, true)
    : location.timezone
      ? formatLocalNow(location.timezone, timeFormat)
      : '';
  const [dragging, setDragging] = useState(false);
  const dragCleanupRef = useRef<(() => void) | null>(null);

  useEffect(
    () => () => {
      dragCleanupRef.current?.();
    },
    [],
  );

  const temperature = summary ? formatTemp(summary.temperature, settings.temperature) : null;
  const condition = summary ? weatherLabel(summary.weatherCode) : null;
  const label = summary
    ? `${location.name}, ${temperature}, ${condition}`
    : `${location.name}, loading forecast`;

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!editMode) return;
    const target = event.target as HTMLElement;
    if (target.closest('.location-tile__remove')) return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    const tile = event.currentTarget.querySelector<HTMLElement>('.location-tile');
    if (!tile) return;

    const rect = tile.getBoundingClientRect();
    const state = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      offsetX: event.clientX - rect.left,
      offsetY: event.clientY - rect.top,
      width: rect.width,
      height: rect.height,
      active: false,
      ghost: null as HTMLElement | null,
    };
    dragCleanupRef.current?.();

    const onMove = (moveEvent: PointerEvent) => {
      if (moveEvent.pointerId !== state.pointerId) return;
      if (!state.active) {
        if (Math.hypot(moveEvent.clientX - state.startX, moveEvent.clientY - state.startY) < 6) {
          return;
        }
        state.active = true;
        setDragging(true);
        const ghost = tile.cloneNode(true) as HTMLElement;
        ghost.classList.add('location-tile-ghost');
        ghost.style.width = `${state.width}px`;
        ghost.style.height = `${state.height}px`;
        ghost.style.transform = `translate3d(${rect.left}px, ${rect.top}px, 0)`;
        document.body.appendChild(ghost);
        state.ghost = ghost;
      }
      moveEvent.preventDefault();
      if (state.ghost) {
        state.ghost.style.transform = `translate3d(${moveEvent.clientX - state.offsetX}px, ${moveEvent.clientY - state.offsetY}px, 0) scale(1.035) rotate(0.5deg)`;
      }
    };

    const cleanup = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      state.ghost?.remove();
      state.ghost = null;
      dragCleanupRef.current = null;
      setDragging(false);
    };

    const onUp = (upEvent: PointerEvent) => {
      if (upEvent.pointerId !== state.pointerId) return;
      if (state.active) {
        let overId: string | undefined;
        for (const element of document.elementsFromPoint(upEvent.clientX, upEvent.clientY)) {
          const wrap = (element as HTMLElement).closest?.('[data-location-id]') as HTMLElement | null;
          const id = wrap?.dataset.locationId;
          if (id && id !== location.id) {
            overId = id;
            break;
          }
        }
        if (overId) onReorder(location.id, overId);
      }
      cleanup();
    };

    dragCleanupRef.current = cleanup;
    window.addEventListener('pointermove', onMove, { passive: false });
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (!editMode) return;
    if (event.key === 'ArrowUp' && previousId) {
      event.preventDefault();
      onReorder(location.id, previousId);
    } else if (event.key === 'ArrowDown' && nextId) {
      event.preventDefault();
      onReorder(location.id, nextId);
    }
  };

  return (
    <div
      className={`location-tile-wrap${editMode ? ' is-editing' : ''}${dragging ? ' is-dragging' : ''}`}
      data-location-id={location.id}
      onPointerDown={handlePointerDown}
      onKeyDown={handleKeyDown}
      tabIndex={editMode ? 0 : -1}
      role={editMode ? 'group' : undefined}
      aria-label={
        editMode
          ? `${location.name}. Drag to reorder, or press Arrow Up or Arrow Down.`
          : undefined
      }
    >
      {editMode && (
        <button
          type="button"
          className="location-tile__remove"
          onClick={onRemove}
          disabled={total <= 1}
          aria-label={`Remove ${location.name}`}
          title={total <= 1 ? 'Keep at least one location' : `Remove ${location.name}`}
        >
          <Icon name="minus" size={14} strokeWidth={2.6} />
        </button>
      )}
      <button
        type="button"
        className={`location-tile sky-tile--${theme}${selected ? ' is-selected' : ''}`}
        onClick={() => {
          if (!editMode) onSelect();
        }}
        aria-current={selected ? 'true' : undefined}
        aria-label={label}
        tabIndex={editMode ? -1 : 0}
      >
        <span className="location-tile__top">
          <span className="location-tile__name">
            {location.isCurrentLocation && <Icon name="location" size={11} />}
            <span>{location.name}</span>
          </span>
          {summary ? (
            <span className="location-tile__temp">{temperature}</span>
          ) : summaryState?.error ? (
            <span className="location-tile__temp location-tile__temp--error">—</span>
          ) : (
            <span className="skeleton location-tile__temp-skeleton" aria-hidden="true" />
          )}
        </span>
        <span className="location-tile__bottom">
          <span className="location-tile__meta">
            <span className="location-tile__time">{localTime || '\u00a0'}</span>
            <span className="location-tile__condition">
              {summary ? condition : summaryState?.error ? 'Unavailable' : 'Updating…'}
            </span>
          </span>
          <span className="location-tile__icon" aria-hidden="true">
            {summary ? (
              <WeatherIcon kind={weatherKind(summary.weatherCode, summary.isDay)} size={42} />
            ) : (
              <span className="skeleton location-tile__icon-skeleton" />
            )}
          </span>
        </span>
      </button>
      {editMode && (
        <span className="location-tile__drag-handle" aria-hidden="true">
          <Icon name="grip" size={17} />
        </span>
      )}
    </div>
  );
}

export function Sidebar({
  locations,
  selectedId,
  summaries,
  settings,
  open,
  editMode,
  onSelect,
  onOpenSearch,
  onOpenSettings,
  onToggleEdit,
  onRemove,
  onReorder,
  onClose,
}: SidebarProps) {
  return (
    <>
      <div
        className={`sidebar-scrim${open ? ' is-open' : ''}`}
        aria-hidden="true"
        onClick={onClose}
      />
      <aside className={`sidebar${open ? ' is-open' : ''}`} aria-label="Saved locations">
        <div className="sidebar__header">
          <div className="sidebar__title-row">
            <h1 className="brand">Weather</h1>
            <button
              type="button"
              className="icon-button icon-button--plain icon-button--sm sidebar__close"
              onClick={onClose}
              aria-label="Close locations"
            >
              <Icon name="xmark" size={18} />
            </button>
          </div>
          <button type="button" className="sidebar__search" onClick={onOpenSearch}>
            <Icon name="search" size={17} strokeWidth={1.9} />
            <span>Search for a city or airport</span>
          </button>
        </div>

        <div className="sidebar__section-head">
          <span>{editMode ? 'Edit Locations' : 'Locations'}</span>
        </div>

        <div className={`sidebar__list no-scrollbar${editMode ? ' is-editing' : ''}`}>
          {locations.map((location, index) => (
            <LocationTile
              key={location.id}
              location={location}
              summaryState={summaries[location.id]}
              selected={location.id === selectedId}
              editMode={editMode}
              settings={settings}
              total={locations.length}
              previousId={locations[index - 1]?.id}
              nextId={locations[index + 1]?.id}
              onSelect={() => onSelect(location.id)}
              onRemove={() => onRemove(location.id)}
              onReorder={onReorder}
            />
          ))}
          {editMode && (
            <p className="sidebar__edit-hint">
              {locations.length <= 1
                ? 'Add another city to reorder or remove locations.'
                : 'Drag tiles to reorder them. Tap the red minus to remove a city.'}
            </p>
          )}
        </div>

        <div className="sidebar__footer">
          <button type="button" className="sidebar__footer-button" onClick={onOpenSettings}>
            <Icon name="gear" size={17} />
            <span>Settings</span>
            <span className="sidebar__unit-badge">°{settings.temperature === 'f' ? 'F' : 'C'}</span>
          </button>
          <button
            type="button"
            className={`sidebar__footer-button sidebar__footer-button--compact${editMode ? ' is-active' : ''}`}
            onClick={onToggleEdit}
            aria-pressed={editMode}
          >
            <Icon name={editMode ? 'check' : 'list'} size={17} />
            <span>{editMode ? 'Done' : 'Edit'}</span>
          </button>
        </div>
      </aside>
    </>
  );
}
