import { confirmation } from '../confirmation';

export const restart = confirmation({
  id: 'restart',
  title: '重新启动 TNAS',
  description: '在桌面的 TNAS 重启确认框中标明「重新启动」，保留原有确认流程。',
  category: '系统',
  developedOn: '7.0.1720',
  preview: 'permanent-delete',
}, {
  prompts: [['重新启动', '您确认要重启设备吗？']],
  messages: ['您确定要重新启动 TNAS 吗？', '您确定要重新启动TNAS吗？', '您确定要重启TNAS吗？'],
  action: '重新启动',
  body: '重新启动期间，TNAS 将暂时无法访问。',
  question: () => '要重新启动 TNAS 吗？',
});
