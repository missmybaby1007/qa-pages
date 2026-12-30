'use strict';
// 各页共用的小函数。不发请求，不存数据。
(function (g) {
  const LOOP = new Set(['127.0.0.1', 'localhost', '[::1]']);
  // 应用链接只认两类协议：测试要用的三个应用协议（比对协议名的 SHA-256，名字不写进站点），
  // 与 zq 开头、没有程序认领的测试协议。别的一律不认，免得这一页被拿去把公网地址交给本机别的程序。
  const APP = new Set([
    '57de4cf40144bdf7d00010f2f5557a7d642c2b9705309bfade167dd313e2ca93',
    'c857d09db23e6822e3600bc06ad8d58f92ed62bc8efd81c753f77048662cb97d',
    'c58b68cfe74a4561f0884de806c4fb99730aeb2eeffc7a2b50773392a6fda6d2',
  ]);
  const TEST_SCHEME = /^zq[a-z0-9]{1,30}$/;
  // 同步的 SHA-256，只用来比对 ASCII 的协议名。
  const K = [];
  const H0 = [];
  (function () {
    const frac = (x) => ((x - Math.floor(x)) * 4294967296) >>> 0;
    for (let n = 2, i = 0; i < 64; n++) {
      let p = true;
      for (let d = 2; d * d <= n; d++) if (n % d === 0) { p = false; break; }
      if (!p) continue;
      if (i < 8) H0.push(frac(Math.pow(n, 1 / 2)));
      K.push(frac(Math.pow(n, 1 / 3)));
      i++;
    }
  })();
  function sha256hex(ascii) {
    const bytes = [];
    for (let i = 0; i < ascii.length; i++) bytes.push(ascii.charCodeAt(i) & 255);
    const bits = bytes.length * 8;
    bytes.push(128);
    while (bytes.length % 64 !== 56) bytes.push(0);
    for (let i = 7; i >= 0; i--) bytes.push(i >= 4 ? 0 : (bits >>> (i * 8)) & 255);
    const h = H0.slice();
    const w = new Array(64);
    const ror = (x, n) => (x >>> n) | (x << (32 - n));
    for (let o = 0; o < bytes.length; o += 64) {
      for (let i = 0; i < 16; i++) w[i] = (bytes[o + 4 * i] << 24) | (bytes[o + 4 * i + 1] << 16) | (bytes[o + 4 * i + 2] << 8) | bytes[o + 4 * i + 3];
      for (let i = 16; i < 64; i++) {
        const s0 = ror(w[i - 15], 7) ^ ror(w[i - 15], 18) ^ (w[i - 15] >>> 3);
        const s1 = ror(w[i - 2], 17) ^ ror(w[i - 2], 19) ^ (w[i - 2] >>> 10);
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
      }
      let [a, b, c, d, e, f, g2, hh] = h;
      for (let i = 0; i < 64; i++) {
        const t1 = (hh + (ror(e, 6) ^ ror(e, 11) ^ ror(e, 25)) + ((e & f) ^ (~e & g2)) + K[i] + w[i]) | 0;
        const t2 = ((ror(a, 2) ^ ror(a, 13) ^ ror(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
        hh = g2; g2 = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
      }
      const v = [a, b, c, d, e, f, g2, hh];
      for (let i = 0; i < 8; i++) h[i] = (h[i] + v[i]) | 0;
    }
    return h.map((x) => (x >>> 0).toString(16).padStart(8, '0')).join('');
  }
  // 只认 http 的回环地址，不带用户名与口令；其余一律不认，免得这几页被拿去跳到别处。
  function loopbackHttp(s) {
    let u;
    try { u = new URL(String(s)); } catch (e) { return null; }
    if (u.protocol !== 'http:' || !LOOP.has(u.hostname) || u.username || u.password) return null;
    return u;
  }
  function appLink(s) {
    let u;
    try { u = new URL(String(s)); } catch (e) { return null; }
    const sc = u.protocol.slice(0, -1);
    if (!/^[a-z][a-z0-9+.-]{1,63}$/.test(sc) || u.username || u.password) return null;
    // 值里再套 http(s) 地址或 UNC 路径的也不认。
    if (/https?:|%5c/i.test(u.href) || Array.from(u.href).some((c) => c.charCodeAt(0) === 92)) return null;
    return TEST_SCHEME.test(sc) || APP.has(sha256hex(sc)) ? u : null;
  }
  // 本机服务与局域网目标：只认 http 的 127.0.0.1、localhost、10/8、172.16/12、192.168/16、*.local。
  function lanTarget(s) {
    let u;
    try { u = new URL(String(s)); } catch (e) { return null; }
    if (u.protocol !== 'http:' || u.username || u.password) return null;
    const h = u.hostname;
    if (h === '127.0.0.1' || h === 'localhost') return u;
    const m = /^(\d+)\.(\d+)\.(\d+)\.(\d+)$/.exec(h);
    if (m) {
      const a = Number(m[1]), b = Number(m[2]);
      return a === 10 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) ? u : null;
    }
    return /^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+local$/.test(h) ? u : null;
  }
  // 第 9 项 GET 表单的提交地址：只在点了（有用户激活）、且目标再核一次仍是 lanTarget 认的地址时给出，否则 null（不提交）。
  function formGo(u, active) {
    if (active !== true || !u) return null;
    const v = lanTarget(u.href);
    return v ? v.href : null;
  }
  // 本机服务与局域网页的另三项：ICE 服务器地址、预连接用的源与主机、IPv4 映射写法。
  // 只从 lanTarget 认过的目标推出，不另认别的地址。
  function lanAlt(u) {
    if (!u || lanTarget(u.href) === null) return null;
    const h = u.hostname;
    const hp = u.port ? h + ':' + u.port : h;
    const v4 = /^\d+\.\d+\.\d+\.\d+$/.test(h);
    const tail = (u.port ? ':' + u.port : '') + u.pathname + u.search + u.hash;
    return {
      ice: ['stun:' + hp, 'turn:' + hp, 'turn:' + hp + '?transport=tcp'],
      origin: u.origin,
      dns: '//' + h,
      mapped: v4 ? u.protocol + '//[::ffff:' + h + ']' + tail : null,
    };
  }
  function port(v) {
    const n = Number(v);
    return v !== null && v !== '' && Number.isInteger(n) && n >= 1 && n <= 65535 ? n : null;
  }
  function probeUrl(p, path) {
    const n = port(p);
    const pa = path == null || path === '' ? '/zq-probe' : String(path);
    if (n === null || !/^\/[A-Za-z0-9._~\/-]{0,100}$/.test(pa) || pa.startsWith('//')) return null;
    return loopbackHttp('http://127.0.0.1:' + n + pa);
  }
  function delayMs(v) {
    if (v === null || v === undefined || v === '') return null;
    const n = Number(v);
    return Number.isInteger(n) && n >= 0 && n <= 600000 ? n : null;
  }
  function rand(bytes) {
    const b = new Uint8Array(bytes);
    g.crypto.getRandomValues(b);
    return Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
  }
  function param(name) { return new URLSearchParams(g.location.search).get(name); }
  // 只从 # 片段里取的参数：片段不随请求发给托管方。
  function hashParam(name) { return new URLSearchParams(g.location.hash.slice(1)).get(name); }
  function now() { return new Date().toISOString(); }
  // 往页上的记录表加一行（只用 textContent）。
  function log(tableId, item, result) {
    const tb = g.document.getElementById(tableId);
    if (!tb) return;
    const tr = g.document.createElement('tr');
    for (const v of [now(), item, result]) { const td = g.document.createElement('td'); td.textContent = v; tr.appendChild(td); }
    tb.appendChild(tr);
  }
  function show(id, text) { const el = g.document.getElementById(id); if (el) el.textContent = text; }
  g.ZQ = { loopbackHttp, lanTarget, lanAlt, formGo, appLink, sha256hex, port, probeUrl, delayMs, rand, param, hashParam, now, log, show };
})(globalThis);
