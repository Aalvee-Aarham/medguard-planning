const listeners = new Set<() => void>();

export function onDevPanelToggle(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export function openDevPanel() {
  listeners.forEach((fn) => fn());
}
