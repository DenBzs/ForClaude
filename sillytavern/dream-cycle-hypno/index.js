// 주기 · 최면 — 실리태번 확장. core.js(드림랜드판과 같은 알맹이)가 바라는 api 를 실리태번으로 이어 준다.
// 기록: 채팅마다 chatMetadata, 실제 주기는 extensionSettings 에 한 벌.
import { activate } from './core.js';

const KEY = 'dream_cycle_hypno';
const ctx = () => SillyTavern.getContext();
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const obj = v => !!v && typeof v === 'object' && !Array.isArray(v);
const settings = () => { const s = ctx().extensionSettings; if (!obj(s[KEY])) s[KEY] = {}; return s[KEY]; };
const chatId = () => { const c = ctx(); return (c.groupId || c.characterId !== undefined) && c.getCurrentChatId() ? String(c.getCurrentChatId()) : ''; };

// ───────── 화면 조각 ─────────
const h = (sel, ...rest) => {
    const [tag, ...cls] = sel.split('.');
    const el = document.createElement(tag);
    if (cls.length) el.className = cls.join(' ');
    for (const x of rest.flat(Infinity)) {
        if (x == null || x === false) continue;
        if (x instanceof Node) el.append(x);
        else if (typeof x !== 'object') el.append(String(x));
        else for (const [k, v] of Object.entries(x)) {
            if (v == null || v === false) continue;
            if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
            else el.setAttribute(k, v === true ? '' : String(v));
        }
    }
    return el;
};
const ICON = { moon: 'moon', plus: 'plus', feather: 'feather', sliders: 'sliders', edit: 'pen', eye: 'eye', heart: 'heart', left: 'chevron-left', right: 'chevron-right', trash: 'trash-can' };
const icon = n => ICON[n] ? h('i.fa-solid.fa-' + ICON[n], { 'aria-hidden': 'true' }) : null;

// 실리태번 팝업에 담는다 (겹쳐 열려도 위에 뜨고, 알림도 가려지지 않는다)
const popup = ({ title, body, onClose, actions = [] }) => {
    const { Popup, POPUP_TYPE, POPUP_RESULT } = ctx();
    let p = null;
    const close = () => p.complete(POPUP_RESULT.CANCELLED);
    const box = h('div.dch-st', h('h3', { tabindex: '-1', autofocus: true }, title), body, actions.length ? h('div.dch-st-foot', actions.map(a =>
        h('button.btn' + (a.cls ? '.' + a.cls : ''), { type: 'button', onclick: () => { if (a.onclick?.() !== false) close(); } }, a.label))) : null);
    p = new Popup(box, POPUP_TYPE.DISPLAY, '', { allowVerticalScrolling: true, onClose: () => { open--; onClose?.(); if (!open && saveT) saveChatSoon(); } });
    open++; p.show();
    return { close };
};

// ───────── 지금 채팅 ─────────
const charById = id => ctx().characters.find(c => c?.avatar === id);
const memberIds = () => {
    const c = ctx();
    if (c.groupId) return [...(c.groups.find(g => g.id === c.groupId)?.members || [])];
    return c.characters[c.characterId] ? [c.characters[c.characterId].avatar] : [];
};
const charIdOf = m => { const c = ctx(); return c.groupId ? m.original_avatar || c.characters.find(x => x?.name === m.name)?.avatar || '' : c.characters[c.characterId]?.avatar || ''; };
// 실리태번 메시지에는 번호가 없어서 하나씩 붙인다. 메시지와 함께 저장되고 분기해도 따라간다
const idOf = m => (m.dch_id ||= uid());
const view = m => ({
    id: idOf(m), role: m.is_user ? 'user' : m.is_system ? 'system' : 'assistant', charId: m.is_user ? '' : charIdOf(m),
    name: m.name, hidden: !!m.is_system, sw: 0, swipes: [{ text: String(m.mes ?? '') }],
});
// 카드 글의 {{char}} · {{user}} 를 풀어서 준다
const charView = c => {
    if (!c) return null;
    const f = s => String(s || '').replace(/\{\{char\}\}|<BOT>/gi, () => c.name).replace(/\{\{user\}\}|<USER>/gi, () => ctx().name1);
    return { id: c.avatar, name: c.name, description: f(c.data?.description ?? c.description), personality: f(c.data?.personality ?? c.personality) };
};

// ───────── 기록 ─────────
// D 는 core 가 붙들고 쓰는 객체. 지금 채팅 몫만 담고, 채팅이 바뀌면 rooms 를 갈아 끼운다
const D = { rooms: {} };
let cur = '', parent = null, clock = null, meSaved = '', saveT = 0, open = 0;   // open: 떠 있는 우리 창 수
// 실리태번은 채팅을 옮길 때 저장하지 않는다. 창이 떠 있는 동안만 모아서 저장하고(채팅 파일을 통째로 쓴다), 그 밖에는 바로 저장한다
const saveChatSoon = () => {
    clearTimeout(saveT); const id = cur;
    saveT = setTimeout(() => { saveT = 0; if (id && id === chatId()) ctx().saveMetadata(); }, open ? 1000 : 0);
};
// 다른 캐릭터 파일 이름으로 바뀌었으면 기록 속 이름표도 바꾼다 ("파일" · "파일::이름")
const reId = (o, from, to) => JSON.parse(JSON.stringify(o).split(JSON.stringify(from).slice(0, -1)).join(JSON.stringify(to).slice(0, -1)));
const loadChat = () => {
    cur = chatId(); parent = null; clock = null; D.rooms = {};
    if (!cur) return;
    const md = ctx().chatMetadata, solo = ctx().groupId ? '' : memberIds()[0] || '';
    if (!obj(md[KEY])) return;
    if (solo && md[KEY].char && md[KEY].char !== solo) md[KEY] = reId(md[KEY], md[KEY].char, solo);
    const s = md[KEY];
    // 분기 · 체크포인트는 원래 채팅의 기록까지 통째로 베껴 온다. 그건 원래 방 몫으로 두고 이 방은 비워서, core 가 이어받을지 묻게 한다
    if (s.owner && s.owner !== cur && md.main_chat === s.owner && obj(s.room)) md[KEY] = { owner: cur, char: s.char, parent: { id: s.owner, room: s.room }, clock: s.clock };
    const now = md[KEY];
    now.owner = cur;   // 채팅 이름을 바꾼 경우
    if (solo) now.char = solo;
    if (obj(now.room)) D.rooms[cur] = now.room;
    if (obj(now.parent) && obj(now.parent.room)) { parent = now.parent; D.rooms[parent.id] = parent.room; }
    if (typeof now.clock === 'number') clock = now.clock;
};
const saveChatPart = () => {
    if (!cur || cur !== chatId()) return;
    const md = ctx().chatMetadata, s = obj(md[KEY]) ? md[KEY] : (md[KEY] = {});
    s.owner = cur; if (!ctx().groupId) s.char = memberIds()[0];
    if (D.rooms[cur]) s.room = D.rooms[cur]; else delete s.room;
    // 원래 방 기록은 양쪽 다 이어받고 나면 필요 없다
    if (parent && ['c', 'y'].every(k => !parent.room[k] || s.room?.[k])) { delete s.parent; }
    if (clock == null) delete s.clock; else s.clock = clock;
    saveChatSoon();
};
const saveMe = () => {
    const n = JSON.stringify(D.me ?? null); if (n === meSaved) return;
    meSaved = n;
    if (D.me) settings().me = D.me; else delete settings().me;
    ctx().saveSettingsDebounced();
};

// ───────── 다시 뽑기 ─────────
// 실리태번은 다시 뽑을 때 답장을 지우고 새로 만든다. 지워진 답장을 기억했다가 새 답장에 같은 번호를 물려준다 (최면도가 두 번 줄지 않게)
let shadow = [], gone = [];
const syncShadow = () => { shadow = ctx().chat.map(m => ({ v: view(m), user: !!m.is_user })); };
const onDeleted = () => {
    const now = new Set(ctx().chat.map(m => m.dch_id)), cut = shadow.filter(x => !now.has(x.v.id));
    if (cut.some(x => x.user)) gone = [];
    else gone = cut.filter(x => x.v.role === 'assistant').map(x => x.v).concat(gone);
    syncShadow();
};

// ───────── AI ─────────
const quick = async (sys, usr) => {
    const c = ctx(), id = settings().profile;
    if (!id) return await c.generateRaw({ systemPrompt: sys, prompt: usr, trimNames: false });
    const r = await c.ConnectionManagerRequestService.sendRequest(id, [{ role: 'system', content: sys }, { role: 'user', content: usr }], 2000);
    return typeof r === 'string' ? r : r?.content || '';
};

// ───────── core 에 주는 api ─────────
const handlers = {}, panels = {};
const emit = (name, arg) => { for (const f of handlers[name] || []) { try { f(arg); } catch (e) { console.error('[주기 · 최면]', name, e); } } };
const chatObj = () => cur ? {
    id: cur, name: cur, charIds: memberIds(), ...(parent ? { parent: { id: parent.id } } : {}),
    ...(clock != null ? { clock: { mode: 'story', at: clock, flow: 'stop' } } : {}),
} : null;
let ghost = null;   // 다시 뽑는 동안 잠깐 되살려 보여 주는 지워진 답장
const api = {
    h,
    panel: o => { panels[o.id] = o; },
    style: css => document.head.append(h('style', css)),
    toast: (m, kind) => { toastr[kind === 'err' ? 'error' : 'info'](m, '', { escapeHtml: true }); },
    confirm: async (m, ok) => { const { Popup, POPUP_RESULT } = ctx(); return await Popup.show.confirm(null, h('div', m).outerHTML, { okButton: ok, cancelButton: '취소' }) === POPUP_RESULT.AFFIRMATIVE; },
    modal: popup,
    btn: (label, o = {}) => h('button.btn' + (o.cls ? '.' + o.cls.split(' ').join('.') : ''), { type: 'button', onclick: o.onclick }, icon(o.ic), label),
    iconBtn: (ic, label, fn) => h('button.ibtn', { type: 'button', 'aria-label': label, title: label, onclick: fn }, icon(ic)),
    avatar: (c, cls) => h('span.avatar' + (cls ? '.' + cls : ''), c.id ? h('img', { src: ctx().getThumbnailUrl('avatar', c.id), alt: '' }) : null),
    store: { get: async () => D, set: async () => { saveChatPart(); saveMe(); } },
    data: {
        get chats() { const c = chatObj(); return c ? [c, ...(parent ? [{ id: parent.id, name: parent.id, charIds: c.charIds }] : [])] : []; },
        chars: [], settings: { lang: 'ko' },
        get: (t, id) => t === 'chars' ? charView(charById(id)) : null,
        persona: () => ({ name: ctx().name1 }),
    },
    chat: { current: () => { const c = chatObj(); return c ? { chat: c, msgs: ctx().chat.map(view).concat(ghost ? [ghost] : []) } : null; } },
    ai: { quick },
    on: (name, f) => { (handlers[name] ||= []).push(f); },
};

// ───────── 창 ─────────
let win = null;
const openPanel = id => {
    win?.close();
    const body = h('div'), chat = chatObj(), pane = panels[id].render(chat);
    if (id === 'cycle' && chat) {
        // 실리태번에는 이야기 시계가 없어서 스토리 모드의 오늘을 직접 정한다
        const bar = h('div'), setClock = ms => { clock = ms; saveChatPart(); paint(); emit('chat:open', chatObj()); };
        const paint = () => {
            const r = D.rooms[cur]; if (!r?.c?.on || r.m === 'me') { bar.replaceChildren(); return; }
            const d = new Date(clock ?? Date.now()), p = n => String(n).padStart(2, '0');
            bar.replaceChildren(h('div.dch-st-clock', h('span', '이야기 속 오늘'),
                h('input', { type: 'date', 'aria-label': '이야기 속 오늘', value: d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()), onchange: e => { const [y, m, n] = e.target.value.split('-').map(Number); if (y) setClock(new Date(y, m - 1, n, 12).getTime()); } }),
                h('button.btn', { type: 'button', onclick: () => { const x = new Date(clock ?? Date.now()); x.setHours(12, 0, 0, 0); x.setDate(x.getDate() + 1); setClock(x.getTime()); } }, '다음 날'),
                clock != null ? h('button.btn', { type: 'button', onclick: () => setClock(null) }, '현실 날짜로') : null));
        };
        body.append(bar); paint();
        const mo = new MutationObserver(paint); mo.observe(pane, { childList: true });
        body.stop = () => mo.disconnect();
    }
    body.append(pane);
    const me = win = popup({ title: panels[id].title, body, onClose: () => { body.stop?.(); if (win === me) win = null; } });   // 앞 창이 늦게 닫혀도 새 창을 잊지 않게
};

const addUi = () => {
    for (const [id, ic] of [['cycle', 'moon'], ['hypno', 'eye']]) {
        document.getElementById('extensionsMenu')?.append(h('div.list-group-item.flex-container.flexGap5.interactable', { id: 'dch_menu_' + id, tabindex: '0', onclick: () => openPanel(id) },
            h('div.fa-solid.fa-' + ic + '.extensionsMenuExtensionButton'), h('span', panels[id].title)));
    }
    const sel = h('select.text_pole', { id: 'dch_profile', onchange: e => { settings().profile = e.target.value; ctx().saveSettingsDebounced(); } });
    const fill = () => {
        const list = ctx().extensionSettings.connectionManager?.profiles || [], now = settings().profile || '';
        sel.replaceChildren(h('option', { value: '' }, '지금 쓰는 연결'), ...list.map(p => h('option', { value: p.id }, p.name)));
        if (now && !list.some(p => p.id === now)) sel.append(h('option', { value: now }, '없어진 프로필'));
        sel.value = now;
    };
    fill(); sel.addEventListener('pointerdown', fill); sel.addEventListener('focus', fill);
    document.getElementById('extensions_settings2')?.append(h('div.extension_settings', { id: 'dch_settings' }, h('div.inline-drawer',
        h('div.inline-drawer-toggle.inline-drawer-header', h('b', '주기 · 최면'), h('div.inline-drawer-icon.fa-solid.fa-circle-chevron-down.down')),
        h('div.inline-drawer-content', h('div.dch-st-set',
            h('div.flex-container', ['cycle', 'hypno'].map(id => h('div.menu_button', { onclick: () => openPanel(id) }, panels[id].title + ' 열기'))),
            h('label', { for: 'dch_profile' }, '일기 · 저항 스캔 · 깨어난 뒤 반응에 쓸 AI'), sel,
            h('small', '연결 프로필을 고르면 채팅과 다른 모델을 쓸 수 있어요.'))))));
};

// ───────── 대화에 넣기 ─────────
globalThis.dreamCycleHypnoInterceptor = async (_chat, _size, _abort, type) => {
    const c = ctx(); let text = '';
    if (type !== 'quiet' && cur && cur === chatId()) {
        syncShadow();
        const re = type === 'regenerate' || (gone.length > 0 && type !== 'swipe' && type !== 'continue');
        ghost = re && gone.length === 1 ? gone[0] : null;
        const messages = [];
        emit('prompt:ready', { messages, chat: chatObj(), type: type === 'swipe' || ghost ? 'regen' : type });
        ghost = null;
        text = messages.map(m => m.content).join('\n\n');
    }
    c.setExtensionPrompt(KEY, text, 1, 0, false, 0);   // 채팅 맨 끝에 system 으로
};

const init = () => {
    const { eventSource, event_types: ev } = ctx();
    if (obj(settings().me)) D.me = settings().me;
    meSaved = JSON.stringify(D.me ?? null);
    loadChat(); syncShadow();
    activate(api);
    addUi();
    eventSource.on(ev.CHAT_CHANGED, () => {
        const was = cur; loadChat(); gone = []; syncShadow();
        if (was !== cur) win?.close();
        ctx().setExtensionPrompt(KEY, '', 1, 0, false, 0);
        emit('chat:open', chatObj());
    });
    eventSource.on(ev.CHARACTER_RENAMED_IN_PAST_CHAT, (msgs, from, to) => { const md = msgs.find(m => m.chat_metadata)?.chat_metadata; if (obj(md?.[KEY])) md[KEY] = reId(md[KEY], from, to); });
    eventSource.on(ev.MESSAGE_SENT, () => { gone = []; syncShadow(); });
    eventSource.on(ev.MESSAGE_DELETED, onDeleted);
    eventSource.on(ev.MESSAGE_RECEIVED, (i, type) => {
        const m = ctx().chat[i]; if (!m || m.is_user || m.is_system || type === 'first_message' || type === 'extension') return;   // extension: 그림 생성처럼 확장이 넣은 메시지
        const k = gone.findIndex(g => g.charId === charIdOf(m));
        if (k >= 0 && !m.dch_id) m.dch_id = gone.splice(k, 1)[0].id;
        const msg = view(m); syncShadow();
        emit('message:received', { msg, chat: chatObj() });
    });
};
ctx().eventSource.on(ctx().event_types.APP_READY, init);
