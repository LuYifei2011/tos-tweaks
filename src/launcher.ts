import { visible } from './desktop';

export const launcherSelector = '.mask > .appbox > .x-allapp';
const dockIcon = '#v-step-allApp img[src*="/all_app.svg"]';
export const searchSelector = '.search-container .tos-search.x-search input.seachInput';

export function tiles(page: HTMLElement) {
  return [...page.querySelectorAll<HTMLElement>(
    ':scope > .page-container > div.app-item.draggable[data-position="allApp"][data-id][title]'
  )].filter(visible);
}

// Never guess the current page when the active page and TOS's dots disagree.
export function pagination(launcher: HTMLElement) {
  if (!launcher.matches(launcherSelector) || !visible(launcher)) return;
  const pages = [...launcher.querySelectorAll<HTMLElement>(':scope > .swipper-wrapper > .swipper-page')];
  const dots = [...launcher.closest('.mask')!.querySelectorAll<HTMLElement>(
    '.swipper-pagination > .swipper-pagination-bullet'
  )];
  const current = (items: HTMLElement[]) => items.filter(el => el.classList.contains('active'));
  const [page, other] = current(pages);
  const [dot, extra] = current(dots);
  if (!page || other || !dot || extra || pages.length !== dots.length || !visible(dot)) return;
  const index = pages.indexOf(page);
  if (index === dots.indexOf(dot)) return { index, dots };
}

export function activeLauncher(event: KeyboardEvent) {
  // Some IMEs send the final selection key after compositionend with code 229.
  if (event.defaultPrevented || event.isComposing || event.keyCode === 229 ||
      event.ctrlKey || event.altKey || event.metaKey) return;
  return launcherFor(event.target);
}

export function launcherFor(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return;
  const [launcher, other] = [...document.querySelectorAll<HTMLElement>(launcherSelector)].filter(visible);
  if (!launcher || other) return;
  const mask = launcher.closest('.mask')!;
  const [search, extra] = [...mask.querySelectorAll<HTMLInputElement>(searchSelector)].filter(visible);
  const [page, second] = launcher.querySelectorAll<HTMLElement>(':scope > .swipper-wrapper > .swipper-page.active');
  if (!page || second || !search || extra || search.disabled || search.readOnly) return;
  const icon = document.querySelector<HTMLElement>(dockIcon);
  if (target !== document.body && target !== search && !target.contains(icon) && !icon?.parentElement?.contains(target) &&
      !launcher.contains(target)) return;
  if (target !== search && target.closest('input, textarea, button, select, [contenteditable]')) return;
  return { launcher, page, search, icon };
}
