'use strict';
// 下载页的核心：Service Worker 截下 x/<槽> 的请求，按 Cache Storage 里的配置在浏览器里生成应答，不发任何请求。
// 页面（dl.js）与 Service Worker（sw.js）都载入本文件；tools/test-core.mjs 在 node 里测 handle 与 slotOf。
(function (g) {
  const STORE = 'zq-dl';
  const CHUNK = 65536;
  const MID_CSP = "default-src 'none'; script-src 'self'; style-src 'self'; form-action 'none'; base-uri 'none'";
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  function slotOf(url, scope) {
    if (typeof url !== 'string' || !url.startsWith(scope + 'x/')) return null;
    const rest = url.slice(scope.length + 2).split(/[?#]/)[0];
    return /^[a-z0-9]{1,16}$/.test(rest) ? rest : null;
  }

  function okCfg(c) {
    if (!c || typeof c !== 'object') return false;
    if (typeof c.name !== 'string' || !/^[A-Za-z0-9._-]{1,80}$/.test(c.name)) return false;
    if (!Number.isInteger(c.size) || c.size < 0 || c.size > 200000000) return false;
    if (c.rate !== undefined && !(Number.isInteger(c.rate) && c.rate > 0)) return false;
    if (c.wait !== undefined && !(Number.isInteger(c.wait) && c.wait >= 0 && c.wait <= 60000)) return false;
    if (c.chunked !== undefined && typeof c.chunked !== 'boolean') return false;
    if (c.failAt !== undefined && !(Number.isInteger(c.failAt) && c.failAt >= 0 && c.failAt < c.size)) return false;
    if (c.mid !== undefined && !(c.mid && [200, 403].includes(c.mid.code) && ['same', 'chl'].includes(c.mid.go))) return false;
    return true;
  }

  // failAt：传到这么多字节就让应答体出错，造一项下载失败；不给就传完。
  function fileBody(size, rate, nap, failAt, clock) {
    let sent = 0;
    let t0 = null;
    const buf = new Uint8Array(CHUNK).fill(0x5a);
    const stop = failAt === undefined ? size : failAt;
    return new ReadableStream({
      async pull(ctl) {
        if (sent >= stop) {
          if (stop < size) ctl.error(new TypeError('zq 断开'));
          else ctl.close();
          return;
        }
        const n = Math.min(CHUNK, stop - sent);
        if (rate) {
          // 按实际经过的时间限速：第 k 个字节不早于开始后 k/rate 秒送出，计时器与传送的拖延不会攒成误差。
          if (t0 === null) t0 = clock();
          const want = t0 + ((sent + n) * 1000) / rate - clock();
          if (want > 0) await nap(Math.ceil(want));
        }
        ctl.enqueue(buf.slice(0, n));
        sent += n;
      },
    });
  }

  function midHtml(go) {
    return [
      '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="robots" content="noindex, nofollow">',
      '<title>QA 测试页：中间页</title><link rel="stylesheet" href="../../style.css"></head><body>',
      '<h1>中间页</h1><p>3 秒后由脚本改 location 跳转（', go === 'chl' ? '同一路径多带 __cf_chl_tk' : '完全相同的地址', '）。</p>',
      '<script src="../mid.js" data-go="', go, '"></script></body></html>',
    ].join('');
  }

  function text(status, s) {
    return new Response(s, { status, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } });
  }

  // store：get(k) / put(k, v)，值为普通对象；nap：毫秒睡眠，clock：毫秒时钟，测试时都可换。
  async function handle(slot, store, nap, clock) {
    nap = nap || sleep;
    clock = clock || Date.now;
    const cfg = await store.get('cfg/' + slot);
    if (!cfg) return text(404, '没有这个槽的配置：先打开下载页，等它显示“已准备”。');
    if (!okCfg(cfg)) return text(400, '配置不对');
    if (cfg.mid && !(await store.get('seen/' + slot))) {
      await store.put('seen/' + slot, { at: Date.now() });
      return new Response(midHtml(cfg.mid.go), {
        status: cfg.mid.code,
        headers: { 'Content-Type': 'text/html; charset=utf-8', 'Content-Security-Policy': MID_CSP, 'Cache-Control': 'no-store' },
      });
    }
    if (cfg.wait) await nap(cfg.wait);
    // chunked：不带总大小。
    const h = new Headers({
      'Content-Type': 'application/octet-stream',
      'Content-Disposition': 'attachment; filename="' + cfg.name + '"',
      'Cache-Control': 'no-store',
    });
    if (!cfg.chunked) h.set('Content-Length', String(cfg.size));
    return new Response(fileBody(cfg.size, cfg.rate, nap, cfg.failAt, clock), { status: 200, headers: h });
  }

  function makeStore(scope) {
    const key = (k) => scope + '__st/' + k;
    return {
      async get(k) { const c = await g.caches.open(STORE); const r = await c.match(key(k)); return r ? r.json() : null; },
      async put(k, v) { const c = await g.caches.open(STORE); await c.put(key(k), new Response(JSON.stringify(v), { headers: { 'Content-Type': 'application/json' } })); },
      async del(k) { const c = await g.caches.open(STORE); await c.delete(key(k)); },
    };
  }

  g.ZQDL = { STORE, MID_CSP, slotOf, okCfg, handle, makeStore };
})(globalThis);
