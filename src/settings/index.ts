import { createRuntime, patches } from '../main';
import { watchRoots } from '../watch-roots';
import { panel } from './panel';
import { preferences, type Settings } from './preferences';

const sidebar = '.x-dialog-user_setting > .tos-dialog > .tos-dialog-wrap > .tos-dialog-left .tab .el-scrollbar__view > ul';
const active = 'data-tos-tweaks-settings';

function mount(list: HTMLElement, settings: Settings, preview: boolean) {
  const wrap = list.closest<HTMLElement>('.tos-dialog-wrap')!;
  const display = list.querySelector<HTMLElement>(':scope > li.tab-list[data-id="wall"]');
  const label = display?.querySelector('.tab-list-title');
  const icon = display?.querySelector('.tab-list-iconfont');
  if (!display || !label || !icon || !list.querySelector('[data-id="setting_user"]') ||
      !wrap.querySelector(':scope > .tos-dialog-frame') || wrap.querySelector('.tos-tweaks-panel')) return () => {};

  // Preserve only the scoped styling, never a TOS command ID or its handlers.
  const item = display.cloneNode(false) as HTMLElement;
  item.removeAttribute('data-id');
  item.classList.remove('active');
  item.classList.add('tos-tweaks-entry');
  item.setAttribute('role', 'button');
  item.setAttribute('aria-expanded', 'false');
  item.tabIndex = 0;
  const caption = label.cloneNode(false) as HTMLElement;
  caption.title = caption.textContent = 'TOS Tweaks';
  const glyph = icon.cloneNode(false) as HTMLElement;
  glyph.setAttribute('aria-hidden', 'true');
  glyph.innerHTML = '<svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M2 5h3m4 0h7M2 13h7m4 0h3"/><circle cx="7" cy="5" r="2"/><circle cx="11" cy="13" r="2"/></svg>';
  item.append(glyph, caption);
  list.append(item);

  const view = panel(patches, settings);
  function close() {
    wrap.removeAttribute(active);
    wrap.style.removeProperty('--tt-tab-top');
    item.setAttribute('aria-expanded', 'false');
    view.root.remove();
  }
  function open() {
    if (view.root.isConnected || !wrap.querySelector(':scope > .tos-dialog-frame')) return;
    wrap.style.setProperty('--tt-tab-top', item.offsetTop + 'px');
    wrap.setAttribute(active, '');
    item.setAttribute('aria-expanded', 'true');
    wrap.append(view.root);
  }
  item.onclick = open;
  item.onkeydown = event => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    open();
  };
  function nativeTab(event: Event) {
    if (event.target instanceof Element && event.target.closest('li.tab-list[data-id]')) close();
  }
  list.addEventListener('click', nativeTab, true);
  if (preview) open();
  return () => {
    list.removeEventListener('click', nativeTab, true);
    close();
    view.destroy();
    item.remove();
  };
}

export function startSettings(preview = false) {
  const runtime = createRuntime();
  const settings = preferences(patches, runtime.apply, preview);
  const stop = watchRoots(sidebar, list => mount(list, settings, preview));
  return () => {
    stop();
    settings.stop();
    runtime.stop();
  };
}
