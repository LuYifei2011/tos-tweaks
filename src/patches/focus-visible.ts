import type { Patch } from '../patch';
import './focus-visible.css';

export const focusVisible: Patch = {
  id: 'focus-visible',
  title: '突出键盘焦点',
  category: '易用性',
  description: '用 Tab 键在程序坞和文件管理器工具栏间移动时，为聚焦的图标添加轮廓。',
  developedOn: '7.0.1720',
  preview: 'file-size-format',
  start() {
    const attribute = 'data-tos-tweaks-focus';
    document.documentElement.setAttribute(attribute, '');
    return () => document.documentElement.removeAttribute(attribute);
  },
};
