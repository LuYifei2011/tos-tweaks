import { activeLauncher, pagination, tiles } from '../launcher';
import type { Patch } from '../patch';
import './app-launcher-keyboard.css';

export const appLauncherKeyboard: Patch = {
  id: 'app-launcher-keyboard',
  title: '键盘浏览应用',
  description: '左右键翻页，上下键进入网格。用方向键选择应用，按回车打开，按 Esc 退出。',
  category: '所有应用',
  developedOn: '7.0.1720',
  preview: 'app-launcher-swipe',
  start() {
    let release: (() => void) | undefined;
    function select(tile: HTMLElement) {
      release?.();
      const previous = tile.getAttribute('tabindex');
      tile.tabIndex = -1;
      tile.dataset.tosTweaksTile = '';
      function restore() {
        tile.removeAttribute('data-tos-tweaks-tile');
        if (tile.getAttribute('tabindex') === '-1') {
          if (previous === null) tile.removeAttribute('tabindex');
          else tile.setAttribute('tabindex', previous);
        }
        tile.removeEventListener('blur', restore);
        release = undefined;
      }
      release = restore;
      tile.addEventListener('blur', restore);
      tile.focus({ preventScroll: true });
    }
    function keydown(event: KeyboardEvent) {
      const key = event.key;
      if (event.shiftKey || !/^(Arrow(Left|Right|Up|Down)|Enter|Escape)$/.test(key)) return;
      const state = activeLauncher(event);
      if (!state) return;
      const { page, launcher, search, icon } = state;
      if (key === 'Escape') {
        if (event.repeat || !icon?.getClientRects().length) return;
        event.preventDefault();
        event.stopPropagation();
        icon.click();
        return;
      }
      const items = tiles(page);
      const index = items.findIndex(tile => tile === event.target && tile.hasAttribute('data-tos-tweaks-tile'));
      if (key === 'Enter') {
        if (index === -1 || event.repeat) return;
        event.preventDefault();
        event.stopPropagation();
        items[index].click();
        return;
      }
      const horizontal = key === 'ArrowLeft' || key === 'ArrowRight';
      const direction = key === 'ArrowLeft' || key === 'ArrowUp' ? -1 : 1;
      if (index === -1 && horizontal) {
        if (search.value) return; // Keep normal caret movement.
        const pager = pagination(launcher);
        const dot = pager?.dots[pager.index + direction];
        if (!dot) return;
        event.preventDefault();
        event.stopPropagation();
        dot.click();
        return;
      }
      if (!items.length) return;
      event.preventDefault();
      event.stopPropagation();
      if (index === -1) return select(direction > 0 ? items[0] : items[items.length - 1]);
      const row = items.filter(item => item.offsetTop === items[0].offsetTop);
      const next = index + direction * (horizontal ? 1 : row.length);
      if (items[next]) select(items[next]);
      else if (!horizontal && direction < 0) search.focus();
    }
    // TOS consumes arrow keys on the dock before they reach document bubbling.
    window.addEventListener('keydown', keydown, true);
    return () => {
      window.removeEventListener('keydown', keydown, true);
      release?.();
    };
  },
};
