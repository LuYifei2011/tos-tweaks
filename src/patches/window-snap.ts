import { appWindow, blocked, desktop, titleHandle, visible } from '../desktop';
import type { Patch } from '../patch';
import { watchRoots } from '../watch-roots';
import './window-snap.css';

const mark = 'data-tos-tweaks-snap';

function fits(area: HTMLElement, win: HTMLElement) {
  const style = getComputedStyle(win);
  const parent = win.offsetParent;
  return parent && parent.clientWidth === area.clientWidth && parent.clientHeight === area.clientHeight &&
    style.position === 'absolute' && style.transform === 'none' &&
    parseFloat(style.minWidth) <= area.clientWidth / 2 && parseFloat(style.minHeight) <= area.clientHeight;
}

function mount(area: HTMLElement) {
  let drag: AbortController | undefined;
  const indicator = document.createElement('div');
  indicator.className = 'tos-tweaks-snap-guide';
  function cancel() {
    drag?.abort();
    drag = undefined;
    indicator.remove();
  }

  function down(event: PointerEvent) {
    if (!event.isPrimary || event.button !== 0 || !(event.target instanceof Element)) return;
    const win = event.target.closest<HTMLElement>(appWindow);
    if (!win) return;
    if (event.target.closest('[class*="tos-dialog-resize-"], .tos-button-max, .tos-button-close')) {
      win.removeAttribute(mark);
      return;
    }
    if (event.target !== win.querySelector(titleHandle) || win.classList.contains('tos-dialog-max') ||
        blocked() || !fits(area, win)) return;
    cancel();
    drag = new AbortController();
    const options = { capture: true, signal: drag.signal };
    const rect = area.getBoundingClientRect();
    let moved = false;
    function edge(x: number) {
      if (x <= rect.left + 14) return 'left';
      if (x >= rect.right - 14) return 'right';
    }
    window.addEventListener('pointermove', e => {
      if (e.pointerId !== event.pointerId || !win.isConnected) return cancel();
      if (!moved && Math.hypot(e.clientX - event.clientX, e.clientY - event.clientY) < 6) return;
      if (!moved) win.removeAttribute(mark);
      moved = true;
      const side = edge(e.clientX);
      if (!side) return indicator.remove();
      indicator.setAttribute(mark, side);
      if (!indicator.isConnected) area.append(indicator);
    }, options);
    window.addEventListener('pointerup', e => {
      cancel();
      const side = edge(e.clientX);
      if (e.pointerId === event.pointerId && moved && side && visible(win) && fits(area, win) && !blocked()) {
        win.setAttribute(mark, side);
      }
    }, options);
    for (const type of ['blur', 'pointercancel', 'resize']) window.addEventListener(type, cancel, { signal: drag.signal });
  }

  area.addEventListener('pointerdown', down, true);
  return () => {
    cancel();
    area.removeEventListener('pointerdown', down, true);
    area.querySelectorAll('[' + mark + ']').forEach(el => el.removeAttribute(mark));
  };
}

export const windowSnap: Patch = {
  id: 'window-snap',
  title: '拖到边缘分屏',
  description: '把窗口标题栏拖到桌面左右边缘，看到蓝色轮廓后松手。再次拖动或调整大小可退出分屏。',
  category: '桌面',
  developedOn: '7.0.1720',
  start: () => watchRoots(desktop, mount),
};
