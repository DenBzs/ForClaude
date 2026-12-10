---
name: dreamland-extension
description: 드림랜드(Dreamland, github.com/geminibug2026/DreamLand) 롤플레이 프런트엔드용 확장(.js 한 파일짜리 ES 모듈)을 만들거나 고치는 스킬. 사용자가 "드림랜드 확장", "Dreamland extension", "드림랜드에 기능 추가", "드림랜드 명령어/매크로/패널/메시지 메뉴 만들어 줘", "api.command / api.panel / api.messageAction" 등을 말하면 반드시 이 스킬을 쓸 것. 실리태번(SillyTavern) 확장은 st-maker-skill 을 쓴다 — 단, "드림랜드에서 돌릴" 확장이면 이 스킬.
---

# 드림랜드 확장 만들기

드림랜드 확장 = **`index.js` 파일 하나**(+ 선택 `README.md`). `export const manifest` 와 `export function activate(api)` 두 개만 내보낸다.
앱의 확장 화면에서 코드 붙여넣기 / URL / 파일로 설치하거나, 앱의 `extensions/<id>/` 폴더에 `manifest.json` 과 함께 넣는다.

> 출처: DreamLand 저장소 `src/lib/ext.ts`(makeApi) · `src/lib/hooks.ts`(CmdApi) · `src/guide/ext.ts`(앱 안의 AI '등불지기'가 쓰는 참고글과 점검기) · `extensions/moments`. 기준 커밋 `3bdc938`(2026-12-08), APP_VERSION 1.1.0.
> API 가 바뀐 것 같으면 위 파일을 다시 읽어 `references/api.md` 를 갱신한다.

## 작업 순서

1. **요구 정리** — 무엇을 어디에 붙이는지 정한다: 명령어(`/x`) · 매크로(`{{x}}`) · 메시지 ⋯ 메뉴 · 장면 패널 · 입력창 + 메뉴 · 전용 화면 · 프롬프트 주입 · 화면 표시 변환. 모델 호출(유료)이 필요한지 확인한다.
2. **API 확인** — `references/api.md` 를 읽는다. **거기 적힌 이름만 존재한다.** 없는 이름을 지어내지 않는다.
3. **뼈대** — `assets/template.js` 를 출발점으로. 실제 동작하는 예시는 `assets/example-moments/index.js`(책갈피: messageAction + panel + command + macro + store + style).
4. **작성** — 아래 「반드시 지킬 것」과 `references/quality-design.md` 의 구조·품질 규칙을 따른다.
5. **자체 점검** — 맨 아래 체크리스트를 하나씩 대조한다(앱의 점검기 `checkExt` 가 잡는 항목과 같다). 가능하면 `node --check` 로 문법 확인.
6. **전달** — `index.js` 전체 코드 + 짧은 사용법(설치 방법, 명령어/매크로 이름, 설정). 폴더 설치용이면 `manifest.json` 도 함께.

## 반드시 지킬 것 (어기면 설치가 막힘)

- 파일 **하나**. `import` 문 · `import()` 금지(한 파일로 불러오므로 닿을 곳이 없음). CSS 는 `api.style(\`…\`)`, HTML 은 `api.h(…)` 로.
- `eval` / `new Function` / `Function(` 금지(보안 정책으로 차단).
- `export const manifest = { id, name, version, author, description }` — **값은 전부 문자열 리터럴**. `id` 는 `/^[a-z0-9][a-z0-9-]{1,47}$/` (소문자·숫자·대시 2~48자). `id`·`name`·`version` 필수.
- `export function activate(api) { … }` (또는 `export default { manifest, activate }`).
- `activate` 가 함수를 돌려주면 끌 때 실행된다. api 로 등록한 것(명령어·패널·스타일·이벤트 등)은 자동 정리되므로, **api 가 모르는 것**(setInterval, document/window 리스너, 직접 붙인 DOM)만 여기서 치운다.

## 강하게 권장 (점검기가 경고하는 것)

- `api.on` 이벤트는 9개뿐: `ready` `route` `chat:open` `message:sent` `message:received` `prompt:ready` `generate:start` `generate:end` `settings`.
- 저장은 `api.store.get/set` — `localStorage` 쓰지 않기(백업에 안 들어감).
- `innerHTML =` 금지 → `api.h(…)` 또는 textContent.
- 앱 마크업을 클래스로 직접 찾지 않기(`querySelector('.msg…')` 등) → messageAction / panel / textFilter / composerAction / chat.insert 사용. (예제 moments 는 예외적으로 `.msg[data-id]` 를 칠하는데, 버전이 바뀌면 깨질 수 있다.)
- 모델 호출은 `api.ai.quick(system, user)` — **API 키·URL 을 묻거나 fetch 로 제공자 주소를 직접 부르지 않는다**(사용자가 자기 엔드포인트를 명시적으로 원할 때만 예외).
- CSS 는 루트 클래스(`.<id>-ui`) 아래에만, 색은 테마 변수(`var(--text)` `var(--accent)` …)로.
- 메시지별 데이터는 **메시지 위치(index)가 아닌 `msg.id`** 로 저장, `sw`·텍스트 해시를 같이 저장해 스와이프/수정 시 무효 처리.
- 창(modal)에서 데이터를 바꾸면 그 자리에서 다시 그리기(닫았다 열 필요 없게).

## 체크리스트 (전달 전)

- [ ] 파일 1개, import/eval 없음, `node --check` 통과
- [ ] manifest 문자열 리터럴 · id 규칙 · id/name/version 있음
- [ ] activate export, 쓰는 api 이름이 전부 `references/api.md` 에 있음 (`api.chat.*` `api.ai.*` `api.store.*` 하위 이름 포함)
- [ ] on() 이벤트 이름 9개 중 하나
- [ ] setInterval → clearInterval, add/removeEventListener 짝, cleanup 반환
- [ ] localStorage · innerHTML · 앱 클래스 직접 조작 없음
- [ ] CSS 범위 한정 + 테마 변수, 모바일 360px 에서 줄바꿈(flex-wrap), 탭 영역 40px 이상, hover 전용 UI 없음, 고정폭 320px 초과 없음
- [ ] 라벨은 `api.data.settings.lang`('ko' | 'en' | 'zh-CN') 기준 작은 표에서
- [ ] 유료 모델 호출은 사용자가 켰을 때만, 메시지당 1회, 진행 표시(`chat.setStatus`) 후 finally 에서 지움, 오류는 toast 로 쉬운 해결책
- [ ] 대화별 상태는 `store` 키에 `chat.id` 포함
