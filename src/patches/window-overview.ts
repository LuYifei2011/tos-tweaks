import { appWindow, blocked, desktop, titleHandle, visible } from '../desktop';
import type { Patch } from '../patch';
import { watchRoots } from '../watch-roots';
import './window-overview.css';

const transform = '--tos-tweaks-overview';
const dockSelector = '.view_desktop .container-list > .container';

function mount(area: HTMLElement) {
  const trigger = document.createElement('button');
  trigger.type = 'button';
  trigger.className = 'tos-tweaks-overview-trigger';
  trigger.setAttribute('aria-label', '窗口概览');
  trigger.title = '窗口概览 (Alt + `)';
  trigger.hidden = true;
  document.body.append(trigger);

  const overview = document.createElement('dialog');
  overview.className = 'tos-tweaks-overview';
  overview.setAttribute('aria-label', '窗口概览');
  let windows: HTMLElement[] = [];
  function close() {
    overview.close();
    overview.remove();
    overview.replaceChildren();
    area.classList.remove('tos-tweaks-overview-active');
    for (const win of windows) {
      win.classList.remove('tos-tweaks-thumbnail');
      win.style.removeProperty(transform);
    }
    windows = [];
  }

  const current = () => [...area.querySelectorAll<HTMLElement>(appWindow)]
    .filter(win => visible(win) && win.querySelector(titleHandle));
  function open() {
    if (blocked() || document.querySelectorAll(desktop).length !== 1) return;
    const apps = current();
    if (apps.length < 2 || apps.some(el => getComputedStyle(el).transform !== 'none')) return;
    // Scale the existing windows in place. No cloned forms, images or embedded apps.
    const columns = Math.ceil(Math.sqrt(apps.length));
    const width = area.clientWidth / columns;
    const height = area.clientHeight / Math.ceil(apps.length / columns);
    if (width < 48 || height < 48) return;
    windows = apps;
    const bounds = area.getBoundingClientRect();
    windows.forEach((win, index) => {
      const rect = win.getBoundingClientRect();
      const x = bounds.left + width * (index % columns + .5);
      const y = bounds.top + height * (Math.floor(index / columns) + .5);
      const scale = Math.min((width - 20) / rect.width, (height - 20) / rect.height, 1);
      const w = rect.width * scale;
      const h = rect.height * scale;
      const left = x - w / 2;
      const top = y - h / 2;
      win.style.setProperty(transform, `translate(${left - rect.left}px,${top - rect.top}px) scale(${scale})`);
      win.classList.add('tos-tweaks-thumbnail');
      const pick = document.createElement('button');
      pick.type = 'button';
      const title = win.querySelector<HTMLElement>(':scope > .tos-dialog-header-wrapper > .tos-dialog-header')?.innerText.trim();
      pick.setAttribute('aria-label', '切换到' + (title || '窗口 ' + (index + 1)));
      Object.assign(pick.style, { top: top + 'px', left: left + 'px', width: w + 'px', height: h + 'px' });
      pick.onclick = () => {
        close();
        const handle = win.querySelector(titleHandle);
        if (handle && visible(win) && !blocked()) {
          const box = handle.getBoundingClientRect();
          const mouse = { bubbles: true, view: window, clientX: box.x + box.width / 2, clientY: box.y + box.height / 2 };
          handle.dispatchEvent(new MouseEvent('mousedown', mouse));
          handle.dispatchEvent(new MouseEvent('mouseup', mouse));
        }
      };
      overview.append(pick);
    });
    area.classList.add('tos-tweaks-overview-active');
    document.body.append(overview);
    overview.showModal();
  }

  function refresh() {
    if (overview.open) close();
    const dock = document.querySelector(dockSelector)?.getBoundingClientRect();
    trigger.hidden = !dock?.width || dock.right + 48 > innerWidth || current().length < 2;
    if (!trigger.hidden && dock) {
      trigger.style.left = dock.right + 8 + 'px';
      trigger.style.top = dock.top + (dock.height - 36) / 2 + 'px';
    }
  }
  function key(event: KeyboardEvent) {
    if (!event.altKey || event.metaKey || event.shiftKey || event.ctrlKey || event.code !== 'Backquote' ||
        event.repeat || event.defaultPrevented || event.isComposing ||
        (event.target instanceof Element && event.target.closest('input, textarea, select, [contenteditable]'))) return;
    if (overview.open) close();
    else {
      open();
      if (!overview.open) return;
    }
    event.preventDefault();
  }
  trigger.onclick = open;
  // Keep keys aimed at the switcher out of the desktop's global app shortcuts.
  overview.onkeydown = event => {
    event.stopPropagation();
    key(event);
  };
  overview.onclick = event => { if (event.target === overview) close(); };
  overview.oncancel = close;
  const sizes = new ResizeObserver(refresh);
  const stop = watchRoots(appWindow + ', ' + dockSelector, element => {
    sizes.observe(element);
    return () => { sizes.unobserve(element); refresh(); };
  });
  window.addEventListener('resize', refresh);
  document.addEventListener('keydown', key);
  return () => {
    close();
    stop();
    sizes.disconnect();
    document.removeEventListener('keydown', key);
    window.removeEventListener('resize', refresh);
    trigger.remove();
  };
}

export const windowOverview: Patch = {
  id: 'window-overview',
  title: '窗口概览',
  description: '有多个可见窗口时，点程序坞右侧的概览按钮或按 Alt + `。点缩略图切换，按 Esc 退出。',
  category: '桌面',
  developedOn: '7.0.1720',
  preview: 'window-snap',
  start: () => watchRoots(desktop, mount),
};
