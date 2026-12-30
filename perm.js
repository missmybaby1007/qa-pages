'use strict';
// 权限请求页。结果只记在页上。
(function () {
  const LOG = 'log';
  const name = (e) => (e && e.name ? e.name : '出错');
  document.getElementById('n').addEventListener('click', () => {
    if (!('Notification' in window)) { ZQ.log(LOG, '通知', '没有 Notification 接口'); return; }
    ZQ.log(LOG, '通知', '已请求');
    Notification.requestPermission().then(
      (p) => ZQ.log(LOG, '通知', 'requestPermission → ' + p + '；Notification.permission = ' + Notification.permission),
      (e) => ZQ.log(LOG, '通知', '出错：' + name(e)));
  });
  function media(item, want) {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { ZQ.log(LOG, item, '没有 getUserMedia 接口'); return; }
    ZQ.log(LOG, item, '已请求');
    navigator.mediaDevices.getUserMedia(want).then(
      (s) => { for (const t of s.getTracks()) t.stop(); ZQ.log(LOG, item, '得到（已立即停掉）'); },
      (e) => ZQ.log(LOG, item, '失败：' + name(e)));
  }
  document.getElementById('c').addEventListener('click', () => media('摄像头', { video: true }));
  document.getElementById('m').addEventListener('click', () => media('麦克风', { audio: true }));
  document.getElementById('g').addEventListener('click', () => {
    if (!navigator.geolocation) { ZQ.log(LOG, '定位', '没有 geolocation 接口'); return; }
    ZQ.log(LOG, '定位', '已请求');
    const codes = { 1: 'PERMISSION_DENIED', 2: 'POSITION_UNAVAILABLE', 3: 'TIMEOUT' };
    navigator.geolocation.getCurrentPosition(
      () => ZQ.log(LOG, '定位', '得到位置（不显示坐标）'),
      (e) => ZQ.log(LOG, '定位', '失败：' + (codes[e.code] || 'code ' + e.code)),
      { timeout: 15000, maximumAge: 0 });
  });
})();
