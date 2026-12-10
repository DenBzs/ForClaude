# 드림랜드 확장 API 레퍼런스

`activate(api)` 가 받는 `api` 객체. **여기 적힌 이름만 존재한다** (앱의 점검기가 없는 이름을 오류로 막는다).

최상위 키 전체: `id, appVersion, h, icon, btn, iconBtn, avatar, toast, modal, menu, form, confirm, prompt, go, render, data, store, on, command, macro, panel, messageAction, composerAction, textFilter, theme, page, style, chat, ai`

## 기본 정보
- `api.id` — 이 확장의 id
- `api.appVersion` — 앱 버전 문자열 (예: `'1.1.0'`)

## DOM 도구
- `h(spec, props?, ...children)` — 요소 생성. `spec` 은 `'div.cls#id'` 꼴. `props`: `{ onclick, title, text, html, class, style: {…}, dataset: {…}, 기타 속성 }`. children 은 Node · 문자열 · 배열.
  - 예: `h('button.my-ext-btn', { onclick: go }, '열기')`, `h('div.list', items.map(i => h('p', i)))`
- `icon(name, size?)` → svg. 쓸 수 있는 이름:
  `home chat book sliders user code plug import upload gear plus x send stop edit trash copy refresh left right link merge mark branch eye eyeoff more lock star moon search dice panel play users lang volume feather check menu sparkle grip up down folder image clip note heart pause`
- `btn(label, { ic, cls, onclick, title })` → button (라벨이 줄바꿈되지 않음)
- `iconBtn(ic, title, onclick, cls?)` → 아이콘 버튼
- `avatar(charOrPersona, cls?)` → 아바타 요소
- `render(text)` — 앱의 메시지 서식 렌더러
- `form(…)` — 앱의 폼 빌더 (설정 화면용; 정확한 인자는 `src/ui/dom` 참고 — 불확실하면 `h` 로 직접 만든다)

## 대화상자
- `toast(text, kind?)` — kind: `'ok' | 'err'`
- `modal({ title, body: Node, actions: [{ label, cls?: 'primary', onclick }], wide? })` → `{ close() }`
- `menu(anchorEl, [{ label, ic?, hint?, onclick }])`
- `confirm(text, okLabel?, danger?)` → `Promise<boolean>`
- `prompt(title, value?, { area?, placeholder? })` → `Promise<string | null>`
- `go(page, arg?)` — 화면 이동: `home` `chat` `lore` `presets` `regex` `qr` `exts` `settings`, 또는 `api.page` 가 돌려준 id

## 등록 (끄면 자동 해제)
| 함수 | 모양 | 설명 |
|---|---|---|
| `command(name, def)` | `def` = `{ help, args?, run(arg, chat) }` 또는 함수 | 채팅창·STscript 의 `/name`. `arg` 는 나머지 줄 텍스트, 두 번째 인자는 `api.chat`. 이름은 소문자로 저장 |
| `macro(name, fn)` | `(args, ctx) => string` | `{{name}}` / `{{name::a::b}}` — `args` 는 문자열 배열 |
| `messageAction(def)` | `{ id, label, icon, run(msg, chat) }` | 각 메시지 ⋯ 메뉴 항목 |
| `composerAction(def)` | `{ id, label, icon, run(textarea) }` | 입력창 옆 + 메뉴 항목 |
| `panel(def)` | `{ id, title, icon, render(chat, msgs) → Node }` | 대화의 장면 서랍(scene drawer) 섹션. `chat.openDrawer()` 로 연다 |
| `textFilter(fn)` | `(text, { role, msg, chat }) → text` | 메시지 **표시 직전** 변환 (저장·전송 안 바뀜). 빠르고 순수하게, 모델 호출 금지 |
| `page(def)` → page id | `{ id, label, icon, render(root) }` | 내비게이션에 전용 화면 추가. 실제 id 는 `ext-<확장id>-<id>` |
| `theme(t)` | `{ id, name, tone: 'light'\|'dark', c: { bg, bg2, surface, text, dim, accent, accent2, sayBg, sayText, userBg, userText, nar, think } }` | 테마 추가 |
| `style(css)` → `<style>` | 문자열 | CSS 삽입 (끄면 제거) |

## 이벤트 — `on(name, fn)`
| 이벤트 | 인자 |
|---|---|
| `ready` | — (확장 초기화 끝) |
| `route` | 페이지 이름 |
| `chat:open` | chat |
| `message:sent` | `{ msg, chat }` |
| `message:received` | `{ msg, chat }` |
| `prompt:ready` | `{ messages, chat, type }` — **messages 배열을 제자리에서 고치면 전송 내용이 바뀐다** |
| `generate:start` | `{ chat, type }` |
| `generate:end` | `{ chat, type }` |
| `settings` | 바뀐 설정 |

핸들러 예외는 앱이 잡아서 콘솔에 `[확장 id]` 로 찍는다.

## 데이터
- `await store.get(key, 기본값)` · `await store.set(key, 값)` — 확장별 저장소 (IndexedDB `kv` 의 `extdata:<id>`, 백업에 포함)
- `data` — 앱 상태 S (**읽기 전용**): `data.chars`, `data.settings` (`data.settings.lang` = `'ko' | 'en' | 'zh-CN'`) …

## 채팅 — `api.chat`
하위 이름 전체: `current, reveal, roomName, groupTitle, generate, send, insert, addSystemMessage, save, redraw, redrawMsg, setStatus, scrollTo, openDrawer, push, stop, getInput, setInput`

- `current()` → `{ chat, msgs, busy }` (chat 은 없으면 null)
- `insert(text)` — 입력창 끝에 덧붙이고 포커스
- `getInput()` / `setInput(text)` — 입력창 읽기 / 통째로 바꾸기
- `send(text)` — 사용자로 전송
- `generate(type?)` — 답변 생성 · `stop()` — 생성 중단
- `push(msg)` — 메시지만 덧붙임(답 안 받음)
- `addSystemMessage(text)`
- `redraw()` 대화 다시 그리기 · `redrawMsg(msg)` 메시지 하나만
- `scrollTo(msgId)` · `reveal(msgId)` → boolean
- `openDrawer()` — 장면 서랍 열기
- `setStatus(text)` — 상태 표시줄 (빈 문자열로 지움)
- `save()`
- `roomName(chat)` · `groupTitle(chat)`

## 모델 — `api.ai`
- `await ai.quick(system, user)` → 텍스트. 사용자의 보조(helper) 연결로 **유료 요청 1회**. 키·주소는 앱이 이미 가지고 있으니 절대 묻지 않는다. 사용자가 켠 기능에서만.
- `ai.tokens(text)` → 토큰 수
- `ai.macro(text)` — `{{char}}` `{{user}}` 등 매크로 치환

## 자료 모양
- 메시지: `{ id, role: 'user'|'assistant'|'system', name, swipes: [{ text }], sw }` — 현재 글은 `msg.swipes[msg.sw].text`
- 대화: `{ id, name, charIds, vars }`

## 테마 CSS 변수
`--text --dim --bg --surface --surface2 --accent --accent-ink --on-accent --line --ok --bad`, 반경 `--r-xs`.

## 설치 경로
1. 앱 › 확장 화면에 코드 붙여넣기 / .js 파일 / URL(GitHub blob 주소는 raw 로 자동 변환). 설치 전 확인창이 뜨고, 선언부를 읽으려 코드를 한 번 실행한다.
2. 서버 폴더 `extensions/<폴더>/manifest.json` + `index.js`:
   ```json
   { "id": "my-ext", "name": "내 확장", "version": "1.0.0", "author": "나", "description": "…", "main": "index.js", "css": "style.css" }
   ```
   `main` 기본값 `index.js`, `css` 는 선택. 폴더 확장이 같은 id 의 설치 확장보다 우선.
