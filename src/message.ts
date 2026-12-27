// Match the TOS message markup without depending on private Vue instances.
// TOS owns its stack, so position our message below it and never move its nodes.
export function createMessage() {
  const notice = document.createElement('div');
  const icon = document.createElement('i');
  const content = document.createElement('p');
  icon.setAttribute('aria-hidden', 'true');
  content.className = 'el-message__content';
  notice.append(icon, content);
  notice.style.pointerEvents = 'none';
  notice.style.zIndex = '2010';
  let timer: number | undefined;

  function position() {
    let top = 100;
    for (const message of document.querySelectorAll<HTMLElement>('body > .el-message')) {
      if (message === notice || !message.offsetHeight) continue;
      top = Math.max(top, message.offsetTop + message.offsetHeight + 16);
    }
    notice.style.top = top + 'px';
  }
  const stack = new MutationObserver(position);
  function clear() {
    clearTimeout(timer);
    stack.disconnect();
    notice.remove();
  }
  function show(type: 'success' | 'error', text: string) {
    clearTimeout(timer);
    notice.className = 'el-message el-message--' + type;
    notice.setAttribute('role', type === 'success' ? 'status' : 'alert');
    icon.className = 'el-message__icon el-icon-' + type;
    content.textContent = text;
    if (!notice.isConnected) {
      position();
      notice.classList.add('el-message-fade-enter');
      document.body.append(notice);
      stack.observe(document.body, { childList: true });
      // Resolve the initial style before starting the native enter transition.
      void notice.offsetHeight;
      notice.classList.remove('el-message-fade-enter');
    }
    timer = window.setTimeout(() => {
      notice.classList.add('el-message-fade-leave-active');
      timer = window.setTimeout(clear, 400);
    }, 2000);
  }
  return { show, clear };
}
