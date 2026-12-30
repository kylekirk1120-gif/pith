// Everything the app remembers, saved on this device only.
const KEY = 'pith.v1';
const EMPTY = { topicsOff: [], read: {}, kept: {}, set: null }; // read and kept hold idea id -> time

export const state = { ...structuredClone(EMPTY), ...JSON.parse(localStorage.getItem(KEY) ?? '{}') };
export const save = () => localStorage.setItem(KEY, JSON.stringify(state));
