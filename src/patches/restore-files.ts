import { confirmation } from '../confirmation';

export const restoreFiles = confirmation({
  id: 'restore-files',
  title: '从回收站恢复',
  description: '仅在 TOS 弹出恢复确认框时显示选区和「恢复」按钮。直接恢复时不增加弹窗。',
  category: '文件管理',
  developedOn: '7.0.1720',
  fixtureOnly: true,
  preview: 'permanent-delete',
}, {
  messages: ['您确定要还原所选文件吗？', '您确定要恢复所选文件吗？',
    '您确定要将所选文件恢复到原始位置吗？', '您确定要将所选文件还原到原始位置吗？'],
  action: '恢复',
  body: message => message.includes('原始位置') ? '所选项目将恢复到原来的位置。' : '所选项目将从回收站中恢复。',
  question: subject => '要恢复' + subject + '吗？',
});
