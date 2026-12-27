// Mount listeners only on the matching components, including those created
// after startup. Use a stable selector that changes only on insertion/removal.
export function watchRoots(selector: string, setup: (root: HTMLElement) => () => void) {
  const active = new Map<HTMLElement, () => void>();
  function mount(root: HTMLElement) {
    if (root.isConnected && !active.has(root)) active.set(root, setup(root));
  }
  const observer = new MutationObserver(records => {
    for (const [root, stop] of active) {
      if (root.isConnected && root.matches(selector)) continue;
      stop();
      active.delete(root);
    }
    for (const record of records) {
      for (const node of record.addedNodes) {
        if (!(node instanceof HTMLElement)) continue;
        if (node.matches(selector)) mount(node);
        node.querySelectorAll<HTMLElement>(selector).forEach(mount);
      }
    }
  });
  observer.observe(document.body, { childList: true, subtree: true });
  document.querySelectorAll<HTMLElement>(selector).forEach(mount);
  return () => {
    observer.disconnect();
    active.forEach(stop => stop());
    active.clear();
  };
}
