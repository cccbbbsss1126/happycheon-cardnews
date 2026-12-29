/* HappyCheon 카드뉴스 - 글을 카드로 나누기, AI 주고받기, 캡션 */
(function (HC) {
  'use strict';
  const EMO = /^\p{Extended_Pictographic}/u;
  const LIST = /^(?:[-•·*✔✅☑▶]\uFE0F?\s*|\d{1,2}[.)]\s+)/u;
  const MEDIA = /^[\[(<【]?\s*(?:📷|📸|🎬|🎥)?\s*(?:사진|영상|동영상|이미지|지도)\s*(?:\d|[:：\])>】]|자리|삽입|첨부|$)/u;
  const INFO = /^(주소|위치|영업|운영|전화|연락|주차|예약|휴무|메뉴|가격|기간|대상|장소|문의|브레이크|라스트|가는)/;
  const strip = s => s.replace(/^\p{Extended_Pictographic}[\uFE0F\u200D\p{Extended_Pictographic}]*\s*/u, '').replace(/^#+\s*/, '').replace(/^\*\*(.+)\*\*$/, '$1').trim();
  const sentences = s => s.split(/(?<=[.!?…~])\s+/).map(x => x.trim()).filter(Boolean);
  const HELLO = /^(안녕하세요|안녕하세용|반갑습니다|반가워요)[^.!?~]{0,20}[.!?~]*$/;

  function sections(text) {
    const out = [], tags = []; let cur = { title: '', paras: [], list: [], num: 0 }, forced = false;
    const push = () => { if (cur.title || cur.paras.length || cur.list.length) out.push(cur); };
    const lines = text.replace(/\r/g, '').split('\n').map(l => l.trim());
    lines.forEach((raw, i) => {
      let l = raw;
      const mark = l.match(/^【([^】]*)】\s*(.*)$/); // 블로그 원고의 서식 표시
      if (mark) { if (/인용구\s*2/.test(mark[1]) || !mark[2]) return; l = mark[2]; forced = true; }
      if (!l || /^[-=_─]{3,}$/.test(l) || MEDIA.test(l)) return;
      const hs = l.match(/#[^\s#]+/g);
      if (hs && l.replace(/#[^\s#]+/g, '').trim() === '') { if (hs.length > 1 || !/^#{1,6}\s/.test(l)) { tags.push(...hs); return; } }
      const isList = !forced && LIST.test(l);
      const alone = !lines[i - 1] && !lines[i + 1];
      const head = forced || /^#{1,6}\s/.test(l) || (!isList && l.length <= 40 && (EMO.test(l) || /^\*\*.+\*\*$/.test(l) || (alone && l.length <= 26 && !/[.,]$/.test(l) && i > 0)));
      forced = false;
      if (head) { push(); cur = { title: strip(l), paras: [], list: [], num: 0 }; }
      else if (isList) { if (/^\d/.test(l)) cur.num++; cur.list.push(strip(l.replace(LIST, ''))); }
      else cur.paras.push(l);
    });
    push(); return { out, tags };
  }

  const item = s => { const m = s.match(/^\**([^:：|]{1,18})\**\s*(?:[:：|]|\s[-–]\s)\s*(.+)$/); return m && !/\d$/.test(m[1]) ? `${m[1].replace(/\*/g, '').trim()} | ${m[2].trim()}` : s; };

  /* 글 -> 카드. mode: short(요약), full(전부) */
  HC.textToCards = function (text, mode) {
    const { out, tags } = sections(text); if (!out.length) return null;
    const cards = [], N = HC.newCard; let first = out[0], title = first.title, sub = '';
    if (!title) { title = first.paras.shift() || first.list.shift() || ''; }
    title = strip(title);
    if (title.length > 44) { const s = sentences(title); sub = s.slice(1).join(' '); title = s[0]; }
    if (!sub && first.paras.length) { const ss = sentences(first.paras.join(' ')).filter(x => !HELLO.test(x)); first.paras = ss.length ? [ss.join(' ')] : []; sub = ss[0] || ''; }
    cards.push(N('cover', '', title, (sub || '').slice(0, 70)));
    out.forEach((s, si) => {
      const name = s.title || (si ? '이어서' : '');
      const text = si === 0 && sub && s.paras.length ? s.paras.join(' ').replace(sub, '').trim() : s.paras.join(' ');
      if (text && !(si === 0 && mode !== 'full' && out.length > 1)) {
        const ss = sentences(text), groups = []; let buf = '';
        for (const x of ss) { if (buf && (buf + ' ' + x).length > 105) { groups.push(buf); buf = x; } else buf = buf ? buf + ' ' + x : x; }
        if (buf) groups.push(buf);
        (mode === 'full' ? groups : groups.slice(0, 1)).forEach((g, i) => cards.push(N('text', '', i ? '' : si ? name : '', sentences(g).join('\n'))));
      }
      if (s.list.length) {
        const it = s.list.map(item), info = s.list.filter(x => INFO.test(x) && /[:：|]/.test(x)).length >= s.list.length / 2;
        const lay = info ? 'info' : s.num >= s.list.length / 2 && /순서|방법|단계|하기|과정/.test(s.title) ? 'steps' : /추천|체크|확인|주의|알고|좋은 점|팁/.test(s.title) ? 'check' : 'list';
        for (let i = 0; i < it.length; i += 5) cards.push(N(lay, '', name || (info ? '기본 정보' : '정리'), it.slice(i, i + 5).join('\n')));
      }
    });
    cards.push(N('closing'));
    return { cards: cards.slice(0, 20), cut: cards.length > 20, tags: [...new Set(tags)].join(' ') };
  };

  HC.starter = function (key, topic) {
    const s = HC.STARTERS[key];
    return s.c.map(([l, t, h, b]) => HC.newCard(l, t, h.replace('{T}', topic || '주제'), b));
  };

  /* ---------- AI 주고받기 (API 키 없이) ---------- */
  HC.aiPrompt = function (o) {
    const lay = Object.entries(HC.LAYOUTS).map(([k, v]) => `- ${k} (${v.n}): ${v.hint}`).join('\n');
    return `너는 한국어 SNS 카드뉴스 편집자다. 아래 내용으로 카드뉴스 ${o.count}장을 만들어라.

[주제] ${o.topic || '(원문에서 정하기)'}
[읽는 사람] ${o.target || '일반인'}
[말투] ${o.tone || '친근한 존댓말'}
${o.src ? `[원문]\n${o.src}\n` : ''}
[규칙]
- 첫 장은 cover, 마지막 장은 closing. 사이에는 내용에 맞는 layout을 다양하게 골라 쓴다.
- 제목은 24자 안팎, 필요하면 \\n으로 두 줄. tag는 8자 이내.
- 목록형은 3~5줄, 설명은 30자 안팎. 한 장에 한 가지만 담는다.
- 구체적으로 쓴다. 단, 원문에 없거나 확실하지 않은 수치·가격·주소·후기는 지어내지 말고 "확인 필요"라고 적는다.
- body에서 강조할 말은 **별표 두 개**로 감싼다.

[layout과 body 쓰는 법]
${lay}

[답 형식] 설명 없이 JSON 하나로만 답한다.
{"name":"작업 이름","cards":[{"layout":"cover","tag":"","title":"","body":""}],"captions":{"insta":"","threads":"500자 이내","facebook":"","blog":""},"hashtags":["해시태그"]}`;
  };

  HC.readAi = function (text) {
    const a = text.indexOf('{'), b = text.lastIndexOf('}');
    if (a < 0 || b <= a) throw new Error('답에서 JSON을 찾지 못했어요. AI의 답 전체를 복사해 주세요.');
    let j; try { j = JSON.parse(text.slice(a, b + 1)); } catch (e) { throw new Error('답이 중간에 끊겼거나 형식이 달라요. AI에게 "JSON만 다시 보내줘"라고 해 주세요.'); }
    if (!Array.isArray(j.cards) || !j.cards.length) throw new Error('답에 카드 내용이 없어요.');
    const p = HC.normalize({ name: j.name, cards: j.cards, caps: j.captions });
    const tags = (Array.isArray(j.hashtags) ? j.hashtags : []).map(t => '#' + String(t).replace(/[#\s]/g, '')).filter(t => t.length > 1).join(' ');
    return { name: typeof j.name === 'string' ? j.name : '', cards: p.cards, caps: p.caps, tags };
  };

  /* ---------- 캡션 ---------- */
  HC.makeCaption = function (P, plat) {
    const plain = s => s.replace(/\*\*/g, '').replace(/\n/g, ' ').trim(), c0 = P.cards[0]; if (!c0) return '';
    const mid = P.cards.slice(1).filter(c => c.layout !== 'closing'), end = P.cards.find(c => c.layout === 'closing');
    const L = [plain(c0.title)]; if (c0.body) L.push(plain(c0.body)); L.push('');
    if (plat === 'threads') mid.slice(0, 5).forEach(c => c.title && L.push('· ' + plain(c.title)));
    else mid.forEach(c => {
      if (c.title) L.push((plat === 'blog' ? '■ ' : '📌 ') + plain(c.title));
      if (['text', 'quote', 'gallery'].includes(c.layout)) { if (c.body) L.push(plain(c.body)); }
      else HC.rows(c.body).slice(c.layout === 'compare' ? 1 : 0).forEach(r => L.push('- ' + plain(r[0]) + (r[1] ? ': ' + plain(r.slice(1).join(' / ')) : '')));
      L.push('');
    });
    if (end) { L.push('', plain(end.title)); if (end.body) L.push(plain(end.body)); }
    if (P.brand.handle) L.push('', '@' + P.brand.handle.replace(/^@/, ''));
    return L.join('\n').replace(/\n{3,}/g, '\n\n').trim();
  };
  HC.makeTags = function (P) {
    const words = (P.topic || P.name).split(/[\s,]+/).filter(w => w.length > 1);
    return [...new Set([(P.topic || P.name), ...words, P.brand.name, '카드뉴스'].filter(Boolean).map(t => '#' + t.replace(/[^\p{L}\p{N}_]/gu, '')))].filter(t => t.length > 2).slice(0, 8).join(' ');
  };
})(window.HC);
