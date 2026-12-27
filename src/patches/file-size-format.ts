import type { Patch } from '../patch';
import { watchRoots } from '../watch-roots';

// Preserve TOS's units and precision. Parsing as a number would round large values.
function compact(value: string, footer: boolean) {
  const format = footer ? /^(\s*（)(\d+(?:\.\d+)?)\s*([KMGTPE]?B)(）\s*)$/
    : /^(\s*)(\d+(?:\.\d+)?)\s*([KMGTPE]?B)(\s*)$/;
  return value.replace(format, (_, open, size: string, unit, close) =>
    open + (size.includes('.') ? size.replace(/0+$/, '').replace(/\.$/, '') : size) + ' ' + unit + close);
}

function* cells(root: HTMLElement, footer: boolean) {
  if (footer) {
    yield root.querySelector(':scope > span:last-of-type');
    return;
  }
  // Include hidden columns. Never infer the size column from a cell's contents.
  const headers = [...root.querySelectorAll('.t > .title_item')];
  const labels = headers.map(el => el.querySelector(':scope > .title_item_content > span.el-tooltip.title-text')?.textContent?.trim());
  const index = labels.indexOf('大小');
  if (index < 1 || labels.lastIndexOf('大小') !== index) return;
  for (const row of root.querySelectorAll('.virtual-list-item')) {
    const columns = row.querySelectorAll(':scope > .virtualListItem_content');
    if (columns.length === headers.length) yield columns[index].querySelector(':scope > .ellipsis');
  }
}

function watchSizes(root: HTMLElement) {
  const footer = root.id === 'fileListFooter';
  const edits = new Map<Text, { original: string; replacement: string }>();
  function update(restore = false) {
    const stale = new Set(edits.keys());
    for (const cell of restore ? [] : cells(root, footer)) {
      const node = cell?.firstChild;
      if (!cell || cell.childNodes.length !== 1 || !(node instanceof Text)) continue;
      if (edits.get(node)?.replacement === node.data) {
        stale.delete(node);
        continue;
      }
      const replacement = compact(node.data, footer);
      if (replacement === node.data) continue;
      stale.delete(node);
      edits.set(node, { original: node.data, replacement });
      node.data = replacement;
    }
    for (const node of stale) {
      const edit = edits.get(node)!;
      if (node.data === edit.replacement) node.data = edit.original;
      edits.delete(node);
    }
  }
  const observer = new MutationObserver(() => update());
  observer.observe(root, { childList: true, subtree: true, characterData: true });
  update();
  return () => {
    observer.disconnect();
    update(true);
  };
}

export const fileSizeFormat: Patch = {
  id: 'file-size-format',
  title: '精简文件大小显示',
  category: '文件管理',
  description: '去掉大小列和状态栏中文件大小末尾多余的小数零，在数字与单位之间保留一个空格。',
  developedOn: '7.0.1720',
  start: () => watchRoots('.x-dialog-filemanage :is(#fileListFooter, .file-list-view)', watchSizes),
};
