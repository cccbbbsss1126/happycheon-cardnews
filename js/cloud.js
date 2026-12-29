/* HappyCheon 카드뉴스 - Supabase 클라우드 저장 (선택) */
(function (HC) {
  'use strict';
  const $ = s => document.querySelector(s), LIB = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.min.js', BUCKET = 'cardnews', LS = 'hc.supabase';
  const mk = (t, o, ...k) => { const e = Object.assign(document.createElement(t), o || {}); e.append(...k); return e; };
  let sb = null, sbKey = '';
  const conf = () => { const c = window.HC_CONFIG || {}; if (c.supabaseUrl && c.supabaseAnonKey) return { url: c.supabaseUrl, key: c.supabaseAnonKey, fixed: true }; try { return JSON.parse(localStorage.getItem(LS)) || null; } catch (e) { return null; } };
  /* 관리자용 비밀 키를 실수로 넣는 일을 막는다 */
  const secret = k => { if (/^sb_secret_/.test(k)) return true; try { return JSON.parse(atob(k.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).role === 'service_role'; } catch (e) { return false; } };
  const lib = () => window.supabase ? Promise.resolve() : new Promise((ok, no) => document.head.append(mk('script', { src: LIB, onload: ok, onerror: () => no(new Error('인터넷 연결을 확인해 주세요')) })));
  async function client() { const c = conf(); if (!c) return null; await lib(); if (!sb || sbKey !== c.url + c.key) { sb = window.supabase.createClient(c.url, c.key); sbKey = c.url + c.key; } return sb; }
  const must = r => { if (r.error) throw r.error; return r.data; };
  const say = e => { const m = String(e && e.message || e); return /Invalid login/i.test(m) ? '이메일이나 비밀번호가 맞지 않아요' : /not confirmed/i.test(m) ? '받은 메일에서 이메일 확인을 먼저 해 주세요' : /already registered/i.test(m) ? '이미 가입된 이메일이에요' : /Password should/i.test(m) ? '비밀번호를 더 길게 정해 주세요' : /relation|schema cache|Bucket not found/i.test(m) ? 'Supabase 준비가 덜 됐어요. supabase/schema.sql을 먼저 실행해 주세요' : /fetch/i.test(m) ? 'Supabase에 연결하지 못했어요. 주소와 인터넷을 확인해 주세요' : '처리하지 못했어요: ' + m; };
  const guard = f => async ev => { const b = ev && ev.target; if (b) b.disabled = true; try { await f(); } catch (e) { HC.toast(say(e)); } finally { if (b) b.disabled = false; } };
  const btn = (t, f, c) => mk('button', { type: 'button', className: 'b ' + (c || ''), textContent: t, onclick: guard(f) });
  const field = (t, o) => { const i = mk('input', o); return [mk('label', { textContent: t }, i), i]; };

  async function render() {
    const box = $('#cloudBody'), c = conf(); box.textContent = '';
    if (!c) return setup(box);
    let user = null; try { const s = await client(); user = must(await s.auth.getSession()).session; user = user && user.user; } catch (e) { box.append(mk('p', { textContent: say(e) })); }
    if (!user) login(box); else await list(box, user);
    if (!c.fixed) box.append(mk('p', {}, btn('연결 정보 지우기', () => { localStorage.removeItem(LS); sb = null; return render(); })));
  }
  function setup(box) {
    const [a, url] = field('프로젝트 주소(URL)', { type: 'url', placeholder: 'https://xxxx.supabase.co' }), [b, key] = field('공개용(anon 또는 publishable) 키', { type: 'text', autocomplete: 'off' });
    box.append(mk('p', { className: 'note', textContent: 'Supabase를 연결하면 다른 컴퓨터나 휴대폰에서도 작업을 열 수 있어요. 연결하지 않아도 나머지 기능은 모두 쓸 수 있어요.' }), a, b,
      btn('연결하기', () => {
        const u = url.value.trim().replace(/\/+$/, ''), k = key.value.trim();
        if (!/^https:\/\/[\w.-]+$/.test(u) || !k) return HC.toast('주소와 키를 확인해 주세요');
        if (secret(k)) { key.value = ''; return HC.toast('비밀 키예요. 공개용(anon) 키를 넣어 주세요'); }
        localStorage.setItem(LS, JSON.stringify({ url: u, key: k })); return render();
      }, 'pri wide'));
  }
  function login(box) {
    const [a, em] = field('이메일', { type: 'email', autocomplete: 'email' }), [b, pw] = field('비밀번호', { type: 'password', autocomplete: 'current-password' });
    const ok = () => em.value.includes('@') && pw.value.length >= 6 || (HC.toast('이메일과 6자 이상 비밀번호를 적어 주세요'), false);
    box.append(a, b, mk('div', { className: 'grid2' },
      btn('로그인', async () => { if (!ok()) return; must(await (await client()).auth.signInWithPassword({ email: em.value.trim(), password: pw.value })); await render(); }, 'pri'),
      btn('새로 가입', async () => { if (!ok()) return; const r = must(await (await client()).auth.signUp({ email: em.value.trim(), password: pw.value, options: { emailRedirectTo: location.href.split('#')[0] } })); if (r.session) await render(); else HC.toast('확인 메일을 보냈어요. 메일의 링크를 누른 뒤 로그인하세요'); })));
  }
  async function list(box, user) {
    const s = await client(), path = id => `${user.id}/${id}.json`;
    box.append(mk('p', { className: 'note', textContent: `${user.email} 로그인됨` }), mk('div', { className: 'row' },
      btn('지금 작업 올리기', async () => {
        const k = HC.pack(HC.state().P), blob = new Blob([JSON.stringify(k)], { type: 'application/json' });
        const old = must(await s.from('cardnews_projects').select('updated_at').eq('id', k.id).maybeSingle());
        if (old && !await HC.ask('클라우드 작업을 바꿀까요?', `${new Date(old.updated_at).toLocaleString('ko-KR')}에 올린 같은 작업이 지금 작업으로 바뀌어요.`, '바꾸기')) return;
        must(await s.storage.from(BUCKET).upload(path(k.id), blob, { upsert: true, contentType: 'application/json', cacheControl: '0' }));
        must(await s.from('cardnews_projects').upsert({ id: k.id, user_id: user.id, name: k.name, cards: k.doc.cards.length, updated_at: new Date().toISOString() }, { onConflict: 'user_id,id' }));
        HC.toast('클라우드에 올렸어요'); await render();
      }, 'pri'), btn('로그아웃', async () => { must(await s.auth.signOut({ scope: 'local' })); await render(); })));
    const L = mk('div', { className: 'plist' }); box.append(L);
    let rows; try { rows = must(await s.from('cardnews_projects').select('id,name,cards,updated_at').order('updated_at', { ascending: false })); } catch (e) { return L.append(mk('p', { textContent: say(e) })); }
    if (!rows.length) L.append(mk('p', { className: 'note', textContent: '아직 올린 작업이 없어요.' }));
    rows.forEach(r => L.append(mk('div', {}, mk('span', {}, mk('strong', { textContent: r.name }), mk('small', { textContent: `카드 ${r.cards}장, ${new Date(r.updated_at).toLocaleString('ko-KR')}` })),
      btn('열기', async () => {
        const k = JSON.parse(await must(await s.storage.from(BUCKET).download(path(r.id))).text()), mine = await HC.db.get(r.id);
        if (mine && mine.updated > k.updated && !await HC.ask('이 컴퓨터의 작업이 더 새로워요', '클라우드 작업을 열면 이 컴퓨터에 있는 같은 작업이 예전 내용으로 바뀌어요.', '그래도 열기')) return;
        await HC.openPacked(k); $('#dCloud').close(); HC.toast('클라우드 작업을 열었어요');
      }),
      btn('삭제', async () => { if (!await HC.ask('클라우드에서 지울까요?', `'${r.name}'을(를) 클라우드에서 지워요. 이 컴퓨터에 있는 작업은 그대로예요.`, '지우기')) return; must(await s.storage.from(BUCKET).remove([path(r.id)])); must(await s.from('cardnews_projects').delete().eq('id', r.id)); await render(); }))));
  }
  $('#openCloud').onclick = () => { $('#dCloud').showModal(); render().catch(e => HC.toast(say(e))); };
})(window.HC);
