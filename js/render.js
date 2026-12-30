/* HappyCheon 카드뉴스 - 카드 그리기 (캔버스) */
(function (HC) {
  'use strict';
  const IM = HC.images = new Map(); // id -> {url, el, name}

  /* ---------- 색 ---------- */
  const rgb = h => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  const rgba = (h, a) => `rgba(${rgb(h).join(',')},${a})`;
  const mix = (a, b, t) => { const x = rgb(a), y = rgb(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
  const lum = h => { const c = rgb(h).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
  const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  const on = h => (contrast(h, '#1C1A35') >= contrast(h, '#FFFFFF') ? '#1C1A35' : '#FFFFFF');
  /* 배경에서 안 보이는 포인트 색은 글자색 쪽으로 당겨 읽히게 한다 */
  const visible = (c, bg, fg, min) => { let r = c; for (let t = 0; t <= 1 && contrast(r, bg) < min; t += .1) r = mix(c, fg, t); return r; };

  /* ---------- 글자 줄바꿈 ( **강조** 지원 ) ---------- */
  function layoutText(ctx, str, maxW) {
    const lines = [], sp = ctx.measureText(' ').width;
    let hl = false;
    for (const para of String(str || '').split('\n')) {
      let line = [], lw = 0;
      const flush = () => { lines.push({ seg: line, w: lw }); line = []; lw = 0; };
      for (const raw of para.split(' ')) {
        // 한 단어 안의 강조 조각들
        const parts = []; raw.split('**').forEach((t, i) => { if (i) hl = !hl; if (t) parts.push({ t, hl }); });
        if (!parts.length) continue;
        const ww = parts.reduce((s, p) => s + (p.w = ctx.measureText(p.t).width), 0);
        if (line.length && lw + sp + ww > maxW) flush();
        if (ww > maxW) {
          for (const p of parts) for (const ch of p.t) {
            const cw = ctx.measureText(ch).width;
            if (lw + cw > maxW && line.length) flush();
            line.push({ t: ch, hl: p.hl, w: cw, x: lw }); lw += cw;
          }
          continue;
        }
        if (line.length) lw += sp;
        for (const p of parts) { line.push({ ...p, x: lw }); lw += p.w; }
      }
      flush();
    }
    return lines;
  }

  /* 글 한 덩어리: {h, w, draw(x,y)} */
  function T(ctx, str, w, size, o) {
    const font = `${o.wt || 400} ${size}px "${o.f}", "Noto Sans KR", sans-serif`;
    ctx.font = font;
    let lines = layoutText(ctx, str, w);
    if (o.bal && lines.length > 1) { // 마지막 줄에 한 단어만 남지 않게 폭을 고르게
      const n = lines.length;
      for (let t = w * .96; t > w * .5; t -= w * .04) { const l = layoutText(ctx, str, t); if (l.length > n) break; lines = l; }
    }
    const lh = size * (o.lh || 1.5);
    return {
      h: lines.length * lh, w: Math.max(0, ...lines.map(l => l.w)),
      draw(x, y) {
        ctx.font = font; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        lines.forEach((l, i) => {
          const sx = o.al === 'center' ? x + (w - l.w) / 2 : o.al === 'right' ? x + w - l.w : x, cy = y + lh * (i + .5) + size * .03;
          for (const s of l.seg) {
            if (s.hl && o.mark) { ctx.fillStyle = o.mark; ctx.fillRect(sx + s.x - size * .05, cy + size * .12, s.w + size * .1, size * .36); }
          }
          for (const s of l.seg) { ctx.fillStyle = s.hl && o.hl ? o.hl : o.c; ctx.fillText(s.t, sx + s.x, cy); }
        });
      }
    };
  }

  const rr = (ctx, x, y, w, h, r) => { ctx.beginPath(); ctx.roundRect(x, y, w, h, Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2)); };
  const rows = b => String(b || '').split('\n').map(l => l.trim()).filter(Boolean).map(l => l.split('|').map(s => s.trim()));
  HC.rows = rows;

  function putImage(ctx, ref, x, y, w, h, r) {
    const it = ref && IM.get(ref.id);
    ctx.save(); rr(ctx, x, y, w, h, r || 0); ctx.clip();
    if (it) {
      const im = it.el, s = Math.max(w / im.width, h / im.height) * (ref.z || 1), iw = im.width * s, ih = im.height * s;
      ctx.drawImage(im, x + (w - iw) * ref.x, y + (h - ih) * ref.y, iw, ih);
    } else {
      ctx.fillStyle = 'rgba(128,132,150,.28)'; ctx.fillRect(x, y, w, h);
      ctx.fillStyle = 'rgba(128,132,150,.95)'; ctx.font = '700 32px "Noto Sans KR", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('사진 자리', x + w / 2, y + h / 2);
    }
    ctx.restore();
  }

  function deco(ctx, kind, W, H, S) {
    const a = S.ac;
    ctx.save();
    if (kind === 'bar') { ctx.fillStyle = a; ctx.fillRect(0, 0, W, 22); }
    else if (kind === 'frame') { ctx.strokeStyle = a; ctx.lineWidth = 10; rr(ctx, 34, 34, W - 68, H - 68, 30); ctx.stroke(); }
    else if (kind === 'dots') { ctx.fillStyle = rgba(S.fg, .11); for (let y = 30; y < H; y += 45) for (let x = 30; x < W; x += 45) { ctx.beginPath(); ctx.arc(x, y, 4, 0, 7); ctx.fill(); } }
    else if (kind === 'grid') { ctx.strokeStyle = rgba(S.fg, .08); ctx.lineWidth = 2; ctx.beginPath(); for (let x = 60; x < W; x += 60) { ctx.moveTo(x, 0); ctx.lineTo(x, H); } for (let y = 60; y < H; y += 60) { ctx.moveTo(0, y); ctx.lineTo(W, y); } ctx.stroke(); }
    else if (kind === 'blob') { ctx.fillStyle = rgba(a, .2); ctx.beginPath(); ctx.arc(W * .97, H * .04, W * .3, 0, 7); ctx.fill(); ctx.fillStyle = rgba(a, .13); ctx.beginPath(); ctx.arc(W * .02, H * .98, W * .24, 0, 7); ctx.fill(); }
    else if (kind === 'gradient') { const g = ctx.createLinearGradient(0, 0, W, H); g.addColorStop(0, S.bg); g.addColorStop(1, mix(S.bg, a, .38)); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
    else if (kind === 'stripe') { ctx.strokeStyle = rgba(a, .14); ctx.lineWidth = 26; ctx.beginPath(); for (let x = -H; x < W; x += 92) { ctx.moveTo(x, H); ctx.lineTo(x + H, 0); } ctx.stroke(); }
    else if (kind === 'wave') { [[.17, .1], [.26, .06]].forEach(([al, up]) => { ctx.fillStyle = rgba(a, al); ctx.beginPath(); ctx.moveTo(0, H); for (let x = 0; x <= W; x += 20) ctx.lineTo(x, H * (1 - up) + Math.sin(x / W * 7 + up * 40) * 30); ctx.lineTo(W, H); ctx.fill(); }); }
    ctx.restore();
  }

  /* ---------- 카드 모양별 내용 ---------- */
  // 세로로 쌓을 조각들 [{h, draw(x,y)}] 과 간격을 돌려준다
  function blocks(ctx, c, w, k, S) {
    const F = S.F, out = [], center = S.al === 'center';
    const title = (s, o) => T(ctx, s, w, s2(o && o.size || 74) * F.z, { f: F.f, wt: F.w, c: S.fg, hl: S.acT, al: S.al, lh: 1.25, bal: true });
    const s2 = n => n * k;
    const t = (s, ww, n, o) => T(ctx, s, ww, s2(n), Object.assign({ f: F.b, c: S.fg, hl: S.fg, mark: S.mark, lh: 1.5 }, o));
    const add = (b, gap) => { if (b) out.push({ b, gap: gap === undefined ? 0 : gap * k }); };
    const pill = (s, sz) => {
      if (!s) return null;
      const x = t(s, w * .9, sz || 30, { wt: 700, c: S.onAc, hl: S.onAc, mark: '', lh: 1.2 }), pw = x.w + s2(44), ph = x.h + s2(24);
      return { h: ph, draw(X, Y) { const px = center ? X + (w - pw) / 2 : X; ctx.fillStyle = S.ac; rr(ctx, px, Y, pw, ph, ph / 2); ctx.fill(); x.draw(px + s2(22), Y + s2(12)); } };
    };
    const R = rows(c.body);
    const head = size => { add(pill(c.tag), 0); if (c.title) add(title(c.title, { size }), 26); };
    const muted = rgba(S.fg, .74), soft = rgba(S.fg, .075), line = rgba(S.fg, .16);

    switch (c.layout) {
      case 'cover':
        add(pill(c.tag, 34), 0); if (c.title) add(title(c.title, { size: 112 }), 34);
        if (c.body) add(t(c.body, w, 42, { al: S.al }), 30); break;

      case 'closing':
        if (c.title) add(title(c.title, { size: 90 }), 0);
        if (c.body) add(t(c.body, w, 42, { al: S.al }), 28);
        add(pill(c.tag, 38), 48); break;

      case 'quote': {
        const q = s2(150);
        add({ h: q * .8, draw(X, Y) { ctx.fillStyle = S.acT; ctx.font = `900 ${q * 1.7}px "Noto Serif KR", serif`; ctx.textAlign = center ? 'center' : 'left'; ctx.textBaseline = 'top'; ctx.fillText('“', center ? X + w / 2 : X - q * .08, Y); } }, 0);
        if (c.title) add(title(c.title, { size: 70 }), 20);
        if (c.body) add(t(c.body, w, 36, { al: S.al, c: muted }), 34);
        if (c.tag) add(pill(c.tag), 30); break;
      }

      case 'list': case 'steps': case 'check': {
        head();
        const ic = s2(c.layout === 'check' ? 58 : 68), g = s2(30);
        R.forEach((r, i) => {
          const a = t(r[0], w - ic - g, 44, { wt: 700, lh: 1.35 }), d = r[1] ? t(r.slice(1).join(' '), w - ic - g, 35, { c: muted, lh: 1.45 }) : null;
          const h = Math.max(ic, a.h + (d ? d.h + s2(4) : 0));
          add({ h, draw(X, Y) {
            const cy = Y + ic / 2;
            if (c.layout === 'list') {
              ctx.fillStyle = S.acT; ctx.font = `${F.w} ${s2(50)}px "${F.f}", sans-serif`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(String(i + 1), X + s2(8), cy);
              if (i) { ctx.fillStyle = line; ctx.fillRect(X, Y - s2(20), w, 2); }
            } else if (c.layout === 'steps') {
              if (i < R.length - 1) { ctx.fillStyle = rgba(S.acT, .4); ctx.fillRect(X + ic / 2 - s2(3), Y + ic, s2(6), h - ic + s2(40)); }
              ctx.fillStyle = S.ac; ctx.beginPath(); ctx.arc(X + ic / 2, cy, ic / 2, 0, 7); ctx.fill();
              ctx.fillStyle = S.onAc; ctx.font = `700 ${s2(36)}px "Noto Sans KR", sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(i + 1), X + ic / 2, cy + s2(2));
            } else {
              ctx.fillStyle = S.ac; rr(ctx, X, Y, ic, ic, s2(16)); ctx.fill();
              ctx.strokeStyle = S.onAc; ctx.lineWidth = s2(8); ctx.lineCap = ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(X + ic * .26, Y + ic * .52); ctx.lineTo(X + ic * .44, Y + ic * .69); ctx.lineTo(X + ic * .75, Y + ic * .33); ctx.stroke();
            }
            const one = a.h + (d ? d.h + s2(4) : 0), ty = one < ic ? Y + (ic - one) / 2 : Y + Math.max(0, (ic - s2(44) * 1.35) / 2) * (d ? .3 : 1);
            a.draw(X + ic + g, ty); if (d) d.draw(X + ic + g, ty + a.h + s2(4));
          } }, i ? 40 : 52);
        }); break;
      }

      case 'compare': {
        head();
        const n = Math.max(2, ...R.map(r => r.length)), first = n > 2 ? w * .24 : w / 2, cw = i => (n > 2 ? (i ? (w - first) / (n - 1) : first) : w / 2), pad = s2(20);
        R.forEach((r, ri) => {
          const cells = []; for (let i = 0; i < n; i++) {
            const lead = n > 2 && i === 0, hd = ri === 0, last = i === n - 1;
            cells.push(t(r[i] || '', cw(i) - pad * 2, hd ? 40 : 36, { al: 'center', wt: hd || lead ? 700 : 400, lh: 1.35, c: hd && last ? S.onAc : lead ? muted : S.fg, bal: true }));
          }
          const h = Math.max(...cells.map(x => x.h)) + s2(ri ? 46 : 36);
          add({ h, draw(X, Y) {
            let x = X;
            for (let i = 0; i < n; i++) {
              const W2 = cw(i), last = i === n - 1;
              if (last) { ctx.fillStyle = ri ? rgba(S.acT, .13) : S.ac; ctx.fillRect(x, Y, W2, h); }
              else if (!(n > 2 && i === 0)) { ctx.fillStyle = ri ? soft : rgba(S.fg, .17); ctx.fillRect(x, Y, W2, h); }
              cells[i].draw(x + pad, Y + (h - cells[i].h) / 2); x += W2;
            }
            if (ri) { ctx.fillStyle = line; ctx.fillRect(X, Y, w, 2); }
          } }, ri ? 0 : 48);
        }); break;
      }

      case 'number': {
        head(62);
        const big = R.length > 2 ? 120 : R.length > 1 ? 165 : 250;
        R.forEach((r, i) => {
          let sz = s2(big); ctx.font = `${F.w} ${sz}px "${F.f}", sans-serif`;
          const mw = ctx.measureText(r[0]).width; if (mw > w) sz *= w / mw;
          add({ h: sz * 1.24, draw(X, Y) { ctx.font = `${F.w} ${sz}px "${F.f}", sans-serif`; ctx.fillStyle = S.acT; ctx.textAlign = center ? 'center' : 'left'; ctx.textBaseline = 'middle'; ctx.fillText(r[0], center ? X + w / 2 : X - sz * .03, Y + sz * .57); } }, i ? 34 : 30);
          if (r[1]) add(t(r.slice(1).join(' '), w, 42, { al: S.al }), 6);
        }); break;
      }

      case 'chart': {
        head();
        const val = r => Math.abs(parseFloat(String(r[1] || '').replace(/,/g, ''))) || 0, mx = Math.max(1e-9, ...R.map(val));
        R.forEach((r, i) => {
          const a = t(r[0], w * .68, 38, { wt: 700, lh: 1.3 }), b = t(r[1] || '', w * .3, 40, { wt: 700, lh: 1.3, al: 'right' }), bh = s2(46), v = val(r);
          add({ h: Math.max(a.h, b.h) + s2(12) + bh, draw(X, Y) {
            a.draw(X, Y); b.draw(X + w * .7, Y); const y = Y + Math.max(a.h, b.h) + s2(12);
            ctx.fillStyle = soft; rr(ctx, X, y, w, bh, s2(10)); ctx.fill();
            if (v) { ctx.fillStyle = v === mx ? S.acT : rgba(S.acT, .5); rr(ctx, X, y, Math.max(bh * .3, w * v / mx), bh, s2(10)); ctx.fill(); }
          } }, i ? 34 : 50);
        }); break;
      }

      case 'qna': {
        head();
        const ic = s2(62), g = s2(24), p = s2(28);
        R.forEach((r, i) => {
          const q = t(r[0], w - ic - g, 43, { wt: 700, lh: 1.35 }), a = r[1] ? t(r.slice(1).join(' '), w - p * 2, 36, { lh: 1.5 }) : null, qh = Math.max(ic, q.h);
          add({ h: qh + (a ? a.h + p * 1.5 + s2(16) : 0), draw(X, Y) {
            ctx.fillStyle = S.ac; ctx.beginPath(); ctx.arc(X + ic / 2, Y + ic / 2, ic / 2, 0, 7); ctx.fill();
            ctx.fillStyle = S.onAc; ctx.font = `900 ${s2(36)}px "Noto Sans KR", sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('Q', X + ic / 2, Y + ic / 2 + s2(1));
            q.draw(X + ic + g, Y + Math.max(0, (qh - q.h) / 2));
            if (a) { const y = Y + qh + s2(16); ctx.fillStyle = soft; rr(ctx, X, y, w, a.h + p * 1.5, s2(20)); ctx.fill(); a.draw(X + p, y + p * .75); }
          } }, i ? 40 : 50);
        }); break;
      }

      case 'info': {
        head();
        const lw = Math.min(w * .32, Math.max(...R.map(r => t(r[0], w, 36, { wt: 700 }).w), 0) + s2(36));
        R.forEach((r, i) => {
          const a = t(r[0], lw - s2(10), 36, { wt: 700, c: S.acT, hl: S.acT, lh: 1.45 }), b = t(r.slice(1).join(' '), w - lw, 38, { lh: 1.45 }), h = Math.max(a.h, b.h) + s2(44);
          add({ h, draw(X, Y) { ctx.fillStyle = i ? line : S.acT; ctx.fillRect(X, Y, w, i ? 2 : s2(5)); a.draw(X, Y + s2(22)); b.draw(X + lw, Y + s2(22)); } }, i ? 0 : 46);
        }); break;
      }

      case 'gallery': head(58); if (c.body) add(t(c.body, w, 38, { al: S.al }), 18); break;

      default:
        head(78); if (c.body) add(t(c.body, w, 44, { al: S.al, lh: 1.62 }), 36);
    }
    return { out, h: out.reduce((s, o, i) => s + o.b.h + (i ? o.gap : 0), 0) };
  }

  const KMAX = { list: 1.35, steps: 1.35, check: 1.35, compare: 1.3, chart: 1.3, qna: 1.3, info: 1.35, text: 1.12, cover: 1.12 };
  const MID = ['cover', 'closing', 'quote', 'number', 'text'];

  /* 카드 한 장을 그린다. 돌려주는 값: {k: 글자 축소 비율, box: 내용 영역} */
  HC.paint = function (ctx, P, i) {
    const c = P.cards[i], g = P.g, n = P.cards.length, [W, H] = HC.RATIOS[P.ratio];
    const wide = W > H, tall = H / W > 1.6;
    let bg = c.bg || g.bg, fg = c.fg || g.fg, ac = c.ac || g.ac;
    if (g.ends && !c.bg && n > 1 && (i === 0 || i === n - 1)) { bg = g.ac; fg = c.fg || on(bg); ac = c.ac || (contrast(g.bg, bg) > 2.5 ? g.bg : fg); }
    const gal = c.layout === 'gallery', im = !gal && c.imgs[0], place = im ? c.place : '';
    if (place === 'bg') { fg = c.fg || '#FFFFFF'; bg = '#14141C'; }
    const F = HC.FONTS[g.font], left = ['list', 'steps', 'check', 'compare', 'chart', 'qna', 'info'].includes(c.layout);
    const S = { bg, fg, ac, F, onAc: on(ac), acT: visible(ac, bg, fg, 2.6), mark: rgba(ac, contrast(ac, bg) > 6 ? .38 : .5) };
    S.al = c.align === 'auto' ? (c.layout === 'closing' ? 'center' : 'left') : c.align;
    if (left && c.align === 'auto') S.al = 'left';

    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip();
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    if (place !== 'bg') deco(ctx, c.deco || g.deco, W, H, S);

    const px = wide ? 120 : 88, brandOn = P.brand.show && (P.brand.name || P.brand.logo);
    const a = { x: px, y: tall ? 230 : brandOn ? 168 : 104, w: W - px * 2, b: H - (tall ? 270 : 138) };
    let ir = null;
    if (gal) {
      const list = c.imgs.length ? c.imgs : [null], gy = a.y, gh = (a.b - a.y) * (wide ? .62 : .64), q = 14, L = list.length;
      const cell = L === 1 ? [[0, 0, 1, 1]] : L === 2 ? [[0, 0, .5, 1], [.5, 0, .5, 1]] : L === 3 ? [[0, 0, .6, 1], [.6, 0, .4, .5], [.6, .5, .4, .5]] : [[0, 0, .5, .5], [.5, 0, .5, .5], [0, .5, .5, .5], [.5, .5, .5, .5]];
      list.forEach((m, j) => { const z = cell[j]; putImage(ctx, m, a.x + z[0] * a.w + (z[0] ? q / 2 : 0), gy + z[1] * gh + (z[1] ? q / 2 : 0), z[2] * a.w - (z[2] < 1 ? q / 2 : 0), z[3] * gh - (z[3] < 1 ? q / 2 : 0), 22); });
      a.y += gh + 40;
    } else if (place === 'bg') {
      ir = [0, 0, W, H]; putImage(ctx, im, 0, 0, W, H);
      const v = ctx.createLinearGradient(0, 0, 0, H); v.addColorStop(0, `rgba(12,12,20,${c.dim * .75})`); v.addColorStop(.5, `rgba(12,12,20,${c.dim * .85})`); v.addColorStop(1, `rgba(12,12,20,${Math.min(.96, c.dim * 1.55)})`);
      ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
    } else if (place === 'top') { ir = [0, 0, W, H * .43]; a.y = H * .43 + 56; }
    else if (place === 'bottom') { ir = [0, H * .57, W, H * .43]; a.b = H * .57 - 50; }
    else if (place === 'left') { ir = [0, 0, W * .43, H]; a.x = W * .43 + 56; a.w = W - a.x - px * .7; }
    else if (place === 'right') { ir = [W * .57, 0, W * .43, H]; a.w = W * .57 - 56 - a.x; }
    else if (place === 'frame') { const h = (a.b - a.y) * .44; ir = [a.x, a.y, a.w, h]; a.y += h + 46; }
    if (ir && place !== 'bg') putImage(ctx, im, ir[0], ir[1], ir[2], ir[3], place === 'frame' ? 30 : 0);

    // 내용: 자리에 맞을 때까지 줄이고, 남으면 키운다
    const room = a.b - a.y; let k = KMAX[c.layout] || 1, B;
    for (let t = 0; t < 40; t++) { B = blocks(ctx, c, a.w, k * c.scale, S); if (B.h <= room || k * c.scale < .3) break; k *= .96; }
    const va = c.va !== 'auto' ? c.va : place === 'bg' ? 'bottom' : ir || gal ? 'top' : MID.includes(c.layout) ? 'middle' : B.h < room * .72 ? 'middle' : 'top';
    const x0 = a.x + c.ox * W;
    let y = (va === 'middle' ? a.y + (room - B.h) / 2 : va === 'bottom' ? a.b - B.h : a.y) + c.oy * H;
    const box = { x: x0, y, w: a.w, h: B.h };
    B.out.forEach((o, j) => { if (j) y += o.gap; o.b.draw(x0, y); y += o.b.h; });

    // 머리말과 꼬리말
    const over = (x, yy) => ir && place !== 'frame' && x >= ir[0] && x <= ir[0] + ir[2] && yy >= ir[1] && yy <= ir[1] + ir[3];
    const small = (s, x, yy, al, wt) => { if (!s) return; const o = over(x, yy); ctx.save(); if (o) { ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = 14; } ctx.fillStyle = o ? '#fff' : rgba(fg, .72); ctx.font = `${wt || 700} 29px "${F.b}", "Noto Sans KR", sans-serif`; ctx.textAlign = al; ctx.textBaseline = 'middle'; ctx.fillText(s, x, yy); ctx.restore(); };
    const hy = tall ? 160 : 92, fy = H - (tall ? 190 : 72);
    if (brandOn) {
      const lg = P.brand.logo && IM.get(P.brand.logo);
      if (lg) { const s = Math.min(280 / lg.el.width, 84 / lg.el.height), w = lg.el.width * s, h = lg.el.height * s; ctx.drawImage(lg.el, W - px - w, hy - h / 2, w, h); }
      else small(P.brand.name, W - px, hy, 'right');
    }
    if (P.brand.show && P.brand.handle) small('@' + P.brand.handle.replace(/^@/, ''), px, fy, 'left');
    if (g.page && n > 1) small(`${i + 1} / ${n}`, W - px, fy, 'right');

    c.els.forEach(e => drawEl(ctx, e, W, H, F));
    ctx.restore();
    return { k: k * c.scale, box };
  };

  /* ---------- 자유롭게 놓는 요소 ---------- */
  function elText(ctx, e, W, F) {
    const f = e.font ? HC.FONTS[e.font] : F, pad = e.box ? e.s * W * .35 : 0;
    return { t: T(ctx, e.text || ' ', e.w * W - pad * 2, e.s * W * f.z, { f: f.f, wt: f.w, c: e.color, hl: e.color, al: 'center', lh: 1.25 }), pad };
  }
  HC.elSize = function (ctx, e, P) {
    const W = HC.RATIOS[P.ratio][0], w = e.w * W;
    if (e.type === 'text') { const r = elText(ctx, e, W, HC.FONTS[P.g.font]); return [w, r.t.h + r.pad * 1.4]; }
    if (e.type === 'emoji') return [w, w];
    if (e.type === 'image') { const m = IM.get(e.img); return [w, m ? w * m.el.height / m.el.width : w]; }
    return [w, e.h * W];
  };
  function drawEl(ctx, e, W, H, F) {
    const cx = e.x * W, cy = e.y * H, w = e.w * W;
    if (e.type === 'mosaic') { // 아래 그림을 크게 뭉갠다
      const h = e.h * W, m = ctx.getTransform(), cv = ctx.canvas, s = m.a;
      const x = Math.max(0, cx - w / 2), y = Math.max(0, cy - h / 2), x2 = Math.min(W, cx + w / 2), y2 = Math.min(H, cy + h / 2);
      if (x2 - x < 2 || y2 - y < 2) return;
      const nx = Math.max(2, Math.round((x2 - x) / Math.max(18, w / 7))), ny = Math.max(2, Math.round((y2 - y) / Math.max(18, w / 7)));
      let src = cv, r = [x * s + m.e, y * s + m.f, (x2 - x) * s, (y2 - y) * s];
      // 반씩 줄여야 색이 고르게 섞인다
      let tw = Math.max(nx, Math.round(r[2] / 2)), th = Math.max(ny, Math.round(r[3] / 2));
      for (;;) {
        const t = document.createElement('canvas'); t.width = tw; t.height = th; t.getContext('2d').drawImage(src, ...r, 0, 0, tw, th);
        src = t; r = [0, 0, tw, th]; if (tw === nx && th === ny) break;
        tw = Math.max(nx, tw >> 1); th = Math.max(ny, th >> 1);
      }
      ctx.save(); ctx.imageSmoothingEnabled = false; ctx.drawImage(src, x, y, x2 - x, y2 - y); ctx.restore(); return;
    }
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(e.rot * Math.PI / 180); ctx.globalAlpha = e.op;
    if (e.type === 'text') {
      const r = elText(ctx, e, W, F), h = r.t.h + r.pad * 1.4;
      if (e.box) { const bw = Math.min(w, r.t.w + r.pad * 2); ctx.fillStyle = e.box; rr(ctx, -bw / 2, -h / 2, bw, h, r.pad * .7); ctx.fill(); }
      r.t.draw(-w / 2 + r.pad, -h / 2 + r.pad * .7);
    } else if (e.type === 'emoji') {
      ctx.font = `${w * .8}px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#000'; ctx.fillText(e.text, 0, w * .05);
    } else if (e.type === 'image') {
      const m = IM.get(e.img); if (m) { const h = w * m.el.height / m.el.width; ctx.drawImage(m.el, -w / 2, -h / 2, w, h); }
    } else {
      const h = e.h * W; ctx.fillStyle = ctx.strokeStyle = e.color;
      if (e.shape === 'circle') { ctx.beginPath(); ctx.ellipse(0, 0, w / 2, h / 2, 0, 0, 7); ctx.fill(); }
      else if (e.shape === 'line') { rr(ctx, -w / 2, -h / 2, w, h, h / 2); ctx.fill(); }
      else if (e.shape === 'arrow') { const hd = Math.min(w * .5, h); ctx.beginPath(); ctx.moveTo(-w / 2, -h * .17); ctx.lineTo(w / 2 - hd, -h * .17); ctx.lineTo(w / 2 - hd, -h / 2); ctx.lineTo(w / 2, 0); ctx.lineTo(w / 2 - hd, h / 2); ctx.lineTo(w / 2 - hd, h * .17); ctx.lineTo(-w / 2, h * .17); ctx.fill(); }
      else if (e.shape === 'star') { ctx.beginPath(); for (let j = 0; j < 10; j++) { const q = -Math.PI / 2 + j * Math.PI / 5, z = j % 2 ? .42 : 1; ctx.lineTo(Math.cos(q) * w / 2 * z, Math.sin(q) * h / 2 * z); } ctx.fill(); }
      else if (e.shape === 'bubble') { const b = h * .82; rr(ctx, -w / 2, -h / 2, w, b, b * .3); ctx.fill(); ctx.beginPath(); ctx.moveTo(-w * .28, -h / 2 + b - 1); ctx.lineTo(-w * .3, h / 2); ctx.lineTo(-w * .1, -h / 2 + b - 1); ctx.fill(); }
      else { rr(ctx, -w / 2, -h / 2, w, h, 16); ctx.fill(); }
    }
    ctx.restore();
  }

  /* 카드에 쓰인 글자만큼 웹 글꼴을 미리 받는다 */
  HC.loadFonts = function (P) {
    if (!document.fonts) return Promise.resolve();
    const txt = P.cards.map(c => c.tag + c.title + c.body + c.els.map(e => e.text).join('')).join('') + P.brand.name + P.brand.handle + '0123456789/@Q“사진자리';
    const set = new Set(['700 40px "Noto Sans KR"', '900 40px "Noto Serif KR"']);
    const use = k => { const f = HC.FONTS[k]; set.add(`${f.w} 40px "${f.f}"`); set.add(`400 40px "${f.b}"`); set.add(`700 40px "${f.b}"`); };
    use(P.g.font); P.cards.forEach(c => c.els.forEach(e => e.font && use(e.font)));
    return Promise.race([Promise.all([...set].map(f => document.fonts.load(f, txt).catch(() => 0))), new Promise(r => setTimeout(r, 6000))]);
  };

  /* 원본 크기 캔버스를 새로 만든다 */
  HC.toCanvas = function (P, i, width) {
    const [W, H] = HC.RATIOS[P.ratio], s = (width || W) / W, cv = document.createElement('canvas');
    cv.width = Math.round(W * s); cv.height = Math.round(H * s);
    const x = cv.getContext('2d'); x.scale(s, s); HC.paint(x, P, i); return cv;
  };
})(window.HC);
