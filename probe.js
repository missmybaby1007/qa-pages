'use strict';
(function () {
  const btn = document.getElementById('go');
  const u = ZQ.probeUrl(ZQ.param('port'), ZQ.param('path'));
  if (!u) {
    btn.disabled = true;
    ZQ.show('st', '没有可用的 port（1～65535），或 path 不是以 / 开头的简单路径。');
    return;
  }
  ZQ.show('to', u.href);
  function run() {
    const r = ZQ.rand(4);
    ZQ.show('f', '已发，等结果');
    ZQ.show('i', '已发，等结果');
    // 不透明应答也算“到达”：只说明请求没在浏览器里被取消，不说明对方是谁。
    fetch(u.href + '?f=' + r, { mode: 'no-cors', cache: 'no-store', credentials: 'omit' })
      .then(() => ZQ.show('f', '到达（不透明应答）'))
      .catch((e) => ZQ.show('f', '没到达：' + (e && e.name ? e.name : '出错')));
    const img = new Image();
    img.onload = () => ZQ.show('i', '到达（是图片）');
    img.onerror = () => ZQ.show('i', '出错（被拒，或对方回的不是图片）');
    img.src = u.href + '?i=' + r;
    ZQ.show('st', '已发');
  }
  btn.addEventListener('click', run);
  const auto = ZQ.delayMs(ZQ.param('auto'));
  if (auto !== null) { ZQ.show('st', auto + ' 毫秒后自动发'); setTimeout(run, auto); }
  else ZQ.show('st', '点“发请求”');
})();
