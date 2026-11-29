// Lets the sidebar's Dev button open the Dev panel without sharing state. Dev builds only.
const EVENT = 'mg-dev-toggle';

export const openDevPanel = () => window.dispatchEvent(new Event(EVENT));

export function onDevPanelToggle(fn: () => void) {
  window.addEventListener(EVENT, fn);
  return () => window.removeEventListener(EVENT, fn);
}
