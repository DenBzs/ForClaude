# 구조 · 레시피 · 품질 · 디자인

(드림랜드 앱이 자체 AI 에게 주는 확장 제작 지침 `src/guide/ext.ts` 의 `extRef('dl')` 를 정리한 것)

## index.js 의 모양 — "내장 기능처럼"
1. `manifest`
2. 상수와 기본값(`DEFAULTS`)
3. `store.get` 으로 설정을 읽고 빠진 키를 기본값으로 채움(업데이트 후에도 사용자 값 유지)
4. 상태로부터 UI 를 만드는 작은 render 함수들
5. 이벤트 연결
6. 타이머·외부 리스너를 치우는 cleanup 하나 반환

모든 클래스에 확장 id 접두사. 라벨은 `api.data.settings.lang`('ko'/'en'/'zh-CN')으로 작은 표에서 고른다.

```js
const L = { ko: { title: '기록' }, en: { title: 'Log' }, 'zh-CN': { title: '记录' } };
const tr = k => (L[api.data.settings.lang] || L.en)[k];
```

## 패턴
- **대화별 상태**: `store.get(chat.id + ':state')` — 대화에 속한 걸 전역 하나로 두지 않는다.
- **프롬프트에 맥락 넣기**: `on('prompt:ready', ({ messages, chat, type }) => …)` 에서 마지막 user 메시지 앞에 짧은 `{ role: 'system', content }` 하나를 splice. 켜져 있고 관련 있을 때만, 다른 메시지는 건드리지 않는다.
  ```js
  api.on('prompt:ready', ({ messages }) => {
    if (!on) return;
    let i = messages.length - 1; while (i >= 0 && messages[i].role !== 'user') i--;
    messages.splice(Math.max(i, 0), 0, { role: 'system', content: '…' });
  });
  ```
- **백그라운드 모델 작업**(Memoria 처럼): `on('message:received', ({ msg, chat }) => …)` → 메시지당 한 번 `ai.quick`, 진행 중 가드 + 짧은 디바운스, 결과는 `msg.id` 키로 저장, `chat.setStatus` 로 진행 표시하고 `finally` 에서 지움. 사용자가 켰을 때만(유료).
- **살아 있는 패널**: `panel({ render })` 이 돌려준 노드를 기억해 두고, 데이터가 바뀌면 `replaceChildren` 으로 다시 채운다(서랍이 다시 그려지길 기다리지 않음).
- **메시지별 도구**: `messageAction` 이 모달을 열거나 일을 하고, 결과 표시는 `textFilter`(빠르고 순수, 캐시 사용, 모델 호출 금지).
- **입력창 도우미**: 입력창에 글을 쓰는 건 `composerAction({ run(textarea) })`.
- **명령어·매크로**: 스크립트용 `command`, 카드·로어북·프리셋이 쓸 실시간 값은 `macro('name', (args, ctx) => text)` → `{{name::a::b}}`.
- **설정/대시보드 화면**: `page({ render(root) })` 를 `form`/`h` 로 만들고 패널에서 링크.

### 레시피: 상태 추적기
설정 토글 → 대화별 상태 → `prompt:ready` 에 현재 상태 주입 → `message:received` 에서 `ai.quick` 으로 새 상태를 JSON 으로 받음(검증, 실패 시 이전 상태 유지) → 패널에 변경점과 함께 표시.

### 레시피: 메시지별 번역/재작성
`messageAction` 이 `ai.quick` 실행 → `chat.id + ':' + msg.id` 키에 `{ text, sw: msg.sw, src: hash(원문) }` 저장 → `textFilter` 가 아직 일치하면 저장본을 보여 줌 → 원문 보기 토글.

```js
const hash = s => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0; return h.toString(36); };
```

## 품질 (전달 전 모두 확인)
- **폰 우선(360px)**: 행은 `display:flex; flex-wrap:wrap; gap:8px`. 버튼 옆 입력칸은 `flex:1 1 auto; min-width:0`. 버튼은 `btn`/`iconBtn` 으로, `flex:0 0 auto` 로 라벨보다 줄지 않게. 탭 영역 40px 이상, hover 에서만 나타나는 것 금지, 320px 넘는 고정폭 금지.
- **한 값, 한 자리**: 설정은 한 곳에만. 자유 입력칸(추가 JSON)에 전용 필드가 있는 키를 미리 넣지 않는다. 겹칠 수 있으면 자유 입력 먼저, 전용 필드 나중에 적용하고 README 에 밝힌다.
- **메시지별 데이터는 msg.id 키**: 위치는 삭제로 밀리고 재생성·스와이프가 같은 자리를 재사용한다. `sw` 나 텍스트가 바뀌면 낡은 것으로 취급.
- **앱이 다시 그리는 영역**: 채팅 화면에 직접 붙이지 말고 messageAction/panel/textFilter/composerAction 을 쓴다. `chat:open` 에서 재확인.
- **실시간 갱신**: 목록·개수·빈 상태는 데이터에서 render 함수로. 변경 후 저장 → 그걸 보여 주는 열린 부분(모달 본문, 패널, 배지) 모두 다시 그림. 추가 후 입력칸 비우고 포커스 유지, 새 행 강조.
- **요청**: 메시지당 한 번에 하나, 진행 표시는 항상 지움, 오류는 잡아서 쉬운 해결책으로 toast.

## 디자인
- 기본은 앱 자체 모양(`btn`, `iconBtn`, 테마 변수).
- 사용자가 예쁘게/특정 스타일을 원하면 **하나의 실물 콘셉트**에서 출발: 전자책 페이지, 영화 티켓, 신문·잡지, 청화백자, 편지지, 스크랩북, 색인 카드, 영수증, 다이어리, 터미널, 게임 HUD, 밤하늘, 기록 원장. 막연하면 2~3개를 한 줄씩 제안.
- 콘셉트를 작은 시스템으로: 팔레트, 모양(반경·선 굵기·이중선), 글자 크기 3~4단계(라벨·숫자는 모노스페이스 선택), CSS 장식(점선 절취선, `repeating-linear-gradient` 바코드, inset box-shadow 초승달, 드롭캡, 도장), 레이아웃(마스트헤드, 티켓 꼬리, 카드, 통계 띠).
- 색은 두 가지 중 하나만:
  - 테마 따라가기: `.<id>-ui { --x-ink: var(--text); --x-line: var(--line); --x-soft: var(--surface2); --x-accent: var(--accent); --x-accent-ink: var(--accent-ink, var(--accent)); --x-tint: color-mix(in srgb, var(--accent) 14%, transparent); }`
  - 자체 팔레트: 배경과 안의 모든 글자·선·아이콘 색을 직접 칠하고, 색 칩 3~4개(하나는 다크)를 설정으로 제공(루트 클래스만 교체).
- 본문 대비 4.5:1 이상, 큰 제목 3:1 이상. 본문 13px+, 작은 라벨 11.5px+. 틴트 위 글자는 accent-ink.
- 모든 `api.style` 규칙은 루트 클래스(`.<id>-ui`) 아래. 사용자 폰트 상속(요청 없으면 웹폰트 금지), 전환 .2s 이하, 같은 높이의 알약 배지, 「모양」 설정(기본 + 내 스타일)은 루트 클래스만 전환. `prefers-reduced-motion` 에서 움직임 끄기.
- 창도 같은 모양: `modal` 에 넘기는 body 노드에 루트 클래스. 완전 커스텀 창이면 `h('dialog.<id>-ui.<id>-modal', …)` 를 `document.body` 에 붙이고 `showModal()`, `::backdrop` 꾸미기, Esc·배경 클릭으로 닫기, 닫을 때와 cleanup 에서 제거.
