import { confirmation, deletionWarning } from '../confirmation';

export const permanentDelete = confirmation({
  id: 'permanent-delete',
  title: '永久删除',
  description: '仅当原文明确说明永久删除时，标出所选项目及「永久删除」按钮，保留不可恢复的警告。',
  category: '文件管理',
  developedOn: '7.0.1720',
}, {
  counted: count => `您确定要永久删除所选的 ${count} 项文件吗？删除后将无法恢复。`,
  messages: [
    '您确定要永久删除所选文件吗？删除后将无法恢复。',
    '您确定要永久删除所选文件吗？删除后无法恢复。',
    '您确定要永久删除所选文件吗？此操作无法撤销。',
    '您确定要彻底删除所选文件吗？删除后无法恢复。',
  ],
  action: '永久删除',
  body: deletionWarning,
  question: subject => '要永久删除' + subject + '吗？',
});
