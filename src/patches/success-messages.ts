import type { Patch } from '../patch';
import { watchRoots } from '../watch-roots';
import './success-messages.css';

// Leave the TOS notification stack, actionable toasts and non-success alerts alone.
const selector = 'body > .el-message[role="alert"], .x-dialog-filemanage .el-message[role="alert"]';
const mark = 'data-tos-tweaks-duplicate';

export const successMessages: Patch = {
  id: 'success-messages',
  title: '合并重复的成功提示',
  category: '易用性',
  description: '同一容器内同时出现多条相同的纯文本成功提示时只显示一条。保留错误、警告、带操作的通知和 TOS 自带的通知堆叠。',
  developedOn: '7.0.1720',
  fixtureOnly: true,
  start() {
    const alerts = new Set<HTMLElement>();
    function group() {
      const groups = new Map<Element, Set<string>>();
      for (const alert of alerts) {
        const parent = alert.parentElement;
        const message = alert.querySelector(':scope > .el-message__content');
        const text = message?.textContent?.trim();
        let duplicate = false;
        if (parent && text && !message?.childElementCount && alert.classList.contains('el-message--success') &&
            !alert.closest('.notification-stack, .notificationConstructor') &&
            !alert.querySelector(':scope > :not(.el-message__content, .el-message__icon), button, a, [tabindex]') &&
            alert.style.display !== 'none' && !alert.hidden && !/leave|closing/.test(alert.className)) {
          const seen = groups.get(parent) ?? new Set();
          duplicate = seen.has(text);
          seen.add(text);
          groups.set(parent, seen);
        }
        alert.toggleAttribute(mark, duplicate);
      }
    }
    return watchRoots(selector, alert => {
      alerts.add(alert);
      const observer = new MutationObserver(group);
      observer.observe(alert, { subtree: true, childList: true, characterData: true,
        attributeFilter: ['class', 'style', 'hidden', 'tabindex'] });
      group();
      return () => {
        observer.disconnect();
        alerts.delete(alert);
        alert.removeAttribute(mark);
        group();
      };
    });
  },
};
