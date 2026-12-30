/* HappyCheon 카드뉴스 - 편집 화면 */
(function (HC) {
  'use strict';
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], IM = HC.images;
  const mk = (tag, o, ...kids) => { const e = Object.assign(document.createElement(tag), o || {}); e.append(...kids); return e; };
  let P, cur = 0, selEl = null, selImg = 0, plat = 'insta', srcMode = 'short', hist = [], hp = -1, last = null;
  HC.state = () => ({ P, cur });

  let tt; const toast = HC.toast = m => { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 2800); };
  const ask = HC.ask = (title, msg, ok) => new Promise(r => { const d = $('#dAsk'); $('#askT').textContent = title; $('#askM').textContent = msg; $('#askOk').textContent = ok || '확인'; d.returnValue = ''; d.onclose = () => r(d.returnValue === 'ok'); d.showModal(); });
  const card = () => P.cards[cur], el = () => card().els.find(e => e.id === selEl);

  /* ---------- 되돌리기와 자동 저장 ---------- */
  let grp = '', gt = 0, st;
  function touch(group) { // 같은 칸을 이어서 고치면 한 번으로 묶는다
    const s = JSON.stringify(P), now = Date.now(); if (s === hist[hp]) return;
    hist.length = hp + 1;
    if (group && group === grp && now - gt < 900 && hp > 0) hist[hp] = s; else { hist.push(s); hp++; }
    if (hist.length > 80) { hist.shift(); hp--; }
    grp = group || ''; gt = now; btns(); saveSoon();
  }
  function step(d) { if (hp + d < 0 || hp + d >= hist.length) return; hp += d; P = JSON.parse(hist[hp]); cur = Math.min(cur, P.cards.length - 1); selEl = null; grp = ''; all(); saveSoon(); }
  const btns = () => { $('#undo').disabled = hp <= 0; $('#redo').disabled = hp >= hist.length - 1; };
  function saveSoon() { $('#saved').textContent = '저장 중…'; clearTimeout(st); st = setTimeout(saveNow, 600); }
  async function saveNow() {
    clearTimeout(st);
    try { await HC.db.put(HC.pack(P)); await HC.db.kvPut('last', P.id); $('#saved').textContent = '저장됨'; }
    catch (e) { $('#saved').textContent = '저장 안 됨'; toast('이 브라우저에 저장하지 못했어요. 내 작업에서 파일로 저장해 주세요'); }
  }

  /* ---------- 그리기 ---------- */
  let raf, fontJob = 0;
  function draw(only) { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => paintNow(only)); }
  function paintNow(only) {
    fit(); const cv = $('#big'), [W, H] = HC.RATIOS[P.ratio];
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    last = HC.paint(cv.getContext('2d'), P, cur); thumbs(only); selBox(); warn();
    const id = ++fontJob; HC.loadFonts(P).then(() => { if (id !== fontJob) return; last = HC.paint(cv.getContext('2d'), P, cur); thumbs(only); selBox(); warn(); });
  }
  function fit() { const s = $('#stage'), [W, H] = HC.RATIOS[P.ratio], k = Math.min((s.clientWidth - 28) / W, (s.clientHeight - 44) / H); $('#wrap').style.width = W * k + 'px'; $('#wrap').style.height = H * k + 'px'; }
  function thumbs(only) {
    const s = $('#strip'), [W, H] = HC.RATIOS[P.ratio], h = 224, z = h / H, w = Math.round(W * z);
    while (s.children.length > P.cards.length) s.lastChild.remove();
    while (s.children.length < P.cards.length) s.append(thumb(s.children.length));
    P.cards.forEach((c, i) => {
      const b = s.children[i], cv = b.firstChild; b.classList.toggle('on', i === cur); b.setAttribute('aria-current', i === cur);
      if (only && i !== cur) return;
      cv.width = w; cv.height = h; const x = cv.getContext('2d'); x.scale(z, z); HC.paint(x, P, i);
    });
  }
  function thumb(i) {
    const b = mk('button', { type: 'button', draggable: true }, mk('canvas'), mk('em', { textContent: i + 1 }));
    b.setAttribute('aria-label', `카드 ${i + 1}`); b.onclick = () => go(i);
    b.ondragstart = e => e.dataTransfer.setData('text/x-card', String(i));
    b.ondragover = e => { if (e.dataTransfer.types.includes('text/x-card')) { e.preventDefault(); b.classList.add('over'); } };
    b.ondragleave = () => b.classList.remove('over');
    b.ondrop = e => { e.preventDefault(); b.classList.remove('over'); const f = e.dataTransfer.getData('text/x-card'); if (f !== '') move(+f, i); };
    return b;
  }
  function warn() {
    const w = $('#warn'), small = last && last.k < .62 && card().scale >= .8; w.hidden = !small; if (!small) return;
    w.textContent = '글이 많아 글자가 작아졌어요.'; const n = HC.rows(card().body).length;
    if (n > 1) w.append(mk('button', { className: 'b', textContent: '두 장으로 나누기', onclick: split }));
  }
  function split() {
    const c = card(), L = c.body.split('\n').filter(x => x.trim()), n = JSON.parse(JSON.stringify(c)), keep = c.layout === 'compare' ? 1 : 0, m = Math.ceil((L.length + keep) / 2);
    if (m >= L.length) return toast('나눌 줄이 부족해요');
    n.id = HC.uid(); n.els = []; n.imgs = []; c.body = L.slice(0, m).join('\n'); n.body = [...L.slice(0, keep), ...L.slice(m)].join('\n'); P.cards.splice(cur + 1, 0, n); touch(); all(); toast('두 장으로 나눴어요');
  }

  /* ---------- 화면 맞추기 ---------- */
  function all() { side(); panel(); draw(); btns(); }
  function go(i) { cur = Math.max(0, Math.min(P.cards.length - 1, i)); selEl = null; selImg = 0; panel(); lib(); draw(true); const b = $('#strip').children[cur]; if (b) b.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
  const mark = (sel, v) => $$(sel + ' button').forEach(b => b.classList.toggle('on', b.dataset.v === v));
  function side() {
    if (document.activeElement !== $('#pname')) $('#pname').value = P.name;
    $('#topic').value = P.topic; $('#src').value = P.src;
    mark('#ratio', P.ratio); mark('#fonts', P.g.font); mark('#decos', P.g.deco); mark('#srcMode', srcMode);
    $$('#themes button').forEach((b, i) => { const t = HC.THEMES[i]; b.classList.toggle('on', t.bg === P.g.bg && t.fg === P.g.fg && t.ac === P.g.ac); });
    $$('[data-g]').forEach(e => { if (e.type === 'checkbox') e.checked = P.g[e.dataset.g]; else e.value = P.g[e.dataset.g]; });
    $$('[data-b]').forEach(e => { if (e.type === 'checkbox') e.checked = P.brand[e.dataset.b]; else e.value = P.brand[e.dataset.b]; });
    const l = IM.get(P.brand.logo); $('#logoImg').hidden = !l; if (l) $('#logoImg').src = l.url; $('#logoDel').disabled = !l;
    lib(); caption();
  }
  function lib() {
    const box = $('#lib'); box.textContent = '';
    P.imgs.forEach(id => {
      const m = IM.get(id); if (!m) return;
      const im = mk('img', { src: m.url, alt: m.name });
      box.append(mk('figure', {}, mk('button', { className: 'pic', title: '지금 카드에 넣기', onclick: () => putImg(id) }, im),
        mk('div', { className: 'mini' }, mk('button', { textContent: '위에 얹기', onclick: () => addEl({ type: 'image', img: id, w: .4 }) }), mk('button', { textContent: '지우기', onclick: () => dropImg(id) }))));
    });
    $('#spread').disabled = !P.imgs.length;
  }
  function panel() {
    const c = card(), e = el(); $('#elPanel').hidden = !e; $('#cardPanel').hidden = !!e;
    if (e) return elPanel(e);
    $('#cName').textContent = `카드 ${cur + 1} / ${P.cards.length}`; mark('#lays', c.layout); $('#hint').textContent = HC.LAYOUTS[c.layout].hint;
    $$('[data-c]').forEach(x => { if (x !== document.activeElement || x.value !== String(c[x.dataset.c])) x.value = c[x.dataset.c]; });
    $$('[data-cc]').forEach(x => x.value = c[x.dataset.cc] || P.g[x.dataset.cc]);
    const g = c.layout === 'gallery', box = $('#cImgs'); box.textContent = '';
    selImg = Math.min(selImg, Math.max(0, c.imgs.length - 1));
    c.imgs.forEach((m, i) => { const it = IM.get(m.id); box.append(mk('div', { className: i === selImg ? 'on' : '' }, mk('img', { src: it ? it.url : '', alt: `사진 ${i + 1}`, onclick: () => { selImg = i; panel(); } }), mk('button', { className: 'rm', textContent: '×', ariaLabel: '카드에서 빼기', onclick: () => { c.imgs.splice(i, 1); touch(); panel(); draw(true); } }))); });
    if (c.imgs.length < (g ? 4 : 1)) box.append(mk('button', { className: 'plus', textContent: '사진 넣기', onclick: () => { if (P.imgs.length) tab('photo'); else $('#files').click(); } }));
    const m = c.imgs[selImg]; ['iz', 'ix', 'iy'].forEach(k => { $('#' + k).parentElement.hidden = !m; if (m) $('#' + k).value = m[k[1]]; });
    $('#placeL').hidden = g || !m; $('#dimL').hidden = g || !m || c.place !== 'bg';
  }
  function elPanel(e) {
    const names = { text: '글자', emoji: '스티커', shape: '도형', image: '얹은 사진', mosaic: '모자이크' };
    $('#elName').textContent = names[e.type];
    $$('[data-e]').forEach(x => { const k = x.dataset.e; x.hidden = !(k === 'op' ? e.type !== 'mosaic' : k === 'color' ? e.type === 'text' || e.type === 'shape' : e.type === 'text'); });
    if ($('#elText') !== document.activeElement) $('#elText').value = e.text; $('#elFont').value = e.font; $('#elS').value = e.s; $('#elColor').value = e.color; $('#elBoxOn').checked = !!e.box; $('#elBox').value = e.box || '#ffd02e'; $('#elOp').value = e.op;
  }
  function tab(t) { document.body.dataset.tab = t; $$('#tabs button').forEach(b => { b.classList.toggle('on', b.dataset.t === t); b.setAttribute('aria-pressed', b.dataset.t === t); }); }

  /* ---------- 카드 묶음 ---------- */
  function move(a, b) { if (a === b || b < 0 || b >= P.cards.length) return; const [c] = P.cards.splice(a, 1); P.cards.splice(b, 0, c); cur = b; touch(); all(); }
  $('#mvL').onclick = () => move(cur, cur - 1); $('#mvR').onclick = () => move(cur, cur + 1);
  const room = () => P.cards.length < 30 || (toast('카드는 30장까지 만들 수 있어요'), false);
  $('#addCard').onclick = () => { if (!room()) return; const end = card().layout === 'closing' && cur === P.cards.length - 1; P.cards.splice(end ? cur : cur + 1, 0, HC.newCard('text')); touch(); if (!end) cur++; selEl = null; all(); };
  $('#dupCard').onclick = () => { if (!room()) return; const n = JSON.parse(JSON.stringify(card())); n.id = HC.uid(); n.els.forEach(e => e.id = HC.uid()); P.cards.splice(cur + 1, 0, n); cur++; selEl = null; touch(); all(); };
  $('#delCard').onclick = () => { if (P.cards.length < 2) return toast('카드는 한 장 이상 있어야 해요'); P.cards.splice(cur, 1); cur = Math.min(cur, P.cards.length - 1); selEl = null; touch(); all(); toast('카드를 지웠어요. 되돌리기로 살릴 수 있어요'); };
  $('#undo').onclick = () => step(-1); $('#redo').onclick = () => step(1);

  /* ---------- 카드 고치기 ---------- */
  const NUM = ['scale', 'dim'];
  $('#cardPanel').addEventListener('input', e => {
    const t = e.target, c = card();
    if (t.dataset.c) { const k = t.dataset.c; c[k] = NUM.includes(k) ? +t.value : t.value; if (k === 'place') panel(); }
    else if (t.dataset.cc) c[t.dataset.cc] = t.value;
    else if (['iz', 'ix', 'iy'].includes(t.id) && c.imgs[selImg]) c.imgs[selImg][t.id[1]] = +t.value; else return;
    draw(true); touch('c' + cur + (t.dataset.c || t.dataset.cc || t.id));
  });
  $('#lays').onclick = e => {
    const k = e.target.dataset.v, c = card(); if (!k || k === c.layout) return;
    const old = HC.LAYOUTS[c.layout].ex; // 손대지 않은 예시 글이면 새 모양의 예시로 바꾼다
    const nx = HC.LAYOUTS[k].ex; if (c.body === old[2]) c.body = nx[2]; if (c.title === old[1]) c.title = nx[1]; if (c.tag === old[0]) c.tag = nx[0];
    c.layout = k; if (k !== 'gallery') c.imgs = c.imgs.slice(0, 1); touch(); panel(); draw(true);
  };
  $('#cReset').onclick = () => { Object.assign(card(), { ox: 0, oy: 0, bg: '', fg: '', ac: '', deco: '', scale: 1, align: 'auto', va: 'auto' }); touch(); panel(); draw(true); };

  /* ---------- 사진 ---------- */
  function putImg(id) {
    const c = card(), m = { id, x: .5, y: .5, z: 1 };
    if (c.layout === 'gallery') { if (c.imgs.length >= 4) return toast('사진 모음에는 4장까지 들어가요'); c.imgs.push(m); selImg = c.imgs.length - 1; } else { c.imgs = [m]; selImg = 0; }
    selEl = null; touch(); panel(); draw(true);
  }
  function dropImg(id) { P.imgs = P.imgs.filter(x => x !== id); P.cards.forEach(c => { c.imgs = c.imgs.filter(m => m.id !== id); c.els = c.els.filter(e => e.img !== id); }); selEl = null; touch(); all(); }
  async function addFiles(files) {
    const L = [...files].filter(f => f.type.startsWith('image/')); if (!L.length) return toast('사진 파일(JPG, PNG)을 골라 주세요');
    let bad = 0, first; for (const f of L) { try { const id = await HC.addImage(f); P.imgs.push(id); first = first || id; } catch (e) { bad++; } }
    touch(); lib(); if (first && !card().imgs.length && L.length === 1) putImg(first);
    toast(bad ? `${bad}장은 열 수 없는 형식이에요. JPG나 PNG로 바꿔 주세요` : `사진 ${L.length}장을 넣었어요`);
  }
  $('#files').onchange = async e => { await addFiles(e.target.files); e.target.value = ''; };
  const dz = $('#drop'); [dz, $('#stage')].forEach(d => { d.addEventListener('dragover', e => { if (e.dataTransfer.types.includes('Files')) { e.preventDefault(); dz.classList.add('over'); } }); d.addEventListener('dragleave', () => dz.classList.remove('over')); d.addEventListener('drop', e => { if (!e.dataTransfer.files.length) return; e.preventDefault(); dz.classList.remove('over'); addFiles(e.dataTransfer.files); }); });
  $('#spread').onclick = () => { // 이미 쓴 사진은 빼고 빈 카드부터 채운다
    const used = new Set(P.cards.flatMap(c => c.imgs.map(m => m.id))), q = P.imgs.filter(i => !used.has(i)); let n = 0;
    for (const c of P.cards) { const max = c.layout === 'gallery' ? 4 : 1; while (c.imgs.length < max && q.length && !(c.layout === 'closing' || c.layout === 'compare')) { c.imgs.push({ id: q.shift(), x: .5, y: .5, z: 1 }); n++; } }
    if (!n) return toast('새로 넣을 사진이나 빈 카드가 없어요'); touch(); all(); toast(`사진 ${n}장을 카드에 넣었어요`);
  };

  /* ---------- 꾸미기 요소 ---------- */
  function addEl(o) { const e = Object.assign({ id: HC.uid(), type: 'text', x: .5, y: .5, w: .3, h: .2, rot: 0, s: .06, op: 1, text: '', color: P.g.ac, box: '', font: '', shape: 'rect', img: '' }, o); card().els.push(e); selEl = e.id; touch(); panel(); draw(true); if (matchMedia('(max-width:1000px)').matches) $('#stage').scrollIntoView({ block: 'nearest' }); }
  $('[data-p=deco]').onclick = e => {
    const b = e.target.closest('button'); if (!b) return; const a = b.dataset.add;
    if (a === 'text') addEl({ text: '글자를 적으세요', w: .6, color: card().imgs.length ? '#ffffff' : (card().fg || P.g.fg) });
    else if (a === 'label') addEl({ text: '글자를 적으세요', w: .7, s: .045, color: '#1c1a35', box: '#ffd02e' });
    else if (a === 'mosaic') addEl({ type: 'mosaic', w: .22, h: .22 });
    else if (b.dataset.shape) { const s = b.dataset.shape; addEl({ type: 'shape', shape: s, w: s === 'line' ? .5 : .3, h: s === 'line' ? .01 : s === 'arrow' ? .14 : s === 'star' || s === 'circle' ? .3 : .2 }); }
    else if (b.dataset.stk) addEl({ type: 'emoji', text: b.dataset.stk, w: .18 });
  };
  $('#elPanel').addEventListener('input', ev => {
    const e = el(); if (!e) return; const t = ev.target;
    ({ elText: () => e.text = t.value, elFont: () => e.font = t.value, elS: () => e.s = +t.value, elColor: () => e.color = t.value, elOp: () => e.op = +t.value, elBoxOn: () => e.box = t.checked ? $('#elBox').value : '', elBox: () => { e.box = t.value; $('#elBoxOn').checked = true; } })[t.id]();
    draw(true); touch('e' + e.id + t.id);
  });
  const reorder = f => () => { const a = card().els, i = a.findIndex(e => e.id === selEl); f(a, a.splice(i, 1)[0]); touch(); draw(true); };
  $('#elFront').onclick = reorder((a, e) => a.push(e)); $('#elBack').onclick = reorder((a, e) => a.unshift(e));
  const delEl = () => { card().els = card().els.filter(e => e.id !== selEl); selEl = null; touch(); panel(); draw(true); };
  const dupEl = () => { const e = el(); addEl({ ...e, id: HC.uid(), x: e.x + .04, y: e.y + .04 }); };
  $('#elDel').onclick = delEl; $('#elDup').onclick = dupEl; $('#elDone').onclick = () => { selEl = null; panel(); selBox(); };
  $('#elAll').onclick = () => { const e = el(); P.cards.forEach((c, i) => { if (i !== cur) c.els.push({ ...e, id: HC.uid() }); }); touch(); draw(); toast('모든 카드에 넣었어요'); };

  /* ---------- 카드 위에서 끌기 ---------- */
  const ov = $('#ov'), ctx = () => $('#big').getContext('2d');
  function selBox() {
    const s = $('#sel'), e = el(); s.hidden = !e; if (!e) return; const [W, H] = HC.RATIOS[P.ratio], [w, h] = HC.elSize(ctx(), e, P);
    Object.assign(s.style, { width: w / W * 100 + '%', height: h / H * 100 + '%', left: (e.x - w / W / 2) * 100 + '%', top: (e.y - h / H / 2) * 100 + '%', transform: `rotate(${e.type === 'mosaic' ? 0 : e.rot}deg)` });
    s.querySelector('[data-h=rot]').hidden = e.type === 'mosaic';
  }
  const pos = ev => { const r = ov.getBoundingClientRect(), [W, H] = HC.RATIOS[P.ratio]; return [(ev.clientX - r.left) / r.width * W, (ev.clientY - r.top) / r.height * H]; };
  function hit(x, y) { const [W, H] = HC.RATIOS[P.ratio]; return [...card().els].reverse().find(e => { const [w, h] = HC.elSize(ctx(), e, P), a = -(e.type === 'mosaic' ? 0 : e.rot) * Math.PI / 180, dx = x - e.x * W, dy = y - e.y * H, m = 14; return Math.abs(dx * Math.cos(a) - dy * Math.sin(a)) < w / 2 + m && Math.abs(dx * Math.sin(a) + dy * Math.cos(a)) < h / 2 + m; }); }
  let drag = null;
  ov.addEventListener('pointerdown', ev => {
    if (ev.button) return; const [x, y] = pos(ev), h = ev.target.dataset.h; let e = el(), kind = h;
    if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
    if (!kind) { e = hit(x, y); const id = e ? e.id : null; if (id !== selEl) { selEl = id; panel(); selBox(); } const b = last.box; kind = e ? 'move' : x > b.x - 20 && x < b.x + b.w + 20 && y > b.y - 20 && y < b.y + b.h + 20 ? 'text' : ''; }
    if (!kind) return; const [W, H] = HC.RATIOS[P.ratio], sz = e ? HC.elSize(ctx(), e, P) : null;
    drag = { kind, e, x, y, o: { ...(e || card()) }, sz, W, H, on: false }; ov.setPointerCapture(ev.pointerId); ev.preventDefault();
  });
  ov.addEventListener('pointermove', ev => {
    if (!drag) return; const d = drag, [x, y] = pos(ev), dx = x - d.x, dy = y - d.y, { W, H, o, e } = d; if (!d.on && Math.hypot(dx, dy) < (d.kind === 'text' ? 14 : 4)) return; d.on = true;
    let gx = false, gy = false;
    if (d.kind === 'move') { e.x = o.x + dx / W; e.y = o.y + dy / H; if (Math.abs(e.x - .5) < .012) { e.x = .5; gx = true; } if (Math.abs(e.y - .5) < .012) { e.y = .5; gy = true; } e.x = Math.max(-.1, Math.min(1.1, e.x)); e.y = Math.max(-.1, Math.min(1.1, e.y)); }
    else if (d.kind === 'text') { const c = card(); c.ox = Math.abs(o.ox + dx / W) < .012 ? 0 : o.ox + dx / W; c.oy = Math.abs(o.oy + dy / H) < .01 ? 0 : o.oy + dy / H; c.ox = Math.max(-.8, Math.min(.8, c.ox)); c.oy = Math.max(-.8, Math.min(.8, c.oy)); }
    else {
      const cx = o.x * W, cy = o.y * H, a0 = Math.atan2(d.y - cy, d.x - cx), a = Math.atan2(y - cy, x - cx);
      if (d.kind === 'rot') { let r = o.rot + (a - a0) * 180 / Math.PI; r = ((r + 540) % 360) - 180; const s = Math.round(r / 45) * 45; e.rot = Math.abs(r - s) < 4 ? s : r; }
      else {
        const t = (e.type === 'mosaic' ? 0 : -o.rot) * Math.PI / 180, lx = (x - cx) * Math.cos(t) - (y - cy) * Math.sin(t), ly = (x - cx) * Math.sin(t) + (y - cy) * Math.cos(t);
        if (e.type === 'shape' || e.type === 'mosaic') { e.w = Math.max(.03, Math.min(2, lx * 2 / W)); e.h = Math.max(.005, Math.min(2, ly * 2 / W)); }
        else if (e.type === 'text') e.w = Math.max(e.s * 1.6, Math.min(1.5, lx * 2 / W));
        else { const k = Math.max(lx / (d.sz[0] / 2), ly / (d.sz[1] / 2)); e.w = Math.max(.03, Math.min(2, o.w * k)); }
      }
    }
    $('.gx').style.display = gx ? 'block' : 'none'; $('.gy').style.display = gy ? 'block' : 'none'; draw(true);
  });
  const up = () => { if (!drag) return; const on = drag.on; drag = null; $('.gx').style.display = $('.gy').style.display = 'none'; if (on) touch(); };
  ov.addEventListener('pointerup', up); ov.addEventListener('pointercancel', up);
  ov.addEventListener('dblclick', () => { if (innerWidth <= 1000) tab('card'); const t = el() && el().type === 'text' ? $('#elText') : !el() ? $('#cTitle') : null; if (t) { t.focus(); t.select(); } });
  document.addEventListener('keydown', ev => {
    if ($('dialog[open]')) return; const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(ev.target.tagName) && !['range', 'checkbox', 'color'].includes(ev.target.type), k = ev.key.toLowerCase(), m = ev.ctrlKey || ev.metaKey;
    if (m && (k === 'z' || k === 'y') && !typing) { ev.preventDefault(); return step(k === 'y' || ev.shiftKey ? 1 : -1); }
    if (typing || ev.target.type === 'range') return; const e = el();
    if (e && (k === 'delete' || k === 'backspace')) { ev.preventDefault(); delEl(); }
    else if (e && m && k === 'd') { ev.preventDefault(); dupEl(); }
    else if (e && k.startsWith('arrow')) { ev.preventDefault(); const s = ev.shiftKey ? .03 : .005; if (k === 'arrowleft') e.x -= s; if (k === 'arrowright') e.x += s; if (k === 'arrowup') e.y -= s; if (k === 'arrowdown') e.y += s; draw(true); touch('k' + e.id); }
    else if (e && k === 'escape') { selEl = null; panel(); selBox(); }
    else if (!e && k === 'arrowleft') go(cur - 1); else if (!e && k === 'arrowright') go(cur + 1);
  });

  /* ---------- 만들기 ---------- */
  const autoName = n => { if (n && ['새 카드뉴스', '카드뉴스 만드는 법', '이름 없는 작업'].includes(P.name)) P.name = n.slice(0, 40); }; // 직접 지은 이름은 바꾸지 않는다
  function setCards(cards) { P.cards = cards; cur = 0; selEl = null; touch(); all(); }
  $('#src').oninput = e => { P.src = e.target.value; touch('src'); };
  $('#topic').oninput = e => { P.topic = e.target.value; touch('topic'); };
  $('#srcMode').onclick = e => { if (e.target.dataset.v) { srcMode = e.target.dataset.v; mark('#srcMode', srcMode); } };
  $('#fromText').onclick = () => {
    const r = HC.textToCards($('#src').value, srcMode); if (!r) return toast('먼저 글을 붙여넣어 주세요');
    if (r.tags) P.tags = r.tags; autoName(r.cards[0].title.replace(/\n/g, ' ')); setCards(r.cards);
    toast(r.cut ? '카드가 많아 20장까지만 담았어요' : `카드 ${r.cards.length}장으로 나눴어요`);
  };
  async function copy(t, ok) { try { await navigator.clipboard.writeText(t); } catch (e) { const a = mk('textarea', { value: t }); document.body.append(a); a.select(); const done = document.execCommand('copy'); a.remove(); if (!done) return toast('복사가 막혀 있어요. 글을 직접 선택해 복사해 주세요'); } toast(ok); }
  $('#copyPrompt').onclick = () => { const src = $('#src').value.trim(), topic = $('#topic').value.trim(); if (!src && !topic) { $('#topic').focus(); return toast('주제를 적거나 위에 글을 붙여넣어 주세요'); } copy(HC.aiPrompt({ topic, src, target: $('#target').value.trim(), tone: $('#tone').value, count: $('#count').value }), '요청문을 복사했어요. 쓰시는 AI에 붙여넣으세요'); };
  $('#fromAi').onclick = () => { try { const r = HC.readAi($('#aiAnswer').value); autoName(r.name); Object.assign(P.caps, r.caps); if (r.tags) P.tags = r.tags; setCards(r.cards); $('#aiAnswer').value = ''; toast(`카드 ${r.cards.length}장을 만들었어요`); } catch (e) { toast(e.message); } };
  $('#starters').onclick = e => { const k = e.target.dataset.v; if (!k) return; const s = HC.STARTERS[k], t = HC.THEMES[s.theme], topic = $('#topic').value.trim(); Object.assign(P.g, { bg: t.bg, fg: t.fg, ac: t.ac }); autoName(topic); setCards(HC.starter(k, topic)); toast(`'${s.n}' 틀을 만들었어요. 되돌리기도 할 수 있어요`); };
  $('#pname').oninput = e => { P.name = e.target.value || '이름 없는 작업'; touch('name'); };

  /* ---------- 디자인, 브랜드 ---------- */
  const pickG = (sel, k) => $(sel).onclick = e => { const b = e.target.closest('button'); if (!b) return; P.g[k] = b.dataset.v; touch(); side(); draw(); };
  pickG('#fonts', 'font'); pickG('#decos', 'deco');
  $('#ratio').onclick = e => { if (!e.target.dataset.v) return; P.ratio = e.target.dataset.v; touch(); side(); draw(); };
  $('#themes').onclick = e => { const b = e.target.closest('button'); if (!b) return; const t = HC.THEMES[+b.dataset.i]; Object.assign(P.g, { bg: t.bg, fg: t.fg, ac: t.ac }); touch(); side(); panel(); draw(); };
  document.querySelector('.left').addEventListener('input', e => {
    const t = e.target, v = t.type === 'checkbox' ? t.checked : t.value;
    if (t.dataset.g) { P.g[t.dataset.g] = v; draw(); touch('g' + t.dataset.g); } else if (t.dataset.b) { P.brand[t.dataset.b] = v; draw(); touch('b' + t.dataset.b); }
  });
  $('#logoFile').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { P.brand.logo = await HC.addImage(f, 800); P.brand.show = true; touch(); side(); draw(); } catch (x) { toast(x.message); } };
  $('#logoDel').onclick = () => { P.brand.logo = ''; touch(); side(); draw(); };
  $('#brandSave').onclick = async () => { const l = IM.get(P.brand.logo); await HC.db.kvPut('brand', { brand: P.brand, g: P.g, ratio: P.ratio, images: l ? { [P.brand.logo]: { url: l.url, name: l.name } } : {} }); toast('다음 새 작업부터 이대로 시작해요'); };

  /* ---------- 캡션 ---------- */
  function caption() { mark('#plats', plat); if ($('#cap') !== document.activeElement) $('#cap').value = P.caps[plat] || ''; if ($('#tags') !== document.activeElement) $('#tags').value = P.tags; count(); }
  const capText = k => [P.caps[k] || '', P.tags].filter(Boolean).join('\n\n');
  function count() { const n = [...capText(plat)].length, l = HC.PLATS[plat].limit; $('#capCount').textContent = l ? `${n}자 / 최대 ${l}자${n > l ? ' - 줄여야 올릴 수 있어요' : ''}` : `${n}자`; $('#capCount').style.color = l && n > l ? '#c0261b' : ''; }
  $('#plats').onclick = e => { if (e.target.dataset.v) { plat = e.target.dataset.v; caption(); } };
  $('#cap').oninput = e => { P.caps[plat] = e.target.value; count(); touch('cap' + plat); }; $('#tags').oninput = e => { P.tags = e.target.value; count(); touch('tags'); };
  $('#capMake').onclick = async () => { if (P.caps[plat] && !await ask('캡션을 새로 채울까요?', `${HC.PLATS[plat].n}에 적어 둔 글이 바뀌어요.`, '새로 채우기')) return; P.caps[plat] = HC.makeCaption(P, plat); if (!P.tags) P.tags = HC.makeTags(P); touch(); caption(); };
  $('#capCopy').onclick = () => (capText(plat) ? copy(capText(plat), '캡션을 복사했어요') : toast('먼저 캡션을 채워 주세요'));

  /* ---------- 작업 관리 ---------- */
  async function open(pr) { P = pr; if (!P.cards.length) P.cards = [HC.newCard('cover')]; cur = 0; selEl = null; hist = []; hp = -1; touch(); all(); }
  HC.openPacked = async k => { await saveNow(); await open(await HC.unpack(k)); };
  async function fresh() { const p = HC.newProject(), b = await HC.db.kvGet('brand').catch(() => null); if (b) { await HC.loadImages(b.images); const n = HC.normalize({ brand: b.brand, g: b.g, ratio: b.ratio }); p.brand = n.brand; p.g = n.g; p.ratio = n.ratio; } p.cards = [HC.newCard('cover'), HC.newCard('list'), HC.newCard('closing')]; return p; }
  async function projects() {
    const box = $('#plist'), L = (await HC.db.all()).sort((a, b) => b.updated - a.updated); box.textContent = '';
    L.forEach(k => box.append(mk('div', { className: k.id === P.id ? 'cur' : '' }, mk('span', {}, mk('strong', { textContent: k.name }), mk('small', { textContent: `카드 ${k.doc.cards.length}장, ${new Date(k.updated).toLocaleString('ko-KR', { dateStyle: 'medium', timeStyle: 'short' })}${k.id === P.id ? ', 지금 열려 있음' : ''}` })),
      mk('button', { className: 'b', textContent: '열기', disabled: k.id === P.id, onclick: async () => { await HC.openPacked(k); $('#dProjects').close(); } }),
      mk('button', { className: 'b', textContent: '복제', onclick: async () => { const id = HC.uid(), n = k.name + ' 복사본'; await HC.db.put({ ...k, id, name: n, updated: Date.now(), doc: { ...k.doc, id, name: n } }); projects(); } }),
      mk('button', { className: 'b', textContent: '삭제', disabled: k.id === P.id, onclick: async () => { if (await ask('작업을 지울까요?', `'${k.name}'을(를) 지우면 되살릴 수 없어요.`, '지우기')) { await HC.db.del(k.id); projects(); } } }))));
  }
  $('#openProjects').onclick = async () => { await saveNow(); await projects(); $('#dProjects').showModal(); };
  $('#newProject').onclick = async () => { await saveNow(); await open(await fresh()); $('#dProjects').close(); tab('make'); };
  $('#backup').onclick = () => HC.save(new Blob([JSON.stringify(HC.pack(P))], { type: 'application/json' }), HC.slug(P.name) + '_작업파일.json');
  $('#restore').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { const k = JSON.parse(await f.text()); if (!k.doc || !Array.isArray(k.doc.cards)) throw 0; const id = HC.uid(); await HC.openPacked({ ...k, doc: { ...k.doc, id } }); $('#dProjects').close(); toast('작업을 불러왔어요'); } catch (x) { toast('이 앱에서 저장한 작업 파일이 아니에요'); } };

  /* ---------- 내보내기 ---------- */
  let abort = null;
  $('#openExport').onclick = () => $('#dExport').showModal(); $('#cancelV').onclick = () => abort && abort.abort();
  $('#dExport').addEventListener('close', () => abort && abort.abort());
  $('#dExport').addEventListener('click', async e => {
    const x = e.target.dataset.x; if (!x) return; const bs = $$('[data-x]'), pr = $('#prog'), bar = $('#prog progress'), tx = $('#progT'), name = HC.slug(P.name), fmt = $('#fmt').value, mime = fmt === 'png' ? 'image/png' : 'image/jpeg', no = i => String(i + 1).padStart(2, '0');
    bs.forEach(b => b.disabled = true); pr.hidden = false; $('#cancelV').hidden = x !== 'video'; bar.value = 0; tx.textContent = '만드는 중이에요';
    try {
      await HC.loadFonts(P);
      if (x === 'one') HC.save(await HC.blobOf(HC.toCanvas(P, cur), mime), `${name}_${no(cur)}.${fmt}`);
      else if (x === 'zip') { const f = []; for (let i = 0; i < P.cards.length; i++) { f.push({ name: `${name}_${no(i)}.${fmt}`, blob: await HC.blobOf(HC.toCanvas(P, i), mime) }); bar.value = (i + 1) / P.cards.length; } Object.keys(HC.PLATS).forEach(k => P.caps[k] && f.push({ name: `캡션_${HC.PLATS[k].n}.txt`, blob: new Blob([capText(k)]) })); HC.save(await HC.zip(f), name + '.zip'); }
      else if (x === 'pdf') HC.save(await HC.pdf(P.cards.map((_, i) => HC.toCanvas(P, i))), name + '.pdf');
      else {
        const sec = +$('#sec').value; abort = new AbortController(); tx.textContent = `약 ${sec * P.cards.length}초 걸려요. 이 창을 켜 둔 채 기다려 주세요`;
        const r = await HC.video(P.cards.map((_, i) => HC.toCanvas(P, i)), sec, p => bar.value = p, abort.signal); if (!r) { toast('영상 만들기를 취소했어요'); return; } HC.save(r.blob, `${name}.${r.ext}`);
      }
      toast('파일을 만들었어요. 다운로드 폴더를 확인하세요');
    } catch (err) { toast(err.message || '파일을 만들지 못했어요'); } finally { abort = null; pr.hidden = true; bs.forEach(b => b.disabled = false); }
  });

  /* ---------- 설명서 ---------- */
  $('#openManual').onclick = () => { const f = $('#manFrame'); if (!f.getAttribute('src')) f.src = 'manual.html'; $('#dManual').showModal(); };
  $('#manClose').onclick = () => $('#dManual').close();
  $('#dManual').onclick = e => { if (e.target === e.currentTarget) e.target.close(); };
  $('#manPrint').onclick = () => { try { $('#manFrame').contentWindow.print(); } catch (e) { $('#manNew').click(); } };

  /* ---------- 처음 준비 ---------- */
  const btn = (v, t, o) => { const b = mk('button', { type: 'button', textContent: t, ...o }); b.dataset.v = v; return b; };
  Object.keys(HC.RATIOS).forEach(k => $('#ratio').append(btn(k, k)));
  HC.THEMES.forEach((t, i) => { const b = mk('button', { type: 'button', title: t.n, ariaLabel: t.n, textContent: '가' }, mk('i')); b.dataset.i = i; b.style.background = t.bg; b.style.color = t.fg; b.lastChild.style.background = t.ac; $('#themes').append(b); });
  Object.entries(HC.FONTS).forEach(([k, f]) => { const b = btn(k, f.n); b.style.fontFamily = `"${f.f}"`; $('#fonts').append(b); });
  $('#elFont').append(new Option('카드와 같게', ''), ...Object.entries(HC.FONTS).map(([k, f]) => new Option(f.n, k)));
  Object.entries(HC.DECOS).forEach(([k, n]) => { $('#decos').append(btn(k, n)); $('#cDeco').append(new Option(n, k)); }); $('#cDeco').prepend(new Option('전체 디자인과 같게', ''));
  Object.entries(HC.LAYOUTS).forEach(([k, l]) => $('#lays').append(btn(k, l.n)));
  Object.entries(HC.PLACES).forEach(([k, n]) => $('#place').append(new Option(n, k)));
  Object.entries(HC.STARTERS).forEach(([k, s]) => $('#starters').append(btn(k, s.n, { className: 'b' })));
  Object.entries(HC.PLATS).forEach(([k, s]) => $('#plats').append(btn(k, s.n)));
  Object.entries(HC.SHAPES).forEach(([k, n]) => { const b = mk('button', { type: 'button', className: 'b', textContent: n }); b.dataset.shape = k; $('#shapes').append(b); });
  HC.STICKERS.forEach(s => { const b = mk('button', { type: 'button', textContent: s }); b.dataset.stk = s; $('#stickers').append(b); });
  $('#tabs').onclick = e => e.target.dataset.t && tab(e.target.dataset.t); tab('make');
  new ResizeObserver(() => { if (P) { fit(); } }).observe($('#stage'));
  addEventListener('pagehide', () => { if (P && $('#saved').textContent === '저장 중…') saveNow(); });
  (async () => {
    let p = null; try { const id = await HC.db.kvGet('last'), k = id && await HC.db.get(id); if (k) p = await HC.unpack(k); } catch (e) { toast('저장된 작업을 불러오지 못했어요'); }
    await open(p || HC.sample());
  })();
})(window.HC);
