import type { Patch } from '../patch';
import { watchRoots } from '../watch-roots';
import './dark-contrast.css';

function watchTheme(dialog: HTMLElement) {
  // TOS can use a different appearance than the browser or operating system.
  const mark = 'data-tos-tweaks-contrast';
  function update() {
    dialog.toggleAttribute(mark, getComputedStyle(dialog).backgroundColor === 'rgb(15, 17, 18)');
  }
  const observer = new MutationObserver(update);
  for (const node of [document.documentElement, document.body, dialog]) {
    observer.observe(node, { attributeFilter: ['class', 'style'] });
  }
  observer.observe(document.head, { childList: true, subtree: true, attributeFilter: ['href', 'media'] });
  document.head.addEventListener('load', update, true);
  update();
  return () => {
    document.head.removeEventListener('load', update, true);
    observer.disconnect();
    dialog.removeAttribute(mark);
  };
}

export const darkContrast: Patch = {
  id: 'dark-contrast',
  title: '提高侧栏标题对比度',
  category: '易用性',
  description: '在文件管理器的深色界面中，提亮「用户空间」和「位置」等分组标题。',
  developedOn: '7.0.1720',
  preview: 'file-size-format',
  start: () => watchRoots('.x-dialog-filemanage > .tos-dialog', watchTheme),
};
