import { watchDialogs, type DialogPatch } from './dialogs';
import type { Patch } from './patch';
import { appLauncherSwipe } from './patches/app-launcher-swipe';
import { appLauncherSearch } from './patches/app-launcher-search';
import { appLauncherKeyboard } from './patches/app-launcher-keyboard';
import { windowSnap } from './patches/window-snap';
import { windowOverview } from './patches/window-overview';
import { fileNavigationSwipe } from './patches/file-navigation-swipe';
import { copyPath } from './patches/copy-path';
import { macFileShortcuts } from './patches/mac-file-shortcuts';
import { finderShortcuts } from './patches/finder-shortcuts';
import { moveToTrash } from './patches/move-to-trash';
import { fileSizeFormat } from './patches/file-size-format';
import { focusVisible } from './patches/focus-visible';
import { reducedMotion } from './patches/reduced-motion';
import { renameSelection } from './patches/rename-selection';
import { quickLook } from './patches/quick-look';
import { permanentDelete } from './patches/permanent-delete';
import { emptyTrash } from './patches/empty-trash';
import { restoreFiles } from './patches/restore-files';
import { replaceFile } from './patches/replace-file';
import { restart } from './patches/restart';
import { shutDown } from './patches/shut-down';
import { logOut } from './patches/log-out';
import { darkContrast } from './patches/dark-contrast';
import { statusSpacing } from './patches/status-spacing';
import { successMessages } from './patches/success-messages';

const modules: readonly (Patch | DialogPatch)[] = [
  appLauncherSwipe, appLauncherSearch, appLauncherKeyboard,
  windowSnap, windowOverview,
  fileNavigationSwipe, copyPath, finderShortcuts, macFileShortcuts, quickLook, renameSelection, fileSizeFormat, moveToTrash,
  permanentDelete, emptyTrash, restoreFiles, replaceFile, restart, shutDown, logOut,
  statusSpacing, darkContrast, focusVisible, reducedMotion, successMessages,
];

export const patches = modules.map(patch => ({
  defaultEnabled: true,
  ...patch,
}));

// Keep unrelated patches running (e.g. a snapped window) when a switch changes.
export function createRuntime() {
  const running = new Map<string, () => void>();
  let dialogs: DialogPatch[] = [];
  let stopDialogs: (() => void) | undefined;
  function apply(enabled: Readonly<Record<string, boolean>>) {
    const next: DialogPatch[] = [];
    for (const patch of patches) {
      const on = enabled[patch.id] ?? patch.defaultEnabled;
      if ('match' in patch) {
        if (on) next.push(patch);
        continue;
      }
      const stop = running.get(patch.id);
      try {
        if (on && !stop) running.set(patch.id, patch.start());
        if (!on && stop) {
          running.delete(patch.id);
          stop();
        }
      } catch (error) {
        console.error('[TOS Tweaks]', patch.id, error);
      }
    }
    if (dialogs.length !== next.length || next.some((item, i) => item !== dialogs[i])) {
      stopDialogs?.();
      dialogs = next;
      stopDialogs = next.length ? watchDialogs(next) : undefined;
    }
  }
  function stop() {
    stopDialogs?.();
    dialogs = [];
    stopDialogs = undefined;
    for (const dispose of [...running.values()].reverse()) dispose();
    running.clear();
  }
  return { apply, stop };
}

export function start(enabled: Readonly<Record<string, boolean>> = {}) {
  const runtime = createRuntime();
  runtime.apply(enabled);
  return runtime.stop;
}
