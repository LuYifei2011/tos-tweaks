import { visible } from '../desktop';
import { activeLauncher, launcherFor, launcherSelector, searchSelector, tiles } from '../launcher';
import type { Patch } from '../patch';

export const appLauncherSearch: Patch = {
  id: 'app-launcher-search',
  title: '直接键入搜索',
  description: '打开所有应用后直接打字，使用原有搜索框。结果唯一且与输入匹配时，按回车打开。',
  category: '所有应用',
  developedOn: '7.0.1720',
  preview: 'app-launcher-swipe',
  start() {
    const changed = new WeakMap<HTMLInputElement, number>();
    let frame = 0;
    function onDockClick(event: MouseEvent) {
      if (!(event.target instanceof Element)) return;
      const dock = event.target.closest('#v-step-allApp');
      if (!dock) return;
      cancelAnimationFrame(frame);
      if ([...document.querySelectorAll(launcherSelector)].some(visible)) return;
      // An IME needs a real editing target before the first composition event.
      // Wait briefly for TOS to mount, without stealing a subsequent user focus.
      const deadline = performance.now() + 500;
      function focusSearch() {
        if (document.activeElement !== dock) return;
        const state = launcherFor(dock);
        if (state) state.search.focus({ preventScroll: true });
        else if (performance.now() < deadline) frame = requestAnimationFrame(focusSearch);
      }
      frame = requestAnimationFrame(focusSearch);
    }
    function input(event: Event) {
      if (event.target instanceof HTMLInputElement && event.target.matches(searchSelector)) {
        changed.set(event.target, event.timeStamp);
      }
    }
    function keydown(event: KeyboardEvent) {
      if (event.repeat || (event.key.length !== 1 && event.key !== 'Enter')) return;
      const state = activeLauncher(event);
      if (!state) return;
      const { launcher, search, page } = state;
      if (event.target !== search) {
        // The browser delivers the original keystroke to the newly focused input.
        if (event.key.length === 1 && event.key.trim()) search.focus();
        return;
      }
      if (event.key !== 'Enter' || event.shiftKey) return;
      const query = search.value.trim().toLowerCase();
      const [item, other] = tiles(page);
      if (!query || !item || other || launcher.querySelectorAll('.swipper-page').length !== 1) return;
      // TOS debounces filtering. Never open a stale match from the previous query.
      const title = item.title.trim().toLowerCase();
      if (!title.includes(query) ||
          (query !== title && event.timeStamp - (changed.get(search) ?? -Infinity) < 500)) return;
      event.preventDefault();
      item.click();
    }
    document.addEventListener('click', onDockClick, true);
    document.addEventListener('input', input);
    document.addEventListener('keydown', keydown);
    return () => {
      document.removeEventListener('keydown', keydown);
      cancelAnimationFrame(frame);
      document.removeEventListener('click', onDockClick, true);
      document.removeEventListener('input', input);
    };
  },
};
