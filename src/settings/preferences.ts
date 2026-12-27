import type { PatchMetadata } from '../patch';

const key = 'tos-tweaks:patches:v1';
export type Preferences = Readonly<Record<string, boolean>>;

export function preferences(patches: readonly PatchMetadata[], apply: (values: Preferences) => void, preview: boolean) {
  const defaults = Object.fromEntries(patches.map(p => [p.id, p.defaultEnabled ?? true]));
  const listeners = new Set<() => void>();
  let values = defaults;
  let temporary = preview;

  function update(next: Preferences) {
    values = next;
    apply(values);
    listeners.forEach(refresh => refresh());
  }

  function load() {
    let stored: string | null;
    try {
      stored = localStorage.getItem(key);
    } catch {
      temporary = true;
      return update(defaults);
    }
    let saved;
    try {
      saved = stored && JSON.parse(stored);
    } catch { /* Ignore malformed settings and use the registered defaults. */ }
    const next = { ...defaults };
    for (const id of Object.keys(defaults)) {
      if (typeof saved?.[id] === 'boolean') next[id] = saved[id];
    }
    update(next);
  }
  function sync(event: StorageEvent) {
    if ((event.key === key || event.key === null) && event.storageArea === localStorage) load();
  }
  if (preview) update(defaults);
  else {
    load();
    window.addEventListener('storage', sync);
  }

  function change(changes: Preferences) {
    const next = { ...values, ...changes };
    if (!preview) {
      const overrides = Object.entries(next).filter(([id, value]) => value !== defaults[id]);
      try {
        if (overrides.length) localStorage.setItem(key, JSON.stringify(Object.fromEntries(overrides)));
        else localStorage.removeItem(key);
        temporary = false;
      } catch {
        temporary = true;
      }
    }
    update(next);
  }

  return {
    enabled: (id: string) => values[id],
    modified: () => patches.some(p => values[p.id] !== defaults[p.id]),
    scope: () => preview ? '预览中的更改仅在本页生效' : temporary ? '无法保存，更改仅在本页生效' : '更改自动保存在此浏览器的当前站点',
    change,
    reset: () => change(defaults),
    listeners,
    stop() {
      window.removeEventListener('storage', sync);
      listeners.clear();
    },
  };
}
export type Settings = ReturnType<typeof preferences>;
