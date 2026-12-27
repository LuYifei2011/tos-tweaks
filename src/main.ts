import { watchDialogs, type DialogPatch } from './dialogs';
import type { Patch } from './patch';
import { appLauncherSwipe } from './patches/app-launcher-swipe';
import { appLauncherSearch } from './patches/app-launcher-search';
import { appLauncherKeyboard } from './patches/app-launcher-keyboard';
import { windowSnap } from './patches/window-snap';
import { windowOverview } from './patches/window-overview';
import { fileNavigationSwipe } from './patches/file-navigation-swipe';
import { copyPath } from './patches/copy-path';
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
import { darkContrast } from './patches/dark-contrast';
import { statusSpacing } from './patches/status-spacing';
import { successMessages } from './patches/success-messages';

const modules: readonly (Patch | DialogPatch)[] = [
  appLauncherSwipe, appLauncherSearch, appLauncherKeyboard,
  windowSnap, windowOverview,
  fileNavigationSwipe, copyPath, finderShortcuts, quickLook, renameSelection, fileSizeFormat, moveToTrash,
  permanentDelete, emptyTrash, restoreFiles, replaceFile, restart, shutDown,
  statusSpacing, darkContrast, focusVisible, reducedMotion, successMessages,
];

export const patches = modules.map(patch => ({
  defaultEnabled: true,
  ...patch,
}));

export function start(enabled: Readonly<Record<string, boolean>> = {}) {
  const dialogs: DialogPatch[] = [];
  const stops: (() => void)[] = [];
  for (const patch of patches) {
    if (!(enabled[patch.id] ?? patch.defaultEnabled)) continue;
    if ('match' in patch) dialogs.push(patch);
    else {
      try {
        stops.push(patch.start());
      } catch (error) {
        console.error('[TOS Tweaks]', patch.id, error);
      }
    }
  }
  if (dialogs.length) stops.push(watchDialogs(dialogs));
  return () => {
    for (const stop of stops.splice(0).reverse()) stop();
  };
}
