import { confirmation } from '../confirmation';
import './move-to-trash.css';

export const moveToTrash = confirmation({
  id: 'move-to-trash',
  title: '移到回收站',
  description: '在可恢复的删除提示中显示文件名或项目数，并明确说明如何恢复。保留原按钮和焦点。',
  category: '文件管理',
  developedOn: '7.0.1720',
}, {
  messages: ['您确定要删除所选文件吗？删除后可在回收站中恢复。'],
  counted: count => `您确定要删除所选的 ${count} 项文件吗？删除后可在回收站中恢复。`,
  action: '移到回收站',
  question: subject => '要将' + subject + '移到回收站吗？',
  body: '你可以从回收站中恢复所选文件。',
});
