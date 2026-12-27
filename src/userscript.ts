import { startSettings } from './settings';
import target from '../target.json';

export const stop = location.origin === new URL(target.origin).origin && location.pathname.startsWith('/tos/')
  ? startSettings() : undefined;
