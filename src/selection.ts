// The list is virtualized. Its rendered rows cannot establish a total.
export function visible(root: ParentNode, selector: string) {
  return [...root.querySelectorAll<HTMLElement>(selector)].filter(node =>
    node.getClientRects().length && getComputedStyle(node).visibility === 'visible');
}

export function readSelection(app: Element) {
  const lists = visible(app, '.file-list-view');
  const footers = visible(app, '#fileListFooter');
  if (lists.length !== 1 || footers.length !== 1) return;
  const totals = visible(footers[0], ':scope > span')
    .map(span => span.textContent?.trim().match(/^已选择的项目\s*[:：]\s*([1-9]\d*)$/))
    .filter(Boolean);
  const count = Number(totals[0]?.[1]);
  if (totals.length !== 1 || !Number.isSafeInteger(count)) return;
  const rows = visible(lists[0], '.virtual-list-item.selected');
  if (rows.length > count) return;
  if (count > 1) return { count };
  if (rows.length !== 1) return;

  const path = rows[0].getAttribute('data-path');
  const filename = path?.split('/').pop();
  const column = rows[0].querySelector('.virtualListItem_content:first-child .ellipsis');
  if (!path || !filename || filename !== column?.textContent?.trim() ||
      /[\p{Cc}\u202a-\u202e\u2066-\u2069]/u.test(path)) return;
  return { count, filename, path, row: rows[0], footer: footers[0] };
}

export function selectionLabel(app: Element): string {
  const selection = readSelection(app);
  if (!selection) return '所选文件';
  if (selection.filename) return '“' + selection.filename + '”';
  return '这 ' + selection.count + ' 个项目';
}
