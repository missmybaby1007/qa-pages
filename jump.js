'use strict';
(function () {
  const btn = document.getElementById('go');
  const ln = document.getElementById('ln');
  const to = ZQ.loopbackHttp(ZQ.param('to'));
  if (!to) {
    btn.disabled = true;
    ln.removeAttribute('href');
    ZQ.show('st', '没有可用的 to：只认 http://127.0.0.1、http://localhost、http://[::1] 上的地址。');
    return;
  }
  ln.href = to.href;
  ln.textContent = to.href;
  function go() { ZQ.show('st', '正在跳转'); location.href = to.href; }
  btn.addEventListener('click', go);
  const auto = ZQ.delayMs(ZQ.param('auto'));
  if (auto !== null) { ZQ.show('st', auto + ' 毫秒后自动整页跳转（不带手势）'); setTimeout(go, auto); }
  else ZQ.show('st', '点链接，或点“整页跳过去”');
})();
