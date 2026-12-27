import { confirmation } from '../confirmation';

export const replaceFile = confirmation({
  id: 'replace-file',
  title: '替换同名文件',
  description: '同名文件冲突时，用「替换」说明操作。跳过含有多个处理选项的窗口。',
  category: '文件管理',
  developedOn: '7.0.1720',
  fixtureOnly: true,
  preview: 'permanent-delete',
}, {
  messages: ['目标位置已存在同名文件，是否替换？', '文件已存在，是否覆盖？', '目标文件夹中已存在同名文件，是否覆盖？'],
  action: '替换',
  body: '现有文件将被覆盖。',
  question: () => '要替换现有文件吗？',
});
