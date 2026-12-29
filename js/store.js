/* HappyCheon 카드뉴스 - 저장(이 브라우저), 파일 내보내기 */
(function (HC) {
  'use strict';

  /* ---------- 브라우저 저장소(IndexedDB) ---------- */
  let dbp;
  const db = () => dbp || (dbp = new Promise((ok, no) => {
    const r = indexedDB.open('happycheon-cardnews', 1);
    r.onupgradeneeded = () => { r.result.createObjectStore('projects', { keyPath: 'id' }); r.result.createObjectStore('kv'); };
    r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
  }));
  const run = async (store, mode, fn) => {
    const d = await db();
    return new Promise((ok, no) => { const t = d.transaction(store, mode), q = fn(t.objectStore(store)); t.oncomplete = () => ok(q && q.result); t.onerror = t.onabort = () => no(t.error); });
  };
  HC.db = {
    put: p => run('projects', 'readwrite', s => s.put(p)), get: id => run('projects', 'readonly', s => s.get(id)),
    all: () => run('projects', 'readonly', s => s.getAll()), del: id => run('projects', 'readwrite', s => s.delete(id)),
    kvGet: k => run('kv', 'readonly', s => s.get(k)), kvPut: (k, v) => run('kv', 'readwrite', s => s.put(v, k))
  };

  /* ---------- 사진 ---------- */
  const imgFrom = url => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('사진을 열 수 없어요')); i.src = url; });
  HC.addImage = async function (file, max) {
    const u = URL.createObjectURL(file);
    try {
      const im = await imgFrom(u), s = Math.min(1, (max || 2160) / Math.max(im.width, im.height)), cv = document.createElement('canvas');
      cv.width = Math.max(1, Math.round(im.width * s)); cv.height = Math.max(1, Math.round(im.height * s));
      cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
      const png = /png|webp|gif|svg/.test(file.type), url = cv.toDataURL(png ? 'image/png' : 'image/jpeg', .9), id = HC.uid();
      HC.images.set(id, { url, el: await imgFrom(url), name: file.name || '사진' }); return id;
    } finally { URL.revokeObjectURL(u); }
  };
  HC.loadImages = async function (map) {
    await Promise.all(Object.entries(map || {}).map(async ([id, v]) => {
      if (HC.images.has(id) || !v || !/^data:image\/(png|jpeg|webp|gif);base64,/.test(v.url)) return;
      try { HC.images.set(id, { url: v.url, el: await imgFrom(v.url), name: String(v.name || '') }); } catch (e) { /* 깨진 사진은 건너뛴다 */ }
    }));
  };
  /* 작업 + 사진을 한 묶음으로 */
  HC.pack = function (P) {
    const ids = new Set(P.imgs); if (P.brand.logo) ids.add(P.brand.logo);
    P.cards.forEach(c => { c.imgs.forEach(m => ids.add(m.id)); c.els.forEach(e => e.img && ids.add(e.img)); });
    const images = {}; ids.forEach(id => { const m = HC.images.get(id); if (m) images[id] = { url: m.url, name: m.name }; });
    return { id: P.id, name: P.name, updated: Date.now(), doc: JSON.parse(JSON.stringify(P)), images };
  };
  HC.unpack = async function (k) { await HC.loadImages(k.images); return HC.normalize(k.doc); };

  /* ---------- 내려받기 ---------- */
  HC.save = function (blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 30000); };
  HC.slug = s => (s || '카드뉴스').replace(/[\\/:*?"<>|\s]+/g, '_').slice(0, 50);
  HC.blobOf = (cv, type) => new Promise((ok, no) => cv.toBlob(b => (b ? ok(b) : no(new Error('이미지를 만들지 못했어요'))), type, .93));

  /* ZIP: 이미지는 이미 압축돼 있어 그대로 담는다 */
  const CRC = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
  HC.crc32 = u => { let c = ~0; for (let i = 0; i < u.length; i++) c = CRC[(c ^ u[i]) & 255] ^ (c >>> 8); return ~c >>> 0; };
  HC.zip = async function (files) { // [{name, blob}]
    const enc = new TextEncoder(), body = [], dir = []; let off = 0;
    const d = new Date(), tm = d.getHours() << 11 | d.getMinutes() << 5 | d.getSeconds() >> 1, dt = (d.getFullYear() - 1980) << 9 | (d.getMonth() + 1) << 5 | d.getDate();
    for (const f of files) {
      const u = new Uint8Array(await f.blob.arrayBuffer()), nm = enc.encode(f.name), crc = HC.crc32(u);
      const common = v => { v.setUint16(0, 20, true); v.setUint16(2, 0x800, true); v.setUint16(4, 0, true); v.setUint16(6, tm, true); v.setUint16(8, dt, true); v.setUint32(10, crc, true); v.setUint32(14, u.length, true); v.setUint32(18, u.length, true); v.setUint16(22, nm.length, true); };
      const h = new Uint8Array(30), hv = new DataView(h.buffer); hv.setUint32(0, 0x04034b50, true); common(new DataView(h.buffer, 4));
      const c = new Uint8Array(46), cv = new DataView(c.buffer); cv.setUint32(0, 0x02014b50, true); cv.setUint16(4, 20, true); common(new DataView(c.buffer, 6)); cv.setUint32(42, off, true);
      body.push(h, nm, u); dir.push(c, nm); off += 30 + nm.length + u.length;
    }
    const size = dir.reduce((s, x) => s + x.length, 0), e = new Uint8Array(22), ev = new DataView(e.buffer);
    ev.setUint32(0, 0x06054b50, true); ev.setUint16(8, files.length, true); ev.setUint16(10, files.length, true); ev.setUint32(12, size, true); ev.setUint32(16, off, true);
    return new Blob([...body, ...dir, e], { type: 'application/zip' });
  };

  /* PDF: 카드 한 장이 한 쪽 */
  HC.pdf = async function (canvases) {
    const parts = [], xref = []; let pos = 0; const enc = new TextEncoder();
    const put = x => { const u = typeof x === 'string' ? enc.encode(x) : x; parts.push(u); pos += u.length; };
    const obj = (n, f) => { xref[n] = pos; put(`${n} 0 obj\n`); f(); put('\nendobj\n'); };
    put('%PDF-1.4\n'); const n = canvases.length;
    obj(1, () => put('<</Type/Catalog/Pages 2 0 R>>'));
    obj(2, () => put(`<</Type/Pages/Count ${n}/Kids[${canvases.map((_, i) => `${3 + i * 3} 0 R`).join(' ')}]>>`));
    for (let i = 0; i < n; i++) {
      const cv = canvases[i], w = cv.width / 2, h = cv.height / 2, j = new Uint8Array(await (await HC.blobOf(cv, 'image/jpeg')).arrayBuffer()), s = `q ${w} 0 0 ${h} 0 0 cm /I Do Q`, b = 3 + i * 3;
      obj(b, () => put(`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${w} ${h}]/Resources<</XObject<</I ${b + 2} 0 R>>>>/Contents ${b + 1} 0 R>>`));
      obj(b + 1, () => put(`<</Length ${s.length}>>stream\n${s}\nendstream`));
      obj(b + 2, () => { put(`<</Type/XObject/Subtype/Image/Width ${cv.width}/Height ${cv.height}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${j.length}>>stream\n`); put(j); put('\nendstream'); });
    }
    const at = pos, total = 3 + n * 3;
    put(`xref\n0 ${total}\n0000000000 65535 f \n${xref.slice(1).map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<</Size ${total}/Root 1 0 R>>\nstartxref\n${at}\n%%EOF`);
    return new Blob(parts, { type: 'application/pdf' });
  };

  /* 넘어가는 영상(소리 없음). 실제 길이만큼 시간이 걸린다 */
  HC.video = async function (canvases, sec, onStep, signal) {
    if (!window.MediaRecorder) throw new Error('이 브라우저는 영상 만들기를 지원하지 않아요. 크롬을 써 주세요.');
    const type = ['video/mp4;codecs=avc1.640028', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'].find(t => MediaRecorder.isTypeSupported(t));
    const W = canvases[0].width, H = canvases[0].height, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const x = cv.getContext('2d'); x.drawImage(canvases[0], 0, 0);
    const st = cv.captureStream(30), rec = new MediaRecorder(st, { mimeType: type, videoBitsPerSecond: 8e6 }), chunks = [];
    rec.ondataavailable = e => e.data.size && chunks.push(e.data);
    const done = new Promise((ok, no) => { rec.onstop = ok; rec.onerror = () => no(new Error('영상 만들기에 실패했어요')); });
    rec.start(500);
    const t0 = performance.now(), total = canvases.length * sec * 1000, tr = 450;
    await new Promise(ok => {
      const tick = () => {
        const t = performance.now() - t0; if (t >= total || (signal && signal.aborted)) { clearInterval(iv); return ok(); }
        const i = Math.min(canvases.length - 1, Math.floor(t / 1000 / sec)), in_ = t - i * sec * 1000;
        if (i && in_ < tr) { const p = 1 - (1 - in_ / tr) ** 3; x.drawImage(canvases[i - 1], -W * p, 0); x.drawImage(canvases[i], W * (1 - p), 0); } else x.drawImage(canvases[i], 0, 0);
        onStep(t / total);
      };
      const iv = setInterval(tick, 1000 / 30);
    });
    rec.stop(); await done; st.getTracks().forEach(t => t.stop());
    if (signal && signal.aborted) return null;
    return { blob: new Blob(chunks, { type: type.split(';')[0] }), ext: type.includes('mp4') ? 'mp4' : 'webm' };
  };
})(window.HC);
