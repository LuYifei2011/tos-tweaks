import { watchHorizontalGesture } from '../horizontal-gesture';
import { launcherSelector, pagination } from '../launcher';
import { watchRoots } from '../watch-roots';
import type { Patch } from '../patch';

export const appLauncherSwipe: Patch = {
  id: 'app-launcher-swipe',
  title: '双指横滑翻页',
  description: '在应用网格中用触摸板左右滑动，每次手势翻一页。保留纵向滚动和缩放。',
  category: '所有应用',
  developedOn: '7.0.1720',
  start() {
    return watchRoots(launcherSelector, launcher => {
      let pager: ReturnType<typeof pagination>;
      return watchHorizontalGesture(launcher, direction => {
        if (pager) pager.dots[pager.index + direction]?.click();
      }, () => {
        pager = pagination(launcher);
        return !!pager && pager.dots.length > 1;
      });
    });
  },
};
