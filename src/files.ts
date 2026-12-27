import { appWindow, blocked } from './desktop';
import { visible } from './selection';

export const fileManager = '.x-dialog-filemanage .tos-dialog .file-manager-wrapper';

export function activeManager(target: EventTarget | null, ownMenu?: HTMLElement) {
  if (!(target instanceof HTMLElement) ||
      target.closest('input, textarea, select, button, a, [contenteditable], [role="textbox"]')) return;
  const windows = visible(document, appWindow);
  const max = Math.max(...windows.map(el => Number(getComputedStyle(el).zIndex)));
  const top = windows.filter(el => Number(getComputedStyle(el).zIndex) === max);
  if (top.length !== 1 || !top[0].closest('.x-dialog-filemanage')) return;
  const managers = visible(top[0], '.file-manager-wrapper');
  if (managers.length !== 1 || (target !== document.body && !managers[0].contains(target)) ||
      blocked()) return;
  for (const popup of visible(document, '.context-menu-item, .x-toolIcon-panel')) {
    if (ownMenu?.contains(popup)) continue;
    // TOS opens an empty popper beside the file manager's More menu.
    if (ownMenu && managers[0].contains(popup) && popup.matches('.tool > .x-toolIcon-panel') &&
        popup.childElementCount === 1 && popup.querySelector(':scope > ul.more:empty')) continue;
    return;
  }
  return managers[0];
}

export function historyButtons(manager: HTMLElement) {
  function button(icon: string) {
    const controls = visible(manager, '.tool-list > li.tool-list-item > span.icon-wraper > i.' + icon);
    if (controls.length === 1) return controls[0];
  }
  const back = button('iconBack');
  const forward = button('iconNext');
  if (!back || !forward || back.closest('.tool-list') !== forward.closest('.tool-list')) return;
  return { back, forward };
}

export function enabled(control: HTMLElement) {
  return !control.closest('.disable, .disabled, .is-disabled, [disabled], [aria-disabled="true"], [inert]');
}

export function fileType(row: HTMLElement) {
  const type = visible(row, '.virtualListItem_content:nth-child(2) > .ellipsis');
  if (type.length === 1) return type[0].textContent?.trim();
}

export function openRow(row: HTMLElement) {
  row.dispatchEvent(new MouseEvent('dblclick', { bubbles: true, cancelable: true, detail: 2 }));
}
