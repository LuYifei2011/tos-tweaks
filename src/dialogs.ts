import type { PatchMetadata } from './patch';

export interface DialogPatch extends PatchMetadata {
  match(dialog: Element, original: (node: Text) => string): DialogChanges | undefined;
}

interface DialogChanges {
  texts: Map<Text, string>;
  labels: Map<Element, string>;
}

const wrapper = '.el-message-box__wrapper[role="dialog"]';
const marker = 'data-tos-tweaks-dialog';
type Edit = { original: string; replacement: string };

export function watchDialogs(patches: readonly DialogPatch[]) {
  // Remember edits per dialog so reused or removed nodes can be restored.
  const previous = new WeakMap<Element, Map<Text | Element, Edit>>();
  function update(dialog: Element, restore = false) {
    const edits = previous.get(dialog) ?? new Map<Text | Element, Edit>();
    const original = (node: Text | Element) => {
      const current = node instanceof Text ? node.data : node.getAttribute('aria-label');
      const edit = edits.get(node);
      return edit && current === edit.replacement ? edit.original : current;
    };

    const next = new Map<Text | Element, string>();
    let id: string | undefined;
    for (const patch of restore ? [] : patches) {
      const changes = patch.match(dialog, node => original(node) ?? '');
      if (!changes) continue;
      id = patch.id;
      changes.texts.forEach((value, node) => next.set(node, value));
      changes.labels.forEach((value, node) => next.set(node, value));
      break;
    }

    for (const node of new Set([...edits.keys(), ...next.keys()])) {
      const source = original(node);
      const replacement = next.get(node);
      if (source !== null && replacement !== undefined) edits.set(node, { original: source, replacement });
      else edits.delete(node);
      const value = replacement ?? source;
      if (value === null) continue;
      if (node instanceof Text) {
        if (node.data !== value) node.data = value;
      } else if (node.getAttribute('aria-label') !== value) {
        node.setAttribute('aria-label', value);
      }
    }
    previous.set(dialog, edits);
    if (!id) dialog.removeAttribute(marker);
    else if (dialog.getAttribute(marker) !== id) dialog.setAttribute(marker, id);
  }

  const observer = new MutationObserver(records => {
    const pending = new Set<Element>();
    const changedApps = new Set<Element>();
    for (const record of records) {
      const parent = record.target instanceof Element ? record.target : record.target.parentElement;
      const dialog = parent?.closest(wrapper);
      if (dialog) pending.add(dialog);
      else if (parent?.closest('.file-list-view, #fileListFooter, .file-manager-wrapper')) {
        const app = parent.closest('.x-dialog-filemanage');
        if (app) changedApps.add(app);
      }
      for (const node of record.addedNodes) {
        if (!(node instanceof Element)) continue;
        if (node.matches(wrapper)) pending.add(node);
        node.querySelectorAll(wrapper).forEach(item => pending.add(item));
      }
    }
    for (const app of changedApps) {
      app.querySelectorAll(wrapper).forEach(item => pending.add(item));
    }
    for (const dialog of pending) if (dialog.isConnected) update(dialog);
  });
  observer.observe(document.body, {
    childList: true, subtree: true, characterData: true, attributeFilter: ['aria-label', 'class', 'data-path'],
  });
  document.querySelectorAll(wrapper).forEach(dialog => update(dialog));
  return () => {
    observer.disconnect();
    document.querySelectorAll(wrapper).forEach(dialog => update(dialog, true));
  };
}
