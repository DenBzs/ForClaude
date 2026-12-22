// 주기 · 최면 — 드림랜드 확장 (Z 혼자 쓰는 판)
// 깡폰(GGang910/kkang_phone)의 주기 앱 · 최면 앱을 드림랜드 대화방용으로 옮김. 대화방 서랍에 「주기」 · 「최면」 칸이 따로 나온다.
// 기록은 대화방마다 확장 저장소에 남는다 (앱 데이터 · 드림 월드는 건드리지 않는다). 날짜는 그 방의 이야기 시계, 없으면 오늘.
// 주기는 방마다 스토리 · 실제 모드를 고른다. 실제 기록은 한 벌을 모든 방이 같이 보고 날짜는 늘 현실 날짜다.
export const manifest = {
  id: 'dream-cycle-hypno', name: '주기 · 최면', version: '1.6.0', author: 'Z',
  description: '대화방 서랍에 주기(생리 · 배란 · 오메가 히트) 칸과 최면 칸을 더한다. 방마다 따로 켜고, 켜 두면 캐릭터가 알고 반응한다.',
};

export function activate(api) {
  const h = api.h;
  const T = s => document.createTextNode(String(s ?? ''));
  const kids = x => [x].flat(Infinity).filter(n => n != null && n !== false);

  // ───────── 저장: { conn: 쓸 AI 연결 id (없으면 메인 연결), me: 실제 주기 기록, rooms: { 대화방 id: { c: 주기, y: 최면, b: 분기 물어봄, m: 'me' 면 주기 실제 모드, me: 실제 모드의 방 설정 } } } · 지운 대화방 몫은 정리한다 ─────────
  // 불러오기에 실패하면 저장하지 않는다 (빈 데이터로 덮어쓰지 않게)
  let D = { rooms: {} }, saveT = 0, gone = false, loaded = false, broken = false, saveErr = false, bigWarned = false;
  const BIG = 5e6;   // 이만큼 넘으면 한 번 알린다 (저장할 때마다 통째로 쓰므로 커질수록 무거워진다)
  const flush = () => {
    clearTimeout(saveT); saveT = 0;
    if (gone || !loaded || broken) return;
    if (!bigWarned) { let n = 0; try { n = JSON.stringify(D).length; } catch { } if (n > BIG) { bigWarned = true; api.toast('주기 · 최면 기록이 ' + (n / 1e6).toFixed(1) + 'MB를 넘었어요. 안 쓰는 방의 주기 기록을 지우면 가벼워져요'); } }
    let w; try { w = Promise.resolve(api.store.set('data', D)); } catch (e) { w = Promise.reject(e); }
    w.then(() => { saveErr = false; }, e => {
      console.warn('[주기 · 최면] 저장 실패', e);
      if (!saveErr) { saveErr = true; api.toast('주기 · 최면 기록을 저장하지 못했어요. 다음에 바꿀 때 다시 저장해요', 'err'); }
    });
  };
  const save = () => { clearTimeout(saveT); saveT = setTimeout(flush, 600); };
  const ready = (async () => {
    try {
      const v = await api.store.get('data');
      if (v != null && !(typeof v === 'object' && v.rooms && typeof v.rooms === 'object' && !Array.isArray(v.rooms))) throw new Error('알 수 없는 저장 형식');
      if (v) D = v;
      loaded = true;
      prune();
    } catch (e) { broken = true; console.warn('[주기 · 최면] 불러오기 실패', e); api.toast('주기 · 최면 기록을 불러오지 못해서 저장을 멈췄어요', 'err'); }
    paintAll();
  })();
  // 지운 대화방의 기록을 없앤다 (드림랜드는 대화방을 바로 지우고 알려 주지 않는다). 목록이 비어 있으면 못 읽은 것일 수 있어 건너뛴다
  const prune = () => {
    if (!loaded || broken) return;
    const list = api.data.chats; if (!Array.isArray(list) || !list.length) return;
    const ids = new Set(list.map(c => c?.id)); let n = 0;
    for (const k of Object.keys(D.rooms)) if (!ids.has(k)) { delete D.rooms[k]; n++; }
    if (n) save();
  };
  const room = (id, make) => {
    let r = D.rooms[id];
    if (!r || typeof r !== 'object' || Array.isArray(r)) { if (!make) return null; r = D.rooms[id] = {}; }
    return r;
  };

  // ───────── 공용 ─────────
  const chats = () => api.data.chats || [];
  const live = chat => (chat?.id && chats().find(c => c.id === chat.id)) || chat;
  const charOf = id => { try { return api.data.get('chars', id) || api.data.chars?.find?.(c => c?.id === id) || null; } catch { return null; } };
  const nameOf = id => charOf(id)?.name || '?';
  const roomChars = chat => (live(chat)?.charIds || []).filter(charOf);
  const userName = chat => { try { return api.data.persona(live(chat))?.name || 'User'; } catch { return 'User'; } };
  const curChat = () => { try { return api.chat.current()?.chat || null; } catch { return null; } };
  const pad = n => (n < 10 ? '0' : '') + n;
  const num = s => { const p = String(s).split('-'); return Math.round(Date.UTC(+p[0], +p[1] - 1, +p[2]) / 864e5); };
  const str = n => { const d = new Date(n * 864e5); return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate()); };
  const WD = '일월화수목금토';
  const md = n => { const d = new Date(n * 864e5); return (d.getUTCMonth() + 1) + '월 ' + d.getUTCDate() + '일'; };
  const dayLbl = (n, t) => { const d = new Date(n * 864e5); return md(n) + ' ' + WD.charAt(d.getUTCDay()) + '요일' + (n === t ? ' · 오늘' : ''); };
  // 그 방의 오늘(일 번호): 이야기 시계가 켜져 있으면 그 시각, 아니면 현실 시각
  const storyOn = chat => { const k = live(chat)?.clock; return !!(k && k.mode === 'story' && typeof k.at === 'number'); };
  const isMe = chat => D.rooms[chat?.id]?.m === 'me';   // 주기 칸이 실제 모드인 방 (늘 현실 날짜)
  const today = chat => {
    const k = live(chat)?.clock;
    const ms = !isMe(chat) && storyOn(chat) ? (k.flow === 'real' ? k.at + (Date.now() - (k.setAt || Date.now())) : k.at) : Date.now();
    const d = new Date(ms); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
  };
  const realDay = () => { const d = new Date(); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); };
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  const isDate = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && Number.isFinite(num(s));
  const int = (v, lo, hi, def) => { v = Math.round(Number(v)); return Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : def; };
  const dup = v => JSON.parse(JSON.stringify(v));
  // 그 방의 마지막 메시지 id (기록에 붙여 두면 분기할 때 분기점 뒤 기록을 가려낼 수 있다). 메시지가 없으면 ''
  const msgsOf = chat => { try { const c = api.chat.current(); return c?.chat?.id === chat?.id && Array.isArray(c.msgs) ? c.msgs : null; } catch { return null; } };
  const stamp = chat => { const ms = msgsOf(chat); return ms?.length ? String(ms[ms.length - 1]?.id || '') : ''; };
  // 연타 막기: 켜기 · 끄기 · 걸기 · 풀기 같은 한 번 누르는 단추
  let lastTap = 0;
  const once = fn => (...a) => { const t = Date.now(); if (t - lastTap < 350) return; lastTap = t; return fn(...a); };
  const busyTip = () => broken ? tip('기록을 불러오지 못해서 덮어쓰지 않도록 멈췄어요. 확장을 껐다 켜 보세요.') : !loaded ? tip('불러오는 중…') : null;
  const sw = (on, onclick, label) => h('button.dch-sw' + (on ? '.on' : ''), { type: 'button', role: 'switch', 'aria-checked': on ? 'true' : 'false', 'aria-label': label, onclick }, h('i'));
  const row = (title, sub, ctl) => h('div.dch-row', h('div.dch-rt', h('b', title), sub ? h('small', sub) : null), ctl);
  const step = (v, unit, fn) => h('div.dch-step', h('button', { type: 'button', 'aria-label': '빼기', onclick: () => fn(-1) }, '−'), h('b', v + unit), h('button', { type: 'button', 'aria-label': '더하기', onclick: () => fn(1) }, '+'));
  const chip = (label, on, onclick) => h('button.dch-chip' + (on ? '.on' : ''), { type: 'button', onclick }, label);
  const tip = text => h('p.dch-tip', text);
  // 일기 · 저항 스캔 · 깨어난 뒤 반응에 쓸 AI 연결 (모든 방 공통). 안 고르면 드림랜드가 메인 연결로 보낸다
  const ask = async (sys, usr) => {
    if (!D.conn) return api.ai.quick(sys, usr);
    const conn = api.data.get('conns', D.conn); if (!conn) throw new Error('고른 AI 연결이 없어졌어요');
    return api.ai.quick(sys, usr, { conn });
  };
  const connPick = () => {
    const list = (api.data.conns || []).filter(c => !String(c.provider || '').startsWith('tts_')), opt = (v, t) => h('option', { value: v }, t);
    const el = h('select.inp', { 'aria-label': '쓸 AI 연결', onchange: e => { if (e.target.value) D.conn = e.target.value; else delete D.conn; save(); paintAll(); } },
      opt('', '메인 연결'), list.map(c => opt(c.id, c.name + (c.model ? ' · ' + c.model : ''))), D.conn && !list.some(c => c.id === D.conn) ? opt(D.conn, '없어진 연결') : null);
    el.value = D.conn || '';
    return h('label.dch-df', h('small', '일기 · 저항 스캔 · 깨어난 뒤 반응에 쓸 AI (모든 방 공통)'), el);
  };
  const av = (id, cls) => api.avatar(charOf(id) || { name: '?' }, cls || '');

  // ───────── 다시 그리기: 서랍 칸 · 열린 창 ─────────
  const nodes = { c: new Set(), y: new Set() };   // { el, chatId }
  let M = null;                                   // 열린 창 { kind, chatId, body, paint, close }
  const track = (k, n) => { for (const o of nodes[k]) if (!o.el.isConnected) nodes[k].delete(o); nodes[k].add(n); n.paint(); };
  const paintKind = k => { for (const n of [...nodes[k]]) { if (!n.el.isConnected) { nodes[k].delete(n); continue; } n.paint(); } };
  const paintAll = () => { paintKind('c'); paintKind('y'); if (M && M.body.isConnected) M.paint(); };
  const changed = k => { save(); paintKind(k); if (M && M.body.isConnected) M.paint(); };
  const openWin = (kind, chat, title, paint) => {
    M?.close(); const body = h('div.dch.dch-win');
    const me = { kind, chatId: chat.id, body, paint: () => body.replaceChildren(...kids(paint())), close: () => { } };
    M = me; me.paint();
    const m = api.modal({ title, body, onClose: () => { if (M === me) M = null; } });
    me.close = () => m.close();
  };

  // ════════════════════════ 주기 ════════════════════════
  // c = { on, starts:[YYYY-MM-DD], ends:{시작일: 끝난 날}, supp:[억제제 날], len, dur, omega, share, who 'all'|'pick', pick:[캐릭터 id], react 'know'|'some'|'lots',
  //       diary:[{ id, d, who 캐릭터 id, k, sub, text }] 최신 먼저 30개, dw 일기 쓸 캐릭터, sex:{날짜: { p 피임함, r 안 함 }} }
  const obj = v => v && typeof v === 'object' && !Array.isArray(v);
  // 처음 볼 때 한 번만 고친다 (구버전 · 깨진 값): 날짜 기록 · 방 설정
  const fixRec = c => {
    c.starts = [...new Set((Array.isArray(c.starts) ? c.starts : []).filter(isDate))].sort();
    c.ends = Object.fromEntries(Object.entries(obj(c.ends) ? c.ends : {}).filter(([k, v]) => isDate(k) && isDate(v)));
    c.len = int(c.len, 14, 120, 28);
    c.dur = Math.min(int(c.dur, 1, 14, 5), c.len - 1);
    c.sex = Object.fromEntries(Object.entries(obj(c.sex) ? c.sex : {}).filter(([k, v]) => isDate(k) && obj(v))
      .map(([k, v]) => [k, { p: int(v.p, 0, 20, 0), r: int(v.r, 0, 20, 0) }]).filter(([, v]) => v.p || v.r));
    c.memo = Object.fromEntries(Object.entries(obj(c.memo) ? c.memo : {}).filter(([k, v]) => isDate(k) && typeof v === 'string' && v.trim()).map(([k, v]) => [k, v.slice(0, MEMO)]));
  };
  const MEMO = 200;   // 하루 특이사항 글자 수
  const fixSet = c => {
    c.on = !!c.on;
    if (c.who !== 'pick') c.who = 'all';
    c.pick = (Array.isArray(c.pick) ? c.pick : []).filter(x => typeof x === 'string');
    if (!['know', 'some', 'lots'].includes(c.react)) c.react = 'some';
  };
  const cycS = (chat, make) => {
    const r = room(chat.id, make); if (!r) return null;
    let c = r.c; if (!c || typeof c !== 'object') { if (!make) return null; c = r.c = {}; }
    if (fixed.has(c)) return c;
    fixRec(c); fixSet(c);
    c.supp = [...new Set((Array.isArray(c.supp) ? c.supp : []).filter(isDate))];
    c.omega = !!c.omega; c.share = c.share !== false;
    c.diary = (Array.isArray(c.diary) ? c.diary : []).filter(e => obj(e) && isDate(e.d) && typeof e.who === 'string' && typeof e.text === 'string').slice(0, 30)
      .map(e => ({ ...e, id: String(e.id || uid()), k: String(e.k || '📔 일기'), sub: String(e.sub || '') }));
    c.log = (Array.isArray(c.log) ? c.log : []).filter(x => Array.isArray(x) && x.length === 3 && typeof x[0] === 'string' && typeof x[1] === 'string').slice(-LOG_MAX);
    fixed.add(c);
    return c;
  };
  // 실제 기록 한 벌 (모든 방이 같이 본다)
  const meRec = () => { if (!obj(D.me)) D.me = {}; if (!fixed.has(D.me)) { fixRec(D.me);
    D.me.auto = typeof D.me.auto === 'boolean' ? D.me.auto : D.me.len === 28;   // 평균으로 셈하기 (길이를 손으로 바꿔 둔 사람은 그대로)
    D.me.exps = Object.fromEntries(Object.entries(obj(D.me.exps) ? D.me.exps : {}).filter(([k, v]) => isDate(k) && isDate(v)));   // { 시작일: 직접 정한 다음 예상일 }
    fixed.add(D.me); } return D.me; };
  // 실제 기록의 평균 주기: i 번째 시작까지 최근 여섯 번. 15~60일을 벗어난 간격은 빠뜨린 기록으로 보고 뺀다
  const avgAt = (me, i) => {
    const g = []; for (; i > 0 && g.length < 6; i--) { const d = num(me.starts[i]) - num(me.starts[i - 1]); if (d >= 15 && d <= 60) g.push(d); }
    if (!g.length) return null;
    const m = g.reduce((a, b) => a + b, 0) / g.length, sd = Math.sqrt(g.reduce((a, b) => a + (b - m) ** 2, 0) / g.length);
    return { len: Math.max(me.dur + 1, Math.round(m)), n: g.length, pm: g.length > 1 ? Math.max(1, Math.min(7, Math.round(sd))) : 0 };
  };
  const meAvg = me => me.auto ? avgAt(me, me.starts.length - 1) : null;
  const meLen = me => meAvg(me)?.len ?? me.len;
  // 실제 모드의 c: 날짜 기록은 D.me, 방 설정(켜기 · 아는 캐릭터)은 그 방의 r.me 로 잇는다. 캐릭터가 알기는 켠 방에서만
  const cycMe = r => {
    if (!obj(r.me)) r.me = {};
    const q = r.me; if (!fixed.has(q)) { fixSet(q); q.share = q.share === true; fixed.add(q); }
    const c = { me: true, omega: false, supp: [], diary: [] }, link = (k, o) => Object.defineProperty(c, k, { get: () => o()[k], set: v => { o()[k] = v; } });
    for (const k of ['starts', 'ends', 'dur', 'sex', 'memo', 'auto', 'exps']) link(k, meRec);
    Object.defineProperty(c, 'len', { get: () => meLen(meRec()), set: v => { const me = meRec(); me.len = v; me.auto = false; } });
    for (const k of ['on', 'share', 'who', 'pick', 'react']) link(k, () => q);
    return c;
  };
  const cyc = (chat, make) => isMe(chat) ? cycMe(room(chat.id)) : cycS(chat, make);
  // 날짜 기록 한 칸 읽고 쓰기. 키: s|시작일 · e|시작일(→끝난 날) · u|억제제 날 · x|관계 날(→[피임함, 안 함]) · m|특이사항 날(→글)
  const getK = (c, k) => {
    const [t, d] = k.split('|');
    return t === 's' ? c.starts.includes(d) : t === 'e' ? c.ends[d] || '' : t === 'u' ? c.supp.includes(d) : t === 'm' ? c.memo[d] || '' : c.sex[d] ? [c.sex[d].p || 0, c.sex[d].r || 0] : null;
  };
  const setK = (c, k, v) => {
    const [t, d] = k.split('|');
    if (t === 's' || t === 'u') { const a = t === 's' ? c.starts : c.supp, i = a.indexOf(d); if (v && i < 0) { a.push(d); a.sort(); } else if (!v && i >= 0) a.splice(i, 1); }
    else if (t === 'e') { if (v) c.ends[d] = v; else delete c.ends[d]; }
    else if (t === 'm') { if (v && v.trim()) c.memo[d] = v; else delete c.memo[d]; }
    else if (Array.isArray(v) && (v[0] || v[1])) c.sex[d] = { p: v[0], r: v[1] }; else delete c.sex[d];
  };
  // 바꾸면서 그때 마지막 메시지와 바꾸기 전 값을 적어 둔다 (분기할 때 분기점 뒤 변경을 거꾸로 되돌린다)
  const rec = (c, chat, k, v) => {
    const prev = getK(c, k); if (JSON.stringify(prev) === JSON.stringify(v)) return;
    if (c.me && k[0] === 's' && !v) delete c.exps[k.slice(2)];
    if (c.me) return setK(c, k, v);   // 실제 기록은 이야기 분기와 상관없다
    c.log.push([stamp(chat), k, prev]); if (c.log.length > LOG_MAX) c.log.splice(0, c.log.length - LOG_MAX);
    setK(c, k, v);
  };
  const LOG_MAX = 400, fixed = new WeakSet();
  const LBL = { n: { period: '생리', pms: 'PMS', btn: '생리', ic: '🩸', next: '다음 생리' }, o: { period: '히트', pms: '히트 전조', btn: '히트', ic: '🔥', next: '다음 히트' } };
  const L = c => LBL[c.omega ? 'o' : 'n'];
  const ovDay = (c, len = c.len) => Math.max(c.dur + 1, len - 14);
  // S 에 시작한 주기의 길이: 마지막 주기는 직접 정한 예상일이 있으면 그날까지
  const lenOf = (c, S) => { const ds = str(S), e = c.me && c.starts[c.starts.length - 1] === ds && c.exps[ds]; return e ? Math.max(c.dur + 1, int(num(e) - S, 14, 120, c.len)) : c.len; };
  const phase = (c, cd, dur, len = c.len) => {
    if (cd <= (dur || c.dur)) return 'period';
    if (c.omega) return cd > len - 3 ? 'pms' : 'normal';
    const ov = ovDay(c, len);
    if (cd === ov) return 'ovul';
    if (cd >= ov - 5 && cd <= ov + 1) return 'fertile';
    if (cd > len - 5) return 'pms';
    return 'normal';
  };
  const startNums = c => c.starts.map(num).sort((a, b) => a - b);
  const recOf = (c, n) => { let S = null; for (const s of startNums(c)) if (s <= n) S = s; return S; };
  const durOf = (c, S) => { const e = c.ends[str(S)]; return e ? Math.max(1, num(e) - S + 1) : c.dur; };
  // 그 날의 상태. 마지막 기록 다음 주기부터, 그리고 이번 주기라도 아직 안 온 날은 예측(pred). 시작 · 끝을 적어 둔 날까지는 기록이다
  // 예측은 오늘 뒤 날짜만 (예정일이 지났는데 시작을 안 적었으면 지난 날짜엔 예측을 칠하지 않는다)
  const cycAt = (c, n, t) => {
    let S = null, later = false;
    for (const s of startNums(c)) { if (s <= n) S = s; else later = true; }
    if (S === null) return null;
    const l1 = lenOf(c, S), d = n - S - l1, k = d < 0 ? 0 : 1 + Math.floor(d / c.len), cd = k ? d % c.len + 1 : n - S + 1;
    if (k >= 1 && (later || (t != null && n <= t))) return null;
    const e = c.ends[str(S)], done = e ? Math.max(S, num(e)) : S;
    return { cd, pred: k >= 1 || (t != null && n > t && n > done), phase: phase(c, cd, k === 0 ? durOf(c, S) : 0, k ? c.len : l1) };
  };
  const cycNow = (c, t) => {
    const S = recOf(c, t); if (S === null) return null;
    const cd = t - S + 1, len = lenOf(c, S), due = S + len, dur = durOf(c, S);
    const o = { cd, dur, toNext: due - t, supp: c.omega && c.supp.includes(str(t)) };
    if (t > due) { o.phase = 'late'; o.late = t - due; }
    else if (t === due) o.phase = 'due';
    else { o.phase = phase(c, cd, dur, len); o.toOv = ovDay(c, len) - cd; }
    return o;
  };
  const phaseName = (c, p, cd) => p === 'period' ? L(c).period + ' ' + cd + '일째' : p === 'ovul' ? '배란일' : p === 'fertile' ? '가임기' : p === 'pms' ? L(c).pms : '주기 ' + cd + '일째';
  // 실제 모드의 예상일 글: 직접 정했으면 그날, 평균이면 들쭉날쭉한 만큼 앞뒤로
  const nextLbl = (c, n) => {
    if (c.exps[c.starts[c.starts.length - 1]]) return md(n) + ' (직접 정함)';
    const pm = meAvg(meRec())?.pm; return pm ? md(n - pm) + '~' + md(n + pm) + '쯤' : md(n) + '쯤';
  };
  // 카드: [작은 줄, 큰 글, 아랫줄]
  const hero = (c, o, t) => {
    const l = L(c);
    if (!o) return ['주기', '기록 없음', '아래 달력에서 ' + l.btn + ' 시작한 날을 눌러요'];
    if (o.phase === 'late') return [l.btn + ' 예정일 지남', '+' + o.late + '일', '예정일 ' + md(t - o.late)];
    if (o.phase === 'due') return [l.btn + ' 예정일', 'D-day', '시작했으면 달력에 적어요'];
    return [phaseName(c, o.phase, o.cd), 'D-' + o.toNext, l.next + ' ' + (c.me ? nextLbl(c, t + o.toNext) : md(t + o.toNext))];
  };
  const dayStatus = (c, n, t) => {
    if (n === t) { const o = cycNow(c, t); return o ? (o.phase === 'late' ? l2(c, o) : o.phase === 'due' ? L(c).btn + ' 예정일' : phaseName(c, o.phase, o.cd)) : '기록 없음'; }
    const st = cycAt(c, n, t); if (!st) return '기록 없음';
    return (st.pred ? '예측 · ' : '') + phaseName(c, st.phase, st.cd);
  };
  const l2 = (c, o) => L(c).btn + ' ' + o.late + '일 늦어짐';
  const sexSum = (c, a, b) => {
    const s = { n: 0, r: 0 }; if (a === null) return s;
    for (const [ds, x] of Object.entries(c.sex)) { const n = num(ds); if (n >= a && n <= b) { s.n += (x.p || 0) + (x.r || 0); s.r += x.r || 0; } }
    return s;
  };
  const sexLines = (c, a, b, max) => {
    const out = []; if (a === null) return out;
    for (const ds of Object.keys(c.sex).sort()) {
      const n = num(ds), x = c.sex[ds], tot = (x.p || 0) + (x.r || 0);
      if (n < a || n > b || !tot) continue;
      const p = cycAt(c, n, b)?.phase;
      const ph = p === 'ovul' ? 'ovulation day' : p === 'fertile' ? 'fertile window' : p === 'period' ? (c.omega ? 'during heat' : 'during period') : p === 'pms' ? (c.omega ? 'pre-heat' : 'right before period') : '';
      out.push(ds.slice(5).replace('-', '/') + ' x' + tot + (x.r ? (x.r === tot ? ' without protection' : ' (' + x.r + ' without protection)') : ' with protection') + (ph ? ', ' + ph : ''));
    }
    return out.slice(-max);
  };
  // 대화에 넣을 특이사항: 오늘과 앞의 이틀
  const memoLines = (c, t) => [0, 1, 2].filter(i => c.memo[str(t - i)]).map(i => (i ? i + ' day(s) ago' : 'today') + ': "' + clip(c.memo[str(t - i)], MEMO) + '"');
  // 아는 캐릭터 (이 방 캐릭터 중)
  const seers = (c, chat) => { const ids = roomChars(chat); return c.who === 'all' ? ids : ids.filter(id => c.pick.includes(id)); };

  // 대화에 넣을 글 (영어)
  const cycPrompt = chat => {
    const c = cyc(chat); if (!c || !c.on || !c.share) return '';
    const t = today(chat), o = cycNow(c, t), ml = memoLines(c, t); if (!o && !ml.length) return '';
    const who = seers(c, chat).map(nameOf); if (!who.length) return '';
    const u = userName(chat), w = c.omega ? 'heat' : 'period';
    let s;
    if (!o) s = 'No cycle dates logged yet.';
    else if (o.phase === 'late') s = u + "'s " + w + ' is ' + o.late + ' day(s) LATE.';
    else if (o.phase === 'due') s = u + "'s " + w + ' is due today.';
    else if (o.phase === 'period') s = c.omega ? 'IN HEAT, day ' + o.cd + ' of ~' + o.dur + ' (fever, strong pheromones, restless desire, very fertile).' : u + ' is on their period, day ' + o.cd + ' of ~' + o.dur + ' (cramps, fatigue, cravings likely).';
    else if (o.phase === 'ovul') s = 'Ovulation day (most fertile).';
    else if (o.phase === 'fertile') s = 'Fertile window' + (o.toOv > 0 ? ', ovulation in ~' + o.toOv + ' day(s)' : '') + '.';
    else if (o.phase === 'pms') s = c.omega ? 'Pre-heat: heat expected in ~' + o.toNext + ' day(s) (warm, restless, scent getting stronger).' : 'PMS: period expected in ~' + o.toNext + ' day(s) (moody, bloated, cravings likely).';
    else s = 'Ordinary day; next ' + w + ' in ~' + o.toNext + ' day(s).';
    if (c.omega) s = u + ' is an OMEGA (omegaverse). ' + s + (o?.supp ? ' Took suppressants today (symptoms and scent dulled).' : '');
    const sl = sexLines(c, recOf(c, t), t, 6);
    if (sl.length) s += ' Sex logged in the app this cycle (who it was with is not recorded; the story tells): ' + sl.join('; ') + '.';
    if (ml.length) s += ' ' + u + "'s own notes on their condition (true in the story; how " + u + ' feels and acts is still theirs to write): ' + ml.join('; ') + '.';
    const r = c.react === 'know' ? 'They know, but it stays background; bring it up only when it naturally fits.'
      : c.react === 'lots' ? 'It is often on their mind: it comes up often and shapes what they say and do, though not every line.'
        : 'Now and then it shows that they know, when it fits; not every reply.';
    const how = 'Tone = their own personality and current relationship with ' + u + ': a cold, rude, mean or teasing character stays that way (blunt, mocking, awkward, indifferent, or concern hidden under insults); only a naturally warm character shows open care. Never soften them because of this.';
    const all = c.who === 'all';
    return '[' + u + "'s cycle-tracker app — " + (all ? '' : 'only ') + who.join(', ') + ' can see it] ' + s + ' ' + r + ' ' + how;
  };

  // 서랍 칸
  // 스토리 · 실제 모드 고르기. 켜 둔 방에서 바꾸면 바꾼 쪽도 켜진다. 양쪽 기록은 그대로 남는다
  const modeSeg = chat => {
    const me = isMe(chat), go = to => once(() => {
      if (to === me) return;
      const on = !!cyc(chat)?.on, r = room(chat.id, true);
      if (to) r.m = 'me'; else delete r.m;
      if (on) cyc(chat, true).on = true;
      changed('c');
    });
    return h('div.dch-seg', [[false, '스토리'], [true, '실제']].map(x => h('button' + (x[0] === me ? '.on' : ''), { type: 'button', 'aria-pressed': x[0] === me ? 'true' : 'false', onclick: go(x[0]) }, x[1])));
  };
  // 실제 기록을 이 방의 스토리 기록으로 베껴 온다 (한 번 베끼고 이어지지 않는다). 이야기 날짜가 다르면 오늘끼리 맞춰 옮긴다
  const copyMe = (chat, sex, memo) => {
    const me = meRec(), c = cycS(chat, true), now = realDay(), mv = today(chat) - now, to = ds => str(num(ds) + mv);
    const from = me.starts.filter(ds => num(ds) <= now).slice(-3), want = new Set(from.map(to));
    for (const ds of [...c.starts]) { rec(c, chat, 'e|' + ds, ''); if (!want.has(ds)) rec(c, chat, 's|' + ds, false); }
    for (const ds of from) { rec(c, chat, 's|' + to(ds), true); if (me.ends[ds]) rec(c, chat, 'e|' + to(ds), to(me.ends[ds])); }
    c.dur = me.dur; c.len = from.length ? lenOf({ me: true, starts: me.starts, exps: me.exps, dur: me.dur, len: meLen(me) }, num(from[from.length - 1])) : meLen(me);
    if (sex) {
      const a = from.length ? num(from[0]) : now;   // 받아온 주기만
      for (const ds of Object.keys(c.sex)) rec(c, chat, 'x|' + ds, null);
      for (const [ds, x] of Object.entries(me.sex)) { const n = num(ds); if (n >= a && n <= now) rec(c, chat, 'x|' + to(ds), [x.p, x.r]); }
    }
    if (memo) {
      const a = from.length ? num(from[0]) : now;
      for (const ds of Object.keys(c.memo)) rec(c, chat, 'm|' + ds, '');
      for (const [ds, x] of Object.entries(me.memo)) { const n = num(ds); if (n >= a && n <= now) rec(c, chat, 'm|' + to(ds), x); }
    }
    c.on = true; changed('c'); api.toast('실제 기록을 이 방으로 받아왔어요');
  };
  const askCopy = chat => {
    let sex = false, memo = false, done = false;
    const c = cycS(chat, true), body = h('div.dch.dch-win');
    const paint = () => body.replaceChildren(...kids([
      tip('실제 기록(최근 3번)과 주기 길이 · 기간을 이 방의 스토리 기록으로 복사해요. 실제 기록은 그대로이고, 나중에 적은 건 다시 받아와야 들어와요.'),
      today(chat) !== realDay() ? tip('이야기 날짜가 현실과 달라서, 오늘이 똑같이 주기 며칠째가 되도록 날짜를 옮겨요.') : null,
      c.omega ? tip('이 방은 오메가 모드라 생리 기록이 히트로 보여요.') : null,
      row('💗 관계 기록도', '받아온 주기만 · 이 방의 관계 기록을 대신해요', sw(sex, () => { sex = !sex; paint(); }, '관계 기록도')),
      row('📝 특이사항도', '받아온 주기만 · 이 방의 특이사항을 대신해요', sw(memo, () => { memo = !memo; paint(); }, '특이사항도')),
      c.starts.length ? tip('이 방에 있던 시작 · 끝 기록은 받아온 것으로 바뀌어요.') : null,
      tip(c.share ? '받아온 기록은 아는 캐릭터에게 보이고, 대화와 함께 AI로 전송돼요.' : '지금은 캐릭터가 알기가 꺼져 있어서 대화에는 안 들어가요.'),
    ]));
    paint(); M?.close();
    askM?.close(); askM = api.modal({ title: '실제 기록 받아오기', body, onClose: () => { askM = null; }, actions: [
      { label: '취소' },
      { label: '받아오기', cls: 'primary', onclick: () => { if (done) return; done = true; copyMe(chat, sex, memo); return true; } },
    ] });
  };
  const copyBtn = chat => meRec().starts.some(ds => num(ds) <= realDay()) ? api.btn('실제 기록 받아오기', { onclick: once(() => askCopy(live(chat))) }) : null;

  // 칸을 열면 바로 이번 달 달력 (칸마다 따로 넘겨 보는 달, null 이면 오늘이 든 달)
  const cycPanel = chat => {
    let ym = null;
    const mv = (cur, k) => { ym = k ? addM(cur, k) : null; n.paint(); };
    const el = h('div.dch'), n = { el, chatId: chat?.id, paint: () => el.replaceChildren(...kids(cycPanelBody(live(chat), ym, mv))) };
    track('c', n); return el;
  };
  const cycPanelBody = (chat, ym, mv) => {
    if (!chat?.id) return tip('대화방을 열면 쓸 수 있어요.');
    const bt = busyTip(); if (bt) return bt;
    const c = cyc(chat);
    if (!c || !c.on) return [modeSeg(chat), tip(isMe(chat) ? '실제 내 주기를 기록해요. 실제 모드를 켠 모든 방에서 같은 기록이 보여요. 설정에서 켜기 전에는 캐릭터가 몰라요.' : '이 방에서 생리 · 배란 주기를 기록해요. 켜 두면 고른 캐릭터가 알고 반응해요.'),
      api.btn('이 방에서 켜기', { ic: 'moon', cls: 'primary', onclick: once(() => { cyc(chat, true).on = true; changed('c'); }) }), isMe(chat) ? null : takeBtn(chat)];
    const t = today(chat), o = cycNow(c, t), hr = hero(c, o, t);
    const chips = [];
    if (o) {
      if (!c.omega && o.toOv !== undefined) chips.push(['f', o.toOv > 0 ? '배란 ' + o.toOv + '일 뒤' : o.toOv === 0 ? '오늘 배란일' : '배란 후 ' + (-o.toOv) + '일']);
      chips.push(['g', o.phase === 'period' ? '기간 ' + o.dur + '일' : (c.me && meAvg(meRec()) ? '평균 ' : '주기 ') + c.len + '일']);
      const sx = sexSum(c, recOf(c, t), t); if (sx.n) chips.push(['s', '💗 이번 주기 ' + sx.n + '번' + (sx.r ? ' · 피임 X ' + sx.r : '')]);
      if (o.supp) chips.push(['o', '💊 오늘 억제제']);
    }
    const kn = seers(c, chat);
    return [
      modeSeg(chat),
      ltmLine(chat),
      h('div.dch-date', T(dayLbl(t, -1)), h('small', !c.me && storyOn(chat) ? '이야기 시계' : '오늘 날짜')),
      h('div.dch-hero.mini.ph-' + (o ? o.phase : 'none') + (c.omega ? '.om' : ''), h('div', h('small', hr[0]), h('b', hr[1]), h('small', hr[2]))),
      chips.length ? h('div.dch-chips', chips.map(x => h('span.dch-tag.t-' + x[0], x[1]))) : null,
      c.memo[str(t)] ? tip('📝 ' + c.memo[str(t)]) : null,
      !c.me && !o ? copyBtn(chat) : null,
      calGrid(c, t, ym || ymOf(t), n => cycCal(chat, n), k => mv(ym || ymOf(t), k)),
      h('div.dch-acts',
        api.btn('오늘 기록', { ic: 'plus', cls: 'primary', onclick: () => cycCal(chat, t) }),
        c.me ? api.btn('주기 기록', { ic: 'edit', onclick: () => cycHist(chat) }) : api.btn('일기', { ic: 'feather', onclick: () => cycDiary(chat) }),
        api.btn('설정', { ic: 'sliders', onclick: () => cycSet(chat) })),
      !c.share ? tip('캐릭터가 알기가 꺼져 있어요.') : !kn.length ? tip('아는 캐릭터가 없어요. 설정에서 골라요.') : tip('아는 캐릭터: ' + kn.map(nameOf).join(', ')),
      c.me ? tip('예측은 적어 둔 날짜로 셈한 참고용이에요. 피임이나 진단에는 쓰지 마세요.') : null,
    ];
  };

  // 달력 창 (day 가 있으면 그날 보기)
  let calYM = null, calDay = null;
  const ymOf = n => { const d = new Date(n * 864e5); return [d.getUTCFullYear(), d.getUTCMonth()]; };
  const addM = ([yy, mm], k) => { mm += k; while (mm < 0) { mm += 12; yy--; } while (mm > 11) { mm -= 12; yy++; } return [yy, mm]; };
  const cycCal = (chat, day) => {
    calYM = ymOf(day ?? today(chat)); calDay = day ?? null;
    openWin('c', chat, '주기 달력', () => calDay != null ? dayView(live(chat)) : calView(live(chat)));
  };
  const calView = chat => {
    const c = cyc(chat, true), t = today(chat);
    return [
      calGrid(c, t, calYM, n => { calDay = n; M?.paint(); }, k => { calYM = k ? addM(calYM, k) : ymOf(t); M?.paint(); }),
      h('div.dch-acts', api.btn('오늘 기록', { ic: 'plus', cls: 'primary', onclick: () => { calDay = t; M?.paint(); } })),
    ];
  };
  // 달 이름 · 날짜 칸 · 범례 (서랍 칸과 달력 창이 같이 쓴다). pick(일 번호), mv(±1 달, 0 이면 이번 달로)
  const calGrid = (c, t, [y, m], pick, mv) => {
    const dd = new Set(c.diary.map(x => x.d)), now = ymOf(t), away = y !== now[0] || m !== now[1];
    const band = n => { const st = cycAt(c, n, t), p = st?.phase; if (!p || p === 'normal') return ''; return (p === 'period' ? 'p' : p === 'pms' ? 'm' : 'f') + (st.pred ? '*' : ''); };
    const first = Math.round(Date.UTC(y, m, 1) / 864e5), days = new Date(Date.UTC(y, m + 1, 0)).getUTCDate(), lead = new Date(first * 864e5).getUTCDay();
    const cells = WD.split('').map(w => h('div.dch-w', w));
    for (let i = 0; i < lead; i++) cells.push(h('div.dch-d.empty'));
    for (let d = 1; d <= days; d++) {
      const n = first + d - 1, col = (lead + d - 1) % 7, b = band(n), ds = str(n), sx = c.sex[ds];
      let cls = 'button.dch-d';
      if (b) { cls += '.b-' + b[0] + (b.length > 1 ? '.pred' : ''); if (col === 0 || d === 1 || band(n - 1).charAt(0) !== b[0]) cls += '.s'; if (col === 6 || d === days || band(n + 1).charAt(0) !== b[0]) cls += '.e'; }
      if (cycAt(c, n, t)?.phase === 'ovul') cls += '.ovul';
      if (n === t) cls += '.today'; if (n > t) cls += '.future';
      cells.push(h(cls, { type: 'button', onclick: () => pick(n) }, h('span', d),
        sx && (sx.p || sx.r) ? h('i.dch-sx', '♥') : null, c.omega && c.supp.includes(ds) ? h('em', '💊') : null, c.memo[ds] ? h('i.dch-mm', '✎') : null, dd.has(ds) ? h('i.dch-dm') : null));
    }
    return h('div.dch-cal',
      h('div.dch-mon', api.iconBtn('left', '지난달', () => mv(-1)), away ? h('button.dch-ym', { type: 'button', onclick: () => mv(0) }, h('b', y + '년 ' + (m + 1) + '월'), h('small', '이번 달로')) : h('b', y + '년 ' + (m + 1) + '월'), api.iconBtn('right', '다음 달', () => mv(1))),
      h('div.dch-grid' + (c.omega ? '.om' : ''), cells),
      h('div.dch-leg' + (c.omega ? '.om' : ''), (c.omega ? [['p', '히트'], ['m', '히트 전조']] : [['p', '생리'], ['f', '가임기'], ['o', '배란일'], ['m', 'PMS']]).concat([['x', '예측'], ...(c.me ? [] : [['d', '일기']]), ['h', '관계'], ['n', '특이사항']]).map(x => h('span.l-' + x[0], x[1]))));
  };
  const dayView = chat => {
    const c = cyc(chat, true), l = L(c), t = today(chat), n = calDay, ds = str(n), R = recOf(c, n), out = [];
    out.push(h('div.dch-dayh', api.iconBtn('left', '달력으로', () => { calDay = null; M?.paint(); }), h('b', dayLbl(n, t))));
    out.push(h('p.dch-sline', dayStatus(c, n, t)));
    if (n > t) {
      const isS = c.starts.includes(ds), eK = Object.keys(c.ends).find(k => c.ends[k] === ds), sp = c.supp.includes(ds), sx = c.sex[ds], hx = sx && (sx.p || sx.r), mm = c.memo[ds];
      if (!isS && !eK && !sp && !hx && !mm) out.push(tip('아직 안 온 날이라 기록은 못 해요.'));
      else out.push(tip((c.me ? '오늘보다' : '이야기 날짜보다') + ' 뒤라 새로 적지는 못하고, 이미 적힌 기록만 지울 수 있어요.'), h('div.dch-bigs',
        isS ? h('button.dch-big.on', { type: 'button', onclick: () => cycStart(chat, ds) }, '✓ ' + l.btn + ' 시작 기록 지우기') : null,
        eK ? h('button.dch-big.end.on', { type: 'button', onclick: once(() => { rec(c, chat, 'e|' + eK, ''); changed('c'); }) }, '✓ ' + l.btn + ' 끝 기록 지우기') : null,
        sp ? h('button.dch-big.supp.on', { type: 'button', onclick: () => cycSupp(chat, ds) }, '✓ 억제제 기록 지우기') : null,
        hx ? h('button.dch-big.on', { type: 'button', onclick: once(() => { rec(c, chat, 'x|' + ds, null); changed('c'); }) }, '✓ 관계 기록 지우기') : null,
        mm ? h('button.dch-big.on', { type: 'button', onclick: once(() => { rec(c, chat, 'm|' + ds, ''); changed('c'); }) }, '✓ 특이사항 지우기') : null), mm ? tip('📝 ' + mm) : null);
    } else {
      const isS = c.starts.includes(ds), inP = R !== null && n > R && n < R + durOf(c, R), canE = R !== null && n > R && n - R + 1 <= 14 && n - R + 1 < c.len;
      const acts = [];
      if (!inP) acts.push(h('button.dch-big' + (isS ? '.on' : ''), { type: 'button', onclick: () => cycStart(chat, ds) }, isS ? '✓ ' + l.btn + ' 시작한 날' : l.ic + ' ' + l.btn + ' 시작'));
      if (canE) { const isE = c.ends[str(R)] === ds; acts.push(h('button.dch-big.end' + (isE ? '.on' : ''), { type: 'button', onclick: () => cycEnd(chat, ds) }, isE ? '✓ ' + l.btn + ' 끝난 날' : '🏁 ' + l.btn + ' 끝')); }
      if (c.omega) { const sp = c.supp.includes(ds); acts.push(h('button.dch-big.supp' + (sp ? '.on' : ''), { type: 'button', onclick: () => cycSupp(chat, ds) }, sp ? '✓ 억제제 먹음' : '💊 억제제')); }
      out.push(h('div.dch-bigs', acts));
      if (canE) out.push(tip('끝을 누르면 이번 ' + l.btn + '만 그날까지로 바뀌어요 (기본 ' + c.dur + '일).'));
      const sx = c.sex[ds] || {};
      out.push(h('div.dch-sub', '💗 관계'),
        row('피임함', '', step(sx.p || 0, '번', d => cycSex(chat, ds, 'p', d))),
        row('피임 안 함', '', step(sx.r || 0, '번', d => cycSex(chat, ds, 'r', d))));
      // 적는 대로 저장한다 (창은 다시 그리지 않는다). 되돌리기 기록은 이 칸을 연 뒤 처음 한 번만
      let first = true;
      const ta = h('textarea.dch-ta', { rows: '3', maxlength: String(MEMO), 'aria-label': '특이사항', placeholder: '예: 생리통이 심함, 많이 먹음',
        oninput: ev => { const v = ev.target.value.slice(0, MEMO); if (first) { rec(c, chat, 'm|' + ds, v); first = false; } else setK(c, 'm|' + ds, v); save(); paintKind('c'); } });
      ta.value = c.memo[ds] || '';
      out.push(h('div.dch-sub', '📝 특이사항'), ta, tip(!c.share ? '캐릭터가 알기가 꺼져 있어서 대화에는 안 들어가요. 설정에서 켤 수 있어요.' : n > t - 3 ? '아는 캐릭터가 알고 반응해요. 적은 날부터 사흘 동안 대화에 들어가요.' : '사흘이 지난 날이라 대화에는 안 들어가요.'));
    }
    if (c.me) return out;
    const ents = c.diary.filter(e => e.d === ds);
    out.push(h('div.dch-sub', '📔 이날 일기'));
    out.push(ents.length ? ents.map(e => diaryEnt(chat, e, false)) : tip('이날 일기가 없어요.'));
    return out;
  };
  const cycStart = once((chat, ds) => {
    const c = cyc(chat, true), on = c.starts.includes(ds);
    if (on) { rec(c, chat, 'e|' + ds, ''); rec(c, chat, 's|' + ds, false); api.toast(ds.replace(/-/g, '.') + ' 기록 지움'); }
    else { rec(c, chat, 's|' + ds, true); api.toast(ds.replace(/-/g, '.') + ' ' + L(c).btn + ' 시작으로 기록'); }
    changed('c');
  });
  const cycEnd = once((chat, ds) => {
    const c = cyc(chat, true), n = num(ds), R = recOf(c, n); if (R === null || n <= R) return;
    const k = str(R); rec(c, chat, 'e|' + k, c.ends[k] === ds ? '' : ds);
    changed('c');
  });
  const cycSupp = once((chat, ds) => {
    const c = cyc(chat, true);
    rec(c, chat, 'u|' + ds, !c.supp.includes(ds));
    if (c.supp.length > 60) c.supp.splice(0, c.supp.length - 60);
    changed('c');
  });
  const cycSex = (chat, ds, k, d) => {
    const c = cyc(chat, true), x = getK(c, 'x|' + ds) || [0, 0], i = k === 'p' ? 0 : 1;
    x[i] = Math.max(0, Math.min(20, x[i] + d));
    rec(c, chat, 'x|' + ds, x[0] || x[1] ? x : null);
    if (!c.me) { const ks = Object.keys(c.sex).sort(); while (ks.length > 200) delete c.sex[ks.shift()]; }
    changed('c');
  };

  // 실제 모드의 주기 기록 창: 다음 예상일 · 실제로 생리한 날짜 넣고 고치기 · 지난 기록
  const cycHist = chat => {
    let f = { s: '', e: '', old: '' };
    const date = (label, v, on, max) => h('label.dch-df', h('small', label), h('input', { type: 'date', value: v || '', 'aria-label': label, ...(max ? { max } : {}), onchange: ev => on(ev.target.value) }));
    const bad = m => { api.toast(m, 'err'); };
    openWin('c', chat, '주기 기록', () => {
      const c = cyc(chat, true), me = meRec(), t = today(chat), last = c.starts[c.starts.length - 1], av = meAvg(me), out = [];
      const endN = ds => num(c.ends[ds] || ds);
      const setExp = v => {
        const d = isDate(v) ? num(v) - num(last) : NaN;
        if (!(d >= 14 && d <= 120)) { bad('마지막 시작일에서 14~120일 뒤로 골라 주세요'); M?.paint(); return; }
        c.exps[last] = str(num(v)); changed('c');
      };
      const add = once(() => {
        if (!isDate(f.s)) return bad('시작한 날을 골라 주세요');
        const a = num(f.s), b = f.e ? num(f.e) : a;
        if (f.e && !isDate(f.e)) return bad('끝난 날을 다시 골라 주세요');
        if (a > t || b > t) return bad('아직 안 온 날은 적을 수 없어요');
        if (b < a || b - a > 13) return bad('끝난 날은 시작한 날부터 14일 안이어야 해요');
        if (c.starts.some(x => x !== f.old && num(x) <= b && endN(x) >= a)) return bad('이미 적힌 기록과 날짜가 겹쳐요');
        if (f.old && f.old !== f.s) { rec(c, chat, 'e|' + f.old, ''); rec(c, chat, 's|' + f.old, false); }
        rec(c, chat, 's|' + f.s, true); rec(c, chat, 'e|' + f.s, f.e || '');
        api.toast(f.old ? '기록을 고쳤어요' : '기록을 넣었어요'); f = { s: '', e: '', old: '' }; changed('c');
      });
      if (last) {
        const n = num(last) + lenOf(c, num(last)), man = c.exps[last];
        out.push(h('div.dch-card', h('div.dch-sub', '다음 생리 예상'), h('b.dch-big1', nextLbl(c, n)),
          h('small.dch-dim', man ? '직접 정한 날짜로 달력을 셈해요' : av ? '최근 ' + av.n + '번 평균 ' + av.len + '일로 셈했어요' : '주기 ' + c.len + '일로 셈했어요'),
          h('div.dch-dates', date('예상일 바꾸기', str(n), setExp), man ? api.btn('자동으로', { onclick: () => { delete c.exps[last]; changed('c'); } }) : null)));
      }
      out.push(h('div.dch-card', h('div.dch-sub', f.old ? '기록 고치기' : '실제로 생리한 날 넣기'),
        h('div.dch-dates', date('시작한 날', f.s, v => { f.s = v; }, str(t)), date('끝난 날 (몰라도 돼요)', f.e, v => { f.e = v; }, str(t))),
        h('div.dch-acts', api.btn(f.old ? '고치기' : '넣기', { cls: 'primary', onclick: add }), f.old ? api.btn('취소', { onclick: () => { f = { s: '', e: '', old: '' }; M?.paint(); } }) : null)));
      out.push(h('div.dch-sub', '지난 기록'));
      if (!last) out.push(tip('아직 기록이 없어요. 기억나는 지난 날짜부터 넣으면 평균을 낼 수 있어요.'));
      const sd = ds => ds.slice(2).replace(/-/g, '.');
      for (let i = c.starts.length - 1; i >= 0 && i >= c.starts.length - 24; i--) {
        const ds = c.starts[i], e = c.ends[ds], base = c.starts[i - 1], gap = base ? num(ds) - num(base) : 0;
        let sub = '첫 기록';
        if (base) {
          const x = c.exps[base] ? num(c.exps[base]) : num(base) + ((me.auto && avgAt(me, i - 1)?.len) || me.len), d = num(ds) - x;
          sub = '주기 ' + gap + '일 · ' + (gap >= 15 && gap <= 60 || c.exps[base] ? '예상 ' + md(x) + ' → ' + (d ? Math.abs(d) + '일 ' + (d > 0 ? '늦음' : '빠름') : '맞음') : '평균에서 뺐어요');
        }
        out.push(h('div.dch-hr', h('div.dch-rt', h('b', sd(ds) + (e ? ' ~ ' + sd(e) + ' · ' + (num(e) - num(ds) + 1) + '일' : ' 시작')), h('small', sub)),
          api.iconBtn('edit', '고치기', () => { f = { s: ds, e: e || '', old: ds }; M?.paint(); M?.body.querySelector('.dch-df input')?.scrollIntoView?.({ block: 'center' }); }),
          api.iconBtn('trash', '지우기', async () => {
            if (!await api.confirm(sd(ds) + ' 기록을 지울까요?', '지우기', true)) return;
            rec(c, chat, 'e|' + ds, ''); rec(c, chat, 's|' + ds, false); if (f.old === ds) f = { s: '', e: '', old: '' }; changed('c');
          })));
      }
      return out;
    });
  };

  // 설정 창
  const cycSet = chat => openWin('c', chat, '주기 설정', () => {
    chat = live(chat); const c = cyc(chat, true), l = L(c), ids = roomChars(chat), all = c.who === 'all';
    const set = fn => () => { fn(); if (c.dur >= c.len) c.dur = c.len - 1; changed('c'); };
    return [
      h('div.dch-card',
        c.me ? row('평균으로 셈하기', meAvg(meRec()) ? '최근 ' + meAvg(meRec()).n + '번의 평균이에요. 아래 숫자를 바꾸면 꺼져요' : c.auto ? '시작일이 두 번 쌓이면 평균을 내요' : '직접 정한 숫자를 쓰고 있어요',
          sw(c.auto, set(() => { const n = c.len; if (c.auto) c.len = n; else c.auto = true; }), '평균으로 셈하기')) : null,
        row(c.omega ? '히트 주기' : '주기 길이', '', step(c.len, '일', d => { c.len = Math.max(14, Math.min(120, c.len + d)); set(() => { })(); })),
        row(l.btn + ' 기간', '기본값 · 날짜에서 끝난 날을 고르면 그 기록만 바뀌어요', step(c.dur, '일', d => { c.dur = Math.max(1, Math.min(14, c.dur + d)); set(() => { })(); })),
        c.me ? null : row('🌸 오메가 모드', '생리 대신 히트 · 억제제', sw(c.omega, set(() => { c.omega = !c.omega; }), '오메가 모드'))),
      h('div.dch-card',
        row('👀 캐릭터가 알기', c.me ? '켜면 실제 주기 상태 · 관계 · 특이사항이 대화와 함께 AI로 전송돼요' : '고른 캐릭터가 지금 상태를 알고 대화에 반영해요', sw(c.share, set(() => { c.share = !c.share; }), '캐릭터가 알기')),
        c.share ? [
          h('div.dch-sub', '아는 캐릭터'),
          ids.length ? h('div.dch-chips', chip('모두', all, set(() => { if (all) { c.who = 'pick'; c.pick = []; } else c.who = 'all'; })),
            ids.map(id => chip(nameOf(id), all || c.pick.includes(id), set(() => {
              if (c.who === 'all') { c.who = 'pick'; c.pick = ids.filter(x => x !== id); }
              else { const i = c.pick.indexOf(id); if (i >= 0) c.pick.splice(i, 1); else c.pick.push(id); if (ids.every(x => c.pick.includes(x))) c.who = 'all'; }
            })))) : tip('이 방에 캐릭터가 없어요.'),
          h('div.dch-sub', '반응 · 말투와 태도는 캐릭터 성격대로'),
          h('div.dch-chips', [['know', '🤫 알고만'], ['some', '💬 가끔 반응'], ['lots', '🔥 자주 반응']].map(x => chip(x[1], c.react === x[0], set(() => { c.react = x[0]; })))),
        ] : null),
      c.me ? null : [h('div.dch-card', connPick()), copyBtn(chat)],
      h('div.dch-acts',
        api.btn('이 방에서 끄기', { onclick: once(() => { c.on = false; changed('c'); M?.close(); api.toast('주기를 껐어요 · 기록은 남아 있어요'); }) }),
        api.btn('기록 지우기', { cls: 'danger', onclick: async () => {
          if (!await api.confirm(c.me ? '실제 주기 기록을 모두 지울까요? 실제 모드를 쓰는 모든 방에서 사라져요.' : '이 방의 주기 기록과 일기를 모두 지울까요?', '지우기', true)) return;
          const r = room(chat.id); if (c.me) delete D.me; else if (r) delete r.c; changed('c'); M?.close();
        } })),
    ];
  });

  // ───── 관찰일기 ─────
  const diaryKind = (c, o, u) => {
    if (!o) return ['📔 일기', '', 'No cycle record yet; an ordinary day.'];
    if (c.omega) {
      const sp = o.supp ? ' ' + u + ' took suppressants today (symptoms and scent dulled).' : '';
      if (o.phase === 'period') return ['🔥 히트 일기', '히트 ' + o.cd + '일째', 'Heat diary: ' + u + ' (an omega) is in heat, day ' + o.cd + ' of ~' + o.dur + ' (fever, strong pheromones, restless desire, very fertile).' + sp];
      if (o.phase === 'late') return ['🌡 히트 전조 일기', '히트 ' + o.late + '일 늦음', 'Pre-heat diary: ' + u + "'s heat is " + o.late + ' day(s) late.' + sp];
      if (o.phase === 'due' || o.phase === 'pms') return ['🌡 히트 전조 일기', o.phase === 'due' ? '히트 예정일' : '히트 ' + o.toNext + '일 전',
        'Pre-heat diary: ' + u + "'s heat is " + (o.phase === 'due' ? 'due today' : 'expected in ~' + o.toNext + ' day(s)') + ' (warm, restless, scent getting stronger).' + sp];
      return ['📔 일기', '히트 ' + o.toNext + '일 전', 'An ordinary day; ' + u + "'s next heat is in ~" + o.toNext + ' day(s).' + sp];
    }
    if (o.phase === 'period') return ['🩸 생리 일기', '생리 ' + o.cd + '일째', 'Period diary: ' + u + ' is on their period, day ' + o.cd + ' of ~' + o.dur + ' (cramps, fatigue, cravings likely).'];
    if (o.phase === 'ovul' || o.phase === 'fertile') return ['🥚 배란 일기', o.toOv > 0 ? '배란 ' + o.toOv + '일 전' : o.toOv < 0 ? '배란 ' + (-o.toOv) + '일 후' : '배란일',
      'Ovulation diary: ' + u + ' is in the fertile window' + (o.toOv > 0 ? ', ovulation in ~' + o.toOv + ' day(s)' : o.toOv < 0 ? ', ovulation was ' + (-o.toOv) + ' day(s) ago' : '; today is ovulation day, the most fertile day') + '.'];
    const dpo = o.cd - ovDay(c);
    const wait = ' Implantation diary = the two-week wait after ovulation. Whether a pregnancy is possible, hoped for or feared comes only from the story (for example, if they were intimate in the fertile window); if the story gives no reason, these are just the waiting days, seen their way.';
    if (o.phase === 'late') return ['🌱 착상 일기', '생리 ' + o.late + '일 늦음', u + "'s period is " + o.late + ' day(s) late (' + dpo + ' days after ovulation).' + wait];
    if (dpo > 0) return ['🌱 착상 일기', o.phase === 'due' ? '생리 예정일' : '배란 후 ' + dpo + '일',
      dpo + ' day(s) after ' + u + "'s ovulation; " + (o.phase === 'due' ? 'the period is due today' : 'next period in ~' + o.toNext + ' day(s)') + (o.phase === 'pms' ? ' (PMS-like symptoms possible)' : '') + '.' + wait];
    return ['📔 일기', '배란 ' + o.toOv + '일 전', 'An ordinary day in ' + u + "'s cycle; ovulation in ~" + o.toOv + ' day(s).'];
  };
  const DIARY_RULES = [
    "- First person, in {{char}}'s own voice: their personality, speech habits and current relationship with {{user}}.",
    "- What they noticed about {{user}} today and their honest thoughts on {{user}}'s cycle and what is going on between them. Tone = who they are: a cold, rude, mean or teasing character writes coldly, rudely or mockingly (annoyed, crude, bored); only a naturally warm character writes sweetly. Do not invent a soft side the story has not shown.",
    '- Sex: if the story or the log shows they had sex, they may write about it frankly in their own voice: how it was, timing it with ovulation, protection or not, hoping for or dreading a pregnancy, disappointment or relief when the period/heat comes, or not caring at all. Their feelings come from their personality and what the two of them want. Never invent sex or a pregnancy that the story and log do not show.',
    '- Stay true to the story; no big events that did not happen.',
    '- 3 to 8 short lines of plain text. No title, no date line, no headings, no markup, no *actions*.',
  ].join('\n');
  const LANG = { ko: 'Korean', en: 'English', 'zh-CN': 'Simplified Chinese' };
  const clip = (s, n) => { s = String(s ?? '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n) + '…' : s; };
  // 캐릭터 설명 + 최근 대화 (ai.quick 은 대화를 모르므로 직접 넣는다)
  const sheet = id => { const ch = charOf(id); if (!ch) return ''; return [ch.description, ch.personality].filter(Boolean).map(x => clip(x, 1400)).join('\n'); };
  const recent = (chat, n, max) => {
    const cur = curChat(), msgs = cur && cur.id === chat.id ? (api.chat.current()?.msgs || []) : [];
    const out = []; let len = 0;
    for (let i = msgs.length - 1; i >= 0 && out.length < n; i--) {
      const m = msgs[i]; if (!m || m.hidden || m.role === 'system') continue;
      const line = (m.name || (m.role === 'user' ? userName(chat) : nameOf(m.charId))) + ': ' + clip(m.swipes?.[m.sw]?.text, 500);
      len += line.length; if (len > max) break; out.unshift(line);
    }
    return out.join('\n');
  };
  const cleanOut = (raw, name) => {
    let r = String(raw || '').replace(/\r\n?/g, '\n').replace(/<(think|thinking)>[\s\S]*?<\/\1>/gi, '').replace(/<[^>]*>/g, '');
    r = r.replace(/^\s*#.*$/gm, '').replace(/^\s*`{3}.*$/gm, '').replace(/\*+/g, '');
    const esc = String(name || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (esc) r = r.replace(new RegExp('^\\s*' + esc + '\\s*[:：]\\s*', 'gim'), '');
    const lines = r.split('\n').map(x => x.trim());
    while (lines.length && (!lines[0] || /^[[(]?\s*(?:\d{4}\s*[.\-/년]\s*)?\d{1,2}\s*[.\-/월]\s*\d{1,2}\s*일?.{0,12}$/.test(lines[0]) || /^.{0,14}일기\s*[^\w가-힣]*$/.test(lines[0]))) lines.shift();
    r = lines.join('\n').replace(/\n{3,}/g, '\n\n').trim().replace(/^["“]+|["”]+$/g, '').trim();
    return r.length > 1500 ? r.slice(0, 1500) + '…' : r;
  };
  const writers = (c, chat) => c.share ? seers(c, chat) : [];
  let diaryBusy = '';
  const cycDiary = chat => openWin('c', chat, '관찰일기', () => {
    chat = live(chat); const c = cyc(chat, true), ws = writers(c, chat), w = ws.includes(c.dw) ? c.dw : ws[0], u = userName(chat);
    const k = diaryKind(c, cycNow(c, today(chat)), u);
    const out = [h('div.dch-who', ws.map(id => h('button.dch-wav' + (id === w ? '.on' : ''), { type: 'button', onclick: () => { c.dw = id; changed('c'); } }, av(id, 'sm'), h('span', nameOf(id)))))];
    if (!w) { out.push(tip(!c.share ? '설정에서 캐릭터가 알기를 켜면 캐릭터가 일기를 써요.' : '설정에서 아는 캐릭터를 고르면 그 캐릭터가 일기를 써요.')); return out; }
    const go = api.btn(diaryBusy === chat.id ? '쓰는 중…' : '새 일기', { ic: 'edit', cls: 'primary', onclick: () => writeDiary(chat, w) });
    if (diaryBusy) go.disabled = true;
    out.push(h('div.dch-card', h('div.dch-dh', h('b', nameOf(w) + '의 ' + u + ' 관찰일기'), go), h('small.dch-dim', '오늘은 ' + k[0] + (k[1] ? ' · ' + k[1] : ''))));
    const list = c.diary.filter(x => x.who === w).sort((a, b) => a.d < b.d ? 1 : a.d > b.d ? -1 : 0);
    out.push(list.length ? list.map(x => diaryEnt(chat, x, true)) : tip('아직 일기가 없어요.'));
    return out;
  });
  const diaryEnt = (chat, x, del) => {
    const kind = String(x.k || ''), cls = /^🩸/.test(kind) ? 'p' : /^🥚/.test(kind) ? 'f' : /^🌱/.test(kind) ? 'i' : /^(🔥|🌡)/.test(kind) ? 'h' : 'g';
    const d = new Date(num(x.d) * 864e5);
    return h('div.dch-ent',
      h('div.dch-em', av(x.who, 'xs'), h('b', nameOf(x.who)), h('span', (d.getUTCMonth() + 1) + '.' + d.getUTCDate() + ' ' + WD.charAt(d.getUTCDay())),
        h('em.k-' + cls, kind.replace(/^\S+\s/, '')),
        del ? api.iconBtn('trash', '지우기', async () => {
          if (!await api.confirm('이 일기를 지울까요?', '지우기', true)) return;
          const c = cyc(chat, true); c.diary = c.diary.filter(e => e.id !== x.id); changed('c');
        }) : null),
      h('div.dch-et', x.text), x.sub ? h('small.dch-dim', x.sub) : null);
  };
  const writeDiary = async (chat, who) => {
    if (diaryBusy) return;
    const c = cyc(chat, true), u = userName(chat), t = today(chat), k = diaryKind(c, cycNow(c, t), u), name = nameOf(who);
    const wd = 'Sunday Monday Tuesday Wednesday Thursday Friday Saturday'.split(' ')[new Date(t * 864e5).getUTCDay()];
    const sl = sexLines(c, t - 42, t, 10), ml = memoLines(c, t);
    const prev = c.diary.filter(x => x.who === who).slice(0, 2).map(x => '- ' + x.d + ' (' + x.k.replace(/^\S+\s/, '') + '): ' + clip(x.text, 200)).join('\n');
    const sys = 'You write ONE entry of ' + name + "'s private observation diary about " + u + ', kept in the diary page of ' + u + "'s cycle-tracker app (" + name + ' can see ' + u + "'s cycle there). This is not a roleplay reply.\n\nDIARY RULES:\n" +
      DIARY_RULES.replace(/\{\{char\}\}/g, name).replace(/\{\{user\}\}/g, u) + '\n- Write in ' + (LANG[api.data.settings?.lang] || 'Korean') + '.\nOutput only the diary text.';
    const sh = sheet(who), rc = recent(chat, 16, 6000);
    const usr = (sh ? '## ' + name + '\n' + sh + '\n\n' : '') + (rc ? '## RECENT STORY (oldest first)\n' + rc + '\n\n' : '') +
      '## TODAY (' + str(t) + ', ' + wd + ')\n' + k[2] + '\n' +
      (ml.length ? '\n## ' + u + "'S OWN NOTES ON THEIR CONDITION\n- " + ml.join('\n- ') + '\n' : '') +
      (sl.length ? '\n## SEX LOG IN THE APP (last 6 weeks; who it was with is not recorded, the story tells)\n- ' + sl.join('\n- ') + '\n' : '') +
      (prev ? '\n## THEIR RECENT ENTRIES (newest first; continue from them, never repeat)\n' + prev + '\n' : '') + '\n[BEGIN DIARY]';
    const m = stamp(chat);   // 기다리는 동안 방을 옮겨도 쓰기 시작한 자리로 적는다
    diaryBusy = chat.id; paintAll();
    try {
      const text = cleanOut(await ask(sys, usr), name);
      if (gone) return;
      if (room(chat.id)?.c !== c) return;   // 쓰는 동안 기록을 지웠으면 버린다
      if (!text) { api.toast('일기를 못 받았어요. 다시 눌러 주세요', 'err'); return; }
      c.diary.unshift({ id: uid(), d: str(t), who, k: k[0], sub: k[1], text, m }); c.diary = c.diary.slice(0, 30);
      api.toast('📔 ' + name + '의 일기');
    } catch (e) { if (!gone) api.toast('일기를 못 썼어요: ' + (e?.message || e) + ' · AI 연결을 확인해 주세요', 'err'); }
    finally { diaryBusy = ''; if (!gone) changed('c'); }
  };

  // ════════════════════════ 최면 ════════════════════════
  // y = { on, res:{캐릭터 id:{ r 'low'|'mid'|'high', why }}, list:[{ id, cid, by 'me'|'them', lv 1~3, pct }], sel, lv, dir, decay, alone, rel:[{ cid, by }], seen:[메시지 id],
  //       woke:[내 최면에서 깨어난 캐릭터 id], sug:{캐릭터 id:[{ id, t 암시, w 트리거 단어, on }]}, mem:{캐릭터 id: 깨어난 뒤 기억}, aft:{캐릭터 id:{ m 기억, how 반응 }}, ppl:{카드 id:[이름]}, tm: 트리거를 마지막으로 본 내 메시지 id }
  // 여러 명이 든 카드는 사람마다 '카드 id::이름' 을 캐릭터 id 자리에 쓴다
  const hyp = (chat, make) => {
    const r = room(chat.id, make); if (!r) return null;
    let y = r.y; if (!y || typeof y !== 'object') { if (!make) return null; y = r.y = {}; }
    if (fixed.has(y)) return y;
    const obj = v => v && typeof v === 'object' && !Array.isArray(v);
    y.res = Object.fromEntries(Object.entries(obj(y.res) ? y.res : {}).filter(([, v]) => obj(v) && RES[v.r]).map(([k, v]) => [k, { r: v.r, why: String(v.why || '').slice(0, 40) }]));
    const okL = x => obj(x) && typeof x.cid === 'string';
    y.list = (Array.isArray(y.list) ? y.list : []).filter(okL).map(x => ({ id: String(x.id || uid()), cid: x.cid, by: x.by === 'them' ? 'them' : 'me', lv: [1, 2, 3].includes(x.lv) ? x.lv : 3, pct: int(x.pct, 0, 100, 50) })).filter(x => x.pct > 0);
    y.list = y.list.filter((x, i) => y.list.findIndex(o => o.cid === x.cid) === i);   // 한 캐릭터에 하나
    y.rel = (Array.isArray(y.rel) ? y.rel : []).filter(okL).map(x => ({ cid: x.cid, by: x.by === 'them' ? 'them' : 'me' }));
    y.seen = (Array.isArray(y.seen) ? y.seen : []).filter(x => typeof x === 'string').slice(-30);
    y.hist = (Array.isArray(y.hist) ? y.hist : []).filter(x => Array.isArray(x) && typeof x[0] === 'string' && obj(x[1]) && Array.isArray(x[1].list));
    y.hcut = !!y.hcut || y.hist.length > HIST_MAX; y.hist = y.hist.slice(-HIST_MAX);
    y.pre = Array.isArray(y.pre) && typeof y.pre[0] === 'string' && obj(y.pre[1]) && Array.isArray(y.pre[1].list) && Array.isArray(y.pre[1].rel) ? y.pre.slice(0, 2) : null;
    if (!y.hist.length && y.list.length) y.hist.push(['', { list: dup(y.list), rel: [] }]);   // 1.0.0 때 건 최면: 표시가 없어서 분기점 앞 상태로 본다
    y.woke = (Array.isArray(y.woke) ? y.woke : []).filter(x => typeof x === 'string');
    y.sug = Object.fromEntries(Object.entries(obj(y.sug) ? y.sug : {}).filter(([, v]) => Array.isArray(v)).map(([k, v]) => [k, v.filter(obj).map(o => ({ id: String(o.id || uid()), t: String(o.t || '').slice(0, 120), w: String(o.w || '').slice(0, 20), on: o.on !== false })).filter(o => o.t || o.w).slice(0, SUG_MAX)]));
    y.mem = Object.fromEntries(Object.entries(obj(y.mem) ? y.mem : {}).filter(([, v]) => MEM[v] || v === 'ai'));
    y.aft = Object.fromEntries(Object.entries(obj(y.aft) ? y.aft : {}).filter(([, v]) => obj(v)).map(([k, v]) => [k, { m: MEM[v.m] ? v.m : '', how: String(v.how || '').slice(0, 200) }]));
    y.ppl = Object.fromEntries(Object.entries(obj(y.ppl) ? y.ppl : {}).filter(([, v]) => Array.isArray(v)).map(([k, v]) => [k, namesOf(v.join(','))]).filter(([, v]) => v.length));
    y.tm = String(y.tm || '');
    if (![1, 2, 3].includes(y.lv)) y.lv = 3;
    if (y.dir !== 'them') y.dir = 'me';
    y.decay = y.decay !== false; y.alone = !!y.alone; y.on = !!y.on;
    for (const [k, v] of Object.entries(obj(y.tag) ? y.tag : {})) { const a = namesOf(v); if (a.length && !y.ppl[k]) { y.ppl[k] = a; moveY(y, k, a.map(n => k + '::' + n)); } }   // 1.4.0 의 대상 이름
    delete y.tag;
    fixed.add(y);
    return y;
  };
  // 최면 상태가 바뀔 때마다 그때 마지막 메시지와 함께 적어 둔다 (분기할 때 분기점 상태로 시작)
  // 바뀐 게 없으면 새로 적지 않는다. 한도를 넘겨 앞을 잘라 냈으면 hcut 으로 표시해 둔다
  const HIST_MAX = 300, SUG_MAX = 10;
  const namesOf = v => [...new Set(String(v ?? '').split(/[,，、\n]/).map(x => x.replace(/::/g, '').trim().slice(0, 20)).filter(Boolean))].slice(0, 8);
  const cardOf = id => String(id).split('::')[0], manOf = id => String(id).split('::')[1] || '';
  const nameT = id => manOf(id) || nameOf(id);
  // 걸 수 있는 사람들: 여러 명으로 나눈 카드는 사람마다 하나씩
  const folks = (chat, y) => roomChars(chat).flatMap(id => y.ppl[id] ? y.ppl[id].map(n => id + '::' + n) : [id]);
  // 카드에 있던 기록을 사람에게 옮긴다 (to 가 비면 지운다). 분기 · 다시 뽑기용 지난 상태까지 같이
  const moveY = (y, from, to) => {
    for (const st of [y, ...y.hist.map(x => x[1]), y.pre?.[1]].filter(Boolean)) {
      for (const k of ['list', 'rel']) st[k] = (st[k] || []).flatMap(x => x.cid === from ? to.map(cid => ({ ...x, cid, ...(x.id ? { id: uid() } : {}) })) : [x]);
      st.woke = (st.woke || []).flatMap(x => x === from ? to : [x]);
    }
    for (const k of ['res', 'sug', 'mem', 'aft']) if (y[k][from]) { for (const t of to) y[k][t] = dup(y[k][from]); delete y[k][from]; }
  };
  const stateY = y => ({ list: dup(y.list), rel: dup(y.rel), woke: [...y.woke] });
  const snapY = (y, m) => {
    const s = [m, stateY(y)], last = y.hist[y.hist.length - 1];
    if (last && last[0] === m) y.hist[y.hist.length - 1] = s;
    else if (!last || JSON.stringify(last[1]) !== JSON.stringify(s[1])) y.hist.push(s);
    if (y.hist.length > HIST_MAX) { y.hist.splice(0, y.hist.length - HIST_MAX); y.hcut = true; }
  };
  const RES = { low: ['저항 낮음', 0, 2], mid: ['저항 보통', 10, 4], high: ['저항 높음', 25, 7] };   // [표시, 시작 감점, 답장마다 감소]
  const LV = { 1: ['LV.1', 50], 2: ['LV.2', 75], 3: ['LV.MAX', 100] };                         // [표시, 시작 최면도]
  const resOf = (y, cid) => { const r = y.res[cid]; return r && RES[r.r] ? r : null; };
  const startPct = (y, cid, lv, by) => { const r = by === 'them' ? null : resOf(y, cid); return Math.max(5, LV[lv][1] - (r ? RES[r.r][1] : 10)); };
  const decOf = (y, x) => { const r = x.by === 'them' ? null : resOf(y, x.cid); return r ? RES[r.r][2] : 4; };
  const josa = (n, j) => { const c = String(n).charCodeAt(String(n).length - 1), b = c >= 0xAC00 && c <= 0xD7A3 && (c - 0xAC00) % 28 !== 0; return n + ({ 가: b ? '이' : '가', 를: b ? '을' : '를' }[j] || ''); };
  const SPIRAL = 'M75 75a5 5 0 0 1 10 0a10 10 0 0 1-20 0a15 15 0 0 1 30 0a20 20 0 0 1-40 0a25 25 0 0 1 50 0a30 30 0 0 1-60 0a35 35 0 0 1 70 0a40 40 0 0 1-80 0a45 45 0 0 1 90 0a50 50 0 0 1-100 0a55 55 0 0 1 110 0a60 60 0 0 1-120 0';
  const spiral = () => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); s.setAttribute('viewBox', '0 0 150 150'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', SPIRAL); s.append(p); return s; };
  const gauge = p => h('div.dch-gz', Array.from({ length: 10 }, (_, i) => h('i' + (p >= (i + 1) * 10 - 5 ? '.on' : ''))));

  const HYP_RULES = [
    'How the hypnosis works:',
    '- Hypnotized by {{user}}: they do not know the app exists; {{user}} gives the commands in the story. By trance level:',
    '  80%+ deep: they obey naturally, as if it were their own wish, without questioning it.',
    '  50%+ under: they obey, with brief moments of confusion they brush off.',
    '  20%+ wearing off: commands still pull at them, but they resist, sense something is off, and slip back into themselves between lapses.',
    '  below 20%: only faint traces remain.',
    "- {{user}} hypnotized by someone: that person did it on purpose with the hypnosis app on their phone and uses it now: gives {{user}} commands in the scene and goes after what they want, without holding back, waiting for a better moment, or worrying about keeping up a front. Their personality decides how they use it, not whether. By {{user}}'s trance level:",
    '  80%+: for {{user}} the urge to obey is almost irresistible.',
    '  50%+: {{user}} feels a strong pull to obey.',
    '  20%+: the pull is weakening and {{user}} can resist it.',
    "  You may describe how the trance feels for {{user}}; {{user}}'s own words and choices stay with the user.",
    '- Just broken: they come back to themselves; how they react, and what they remember unless it is stated above, follows their personality and the story.',
    '- Personality, memories and way of speaking stay their own. Show it through behavior; never mention percentages.',
  ].join('\n');
  // 깨어난 뒤 기억: [단추, 대화에 넣을 글]
  const MEM = {
    all: ['다 기억함', 'They remember everything they did under it, and that it was done to them.'],
    part: ['띄엄띄엄', 'They remember only fragments: gaps, déjà vu, a vague feeling that something happened.'],
    none: ['전혀 모름', 'They remember nothing of it and do not know it happened; they explain away any gap in time.'],
    fake: ['모른 척함', 'They secretly remember everything but act as if they remember nothing. It slips out only through small behavior; they do not admit it unless the story truly corners them.'],
  };
  // 여러 명이 든 카드면 그중 누구인지까지
  // 나눈 사람은 카드 설명에서 그 이름이 나오는 곳부터 (긴 카드의 뒤쪽 사람이 잘리지 않게)
  const sheetY = id => {
    const n = manOf(id), ch = charOf(cardOf(id)), d = String(ch?.description || ''), i = n ? d.toLowerCase().indexOf(n.toLowerCase()) : -1;
    return i < 1000 ? sheet(cardOf(id)) : [d.slice(Math.max(0, i - 100)), ch.personality].filter(Boolean).map(x => clip(x, 1400)).join('\n');
  };
  const whoY = (y, id) => manOf(id) ? manOf(id) + ' (from "' + nameOf(cardOf(id)) + '")' : nameOf(id);
  // 깨어난 뒤 기억과 반응: 직접 골랐으면 그 기억, AI 면 AI 가 정한 기억. 아직 안 정해졌으면 null
  const memOf = (y, id) => { const k = y.mem[id], a = y.aft[id]; return !k ? null : k === 'ai' ? (a?.m ? a : null) : { m: k, how: a?.m === k ? a.how : '' }; };
  // 최면도가 50% 밑이면 나중에 건 암시부터 흔들리고 20% 밑이면 다 흔들린다
  const sugOf = (y, x) => {
    const a = (y.sug[x.cid] || []).filter(o => o.on && o.t && !o.w), n = x.pct >= 50 ? a.length : x.pct >= 20 ? Math.floor(a.length * (x.pct - 20) / 30) : 0;
    return { hold: a.slice(0, n), slip: a.slice(n) };
  };
  // 내가 마지막으로 한 말과, 그 뒤에 이미 답한 캐릭터 (다시 뽑는 답장은 아직 안 한 것으로 본다)
  const heard = (chat, type) => {
    const ms = msgsOf(chat) || [], done = new Set(); let i = ms.length - 1;
    if ((type === 'regen' || type === 'continue') && ms[i]?.role === 'assistant') i--;
    for (; i >= 0 && ms[i]?.role !== 'user'; i--) if (ms[i]?.role === 'assistant') done.add(ms[i].charId || '*');
    return i < 0 ? null : { id: String(ms[i].id || ''), text: String(ms[i].swipes?.[ms[i].sw]?.text ?? '').toLowerCase(), done };
  };
  const saidY = (y, cid, hd) => !hd ? [] : (y.sug[cid] || []).filter(o => o.on && o.w && hd.text.includes(o.w.toLowerCase()));
  // 트리거 단어만 있는 칸: 들으면 다시 최면에 빠진다 (이미 걸려 있거나 나에게 걸고 있으면 그대로)
  const fallY = (chat, y, st, hd) => folks(chat, y).filter(id => !st.list.some(x => x.cid === id) && saidY(y, id, hd).some(o => !o.t))
    .map(id => ({ id: uid(), cid: id, by: 'me', lv: 2, pct: startPct(y, id, 2, 'me') }));
  // 방에서 빠졌거나 지운 캐릭터는 넣지 않는다. v 가 있으면 그 상태로 쓴다 (다시 뽑기 · 이어 쓰기)
  const hypPrompt = (chat, v, type) => {
    const y = hyp(chat); if (!y || !y.on) return '';
    const st = v || y, hd = heard(chat, type), all = folks(chat, y), ids = new Set(all), inR = x => ids.has(x.cid);
    const list = st.list.concat(v || (hd && y.tm !== hd.id) ? fallY(chat, y, st, hd) : []).filter(inR), under = new Set(list.map(x => x.cid)), rel = st.rel.filter(x => inR(x) && !under.has(x.cid));
    const u = userName(chat), q = a => a.map(o => '"' + clip(o.t, 120) + '"').join('; '), lines = []; let sg = false;
    for (const x of list) {
      const n = whoY(y, x.cid);
      if (x.by === 'them') { lines.push('- ' + u + ': hypnotized by ' + n + ', trance ' + x.pct + '%.'); continue; }
      const { hold, slip } = sugOf(y, x); if (hold.length || slip.length) sg = true;
      lines.push('- ' + n + ': hypnotized by ' + u + ', trance ' + x.pct + '%.' + (hold.length ? ' Suggestions in effect: ' + q(hold) + '.' : '') + (slip.length ? ' Suggestions slipping: ' + q(slip) + '.' : ''));
    }
    for (const x of rel) lines.push(x.by === 'them' ? '- ' + u + ': has just snapped out of ' + whoY(y, x.cid) + "'s hypnosis." : '- ' + whoY(y, x.cid) + ': ' + u + "'s hypnosis has just broken.");
    const base = lines.length;
    let aw = false;
    for (const id of st.woke || []) {
      const m = ids.has(id) && !under.has(id) ? memOf(y, id) : null; if (!m) continue; aw = true;
      lines.push('- ' + whoY(y, id) + ': awake now after being hypnotized by ' + u + ' earlier. ' + MEM[m.m][1] + (m.how ? ' How it shows in them: "' + clip(m.how, 200) + '"' : ''));
    }
    if (hd && !hd.done.has('*')) for (const id of all) {
      if (hd.done.has(cardOf(id)) || list.some(x => x.cid === id && x.by === 'them')) continue;
      for (const o of saidY(y, id, hd)) lines.push('- ' + whoY(y, id) + ': ' + u + ' has just said the planted trigger word "' + o.w + '". ' + (o.t ? 'At once, without knowing why and even if awake, this happens to them: "' + clip(o.t, 120) + '".' : 'They drop straight back into trance on hearing it.'));
    }
    if (!lines.length) return '';
    return '[hypnosis app]\n' + lines.join('\n') + '\n' + (base ? HYP_RULES.replace(/\{\{user\}\}/g, u) : 'Show it through behavior, in their own personality and way of speaking; never explain it.') +
      (sg ? '\n- Suggestions: they carry them out as their own idea and do not know they were planted; a slipping one works only now and then, and they notice something is odd.' : '') +
      (aw ? '\n- After waking, how they deal with it comes from who they are and what they are to ' + u + ': pride, denial, anger, fear, curiosity, longing, jokes, silence, a classic trope that suits them, or something only they would do. Let it develop from scene to scene; never repeat the same beat, and do not bring it up in every reply.' : '') +
      (all.length > 1 || all.some(manOf) ? '\n- Only the ones named above are affected. Everyone else is fully themselves and knows only what they could see or hear in the scene: not the app, the trance, planted words, or what someone secretly remembers.' : '') +
      (y.alone && list.length ? '\n- A trance only holds while the hypnotized one is with the person who cast it: apart or alone, they are fully themselves; the moment the caster is back, or comes up in talk or thought, it snaps right back.' : '');
  };
  const release = (y, x, why, chat) => {
    y.list = y.list.filter(o => o !== x);
    y.rel = y.rel.filter(o => o.cid !== x.cid).concat([{ cid: x.cid, by: x.by }]);
    if (x.by === 'me') { if (!y.woke.includes(x.cid)) y.woke.push(x.cid); if (y.mem[x.cid]) aftermath(chat, x.cid); }
    const n = nameT(x.cid);
    api.toast(x.by === 'them' ? '🌀 ' + n + '의 최면에서 ' + (why === '풀림' ? '풀림' : '깨어남') : '🌀 ' + n + ' 최면 ' + why);
  };

  // 깨어난 순간 보조 AI 가 그 캐릭터답게 기억(AI 가 정함일 때)과 반응을 한 번 정한다. 답이 오기 전이나 실패하면 성격대로 하라는 말만 들어간다
  const aftBusy = new Set(), ANGLES = ['pride', 'denial', 'anger', 'fear', 'curiosity', 'attachment', 'shame', 'humor', 'suspicion', 'a small physical habit', 'avoidance', 'wanting it again', 'testing the other person', 'protecting themselves'];
  const aftermath = async (chat, id) => {
    const y = hyp(chat), k = y?.mem[id], key = chat.id + '|' + id; if (!k || aftBusy.has(key)) return;
    const name = nameT(id), u = userName(chat), card = cardOf(id), old = y.aft[id]?.how || '', r = resOf(y, id), sh = sheetY(id), rc = recent(chat, 12, 5000);
    const sg = (y.sug[id] || []).filter(o => o.on && o.t).map(o => o.t), ang = ANGLES.slice().sort(() => Math.random() - .5).slice(0, 3).join(', ');
    y.aft[id] = { m: '', how: old };
    const sys = 'This is not a roleplay reply. ' + name + (manOf(id) ? ' (one of the characters in the card "' + nameOf(card) + '")' : '') + ' has just come out of hypnosis by ' + u + ' in an ongoing fictional story. Decide what stays with them, from their personality, willpower, relationship with ' + u + ' and what happened.\nAnswer in exactly two lines:\nline 1: ' +
      (k === 'ai' ? 'ALL (remembers everything), PART (fragments), NONE (nothing) or FAKE (remembers but pretends not to). Choose what truly fits this character; no option is the default.' : k.toUpperCase()) +
      '\nline 2: how it shows from now on: concrete behavior that is true to this character, one or two sentences, under 120 characters, in ' + (LANG[api.data.settings?.lang] || 'Korean') + '\n' + (k === 'ai' ? '' : 'What they remember is fixed: ' + MEM[k][1] + '\n') +
      'Familiar tropes (blushing, dizziness, "what did you do to me") are welcome when they suit this character; give them this character\'s own twist, and do not pick them just because they are the usual answer. Angles to consider only if they fit: ' + ang + '.\nNo other text.';
    const usr = (sh ? '## ' + name + '\n' + sh + '\n\n' : '') + (r ? '## RESISTANCE\n' + r.r + (r.why ? ' (' + r.why + ')' : '') + '\n\n' : '') + (sg.length ? '## SUGGESTIONS THAT WERE PLANTED\n- ' + sg.join('\n- ') + '\n\n' : '') +
      (rc ? '## RECENT STORY (oldest first)\n' + rc + '\n\n' : '') + (old ? '## LAST TIME (make it different)\n' + old + '\n\n' : '') + '[ANSWER]';
    aftBusy.add(key);
    try {
      const t = String(await ask(sys, usr) || '').replace(/<[^>]*>/g, ''), m = t.match(/\b(ALL|PART|NONE|FAKE)\b/i);
      if (gone || room(chat.id)?.y !== y || y.mem[id] !== k || !y.woke.includes(id)) return;   // 그사이 바뀌었으면 버린다
      if (k === 'ai' && !m) { api.toast(name + '의 반응을 못 정했어요. 암시 창에서 다시 정할 수 있어요', 'err'); return; }
      const how = (m ? t.slice(t.indexOf(m[0]) + m[0].length) : t).split('\n').map(l => l.replace(/^[\s:：\-–·*]+|line\s*[12]\s*[:：]\s*/gi, '').trim()).filter(l => l && !/^\(.*\)$/.test(l))[0] || '';
      y.aft[id] = { m: k === 'ai' ? m[1].toLowerCase() : k, how: how.slice(0, 200) };
      api.toast('💭 ' + name + ' · 깨어난 뒤 반응이 정해졌어요');
    } catch (e) { if (!gone) api.toast(name + '의 반응을 못 정했어요: ' + (e?.message || e) + ' · AI 연결을 확인해 주세요', 'err'); }
    finally { aftBusy.delete(key); if (!gone) changed('y'); }
  };

  const hypPanel = chat => {
    const el = h('div.dch'), n = { el, chatId: chat?.id, paint: () => el.replaceChildren(...kids(hypPanelBody(live(chat)))) };
    track('y', n); return el;
  };
  let scanBusy = '';
  const hypPanelBody = chat => {
    if (!chat?.id) return tip('대화방을 열면 쓸 수 있어요.');
    const bt = busyTip(); if (bt) return bt;
    const y = hyp(chat);
    if (!y || !y.on) return [tip('이 방 캐릭터에게 최면을 걸거나, 캐릭터가 나에게 걸게 해요. 명령은 채팅에서 해요.'),
      api.btn('이 방에서 켜기', { ic: 'eye', cls: 'primary', onclick: once(() => { hyp(chat, true).on = true; changed('y'); }) }), takeBtn(chat)];
    const ltm = cyc(chat)?.on ? null : ltmLine(chat);
    const ids = folks(chat, y);
    const set = fn => () => { fn(); changed('y'); };
    const mark = () => { y.pre = null; snapY(y, stamp(chat)); };   // 손으로 바꾸면 다시 뽑기용 직전 상태는 버린다
    const act = fn => once(() => { fn(); mark(); changed('y'); });   // 최면 상태가 바뀌는 단추
    const foot = [
      row('채팅마다 최면도 감소', '캐릭터 답장마다 저항만큼 줄고 0%면 풀려요', sw(y.decay, set(() => { y.decay = !y.decay; }), '채팅마다 최면도 감소')),
      row('혼자 있으면 풀림', '건 사람과 떨어지면 제정신 · 다시 만나면 바로 다시 걸려요', sw(!!y.alone, set(() => { y.alone = !y.alone; }), '혼자 있으면 풀림')),
      connPick(),
      h('div.dch-acts', api.btn('이 방에서 끄기', { onclick: once(() => { y.on = false; changed('y'); api.toast('최면을 껐어요 · 기록은 남아 있어요'); }) })),
    ];
    if (!ids.length) return [ltm, tip('이 방에 캐릭터가 있어야 걸 수 있어요.'), ...foot];
    const sel = ids.includes(y.sel) ? y.sel : ids[0], x = y.list.find(o => o.cid === sel);
    const by = x ? x.by : y.dir, r = by === 'me' ? resOf(y, sel) : null, p = x ? x.pct : startPct(y, sel, y.lv, by), nm = nameT(sel);
    const resBtn = by === 'me' ? h('button.dch-res' + (r ? '.r-' + r.r : ''), { type: 'button', disabled: !!scanBusy, onclick: () => scan(chat, sel) }, scanBusy === sel ? '스캔 중…' : r ? RES[r.r][0] : '🔍 저항 스캔') : null;
    return [
      ltm,
      ids.length > 1 ? h('div.dch-who', ids.map(id => h('button.dch-wav' + (id === sel ? '.on' : ''), { type: 'button', onclick: set(() => { y.sel = id; }) },
        av(cardOf(id), 'sm'), y.list.some(o => o.cid === id) ? h('em', 'ON') : null, h('span', nameT(id))))) : null,
      h('div.dch-hyp' + (x ? '.live' : ''),
        h('div.dch-spin', spiral(), h('i.dch-ht.a', '♡'), h('i.dch-ht.b', '♡'), h('div.dch-me', av(cardOf(sel), ''))),
        h('b.dch-hn', nm), manOf(sel) ? h('small.dch-dim', nameOf(cardOf(sel))) : null,
        x ? h('small.dch-dim', x.by === 'them' ? nm + ' → 나 · 걸리는 중' : '나 → ' + nm + ' · 거는 중')
          : h('div.dch-seg', h('button' + (by === 'me' ? '.on' : ''), { type: 'button', onclick: set(() => { y.dir = 'me'; }) }, '내가 걸기'), h('button' + (by === 'them' ? '.on' : ''), { type: 'button', onclick: set(() => { y.dir = 'them'; }) }, '나한테 걸기')),
        resBtn, r?.why ? h('small.dch-dim', r.why) : null),
      h('div.dch-card',
        h('div.dch-pct', h('span', x ? '최면도 · ' + LV[x.lv][0] : '최면도 예상'), h('b', p + '%')), gauge(p),
        x ? h('div.dch-seg', h('button', { type: 'button', onclick: () => { x.pct = Math.max(0, x.pct - 10); if (!x.pct) release(y, x, '풀림', chat); mark(); changed('y'); } }, '− 10'), h('button', { type: 'button', onclick: () => { x.pct = Math.min(100, x.pct + 10); mark(); changed('y'); } }, '+ 10'))
          : h('div.dch-seg', [1, 2, 3].map(l => h('button' + (y.lv === l ? '.on' : ''), { type: 'button', onclick: set(() => { y.lv = l; }) }, LV[l][0])))),
      x ? api.btn('딱! 강제 해제', { cls: 'dch-go', onclick: act(() => release(y, x, '강제 해제', chat)) })
        : api.btn(by === 'them' ? '최면 걸리기' : '최면 걸기', { ic: 'heart', cls: 'primary dch-go', onclick: act(() => {
          if (y.list.some(o => o.cid === sel)) return;
          y.list.push({ id: uid(), cid: sel, by, lv: y.lv, pct: startPct(y, sel, y.lv, by) });
          y.rel = y.rel.filter(o => o.cid !== sel); if (by === 'me') y.woke = y.woke.filter(o => o !== sel);
          api.toast(by === 'them' ? '🌀 ' + josa(nm, '가') + ' 나에게 최면을 걺' : '🌀 ' + nm + ' 최면 걸림');
        }) }),
      api.btn('암시 · 트리거 · 기억' + ((y.sug[sel] || []).length ? ' (' + y.sug[sel].length + ')' : ''), { ic: 'edit', cls: 'dch-go', onclick: () => sugWin(chat, sel) }),
      api.btn('👥 카드에 여러 명이면 나누기', { cls: 'dch-go', onclick: () => pplWin(chat, cardOf(sel)) }),
      tip(by === 'them' ? josa(nm, '가') + ' 채팅에서 명령해요.' : '명령은 채팅에서 하면 돼요.'),
      ...foot,
    ];
  };
  // 여러 명이 든 카드를 사람마다 나누기
  const pplWin = (chat, card) => {
    let v = (hyp(chat, true).ppl[card] || []).join(', ');
    openWin('y', chat, nameOf(card) + ' · 사람 나누기', () => [
      h('label.dch-df', h('small', '이름 (쉼표로 나눠요, 8명까지)'), h('input', { type: 'text', value: v, maxlength: '180', placeholder: '예: 지연, 민수', 'aria-label': '이름', oninput: e => { v = e.target.value; } })),
      tip('적은 사람마다 최면 · 암시 · 기억이 따로 돌아가요. 이야기에 나오는 이름 그대로 적어 주세요. 답장에 이름이 나온 사람만 최면도가 줄어요.'),
      tip('비우고 저장하면 다시 카드 전체가 한 대상이 돼요.'),
      api.btn('저장', { cls: 'primary dch-go', onclick: once(async () => {
        const y = hyp(chat, true), old = y.ppl[card] || [], now = namesOf(v), cut = old.filter(n => !now.includes(n)).map(n => card + '::' + n);
        if (cut.some(t => y.list.some(x => x.cid === t) || y.sug[t] || y.mem[t]) && !await api.confirm(cut.map(manOf).join(', ') + '의 최면과 암시도 지워져요. 괜찮아요?', '저장', true)) return;
        if (!old.length && now.length) moveY(y, card, [card + '::' + now[0]]);   // 카드 전체에 걸어 둔 건 첫 사람이 이어받는다
        for (const t of cut) moveY(y, t, []);
        if (now.length) y.ppl[card] = now; else delete y.ppl[card];
        snapY(y, stamp(chat)); changed('y'); M?.close();
      }) }),
    ]);
  };
  // 암시 · 트리거 · 깨어난 뒤 기억 창 (캐릭터마다 따로)
  const sugWin = (chat, cid) => {
    const f = { t: '', w: '' }, nm = nameT(cid); let see = false;
    const inp = (label, v, max, ph, on) => h('label.dch-df', h('small', label), h('input', { type: 'text', value: v, maxlength: String(max), placeholder: ph, 'aria-label': label, oninput: e => on(e.target.value) }));
    openWin('y', chat, nm + ' · 암시', () => {
      const y = hyp(chat, true), a = y.sug[cid] || [], x = y.list.find(o => o.cid === cid && o.by === 'me'), slip = x ? sugOf(y, x).slip : [];
      const add = once(() => {
        const t = f.t.trim(), w = f.w.trim();
        if (!t && !w) return api.toast('암시나 트리거 단어를 적어 주세요', 'err');
        if (w && w.length < 2) return api.toast('트리거 단어는 두 글자 이상이어야 해요', 'err');
        if (a.length >= SUG_MAX) return api.toast('암시는 ' + SUG_MAX + '개까지 걸 수 있어요', 'err');
        if (a.some(o => o.t === t && o.w === w)) return api.toast('이미 있는 암시예요', 'err');
        y.sug[cid] = a.concat([{ id: uid(), t, w, on: true }]); f.t = f.w = ''; changed('y');
      });
      return [
        h('div.dch-card', h('div.dch-sub', '🌀 암시 심기'),
          inp('암시', f.t, 120, '예: 내 이름을 부르지 못한다', v => { f.t = v; }), inp('트리거 단어 (선택)', f.w, 20, '예: 딸기', v => { f.w = v; }),
          tip('암시만 적으면 최면 중에 계속 들어요. 단어도 적으면 깨어 있어도 내가 그 말을 할 때 나와요. 단어만 적으면 그 말에 다시 최면에 빠져요.'),
          api.btn('심기', { cls: 'primary', onclick: add })),
        a.length ? a.map(o => h('div.dch-hr', h('div.dch-rt', h('b', o.t || '다시 최면에 빠짐'),
          h('small', !o.on ? '꺼짐' : o.w ? '🔔 "' + o.w + '"' : !x ? '최면 중에만 들어요' : slip.includes(o) ? '흔들리는 중' : '듣는 중')),
          sw(o.on, () => { o.on = !o.on; changed('y'); }, (o.t || o.w) + ' 켜기'),
          api.iconBtn('trash', '지우기', () => { y.sug[cid] = a.filter(q => q !== o); if (!y.sug[cid].length) delete y.sug[cid]; changed('y'); }))) : tip('아직 심은 암시가 없어요.'),
        h('div.dch-card', h('div.dch-sub', '💭 깨어난 뒤 기억'),
          h('div.dch-chips', [['', '안 정함'], ['ai', '🎲 AI가 정함']].concat(Object.keys(MEM).map(k => [k, MEM[k][0]])).map(m => chip(m[1], (y.mem[cid] || '') === m[0], () => { see = false; if (m[0]) y.mem[cid] = m[0]; else delete y.mem[cid]; changed('y'); }))),
          tip(!y.mem[cid] ? '깨어난 직후에만 성격대로 반응해요.' : y.mem[cid] === 'ai' ? '깨어나는 순간 AI가 성격과 있었던 일을 보고 기억과 반응을 정해요.' : '기억은 고른 대로, 반응은 깨어나는 순간 AI가 성격에 맞게 정해요.'),
          !y.woke.includes(cid) || !y.mem[cid] ? null : aftBusy.has(chat.id + '|' + cid) ? tip('정하는 중…') : [
            memOf(y, cid)?.how || (y.mem[cid] === 'ai' && memOf(y, cid)) ? (see ? tip('💭 ' + MEM[memOf(y, cid).m][0] + ' · ' + memOf(y, cid).how) : api.btn('정해진 반응 보기 (스포일러)', { onclick: () => { see = true; M?.paint(); } })) : tip('깨어나 있는데 반응이 아직 안 정해졌어요.'),
            h('div.dch-acts', api.btn('반응 다시 정하기', { onclick: once(() => { see = false; aftermath(chat, cid); M?.paint(); }) }),
              api.btn('그만 넣기', { onclick: () => { y.woke = y.woke.filter(o => o !== cid); y.pre = null; snapY(y, stamp(chat)); changed('y'); } }))]),
        tip('내가 건 최면에만 적용돼요.'),
      ];
    });
  };
  const scan = async (chat, cid) => {
    if (scanBusy) return;
    const name = nameT(cid), sh = sheetY(cid);
    const sys = 'This is not a roleplay reply. Judge how hard it would be to hypnotize ' + name + (manOf(cid) ? ' (one of the characters in the card "' + nameOf(cardOf(cid)) + '")' : '') + ', from their personality and willpower.\nAnswer in exactly two lines:\nline 1: LOW, MID or HIGH (their resistance)\nline 2: the reason in under 25 characters, in ' + (LANG[api.data.settings?.lang] || 'Korean') + '\nNo other text.';
    const y0 = hyp(chat);
    scanBusy = cid; paintKind('y');
    try {
      const s = String(await ask(sys, sh ? '## ' + name + '\n' + sh : name) || '').replace(/<[^>]*>/g, ''), m = s.match(/\b(LOW|MID|HIGH)\b/i);
      if (gone || (y0 && room(chat.id)?.y !== y0)) return;   // 스캔하는 동안 기록을 지웠으면 버린다
      if (!m) { api.toast('스캔 결과를 못 읽었어요. 다시 눌러 주세요', 'err'); return; }
      const why = s.slice(s.indexOf(m[0]) + m[0].length).split('\n').map(l => l.replace(/^[\s:：\-–·*]+|line\s*2\s*[:：]\s*/gi, '').trim()).filter(Boolean)[0] || '';
      const y = hyp(chat, true); y.res[cid] = { r: m[1].toLowerCase(), why: why.slice(0, 40) };
      api.toast('🔍 ' + name + ' · ' + RES[y.res[cid].r][0]);
    } catch (e) { if (!gone) api.toast('스캔하지 못했어요: ' + (e?.message || e) + ' · AI 연결을 확인해 주세요', 'err'); }
    finally { scanBusy = ''; if (!gone) changed('y'); }
  };

  // ════════════════════════ 장기기억 안내 (드림 월드) ════════════════════════
  // 이 방 장기기억이 드림 월드로 들어가고 있으면 알려 주고 바로 끌 수 있게 한다. 드림 월드가 없으면 안 보인다
  const ltmIsOn = chat => { try { return !!window.__dreamWorld?.ltm?.get?.(chat.id); } catch { return false; } };
  const ltmLine = chat => !ltmIsOn(chat) ? null : h('div.dch-warn', h('span', '이 방 장기기억이 월드에 들어가고 있어요'),
    api.btn('끄기', { onclick: once(() => {
      try { window.__dreamWorld.ltm.off(chat.id, false); api.toast('장기기억 넣기를 껐어요 · 이미 들어간 건 그대로예요'); }
      catch (e) { api.toast('끄지 못했어요: ' + (e?.message || e) + ' · 드림 월드에서 꺼 주세요', 'err'); }
      paintAll();
    }) }));

  // ════════════════════════ 분기한 방: 원래 방 기록 이어받기 ════════════════════════
  // 이 방에 없는 칸(주기 · 최면)을 원래 방이 갖고 있으면 [원래 방, 가져올 칸]
  const takeable = chat => {
    const pid = live(chat)?.parent?.id; if (!pid || pid === chat.id) return null;
    const p = chats().find(x => x.id === pid), r = room(chat.id); if (!p) return null;
    const parts = [['c', cycS({ id: pid })], ['y', hyp({ id: pid })]].filter(([k, v]) => v && !(r && r[k])).map(([k]) => k);
    return parts.length ? { p, parts } : null;
  };
  const roomName = c => c?.name || (c?.charIds || []).map(nameOf).join(', ') || '원래 방';
  // cut: 분기점까지만 (이 방에 있는 메시지 뒤에 적은 것은 되돌린다)
  const take = (chat, p, parts, cut) => {
    const ms = msgsOf(chat);
    if (cut && !ms) { api.toast('이 방을 연 채로 골라 주세요', 'err'); return false; }
    const S = new Set(['', ...(ms || []).map(m => String(m?.id || ''))]), r = room(chat.id, true), got = [];
    if (parts.includes('c') && !r.c) {
      const c = dup(cycS({ id: p.id }));
      if (cut) {
        for (let i = c.log.length - 1; i >= 0; i--) if (!S.has(c.log[i][0])) { setK(c, c.log[i][1], c.log[i][2]); c.log.splice(i, 1); }
        c.diary = c.diary.filter(e => !e.m || S.has(e.m));
      }
      r.c = c; got.push('주기'); changed('c');
    }
    if (parts.includes('y') && !r.y) {
      const y = dup(hyp({ id: p.id }));
      if (cut) {
        const hs = y.hist.filter(x => S.has(x[0]));
        if (!hs.length && y.hcut) api.toast('분기점 때 최면 상태가 너무 오래돼서 남아 있지 않아요. 최면은 빈 채로 시작해요', 'err');
        y.woke = hs.length ? hs[hs.length - 1][1].woke || [] : y.hist.length ? [] : y.woke;
        y.list = hs.length ? hs[hs.length - 1][1].list : y.hist.length ? [] : y.list; y.hist = hs;
      }
      y.rel = []; y.seen = []; y.pre = null;
      r.y = y; got.push('최면'); changed('y');
    }
    if (got.length) api.toast(roomName(p) + '에서 ' + got.join(' · ') + ' 기록을 가져왔어요');
    return true;
  };
  let askM = null;
  const askTake = chat => {
    const t = takeable(chat); if (!t) return;
    room(chat.id, true).b = 1; save();
    let pick = new Set(t.parts), cut = true, done = false;
    const body = h('div.dch.dch-win');
    const paint = () => body.replaceChildren(...kids([
      tip('「' + roomName(t.p) + '」에서 갈라진 방이에요. 원래 방의 기록을 이어서 쓸까요?'),
      t.parts.length > 1 ? h('div.dch-chips', t.parts.map(k => chip(k === 'c' ? '주기' : '최면', pick.has(k), () => { pick.has(k) ? pick.delete(k) : pick.add(k); paint(); }))) : null,
      h('div.dch-seg', h('button' + (cut ? '.on' : ''), { type: 'button', onclick: () => { cut = true; paint(); } }, '분기점까지'),
        h('button' + (cut ? '' : '.on'), { type: 'button', onclick: () => { cut = false; paint(); } }, '지금 그대로')),
      tip(cut ? '갈라진 자리 뒤에 적은 기록 · 일기 · 최면은 빼고 가져와요. 1.0.1 전에 적은 건 표시가 없어서 다 와요.'
        : '원래 방의 지금 기록을 전부 가져와요. 분기 뒤에 건 최면도 그대로 이어져요.'),
      tip('새로 시작하면 이 방은 빈 기록에서 시작해요. 나중에 서랍 칸에서 다시 가져올 수 있어요.'),
    ]));
    paint();
    askM?.close(); askM = api.modal({ title: '분기한 방', body, onClose: () => { askM = null; }, actions: [
      { label: '새로 시작' },
      { label: '가져오기', cls: 'primary', onclick: () => { if (done) return; if (!pick.size) { api.toast('가져올 칸을 골라 주세요', 'err'); return false; } done = take(live(chat), t.p, [...pick], cut); return done; } },
    ] });
  };
  const takeBtn = chat => takeable(chat) ? api.btn('원래 방 기록 가져오기', { onclick: once(() => askTake(chat)) }) : null;

  // ════════════════════════ 연결 ════════════════════════
  api.panel({ id: 'cycle', title: '주기', icon: 'moon', render: chat => cycPanel(chat) });
  api.panel({ id: 'hypno', title: '최면', icon: 'eye', render: chat => hypPanel(chat) });

  // 대화에 넣기: 끝(미리 채움 앞)에 system 한 줄씩
  api.on('prompt:ready', ({ messages, chat, type } = {}) => {
    if (!chat?.id || !Array.isArray(messages) || !D.rooms[chat.id]) return;
    const y = hyp(chat), pre = (type === 'regen' || type === 'continue') && y?.pre && y.pre[0] === stamp(chat) ? y.pre[1] : null;   // 같은 답장을 다시 뽑으면 그 답장 직전 상태로
    const add = [cycPrompt(chat), hypPrompt(chat, pre, type)].filter(Boolean);
    if (!add.length) return;
    let end = messages.length; while (end > 0 && messages[end - 1]?.prefill) end--;
    messages.splice(end, 0, ...add.map(content => ({ role: 'system', content, src: '주기 · 최면' })));
  });
  // 캐릭터 답장마다: 답한 캐릭터 몫의 방금 풀린 알림을 지우고, 그 캐릭터 최면도를 저항만큼 줄인다
  // 같은 메시지 다시 뽑기 · 이어 쓰기는 한 번만. 그 답장 직전 상태는 pre 에 둔다 (다시 뽑을 때 프롬프트에 쓴다)
  api.on('message:received', ({ msg, chat } = {}) => {
    if (!chat?.id || msg?.role !== 'assistant' || !msg.id) return;
    const y = hyp(chat); if (!y || !y.on || y.seen.includes(msg.id)) return;
    const hd = heard(chat), fell = hd && y.tm !== hd.id ? fallY(chat, y, y, hd) : [];   // 트리거를 들은 캐릭터는 이 답장부터 걸린다
    if (hd && Object.keys(y.sug).length && y.tm !== hd.id) { y.tm = hd.id; save(); }
    if (!y.list.length && !y.rel.length && !fell.length) return;
    const id = String(msg.id), txt = String(msg.swipes?.[msg.sw]?.text ?? '').toLowerCase(),
      mine = x => (!msg.charId || cardOf(x.cid) === msg.charId) && (!manOf(x.cid) || txt.includes(manOf(x.cid).toLowerCase()));   // 나눈 카드는 답장에 이름이 나온 사람만
    y.seen.push(id); if (y.seen.length > 30) y.seen = y.seen.slice(-30);
    y.pre = [id, stateY(y)];
    y.rel = y.rel.filter(o => !mine(o));
    if (y.decay) for (const x of y.list.filter(mine)) { x.pct = Math.max(0, x.pct - decOf(y, x)); if (!x.pct) release(y, x, '풀림', chat); }
    for (const x of fell) { y.list.push(x); y.rel = y.rel.filter(o => o.cid !== x.cid); y.woke = y.woke.filter(o => o !== x.cid); api.toast('🔔 트리거 · ' + nameT(x.cid) + ' 다시 최면에 빠짐'); }
    snapY(y, id);
    changed('y');
  });
  // 분기한 방을 처음 열면 한 번 묻는다 (앱의 다른 창과 겹치지 않게 조금 뒤에)
  let askT = 0;
  api.on('chat:open', chat => {
    ready.then(() => {
      if (gone) return; prune(); paintAll();
      clearTimeout(askT);
      if (!loaded || broken || !chat?.id) return;
      askT = setTimeout(() => { const cur = curChat(); if (!gone && cur?.id === chat.id && !room(chat.id)?.b) askTake(live(chat)); }, 400);
    });
  });

  api.style(`
.dch { display: flex; flex-direction: column; gap: 10px; color: var(--text); font-size: 14px; }
.dch-tip { margin: 0; color: var(--dim); font-size: 13px; line-height: 1.5; }
.dch-dim { color: var(--dim); font-size: 12.5px; }
.dch-acts, .dch-chips { display: flex; flex-wrap: wrap; gap: 8px; }
.dch-acts .btn { flex: 0 0 auto; }
.dch-date { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; font-weight: 600; } .dch-date small { color: var(--dim); font-weight: 400; font-size: 12px; }
.dch-hero { --ph: var(--dim); border-radius: 14px; padding: 12px 14px; background: color-mix(in srgb, var(--ph) 16%, var(--surface)); border-left: 4px solid var(--ph); }
.dch-hero > div { display: flex; flex-direction: column; gap: 2px; } .dch-hero b { font-size: 26px; line-height: 1.15; } .dch-hero small { color: var(--dim); font-size: 12.5px; } .dch-hero small:first-child { color: var(--text); font-weight: 600; }
.dch-hero.mini { padding: 8px 12px; } .dch-hero.mini > div { flex-direction: row; align-items: baseline; flex-wrap: wrap; gap: 2px 10px; } .dch-hero.mini b { font-size: 20px; }
.dch-dates { display: flex; flex-wrap: wrap; align-items: flex-end; gap: 8px; } .dch-df { flex: 1 1 130px; min-width: 0; display: flex; flex-direction: column; gap: 4px; } .dch-df small { color: var(--dim); font-size: 12px; }
.dch-df input { width: 100%; box-sizing: border-box; min-height: 44px; padding: 0 10px; border: 1px solid var(--line); border-radius: 10px; background: var(--surface); color: var(--text); font: inherit; font-size: 16px; }
.dch > .dch-df, .dch-card > .dch-df { flex: 0 0 auto; }
.dch-ta { width: 100%; box-sizing: border-box; padding: 10px; border: 1px solid var(--line); border-radius: 10px; background: var(--surface); color: var(--text); font: inherit; font-size: 16px; line-height: 1.5; resize: vertical; }
.dch-d .dch-mm { position: absolute; top: 2px; left: 5px; font-size: 10px; font-style: normal; } .dch-leg .l-n::before { content: '✎'; background: none; width: auto; height: auto; }
.dch-big1 { font-size: 20px; } .dch-hr { display: flex; align-items: center; gap: 6px; padding: 6px 0; border-bottom: 1px solid var(--line); }
.dch-cal { display: flex; flex-direction: column; gap: 8px; } .dch-mon { min-height: 40px; }
.dch-ym { display: inline-flex; gap: 8px; min-height: 40px; padding: 0 8px; border: 0; background: none; color: var(--text); font: inherit; cursor: pointer; align-items: center; } .dch-ym small { color: var(--accent); font-size: 12px; font-weight: 600; }
.dch-hero.ph-period { --ph: #e2557f; } .dch-hero.ph-period.om { --ph: #e0703a; } .dch-hero.ph-ovul, .dch-hero.ph-fertile { --ph: #3aa98a; } .dch-hero.ph-pms { --ph: #9a7be0; } .dch-hero.ph-late, .dch-hero.ph-due { --ph: #d39a1f; }
.dch-tag { display: inline-flex; align-items: center; height: 24px; padding: 0 10px; border-radius: 99px; font-size: 12px; font-weight: 600; background: var(--surface2); }
.dch-tag.t-f { background: color-mix(in srgb, #3aa98a 20%, var(--surface)); } .dch-tag.t-s { background: color-mix(in srgb, #e2557f 18%, var(--surface)); } .dch-tag.t-o { background: color-mix(in srgb, #9a7be0 20%, var(--surface)); }
.dch-card { display: flex; flex-direction: column; gap: 10px; padding: 12px; border-radius: 14px; background: var(--surface2); }
.dch-row { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; } .dch-rt { flex: 1 1 160px; min-width: 0; display: flex; flex-direction: column; gap: 2px; } .dch-rt small { color: var(--dim); font-size: 12px; line-height: 1.4; }
.dch-sub { font-size: 12.5px; font-weight: 700; color: var(--dim); margin-top: 2px; }
.dch-step { display: inline-flex; align-items: center; gap: 4px; flex: 0 0 auto; } .dch-step b { min-width: 44px; text-align: center; }
.dch-step button { width: 40px; height: 40px; border-radius: 10px; border: 1px solid var(--line); background: var(--surface); color: var(--text); font: inherit; font-size: 18px; cursor: pointer; }
.dch-chip { min-height: 40px; padding: 0 12px; border-radius: 99px; border: 1px solid var(--line); background: var(--surface); color: var(--text); font: inherit; font-size: 13px; cursor: pointer; }
.dch-chip.on { background: var(--accent); border-color: var(--accent); color: var(--on-accent); }
.dch-sw { flex: 0 0 auto; width: 48px; height: 40px; border: 0; background: none; padding: 0; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; }
.dch-sw i { position: relative; width: 42px; height: 24px; border-radius: 99px; background: var(--line); transition: background .15s; }
.dch-sw i::after { content: ''; position: absolute; top: 3px; left: 3px; width: 18px; height: 18px; border-radius: 50%; background: #fff; transition: transform .15s; box-shadow: 0 1px 2px rgba(0,0,0,.25); }
.dch-sw.on i { background: var(--accent); } .dch-sw.on i::after { transform: translateX(18px); }
.dch-mon { display: flex; align-items: center; justify-content: space-between; gap: 8px; } .dch-mon b { font-size: 15px; }
.dch-grid { display: grid; grid-template-columns: repeat(7, 1fr); row-gap: 4px; }
.dch-w { text-align: center; font-size: 11.5px; color: var(--dim); padding: 2px 0 4px; }
.dch-d { --bd: transparent; position: relative; height: 42px; border: 0; background: var(--bd); color: var(--text); font: inherit; font-size: 13px; padding: 0; cursor: pointer; display: flex; align-items: center; justify-content: center; }
.dch-d.empty { cursor: default; }
.dch-d.b-p { --bd: color-mix(in srgb, #e2557f 30%, transparent); } .dch-grid.om .dch-d.b-p { --bd: color-mix(in srgb, #e0703a 32%, transparent); }
.dch-d.b-f { --bd: color-mix(in srgb, #3aa98a 24%, transparent); } .dch-d.b-m { --bd: color-mix(in srgb, #9a7be0 24%, transparent); }
.dch-d.pred { background: repeating-linear-gradient(135deg, var(--bd) 0 5px, transparent 5px 9px); }
.dch-d.s { border-top-left-radius: 21px; border-bottom-left-radius: 21px; } .dch-d.e { border-top-right-radius: 21px; border-bottom-right-radius: 21px; }
.dch-d span { display: inline-flex; align-items: center; justify-content: center; width: 28px; height: 28px; border-radius: 50%; }
.dch-d.ovul span { outline: 2px solid #3aa98a; outline-offset: 3px; }
.dch-d.today span { background: var(--accent); color: var(--on-accent); font-weight: 700; }
.dch-d.future { color: var(--dim); }
.dch-d .dch-sx { position: absolute; top: 2px; right: 4px; font-size: 9px; font-style: normal; color: #e2557f; } .dch-d em { position: absolute; bottom: 0; right: 2px; font-size: 9px; font-style: normal; }
.dch-d .dch-dm { position: absolute; bottom: 4px; left: 50%; width: 4px; height: 4px; margin-left: -2px; border-radius: 50%; background: var(--text); }
.dch-leg { display: flex; flex-wrap: wrap; gap: 6px 12px; font-size: 12px; color: var(--dim); }
.dch-leg span::before { content: ''; display: inline-block; width: 10px; height: 10px; border-radius: 3px; margin-right: 4px; vertical-align: -1px; background: var(--line); }
.dch-leg .l-p::before { background: #e2557f; } .dch-leg.om .l-p::before { background: #e0703a; } .dch-leg .l-f::before { background: #3aa98a; } .dch-leg .l-o::before { background: none; border: 2px solid #3aa98a; border-radius: 50%; width: 6px; height: 6px; } .dch-leg .l-m::before { background: #9a7be0; }
.dch-leg .l-x::before { background: repeating-linear-gradient(135deg, var(--dim) 0 2px, transparent 2px 4px); } .dch-leg .l-d::before { width: 5px; height: 5px; border-radius: 50%; background: var(--text); } .dch-leg .l-h::before { content: '♥'; background: none; width: auto; height: auto; color: #e2557f; }
.dch-dayh { display: flex; align-items: center; gap: 6px; } .dch-dayh b { font-size: 15px; }
.dch-sline { margin: 0; font-weight: 600; }
.dch-bigs { display: flex; flex-wrap: wrap; gap: 8px; }
.dch-big { flex: 1 1 120px; min-height: 44px; border-radius: 12px; border: 1px solid var(--line); background: var(--surface); color: var(--text); font: inherit; font-weight: 600; cursor: pointer; padding: 0 12px; }
.dch-big.on { background: color-mix(in srgb, #e2557f 22%, var(--surface)); border-color: #e2557f; } .dch-big.end.on { background: color-mix(in srgb, #9a7be0 22%, var(--surface)); border-color: #9a7be0; } .dch-big.supp.on { background: color-mix(in srgb, #3aa98a 22%, var(--surface)); border-color: #3aa98a; }
.dch-who { display: flex; gap: 10px; overflow-x: auto; padding-bottom: 2px; }
.dch-wav { position: relative; flex: 0 0 auto; display: flex; flex-direction: column; align-items: center; gap: 4px; width: 62px; min-height: 64px; padding: 4px 0; border: 0; background: none; color: var(--dim); font: inherit; font-size: 12px; cursor: pointer; opacity: .6; }
.dch-wav span { max-width: 62px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } .dch-wav.on { opacity: 1; color: var(--text); font-weight: 600; } .dch-wav.on .avatar { box-shadow: 0 0 0 2px var(--accent); }
.dch-wav em { position: absolute; top: 2px; right: 6px; font-style: normal; font-size: 9.5px; font-weight: 800; padding: 1px 5px; border-radius: 99px; background: #c0408a; color: #fff; }
.dch-dh { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; } .dch-dh b { flex: 1 1 140px; min-width: 0; }
.dch-ent { display: flex; flex-direction: column; gap: 6px; padding: 12px; border-radius: 14px; border: 1px solid var(--line); background: var(--surface); }
.dch-em { display: flex; align-items: center; gap: 6px; min-width: 0; } .dch-em b { font-size: 13px; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } .dch-em span, .dch-em em { flex: 0 0 auto; } .dch-em span { color: var(--dim); font-size: 12px; } .dch-em .ibtn { margin-left: auto; }
.dch-em em { font-style: normal; font-size: 11.5px; font-weight: 700; padding: 2px 8px; border-radius: 99px; background: var(--surface2); }
.dch-em em.k-p { background: color-mix(in srgb, #e2557f 22%, var(--surface)); } .dch-em em.k-f { background: color-mix(in srgb, #3aa98a 22%, var(--surface)); } .dch-em em.k-i { background: color-mix(in srgb, #d39a1f 22%, var(--surface)); } .dch-em em.k-h { background: color-mix(in srgb, #e0703a 22%, var(--surface)); }
.dch-et { white-space: pre-wrap; line-height: 1.6; overflow-wrap: anywhere; }
.dch-hyp { display: flex; flex-direction: column; align-items: center; gap: 8px; text-align: center; }
.dch-spin { position: relative; width: 150px; height: 150px; }
.dch-spin svg { position: absolute; inset: 0; width: 100%; height: 100%; fill: none; stroke: #c0408a; stroke-width: 3; opacity: .55; }
.dch-hyp.live .dch-spin svg { opacity: .9; animation: dch-rot 6s linear infinite; }
@keyframes dch-rot { to { transform: rotate(360deg); } }
.dch-me { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); } .dch-me .avatar { width: 62px; height: 62px; border-radius: 50%; box-shadow: 0 0 0 3px var(--surface); }
.dch-ht { position: absolute; font-style: normal; color: #c0408a; font-size: 16px; } .dch-ht.a { top: 10px; right: 18px; } .dch-ht.b { bottom: 14px; left: 14px; }
.dch-hn { font-size: 17px; max-width: 100%; overflow-wrap: anywhere; }
.dch-warn { display: flex; align-items: center; gap: 8px; padding: 8px 10px; border-radius: 12px; font-size: 12.5px; background: color-mix(in srgb, #d39a1f 16%, var(--surface)); }
.dch-warn span { flex: 1 1 auto; min-width: 0; line-height: 1.4; } .dch-warn .btn { flex: 0 0 auto; }
.dch-dh b, .dch-rt b { overflow-wrap: anywhere; }
.dch-seg { display: flex; gap: 4px; padding: 3px; border-radius: 12px; background: var(--surface2); width: 100%; box-sizing: border-box; }
.dch-card .dch-seg { background: var(--surface); }
.dch-seg button { flex: 1 1 0; min-height: 40px; border: 0; border-radius: 9px; background: none; color: var(--dim); font: inherit; font-weight: 600; cursor: pointer; }
.dch-seg button.on { background: var(--accent); color: var(--on-accent); }
.dch-res { min-height: 40px; padding: 0 14px; border-radius: 99px; border: 1px solid var(--line); background: var(--surface); color: var(--text); font: inherit; font-size: 13px; font-weight: 600; cursor: pointer; }
.dch-res.r-low { border-color: #3aa98a; } .dch-res.r-mid { border-color: #d39a1f; } .dch-res.r-high { border-color: #e5484d; }
.dch-pct { display: flex; align-items: baseline; justify-content: space-between; } .dch-pct span { color: var(--dim); font-size: 12.5px; } .dch-pct b { font-size: 24px; }
.dch-gz { display: flex; gap: 4px; } .dch-gz i { flex: 1; height: 10px; border-radius: 3px; background: var(--line); } .dch-gz i.on { background: #c0408a; }
.dch .btn.dch-go { width: 100%; justify-content: center; min-height: 44px; }
.dch-res:disabled, .dch .btn:disabled { opacity: .5; cursor: default; }
@media (prefers-reduced-motion: reduce) { .dch-hyp.live .dch-spin svg { animation: none; } .dch-sw i, .dch-sw i::after { transition: none; } }
`);

  const onHide = () => { if (saveT) flush(); };
  const onVis = () => { if (document.visibilityState === 'hidden') onHide(); };
  window.addEventListener('pagehide', onHide);
  document.addEventListener('visibilitychange', onVis);
  return () => {
    onHide(); gone = true; clearTimeout(askT);
    window.removeEventListener('pagehide', onHide); document.removeEventListener('visibilitychange', onVis);
    M?.close(); M = null; askM?.close(); nodes.c.clear(); nodes.y.clear();
  };
}
