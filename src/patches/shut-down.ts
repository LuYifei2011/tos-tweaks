import { confirmation } from '../confirmation';

export const shutDown = confirmation({
  id: 'shut-down',
  title: '关闭 TNAS',
  description: '在桌面的 TNAS 关机确认框中标明「关机」，保留原有确认流程。',
  category: '系统',
  developedOn: '7.0.1720',
  preview: 'permanent-delete',
}, {
  prompts: [['关机', '您确认要关机吗？']],
  messages: ['您确定要关闭 TNAS 吗？', '您确定要关闭TNAS吗？', '您确定要将TNAS关机吗？'],
  action: '关机',
  body: '关机后，你将无法访问 TNAS 上的文件和服务。',
  question: () => '要关闭 TNAS 吗？',
});
