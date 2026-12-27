import { activeManager, enabled, fileType, openRow } from '../files';
import type { Patch } from '../patch';
import { readSelection, visible } from '../selection';

function keydown(event: KeyboardEvent) {
  // TOS 7 prevents Space on the desktop body even with a selected PNG.
  // Continue only through the frontmost manager and verified selection guards.
  if (event.key !== ' ' || (event.defaultPrevented && event.target !== document.body) || event.isComposing || event.repeat ||
      event.ctrlKey || event.altKey || event.shiftKey || event.metaKey) return;
  const manager = activeManager(event.target);
  if (!manager || visible(document, '.desktop_icons .tos-dialog .image-play .img-body').length) return;
  const item = readSelection(manager);
  if (!item?.row || !enabled(item.row)) return;
  // TOS's native double-click viewer handles these image types. Never send
  // unknown files, ambiguous selections or user-supplied URLs to a viewer.
  const ext = item.filename.match(/\.(jpe?g|png)$/i)?.[1];
  if (!ext) return;
  const type = fileType(item.row);
  if (!type || !/^(?:图片|图像|图片文件|图像文件|(?:JPEG|JPG|PNG)(?:\s*(?:图像|图片|文件))?)$/i.test(type)) return;
  if (/^(jpeg|jpg|png)/i.test(type) && /^png/i.test(type) !== /^png$/i.test(ext)) return;
  event.preventDefault();
  event.stopPropagation();
  openRow(item.row);
}

export const quickLook: Patch = {
  id: 'quick-look',
  title: '空格预览图片',
  description: '列表中单选可识别的 JPEG 或 PNG 图片时，按空格调用 TOS 原有的双击预览。实际打开方式取决于 TOS。',
  category: '文件管理',
  developedOn: '7.0.1720',
  preview: 'file-navigation-swipe',
  start() {
    window.addEventListener('keydown', keydown, true);
    return () => window.removeEventListener('keydown', keydown, true);
  },
};
