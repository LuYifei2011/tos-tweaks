import type { PatchMetadata } from '../patch';
import type { Settings } from './preferences';
import './panel.css';

function element<K extends keyof HTMLElementTagNameMap>(tag: K, className: string, text = '') {
  const el = document.createElement(tag);
  el.className = className;
  el.textContent = text;
  return el;
}
function button(label: string) {
  const el = element('button', '', label);
  el.type = 'button';
  return el;
}

export function panel(patches: readonly PatchMetadata[], settings: Settings) {
  const root = element('div', 'tos-tweaks-panel');
  const header = element('div', 'tt-header');
  const tabs = element('div', 'tt-tabs');
  tabs.setAttribute('role', 'tablist');
  tabs.setAttribute('aria-label', '补丁分类');
  const search = element('input', 'tt-search');
  search.type = 'search';
  search.placeholder = '搜索所有补丁';
  search.setAttribute('aria-label', search.placeholder);
  const actions = element('div', 'tt-actions');
  const count = element('span', '');
  const bulk = button('');
  const list = element('div', 'tt-list');
  const empty = element('div', 'tt-empty', '没有匹配的补丁');
  const footer = element('div', 'tt-footer');
  const scope = element('span', '');
  scope.setAttribute('role', 'status');
  const reset = button('全部恢复默认');
  reset.onclick = settings.reset;
  footer.append(scope, reset);
  actions.append(count, bulk);
  header.append(tabs, search);
  root.append(header, actions, list, footer);

  const categories = [...new Set(patches.map(p => p.category))];
  let selected = categories[0];
  const buttons = categories.map((category, index) => {
    const tab = button(category);
    tab.setAttribute('role', 'tab');
    tab.onclick = () => {
      selected = category;
      search.value = '';
      filter();
    };
    tab.onkeydown = event => {
      const offsets: Record<string, number> = { ArrowRight: 1, ArrowLeft: -1, Home: -index, End: categories.length - 1 - index };
      if (!Object.hasOwn(offsets, event.key)) return;
      event.preventDefault();
      const next = buttons[(index + offsets[event.key] + buttons.length) % buttons.length];
      next.click();
      next.focus();
    };
    tabs.append(tab);
    return tab;
  });

  const rows = patches.map(patch => {
    const row = element('label', 'tt-row');
    const copy = element('span', 'tt-copy');
    const title = element('span', 'tt-name', patch.title);
    const group = element('span', 'tt-group', patch.category);
    title.append(group);
    if (patch.fixtureOnly) title.append(element('span', 'tt-note', '仅模拟验证'));
    const description = element('span', 'tt-description', patch.description);
    copy.append(title, description);
    const toggle = element('input', 'tt-switch');
    toggle.type = 'checkbox';
    toggle.setAttribute('role', 'switch');
    toggle.setAttribute('aria-label', patch.title);
    toggle.setAttribute('aria-description', patch.description);
    toggle.onchange = () => settings.change({ [patch.id]: toggle.checked });
    row.title = '开发环境 TOS ' + patch.developedOn;
    row.append(copy, toggle);
    list.append(row);
    const keywords = [patch.title, patch.category, patch.description, patch.id].join(' ').toLowerCase();
    return { row, toggle, patch, group, keywords };
  });
  list.append(empty);
  let showing = rows;
  function refresh() {
    for (const { toggle, patch } of rows) toggle.checked = settings.enabled(patch.id);
    const n = showing.filter(item => item.toggle.checked).length;
    count.textContent = search.value.trim()
      ? '找到 ' + showing.length + ' 个补丁，已启用 ' + n + ' 个'
      : '本分类已启用 ' + n + ' / ' + showing.length;
    bulk.textContent = n === showing.length ? '全部关闭' : '全部开启';
    bulk.hidden = !!search.value.trim();
    scope.textContent = settings.scope();
    reset.disabled = !settings.modified();
  }
  bulk.onclick = () => {
    const enable = showing.some(item => !item.toggle.checked);
    settings.change(Object.fromEntries(showing.map(({ patch }) => [patch.id, enable])));
  };
  function filter() {
    const query = search.value.trim().toLowerCase();
    buttons.forEach((tab, index) => {
      const current = categories[index] === selected;
      tab.tabIndex = current ? 0 : -1;
      tab.setAttribute('aria-selected', String(current && !query));
    });
    list.setAttribute('role', query ? 'region' : 'tabpanel');
    list.setAttribute('aria-label', query ? '搜索结果' : selected);
    showing = rows.filter(({ row, group, patch, keywords }) => {
      group.hidden = !query;
      row.hidden = query ? !keywords.includes(query) : patch.category !== selected;
      return !row.hidden;
    });
    empty.hidden = !!showing.length;
    list.scrollTop = 0;
    refresh();
  }
  search.oninput = filter;
  filter();
  settings.listeners.add(refresh);
  return { root, destroy: () => settings.listeners.delete(refresh) };
}
