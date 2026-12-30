'use strict';
(function () {
  const SCOPE = new URL('./', location.href).href;
  // 各槽的应答方式。文件名只在 Content-Disposition 里，网址只带槽名。
  const SLOTS = {
    big: { size: 100000000, rate: 4000000 },
    nt: { size: 2000000 },
    slow: { size: 2000000, wait: 5000 },
    m200a: { size: 1000000, mid: { code: 200, go: 'same' } },
    m200b: { size: 1000000, mid: { code: 200, go: 'chl' } },
    m403a: { size: 1000000, mid: { code: 403, go: 'same' } },
    m403b: { size: 1000000, mid: { code: 403, go: 'chl' } },
    m200c: { size: 1000000, mid: { code: 200, go: 'same' } },
    two1: { size: 8000000, rate: 500000 },
    two2: { size: 2000000, rate: 500000, chunked: true },
    fail: { size: 4000000, rate: 2000000, failAt: 2000000 },
    unk: { size: 6000000, rate: 1000000, chunked: true },
  };
  const links = () => Array.from(document.querySelectorAll('a[data-slot]'));
  function disable() { for (const a of links()) a.removeAttribute('href'); }

  async function prepare() {
    disable();
    ZQ.show('st', '准备中');
    const r = ZQ.rand(4);
    const store = ZQDL.makeStore(SCOPE);
    const rows = [];
    for (const [slot, c] of Object.entries(SLOTS)) {
      const cfg = Object.assign({ name: 'zq521-' + r + '-' + slot + '.bin' }, c);
      await store.put('cfg/' + slot, cfg);
      await store.del('seen/' + slot);
      rows.push(slot + ' → ' + cfg.name);
    }
    for (const a of links()) a.href = 'x/' + a.dataset.slot;
    ZQ.show('names', rows.join('\n'));
    ZQ.show('rand', r);
    ZQ.show('st', '已准备（随机串 ' + r + '）。每次载入本页或点“准备（重置）”都会换新随机串，中间页也跟着重置；中间页每个只给一次页面。');
  }

  async function start() {
    disable();
    if (!('serviceWorker' in navigator) || !('caches' in self)) { ZQ.show('st', '不可用：这个浏览器没有 Service Worker 或 Cache Storage。只有“真文件”两项能做。'); return; }
    try {
      await navigator.serviceWorker.register('sw.js', { scope: './' });
      await navigator.serviceWorker.ready;
      await prepare();
    } catch (e) {
      ZQ.show('st', 'Service Worker 不可用：' + (e && e.name ? e.name : '出错') + '。只有“真文件”两项能做。');
    }
  }

  async function unregister() {
    disable();
    // 只注销本目录的这一个：同一来源下别的页面注册的不动。
    for (const reg of await navigator.serviceWorker.getRegistrations()) if (reg.scope === SCOPE) await reg.unregister();
    await caches.delete(ZQDL.STORE);
    ZQ.show('st', '已注销本页的 Service Worker、删掉 Cache Storage。测完请关掉这个标签页，别再刷新或回到本页：一载入就会重新注册。');
  }

  document.getElementById('prep').addEventListener('click', () => { prepare().catch((e) => ZQ.show('st', '准备失败：' + e.name)); });
  document.getElementById('unreg').addEventListener('click', () => { unregister().catch((e) => ZQ.show('st', '注销失败：' + e.name)); });
  start();
})();
