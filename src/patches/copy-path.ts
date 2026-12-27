import { enabled, fileManager } from '../files';
import { createMessage } from '../message';
import type { Patch } from '../patch';
import { readSelection, visible } from '../selection';

// The Clipboard API is unavailable on HTTP NAS pages. Intercept only the
// synchronous copy event so TOS keeps its current focus and text selection.
async function copy(text: string) {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return true;
  }
  let written = false;
  function fill(event: ClipboardEvent) {
    event.preventDefault();
    event.stopImmediatePropagation();
    if (!event.clipboardData) return;
    event.clipboardData.setData('text/plain', text);
    written = true;
  }
  window.addEventListener('copy', fill, true);
  try {
    return document.execCommand('copy') && written;
  } finally {
    window.removeEventListener('copy', fill, true);
  }
}

const rowSelector = fileManager + ' .file-list-view .virtual-list-item[data-path]';
const menuSelector = '.rClick_menu > ul.context-menu-list';

function mount() {
  let frame = 0;
  let clearMenu: (() => void) | undefined;
  const notice = createMessage();
  let stopped = false;
  function feedback(ok: boolean) {
    if (stopped) return;
    if (ok) notice.show('success', '路径已复制');
    else notice.show('error', '复制路径失败');
  }

  function onContext(event: MouseEvent) {
    cancelAnimationFrame(frame);
    clearMenu?.();
    const row = event.target instanceof Element ? event.target.closest<HTMLElement>(rowSelector) : null;
    const manager = row?.closest(fileManager);
    const app = manager?.closest<HTMLElement>('.x-dialog-filemanage');
    const path = row?.dataset.path;
    if (!row || !manager || !app || !path?.startsWith('/') || row.closest('[inert]') ||
        (event.target instanceof Element && event.target.closest('input, textarea, [contenteditable]'))) return;
    const matches = () => {
      const item = readSelection(manager);
      return item?.row === row && item.path === path;
    };
    // TOS first selects the right-clicked row, then renders a sibling of the manager.
    const deadline = performance.now() + 350;
    const attach = () => {
      const [menu, other] = visible(app, menuSelector);
      if (!menu || other || !matches()) {
        if (performance.now() < deadline) frame = requestAnimationFrame(attach);
        return;
      }
      const entries = visible(menu, ':scope > li.context-menu-item');
      const text = (entry: Element) => entry.querySelector(':scope > span')?.textContent?.trim();
      if (entries.some(el => /^复制(完整)?路径$/.test(text(el) ?? ''))) return;
      const [copyItem, extra] = entries.filter(el => text(el) === '复制');
      if (!copyItem || extra || !enabled(copyItem)) return;

      // Keep the native scoped styling, never the native command's handlers.
      const entry = copyItem.cloneNode(false) as HTMLElement;
      const label = copyItem.querySelector('span')!.cloneNode(false) as HTMLElement;
      label.textContent = '复制路径';
      entry.append(label);
      entry.setAttribute('role', 'menuitem');
      entry.tabIndex = -1;
      entry.onmousedown = event => {
        event.preventDefault();
        event.stopPropagation();
      };
      entry.onclick = () => {
        if (!matches() || !entry.isConnected) return feedback(false);
        copy(path).then(feedback, () => feedback(false));
        // TOS dismisses the menu on an outside mousedown, not on click.
        app.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
      };
      entry.onkeydown = event => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          event.stopPropagation();
          entry.click();
        }
      };
      copyItem.after(entry);
      const offset = Math.max(0, menu.getBoundingClientRect().bottom - innerHeight + 6);
      const original = menu.style.translate;
      if (offset) menu.style.translate = '0 -' + offset + 'px';
      const observer = new MutationObserver(() => {
        if (!menu.getClientRects().length || !entry.isConnected) clearMenu?.();
      });
      observer.observe(menu.parentElement!, { childList: true, subtree: true, attributeFilter: ['style', 'class', 'hidden'] });
      clearMenu = () => {
        observer.disconnect();
        entry.remove();
        if (offset) menu.style.translate = original;
        clearMenu = undefined;
      };
    };
    frame = requestAnimationFrame(attach);
  }

  window.addEventListener('contextmenu', onContext, true);
  return () => {
    stopped = true;
    window.removeEventListener('contextmenu', onContext, true);
    cancelAnimationFrame(frame);
    clearMenu?.();
    notice.clear();
  };
}

export const copyPath: Patch = {
  id: 'copy-path',
  title: '右键复制路径',
  description: '在列表中右键单个文件或文件夹，选择「复制」下方的「复制路径」。多选时保留原菜单。',
  category: '文件管理',
  developedOn: '7.0.1720',
  preview: 'file-navigation-swipe',
  start: mount,
};
