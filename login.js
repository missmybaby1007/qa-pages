'use strict';
(function () {
  const btn = document.getElementById('go');
  const cb = ZQ.loopbackHttp(ZQ.param('redirect_uri'));
  if (!cb) {
    btn.disabled = true;
    ZQ.show('st', '没有可用的 redirect_uri：只认 http://127.0.0.1、http://localhost、http://[::1] 上的地址。');
    return;
  }
  cb.searchParams.set('code', 'zq-' + ZQ.rand(8));
  const state = ZQ.param('state');
  if (state !== null) cb.searchParams.set('state', state);
  const target = cb.href;
  ZQ.show('to', target);
  function go() { ZQ.show('st', '正在跳回'); location.href = target; }
  btn.addEventListener('click', go);
  const auto = ZQ.delayMs(ZQ.param('auto'));
  if (auto !== null) { ZQ.show('st', auto + ' 毫秒后自动跳回（不带手势）'); setTimeout(go, auto); }
  else ZQ.show('st', '点“登录并返回”跳回（带手势）');
})();
