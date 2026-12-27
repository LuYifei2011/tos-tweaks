import { activeManager, enabled } from '../files';
import type { Patch } from '../patch';
import { readSelection, visible } from '../selection';
import { watchRoots } from '../watch-roots';
import './mac-file-shortcuts.css';

const menuSelector = '.rClick_menu > ul.context-menu-list';
const hints = 'data-tos-tweaks-mac-key';
const commands = {
  Backspace: { title: '删除', key: 'Delete', hint: '⌘⌫' },
  KeyI: { title: '属性', key: 'Alt+I', hint: '⌘I' },
};

function entries(menu: HTMLElement, command: typeof commands.Backspace) {
  return [...menu.querySelectorAll<HTMLElement>(':scope > li.context-menu-item > span > b')].filter(key => {
    const label = key.parentElement!.firstChild;
    return label instanceof Text && label.data.trim() === command.title && key.textContent?.trim() === command.key;
  });
}

function markMenu(menu: HTMLElement) {
  function clear() {
    menu.querySelectorAll('[' + hints + ']').forEach(el => el.removeAttribute(hints));
  }
  function update() {
    clear();
    for (const command of Object.values(commands)) {
      const [key, extra] = entries(menu, command);
      if (key && !extra) key.setAttribute(hints, command.hint);
    }
  }
  const observer = new MutationObserver(update);
  observer.observe(menu, { childList: true, characterData: true, subtree: true });
  update();
  return () => { observer.disconnect(); clear(); };
}

// Require the complete selection and its ordinary parent directory, including
// for multi-select. A virtualized or stale selection must not target other files.
function selection(manager: HTMLElement) {
  const item = readSelection(manager);
  if (!item || !enabled(manager)) return;
  // An empty zero-size client recommendation wrapper lives on the desktop.
  const overlays = visible(document, '.popup-wrap, .popup-wrap > .popup, .x-contextmenu, .image-play .img-body');
  if (overlays.some(node => node.offsetWidth && node.offsetHeight)) return;
  const rows = visible(manager, '.file-list-view .virtual-list-item.selected');
  if (rows.length !== item.count) return;
  const [crumbs, extra] = visible(manager, '#pathNavigator > .crumbs');
  if (!crumbs || extra) return;
  const parts = visible(crumbs, ':scope > .btnGroup > button').map(el => el.textContent?.trim());
  if (!parts.length || parts.some(part => !part || /^(#recycle|回收站|…|\.\.\.)$/i.test(part))) return;
  const parent = '/' + parts.join('/') + '/';
  const paths = new Set<string>();
  for (const row of rows) {
    const path = row.dataset.path;
    const name = row.querySelector('.virtualListItem_content:first-child .ellipsis')?.textContent?.trim();
    if (!enabled(row) || !name || !path || path !== parent + name || /^(#recycle|\.|\.\.)$/i.test(name) ||
        /[\p{Cc}\u202a-\u202e\u2066-\u2069]/u.test(path) || name.includes('/')) return;
    paths.add(path);
  }
  if (paths.size === rows.length) return JSON.stringify([...paths]);
}

function start() {
  if (!navigator.platform.startsWith('Mac')) return () => {};
  const stopHints = watchRoots('.x-dialog-filemanage ' + menuSelector, markMenu);
  let frame = 0;
  function keydown(event: KeyboardEvent) {
    if (!event.isTrusted || !event.metaKey || event.repeat || event.isComposing || event.defaultPrevented ||
        event.altKey || event.ctrlKey || event.shiftKey || frame) return;
    const command = event.key === 'Backspace' ? commands.Backspace : event.code === 'KeyI' ? commands.KeyI : undefined;
    if (!command) return;
    const manager = activeManager(event.target);
    const dialog = manager?.closest<HTMLElement>('.tos-dialog');
    if (!manager || !dialog || visible(dialog, '.tos-dialog, .rClick_menu').length ||
        (event.target !== document.body && !(event.target instanceof Element && event.target.closest('.file-list-view')))) return;
    const [more, other] = visible(manager, '.tool-list > li.tool-list-item > span.icon-wraper > i.iconMore');
    const before = selection(manager);
    if (!more || other || !enabled(more) || !before) return;

    // Use the native More menu. Never synthesize a global Delete or confirm a dialog.
    event.preventDefault();
    event.stopPropagation();
    more.click();
    frame = requestAnimationFrame(() => {
      frame = 0;
      const [menu, second] = visible(dialog, menuSelector);
      if (!menu || second || !document.hasFocus() || activeManager(document.activeElement, menu) !== manager ||
          selection(manager) !== before || visible(dialog, '.tos-dialog').length) return;
      const [key, duplicate] = entries(menu, command);
      const entry = key?.closest<HTMLElement>('li.context-menu-item');
      if (entry && !duplicate && entry.getClientRects().length && getComputedStyle(entry).visibility === 'visible' &&
          enabled(entry) && enabled(key)) entry.click();
    });
  }
  window.addEventListener('keydown', keydown, true);
  return () => {
    cancelAnimationFrame(frame);
    window.removeEventListener('keydown', keydown, true);
    stopHints();
  };
}

export const macFileShortcuts: Patch = {
  id: 'mac-file-shortcuts',
  title: 'Mac 文件操作快捷键',
  category: '文件管理',
  description: '选中文件或文件夹后，按 ⌘⌫（Command + Delete）调用原生删除，按 ⌘I 查看属性。保留原有确认步骤和快捷键。',
  developedOn: '7.0.1720',
  start,
};
