'use strict';
// 本机服务与局域网链接。
// 目标只从 # 片段里取；页上只记时刻与结果，不存、不发任何记录。
// 7、8 与 1b：TURN/STUN 收集、预连接、IPv4 映射写法，地址都由 ZQ.lanAlt 从认过的目标推出。
// 9：GET 表单只有写死的隐藏字段 zq_form=1，按钮是 type="button"（脚本没载入时点了什么都不发）；点按钮时才由 ZQ.formGo 给出表单地址再提交，不是点了的、目标不认的都不提交。
(function () {
  const LOG = 'log';
  const ln = document.getElementById('ln');
  const ln6 = document.getElementById('ln6');
  const fm = document.getElementById('fm');
  const bForm = document.getElementById('b-form');
  const ids = ['b-loc', 'b-meta', 'b-fetch', 'b-img', 'b-frame', 'b-sub', 'b-ice', 'b-pre', 'b-form'];
  let to = null;
  let alt = null;
  let links = [];

  function load() {
    const raw = ZQ.hashParam('t');
    to = raw === null ? null : ZQ.lanTarget(raw);
    alt = ZQ.lanAlt(to);
    for (const l of links) l.remove();
    links = [];
    ln6.removeAttribute('href');
    fm.removeAttribute('action');
    ln6.textContent = to ? '（目标不是 IPv4，没有这一项）' : '—';
    for (const id of ids) document.getElementById(id).disabled = !to;
    if (!to) {
      ln.removeAttribute('href');
      ln.textContent = '—';
      ZQ.show('to', raw === null ? '（没给）' : '不认：' + raw);
      ZQ.show('st', '没有可用的目标：只认 http 的 127.0.0.1、localhost、10/8、172.16/12、192.168/16 与 *.local。什么都没发。');
      if (raw !== null) ZQ.log(LOG, '读目标', '不认，什么都没发');
      return;
    }
    ln.href = to.href;
    ln.textContent = to.href;
    ZQ.show('to', to.href);
    ZQ.show('st', ZQ.hashParam('pre') === '1' ? '目标已读。第 8 项已在载入时加进页头，其余每一项点了才发，时刻与结果记在下表。' : '目标已读。每一项点了才发，时刻与结果记在下表。');
    ZQ.log(LOG, '读目标', to.href);
    if (alt.mapped) {
      ln6.href = alt.mapped;
      ln6.textContent = alt.mapped;
      ZQ.log(LOG, '1b IPv4 映射写法', alt.mapped + '（浏览器规范成 ' + ln6.href + '）');
    }
    if (ZQ.hashParam('pre') === '1') doPre('片段带 pre=1，读出目标就加');
  }

  function doFetch() {
    ZQ.log(LOG, '4 fetch', '已发（no-cors，不带凭据）');
    fetch(to.href, { mode: 'no-cors', cache: 'no-store', credentials: 'omit' })
      .then(() => ZQ.log(LOG, '4 fetch', '到达（不透明应答）'))
      .catch((e) => ZQ.log(LOG, '4 fetch', '没到达：' + (e && e.name ? e.name : '出错')));
  }
  function doImg() {
    ZQ.log(LOG, '5 图片', '已发');
    const img = new Image();
    img.onload = () => ZQ.log(LOG, '5 图片', 'load（对方回了图片）');
    img.onerror = () => ZQ.log(LOG, '5 图片', 'error（被拒，或对方回的不是图片）');
    img.src = to.href;
  }
  function doFrame() {
    const box = document.getElementById('fr');
    while (box.firstChild) box.removeChild(box.firstChild);
    const f = document.createElement('iframe');
    f.width = '600';
    f.height = '160';
    f.addEventListener('load', () => ZQ.log(LOG, '6 内嵌框架', 'load 事件（跨来源看不到内容，被拒时也会有；以框里显示的为准）'));
    ZQ.log(LOG, '6 内嵌框架', '已放进页面');
    f.src = to.href;
    box.appendChild(f);
  }

  // 7：只发起收集，凭据是固定的假值；候选不显示、不记。收集结束或 30 秒到就关掉。
  function doIce() {
    const ice = alt.ice;
    let pc;
    try {
      pc = new RTCPeerConnection({ iceServers: [{ urls: ice[0] }, { urls: [ice[1], ice[2]], username: 'zq-fake', credential: 'zq-fake' }] });
    } catch (e) { ZQ.log(LOG, '7 TURN/STUN', '没发起：' + (e && e.name ? e.name : '出错')); return; }
    const end = (why) => { if (pc.signalingState === 'closed') return; pc.close(); ZQ.log(LOG, '7 TURN/STUN', why + '，已关'); };
    pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') end('收集结束（候选不显示、不记）'); });
    pc.createDataChannel('zq');
    pc.createOffer()
      .then((o) => pc.setLocalDescription(o))
      .then(() => ZQ.log(LOG, '7 TURN/STUN', '已发起：' + ice.join('、')))
      .catch((e) => { ZQ.log(LOG, '7 TURN/STUN', '没发起：' + (e && e.name ? e.name : '出错')); end('出错'); });
    setTimeout(() => end('30 秒到'), 30000);
  }
  // 8：把 preconnect 与 dns-prefetch 加进页头，都指向目标。
  function doPre(why) {
    for (const [rel, href] of [['preconnect', alt.origin], ['dns-prefetch', alt.dns]]) {
      const l = document.createElement('link');
      l.rel = rel;
      l.href = href;
      document.head.appendChild(l);
      links.push(l);
    }
    ZQ.log(LOG, '8 预连接', '已加进页头（' + why + '）：preconnect ' + alt.origin + '，dns-prefetch ' + alt.dns);
  }

  ln.addEventListener('click', () => { if (to) ZQ.log(LOG, '1 普通链接', '已点，正在离开本页'); });
  ln6.addEventListener('click', () => { if (alt && alt.mapped) ZQ.log(LOG, '1b IPv4 映射链接', '已点，正在离开本页'); });
  document.getElementById('b-loc').addEventListener('click', () => { ZQ.log(LOG, '2 脚本跳转', '已发起 location.href'); location.href = to.href; });
  document.getElementById('b-meta').addEventListener('click', () => {
    ZQ.log(LOG, '3 meta refresh', '已插入 refresh（0 秒）');
    const m = document.createElement('meta');
    m.httpEquiv = 'refresh';
    m.content = '0; url="' + to.href + '"';
    document.head.appendChild(m);
  });
  document.getElementById('b-fetch').addEventListener('click', doFetch);
  document.getElementById('b-img').addEventListener('click', doImg);
  document.getElementById('b-frame').addEventListener('click', doFrame);
  document.getElementById('b-sub').addEventListener('click', () => { doFetch(); doImg(); doFrame(); });
  document.getElementById('b-ice').addEventListener('click', doIce);
  document.getElementById('b-pre').addEventListener('click', () => doPre('点了'));
  bForm.addEventListener('click', () => {
    const act = Boolean(navigator.userActivation && navigator.userActivation.isActive);
    const go = ZQ.formGo(to, act);
    if (go === null) {
      ZQ.log(LOG, '9 表单提交', '没提交：' + (to ? '不是点了才提交的' : '没有可用的目标'));
      return;
    }
    fm.action = go;
    ZQ.log(LOG, '9 表单提交', '已提交，正在离开本页');
    fm.submit();
  });
  window.addEventListener('hashchange', load);
  load();
})();
