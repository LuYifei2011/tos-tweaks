import { fileManager, fileType } from '../files';
import type { Patch } from '../patch';

function selectStem(input: HTMLInputElement) {
  const row = input.closest<HTMLElement>('.file-list-view .virtual-list-item.selected[data-path]');
  if (!row || document.activeElement !== input || input.readOnly || input.disabled ||
      input.selectionStart !== 0 || input.selectionEnd !== input.value.length) return;
  const filename = input.value;
  const dot = filename.lastIndexOf('.');
  if (filename.startsWith('.') || dot <= 0 || dot === filename.length - 1 ||
      row.dataset.path?.split('/').pop() !== filename) return;
  const type = fileType(row);
  if (type && type !== '文件夹') input.setSelectionRange(0, dot);
}

export const renameSelection: Patch = {
  id: 'rename-selection',
  title: '重命名时保留扩展名',
  description: '列表中的普通文件进入重命名时，如果 TOS 选中了整个文件名，只选中最后一个扩展名前的部分。',
  category: '文件管理',
  developedOn: '7.0.1720',
  fixtureOnly: true,
  preview: 'file-navigation-swipe',
  start() {
    let frame: number | undefined;
    function focus(event: FocusEvent) {
      const input = event.target;
      if (!(input instanceof HTMLInputElement) || !input.matches(fileManager +
          ' .virtual-list-item.selected input.el-input__inner[autocomplete=off]')) return;
      if (frame !== undefined) cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => selectStem(input));
    }
    document.addEventListener('focusin', focus);
    return () => {
      document.removeEventListener('focusin', focus);
      if (frame !== undefined) cancelAnimationFrame(frame);
    };
  },
};
