// Minimal history router helpers shared by the round index and directions.
// Directions switch surfaces by internal state; the ?s= query param selects
// the initial surface so gate screenshots can deep-link a surface.

export function go(path: string) {
  window.history.pushState({}, '', path);
  window.dispatchEvent(new PopStateEvent('popstate'));
}

export function initialSurface(valid: string[], fallback: string): string {
  const s = new URLSearchParams(window.location.search).get('s');
  return s && valid.includes(s) ? s : fallback;
}

export function initialParam(key: string): string | null {
  return new URLSearchParams(window.location.search).get(key);
}
