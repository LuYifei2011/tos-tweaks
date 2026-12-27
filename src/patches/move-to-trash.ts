import { selectionLabel } from '../selection';
import type { DialogPatch } from '../dialogs';
import './move-to-trash.css';

function singleText(dialog: Element, selector: string) {
  const nodes = dialog.querySelectorAll(selector);
  const node = nodes[0];
  if (nodes.length === 1 && node.childNodes.length === 1 && node.firstChild instanceof Text) {
    return node.firstChild;
  }
}

export const moveToTrash: DialogPatch = {
  id: 'move-to-trash',
  match(dialog, original) {
    const app = dialog.closest('.x-dialog-filemanage');
    if (!app) return;
    const heading = singleText(dialog, '.el-message-box__title > span:last-child');
    const message = singleText(dialog, '.el-message-box__message > p');
    const action = singleText(dialog, '.el-message-box__btns > button.el-button--primary > span');
    if (!heading || !message || !action) return;
    if (original(heading).trim() !== '警告' || original(action).trim() !== '确认' ||
        original(message).trim() !== '您确定要删除所选文件吗？删除后可在回收站中恢复。') return;

    const title = '要将' + selectionLabel(app) + '移到回收站吗？';
    const labels = new Map<Element, string>();
    const close = dialog.querySelector('.el-message-box__headerbtn');
    if (['警告', heading.data.trim()].includes(dialog.getAttribute('aria-label') ?? '')) labels.set(dialog, title);
    if (close && ['Close', '关闭'].includes(close.getAttribute('aria-label') ?? '')) labels.set(close, '关闭');
    return {
      texts: new Map([
        [heading, title],
        [message, '你可以从回收站中恢复所选文件。'],
        [action, '移到回收站'],
      ]),
      labels,
    };
  },
};
