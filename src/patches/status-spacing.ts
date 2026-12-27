import type { Patch } from '../patch';
import { watchRoots } from '../watch-roots';
import './status-spacing.css';

export const statusSpacing: Patch = {
  id: 'status-spacing',
  title: '统一状态栏间距',
  category: '文件管理',
  description: '统一总数和已选数量的冒号与间距。在支持自动间距的浏览器中，为中西文混排的界面标题留出间隔。',
  developedOn: '7.0.1720',
  preview: 'file-size-format',
  start() {
    const mark = 'data-tos-tweaks-spacing';
    document.documentElement.setAttribute(mark, '');
    const stop = watchRoots('.x-dialog-filemanage #fileListFooter', footer => {
      const edits = new Map<Text, [string, string]>();
      function update() {
        for (const [node, [source, value]] of edits) {
          if (node.data !== value) edits.delete(node);
          else if (node.parentElement?.parentElement !== footer) {
            node.data = source;
            edits.delete(node);
          }
        }
        for (const span of footer.querySelectorAll(':scope > span')) {
          const node = span.firstChild;
          if (!(node instanceof Text) || span.childNodes.length !== 1) continue;
          const match = node.data.match(/^\s*(总数|已选择的项目)\s*[:：]\s*(\d+)\s*$/);
          if (!match) continue;
          const value = match[1] + '：' + match[2];
          if (node.data === value) continue;
          edits.set(node, [node.data, value]);
          node.data = value;
        }
      }
      const observer = new MutationObserver(update);
      observer.observe(footer, { childList: true, characterData: true, subtree: true });
      update();
      return () => {
        observer.disconnect();
        for (const [node, [source, value]] of edits) if (node.data === value) node.data = source;
      };
    });
    return () => { stop(); document.documentElement.removeAttribute(mark); };
  },
};
