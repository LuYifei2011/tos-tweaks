import { watchDialogs } from './dialogs';
import { moveToTrash } from './patches/move-to-trash';

export function start() {
  return watchDialogs([moveToTrash]);
}
