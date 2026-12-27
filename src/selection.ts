// The list is virtualized. Its rendered rows cannot establish a total.
function visible(root: Element, selector: string) {
  return [...root.querySelectorAll<HTMLElement>(selector)].filter(node =>
    node.getClientRects().length && getComputedStyle(node).visibility === 'visible');
}

export function selectionLabel(app: Element): string {
  const fallback = '所选文件';
  const lists = visible(app, '.file-list-view');
  const footers = visible(app, '#fileListFooter');
  if (lists.length !== 1 || footers.length !== 1) return fallback;
  const totals = visible(footers[0], ':scope > span')
    .map(span => span.textContent?.trim().match(/^已选择的项目\s*[:：]\s*([1-9]\d*)$/))
    .filter(Boolean);
  const count = Number(totals[0]?.[1]);
  if (totals.length !== 1 || !Number.isSafeInteger(count)) return fallback;
  const rows = visible(lists[0], '.virtual-list-item.selected');
  if (rows.length > count) return fallback;
  if (count > 1) return '这 ' + count + ' 个项目';
  if (rows.length !== 1) return fallback;

  const filename = rows[0].getAttribute('data-path')?.split('/').pop();
  const column = rows[0].querySelector('.virtualListItem_content:first-child .ellipsis');
  if (!filename || filename !== column?.textContent?.trim() ||
      /[\p{Cc}\u202a-\u202e\u2066-\u2069]/u.test(filename)) return fallback;
  return '“' + filename + '”';
}
