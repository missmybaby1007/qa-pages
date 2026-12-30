'use strict';
// 自定义协议链接：应用链接、登录完成后的协议回调、没有对应应用的协议链接。只认 ZQ.appLink 认的两类协议。
(function () {
  const LOG = 'log';
  const def = { h: 'zqnone' + ZQ.rand(4) + '://zq' };
  const bad = [];
  const got = {};
  for (const k of ['a', 'b', 'h']) {
    const el = document.getElementById(k);
    const raw = ZQ.param(k);
    const u = ZQ.appLink(raw === null ? def[k] || '' : raw);
    if (u) {
      got[k] = u.href;
      el.href = u.href;
      el.textContent = u.href;
      el.addEventListener('click', () => ZQ.log(LOG, '点链接 ' + k, '已点'));
    } else {
      el.removeAttribute('href');
      el.textContent = raw === null ? '（没给）' : '（不认）';
      if (raw !== null) bad.push(k);
    }
  }
  const tw = document.getElementById('tw');
  function jump(why) { ZQ.log(LOG, why, '已发起 location.href = a'); location.href = got.a; }
  function twice(why) { jump(why + ' 第 1 次'); setTimeout(() => jump(why + ' 第 2 次'), 800); }
  tw.disabled = !got.a;
  tw.addEventListener('click', () => twice('点后连跳（带手势）'));
  const auto = ZQ.delayMs(ZQ.param('auto'));
  const tws = ZQ.delayMs(ZQ.param('twice'));
  if (got.a && auto !== null) setTimeout(() => jump('自动跳（不带手势）'), auto);
  if (got.a && tws !== null) setTimeout(() => twice('自动连跳（不带手势）'), tws);
  ZQ.show('st', bad.length ? '不认的参数：' + bad.join('、') : (got.a ? '点链接或按钮' : '没给 a，只有 h 可点'));
})();
