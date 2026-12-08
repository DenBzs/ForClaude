// link-reader — 링크 같이 보기 (드림랜드 확장)
// 유튜브 · 쇼츠 · 웹페이지 링크를 보내면 Gemini(Vertex)가 대신 보고 200~800자 메모를 남기고, 캐릭터는 그 메모를 보고 반응한다.
// 드림랜드 서버(start.bat / start.sh)로 켰을 때만 동작한다 — 페이지는 서버의 /api/proxy 로 가져온다.
export const manifest = {
  id: 'link-reader', name: '링크 같이 보기', version: '1.0.0', author: '나',
  description: '유튜브 · 쇼츠 · 웹페이지 링크를 보내면 캐릭터가 실제로 보고 반응합니다. 캐릭터가 추천한 영상·노래는 진짜 유튜브 링크로 바꿔 줍니다. (서버로 실행할 때만)',
};

const DEF = {
  connId: '',              // 쓸 Vertex 연결 ('' = 첫 번째 Vertex 연결, 'own' = 아래 직접 입력 키)
  ownKey: '', ownProject: '', ownRegion: 'global',
  model: 'gemini-3.5-flash',
  min: 200, max: 800,      // 요약 글자 수
  keep: 3,                 // 요약 전체를 계속 붙여 둘 최근 링크 수 (그보다 오래된 것은 한 줄)
  fullMin: 10,             // 이 길이(분) 이하는 영상 전체를 본다
  clips: 3, clipMin: 2,    // 더 길면 하이라이트 구간 수 × 구간 길이(분)
  pageChars: 4000,         // 웹페이지 본문을 Gemini 에 보낼 최대 글자 수
  rec: true,               // 캐릭터 추천 → 실제 유튜브 링크
  opener: 'tab',           // 링크 여는 방법 (폰): tab 기본 브라우저 · ask 매번 고르기 · 앱 이름
};
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
const URL_RE = /https?:\/\/[\w\-.~:/?#[\]@!$&'()*+,;=%]+/g;
const REC_RE = /\[추천\s*[:：]\s*([^\]\n]{1,80})\]/g;
const SEC_RE = /@@dl:[^@]+@@/;
const MAX_CACHE = 200;

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clock = sec => { sec = Math.max(0, Math.round(sec)); const hh = Math.floor(sec / 3600), mm = Math.floor(sec / 60) % 60, ss = sec % 60; return (hh ? hh + ':' + String(mm).padStart(2, '0') : mm) + ':' + String(ss).padStart(2, '0'); };
const urlsIn = text => [...new Set((String(text || '').match(URL_RE) || []).map(u => u.replace(/[.,!?;:'")\]]+$/, '')))];
export function ytId(u) {
  try {
    const x = new URL(u), host = x.hostname.replace(/^(www|m|music)\./, '');
    if (host === 'youtu.be') return x.pathname.slice(1, 12) || null;
    if (host !== 'youtube.com' && host !== 'youtube-nocookie.com') return null;
    if (x.searchParams.get('v')) return x.searchParams.get('v').slice(0, 11);
    const m = x.pathname.match(/^\/(shorts|live|embed|v)\/([\w-]{11})/); return m ? m[2] : null;
  } catch { return null; }
}
const keyOf = u => { const id = ytId(u); return id ? 'yt:' + id : 'web:' + u; };

// ── 링크 여는 방법 (폰 전용 — PC 는 기본 브라우저) ──
export const platformOf = (ua = navigator.userAgent, touch = navigator.maxTouchPoints || 0) =>
  /Android/i.test(ua) ? 'android' : /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && touch > 1) ? 'ios' : 'pc';
export const OPENERS = {   // [id, 이름, 안드로이드 패키지]
  android: [['yt', '유튜브 앱', 'com.google.android.youtube'], ['chrome', '크롬', 'com.android.chrome'], ['samsung', '삼성 인터넷', 'com.sec.android.app.sbrowser'], ['whale', '네이버 웨일', 'com.naver.whale'], ['firefox', '파이어폭스', 'org.mozilla.firefox'], ['edge', '엣지', 'com.microsoft.emmx']],
  ios: [['yt', '유튜브 앱'], ['chrome', '크롬'], ['edge', '엣지'], ['firefox', '파이어폭스']],
  pc: [],
};
/** 고른 앱으로 여는 주소. null = 기본 브라우저로 (유튜브 앱인데 유튜브 링크가 아닐 때 등) */
export function openUrl(plat, how, url) {
  let u; try { u = new URL(url); } catch { return null; }
  if (!/^https?:$/.test(u.protocol)) return null;
  const id = ytId(url);
  if (how === 'yt' && !id) return null;
  if (plat === 'android') {
    const app = OPENERS.android.find(o => o[0] === how); if (!app) return null;
    const target = how === 'yt' ? new URL('https://www.youtube.com/watch?v=' + id) : u;
    // 앱이 없으면 S.browser_fallback_url 로 기본 브라우저에서 열린다
    return `intent://${target.host}${target.pathname}${target.search}#Intent;scheme=${target.protocol.slice(0, -1)};package=${app[2]};S.browser_fallback_url=${encodeURIComponent(url)};end`;
  }
  if (plat === 'ios') {
    if (how === 'yt') return 'youtube://www.youtube.com/watch?v=' + id;
    if (how === 'chrome') return url.replace(/^http(s?):/, (_, x) => 'googlechrome' + x + ':');
    if (how === 'edge') return 'microsoft-edge-' + url;
    if (how === 'firefox') return 'firefox://open-url?url=' + encodeURIComponent(url);
  }
  return null;
}

// "var ytInitialPlayerResponse = {...};" 같은 큰 JSON 을 괄호 짝을 맞춰 떼어 낸다
export function grabJson(html, name) {
  const at = html.indexOf(name); if (at < 0) return null;
  const start = html.indexOf('{', at); if (start < 0) return null;
  let depth = 0, str = false, q = '';
  for (let i = start; i < html.length; i++) {
    const c = html[i];
    if (str) { if (c === '\\') i++; else if (c === q) str = false; continue; }
    if (c === '"' || c === "'") { str = true; q = c; continue; }
    if (c === '{') depth++;
    else if (c === '}' && --depth === 0) { try { return JSON.parse(html.slice(start, i + 1)); } catch { return null; } }
  }
  return null;
}
// "가장 많이 다시 본 구간" 그래프 → [{ s, d, v }] (초 · 초 · 0~1)
export function parseHeat(html) {
  const out = [];
  for (const m of html.matchAll(/\{[^{}]*?(?:intensityScoreNormalized|heatMarkerIntensityScoreNormalized)[^{}]*\}/g)) {
    const o = m[0], num = re => +((o.match(re) || [])[1] || NaN);
    const s = num(/"(?:startMillis|timeRangeStartMillis)"\s*:\s*"?(\d+)/), d = num(/"(?:durationMillis|markerDurationMillis)"\s*:\s*"?(\d+)/), v = num(/IntensityScoreNormalized"\s*:\s*"?([\d.]+)/i) || num(/intensityScoreNormalized"\s*:\s*"?([\d.]+)/);
    if (Number.isFinite(s) && Number.isFinite(v)) out.push({ s: s / 1000, d: (Number.isFinite(d) ? d : 0) / 1000, v });
  }
  const seen = new Set(); return out.filter(x => !seen.has(x.s) && seen.add(x.s)).sort((a, b) => a.s - b.s);
}
// 설명란의 타임스탬프(챕터) → [초]
export function parseChapters(desc, len) {
  const out = [];
  for (const m of String(desc || '').matchAll(/(?:^|\s)((?:\d{1,2}:)?\d{1,2}:\d{2})(?=\s)/gm)) {
    const p = m[1].split(':').map(Number), s = p.reduce((a, b) => a * 60 + b, 0);
    if (s < len && !out.includes(s)) out.push(s);
  }
  return out.length >= 2 ? out.sort((a, b) => a - b) : [];
}
/** 볼 구간 [[시작, 끝], ...] (초). null = 전체 */
export function pickClips(len, heat, chapters, cfg) {
  if (!len || len <= cfg.fullMin * 60) return null;
  const n = Math.max(1, cfg.clips | 0), L = Math.max(30, cfg.clipMin * 60);
  const clip = c => { const s = Math.max(0, Math.min(len - L, c - L / 2)); return [Math.round(s), Math.round(Math.min(len, s + L))]; };
  let clips = [];
  if (heat.length >= 5) {
    for (const m of [...heat].sort((a, b) => b.v - a.v)) {
      const c = m.s + m.d / 2; if (c < 15) continue;   // 맨 앞 몇 초는 누구나 보니 높게 나온다
      if (clips.every(x => Math.abs((x[0] + x[1]) / 2 - c) >= L)) clips.push(clip(c));
      if (clips.length >= n) break;
    }
  }
  if (!clips.length && chapters.length) {
    const step = chapters.length / n;
    for (let i = 0; i < n && i < chapters.length; i++) { const s = chapters[Math.floor(i * step)]; clips.push([s, Math.min(len, s + L)]); }
  }
  if (!clips.length) clips = [[0, Math.min(len, n * L)]];   // 아무 단서가 없으면 앞부분
  return clips.sort((a, b) => a[0] - b[0]);
}

export function activate(api) {
  const { h } = api;
  let cfg = { ...DEF }, cache = {}, recs = {};
  const jobs = new Map(), recJobs = new Set(), tokens = {};
  const ready = Promise.all([
    api.store.get('cfg', {}).then(v => { cfg = { ...DEF, ...(v || {}) }; }),
    api.store.get('cache', {}).then(v => { cache = v || {}; }),
    api.store.get('recs', {}).then(v => { recs = v || {}; }),
  ]);
  // 확장이 켜지기 전에 그려진 메시지에도 카드가 보이게 (새로고침 직후)
  ready.then(() => setTimeout(() => api.chat.redraw(), 0));
  const saveCache = () => {
    const keys = Object.keys(cache); if (keys.length > MAX_CACHE) keys.sort((a, b) => (cache[a].at || 0) - (cache[b].at || 0)).slice(0, keys.length - MAX_CACHE).forEach(k => delete cache[k]);
    return api.store.set('cache', cache);
  };
  const entry = u => cache[keyOf(u)];

  // ── 드림랜드 서버를 거쳐 가져오기 ──
  async function proxy(url, { method = 'GET', headers = {}, body } = {}) {
    const r = await fetch('/api/proxy', { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-dreamland': '1' }, body: JSON.stringify({ url, method, headers, body }) });
    if (r.status === 404 && !(r.headers.get('content-type') || '').includes(method === 'GET' ? 'html' : 'json')) {
      const t = await r.clone().text().catch(() => '');
      if (/unknown api|no server|<!doctype/i.test(t)) throw new Error('드림랜드 서버(start.bat)로 실행했을 때만 링크를 열 수 있어요');
    }
    return r;
  }
  const page = async (url, extra = {}) => proxy(url, { headers: { 'User-Agent': UA, 'Accept-Language': 'ko-KR,ko;q=0.9,en;q=0.8', ...extra } });

  // ── Vertex ──
  const vertexConns = () => (api.data.conns || []).filter(c => /vertex/i.test(String(c.provider || '')));
  function pickConn() {
    if (cfg.connId === 'own') return cfg.ownKey.trim() ? { id: 'link-reader-own', provider: 'vertexai', apiKey: cfg.ownKey.trim(), project: cfg.ownProject, region: cfg.ownRegion, baseUrl: '' } : null;
    const list = vertexConns(); return list.find(c => c.id === cfg.connId) || list[0] || null;
  }
  async function saToken(body, cacheKey) {
    const hit = tokens[cacheKey]; if (hit && hit.exp > Date.now() + 60000) return hit.token;
    const r = await fetch('/api/vertex-token', { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-dreamland': '1' }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({})); if (!r.ok || !j.access_token) throw new Error(j.error || '구글 인증 실패');
    tokens[cacheKey] = { token: j.access_token, exp: Date.now() + (j.expires_in || 3600) * 1000 }; return j.access_token;
  }
  // 드림랜드 engine.ts 의 vertexTarget 과 같은 규칙으로 주소 · 인증을 만든다 (키가 서버 보관함에 있으면 서버가 채운다)
  async function vertexTarget(conn, model) {
    const relay = String(conn.baseUrl || '').split(/[\s,]+/).map(s => s.trim().replace(/\/+$/, '')).find(Boolean) || '';
    const region = String(conn.region || 'global').trim(), tail = `publishers/google/models/${model}:generateContent`;
    if (!String(conn.serviceAccount || '').trim()) {
      const key = String(conn.apiKey || '').trim(), project = String(conn.project || '').trim();
      if (!key) throw new Error('Vertex 연결에 키가 없어요');
      const bearer = key.startsWith('ya29.') || /^[\w-]+\.[\w-]+\.[\w-]+$/.test(key);
      const host = relay || (project && region !== 'global' ? `https://${region}-aiplatform.googleapis.com` : 'https://aiplatform.googleapis.com');
      return { url: `${host}/v1/${project ? `projects/${project}/locations/${region}/` : ''}${tail}`, headers: bearer ? { Authorization: 'Bearer ' + key } : { 'x-goog-api-key': key } };
    }
    let project = String(conn.project || '').trim(), token;
    if (SEC_RE.test(conn.serviceAccount)) { project ||= String(conn.saProject || ''); token = await saToken({ ref: conn.id }, 'ref:' + conn.id); }
    else { const sa = JSON.parse(conn.serviceAccount); project ||= sa.project_id || ''; token = await saToken({ serviceAccount: sa }, sa.client_email); }
    if (!project) throw new Error('Vertex 연결에 프로젝트 ID가 없어요');
    const host = relay || (region === 'global' ? 'https://aiplatform.googleapis.com' : `https://${region}-aiplatform.googleapis.com`);
    return { url: `${host}/v1/projects/${project}/locations/${region}/${tail}`, headers: { Authorization: 'Bearer ' + token } };
  }
  async function gemini(parts, { video = false } = {}) {
    const conn = pickConn(); if (!conn) throw new Error('링크 같이 보기 패널에서 Vertex 연결을 골라 주세요');
    const { url, headers } = await vertexTarget(conn, String(cfg.model || 'gemini-3.5-flash').trim());
    const call = async think => {
      const gc = { temperature: 0.4, maxOutputTokens: 4096, ...(video ? { mediaResolution: 'MEDIA_RESOLUTION_LOW' } : {}), ...(think ? { thinkingConfig: { thinkingLevel: 'low' } } : {}) };
      const r = await proxy(url, { method: 'POST', headers: { ...headers, 'Content-Type': 'application/json' }, body: JSON.stringify({ contents: [{ role: 'user', parts }], generationConfig: gc }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) { const e = new Error(j.error?.message || j.error || ('HTTP ' + r.status)); e.status = r.status; throw e; }
      const text = (j.candidates?.[0]?.content?.parts || []).filter(p => !p.thought).map(p => p.text || '').join('').trim();
      if (!text) throw new Error('빈 답 (' + (j.candidates?.[0]?.finishReason || j.promptFeedback?.blockReason || '이유 모름') + ')');
      return { text, usage: j.usageMetadata?.totalTokenCount || 0 };
    };
    try { return await call(true); }
    catch (e) { if (e.status === 400 && /think/i.test(e.message)) return call(false); throw e; }   // 생각 설정을 모르는 모델
  }
  const lengthRule = () => `한국어로 ${cfg.min}~${cfg.max}자. 정보가 적으면 ${cfg.min}자 가까이 짧게, 볼거리가 많으면 ${cfg.max}자까지. 머리말·맺음말 없이 메모 본문만.`;

  // ── 유튜브 ──
  async function readYoutube(id) {
    const watch = 'https://www.youtube.com/watch?v=' + id;
    let info = { title: '', author: '', len: 0, desc: '' }, heat = [];
    try {
      const html = await (await page(watch + '&hl=ko', { Cookie: 'CONSENT=YES+1; SOCS=CAI' })).text();
      const vd = grabJson(html, 'ytInitialPlayerResponse')?.videoDetails || {};
      info = { title: vd.title || '', author: vd.author || '', len: +vd.lengthSeconds || 0, desc: vd.shortDescription || '' };
      heat = parseHeat(html);
    } catch (e) { console.warn('[링크 같이 보기] 영상 정보', e); }
    if (!info.title) { try { const j = await (await page(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(watch)}`)).json(); info.title = j.title || ''; info.author = j.author_name || ''; } catch { } }
    // 길이를 모르면(유튜브가 페이지를 막은 경우) 통째로 보내지 않고 앞부분만 — 1시간 영상이 몰래 통째로 가지 않게
    const clips = info.len ? pickClips(info.len, heat, parseChapters(info.desc, info.len), cfg) : [[0, cfg.fullMin * 60]];
    const meta = `제목: ${info.title || '(모름)'}\n채널: ${info.author || '(모름)'}${info.len ? `\n길이: ${clock(info.len)}` : ''}${info.desc ? `\n설명란 앞부분: ${info.desc.slice(0, 300)}` : ''}`;
    const ask = cl => `친구가 보내 준 유튜브 영상을 대신 보고, 나중에 친구와 이 영상 얘기를 할 수 있게 메모를 남겨라.\n${meta}\n` +
      (cl && !info.len ? `길이를 몰라 앞 ${cfg.fullMin}분까지만 본다(더 짧으면 전체).\n` : cl ? `영상이 길어서 ${cl.length > 1 ? '시청자가 많이 다시 본 구간 위주로 ' : ''}일부만 본다: ${cl.map(c => clock(c[0]) + '~' + clock(c[1])).join(', ')}. 메모에 어느 구간 얘기인지 밝혀라.\n` : '') +
      `담을 것: 무슨 영상인지, 내용 흐름, 인상적인 장면·대사·자막, 분위기와 톤, 음악이면 곡 느낌. 확실하지 않은 건 "~같다"로. ${lengthRule()}`;
    const part = c => ({ fileData: { fileUri: watch, mimeType: 'video/*' }, ...(c ? { videoMetadata: { startOffset: c[0] + 's', endOffset: c[1] + 's' } } : {}) });
    let res, used = clips;
    try { res = await gemini([...(clips ? clips.map(part) : [part(null)]), { text: ask(clips) }], { video: true }); }
    catch (e) {
      if (!(clips && clips.length > 1 && e.status === 400)) throw Object.assign(e, { info });
      // 요청 하나에 같은 영상 여러 조각을 못 넣는 경우: 가장 앞 하이라이트부터 이어진 한 구간으로
      used = [[clips[0][0], Math.min(info.len, clips[0][0] + cfg.clips * cfg.clipMin * 60)]];
      res = await gemini([part(used[0]), { text: ask(used) }], { video: true });
    }
    return { kind: 'yt', id, url: watch, title: info.title, site: info.author, len: info.len, clips: used, front: !info.len, summary: res.text, tokens: res.usage };
  }

  // ── 웹페이지 ──
  function extractPage(html, url) {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const meta = n => doc.querySelector(`meta[property="${n}"],meta[name="${n}"]`)?.getAttribute('content')?.trim() || '';
    const out = { title: meta('og:title') || doc.title?.trim() || '', site: meta('og:site_name') || new URL(url).hostname.replace(/^www\./, ''), desc: meta('og:description') || meta('description'), product: null };
    // 쇼핑: 검색엔진용 구조화 자료(JSON-LD Product)와 가격 메타
    const walk = o => { if (!o || typeof o !== 'object') return null; if (Array.isArray(o)) { for (const x of o) { const r = walk(x); if (r) return r; } return null; } const t = [].concat(o['@type'] || []); if (t.some(x => /Product/i.test(x))) return o; return walk(o['@graph']); };
    for (const s of doc.querySelectorAll('script[type="application/ld+json"]')) { try { const p = walk(JSON.parse(s.textContent)); if (p) { const of = [].concat(p.offers || [])[0] || {}, ag = p.aggregateRating || {}; out.product = { name: p.name, price: of.price || of.lowPrice || meta('product:price:amount'), cur: of.priceCurrency || meta('product:price:currency'), rating: ag.ratingValue, reviews: ag.reviewCount || ag.ratingCount, brand: p.brand?.name || p.brand }; break; } } catch { } }
    if (!out.product && meta('product:price:amount')) out.product = { name: out.title, price: meta('product:price:amount'), cur: meta('product:price:currency') };
    doc.querySelectorAll('script,style,noscript,template,svg,iframe,nav,header,footer,aside,form,button,select,[role=navigation],[role=banner],[role=contentinfo],[aria-hidden=true],[hidden]').forEach(e => e.remove());
    // 광고 · 메뉴 덩어리: 이름표(class · id) 하나가 통째로 그 낱말이거나 그 낱말로 시작·끝나는 것만. 본문을 품은 큰 틀(html · body · main · article)은 건드리지 않는다
    const JUNK = /^(ads?|advert\w*|banner|sponsor\w*|promo\w*|related|recommend\w*|share|social|cookie\w*|popup|modal|gnb|lnb|menu|sidebar|breadcrumbs?)([-_].*)?$|[-_](ads?|banner|sidebar|menu|share|related|recommend|promo)$/;
    doc.querySelectorAll('body [class], body [id]').forEach(e => {
      if (!e.isConnected || /^(main|article)$/i.test(e.tagName) || e.querySelector('main,article')) return;
      if ([...String(e.getAttribute('class') || '').split(/\s+/), e.id].some(t => t && JUNK.test(t.toLowerCase()))) e.remove();
    });
    const root = doc.querySelector('article') || doc.querySelector('main,[role=main]') || doc.body;
    root?.querySelectorAll('sup,figure,figcaption,.infobox,.navbox,.reference,.mw-editsection,.toc').forEach(e => e.remove());
    root?.querySelectorAll('p,div,li,br,tr,h1,h2,h3,h4,h5,h6,section,blockquote,dd,dt').forEach(e => e.after('\n'));   // 문단끼리 붙지 않게
    // 줄마다 나눠 아주 짧은 조각(표 칸 · 기호 · 단추 글자)은 버린다
    out.text = (root?.textContent || '').replace(/[ \t ]+/g, ' ').split(/\s*\n\s*/).filter(l => l.length >= 4).join('\n').trim().slice(0, cfg.pageChars);
    return out;
  }
  async function readPage(url) {
    const r = await page(url);
    if (r.status >= 300 && r.status < 400) throw new Error('다른 주소로 넘겨주는 링크(단축 링크 등)라 열지 못했어요. 최종 주소를 보내 주세요');
    if (!r.ok) throw new Error('페이지가 열리지 않았어요 (' + r.status + ')');
    if (!/html|xml|text/i.test(r.headers.get('content-type') || '')) throw new Error('웹페이지가 아니에요');
    const p = extractPage(await r.text(), url);
    if (!p.text && !p.desc && !p.product) throw new Error('읽을 내용이 없었어요 (로그인이 필요하거나 화면을 나중에 그리는 사이트)');
    const prod = p.product ? `\n[상품] ${p.product.name || ''}${p.product.brand ? ' / 브랜드 ' + p.product.brand : ''}${p.product.price ? ' / 가격 ' + p.product.price + ' ' + (p.product.cur || '') : ''}${p.product.rating ? ' / 평점 ' + p.product.rating : ''}${p.product.reviews ? ' / 리뷰 ' + p.product.reviews + '개' : ''}` : '';
    const ask = `친구가 보내 준 웹페이지를 대신 읽고, 나중에 친구와 이 얘기를 할 수 있게 메모를 남겨라.\n사이트: ${p.site}\n제목: ${p.title}${p.desc ? '\n소개: ' + p.desc : ''}${prod}\n--- 본문 ---\n${p.text}\n---\n` +
      `글이면 핵심 내용과 주장, 쇼핑 페이지면 상품명·가격·평점·리뷰 수와 눈에 띄는 장단점을 담아라. 본문에 없는 내용은 지어내지 마라. ${lengthRule()}`;
    const res = await gemini([{ text: ask }]);
    return { kind: 'web', url, title: p.title || p.site, site: p.site, product: p.product, summary: res.text, tokens: res.usage };
  }

  // ── 링크 하나 보기 (같은 링크는 한 번만) ──
  const fresh = e => !!e && (e.ok || Date.now() - (e.at || 0) < 60000);   // 실패한 링크는 1분 뒤 다시 시도
  function look(u) {
    const k = keyOf(u);
    if (fresh(cache[k])) return Promise.resolve(cache[k]);
    if (jobs.has(k)) return jobs.get(k);
    const job = (async () => {
      await ready;
      let e;
      try { const id = ytId(u); e = id ? await readYoutube(id) : await readPage(u); e.ok = true; }
      catch (err) {
        console.warn('[링크 같이 보기]', u, err);
        const info = err.info || {};
        e = { kind: ytId(u) ? 'yt' : 'web', url: u, title: info.title || '', site: info.author || '', len: info.len || 0, ok: false, err: String(err.message || err),
          summary: info.title ? `(영상은 보지 못하고 정보만 확인함) ${info.title}${info.desc ? ' — ' + info.desc.slice(0, 300) : ''}` : '' };
        api.toast('링크를 다 보지 못했어요: ' + e.err, 'err');
      }
      e.at = Date.now();
      // 실패는 저장하지 않는다 (다음에 다시 시도) — 이번 대화에서만 쓴다
      if (e.ok) { cache[k] = e; await saveCache(); } else cache[k] = e;
      return e;
    })().finally(() => { jobs.delete(k); api.chat.redraw(); });
    jobs.set(k, job); api.chat.redraw();
    return job;
  }

  // ── 입력창: 붙여넣는 순간 미리 보기 시작 · 아직 보는 중이면 전송을 잠깐 붙잡기 ──
  const isInput = el => el?.matches?.('.composer-input');
  const pendingIn = text => urlsIn(text).filter(u => !fresh(cache[keyOf(u)]));
  let typeTimer = 0, holding = false;
  const onInput = e => { if (!isInput(e.target)) return; clearTimeout(typeTimer); const v = e.target.value; typeTimer = setTimeout(() => pendingIn(v).forEach(look), e.type === 'paste' ? 0 : 700); };
  const onPaste = e => { if (!isInput(e.target)) return; setTimeout(() => onInput({ target: e.target, type: 'paste' }), 0); };
  async function hold(e, text) {
    const need = text.trim().startsWith('/') ? [] : pendingIn(text);
    if (!need.length && !holding) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (holding) return;
    holding = true; api.toast('링크 보는 중… 다 보면 바로 보낼게요');
    try { await Promise.race([Promise.all(need.map(look)), new Promise(r => setTimeout(r, 120000))]); }
    finally { holding = false; }
    api.chat.send(text);
  }
  const enterSends = () => { const v = api.data.settings?.enterSend; return v === 'auto' || v == null ? !(matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches) : !!v; };
  const onKey = e => {
    if (!isInput(e.target) || e.key !== 'Enter' || e.isComposing) return;
    if (!((enterSends() && !e.shiftKey) || e.ctrlKey || e.metaKey)) return;
    if (api.chat.current().busy) return;
    void hold(e, e.target.value);
  };
  const onClick = e => {
    const send = e.target.closest?.('.composer button.send');
    if (send && !send.classList.contains('busy')) { const inp = document.querySelector('.composer-input'); if (inp) void hold(e, inp.value); return; }
    const w = e.target.closest?.('.lr-watch[data-url]');   // 추천 카드의 "같이 보기"
    if (w) { e.preventDefault(); api.chat.insert((document.querySelector('.composer-input')?.value ? ' ' : '') + w.dataset.url); return; }
    const a = e.target.closest?.('a.lr-open[href]');      // 카드의 링크: 고른 앱 · 브라우저로
    if (a) { e.preventDefault(); e.stopPropagation(); openLink(a.href); }
  };
  const PLAT = platformOf();
  const openers = () => OPENERS[PLAT];
  const go = (how, url) => { const t = openUrl(PLAT, how, url); if (t) location.href = t; else window.open(url, '_blank', 'noopener'); };
  function openLink(url) {
    const how = PLAT === 'pc' ? 'tab' : cfg.opener;
    if (how !== 'ask') return go(how, url);
    const yt = !!ytId(url);
    const list = [['tab', '기본 브라우저'], ...openers().filter(o => yt || o[0] !== 'yt')];
    let m = null;
    const body = h('div.lr-pick', ...list.map(([id, name]) => h('button.lr-pick-btn', { type: 'button', onclick: () => { m?.close(); go(id, url); } }, name)));
    m = api.modal({ title: '어디서 열까요?', body });
  }
  document.addEventListener('input', onInput, true);
  document.addEventListener('paste', onPaste, true);
  document.addEventListener('keydown', onKey, true);
  document.addEventListener('click', onClick, true);

  // ── 프롬프트에 메모 붙이기 ──
  const textOf = c => typeof c === 'string' ? c : Array.isArray(c) ? c.map(p => p?.text || '').join('\n') : '';
  const appendTo = (m, add) => {
    if (typeof m.content === 'string') m.content += add;
    else if (Array.isArray(m.content)) { const t = [...m.content].reverse().find(p => p?.type === 'text' && typeof p.text === 'string'); if (t) t.text += add; else m.content.push({ type: 'text', text: add.trim() }); }
  };
  const label = e => e.kind === 'yt' ? `유튜브 「${e.title || '제목 모름'}」${e.site ? ' · ' + e.site : ''}${e.len ? ' · ' + clock(e.len) : ''}` : `웹페이지 「${e.title || e.url}」${e.site ? ' · ' + e.site : ''}`;
  const firstLine = s => { const t = String(s || '').replace(/\s+/g, ' ').trim(); const m = t.match(/^.{10,70}?[.!?。]|^.{1,60}/); return (m ? m[0] : t).trim(); };
  const fullNote = e => e.ok || e.summary
    ? `<링크 열람 메모: 상대가 보낸 링크를 네가 직접 열어 보았다>\n${label(e)}\n${e.summary}\n</링크 열람 메모>`
    : `<링크 열람 메모>\n${e.url} — 열어 보려 했지만 열리지 않았다. 내용을 지어내지 말고, 못 봤다고 자연스럽게 반응할 것.\n</링크 열람 메모>`;
  const shortNote = e => `(앞서 함께 본 링크: ${label(e)}${e.summary ? ' — ' + firstLine(e.summary) : ''})`;
  const REC_NOTE = '[영상·노래를 추천하고 싶을 때는 대사 속에 [추천: 가수 - 곡명] 또는 [추천: 영상 제목]처럼 적어라. 그러면 실제 유튜브 링크로 바뀐다. 링크 주소는 직접 쓰지 마라.]';

  api.on('prompt:ready', ({ messages }) => {
    if (!Array.isArray(messages)) return;
    const seen = new Set(); let full = 0;
    for (let i = messages.length - 1; i >= 0; i--) {
      const m = messages[i]; if (m?.role !== 'user') continue;
      const notes = [];
      for (const u of urlsIn(textOf(m.content))) {
        const k = keyOf(u), e = cache[k]; if (!e || seen.has(k)) continue;
        seen.add(k); notes.push(full++ < cfg.keep ? fullNote(e) : shortNote(e));
      }
      if (notes.length) appendTo(m, '\n\n' + notes.join('\n'));
    }
    if (cfg.rec) { let at = messages.length; for (let i = messages.length - 1; i >= 0; i--) if (messages[i]?.role === 'user') { at = i; break; } messages.splice(at, 0, { role: 'system', content: REC_NOTE }); }
  });

  // ── 추천 → 실제 유튜브 링크 ──
  async function searchYoutube(q) {
    const html = await (await page('https://www.youtube.com/results?hl=ko&search_query=' + encodeURIComponent(q), { Cookie: 'CONSENT=YES+1; SOCS=CAI' })).text();
    const m = html.match(/"videoRenderer":\{"videoId":"([\w-]{11})"[\s\S]{0,4000}?"title":\{"runs":\[\{"text":"((?:[^"\\]|\\.)*)"/);
    if (!m) return null;
    let title = m[2]; try { title = JSON.parse('"' + title + '"'); } catch { }
    return { id: m[1], title };
  }
  function findRec(q) {
    const k = q.trim().toLowerCase(); if (k in recs || recJobs.has(k)) return;
    recJobs.add(k);
    searchYoutube(q).then(v => { recs[k] = v; return api.store.set('recs', recs); })
      .catch(e => console.warn('[링크 같이 보기] 검색', e))
      .finally(() => { recJobs.delete(k); api.chat.redraw(); });
  }

  // ── 화면: 링크 아래 카드 · 추천 카드 (저장된 글은 그대로, 보이는 모습만) ──
  const sumHtml = s => esc(s).replace(/\n/g, '<br>');
  const userCard = u => {
    const k = keyOf(u), e = cache[k], yt = k.startsWith('yt:');
    if (jobs.has(k)) return `<div class="lr-card lr-wait">${yt ? '📺' : '🔗'} 링크 보는 중…</div>`;
    if (!e) return '';
    if (!e.ok && !e.summary) return `<div class="lr-card lr-fail">⚠️ 링크를 열지 못했어요 · ${esc(e.err || '')}</div>`;
    const head = `${yt ? '📺' : e.product ? '🛒' : '🔗'} <b>${esc(e.title || e.site || e.url)}</b>${e.site && e.title ? ' · ' + esc(e.site) : ''}${e.len ? ' · ' + clock(e.len) : ''}`;
    const sub = e.clips ? `<div class="lr-sub">${e.front ? '길이를 몰라 앞 ' + clock(e.clips[0][1]) + '까지만 봄' : '하이라이트만 봄: ' + e.clips.map(c => clock(c[0]) + '~' + clock(c[1])).join(', ')}</div>` : !e.ok ? `<div class="lr-sub">⚠️ 영상은 못 보고 정보만 읽음</div>` : '';
    return `<details class="lr-card"><summary>${head} <a class="lr-open" href="${esc(e.url)}">열기 ↗</a></summary>${sub}<div class="lr-sum">${sumHtml(e.summary)}</div></details>`;
  };
  const recCard = q => {
    const k = q.trim().toLowerCase(), v = recs[k];
    if (!(k in recs)) { findRec(q); return `<span class="lr-rec lr-wait">🎵 ${esc(q)} 찾는 중…</span>`; }
    if (!v) return `<a class="lr-rec lr-open" href="https://www.youtube.com/results?search_query=${encodeURIComponent(q)}">🔎 ${esc(q)} (유튜브 검색)</a>`;
    const url = 'https://www.youtube.com/watch?v=' + v.id;
    return `<span class="lr-rec"><a class="lr-open" href="${url}"><img src="https://i.ytimg.com/vi/${v.id}/mqdefault.jpg" alt=""><span>▶ ${esc(v.title)}</span></a><a class="lr-watch" href="${url}" data-url="${url}">같이 보기</a></span>`;
  };
  api.textFilter((text, info) => {
    if (!info?.msg) return text;
    if (info.role === 'user') { const cards = urlsIn(text).map(userCard).filter(Boolean); return cards.length ? text + '\n' + cards.join('') : text; }
    if (info.role === 'assistant' && cfg.rec) return text.replace(REC_RE, (_, q) => recCard(q));
    return text;
  });
  api.style(`
    .lr-card { margin: 6px 0 2px; padding: 7px 11px; border-radius: 10px; background: var(--surface2, rgba(127,127,127,.12)); font-size: .86em; line-height: 1.55; max-width: 100%; box-sizing: border-box; overflow-wrap: anywhere; }
    .lr-card summary { cursor: pointer; list-style: none; }
    .lr-card summary::-webkit-details-marker { display: none; }
    .lr-card summary::after { content: " ▾"; opacity: .6; }
    .lr-card[open] summary::after { content: " ▴"; }
    .lr-card .lr-sum { margin-top: 6px; opacity: .9; }
    .lr-card summary a.lr-open { margin-left: 4px; font-size: .9em; white-space: nowrap; }
    .lr-pick { display: flex; flex-direction: column; gap: 8px; }
    .lr-pick-btn { padding: 12px; border-radius: 10px; border: 1px solid var(--line, rgba(127,127,127,.3)); background: var(--surface2, transparent); color: inherit; font-size: 1em; text-align: left; cursor: pointer; }
    .lr-card .lr-sub { margin-top: 4px; font-size: .9em; opacity: .7; }
    .lr-wait { opacity: .7; animation: lr-blink 1.4s ease-in-out infinite; }
    .lr-fail { opacity: .8; }
    @keyframes lr-blink { 50% { opacity: .35; } }
    .lr-rec { display: inline-flex; align-items: center; gap: 8px; margin: 4px 0; padding: 6px 8px; border-radius: 10px; background: var(--surface2, rgba(127,127,127,.12)); font-size: .88em; vertical-align: middle; max-width: 100%; box-sizing: border-box; }
    .lr-rec a { display: inline-flex; align-items: center; gap: 8px; color: inherit; text-decoration: none; min-width: 0; }
    .lr-rec img { width: 96px; height: 54px; object-fit: cover; border-radius: 6px; flex: none; }
    .lr-rec a span { overflow: hidden; text-overflow: ellipsis; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }
    .lr-rec a.lr-watch { flex: none; border-radius: 999px; padding: 4px 10px; background: var(--accent, #7c6cf0); color: #fff; font-size: .9em; cursor: pointer; white-space: nowrap; }
    @media (max-width: 480px) { .lr-rec img { width: 72px; height: 40px; } }
  `);

  // ── 명령어: /다시보기 질문 ──
  api.command('다시보기', {
    help: '방금 함께 본 영상(또는 페이지)에서 궁금한 걸 다시 확인합니다. 예) /다시보기 마지막에 나온 노래 뭐야?',
    run: async arg => {
      await ready;
      const q = String(arg || '').trim(); if (!q) return api.toast('/다시보기 뒤에 궁금한 걸 적어 주세요');
      const { msgs } = api.chat.current();
      let e = null;
      for (let i = (msgs || []).length - 1; i >= 0 && !e; i--) { const m = msgs[i]; if (m.role !== 'user') continue; for (const u of urlsIn(m.swipes?.[m.sw]?.text).reverse()) { if (cache[keyOf(u)]?.ok) { e = cache[keyOf(u)]; break; } } }
      if (!e) return api.toast('이 대화에서 함께 본 링크가 없어요');
      api.toast('다시 보는 중…');
      try {
        let res;
        if (e.kind === 'yt') {
          const part = { fileData: { fileUri: e.url, mimeType: 'video/*' }, ...(e.len > cfg.fullMin * 60 ? { videoMetadata: { startOffset: '0s', endOffset: Math.min(e.len, cfg.fullMin * 60 * 2) + 's' } } : {}) };
          res = await gemini([part, { text: `이 영상(「${e.title}」)에서 다음을 확인해 한국어로 짧게 답하라. 모르면 모른다고 하라.\n질문: ${q}` }], { video: true });
        } else {
          const p = extractPage(await (await page(e.url)).text(), e.url);
          res = await gemini([{ text: `웹페이지 본문:\n${p.text}\n\n위 본문만 보고 한국어로 짧게 답하라. 없으면 없다고 하라.\n질문: ${q}` }]);
        }
        e.summary += `\n(다시 확인 — ${q}) ${res.text}`; await saveCache(); api.chat.redraw();
        api.toast('확인했어요. 다음 답변부터 반영돼요', 'ok');
      } catch (err) { api.toast('다시 보지 못했어요: ' + (err.message || err), 'err'); }
    },
  });

  // ── 설정 패널 ──
  const save = () => api.store.set('cfg', cfg);
  const row = (label, input, note) => h('label.lr-row', h('span', label), input, note ? h('small.dim', note) : null);
  const numIn = (key, min, max) => h('input', { type: 'number', min, max, value: cfg[key], onchange: e => { cfg[key] = Math.max(min, Math.min(max, +e.target.value || DEF[key])); e.target.value = cfg[key]; if (cfg.min > cfg.max) [cfg.min, cfg.max] = [cfg.max, cfg.min]; save(); } });
  api.style(`.lr-panel { display: flex; flex-direction: column; gap: 10px; font-size: .92em; } .lr-row { display: flex; flex-direction: column; gap: 4px; } .lr-row input, .lr-row select { width: 100%; box-sizing: border-box; } .lr-pair { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; } .lr-check { display: flex; gap: 8px; align-items: center; } .lr-list { display: flex; flex-direction: column; gap: 6px; } .lr-list .lr-card { margin: 0; }`);
  api.panel({
    title: '링크 같이 보기', icon: 'link',
    render: (chat, msgs) => {
      const box = h('div.lr-panel');
      const paint = () => {
        const conns = vertexConns();
        const sel = h('select', { onchange: e => { cfg.connId = e.target.value; save(); paint(); } },
          ...conns.map(c => h('option', { value: c.id, selected: cfg.connId === c.id || (!cfg.connId && c === conns[0]) }, c.name || c.model || c.id)),
          h('option', { value: 'own', selected: cfg.connId === 'own' }, '직접 입력 (익스프레스 키)'));
        const own = cfg.connId === 'own' || !conns.length ? [
          row('Vertex 익스프레스 API 키', h('input', { type: 'password', value: cfg.ownKey, placeholder: 'AQ.… 또는 키', onchange: e => { cfg.ownKey = e.target.value.trim(); cfg.connId = 'own'; save(); } }), '이 브라우저에만 저장돼요'),
          h('div.lr-pair', row('프로젝트 ID (선택)', h('input', { value: cfg.ownProject, onchange: e => { cfg.ownProject = e.target.value.trim(); save(); } })), row('리전', h('input', { value: cfg.ownRegion, onchange: e => { cfg.ownRegion = e.target.value.trim() || 'global'; save(); } }))),
        ] : [];
        const list = [], shown = new Set();
        for (const m of (msgs || []).slice().reverse()) { if (m.role !== 'user') continue; for (const u of urlsIn(m.swipes?.[m.sw]?.text)) { const k = keyOf(u); if (shown.has(k)) continue; shown.add(k); const html = userCard(u); if (html && list.length < 10) list.push(h('div', { html })); } }
        box.replaceChildren(
          row('영상·페이지를 볼 Vertex 연결', sel, conns.length ? null : '드림랜드 연결에 Vertex 가 없어요 — 키를 직접 넣어 주세요'), ...own,
          row('모델', h('input', { value: cfg.model, onchange: e => { cfg.model = e.target.value.trim() || DEF.model; save(); } }), '영상을 볼 수 있는 Gemini 모델'),
          h('div.lr-pair', row('요약 최소 글자', numIn('min', 100, 2000)), row('요약 최대 글자', numIn('max', 100, 2000))),
          h('div.lr-pair', row('전체를 볼 길이(분)', numIn('fullMin', 1, 60)), row('요약을 유지할 링크 수', numIn('keep', 0, 10))),
          h('div.lr-pair', row('하이라이트 구간 수', numIn('clips', 1, 6)), row('구간 길이(분)', numIn('clipMin', 1, 10))),
          PLAT !== 'pc' ? row('링크 여는 방법', h('select', { onchange: e => { cfg.opener = e.target.value; save(); } },
            ...[['tab', '기본 브라우저'], ['ask', '매번 고르기'], ...openers().map(o => [o[0], o[1] + (o[0] === 'yt' ? ' (유튜브 링크만)' : '')])].map(([v, n]) => h('option', { value: v, selected: cfg.opener === v }, n))),
            '앱이 안 깔려 있으면 기본 브라우저로 열려요') : null,
          h('label.lr-check', h('input', { type: 'checkbox', checked: cfg.rec, onchange: e => { cfg.rec = e.target.checked; save(); api.chat.redraw(); } }), h('span', '캐릭터 추천을 실제 유튜브 링크로')),
          h('b', '이 대화에서 본 링크'),
          list.length ? h('div.lr-list', ...list) : h('p.dim', '링크를 보내면 여기에 모여요.'),
        );
      };
      ready.then(paint); return box;
    },
  });

  return () => {
    document.removeEventListener('input', onInput, true);
    document.removeEventListener('paste', onPaste, true);
    document.removeEventListener('keydown', onKey, true);
    document.removeEventListener('click', onClick, true);
    clearTimeout(typeTimer);
  };
}
