import { confirmation } from '../confirmation';

export const replaceFile = confirmation({
  id: 'replace-file',
  title: '替换同名文件',
  description: '仅在 TOS 询问是否覆盖同名文件时显示「替换」。保留自动改名和多选项窗口的原有行为。',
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
