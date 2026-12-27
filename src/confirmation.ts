import type { DialogPatch } from './dialogs';
import type { PatchMetadata } from './patch';
import { readSelection, selectionLabel } from './selection';
import './confirmation.css';

function singleText(dialog: Element, selector: string) {
  const nodes = dialog.querySelectorAll(selector);
  const node = nodes[0];
  if (nodes.length === 1 && node.childNodes.length === 1 && node.firstChild instanceof Text) {
    return node.firstChild;
  }
}

type Rule = {
  messages?: readonly string[];
  prompts?: readonly [heading: string, message: string][];
  counted?: (count: number) => string;
  action: string;
  question: (subject: string) => string;
  body?: string | ((message: string) => string);
};

// Keep the original warning and any consequences unless a reviewed replacement is provided.
export function confirmation(metadata: PatchMetadata, rule: Rule): DialogPatch {
  return {
    ...metadata,
    match(dialog, original) {
      const app = dialog.closest('.x-dialog-filemanage');
      if (metadata.category === '系统') {
        if (!document.querySelector('.page_main .view_desktop') ||
            dialog.closest('micro-app, .tos-dialog, [class*="x-dialog-"]')) return;
      } else if (!app) return;

      const heading = singleText(dialog, '.el-message-box__title > span:last-child');
      const message = singleText(dialog, '.el-message-box__message > p:only-child');
      const action = singleText(dialog, '.el-message-box__btns > button.el-button--primary > span');
      const cancel = singleText(dialog, '.el-message-box__btns > button:not(.el-button--primary) > span');
      if (!heading || !message || !action || !cancel || original(cancel).trim() !== '取消' ||
          dialog.querySelectorAll('.el-message-box__btns > button').length !== 2 ||
          !['确认', '确定'].includes(original(action).trim())) return;

      const caption = original(heading).trim();
      const source = original(message).trim();
      const generic = ['警告', '提示'].includes(caption);
      const exact = (generic && rule.messages?.includes(source)) ||
        rule.prompts?.some(([title, body]) => title === caption && body === source);
      if (!exact) {
        if (!generic || !app || !rule.counted) return;
        const count = readSelection(app)?.count;
        if (!count || count < 2 || rule.counted(count) !== source) return;
      }

      const title = rule.question(app ? selectionLabel(app) : '');
      const labels = new Map<Element, string>();
      const close = dialog.querySelector('.el-message-box__headerbtn');
      if ([caption, heading.data.trim()].includes(dialog.getAttribute('aria-label') ?? '')) {
        labels.set(dialog, title);
      }
      if (close && ['Close', '关闭'].includes(close.getAttribute('aria-label') ?? '')) labels.set(close, '关闭');
      const texts = new Map([[heading, title], [action, rule.action]]);
      const body = typeof rule.body === 'function' ? rule.body(source) : rule.body;
      if (body) texts.set(message, body);
      return { texts, labels };
    },
  };
}

// Only used for the exact deletion prompts listed in each rule.
export function deletionWarning(message: string) {
  return message.slice(message.search(/[？?]/) + 1);
}
