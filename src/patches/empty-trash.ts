import { confirmation, deletionWarning } from '../confirmation';

export const emptyTrash = confirmation({
  id: 'empty-trash',
  title: '清空回收站',
  description: '明确清空整个回收站的操作，保留原文中的恢复限制。',
  category: '文件管理',
  developedOn: '7.0.1720',
  fixtureOnly: true,
  preview: 'permanent-delete',
}, {
  messages: [
    '您确定要清空回收站吗？',
    '您确定要清空回收站吗？删除后无法恢复。',
    '您确定要清空回收站吗？此操作无法撤销。',
  ],
  action: '清空回收站',
  body: message => deletionWarning(message) || '回收站中的所有项目都将被删除。',
  question: () => '要清空回收站吗？',
});
