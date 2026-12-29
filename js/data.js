/* HappyCheon 카드뉴스 - 고정 데이터와 기본 틀 */
window.HC = window.HC || {};
(function (HC) {
  'use strict';

  HC.RATIOS = {
    '4:5': [1080, 1350], '1:1': [1080, 1080], '3:4': [1080, 1440],
    '9:16': [1080, 1920], '16:9': [1920, 1080]
  };

  /* f: 글꼴 이름, w: 제목 굵기, b: 본문 글꼴, z: 크기 보정 */
  HC.FONTS = {
    sans: { n: '본고딕', f: 'Noto Sans KR', w: 900, b: 'Noto Sans KR', z: 1 },
    serif: { n: '본명조', f: 'Noto Serif KR', w: 900, b: 'Noto Serif KR', z: 1 },
    black: { n: '검은고딕', f: 'Black Han Sans', w: 400, b: 'Noto Sans KR', z: 1.06 },
    dohyeon: { n: '도현', f: 'Do Hyeon', w: 400, b: 'Noto Sans KR', z: 1.08 },
    jua: { n: '주아', f: 'Jua', w: 400, b: 'Gowun Dodum', z: 1.04 },
    gowun: { n: '고운돋움', f: 'Gowun Dodum', w: 400, b: 'Gowun Dodum', z: 1 },
    pen: { n: '나눔손글씨', f: 'Nanum Pen Script', w: 400, b: 'Gowun Dodum', z: 1.35 }
  };

  HC.THEMES = [
    { n: '해피 옐로', bg: '#FFD02E', fg: '#1C1A35', ac: '#2B45E0' },
    { n: '잉크 & 옐로', bg: '#1C1A35', fg: '#FFFFFF', ac: '#FFD02E' },
    { n: '화이트 & 블루', bg: '#FFFFFF', fg: '#15193A', ac: '#2B50FF' },
    { n: '토마토', bg: '#FFF1EC', fg: '#3A1210', ac: '#E5392B' },
    { n: '숯불', bg: '#211A18', fg: '#FFF6EE', ac: '#FF7A3C' },
    { n: '숲', bg: '#12382B', fg: '#F3FAF4', ac: '#A8E05F' },
    { n: '민트', bg: '#E2F6EF', fg: '#0C3B35', ac: '#00907A' },
    { n: '바다', bg: '#0A3A66', fg: '#FFFFFF', ac: '#6FD6FF' },
    { n: '벚꽃', bg: '#FFE6EE', fg: '#4A1530', ac: '#D92D6F' },
    { n: '포도', bg: '#33204F', fg: '#FFFFFF', ac: '#FFB3D9' },
    { n: '안개', bg: '#EDF0F4', fg: '#20262E', ac: '#4C5B70' },
    { n: '블랙 & 화이트', bg: '#0E0E10', fg: '#FFFFFF', ac: '#FFFFFF' }
  ];

  HC.DECOS = {
    none: '없음', bar: '윗줄', frame: '테두리', dots: '점무늬', grid: '모눈',
    blob: '동그라미', gradient: '그라데이션', stripe: '사선', wave: '물결'
  };

  /* hint: 내용 칸에 적는 방법, ex: 새 카드의 예시 내용 */
  HC.LAYOUTS = {
    cover: { n: '표지', hint: '부제목을 적어요', ex: ['새 이야기', '제목을\n적어 주세요', '한 줄 소개를 적어 주세요'] },
    text: { n: '글', hint: '본문을 적어요. **별표 두 개**로 감싸면 강조돼요', ex: ['이야기', '작은 제목', '본문을 적어 주세요.\n**강조할 말**은 별표로 감싸요.'] },
    list: { n: '목록', hint: '한 줄에 하나씩: 항목 | 설명', ex: ['핵심', '꼭 알아둘 3가지', '첫 번째 | 설명을 적어 주세요\n두 번째 | 설명을 적어 주세요\n세 번째 | 설명을 적어 주세요'] },
    steps: { n: '순서', hint: '한 줄에 한 단계씩: 할 일 | 설명', ex: ['따라 하기', '이 순서대로 해 보세요', '준비하기 | 필요한 것을 모아요\n시작하기 | 작은 것부터 해요\n점검하기 | 결과를 확인해요'] },
    check: { n: '체크리스트', hint: '한 줄에 하나씩: 항목 | 설명', ex: ['확인', '이런 분께 추천해요', '첫 번째 확인할 것\n두 번째 확인할 것\n세 번째 확인할 것'] },
    compare: { n: '비교표', hint: '첫 줄은 제목 줄: 구분 | 왼쪽 | 오른쪽', ex: ['비교', '무엇이 다를까요', '구분 | A | B\n가격 | 적어 주세요 | 적어 주세요\n장점 | 적어 주세요 | 적어 주세요'] },
    number: { n: '큰 숫자', hint: '한 줄에 하나씩: 숫자 | 설명', ex: ['숫자로 보기', '한눈에 보는 숫자', '00% | 숫자의 뜻을 적어 주세요'] },
    chart: { n: '막대그래프', hint: '한 줄에 하나씩: 이름 | 숫자 (단위도 가능)', ex: ['그래프', '크기를 비교해요', '항목 1 | 40%\n항목 2 | 65%\n항목 3 | 90%'] },
    quote: { n: '인용', hint: '말한 사람이나 출처를 적어요', ex: ['', '기억에 남는 한마디를 적어 주세요', '말한 사람'] },
    qna: { n: '질문답변', hint: '한 줄에 하나씩: 질문 | 답', ex: ['Q&A', '자주 묻는 질문', '질문을 적어 주세요 | 답을 적어 주세요\n질문을 적어 주세요 | 답을 적어 주세요'] },
    info: { n: '정보표', hint: '한 줄에 하나씩: 이름 | 내용', ex: ['기본 정보', '방문 전에 확인하세요', '주소 | 적어 주세요\n영업시간 | 적어 주세요\n주차 | 적어 주세요\n전화 | 적어 주세요'] },
    gallery: { n: '사진 모음', hint: '사진 설명을 적어요. 사진은 4장까지 들어가요', ex: ['사진', '사진 제목', '사진 설명을 적어 주세요'] },
    closing: { n: '마무리', hint: '마지막 안내를 적어요', ex: ['저장하고 다시 보기', '도움이 되셨나요?', '저장해 두고 필요할 때 꺼내 보세요'] }
  };

  HC.PLACES = { bg: '전체 배경', top: '위쪽', bottom: '아래쪽', left: '왼쪽', right: '오른쪽', frame: '액자' };

  HC.STICKERS = ['😀', '😍', '🤔', '😱', '👍', '👏', '🙌', '👉', '✨', '⭐', '🔥', '💡', '✅', '❌', '❗', '❓', '💰', '🎁', '🎉', '📌',
    '📍', '📷', '📞', '⏰', '📅', '🚗', '🍽️', '🍜', '🥩', '🐟', '🍚', '☕', '🍰', '🍺', '🌶️', '🌿', '🌸', '☀️', '❤️', '💬'];

  HC.SHAPES = { rect: '사각형', circle: '원', line: '선', arrow: '화살표', star: '별', bubble: '말풍선' };

  /* limit: 본문 글자 제한(없으면 0) */
  HC.PLATS = {
    insta: { n: '인스타', limit: 2200 }, threads: { n: '스레드', limit: 500 },
    facebook: { n: '페이스북', limit: 0 }, blog: { n: '블로그', limit: 0 }
  };

  /* 틀: [레이아웃, 태그, 제목, 내용]  {T}=주제 */
  HC.STARTERS = {
    food: { n: '맛집 후기', theme: 4, c: [
      ['cover', '맛집 후기', '{T}\n다녀왔어요', '지역 · 대표 메뉴를 적어 주세요'],
      ['info', '기본 정보', '방문 전에 확인하세요', '주소 | 적어 주세요\n영업시간 | 적어 주세요\n주차 | 적어 주세요\n예약 | 적어 주세요'],
      ['gallery', '분위기', '가게 분위기', '사진을 넣고 느낌을 적어 주세요'],
      ['list', '메뉴', '이렇게 주문했어요', '메뉴 이름 | 맛과 양을 적어 주세요\n메뉴 이름 | 맛과 양을 적어 주세요\n메뉴 이름 | 맛과 양을 적어 주세요'],
      ['text', '맛', '가장 기억에 남는 맛', '직접 느낀 맛을 적어 주세요.\n**가장 좋았던 점**을 강조해 보세요.'],
      ['check', '추천', '이런 분께 추천해요', '추천 대상을 적어 주세요\n추천 대상을 적어 주세요\n추천 대상을 적어 주세요'],
      ['closing', '저장 · 공유', '다음 식사 때\n꺼내 보세요', '저장해 두면 찾기 쉬워요']] },
    tips: { n: '정보·꿀팁', theme: 2, c: [
      ['cover', '알아두기', '{T}\n이것만 알면 돼요', '핵심만 모았어요'],
      ['text', '왜 필요할까', '이런 적 있으셨나요?', '읽는 사람이 겪는 불편을 적어 주세요.\n**공감할 상황**이면 더 좋아요.'],
      ['list', '핵심', '꼭 알아둘 3가지', '첫 번째 | 설명을 적어 주세요\n두 번째 | 설명을 적어 주세요\n세 번째 | 설명을 적어 주세요'],
      ['steps', '따라 하기', '오늘 바로 해 보기', '1단계 | 할 일을 적어 주세요\n2단계 | 할 일을 적어 주세요\n3단계 | 할 일을 적어 주세요'],
      ['check', '확인', '빠뜨리지 않았나요?', '확인할 것을 적어 주세요\n확인할 것을 적어 주세요\n확인할 것을 적어 주세요'],
      ['closing', '저장하기', '필요할 때\n다시 보세요', '저장해 두면 찾기 쉬워요']] },
    compare: { n: '비교·선택', theme: 6, c: [
      ['cover', '비교', '{T}\n무엇이 다를까?', '표로 한눈에 비교해요'],
      ['compare', '한눈에', '차이를 비교해요', '구분 | A | B\n가격 | 적어 주세요 | 적어 주세요\n장점 | 적어 주세요 | 적어 주세요\n단점 | 적어 주세요 | 적어 주세요'],
      ['check', 'A 추천', 'A가 맞는 분', '어떤 분인지 적어 주세요\n어떤 분인지 적어 주세요'],
      ['check', 'B 추천', 'B가 맞는 분', '어떤 분인지 적어 주세요\n어떤 분인지 적어 주세요'],
      ['closing', '댓글로 알려주세요', '여러분의 선택은?', 'A와 B 중 골라 주세요']] },
    event: { n: '이벤트·홍보', theme: 0, c: [
      ['cover', '이벤트', '{T}', '기간을 적어 주세요'],
      ['number', '혜택', '이만큼 드려요', '00% | 할인 내용을 적어 주세요'],
      ['steps', '참여 방법', '이렇게 참여하세요', '팔로우 | 계정을 팔로우해요\n댓글 | 댓글을 남겨요\n발표 | 발표일을 적어 주세요'],
      ['info', '안내', '꼭 확인하세요', '기간 | 적어 주세요\n대상 | 적어 주세요\n발표 | 적어 주세요\n문의 | 적어 주세요'],
      ['closing', '지금 참여하기', '놓치지 마세요', '친구에게도 알려 주세요']] },
    qna: { n: '질문답변', theme: 7, c: [
      ['cover', 'Q&A', '{T}\n궁금증 해결', '자주 묻는 질문을 모았어요'],
      ['qna', '질문 1', '많이 물어보셨어요', '질문을 적어 주세요 | 답을 적어 주세요\n질문을 적어 주세요 | 답을 적어 주세요'],
      ['qna', '질문 2', '이것도 궁금해요', '질문을 적어 주세요 | 답을 적어 주세요\n질문을 적어 주세요 | 답을 적어 주세요'],
      ['closing', '댓글 남기기', '더 궁금한 점이\n있으신가요?', '댓글로 물어봐 주세요']] },
    data: { n: '숫자·통계', theme: 1, c: [
      ['cover', '숫자로 보기', '{T}', '숫자로 쉽게 풀었어요'],
      ['number', '핵심 숫자', '가장 중요한 숫자', '00% | 숫자의 뜻을 적어 주세요'],
      ['chart', '비교', '항목별로 보면', '항목 1 | 40%\n항목 2 | 65%\n항목 3 | 90%'],
      ['text', '풀이', '무슨 뜻일까요?', '숫자가 말하는 것을 적어 주세요.\n**출처**도 함께 적으면 좋아요.'],
      ['closing', '저장하기', '자료가 필요할 때\n꺼내 보세요', '출처: 적어 주세요']] }
  };

  HC.uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);

  HC.newCard = function (layout, tag, title, body) {
    const L = HC.LAYOUTS[layout] ? layout : 'text';
    const ex = HC.LAYOUTS[L].ex;
    const pick = (v, d) => (v === undefined || v === null ? d : String(v));
    return {
      id: HC.uid(), layout: L, tag: pick(tag, ex[0]), title: pick(title, ex[1]), body: pick(body, ex[2]),
      align: 'auto', va: 'auto', scale: 1, ox: 0, oy: 0, bg: '', fg: '', ac: '', deco: '',
      place: L === 'cover' ? 'bg' : 'top', dim: 0.5, imgs: [], els: []
    };
  };

  HC.newProject = function () {
    const t = HC.THEMES[0];
    return {
      id: HC.uid(), v: 1, name: '새 카드뉴스', ratio: '4:5', topic: '', src: '',
      g: { bg: t.bg, fg: t.fg, ac: t.ac, font: 'sans', deco: 'none', ends: false, page: true },
      brand: { name: '', handle: '', logo: '', show: true },
      cards: [], caps: {}, tags: '', imgs: []
    };
  };

  HC.sample = function () {
    const p = HC.newProject();
    p.name = '카드뉴스 만드는 법';
    p.topic = '카드뉴스 만드는 법';
    p.brand.name = 'HappyCheon';
    p.g.ends = true;
    Object.assign(p.g, { bg: '#FFFFFF', fg: '#1C1A35', ac: '#FFD02E', deco: 'none' });
    p.cards = [
      HC.newCard('cover', '시작하기', '카드뉴스,\n이렇게 만들어요', '예시 카드를 눌러 바로 고쳐 보세요'),
      HC.newCard('steps', '순서', '네 단계면 충분해요', '내용 넣기 | 글을 붙여넣으면 카드로 나눠요\n모양 고르기 | 카드마다 다른 모양을 써요\n사진과 꾸미기 | 스티커와 모자이크도 넣어요\n내보내기 | 이미지, PDF, 영상으로 받아요'),
      HC.newCard('compare', '비교', '어떤 모양을 쓸까요?', '이럴 때 | 추천 모양 | 장점\n여러 개 설명 | 목록 | 정리가 쉬워요\n둘을 견줄 때 | 비교표 | 차이가 보여요\n강조할 때 | 큰 숫자 | 눈에 띄어요'),
      HC.newCard('check', '확인', '올리기 전에 확인해요', '첫 장 제목이 짧은가요? | 두 줄이 읽기 좋아요\n한 장에 한 가지만 담았나요? | 넘치면 카드를 나눠요\n사진 속 얼굴을 가렸나요? | 꾸미기에서 모자이크를 넣어요'),
      HC.newCard('closing', '시작하기', '이제 내 이야기를\n담아 보세요', '왼쪽 만들기에서 새로 시작할 수 있어요')
    ];
    return p;
  };

  /* 밖에서 들어온 자료(파일, AI 답, 클라우드)를 안전한 모양으로 맞춘다 */
  HC.normalize = function (raw) {
    const p = HC.newProject(), r = raw && typeof raw === 'object' ? raw : {};
    const str = (v, d) => (typeof v === 'string' ? v : d);
    const num = (v, d, a, b) => (typeof v === 'number' && isFinite(v) ? Math.min(b, Math.max(a, v)) : d);
    const col = (v, d) => (/^#[0-9a-f]{6}$/i.test(v) ? v : d);
    const idv = v => (typeof v === 'string' && /^[\w-]{1,60}$/.test(v) ? v : '');
    p.id = idv(r.id) || p.id;
    p.name = str(r.name, p.name).slice(0, 80);
    p.topic = str(r.topic, ''); p.src = str(r.src, ''); p.tags = str(r.tags, '');
    if (HC.RATIOS[r.ratio]) p.ratio = r.ratio;
    const g = r.g || {};
    p.g.bg = col(g.bg, p.g.bg); p.g.fg = col(g.fg, p.g.fg); p.g.ac = col(g.ac, p.g.ac);
    if (HC.FONTS[g.font]) p.g.font = g.font;
    if (HC.DECOS[g.deco]) p.g.deco = g.deco;
    p.g.ends = !!g.ends; p.g.page = g.page !== false;
    const b = r.brand || {};
    p.brand = { name: str(b.name, ''), handle: str(b.handle, ''), logo: idv(b.logo), show: b.show !== false };
    Object.keys(HC.PLATS).forEach(k => { if (r.caps && typeof r.caps[k] === 'string') p.caps[k] = r.caps[k]; });
    p.imgs = (Array.isArray(r.imgs) ? r.imgs : []).map(idv).filter(Boolean);
    p.cards = (Array.isArray(r.cards) ? r.cards : []).slice(0, 30).map(c => {
      c = c || {};
      const n = HC.newCard(c.layout, str(c.tag, ''), str(c.title, ''), str(c.body, ''));
      n.id = idv(c.id) || n.id;
      if (['auto', 'left', 'center'].includes(c.align)) n.align = c.align;
      if (['auto', 'top', 'middle', 'bottom'].includes(c.va)) n.va = c.va;
      n.scale = num(c.scale, 1, 0.5, 1.6); n.ox = num(c.ox, 0, -1, 1); n.oy = num(c.oy, 0, -1, 1);
      n.bg = col(c.bg, ''); n.fg = col(c.fg, ''); n.ac = col(c.ac, '');
      if (HC.DECOS[c.deco]) n.deco = c.deco;
      if (HC.PLACES[c.place]) n.place = c.place;
      n.dim = num(c.dim, 0.5, 0, 0.9);
      n.imgs = (Array.isArray(c.imgs) ? c.imgs : []).slice(0, 4).filter(m => m && idv(m.id))
        .map(m => ({ id: m.id, x: num(m.x, 0.5, 0, 1), y: num(m.y, 0.5, 0, 1), z: num(m.z, 1, 1, 4) }));
      n.els = (Array.isArray(c.els) ? c.els : []).slice(0, 60)
        .filter(e => e && ['text', 'emoji', 'shape', 'image', 'mosaic'].includes(e.type))
        .map(e => ({
          id: idv(e.id) || HC.uid(), type: e.type, x: num(e.x, 0.5, -1, 2), y: num(e.y, 0.5, -1, 2),
          w: num(e.w, 0.3, 0.02, 2), h: num(e.h, 0.3, 0.004, 2), rot: num(e.rot, 0, -360, 360),
          s: num(e.s, 0.06, 0.01, 0.5), op: num(e.op, 1, 0.05, 1), text: str(e.text, ''),
          color: col(e.color, '#1C1A35'), box: col(e.box, ''), font: HC.FONTS[e.font] ? e.font : '',
          shape: HC.SHAPES[e.shape] ? e.shape : 'rect', img: idv(e.img)
        }));
      return n;
    });
    return p;
  };
})(window.HC);
