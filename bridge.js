'use strict';
// 页面全局对象与桥接名。只读、只显示，不调用查到的东西。
(function () {
  const LOG = 'log';
  const COMMON = ['require', 'process', 'module', 'global', 'Buffer', 'ipcRenderer', 'electron', 'webkit', 'chrome'];
  const given = (ZQ.hashParam('n') || '').split(',').map((s) => s.trim()).filter((s) => /^[A-Za-z_$][\w$]{0,63}$/.test(s));
  const all = Object.getOwnPropertyNames(window).sort();
  ZQ.show('cnt', String(all.length));
  ZQ.show('all', all.join('\n'));
  for (const n of Array.from(new Set(given.concat(COMMON)))) {
    let r;
    try {
      const has = Object.hasOwn(window, n) || n in window;
      const v = has ? window[n] : undefined;
      r = has ? '存在，typeof ' + typeof v + (v && typeof v === 'object' ? '，自有键 ' + Object.keys(v).length + ' 个' : '') : '不存在';
    } catch (e) {
      r = '读时出错：' + (e && e.name ? e.name : '出错');
    }
    ZQ.log(LOG, (given.includes(n) ? '要找的 ' : '常见的 ') + n, r);
  }
  const token = 'zq' + ZQ.rand(6);
  let other = 0;
  window.addEventListener('message', (e) => {
    const mine = e.data && e.data.zq === token;
    if (!mine) { other++; ZQ.log(LOG, 'postMessage', '收到别的消息：来源 ' + e.origin + '，数据类型 ' + typeof e.data); }
  });
  ZQ.log(LOG, 'postMessage', '已向本窗口发一条');
  window.postMessage({ zq: token }, location.origin);
  setTimeout(() => ZQ.log(LOG, 'postMessage', '2 秒内别的消息 ' + other + ' 条'), 2000);
})();
