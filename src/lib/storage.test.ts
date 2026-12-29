import { describe, expect, it } from 'vitest';
import { DEFAULT_LOCATIONS, DEFAULT_SETTINGS } from '../data/defaults';
import { STORAGE_KEY, loadPersistedState, savePersistedState } from './storage';

describe('persisted state', () => {
  it('returns defaults when storage is empty', () => {
    const state = loadPersistedState();
    expect(state.locations).toEqual(DEFAULT_LOCATIONS);
    expect(state.settings).toEqual(DEFAULT_SETTINGS);
    expect(state.selectedId).toBe(DEFAULT_LOCATIONS[0].id);
  });

  it('recovers from corrupt JSON', () => {
    localStorage.setItem(STORAGE_KEY, '{not-json');
    const state = loadPersistedState();
    expect(state.locations).toEqual(DEFAULT_LOCATIONS);
    expect(state.selectedId).toBe(DEFAULT_LOCATIONS[0].id);
  });

  it('repairs invalid locations, selection and settings', () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        locations: [
          { id: 'ok', name: 'Paris', latitude: 48.85, longitude: 2.35 },
          { id: 'bad', name: 'Nowhere', latitude: 'nope', longitude: 4 },
        ],
        selectedId: 'missing',
        settings: { temperature: 'kelvin', wind: 'kn', precipitation: 'mm' },
      }),
    );
    const state = loadPersistedState();
    expect(state.locations).toHaveLength(1);
    expect(state.locations[0].name).toBe('Paris');
    expect(state.selectedId).toBe('ok');
    expect(state.settings).toEqual({
      ...DEFAULT_SETTINGS,
      wind: 'kn',
      precipitation: 'mm',
    });
  });

  it('falls back to default locations when the saved list is empty', () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ locations: [], selectedId: 'x', settings: {} }));
    const state = loadPersistedState();
    expect(state.locations).toEqual(DEFAULT_LOCATIONS);
    expect(state.selectedId).toBe(DEFAULT_LOCATIONS[0].id);
  });

  it('round-trips valid state and survives quota failures', () => {
    const state = {
      locations: [{ id: 'paris', name: 'Paris', latitude: 48.85, longitude: 2.35, country: 'France' }],
      selectedId: 'paris',
      settings: { ...DEFAULT_SETTINGS, temperature: 'c' as const, timeFormat: '24h' as const },
    };
    savePersistedState(state);
    expect(loadPersistedState()).toEqual(state);

    const broken = {
      getItem: () => null,
      setItem: () => {
        throw new Error('quota');
      },
      removeItem: () => {},
      clear: () => {},
      key: () => null,
      length: 0,
    } as Storage;
    expect(() => savePersistedState(state, broken)).not.toThrow();
  });
});
