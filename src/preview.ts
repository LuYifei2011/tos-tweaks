import { startSettings } from './settings';
import { start } from './main';

if (location.search === '?patched') {
  const stop = location.pathname.endsWith('/settings.html') ? startSettings(true) : start();
  if (import.meta.hot) {
    import.meta.hot.accept();
    import.meta.hot.dispose(stop);
  }
}
