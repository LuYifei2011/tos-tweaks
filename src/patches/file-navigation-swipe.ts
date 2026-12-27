import { blocked } from '../desktop';
import { enabled, fileManager, historyButtons } from '../files';
import { watchHorizontalGesture } from '../horizontal-gesture';
import { watchRoots } from '../watch-roots';
import type { Patch } from '../patch';

export const fileNavigationSwipe: Patch = {
  id: 'file-navigation-swipe',
  title: '双指横滑浏览目录',
  description: '在文件管理器内用触摸板横滑后退或前进。保留表格的横向滚动。',
  category: '文件管理',
  developedOn: '7.0.1720',
  start() {
    return watchRoots(fileManager, manager => {
      let history: ReturnType<typeof historyButtons>;
      return watchHorizontalGesture(manager, direction => {
        if (!history) return;
        const control = direction < 0 ? history.back : history.forward;
        if (enabled(control)) control.click();
      }, () => {
        history = historyButtons(manager);
        return !!history && !blocked();
      });
    });
  },
};
