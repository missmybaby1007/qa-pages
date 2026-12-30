'use strict';
// 中间页 3 秒后自己跳：same 跳到完全相同的地址，chl 跳到同一路径多带 __cf_chl_tk。
(function () {
  const go = document.currentScript ? document.currentScript.dataset.go : 'same';
  let to = location.href;
  if (go === 'chl') {
    const u = new URL(location.href);
    const b = new Uint8Array(6);
    crypto.getRandomValues(b);
    u.searchParams.set('__cf_chl_tk', 'zq' + Array.from(b, (x) => x.toString(16).padStart(2, '0')).join(''));
    to = u.href;
  }
  setTimeout(() => { location.href = to; }, 3000);
})();
