import { start } from './main';
import target from '../target.json';

export const stop = location.origin === new URL(target.origin).origin && location.pathname.startsWith('/tos/')
  ? start() : undefined;
