import { stop as stopPatches } from '../src/userscript';
import { logTosVersion } from './version';

const stopVersion = stopPatches && logTosVersion();
export function stop() {
  stopVersion?.();
  stopPatches?.();
}
