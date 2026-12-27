import nacl from 'tweetnacl';

if (location.origin === __NAS__ && location.pathname.startsWith('/tos/')) {
  const key = new Uint8Array(__PUBLIC_KEY__);
  let current, revision = '', style;
  function apply(response) {
    const { payload, signature } = JSON.parse(response);
    if (!nacl.sign.detached.verify(new TextEncoder().encode(payload), new Uint8Array(signature), key)) {
      throw Error('本机构建签名不匹配，请重新安装开发脚本');
    }
    const { rev, code, css } = JSON.parse(payload);
    if (rev === revision) return;
    // Only the signed, local development build reaches this point.
    const mount = new Function(code + '\nreturn TosLive.stop;');
    current?.();
    style?.remove();
    current = mount();
    style = document.createElement('style');
    style.textContent = css;
    document.head.append(style);
    revision = rev;
    console.info('[TOS Tweaks] 已更新', rev);
  }
  function poll() {
    GM_xmlhttpRequest({
      method: 'GET', url: __ENDPOINT__ + '?rev=' + revision,
      anonymous: true, timeout: 8000, redirect: 'error',
      onload(result) {
        if (result.status === 200) {
          try { apply(result.responseText); }
          catch (error) { console.error('[TOS Tweaks]', error); }
        }
        setTimeout(poll, result.status >= 400 ? 5000 : 1500);
      },
      onerror: () => setTimeout(poll, 5000),
      ontimeout: () => setTimeout(poll, 5000),
    });
  }
  poll();
}
