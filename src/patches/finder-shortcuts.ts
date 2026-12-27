import { activeManager, enabled, fileType, openRow } from '../files';
import type { Patch } from '../patch';
import { readSelection, visible } from '../selection';

function parentFolder(manager: HTMLElement) {
  const paths = visible(manager, '#pathNavigator > .crumbs');
  if (paths.length !== 1) return;
  const buttons = visible(paths[0], ':scope > span.btnGroup > button.el-button.el-button--default');
  const parent = buttons.at(-2);
  if (!parent || !enabled(parent) || !parent.textContent?.trim() || /^(…|\.\.\.)$/.test(parent.textContent.trim())) return;
  return () => parent.click();
}

function selectedFolder(manager: HTMLElement) {
  const row = readSelection(manager)?.row;
  if (row && enabled(row) && fileType(row) === '文件夹') return () => openRow(row);
}

function createMenu(manager: HTMLElement) {
  const icons = visible(manager, '.tool-list > li.tool-list-item > span.icon-wraper > i.iconCreate');
  if (icons.length === 1 && enabled(icons[0])) return () => icons[0].click();
}

function keydown(event: KeyboardEvent) {
  if (event.defaultPrevented || event.isComposing || event.repeat || !event.metaKey || event.altKey || event.ctrlKey) return;
  const action = event.shiftKey ? event.code === 'KeyN' && createMenu :
    event.key === 'ArrowUp' ? parentFolder : event.key === 'ArrowDown' && selectedFolder;
  if (!action) return;
  const manager = activeManager(event.target);
  if (!manager) return;
  const run = action(manager);
  if (!run) return;
  event.preventDefault();
  run();
}

export const finderShortcuts: Patch = {
  id: 'finder-shortcuts',
  title: '目录导航快捷键',
  description: '⌘↑ 返回上级目录，⌘↓ 打开单选文件夹。浏览器放行 ⌘⇧N 时仅展开新建菜单。',
  category: '文件管理',
  developedOn: '7.0.1720',
  preview: 'file-navigation-swipe',
  start() {
    document.addEventListener('keydown', keydown);
    return () => document.removeEventListener('keydown', keydown);
  },
};
