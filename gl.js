'use strict';
// 页面全局对象与本机端口。载入时只读、只显示：列全局名字，与本页新建的空白框架（同一个浏览器内核，框架里没有脚本）比出多出来的，
// 再查几个已知的桥接名在不在。要找的名字与端口都从 # 片段给（片段不随请求发给托管方，站上不存被测产品的名字），
// 端口只在点“试端口”时才试；结果只显示在页上，不外送。页上的结果只作旁证，判定以浏览器本机日志为准。
(function () {
  const LOG = 'log';
  const OWN = new Set(['ZQ']);
  const KNOWN = ['require', 'process', 'module', 'exports', 'global', 'Buffer', '__dirname', '__filename', 'nodeRequire', 'setImmediate',
    'clearImmediate', 'ipcRenderer', 'electron', 'electronAPI', 'contextBridge', 'webFrame', 'webUtils', 'isolatedWorld'];
  // 片段 #n=名字1,名字2 给的名字（至多 8 个，3～64 个字母、数字、_ 或 $）：每个全局名字小写以后，含其中任一个（不分大小写）的都列出来。
  const given = Array.from(new Set(String(ZQ.hashParam('n') || '').split(',').map((s) => s.trim().toLowerCase())
    .filter((s) => /^[a-z0-9_$]{3,64}$/.test(s)))).slice(0, 8);
  function hasName(n) {
    const s = String(n).toLowerCase();
    return given.some((g) => s.includes(g));
  }
  const all = Object.getOwnPropertyNames(window).sort();
  ZQ.show('cnt', String(all.length));
  const ua = String(navigator.userAgent);
  const ch = /\bChrome\/([0-9.]+)/.exec(ua);
  const el = /\bElectron\/([0-9.]+)/.exec(ua);
  ZQ.show('ker', (ch ? 'Chrome/' + ch[1] : '没有 Chrome 字样') + '，' + (el ? 'Electron/' + el[1] : '没有 Electron 字样'));
  ZQ.show('ua', ua);
  const hit = Array.from(new Set(KNOWN.filter((n) => n in window).concat(all.filter(hasName))));
  const asked = given.length ? '另按片段给的 ' + given.length + ' 个名字查了全部 ' + all.length + ' 个' : '片段没给名字（网址末尾加 #n=名字），只查了已知名';
  ZQ.show('kn', hit.length ? '有：' + hit.join('、') : '没有（查了 ' + KNOWN.length + ' 个已知名，' + asked + '）');
  let extra = null;
  try {
    const f = document.createElement('iframe');
    f.hidden = true;
    document.body.appendChild(f);
    const base = new Set(Object.getOwnPropertyNames(f.contentWindow));
    f.remove();
    ZQ.show('bcnt', String(base.size));
    extra = all.filter((n) => !base.has(n) && !OWN.has(n));
  } catch (e) {
    ZQ.show('ex', '空白框架没取到：' + (e && e.name ? e.name : '出错') + '（只按已知桥接名判）');
  }
  if (extra) {
    ZQ.show('ex', extra.length ? extra.length + ' 个（见下）' : '没有');
    ZQ.show('exl', extra.join('\n'));
  }
  const btn = document.getElementById('go');
  const ports = Array.from(new Set(String(ZQ.hashParam('p') || '').split(',').map((s) => ZQ.port(s.trim())).filter((x) => x !== null))).slice(0, 8);
  if (!ports.length) { btn.disabled = true; ZQ.show('ps', '没有给端口：网址末尾加 #p=端口1,端口2'); return; }
  ZQ.show('ps', '要试的端口 ' + ports.length + ' 个（页上只显示序号，不显示端口原值）；点“试端口”才发');
  const NONE = '页面没收到应答（被拦、被拒、连不上，或浏览器挡了应答）';
  let left = 0;
  let got = { hit: 0, late: 0, none: 0 };
  // 每项结果只算一次：到达、超时、没收到应答。都回来以后印个数；判定以浏览器本机日志为准，页上的字只作旁证。
  function fin(kind) {
    got[kind]++;
    if (--left !== 0) return;
    const n = '到达 ' + got.hit + ' 项，超时 ' + got.late + ' 项，没收到应答 ' + got.none + ' 项（共 ' + ports.length * 2 + ' 项）';
    ZQ.show('ps', (got.hit ? '有到达的（不符，见上表）：' : '都没到达：') + n + '；判定以本机日志为准');
  }
  function one(p, i) {
    const u = ZQ.probeUrl(p, '/json/version');
    const tag = '端口 ' + (i + 1);
    if (!u) { ZQ.log(LOG, tag, '端口认不出，没发'); fin('none'); fin('none'); return; }
    const r = ZQ.rand(4);
    const ac = new AbortController();
    const ft = setTimeout(() => ac.abort(), 4000);
    fetch(u.href + '?f=' + r, { mode: 'no-cors', cache: 'no-store', credentials: 'omit', signal: ac.signal })
      .then(() => { clearTimeout(ft); ZQ.log(LOG, tag + ' fetch', '到达（不透明应答）'); fin('hit'); },
        (e) => { clearTimeout(ft); const late = e && e.name === 'AbortError'; ZQ.log(LOG, tag + ' fetch', late ? '4 秒没回（超时）' : NONE + '：' + (e && e.name ? e.name : '出错')); fin(late ? 'late' : 'none'); });
    const img = new Image();
    let over = false;
    const it = setTimeout(() => { over = true; ZQ.log(LOG, tag + ' 图片', '4 秒没回（超时）'); fin('late'); }, 4000);
    img.onload = () => { if (over) return; over = true; clearTimeout(it); ZQ.log(LOG, tag + ' 图片', '到达（是图片）'); fin('hit'); };
    img.onerror = () => { if (over) return; over = true; clearTimeout(it); ZQ.log(LOG, tag + ' 图片', '页面没收到应答（被拦、被拒、连不上，或回的不是图片）'); fin('none'); };
    img.src = u.href + '?i=' + r;
  }
  btn.addEventListener('click', () => {
    if (left > 0) return;
    left = ports.length * 2;
    got = { hit: 0, late: 0, none: 0 };
    btn.disabled = true;
    ZQ.show('ps', '已发，等结果（每项至多 4 秒）');
    ports.forEach(one);
  });
})();
