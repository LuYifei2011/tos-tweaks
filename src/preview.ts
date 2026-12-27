import { start } from './main';

if (location.search === '?patched') {
  const stop = start();
  if (import.meta.hot) {
    import.meta.hot.accept();
    import.meta.hot.dispose(stop);
  }
}
