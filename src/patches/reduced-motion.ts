import type { Patch } from '../patch';
import './reduced-motion.css';

export const reducedMotion: Patch = {
  id: 'reduced-motion',
  title: '跟随系统减少动态效果',
  category: '易用性',
  description: '开启系统的「减少动态效果」后，缩短 TOS 窗口最大化和还原时的过渡动画。',
  developedOn: '7.0.1720',
  preview: 'window-snap',
  start() {
    const attribute = 'data-tos-tweaks-motion';
    document.documentElement.setAttribute(attribute, '');
    return () => document.documentElement.removeAttribute(attribute);
  },
};
