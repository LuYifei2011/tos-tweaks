// Read only the desktop's version row. Never send resource panel data to Vite.
export function logTosVersion() {
  const selector = '.page_main .resource .device-infoline';
  function read() {
    for (const row of document.querySelectorAll(selector)) {
      if (row.querySelector(':scope > .label')?.textContent?.trim() !== 'TOS 版本') continue;
      const value = row.querySelector(':scope > .value')?.textContent?.trim();
      if (value && /^\d+\.\d+\.\d+$/.test(value)) {
        console.info('[TOS Tweaks] TOS', value);
        return true;
      }
    }
    return false;
  }
  if (read()) return () => {};
  const observer = new MutationObserver(() => {
    if (read()) stop();
  });
  observer.observe(document.body, { childList: true, characterData: true, subtree: true });
  const timer = window.setTimeout(() => {
    console.info('[TOS Tweaks] 未识别 TOS 版本');
    stop();
  }, 15000);
  function stop() {
    observer.disconnect();
    clearTimeout(timer);
  }
  return stop;
}
