'use strict';
// 登录状态页。网址带 #w=1 时写一项只属于本页路径的第一方记录（名字 zqck，值是这次新生成的随机标记，15 分钟后过期，只走 https），
// 写完马上读回来，自己比读回的与这次写的是否相同；写、读都做完以后把片段从地址栏去掉（只换地址栏，不重新载入、不发请求），
// 地址栏留下的就是不带片段的同一网址，刷新或再开都只读。不带片段时只读不写。结果只用 textContent 显示在页上，不发请求，不外送。
(function () {
  const NAME = 'zqck';
  const AGE = 900;
  // 从 document 的那一串里找名字正好是 zqck 的第一项：没有给 null；有、但值不是 12 位小写十六进制的给空串。
  function pick(raw) {
    for (const part of String(raw || '').split(';')) {
      const i = part.indexOf('=');
      if (i < 0 || part.slice(0, i).trim() !== NAME) continue;
      const v = part.slice(i + 1).trim();
      return /^[0-9a-f]{12}$/.test(v) ? v : '';
    }
    return null;
  }
  const path = location.pathname;
  const page = location.origin + path;
  // 页上只显示路径（主机名里有托管账户名，念读与记录里都不带它）；指纹按主机名加路径算，只取 5 位，两边比指纹就知道是不是同一网址
  ZQ.show('url', path);
  ZQ.show('fp', ZQ.sha256hex(page).slice(0, 5));
  if (location.protocol.slice(0, -1) !== 'https') { ZQ.show('st', '不是 https：本页不写也不判'); return; }
  if (!/^\/[A-Za-z0-9._~\/-]{0,200}$/.test(path)) { ZQ.show('st', '本页路径认不出：不写也不判'); return; }
  let m = null;
  if (ZQ.hashParam('w') === '1') {
    m = ZQ.rand(6);
    const line = NAME + '=' + m + '; Max-Age=' + AGE + '; Path=' + path + '; Secure; SameSite=Lax';
    document.cookie = line;
  }
  const raw = document.cookie;
  const v = pick(raw);
  ZQ.show('st', v ? '已登录（标记 ' + v + '）' : v === '' ? '有名字相同的一项，但值认不出' : '未登录');
  const had = location.hash !== '';
  if (had) history.replaceState(null, '', path + location.search);
  const cut = had ? (location.hash === '' ? '；网址里的片段已去掉' : '；网址里的片段没去掉') : '';
  const back = v === m ? '读回与这次写入相同' : v ? '读回与这次写入不同（读回的是 ' + v + '）' : v === '' ? '读回与这次写入不同（读回的值认不出）' : '读回与这次写入不同（什么也没读回）';
  ZQ.show('wr', m === null ? '这次只读，没有写' + cut : '这次写入的标记：' + m + '；' + back + cut);
})();
