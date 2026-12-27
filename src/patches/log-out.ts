import { confirmation } from '../confirmation';

export const logOut = confirmation({
  id: 'log-out',
  title: '退出登录',
  description: '在桌面登出确认框中用「退出登录」标明操作。',
  category: '系统',
  developedOn: '7.0.1720',
  preview: 'permanent-delete',
}, {
  prompts: [['登出', '您确定要退出登录吗？']],
  action: '退出登录',
  body: '再次访问 TOS 桌面时，你需要重新登录。',
  question: () => '要退出登录吗？',
});
