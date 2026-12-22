// 드림 스케줄 — 드림랜드 확장
// 달력(날짜 일정 · 기념일) · 주간 일정 한 번에 관리 · 캐릭터 시간대 · 대화에 알려 주기 · 상태 반영 · AI로 짜기
// 1.7.7: 스위치 이름을 알아보기 쉽게 — '시차 적용' (예전 '시간은 폰 시계로' 의 반대. 저장된 값 phoneClock 은 그대로) · '달력 약속을 드림랜드에도 넣기' · '매주 반복 일정만 보기'
// 1.7.6: 여러 세계에 있는 캐릭터의 주간이 서로 덮이던 것 (드림랜드에는 지금 세계 것만 쓴다) · 드림랜드에서 고치면 날짜 일정이 반복 주간에 박히던 것 · 드림랜드 저장이 실패하면 옛 일정으로 되돌아가던 것 · 반영 중에 고친 것도 바로 반영 · 캐릭터를 넣기 전에 주간 탭을 열면 비어 있던 것
// 1.7.5: 시차 없는 캐릭터의 빈 주간에 블록 추가 · 복사하면 나던 오류 · 「일정 가져오기」를 ×로 닫으면 다시 안 뜨던 것 · 채팅 서랍에서 다른 세계 일정을 고치면 엉뚱한 세계에 들어가던 것 · 주간 탭 캐릭터 전부 해제 · 확장을 끄면 드림 월드 등록도 뺀다 · 날짜를 끝나는 날 뒤로 옮기면 끝나는 날 비우기
// 1.7.4: 주간 탭을 폰 시간으로 — 드림랜드 일정표와 같은 한 장 (고치는 것도 그 숫자 그대로, 상태 반영한 날짜 일정도 같이 보임). '드림랜드에서 보이는 대로' 보기는 뺐다
// 1.7.3: 드림랜드에 쓸 때 '내 시간대' 대신 늘 폰 시간 기준 (드림랜드는 폰 시계로 읽는다) · 주간 탭 '드림랜드에서 보이는 대로' · 세계마다 '시간은 폰 시계로 (도시는 이름만)'
// 1.7.0: 드림 월드 기억 — 그날 달력 일정(기념일 · 특별한 날 포함)을 드림 월드 하루 정리에 같이 넘긴다 (dayFeed, 추가 호출 없음). 주간 시간표는 넘기지 않는다
// 1.7.2: 저장 실패를 알림으로
// 1.7.1: 옆으로 넘기는 줄 위에서 세로로 스크롤하면 멈추던 것 — 그 줄에 overflow-y: hidden
export const manifest = {
  id: 'dream-schedule', name: '드림 스케줄', version: '1.7.7', author: 'Z',
  description: '캐릭터들의 달력. 날짜 일정 · 기념일 · 여러 캐릭터가 함께하는 일정, 주간 일정 한 번에 관리, 사는 곳 시간대와 시차, 대화에 알려 주기와 상태 반영, AI로 한 달 · 한 주 짜기.',
};

export function activate(api) {
  // 백업(드림 월드 1.3.0+): 불러온 뒤에는 다시 켤 때까지 저장하지 않는다 (옛 자료로 덮어쓰지 않게)
  let saveWarned = false; const saveFail = e => { console.warn('[dream-schedule] 저장 실패', e); if (!saveWarned) { saveWarned = true; api.toast('저장하지 못했어요 — 기기 저장 공간을 확인해 주세요', 'err'); } };
  let frozen = false; const stSet = (k, v) => frozen ? Promise.resolve() : api.store.set(k, v).catch(saveFail);
  const BK = async () => { const stores = { worlds: WL }; for (const x of WL.list) if (W[x.id]) stores[wKey(x.id)] = W[x.id]; return { stores }; };
  const RS = async o => { frozen = true; clearTimeout(saveT); for (const [k, v] of Object.entries(o?.stores || {})) await api.store.set(k, v); };

  const h = api.h, U = s => document.createTextNode(String(s ?? ''));
  // 아이콘: Phosphor Icons (Regular, MIT License, phosphoricons.com)
  const PH = {"calendar-blank": "M208,32H184V24a8,8,0,0,0-16,0v8H88V24a8,8,0,0,0-16,0v8H48A16,16,0,0,0,32,48V208a16,16,0,0,0,16,16H208a16,16,0,0,0,16-16V48A16,16,0,0,0,208,32ZM72,48v8a8,8,0,0,0,16,0V48h80v8a8,8,0,0,0,16,0V48h24V80H48V48ZM208,208H48V96H208V208Z", "calendar-check": "M208,32H184V24a8,8,0,0,0-16,0v8H88V24a8,8,0,0,0-16,0v8H48A16,16,0,0,0,32,48V208a16,16,0,0,0,16,16H208a16,16,0,0,0,16-16V48A16,16,0,0,0,208,32ZM72,48v8a8,8,0,0,0,16,0V48h80v8a8,8,0,0,0,16,0V48h24V80H48V48ZM208,208H48V96H208V208Zm-38.34-85.66a8,8,0,0,1,0,11.32l-48,48a8,8,0,0,1-11.32,0l-24-24a8,8,0,0,1,11.32-11.32L116,164.69l42.34-42.35A8,8,0,0,1,169.66,122.34Z", "calendar-dots": "M208,32H184V24a8,8,0,0,0-16,0v8H88V24a8,8,0,0,0-16,0v8H48A16,16,0,0,0,32,48V208a16,16,0,0,0,16,16H208a16,16,0,0,0,16-16V48A16,16,0,0,0,208,32ZM72,48v8a8,8,0,0,0,16,0V48h80v8a8,8,0,0,0,16,0V48h24V80H48V48ZM208,208H48V96H208V208Zm-68-76a12,12,0,1,1-12-12A12,12,0,0,1,140,132Zm44,0a12,12,0,1,1-12-12A12,12,0,0,1,184,132ZM96,172a12,12,0,1,1-12-12A12,12,0,0,1,96,172Zm44,0a12,12,0,1,1-12-12A12,12,0,0,1,140,172Zm44,0a12,12,0,1,1-12-12A12,12,0,0,1,184,172Z", "list": "M224,128a8,8,0,0,1-8,8H40a8,8,0,0,1,0-16H216A8,8,0,0,1,224,128ZM40,72H216a8,8,0,0,0,0-16H40a8,8,0,0,0,0,16ZM216,184H40a8,8,0,0,0,0,16H216a8,8,0,0,0,0-16Z", "clock": "M128,24A104,104,0,1,0,232,128,104.11,104.11,0,0,0,128,24Zm0,192a88,88,0,1,1,88-88A88.1,88.1,0,0,1,128,216Zm64-88a8,8,0,0,1-8,8H128a8,8,0,0,1-8-8V72a8,8,0,0,1,16,0v48h48A8,8,0,0,1,192,128Z", "gear-six": "M128,80a48,48,0,1,0,48,48A48.05,48.05,0,0,0,128,80Zm0,80a32,32,0,1,1,32-32A32,32,0,0,1,128,160Zm109.94-52.79a8,8,0,0,0-3.89-5.4l-29.83-17-.12-33.62a8,8,0,0,0-2.83-6.08,111.91,111.91,0,0,0-36.72-20.67,8,8,0,0,0-6.46.59L128,41.85,97.88,25a8,8,0,0,0-6.47-.6A112.1,112.1,0,0,0,54.73,45.15a8,8,0,0,0-2.83,6.07l-.15,33.65-29.83,17a8,8,0,0,0-3.89,5.4,106.47,106.47,0,0,0,0,41.56,8,8,0,0,0,3.89,5.4l29.83,17,.12,33.62a8,8,0,0,0,2.83,6.08,111.91,111.91,0,0,0,36.72,20.67,8,8,0,0,0,6.46-.59L128,214.15,158.12,231a7.91,7.91,0,0,0,3.9,1,8.09,8.09,0,0,0,2.57-.42,112.1,112.1,0,0,0,36.68-20.73,8,8,0,0,0,2.83-6.07l.15-33.65,29.83-17a8,8,0,0,0,3.89-5.4A106.47,106.47,0,0,0,237.94,107.21Zm-15,34.91-28.57,16.25a8,8,0,0,0-3,3c-.58,1-1.19,2.06-1.81,3.06a7.94,7.94,0,0,0-1.22,4.21l-.15,32.25a95.89,95.89,0,0,1-25.37,14.3L134,199.13a8,8,0,0,0-3.91-1h-.19c-1.21,0-2.43,0-3.64,0a8.08,8.08,0,0,0-4.1,1l-28.84,16.1A96,96,0,0,1,67.88,201l-.11-32.2a8,8,0,0,0-1.22-4.22c-.62-1-1.23-2-1.8-3.06a8.09,8.09,0,0,0-3-3.06l-28.6-16.29a90.49,90.49,0,0,1,0-28.26L61.67,97.63a8,8,0,0,0,3-3c.58-1,1.19-2.06,1.81-3.06a7.94,7.94,0,0,0,1.22-4.21l.15-32.25a95.89,95.89,0,0,1,25.37-14.3L122,56.87a8,8,0,0,0,4.1,1c1.21,0,2.43,0,3.64,0a8.08,8.08,0,0,0,4.1-1l28.84-16.1A96,96,0,0,1,188.12,55l.11,32.2a8,8,0,0,0,1.22,4.22c.62,1,1.23,2,1.8,3.06a8.09,8.09,0,0,0,3,3.06l28.6,16.29A90.49,90.49,0,0,1,222.9,142.12Z", "plus": "M224,128a8,8,0,0,1-8,8H136v80a8,8,0,0,1-16,0V136H40a8,8,0,0,1,0-16h80V40a8,8,0,0,1,16,0v80h80A8,8,0,0,1,224,128Z", "x": "M205.66,194.34a8,8,0,0,1-11.32,11.32L128,139.31,61.66,205.66a8,8,0,0,1-11.32-11.32L116.69,128,50.34,61.66A8,8,0,0,1,61.66,50.34L128,116.69l66.34-66.35a8,8,0,0,1,11.32,11.32L139.31,128Z", "check": "M229.66,77.66l-128,128a8,8,0,0,1-11.32,0l-56-56a8,8,0,0,1,11.32-11.32L96,188.69,218.34,66.34a8,8,0,0,1,11.32,11.32Z", "trash": "M216,48H176V40a24,24,0,0,0-24-24H104A24,24,0,0,0,80,40v8H40a8,8,0,0,0,0,16h8V208a16,16,0,0,0,16,16H192a16,16,0,0,0,16-16V64h8a8,8,0,0,0,0-16ZM96,40a8,8,0,0,1,8-8h48a8,8,0,0,1,8,8v8H96Zm96,168H64V64H192ZM112,104v64a8,8,0,0,1-16,0V104a8,8,0,0,1,16,0Zm48,0v64a8,8,0,0,1-16,0V104a8,8,0,0,1,16,0Z", "pencil-simple": "M227.31,73.37,182.63,28.68a16,16,0,0,0-22.63,0L36.69,152A15.86,15.86,0,0,0,32,163.31V208a16,16,0,0,0,16,16H92.69A15.86,15.86,0,0,0,104,219.31L227.31,96a16,16,0,0,0,0-22.63ZM92.69,208H48V163.31l88-88L180.69,120ZM192,108.68,147.31,64l24-24L216,84.68Z", "caret-left": "M165.66,202.34a8,8,0,0,1-11.32,11.32l-80-80a8,8,0,0,1,0-11.32l80-80a8,8,0,0,1,11.32,11.32L91.31,128Z", "caret-right": "M181.66,133.66l-80,80a8,8,0,0,1-11.32-11.32L164.69,128,90.34,53.66a8,8,0,0,1,11.32-11.32l80,80A8,8,0,0,1,181.66,133.66Z", "caret-down": "M213.66,101.66l-80,80a8,8,0,0,1-11.32,0l-80-80A8,8,0,0,1,53.66,90.34L128,164.69l74.34-74.35a8,8,0,0,1,11.32,11.32Z", "sparkle": "M197.58,129.06,146,110l-19-51.62a15.92,15.92,0,0,0-29.88,0L78,110l-51.62,19a15.92,15.92,0,0,0,0,29.88L78,178l19,51.62a15.92,15.92,0,0,0,29.88,0L146,178l51.62-19a15.92,15.92,0,0,0,0-29.88ZM137,164.22a8,8,0,0,0-4.74,4.74L112,223.85,91.78,169A8,8,0,0,0,87,164.22L32.15,144,87,123.78A8,8,0,0,0,91.78,119L112,64.15,132.22,119a8,8,0,0,0,4.74,4.74L191.85,144ZM144,40a8,8,0,0,1,8-8h16V16a8,8,0,0,1,16,0V32h16a8,8,0,0,1,0,16H184V64a8,8,0,0,1-16,0V48H152A8,8,0,0,1,144,40ZM248,88a8,8,0,0,1-8,8h-8v8a8,8,0,0,1-16,0V96h-8a8,8,0,0,1,0-16h8V72a8,8,0,0,1,16,0v8h8A8,8,0,0,1,248,88Z", "globe-hemisphere-west": "M128,24A104,104,0,1,0,232,128,104.11,104.11,0,0,0,128,24Zm88,104a87.62,87.62,0,0,1-6.4,32.94l-44.7-27.49a15.92,15.92,0,0,0-6.24-2.23l-22.82-3.08a16.11,16.11,0,0,0-16,7.86h-8.72l-3.8-7.86a15.91,15.91,0,0,0-11-8.67l-8-1.73L96.14,104h16.71a16.06,16.06,0,0,0,7.73-2l12.25-6.76a16.62,16.62,0,0,0,3-2.14l26.91-24.34A15.93,15.93,0,0,0,166,49.1l-.36-.65A88.11,88.11,0,0,1,216,128ZM143.31,41.34,152,56.9,125.09,81.24,112.85,88H96.14a16,16,0,0,0-13.88,8l-8.73,15.23L63.38,84.19,74.32,58.32a87.87,87.87,0,0,1,69-17ZM40,128a87.53,87.53,0,0,1,8.54-37.8l11.34,30.27a16,16,0,0,0,11.62,10l21.43,4.61L96.74,143a16.09,16.09,0,0,0,14.4,9h1.48l-7.23,16.23a16,16,0,0,0,2.86,17.37l.14.14L128,205.94l-1.94,10A88.11,88.11,0,0,1,40,128Zm102.58,86.78,1.13-5.81a16.09,16.09,0,0,0-4-13.9,1.85,1.85,0,0,1-.14-.14L120,174.74,133.7,144l22.82,3.08,45.72,28.12A88.18,88.18,0,0,1,142.58,214.78Z", "users": "M117.25,157.92a60,60,0,1,0-66.5,0A95.83,95.83,0,0,0,3.53,195.63a8,8,0,1,0,13.4,8.74,80,80,0,0,1,134.14,0,8,8,0,0,0,13.4-8.74A95.83,95.83,0,0,0,117.25,157.92ZM40,108a44,44,0,1,1,44,44A44.05,44.05,0,0,1,40,108Zm210.14,98.7a8,8,0,0,1-11.07-2.33A79.83,79.83,0,0,0,172,168a8,8,0,0,1,0-16,44,44,0,1,0-16.34-84.87,8,8,0,1,1-5.94-14.85,60,60,0,0,1,55.53,105.64,95.83,95.83,0,0,1,47.22,37.71A8,8,0,0,1,250.14,206.7Z", "user": "M230.92,212c-15.23-26.33-38.7-45.21-66.09-54.16a72,72,0,1,0-73.66,0C63.78,166.78,40.31,185.66,25.08,212a8,8,0,1,0,13.85,8c18.84-32.56,52.14-52,89.07-52s70.23,19.44,89.07,52a8,8,0,1,0,13.85-8ZM72,96a56,56,0,1,1,56,56A56.06,56.06,0,0,1,72,96Z", "cake": "M232,112a24,24,0,0,0-24-24H136V79a32.06,32.06,0,0,0,24-31c0-28-26.44-45.91-27.56-46.66a8,8,0,0,0-8.88,0C122.44,2.09,96,20,96,48a32.06,32.06,0,0,0,24,31v9H48a24,24,0,0,0-24,24v23.33a40.84,40.84,0,0,0,8,24.24V200a24,24,0,0,0,24,24H200a24,24,0,0,0,24-24V159.57a40.84,40.84,0,0,0,8-24.24ZM112,48c0-13.57,10-24.46,16-29.79,6,5.33,16,16.22,16,29.79a16,16,0,0,1-32,0ZM40,112a8,8,0,0,1,8-8H208a8,8,0,0,1,8,8v23.33c0,13.25-10.46,24.31-23.32,24.66A24,24,0,0,1,168,136a8,8,0,0,0-16,0,24,24,0,0,1-48,0,8,8,0,0,0-16,0,24,24,0,0,1-24.68,24C50.46,159.64,40,148.58,40,135.33Zm160,96H56a8,8,0,0,1-8-8V172.56A38.77,38.77,0,0,0,62.88,176a39.69,39.69,0,0,0,29-11.31A40.36,40.36,0,0,0,96,160a40,40,0,0,0,64,0,40.36,40.36,0,0,0,4.13,4.67A39.67,39.67,0,0,0,192,176c.38,0,.76,0,1.14,0A38.77,38.77,0,0,0,208,172.56V200A8,8,0,0,1,200,208Z", "heart": "M178,40c-20.65,0-38.73,8.88-50,23.89C116.73,48.88,98.65,40,78,40a62.07,62.07,0,0,0-62,62c0,70,103.79,126.66,108.21,129a8,8,0,0,0,7.58,0C136.21,228.66,240,172,240,102A62.07,62.07,0,0,0,178,40ZM128,214.8C109.74,204.16,32,155.69,32,102A46.06,46.06,0,0,1,78,56c19.45,0,35.78,10.36,42.6,27a8,8,0,0,0,14.8,0c6.82-16.67,23.15-27,42.6-27a46.06,46.06,0,0,1,46,46C224,155.61,146.24,204.15,128,214.8Z", "star": "M239.18,97.26A16.38,16.38,0,0,0,224.92,86l-59-4.76L143.14,26.15a16.36,16.36,0,0,0-30.27,0L90.11,81.23,31.08,86a16.46,16.46,0,0,0-9.37,28.86l45,38.83L53,211.75a16.38,16.38,0,0,0,24.5,17.82L128,198.49l50.53,31.08A16.4,16.4,0,0,0,203,211.75l-13.76-58.07,45-38.83A16.43,16.43,0,0,0,239.18,97.26Zm-15.34,5.47-48.7,42a8,8,0,0,0-2.56,7.91l14.88,62.8a.37.37,0,0,1-.17.48c-.18.14-.23.11-.38,0l-54.72-33.65a8,8,0,0,0-8.38,0L69.09,215.94c-.15.09-.19.12-.38,0a.37.37,0,0,1-.17-.48l14.88-62.8a8,8,0,0,0-2.56-7.91l-48.7-42c-.12-.1-.23-.19-.13-.5s.18-.27.33-.29l63.92-5.16A8,8,0,0,0,103,91.86l24.62-59.61c.08-.17.11-.25.35-.25s.27.08.35.25L153,91.86a8,8,0,0,0,6.75,4.92l63.92,5.16c.15,0,.24,0,.33.29S224,102.63,223.84,102.73Z", "airplane-tilt": "M185.33,114.21l29.14-27.42.17-.17a32,32,0,0,0-45.26-45.26c0,.06-.11.11-.17.17L141.79,70.67l-83-30.2a8,8,0,0,0-8.39,1.86l-24,24a8,8,0,0,0,1.22,12.31l63.89,42.59L76.69,136H56a8,8,0,0,0-5.65,2.34l-24,24A8,8,0,0,0,29,175.42l36.82,14.73,14.7,36.75.06.16a8,8,0,0,0,13.18,2.47l23.87-23.88A8,8,0,0,0,120,200V179.31l14.76-14.76,42.59,63.89a8,8,0,0,0,12.31,1.22l24-24a8,8,0,0,0,1.86-8.39Zm-.07,97.23-42.59-63.88A8,8,0,0,0,136.8,144c-.27,0-.53,0-.79,0a8,8,0,0,0-5.66,2.35l-24,24A8,8,0,0,0,104,176v20.69L90.93,209.76,79.43,181A8,8,0,0,0,75,176.57l-28.74-11.5L59.32,152H80a8,8,0,0,0,5.66-2.34l24-24a8,8,0,0,0-1.22-12.32L44.56,70.74l13.5-13.49,83.22,30.26a8,8,0,0,0,8.56-2L180.78,52.6A16,16,0,0,1,203.4,75.23l-32.87,30.93a8,8,0,0,0-2,8.56l30.26,83.22Z", "broadcast": "M128,88a40,40,0,1,0,40,40A40,40,0,0,0,128,88Zm0,64a24,24,0,1,1,24-24A24,24,0,0,1,128,152Zm73.71,7.14a80,80,0,0,1-14.08,22.2,8,8,0,0,1-11.92-10.67,63.95,63.95,0,0,0,0-85.33,8,8,0,1,1,11.92-10.67,80.08,80.08,0,0,1,14.08,84.47ZM69,103.09a64,64,0,0,0,11.26,67.58,8,8,0,0,1-11.92,10.67,79.93,79.93,0,0,1,0-106.67A8,8,0,1,1,80.29,85.34,63.77,63.77,0,0,0,69,103.09ZM248,128a119.58,119.58,0,0,1-34.29,84,8,8,0,1,1-11.42-11.2,103.9,103.9,0,0,0,0-145.56A8,8,0,1,1,213.71,44,119.58,119.58,0,0,1,248,128ZM53.71,200.78A8,8,0,1,1,42.29,212a119.87,119.87,0,0,1,0-168,8,8,0,1,1,11.42,11.2,103.9,103.9,0,0,0,0,145.56Z", "arrow-clockwise": "M240,56v48a8,8,0,0,1-8,8H184a8,8,0,0,1,0-16H211.4L184.81,71.64l-.25-.24a80,80,0,1,0-1.67,114.78,8,8,0,0,1,11,11.63A95.44,95.44,0,0,1,128,224h-1.32A96,96,0,1,1,195.75,60L224,85.8V56a8,8,0,1,1,16,0Z", "download-simple": "M224,144v64a8,8,0,0,1-8,8H40a8,8,0,0,1-8-8V144a8,8,0,0,1,16,0v56H208V144a8,8,0,0,1,16,0Zm-101.66,5.66a8,8,0,0,0,11.32,0l40-40a8,8,0,0,0-11.32-11.32L136,124.69V32a8,8,0,0,0-16,0v92.69L93.66,98.34a8,8,0,0,0-11.32,11.32Z", "upload-simple": "M224,144v64a8,8,0,0,1-8,8H40a8,8,0,0,1-8-8V144a8,8,0,0,1,16,0v56H208V144a8,8,0,0,1,16,0ZM93.66,77.66,120,51.31V144a8,8,0,0,0,16,0V51.31l26.34,26.35a8,8,0,0,0,11.32-11.32l-40-40a8,8,0,0,0-11.32,0l-40,40A8,8,0,0,0,93.66,77.66Z", "eye": "M247.31,124.76c-.35-.79-8.82-19.58-27.65-38.41C194.57,61.26,162.88,48,128,48S61.43,61.26,36.34,86.35C17.51,105.18,9,124,8.69,124.76a8,8,0,0,0,0,6.5c.35.79,8.82,19.57,27.65,38.4C61.43,194.74,93.12,208,128,208s66.57-13.26,91.66-38.34c18.83-18.83,27.3-37.61,27.65-38.4A8,8,0,0,0,247.31,124.76ZM128,192c-30.78,0-57.67-11.19-79.93-33.25A133.47,133.47,0,0,1,25,128,133.33,133.33,0,0,1,48.07,97.25C70.33,75.19,97.22,64,128,64s57.67,11.19,79.93,33.25A133.46,133.46,0,0,1,231.05,128C223.84,141.46,192.43,192,128,192Zm0-112a48,48,0,1,0,48,48A48.05,48.05,0,0,0,128,80Zm0,80a32,32,0,1,1,32-32A32,32,0,0,1,128,160Z", "eye-slash": "M53.92,34.62A8,8,0,1,0,42.08,45.38L61.32,66.55C25,88.84,9.38,123.2,8.69,124.76a8,8,0,0,0,0,6.5c.35.79,8.82,19.57,27.65,38.4C61.43,194.74,93.12,208,128,208a127.11,127.11,0,0,0,52.07-10.83l22,24.21a8,8,0,1,0,11.84-10.76Zm47.33,75.84,41.67,45.85a32,32,0,0,1-41.67-45.85ZM128,192c-30.78,0-57.67-11.19-79.93-33.25A133.16,133.16,0,0,1,25,128c4.69-8.79,19.66-33.39,47.35-49.38l18,19.75a48,48,0,0,0,63.66,70l14.73,16.2A112,112,0,0,1,128,192Zm6-95.43a8,8,0,0,1,3-15.72,48.16,48.16,0,0,1,38.77,42.64,8,8,0,0,1-7.22,8.71,6.39,6.39,0,0,1-.75,0,8,8,0,0,1-8-7.26A32.09,32.09,0,0,0,134,96.57Zm113.28,34.69c-.42.94-10.55,23.37-33.36,43.8a8,8,0,1,1-10.67-11.92A132.77,132.77,0,0,0,231.05,128a133.15,133.15,0,0,0-23.12-30.77C185.67,75.19,158.78,64,128,64a118.37,118.37,0,0,0-19.36,1.57A8,8,0,1,1,106,49.79,134,134,0,0,1,128,48c34.88,0,66.57,13.26,91.66,38.35,18.83,18.83,27.3,37.62,27.65,38.41A8,8,0,0,1,247.31,131.26Z", "moon": "M233.54,142.23a8,8,0,0,0-8-2,88.08,88.08,0,0,1-109.8-109.8,8,8,0,0,0-10-10,104.84,104.84,0,0,0-52.91,37A104,104,0,0,0,136,224a103.09,103.09,0,0,0,62.52-20.88,104.84,104.84,0,0,0,37-52.91A8,8,0,0,0,233.54,142.23ZM188.9,190.34A88,88,0,0,1,65.66,67.11a89,89,0,0,1,31.4-26A106,106,0,0,0,96,56,104.11,104.11,0,0,0,200,160a106,106,0,0,0,14.92-1.06A89,89,0,0,1,188.9,190.34Z", "sun": "M120,40V16a8,8,0,0,1,16,0V40a8,8,0,0,1-16,0Zm72,88a64,64,0,1,1-64-64A64.07,64.07,0,0,1,192,128Zm-16,0a48,48,0,1,0-48,48A48.05,48.05,0,0,0,176,128ZM58.34,69.66A8,8,0,0,0,69.66,58.34l-16-16A8,8,0,0,0,42.34,53.66Zm0,116.68-16,16a8,8,0,0,0,11.32,11.32l16-16a8,8,0,0,0-11.32-11.32ZM192,72a8,8,0,0,0,5.66-2.34l16-16a8,8,0,0,0-11.32-11.32l-16,16A8,8,0,0,0,192,72Zm5.66,114.34a8,8,0,0,0-11.32,11.32l16,16a8,8,0,0,0,11.32-11.32ZM48,128a8,8,0,0,0-8-8H16a8,8,0,0,0,0,16H40A8,8,0,0,0,48,128Zm80,80a8,8,0,0,0-8,8v24a8,8,0,0,0,16,0V216A8,8,0,0,0,128,208Zm112-88H216a8,8,0,0,0,0,16h24a8,8,0,0,0,0-16Z", "arrows-left-right": "M213.66,181.66l-32,32a8,8,0,0,1-11.32-11.32L188.69,184H48a8,8,0,0,1,0-16H188.69l-18.35-18.34a8,8,0,0,1,11.32-11.32l32,32A8,8,0,0,1,213.66,181.66Zm-139.32-64a8,8,0,0,0,11.32-11.32L67.31,88H208a8,8,0,0,0,0-16H67.31L85.66,53.66A8,8,0,0,0,74.34,42.34l-32,32a8,8,0,0,0,0,11.32Z", "copy": "M216,32H88a8,8,0,0,0-8,8V80H40a8,8,0,0,0-8,8V216a8,8,0,0,0,8,8H168a8,8,0,0,0,8-8V176h40a8,8,0,0,0,8-8V40A8,8,0,0,0,216,32ZM160,208H48V96H160Zm48-48H176V88a8,8,0,0,0-8-8H96V48H208Z", "info": "M128,24A104,104,0,1,0,232,128,104.11,104.11,0,0,0,128,24Zm0,192a88,88,0,1,1,88-88A88.1,88.1,0,0,1,128,216Zm16-40a8,8,0,0,1-8,8,16,16,0,0,1-16-16V128a8,8,0,0,1,0-16,16,16,0,0,1,16,16v40A8,8,0,0,1,144,176ZM112,84a12,12,0,1,1,12,12A12,12,0,0,1,112,84Z", "chat-circle-dots": "M140,128a12,12,0,1,1-12-12A12,12,0,0,1,140,128ZM84,116a12,12,0,1,0,12,12A12,12,0,0,0,84,116Zm88,0a12,12,0,1,0,12,12A12,12,0,0,0,172,116Zm60,12A104,104,0,0,1,79.12,219.82L45.07,231.17a16,16,0,0,1-20.24-20.24l11.35-34.05A104,104,0,1,1,232,128Zm-16,0A88,88,0,1,0,51.81,172.06a8,8,0,0,1,.66,6.54L40,216,77.4,203.53a7.85,7.85,0,0,1,2.53-.42,8,8,0,0,1,4,1.08A88,88,0,0,0,216,128Z", "book-open-text": "M232,48H160a40,40,0,0,0-32,16A40,40,0,0,0,96,48H24a8,8,0,0,0-8,8V200a8,8,0,0,0,8,8H96a24,24,0,0,1,24,24,8,8,0,0,0,16,0,24,24,0,0,1,24-24h72a8,8,0,0,0,8-8V56A8,8,0,0,0,232,48ZM96,192H32V64H96a24,24,0,0,1,24,24V200A39.81,39.81,0,0,0,96,192Zm128,0H160a39.81,39.81,0,0,0-24,8V88a24,24,0,0,1,24-24h64ZM160,88h40a8,8,0,0,1,0,16H160a8,8,0,0,1,0-16Zm48,40a8,8,0,0,1-8,8H160a8,8,0,0,1,0-16h40A8,8,0,0,1,208,128Zm0,32a8,8,0,0,1-8,8H160a8,8,0,0,1,0-16h40A8,8,0,0,1,208,160Z", "note-pencil": "M229.66,58.34l-32-32a8,8,0,0,0-11.32,0l-96,96A8,8,0,0,0,88,128v32a8,8,0,0,0,8,8h32a8,8,0,0,0,5.66-2.34l96-96A8,8,0,0,0,229.66,58.34ZM124.69,152H104V131.31l64-64L188.69,88ZM200,76.69,179.31,56,192,43.31,212.69,64ZM224,128v80a16,16,0,0,1-16,16H48a16,16,0,0,1-16-16V48A16,16,0,0,1,48,32h80a8,8,0,0,1,0,16H48V208H208V128a8,8,0,0,1,16,0Z", "toggle-right": "M176,56H80a72,72,0,0,0,0,144h96a72,72,0,0,0,0-144Zm0,128H80A56,56,0,0,1,80,72h96a56,56,0,0,1,0,112Zm0-96a40,40,0,1,0,40,40A40,40,0,0,0,176,88Zm0,64a24,24,0,1,1,24-24A24,24,0,0,1,176,152Z", "globe": "M128,24h0A104,104,0,1,0,232,128,104.12,104.12,0,0,0,128,24Zm87.62,96H175.79C174,83.49,159.94,57.67,148.41,42.4A88.19,88.19,0,0,1,215.63,120ZM96.23,136h63.54c-2.31,41.61-22.23,67.11-31.77,77C118.45,203.1,98.54,177.6,96.23,136Zm0-16C98.54,78.39,118.46,52.89,128,43c9.55,9.93,29.46,35.43,31.77,77Zm11.36-77.6C96.06,57.67,82,83.49,80.21,120H40.37A88.19,88.19,0,0,1,107.59,42.4ZM40.37,136H80.21c1.82,36.51,15.85,62.33,27.38,77.6A88.19,88.19,0,0,1,40.37,136Zm108,77.6c11.53-15.27,25.56-41.09,27.38-77.6h39.84A88.19,88.19,0,0,1,148.41,213.6Z"};
  const icon = (name, size = 18) => {
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    s.setAttribute('viewBox', '0 0 256 256'); s.setAttribute('width', String(size)); s.setAttribute('height', String(size)); s.setAttribute('fill', 'currentColor'); s.classList.add('ds-ph');
    p.setAttribute('d', PH[name] || PH.check); s.append(p); return s;
  };

  // ───────── 날짜 · 시간대 ─────────
  const ZONES = [['Asia/Seoul', '서울'], ['Asia/Tokyo', '도쿄'], ['Asia/Shanghai', '베이징 · 상하이'], ['Asia/Taipei', '타이베이'], ['Asia/Hong_Kong', '홍콩'], ['Asia/Singapore', '싱가포르'], ['Asia/Bangkok', '방콕'], ['Asia/Ho_Chi_Minh', '호찌민'], ['Asia/Kolkata', '인도'], ['Asia/Dubai', '두바이'],
    ['Europe/London', '런던'], ['Europe/Paris', '파리 · 베를린'], ['Europe/Moscow', '모스크바'], ['America/New_York', '뉴욕'], ['America/Toronto', '토론토'], ['America/Chicago', '시카고'], ['America/Denver', '덴버'], ['America/Los_Angeles', 'LA'], ['America/Vancouver', '밴쿠버'], ['America/Mexico_City', '멕시코시티'], ['America/Sao_Paulo', '상파울루'], ['Pacific/Honolulu', '하와이'], ['Australia/Sydney', '시드니'], ['Pacific/Auckland', '오클랜드']];
  const zoneName = tz => ZONES.find(z => z[0] === tz)?.[1] || String(tz || '').split('/').pop().replace(/_/g, ' ');
  const okTz = tz => { try { new Intl.DateTimeFormat('en', { timeZone: tz }); return true; } catch { return false; } };
  const fmts = new Map();
  const parts = (ms, tz) => {
    let f = fmts.get(tz); if (!f) { f = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }); fmts.set(tz, f); }
    const o = {}; for (const p of f.formatToParts(new Date(ms))) o[p.type] = p.value;
    const H = +o.hour % 24; return { y: +o.year, m: +o.month, d: +o.day, H, M: +o.minute, key: `${o.year}-${o.month}-${o.day}`, min: H * 60 + +o.minute };
  };
  const offset = (ms, tz) => { const p = parts(ms, tz); return Math.round((Date.UTC(p.y, p.m - 1, p.d, p.H, p.M) - Math.floor(ms / 60000) * 60000) / 60000); };
  const toUtc = (key, min, tz) => { const [y, m, d] = key.split('-').map(Number), g = Date.UTC(y, m - 1, d, 0, min); let t = g - offset(g, tz) * 60000; const o2 = offset(t, tz); return g - o2 * 60000; };
  const pad = n => String(n).padStart(2, '0');
  const keyOf = dt => `${dt.getUTCFullYear()}-${pad(dt.getUTCMonth() + 1)}-${pad(dt.getUTCDate())}`;
  const kDate = k => { const [y, m, d] = k.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)); };
  const addDays = (k, n) => { const d = kDate(k); d.setUTCDate(d.getUTCDate() + n); return keyOf(d); };
  const diffDays = (a, b) => Math.round((kDate(b) - kDate(a)) / 864e5);
  const dowMon = k => (kDate(k).getUTCDay() + 6) % 7;   // 월 = 0
  const dimOf = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();   // m: 1~12
  const hm = m => `${pad(Math.floor(((m % 1440) + 1440) % 1440 / 60))}:${pad(((m % 60) + 60) % 60)}`;
  const toMin = s => { const m = String(s || '').match(/(\d{1,2})\s*[:시.]?\s*(\d{2})?/); return m ? Math.min(1440, +m[1] * 60 + +(m[2] || 0)) : null; };
  const DOW = ['월', '화', '수', '목', '금', '토', '일'], DAY_EN = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const md = k => `${+k.slice(5, 7)}/${+k.slice(8, 10)}`;
  const mdw = k => `${md(k)}(${DOW[dowMon(k)]})`;

  // 한국 공휴일 (2026 · 2027 은 월력요항 기준, 그 밖의 해는 양력 고정 공휴일만)
  const HOL_FIX = { '01-01': '신정', '03-01': '삼일절', '05-01': '노동절', '05-05': '어린이날', '06-06': '현충일', '07-17': '제헌절', '08-15': '광복절', '10-03': '개천절', '10-09': '한글날', '12-25': '성탄절' };
  const HOL_YEAR = {
    2026: { '02-16': '설날 연휴', '02-17': '설날', '02-18': '설날 연휴', '03-02': '대체공휴일', '05-24': '부처님오신날', '05-25': '대체공휴일', '06-03': '지방선거', '08-17': '대체공휴일', '09-24': '추석 연휴', '09-25': '추석', '09-26': '추석 연휴', '10-05': '대체공휴일' },
    2027: { '02-06': '설날 연휴', '02-07': '설날', '02-08': '설날 연휴', '02-09': '대체공휴일', '03-03': '대통령 선거', '05-03': '대체공휴일', '05-13': '부처님오신날', '07-19': '대체공휴일', '08-16': '대체공휴일', '09-14': '추석 연휴', '09-15': '추석', '09-16': '추석 연휴', '10-04': '대체공휴일', '10-11': '대체공휴일', '12-27': '대체공휴일' },
  };
  const holiday = k => HOL_YEAR[+k.slice(0, 4)]?.[k.slice(5)] || HOL_FIX[k.slice(5)] || '';
  // 특별한 날 (설정에서 하나씩 켜고 끈다)
  const nthDow = (y, m, dow, n) => { const first = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7; return `${y}-${pad(m)}-${pad(1 + ((dow - first + 7) % 7) + (n - 1) * 7)}`; };
  const SPECIAL = [['newyear', '새해 첫날', '01-01'], ['valentine', '밸런타인데이', '02-14'], ['white', '화이트데이', '03-14'], ['april', '만우절', '04-01'], ['black', '블랙데이', '04-14'], ['parents', '어버이날', '05-08'], ['teacher', '스승의 날', '05-15'],
    ['mother', '어머니날 (미국)', y => nthDow(y, 5, 6, 2)], ['father', '아버지날 (미국)', y => nthDow(y, 6, 6, 3)], ['halloween', '핼러윈', '10-31'], ['pepero', '빼빼로데이', '11-11'], ['thanks', '추수감사절 (미국)', y => nthDow(y, 11, 3, 4)], ['xmaseve', '크리스마스 이브', '12-24'], ['xmas', '크리스마스', '12-25'], ['nye', '한 해 마지막 날', '12-31']];
  const SPECIAL_ON = ['newyear', 'valentine', 'white', 'halloween', 'pepero', 'xmaseve', 'xmas', 'nye'];
  const special = k => SPECIAL.filter(([id, , when]) => D.cfg.special.includes(id) && (typeof when === 'function' ? when(+k.slice(0, 4)) === k : when === k.slice(5))).map(x => x[1]).join(' · ');
  const isBday = e => /생일|birthday|誕生日|生日/i.test(e.title);

  // ───────── 저장 ─────────
  const PALETTE = ['#e8657a', '#f0a04b', '#d9b43c', '#5fb383', '#45aab8', '#5b8def', '#8c6ff0', '#d16ba5'];
  const STATUS = { online: '온라인', idle: '자리 비움', dnd: '바쁨', offline: '오프라인' };
  const fresh = () => ({ v: 1, cfg: { tz: '', view: 'me', lang: 'auto', conn: '', world: '', inject: true, charAdd: true, holidays: true, special: SPECIAL_ON, show: [], ai: { chat: true, lines: 20, mem: true, lore: false, loreIds: [], persona: true } }, chars: {}, events: [], chats: {}, week: {}, sync: {} });
  // 세계: 캐릭터 · 일정 · 주간이 따로인 스케줄을 여러 개 둔다 (세계마다 위의 자료 한 벌)
  let D = null, W = {}, DID = 'main', WL = { list: [{ id: 'main', name: '기본 세계' }], cur: 'main' }, genLock = 0;
  const wKey = id => id === 'main' ? 'data' : 'data:' + id;
  const arr = (x, d = []) => Array.isArray(x) ? x : d, obj = (x, d = {}) => x && typeof x === 'object' && !Array.isArray(x) ? x : d;
  const norm = v => {
    const f = fresh(); if (!v || typeof v !== 'object') return f;
    const cfg = { ...f.cfg, ...obj(v.cfg) }, ai = { ...f.cfg.ai, ...obj(v.cfg?.ai) };
    cfg.special = arr(cfg.special, f.cfg.special); cfg.show = arr(cfg.show); ai.loreIds = arr(ai.loreIds); cfg.ai = ai;
    const events = arr(v.events).filter(e => e && typeof e === 'object' && typeof e.date === 'string').map(e => ({ ...e, who: arr(e.who) }));
    return { ...f, ...v, cfg, chars: obj(v.chars), events, chats: obj(v.chats), week: obj(v.week), sync: obj(v.sync) };
  };
  const loadW = async id => { let v = null; try { v = await api.store.get(wKey(id)); } catch { } return norm(v); };
  const ready = (async () => { try { const w = await api.store.get('worlds'); if (w?.list?.length) WL = w; } catch { } for (const x of WL.list) W[x.id] = await loadW(x.id); if (!W[WL.cur]) WL.cur = WL.list[0].id; DID = WL.cur; D = W[DID]; })();
  const pend = new Set(); let saveT = 0;
  const flush = () => { for (const id of pend) if (W[id]) stSet(wKey(id), W[id]); pend.clear(); };
  const save = (now = false) => { pend.add(DID); clearTimeout(saveT); if (now) return flush(); saveT = setTimeout(flush, 400); };
  const saveWL = () => stSet('worlds', WL);
  const inWorld = (id, fn) => { const pd = D, pi = DID; D = W[id]; DID = id; try { return fn(); } finally { D = pd; DID = pi; } };
  const worldName = (id = DID) => (hubOn() && hub().get(hidOf(id))?.name) || WL.list.find(x => x.id === id)?.name || '세계';
  // WL.hub: { 드림 월드 세계 id: 스케줄 세계 id }. 연동하면 페르소나 · 세계관 · 캐릭터 메모는 드림 월드 것을 쓰고, 캐릭터는 그 세계 캐릭터 안에서 고른다
  const hub = () => window.__dreamWorld || null;
  const hubOn = () => !!(hub() && WL.hubDone);
  const hidOf = (sid = DID) => Object.keys(WL.hub || {}).find(k => WL.hub[k] === sid) || '';
  const hw = () => hubOn() ? hub().get(hidOf()) : null;   // 지금(inWorld 안이면 그 세계) 스케줄 세계에 붙은 드림 월드 세계
  const worldText = () => { const w = hw(); return w ? w.setting : D.cfg.world || ''; };
  // 대화방의 세계: 드림 월드가 있으면 그 방에 정한 세계 (세계 없음이면 null), 없으면 캐릭터로 찾는다
  const worldOfChat = chat => { if (!hubOn()) return worldFor(chat?.charIds || []); const hid = hub().roomOf(chat?.id), s = hid && WL.hub?.[hid]; return s && W[s] ? s : null; };
  // 이 캐릭터들이 사는 세계 (지금 세계가 먼저). 드림 월드가 있으면 지금 세계만
  const worldFor = ids => { if (hubOn()) return D && ids.some(id => members().includes(id)) ? DID : null; const has = wid => ids.some(id => W[wid]?.chars[id]); return has(DID) ? DID : WL.list.map(x => x.id).find(has) || null; };
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  // 드림랜드가 일정을 읽는 시계 (기기 시간대)
  const phoneTz = () => Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Seoul';
  // pc: 시간은 폰 시계로 · 시간대는 사는 곳 이름으로만 쓴다
  const pc = () => !!D?.cfg.phoneClock;
  const myTz = () => (!pc() && D?.cfg.tz && okTz(D.cfg.tz) ? D.cfg.tz : phoneTz());
  const today = (tz = myTz()) => parts(Date.now(), tz).key;
  const charById = id => (api.data.chars || []).find(c => c.id === id);
  const cfgOf = id => D.chars[id];
  const members = () => { const w = hw(); return Object.keys(D.chars).filter(id => charById(id) && (!w || w.charIds.includes(id))); };
  const tzOf = id => id === 'me' || pc() ? myTz() : (cfgOf(id)?.tz && okTz(cfgOf(id).tz) ? cfgOf(id).tz : myTz());
  // 사는 곳 이름 (pc 이면 정해 둔 시간대는 이름으로만)
  const placeOf = id => zoneName(!pc() ? tzOf(id) : id === 'me' ? (D.cfg.tz && okTz(D.cfg.tz) ? D.cfg.tz : phoneTz()) : (cfgOf(id)?.tz && okTz(cfgOf(id).tz) ? cfgOf(id).tz : phoneTz()));
  const evTz = e => !pc() && e.tz && okTz(e.tz) ? e.tz : myTz();
  const tzWord = tz => pc() ? 'local' : zoneName(tz);
  const colorOf = id => id === 'me' ? D.cfg.meColor || 'var(--accent)' : cfgOf(id)?.color || '#999';
  const nameOf = id => id === 'me' ? '나' : charById(id)?.name || '?';
  const persona = () => hw()?.persona || (api.data.personas || []).find(p => p.id === api.data.settings?.activePersona) || null;
  const userName = () => persona()?.name || api.data.settings?.userNameFallback || 'User';
  const addMember = id => { if (D.chars[id]) return; const used = new Set(Object.values(D.chars).map(c => c.color)); D.chars[id] = { color: PALETTE.find(c => !used.has(c)) || PALETTE[Object.keys(D.chars).length % PALETTE.length], tz: myTz(), lang: 'auto', note: '', overlay: false }; save(); };

  // ───────── 일정 펼치기 ─────────
  // 반복 일정에서 [a, b] (그 일정 시간대의 날짜) 와 겹치는 시작 날짜들
  const starts = (e, a, b) => {
    const len = e.end && e.end > e.date ? diffDays(e.date, e.end) : 0, out = [], lo = addDays(a, -len - 1);
    const push = k => { if (k >= e.date && k <= b && addDays(k, len) >= a) out.push(k); };
    if (e.repeat === 'weekly') { let k = e.date; if (k < lo) k = addDays(k, Math.floor(diffDays(k, lo) / 7) * 7); for (; k <= b; k = addDays(k, 7)) push(k); }
    else if (e.repeat === 'monthly') { const d0 = +e.date.slice(8); let y = +lo.slice(0, 4), m = +lo.slice(5, 7); for (let i = 0; i < 400; i++) { const k = `${y}-${pad(m)}-${pad(Math.min(d0, dimOf(y, m)))}`; if (k > b) break; push(k); if (++m > 12) { m = 1; y++; } } }
    else if (e.repeat === 'yearly') { const mm = +e.date.slice(5, 7), dd = +e.date.slice(8); for (let y = +lo.slice(0, 4); y <= +b.slice(0, 4); y++) push(`${y}-${pad(mm)}-${pad(Math.min(dd, dimOf(y, mm)))}`); }
    else push(e.date);
    return out;
  };
  // 보는 시간대(view) 기준 일정 조각들: { e, key, endKey, from, to, allDay, start(ms), virt? }
  const instances = (a, b, view = myTz()) => {
    const out = [];
    for (const e of D.events) {
      const tz = evTz(e), len = e.end && e.end > e.date ? diffDays(e.date, e.end) : 0;
      for (const k of starts(e, addDays(a, -1), addDays(b, 1))) {
        if (e.allDay || toMin(e.from) == null) { const endKey = addDays(k, len); if (endKey >= a && k <= b) out.push({ e, key: k, endKey, allDay: true, start: toUtc(k, 0, tz), year: k.slice(0, 4) }); continue; }
        const f = toMin(e.from), t = toMin(e.to) ?? f + 60, endK = addDays(k, len + (t <= f && !len ? 1 : 0));
        const s = toUtc(k, f, tz), en = toUtc(endK, t, tz), ps = parts(s, view), pe = parts(en, view);
        if (pe.key >= a && ps.key <= b) out.push({ e, key: ps.key, endKey: pe.min === 0 && pe.key > ps.key ? addDays(pe.key, -1) : pe.key, allDay: false, from: ps.min, to: pe.min, start: s, end: en, srcKey: k });
      }
      // 기념일: 100일 단위 (처음 날을 1일로 센다)
      if (e.kind === 'anniv' && e.marks) for (let n = 100; n <= 36500; n += 100) { const k = addDays(e.date, n - 1); if (k > b) break; if (k >= a) out.push({ e, key: k, endKey: k, allDay: true, start: toUtc(k, 0, tz), virt: `${n}일` }); }
    }
    return out.sort((x, y) => x.start - y.start);
  };
  const instLabel = i => i.virt ? `${i.e.title} ${i.virt}` : i.e.kind === 'anniv' && i.e.repeat === 'yearly' && +i.key.slice(0, 4) > +i.e.date.slice(0, 4) && i.e.count ? `${i.e.title} ${+i.key.slice(0, 4) - +i.e.date.slice(0, 4)}주년` : i.e.title;
  const shown = i => !D.cfg.show.length || i.e.who.some(w => D.cfg.show.includes(w));
  const viewTz = () => D.cfg.view === 'me' || !cfgOf(D.cfg.view) ? myTz() : tzOf(D.cfg.view);

  // ───────── 주간 일정 (드림랜드 캐릭터 일정과 주고받기) ─────────
  // 드림랜드는 폰 시간으로 일정을 본다. 여기서는 캐릭터가 사는 곳 시간으로 들고 있다가, 드림랜드에 쓸 때 내 시간으로 옮긴다
  const dlSched = id => charById(id)?.ext?.dreamSchedule || null;
  const hash = v => { const s = JSON.stringify(v || ''); let x = 0; for (let i = 0; i < s.length; i++) x = (x * 31 + s.charCodeAt(i)) | 0; return x; };
  const delta = id => offset(Date.now(), myTz()) - offset(Date.now(), tzOf(id));   // 캐릭터 시간 + delta = 내 시간
  const dlDelta = id => offset(Date.now(), phoneTz()) - offset(Date.now(), tzOf(id));   // 캐릭터 시간 + dlDelta = 폰 시간 (드림랜드)
  const cleanDay = list => {
    const bs = list.filter(b => b.to > b.from).sort((a, b) => a.from - b.from), out = [];
    for (const b of bs) {
      const last = out[out.length - 1], st = STATUS[b.status] ? b.status : 'online', act = String(b.activity || '').slice(0, 80); if (last && b.from < last.to) b.from = last.to; if (b.to <= b.from) continue;
      if (last && last.to === b.from && last.status === st && last.activity === act) last.to = b.to; else out.push({ from: b.from, to: b.to, status: st, activity: act });
    }
    return out;
  };
  const shiftWeek = (days, dm) => {
    if (!dm) return Array.from({ length: 7 }, (_, i) => cleanDay(((days || [])[i] || []).map(b => ({ ...b }))));
    const out = Array.from({ length: 7 }, () => []), W = 10080;
    (days || []).forEach((d, i) => (d || []).forEach(b => {
      let f = i * 1440 + b.from + dm, t = i * 1440 + b.to + dm; f = ((f % W) + W) % W; t = f + (b.to - b.from);
      while (f < t) { const day = Math.floor(f / 1440) % 7, end = Math.min(t, (Math.floor(f / 1440) + 1) * 1440); out[day].push({ ...b, from: f % 1440, to: (end - 1) % 1440 + 1 }); f = end; }
    }));
    return out.map(cleanDay);
  };
  // 드림랜드 일정에 같이 적어 두는 표시 ds: { w: 쓴 세계, dl: 그때 시차, base: 반복 주간, out: 날짜 일정까지 끼워 실제로 쓴 것 } (base · out 은 폰 시간)
  const markOf = id => { const m = dlSched(id)?.ds; return m && Array.isArray(m.base) && Array.isArray(m.out) ? m : null; };
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  // 드림랜드에서 고친 칸만 week 에 옮긴다. 우리가 끼운 날짜 일정은 빼고, 안 고친 칸은 week 그대로 (드림랜드는 저장할 때 빈틈을 '자유 시간'으로 채우고 글을 60자로 줄인다)
  const mergeDL = (cur, m, week = m.base) => {
    const key = b => b ? `${b.status}|${String(b.activity || '').replace(/\s+/g, ' ').trim().slice(0, 60)}` : '', FREE = 'online|자유 시간';
    const line = day => { const a = Array(1440).fill(null); for (const b of day || []) a.fill(b, b.from, b.to); return a; };
    return Array.from({ length: 7 }, (_, i) => {
      const c = cur?.[i] || [], o = m.out[i] || [], w = week[i] || []; if (same(c, o)) return cleanDay(w.map(b => ({ ...b }))); if (!c.length) return [];
      const C = line(c), O = line(o), B = line(m.base[i]), K = line(w), baseKeys = new Set((m.base[i] || []).map(key)), put = new Set(o.map(key).filter(k => !baseKeys.has(k))), out = [];
      for (let t = 0; t < 1440; t++) {
        const kc = key(C[t]), ko = key(O[t]), free = !kc || kc === FREE;
        const b = kc === ko || put.has(kc) || (free && (!ko || ko !== key(B[t]))) ? K[t] : C[t];
        if (b) out.push({ from: t, to: t + 1, status: b.status, activity: b.activity });
      }
      return cleanDay(out);
    });
  };
  const dlBase = id => { const m = markOf(id), days = dlSched(id)?.days || []; return m ? mergeDL(days, m) : days; };   // 드림랜드 일정에서 우리가 끼운 날짜 일정을 뺀 것
  const weekOf = id => D.week[id] || shiftWeek(dlBase(id), -dlDelta(id));
  const emptyWeek = () => Array.from({ length: 7 }, () => []);
  // 일정 덮어쓰기: 하루치 블록 중 [f, t) 자리를 새 블록으로
  const carve = (day, f, t, blk) => { const out = []; for (const b of day) { if (b.to <= f || b.from >= t) { out.push(b); continue; } if (b.from < f) out.push({ ...b, to: f }); if (b.to > t) out.push({ ...b, from: t }); } out.push({ ...blk, from: f, to: t }); return cleanDay(out); };
  // 상태 반영: 오늘부터 7일 동안의 날짜 일정을 그 요일 칸에 끼워 넣는다 (지난 날은 다음 쓰기에서 저절로 원래대로)
  const overlay = (id, userDays) => {
    const tz = phoneTz(), a = today(tz), b = addDays(a, 6), days = userDays.map(d => d.map(x => ({ ...x })));
    for (const i of instances(a, b, tz)) {
      if (!i.e.who.includes(id) || i.e.kind === 'anniv' || i.virt) continue;
      const others = i.e.who.filter(w => w !== id).map(nameOf), act = i.e.title + (others.length ? ` (${others.join(', ')})` : '');
      if (i.allDay) { for (let k = i.key; k <= i.endKey; k = addDays(k, 1)) { if (k < a || k > b) continue; const di = dowMon(k); days[di] = days[di].map(x => x.status === 'offline' ? x : { ...x, status: i.e.status || x.status, activity: act }); if (!days[di].length) days[di] = [{ from: 0, to: 1440, status: i.e.status || 'dnd', activity: act }]; } continue; }
      for (let k = i.key; k <= i.endKey; k = addDays(k, 1)) {
        if (k < a || k > b) continue;
        const f = k === i.key ? i.from : 0, t = k === parts(i.end, tz).key ? (i.to || 1440) : 1440; if (t <= f) continue;
        days[dowMon(k)] = carve(days[dowMon(k)], f, t, { status: i.e.status || 'dnd', activity: act });
      }
    }
    return days;
  };
  // 드림랜드에 쓰는 모양 (폰 시간 · 상태 반영 포함)
  const dlDays = id => { const days = shiftWeek(weekOf(id), dlDelta(id)); return cfgOf(id)?.overlay ? overlay(id, days) : days; };
  const managed = id => !!(D.week[id] || cfgOf(id)?.overlay);
  const worldsOf = id => WL.list.map(x => x.id).filter(w => W[w] && inWorld(w, () => members().includes(id) && managed(id)));
  // 드림랜드에서 고친 것을 그 일정을 쓴 세계로 받아들인다
  const adopt = (id, cur) => {
    let m = markOf(id);
    if (!m && cur?.days) {   // 1.7.5 까지 쓴 일정: 표시가 없으니 세계마다 남긴 해시로 가린다
      const h0 = hash(cur.days), ws = worldsOf(id);
      if (ws.length === 1 && W[ws[0]].sync[id] && W[ws[0]].sync[id] !== h0) m = inWorld(ws[0], () => { const dl = dlDelta(id), base = shiftWeek(weekOf(id), dl); return { w: ws[0], dl, base, out: cfgOf(id)?.overlay ? overlay(id, base) : base }; });
    }
    if (!m || !cur?.days || same(cur.days, m.out) || !W[m.w]?.chars[id]) return;
    inWorld(m.w, () => { D.week[id] = shiftWeek(mergeDL(cur.days, m, D.week[id] ? shiftWeek(D.week[id], m.dl) : m.base), -m.dl); save(); });
  };
  const syncChar = async id => {
    const ch = charById(id), ws = ch ? worldsOf(id) : []; if (!ws.length) return;
    const cur = ch.ext?.dreamSchedule || null, old = markOf(id); adopt(id, cur);
    // 드림랜드 일정은 캐릭터마다 한 벌뿐이라 지금 세계 것을 쓴다 (지금 세계에 없으면 마지막으로 쓴 세계)
    const w = ws.includes(DID) ? DID : ws.includes(old?.w) ? old.w : ws[0];
    const next = inWorld(w, () => {
      if (!D.week[id]) { D.week[id] = weekOf(id); save(); }
      const dl = dlDelta(id), base = shiftWeek(D.week[id], dl), out = dlDays(id);
      for (const x of Object.values(W)) if (x?.sync?.[id]) delete x.sync[id];
      return { days: out, ds: { w, dl, base, out } };
    });
    if (cur && same(cur.days, next.days) && same(cur.ds, next.ds)) return;
    const prev = ch.ext, mine = { ...(cur || {}), ...next, on: cur?.on ?? true, at: Date.now() };
    ch.ext = { ...(prev || {}), dreamSchedule: mine };
    try { await api.data.save('chars', ch, true); }
    catch (err) { if (ch.ext?.dreamSchedule === mine) ch.ext = prev; saveFail(err); }   // 못 썼으면 되돌려 두고 다음 반영 때 다시 쓴다
  };
  let syncing = null, again = false;
  const syncAll = () => {
    if (!D || frozen) return Promise.resolve(); if (syncing) { again = true; return syncing; }
    return syncing = (async () => { try { do { again = false; for (const id of new Set(WL.list.flatMap(x => Object.keys(W[x.id]?.chars || {})))) await syncChar(id); } while (again && !frozen); } finally { syncing = null; } })();
  };
  // 스케줄에서 뺄 때: 이 세계가 쓴 일정이면 반복 주간만 남기고 표시를 지운다
  const release = async id => {
    const ch = charById(id), m = markOf(id); if (!ch || m?.w !== DID) return;
    const { ds, ...cur } = ch.ext.dreamSchedule; ch.ext = { ...ch.ext, dreamSchedule: { ...cur, days: mergeDL(cur.days, m, D.week[id] ? shiftWeek(D.week[id], m.dl) : m.base), at: Date.now() } };
    try { await api.data.save('chars', ch, true); } catch (err) { saveFail(err); }
  };

  // ───────── 채팅 기억 · 로어북 (AI 짜기 재료) ─────────
  let idb = null;
  const memOf = chatId => (idb ||= new Promise(res => { try { const r = indexedDB.open('dreamland'); r.onsuccess = () => res(r.result); r.onerror = () => res(null); r.onupgradeneeded = () => { try { r.transaction.abort(); } catch { } res(null); }; } catch { res(null); } }))
    .then(db => db && db.objectStoreNames.contains('mem') ? new Promise(res => { try { const q = db.transaction('mem', 'readonly').objectStore('mem').get(chatId); q.onsuccess = () => res(q.result || null); q.onerror = () => res(null); } catch { res(null); } }) : null).catch(() => null);
  const clip = (t, n) => { const s = String(t || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
  const memRows = async (chat, n) => {
    const mem = await memOf(chat.id), out = [], chunks = mem?.chunks?.length ? mem.chunks : mem?.chapters || [], last = chunks[chunks.length - 1], sum = last?.summary || last?.text;
    if (sum) out.push('Earlier: ' + clip(sum, 300)); else if (chat.summary) out.push('Summary: ' + clip(chat.summary, 400));
    (mem?.memories || []).filter(m => m.summary && !m.disabled && !m.retired && m.visibility !== 'private' && m.visibility !== 'secret').slice(-n).forEach(m => out.push('- ' + clip(m.summary, 200)));
    return out;
  };
  const recentLines = async (chat, n) => {
    let list = []; try { list = (await api.data.msgs?.(chat.id)) || []; } catch { }
    const me = (api.data.personas || []).find(p => p.id === chat.personaId)?.name || userName(), out = [];
    for (let i = list.length - 1; i >= 0 && out.length < n; i--) { const m = list[i]; if (!m || m.hidden || m.role === 'system') continue; const t = m.swipes?.[m.sw]?.text ?? m.text ?? ''; if (String(t).trim()) out.push(`${m.role === 'user' ? me : m.name || '?'}: ${clip(t, 220)}`); }
    return out.reverse();
  };
  const inHere = ch => !hubOn() || hub().roomOf(ch.id) === hidOf();   // 드림 월드가 있으면 이 세계 대화방만
  const roomsOf = ids => (api.data.chats || []).filter(ch => !ch.temp && inHere(ch) && (ch.charIds || []).some(id => ids.includes(id))).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  const loreText = (ids, extra) => {
    const books = new Set(D.cfg.ai.loreIds.length ? D.cfg.ai.loreIds : ids.flatMap(id => charById(id)?.loreIds || []));
    const names = ids.map(nameOf).map(s => s.toLowerCase()), hay = (extra + ' ' + names.join(' ')).toLowerCase(), out = []; let used = 0;
    for (const lb of api.data.lore || []) { if (!books.has(lb.id)) continue;
      for (const en of lb.entries || []) { if (en.enabled === false || !en.content) continue;
        if (!en.constant && !(en.keys || []).some(k => k && hay.includes(String(k).toLowerCase()))) continue;
        const t = clip(en.content, 700); if (used + t.length > 4000) return out.join('\n'); out.push(`- ${en.name ? en.name + ': ' : ''}${t}`); used += t.length; } }
    return out.join('\n');
  };
  const sheetOf = id => { const c = charById(id); return clip([c?.description, c?.personality && `Personality: ${c.personality}`, c?.scenario && `Situation: ${c.scenario}`].filter(Boolean).join('\n').replace(/\{\{char\}\}/gi, c?.name || '').replace(/\{\{user\}\}/gi, userName()), 2500) + (hw()?.notes?.[id] ? `\nIn this world: ${clip(hw().notes[id], 600)}` : ''); };
  const weekLine = days => days.map((d, i) => `${DAY_EN[i].slice(0, 3)}: ${d.map(b => `${hm(b.from)}-${b.to >= 1440 ? '24:00' : hm(b.to)} ${b.activity || STATUS[b.status]} (${b.status})`).join('; ') || '-'}`).join('\n');
  // 달력 · 주간 일정 글은 한 언어로 맞춘다 (사람마다 섞이지 않게): 설정한 언어, 「캐릭터 시트 따라가기」면 한국어
  const N_LANG = { ko: 'Korean', en: 'English', ja: 'Japanese', zh: 'Chinese' };
  const oneLang = () => `Write every title and activity in ${N_LANG[D.cfg.lang] || 'Korean'}, for everyone alike — short plain phrases with no time zone notes, no "(LA time)" style tags and no clock times inside the text.`;
  const context = async (ids, { guide = '', a, b, skip = new Set() } = {}) => {
    const now = Date.now(), ai = D.cfg.ai, parts2 = [];
    if (worldText()) parts2.push('## World / setting\n' + clip(worldText(), 2500));
    parts2.push('## People\n' + ids.map(id => `### ${nameOf(id)} — lives in ${placeOf(id)}${pc() ? '' : ` (${tzOf(id)}, UTC${offset(now, tzOf(id)) >= 0 ? '+' : ''}${offset(now, tzOf(id)) / 60})`}, local now ${parts(now, tzOf(id)).key} ${hm(parts(now, tzOf(id)).min)}\n${sheetOf(id) || '(no sheet)'}${cfgOf(id)?.note ? `\nAlways keep in mind: ${cfgOf(id).note}` : ''}`).join('\n\n'));
    if (ai.persona) { const p = persona(); if (p) parts2.push(`## The user ("me", ${userName()}) — lives in ${placeOf('me')}${pc() ? '' : ` (${myTz()})`}\n${clip(p.description, 1200)}`); }
    parts2.push('## Weekly routines (each in their own local time)\n' + ids.map(id => `### ${nameOf(id)}\n${weekLine(weekOf(id))}`).join('\n'));
    if (a && b) { const ev = instances(a, b, myTz()).filter(i => !skip.has(i.e.id) && i.e.who.some(w => ids.includes(w) || w === 'me')); if (ev.length) parts2.push('## Already on the calendar (do not duplicate)\n' + ev.map(i => `- ${i.key}${i.allDay ? '' : ' ' + hm(i.from)}: ${instLabel(i)} — ${i.e.who.map(nameOf).join(', ')}`).join('\n'));
      if (D.cfg.holidays) { const hs = []; for (let k = a; k <= b; k = addDays(k, 1)) if (holiday(k)) hs.push(`${k} ${holiday(k)}`); if (hs.length) parts2.push('## Korean public holidays this period\n' + hs.join('\n')); }
      { const sp = []; for (let k = a; k <= b; k = addDays(k, 1)) if (special(k)) sp.push(`${k} ${special(k)}`); if (sp.length) parts2.push('## Special days this period (people may celebrate)\n' + sp.join('\n')); } }
    const rooms = roomsOf(ids).slice(0, 3);
    if (ai.chat && rooms.length) for (const r of rooms.slice(0, 2)) { const ls = await recentLines(r, Math.max(4, Math.min(60, +ai.lines || 20))); if (ls.length) parts2.push(`## Recent chat in "${r.name || r.charIds.map(nameOf).join(', ')}"\n${ls.join('\n')}`); }
    if (ai.mem && rooms.length) for (const r of rooms) { const ls = await memRows(r, 5); if (ls.length) parts2.push(`## Memories of "${r.name || r.charIds.map(nameOf).join(', ')}"\n${ls.join('\n')}`); }
    if (ai.lore) { const t = loreText(ids, guide); if (t) parts2.push('## World info\n' + t); }
    if (guide.trim()) parts2.push(`## What the user wants (follow it even if it bends the usual pattern)\n${guide.trim()}`);
    return parts2.join('\n\n');
  };
  const connOf = () => (api.data.conns || []).find(c => c.id === D.cfg.conn) || null;
  const T = (feat, fn) => window.__dreamLedger ? window.__dreamLedger.run('드림 스케줄', feat, fn) : fn();   // 토큰 장부 꼬리표 (AI 에게 보내는 글은 그대로)
  const ask = (sys, msg, maxTokens) => { const conn = connOf(); return api.ai.quick(sys, msg, { maxTokens, ...(conn ? { conn } : {}) }); };
  const json = text => { const s = String(text || ''), i = s.indexOf('{'), j = s.lastIndexOf('}'); if (i < 0 || j <= i) throw new Error('형식(JSON)을 찾지 못했어요'); return JSON.parse(s.slice(i, j + 1).replace(/,\s*([}\]])/g, '$1')); };
  const idByName = n => { const s = String(n || '').trim().toLowerCase(); if (['me', 'user', '나', userName().toLowerCase()].includes(s)) return 'me'; return members().find(id => nameOf(id).toLowerCase() === s) || members().find(id => nameOf(id).toLowerCase().includes(s) || s.includes(nameOf(id).toLowerCase())) || null; };
  const timeRange = s => { const m = String(s || '').match(/(\d{1,2}:\d{2})\s*[-~–]\s*(\d{1,2}:\d{2})/); return m ? [toMin(m[1]), toMin(m[2])] : null; };

  // AI 가 준 일정 한 줄 → 저장 꼴
  const toEvent = (x, { tzId, extraWho = [] } = {}) => {
    const who = [...new Set([...(x.who || []).map(idByName), ...extraWho].filter(Boolean))]; if (!who.length) return null;
    const tr = timeRange(x.time), date = String(x.date || '').slice(0, 10); if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
    const kind = x.kind === 'anniv' ? 'anniv' : 'event';
    return { id: uid(), kind, title: clip(x.title, 60) || '일정', date, end: /^\d{4}-\d{2}-\d{2}$/.test(x.end || '') && x.end > date ? x.end : '', allDay: kind === 'anniv' || !tr, from: tr ? hm(tr[0]) : '', to: tr ? (tr[1] >= 1440 ? '24:00' : hm(tr[1])) : '',
      tz: tzOf(tzId && cfgOf(tzId) ? tzId : who[0]), who, repeat: ['weekly', 'monthly', 'yearly'].includes(x.repeat) ? x.repeat : kind === 'anniv' ? 'yearly' : 'none', status: STATUS[x.status] ? x.status : 'dnd', note: clip(x.note, 200), marks: kind === 'anniv' && !!x.marks, count: true, ai: true };
  };

  // AI: 한 달 짜기
  const locked = fn => async (...a) => { genLock++; try { return await fn(...a); } finally { genLock--; if (!genLock && hubOn()) hubSync().then(() => paint()).catch(() => { }); } };   // 짜는 동안 못 따라간 세계를 따라간다
  const genMonth = locked(async (ids, ym, guide, skip) => {
    const a = `${ym}-01`, b = `${ym}-${pad(dimOf(+ym.slice(0, 4), +ym.slice(5, 7)))}`;
    const sys = `You plan a month of dated events for fictional characters who share a life (friends, a crew, a family…), so their schedules line up: shared plans happen to all of them at the same moment, while each still has their own life.

${await context(ids, { guide, a, b, skip })}

Plan ${a} to ${b}. Rules:
- 6 to 16 events: some shared (two or more people), some personal. Birthdays or anniversaries only if the sheets or the user mention them.
- Put "me" in "who" when the user takes part.
- Dates and times are in the local time of the FIRST person in "who" ("me" = the user's time). When people live in different time zones, pick a time that works for all of them and remember the others see it shifted.
- "time" is "HH:MM-HH:MM" (24h) or "" for all-day. "end" is a later date for multi-day events, else "".
- "status" is how reachable they are during it: "dnd" busy, "idle" half-available, "offline" unreachable, "online" free.
- "kind": "event" or "anniv" (birthdays, anniversaries; give these "repeat": "yearly").
- ${oneLang()}
- Fit their routines, jobs and relationships. Nothing dramatic the sheets would not support.

Reply with ONLY one JSON object:
{"events":[{"title":"…","date":"YYYY-MM-DD","end":"","time":"HH:MM-HH:MM","who":["Name","me"],"status":"dnd","kind":"event","repeat":"none","note":"…"}]}`;
    const out = await T('한 달 일정 짜기', () => ask(sys, `Plan ${ym} now.`, 6000));
    return (json(out).events || []).map(x => toEvent(x)).filter(Boolean);
  });;
  // AI: 한 주 같이 짜기 — ① 같이 하는 일 ② 그걸 고정으로 두고 한 사람씩
  // 「(LA 시간대)」「(PST)」「LA time」 같은 시간대 꼬리표는 떼어 낸다
  const TZ_TAG = /\s*[([【]\s*[^()[\]【】]*?(?:시간대|기준|현지|time\s*zone|local time|\btime\b|\b[A-Z]{2,4}T\b|UTC|GMT)[^()[\]【】]*?[)\]】]\s*/gi;
  const tidy = t => String(t || '').replace(TZ_TAG, ' ').replace(/^\s*\d{1,2}:\d{2}\s*[-~–]\s*\d{1,2}:\d{2}\s*/, '').replace(/\s{2,}/g, ' ').trim();
  const parseWeek = out => { const d = json(out).days || {}; return DAY_EN.map(n => cleanDay((d[n] || []).map(b => { const tr = timeRange(b.time); return tr ? { from: tr[0], to: tr[1] <= tr[0] ? 1440 : tr[1], status: b.status, activity: tidy(b.activity) } : null; }).filter(Boolean))); };
  // 같이 하는 일을 각자의 주간에 그대로 박는다 (AI 가 어긋나게 써도 모두 같은 시각 · 같은 일로)
  const flatW = week => week.flatMap((d, i) => (d || []).map(b => ({ ...b, a: i * 1440 + b.from, z: i * 1440 + b.to })));
  const unflatW = list => { const out = emptyWeek(); for (const b of list) { let a = b.a; const z = b.z; while (a < z) { const day = Math.floor(a / 1440) % 7, end = Math.min(z, (Math.floor(a / 1440) + 1) * 1440); out[day].push({ from: a % 1440, to: (end - 1) % 1440 + 1, status: b.status, activity: b.activity }); a = end; } } return out.map(cleanDay); };
  const stampWeek = (week, blocks) => {
    let L = flatW(week);
    for (const s of blocks) for (const [a, z] of s.z > 10080 ? [[s.a, 10080], [0, s.z - 10080]] : [[s.a, s.z]]) {
      L = L.flatMap(b => b.z <= a || b.a >= z ? [b] : [b.a < a ? { ...b, z: a } : null, b.z > z ? { ...b, a: z } : null].filter(Boolean));
      L.push({ a, z, status: s.status, activity: s.activity });
    }
    return unflatW(L);
  };
  const genWeek = locked(async (ids, guide, step) => {
    const ctx = await context(ids, { guide });
    let shared = [];
    if (ids.length > 1) {
      step('같이 하는 일 정하는 중');
      const sys = `You plan the shared weekly routine of people who live together or work together.\n\n${ctx}\n\nList what two or more of them regularly do together each week (joint streams, practice, meals, hangouts…). Times are in the local time of the person named in "tz_of"; it must work for everyone despite time zones. Keep it realistic: 2 to 8 items. Everyone in an item is really free and doing it together at that moment. ${oneLang()}\n\nReply with ONLY one JSON object:\n{"shared":[{"who":["Name","Name"],"day":"Wednesday","time":"22:00-01:00","tz_of":"Name","status":"dnd","activity":"…"}]}`;
      const got = json(await T('주간 · 함께하는 일정', () => ask(sys, 'List the shared routine now.', 2000))).shared || [];
      // 기준 주: 이번 주 월요일 (기준 사람 시간대)
      shared = got.map(s => { const who = [...new Set((s.who || []).map(idByName).filter(x => x && x !== 'me'))], base = idByName(s.tz_of) || who[0], di = DAY_EN.indexOf(s.day), tr = timeRange(s.time); if (who.length < 2 || di < 0 || !tr || !base || base === 'me') return null; return { who, base, di, from: tr[0], to: tr[1], status: STATUS[s.status] ? s.status : 'dnd', activity: clip(tidy(s.activity), 60) }; }).filter(Boolean);
    }
    const res = {}, extra = {};   // extra: 다른 사람 주간에서 나온 「이 사람과 함께」 칸 (그 사람 시간으로 바꿔 둔 것)
    const monOf = id => addDays(today(tzOf(id)), -dowMon(today(tzOf(id))));
    for (const id of ids) {
      step(`${nameOf(id)} 일정 짜는 중`);
      const others0 = ids.filter(x => x !== id);
      const blocks = shared.filter(s => s.who.includes(id)).map(s => {
        const mon = addDays(today(tzOf(s.base)), -dowMon(today(tzOf(s.base)))), k = addDays(mon, s.di), st = toUtc(k, s.from, tzOf(s.base)), dur = ((s.to - s.from) + 1440) % 1440 || 60, p = parts(st, tzOf(id));
        const others = s.who.filter(w => w !== id).map(nameOf).join(', '), a = dowMon(p.key) * 1440 + p.min;
        return { a, z: a + dur, status: s.status, activity: clip(`${s.activity} · ${others}`, 80), line: `${DAY_EN[dowMon(p.key)]} ${hm(p.min)}-${hm((p.min + dur) % 1440)} ${s.activity} with ${others} (${s.status})` };
      });
      const fixed = [...blocks, ...(extra[id] || [])].map(b => b.line);
      const sys = `You plan the ordinary week of ${nameOf(id)}, so that texting them feels like texting someone who has a life of their own.\n\n${ctx}\n\nWrite ${nameOf(id)}'s routine for all seven days, Monday to Sunday, in ${nameOf(id)}'s own local time${pc() ? '' : ` (${tzOf(id)})`}. Rules:\n- Each day is a list of blocks covering 00:00 to 24:00 with no gaps and no overlaps, "HH:MM-HH:MM" 24h. A block past midnight is split at 00:00.\n- 5 to 10 blocks per day; weekdays and days off differ as they would for this person. Sleep fits this person.\n- "status": "online" (free), "idle" (half-available), "dnd" (busy), "offline" (asleep or unreachable).\n${fixed.length ? `- Keep these shared blocks exactly (already converted to ${nameOf(id)}'s time):\n${fixed.map(f => '  - ' + f).join('\n')}\n` : ''}${others0.length ? `- Others planned with ${nameOf(id)}: ${others0.map(nameOf).join(', ')}. Time with them happens in the shared blocks above; any other block where ${nameOf(id)} is with one of them (a call, a meal, gaming…) must carry "with": [their exact names] and "together": what they do, without names. People outside this list (friends, family, coworkers, NPCs) are fine as usual and need no "with".\n` : ''}- ${oneLang()}\n\nReply with ONLY one JSON object:\n{"days":{"Monday":[{"time":"00:00-07:00","status":"offline","activity":"…"}${others0.length ? ',{"time":"22:00-23:00","status":"idle","activity":"…","with":["Name"],"together":"…"}' : ''}],"Tuesday":[]}}`;
      const out = await T('주간 일정 짜기', () => ask(sys, 'Write the week now.', 5000));
      res[id] = parseWeek(out);
      // 함께 하는 칸(with): 같은 시각을 그 사람 주간에도 넣는다. 글은 양쪽 다 「무엇 · 누구」 꼴
      if (others0.length) { const raw = json(out).days || {};
        DAY_EN.forEach((dn, di) => (raw[dn] || []).forEach(b => {
          const mates = [...new Set((Array.isArray(b.with) ? b.with : []).map(idByName).filter(x => others0.includes(x)))], tr = timeRange(b.time); if (!mates.length || !tr) return;
          const dur = ((tr[1] - tr[0]) + 1440) % 1440 || 60, what = clip(tidy(b.together || b.activity), 60), st0 = STATUS[b.status] ? b.status : 'idle';
          const a = di * 1440 + tr[0]; blocks.push({ a, z: a + dur, status: st0, activity: clip(`${what} · ${mates.map(nameOf).join(', ')}`, 80) });
          const st = toUtc(addDays(monOf(id), di), tr[0], tzOf(id));
          for (const m of mates) { const p = parts(st, tzOf(m)), am = dowMon(p.key) * 1440 + p.min, rest = [id, ...mates.filter(x => x !== m)].map(nameOf).join(', ');
            (extra[m] ||= []).push({ a: am, z: am + dur, status: st0, activity: clip(`${what} · ${rest}`, 80), line: `${DAY_EN[dowMon(p.key)]} ${hm(p.min)}-${hm((p.min + dur) % 1440)} ${what} with ${rest} (${st0})` }); }
        })); }
      if (res[id].filter(d => d.length).length < 7) throw new Error(`${nameOf(id)}: 일곱 요일이 다 오지 않았어요. 다시 시도해 주세요`);
      if (blocks.length) res[id] = stampWeek(res[id], blocks);
    }
    // 먼저 짠 사람에게도, 뒤에 짠 사람이 「함께」로 적은 칸을 넣는다
    for (const id of ids) if (extra[id]?.length) res[id] = stampWeek(res[id], extra[id]);
    return res;
  });;

  // ───────── 대화에 알려 주기 ─────────
  const chatNow = chat => { const c = chat?.clock; if (!c || c.mode !== 'story' || !c.at) return Date.now(); return c.flow === 'real' ? c.at + (Date.now() - (c.setAt || Date.now())) : c.at; };
  const injectOn = chat => D.chats[chat.id]?.inject ?? D.cfg.inject;
  const charAddOn = chat => injectOn(chat) && (D.chats[chat.id]?.charAdd ?? D.cfg.charAdd);
  const scheduleNote = (chat, tw = false) => {
    const ids = (chat.charIds || []).filter(id => cfgOf(id)); if (!ids.length) return '';
    const now = chatNow(chat), tz = myTz(), k0 = parts(now, tz).key, a = addDays(k0, -1), b = addDays(k0, 7), user = userName();
    const rows = instances(a, addDays(k0, 14), tz).filter(i => i.e.who.some(w => ids.includes(w)) && (i.key <= b || i.e.kind === 'anniv'));
    const who = i => i.e.who.map(w => w === 'me' ? user : nameOf(w)).join(' & ');
    const when = i => { const d = diffDays(k0, i.key); const rel = d === -1 ? 'yesterday' : d === 0 ? 'today' : d === 1 ? 'tomorrow' : d < 0 ? `${-d} days ago` : `in ${d} days`;
      if (i.allDay) return `${i.key}${i.endKey > i.key ? '~' + i.endKey : ''} (${rel})`;
      const tzE = evTz(i.e), ps = parts(i.start, tzE), pe = parts(i.end, tzE);
      return `${ps.key} ${hm(ps.min)}-${hm(pe.min)} ${tzWord(tzE)} time (${rel})`; };
    const lines = rows.map(i => `- ${when(i)}: ${who(i)} — ${instLabel(i)}${i.e.kind === 'anniv' ? ' [anniversary]' : ''}${i.e.note ? ` (${clip(i.e.note, 80)})` : ''}`);
    const clocks = ids.map(id => { const p = parts(now, tzOf(id)), wk = weekOf(id)[dowMon(p.key)] || [], cur = wk.find(b => b.from <= p.min && p.min < b.to); return `${nameOf(id)}: ${placeOf(id)} ${p.key} ${DAY_EN[dowMon(p.key)].slice(0, 3)} ${hm(p.min)}${cur ? ` — usually ${cur.activity || STATUS[cur.status]} now` : ''}`; });
    for (let k = k0, d = 0; d <= 7; k = addDays(k, 1), d++) { const sp = special(k); if (sp) lines.push(`- ${k} (${d === 0 ? 'today' : d === 1 ? 'tomorrow' : `in ${d} days`}): ${sp} [special day]`); }
    const add = !tw && charAddOn(chat) ? `\n[Adding to the calendar] When you and ${user} actually agree on a plan with a date (or name a day as an anniversary or birthday), add at the very end of your reply one line, unseen by ${user}:\n<schedule-add>{"title":"…","date":"YYYY-MM-DD","end":"","time":"HH:MM-HH:MM or empty","who":["${nameOf(ids[0])}","me"],"kind":"event or anniv"}</schedule-add>\nDates and times in your own local time. Only for real agreements, at most one per reply; never for vague ideas.` : '';
    if (tw) return `Local time: ${clocks.join(' · ')} · ${user}: ${placeOf('me')} ${hm(parts(now, tz).min)}${lines.length ? '\n' + lines.join('\n') : ''}`;
    if (!lines.length && !add && ids.every(id => tzOf(id) === tz)) return '';
    return `[Calendar — facts of their lives; bring them up only when natural]\nLocal time: ${clocks.join(' · ')} · ${user}: ${placeOf('me')} ${hm(parts(now, tz).min)}${lines.length ? '\n' + lines.join('\n') : ''}${add}`;
  };
  // 드림 월드 하루 정리용: 그 세계 그날(YYYY-MM-DD) 일정 글. 일정이 없으면 ''
  const dayFeed = (hid, day) => {
    const sid = WL.hub?.[hid]; if (!sid || !W[sid] || !/^\d{4}-\d\d-\d\d$/.test(day)) return '';
    return inWorld(sid, () => {
      const tz = myTz(), user = userName(), who = i => i.e.who.map(w => w === 'me' ? user : nameOf(w)).join(' & ');
      const when = i => { if (i.allDay) return i.endKey > i.key ? `${i.key}~${i.endKey}` : 'all day'; const tzE = evTz(i.e), ps = parts(i.start, tzE), pe = parts(i.end, tzE); return `${hm(ps.min)}-${hm(pe.min)} ${tzWord(tzE)} time`; };
      const lines = instances(day, day, tz).slice(0, 30).map(i => `- ${when(i)}: ${who(i)} — ${instLabel(i)}${i.e.kind === 'anniv' ? ' [anniversary]' : ''}${i.e.note ? ` (${clip(i.e.note, 80)})` : ''}`);
      const sp = special(day); if (sp) lines.push(`- ${sp} [special day]`);
      return lines.length ? `Calendar for ${day} (planned; it may or may not have happened as planned):\n${lines.join('\n')}` : '';
    });
  };
  api.on('prompt:ready', ev => { if (!D || !ev?.chat) return; const wid = worldOfChat(ev.chat); if (wid) inWorld(wid, () => injectOne(ev)); });
  const injectOne = ({ messages, chat }) => {
    try {
      if (!D || !chat || !Array.isArray(messages) || !injectOn(chat)) return;
      const note = scheduleNote(chat); if (!note) return;
      let at = messages.length; for (let i = messages.length - 1; i >= 0; i--) if (messages[i]?.role === 'user') { at = i; break; }
      messages.splice(at, 0, { role: 'system', content: note });
    } catch (err) { console.warn('[dream-schedule] inject', err); }
  };

  // 캐릭터가 넣으려는 일정: 글에서는 숨기고, 답이 오면 확인 창을 띄운다
  const ADD_RE = /<schedule-add>([\s\S]*?)<\/schedule-add>/gi;
  api.textFilter(t => typeof t === 'string' && t.includes('<schedule-add') ? t.replace(ADD_RE, '').replace(/<schedule-add>[\s\S]*$/i, '').trimEnd() : t);
  const askAdd = (ev, by, wid = DID) => {
    const row = h('div.ds-list', instRow({ e: ev, key: ev.date, endKey: ev.end || ev.date, allDay: ev.allDay, from: toMin(ev.from), to: toMin(ev.to), start: toUtc(ev.date, toMin(ev.from) || 0, ev.tz) }, ev.tz));
    row.querySelector('.ds-ev')?.setAttribute('disabled', '');
    const put = () => { inWorld(wid, () => { D.events.push(ev); save(); }); syncAll(); paint(); api.toast(`「${ev.title}」 넣었어요`); };
    api.modal({ title: `${by}의 일정 제안`, body: h('div.ds-wrap', row, h('p.ds-hint', `${ev.allDay || pc() ? '' : `${zoneName(ev.tz)} 시간 · `}${ev.who.map(nameOf).join(', ')}`)), actions: [
      { label: '무시' },
      { label: '고치고 넣기', onclick: () => { switchWorld(wid); editEvent(null, { fresh: ev }); } },
      { label: '넣기', cls: 'primary', onclick: put }] });
  };
  api.on('message:received', ev => { if (!D || !ev?.chat) return; const wid = hubOn() ? worldOfChat(ev.chat) : worldFor([ev.msg?.charId, ...(ev.chat.charIds || [])].filter(Boolean)); if (wid) inWorld(wid, () => charAddIn(ev, wid)); });
  const charAddIn = ({ msg, chat }, wid) => {
    try {
      if (!D || !msg || !chat) return;
      const text = msg.swipes?.[msg.sw]?.text ?? msg.text ?? ''; if (!text.includes('<schedule-add')) return;
      const sig = `${msg.id}:${msg.sw}:${hash(text)}`; if ((D.seenAdd ||= []).includes(sig)) return;
      D.seenAdd = [...D.seenAdd.slice(-50), sig]; save();
      const speaker = msg.charId && cfgOf(msg.charId) ? msg.charId : idByName(msg.name);
      for (const m of text.matchAll(ADD_RE)) {
        let x; try { x = json(m[1]); } catch { continue; }
        const ev = toEvent(x, { tzId: speaker, extraWho: speaker && speaker !== 'me' && !(x.who || []).length ? [speaker] : [] }); if (!ev) continue;
        ev.ai = false; askAdd(ev, msg.name || nameOf(speaker), wid);
      }
    } catch (err) { console.warn('[dream-schedule] char add', err); }
  };

  // ───────── 화면 ─────────
  const ui = { tab: 'cal', ym: '', day: '', weekIds: null, weekDay: 0, weekLocal: true, weekBase: false };
  let root = null;
  const PAGE_IC = 'skipFwd', PAGE_D = 'M18 5v14M5 5l9 7-9 7z';
  const paint = () => { if (!root || !D) return; const sc = root.querySelector('.ds-body')?.scrollTop || 0; root.replaceChildren(view()); const b = root.querySelector('.ds-body'); if (b) b.scrollTop = sc; };
  const chip = (on, label, onclick, extra = {}) => h('button.ds-chip' + (on ? '.ds-on' : ''), { type: 'button', onclick, ...extra }, ...[].concat(label));
  const dot = (id, size = 8) => h('i.ds-dot', { style: { background: colorOf(id), width: size + 'px', height: size + 'px' } });
  const field = (label, ...kids) => h('label.ds-field', h('span', label), ...kids);
  const sel = (value, opts, onchange) => h('select.ds-in', { onchange: e => onchange(e.target.value) }, opts.map(([v, l]) => h('option', { value: v, selected: v === value }, l)));
  const tzSelect = (value, onchange, extra = []) => sel(value, [...extra, ...ZONES.map(([z, n]) => [z, `${n} (UTC${offset(Date.now(), z) >= 0 ? '+' : ''}${offset(Date.now(), z) / 60})`]), ...(value && !ZONES.some(z => z[0] === value) && !extra.some(x => x[0] === value) ? [[value, value]] : [])], onchange);
  const busy = (title) => { const msg = h('p.ds-hint', '준비 중…'); const m = api.modal({ title, body: h('div.ds-wrap', h('div.ds-spin'), msg) }); return { step: t => { msg.textContent = t; }, close: () => m.close() }; };

  // 일정 편집 창
  const editEvent = (src, { draft = null, onDone, fresh: pre = null } = {}) => {
    const e = src ? { ...src, who: [...src.who] } : pre ? { ...pre, who: [...pre.who] } : { id: uid(), kind: 'event', title: '', date: ui.day || today(), end: '', allDay: true, from: '19:00', to: '21:00', tz: '', who: [], repeat: 'none', status: 'dnd', note: '', marks: false, count: true };
    if (!e.from) e.from = '19:00'; if (!e.to) e.to = '21:00';
    const box = h('div.ds-form');
    const draw = () => {
      const tzList = [...new Set([...e.who.filter(w => w !== 'me').map(tzOf), myTz()])];
      if (!e.tz || !tzList.includes(e.tz)) e.tz = tzList[0];
      box.replaceChildren(
        h('div.ds-chips', chip(e.kind === 'event', '일정', () => { e.kind = 'event'; draw(); }), chip(e.kind === 'anniv', [icon('cake', 14), ' 기념일'], () => { e.kind = 'anniv'; if (e.repeat === 'none') e.repeat = 'yearly'; e.allDay = true; draw(); })),
        field('제목', h('input.ds-in', { value: e.title, placeholder: e.kind === 'anniv' ? '예: Kyra 생일, 데뷔일' : '예: 합방, 부산 여행', oninput: ev => { e.title = ev.target.value; } })),
        field('누구', h('div.ds-chips', [...members(), 'me'].map(id => chip(e.who.includes(id), [dot(id), ' ', nameOf(id)], () => { e.who = e.who.includes(id) ? e.who.filter(x => x !== id) : [...e.who, id]; draw(); })))),
        h('div.ds-row2', field(e.kind === 'anniv' ? '처음 날짜' : '날짜', h('input.ds-in', { type: 'date', value: e.date, onchange: ev => { e.date = ev.target.value || e.date; if (e.end && e.end <= e.date) e.end = ''; draw(); } })),
          e.kind === 'event' && field('끝나는 날 (여러 날이면)', h('input.ds-in', { type: 'date', value: e.end, min: e.date, onchange: ev => { e.end = ev.target.value > e.date ? ev.target.value : ''; } }))),
        e.kind === 'event' && h('label.ds-tog', h('input', { type: 'checkbox', checked: e.allDay, onchange: ev => { e.allDay = ev.target.checked; draw(); } }), h('span', '하루 종일')),
        e.kind === 'event' && !e.allDay && h('div.ds-row2', field('시작', h('input.ds-in', { type: 'time', value: e.from, onchange: ev => { e.from = ev.target.value; } })), field('끝', h('input.ds-in', { type: 'time', value: e.to, onchange: ev => { e.to = ev.target.value; } }))),
        e.kind === 'event' && !e.allDay && !pc() && field('어느 시간 기준', sel(e.tz, tzList.map(z => [z, `${zoneName(z)}${z === myTz() ? ' (내 시간)' : ''} — ${[...members(), 'me'].filter(w => e.who.includes(w) && tzOf(w) === z).map(nameOf).join(', ') || '나'}`]), v => { e.tz = v; })),
        h('div.ds-row2', field('반복', sel(e.repeat, [['none', '안 함'], ['weekly', '매주'], ['monthly', '매달'], ['yearly', '매년']], v => { e.repeat = v; })),
          e.kind === 'event' && field('그동안 상태', sel(e.status, Object.entries(STATUS), v => { e.status = v; }))),
        e.kind === 'anniv' && h('label.ds-tog', h('input', { type: 'checkbox', checked: e.marks, onchange: ev => { e.marks = ev.target.checked; } }), h('span', '100일 단위도 표시', h('small', '처음 날을 1일로 세요'))),
        e.kind === 'anniv' && e.repeat === 'yearly' && h('label.ds-tog', h('input', { type: 'checkbox', checked: e.count !== false, onchange: ev => { e.count = ev.target.checked; } }), h('span', '몇 주년인지 붙이기')),
        field('메모', h('textarea.ds-in', { rows: 2, value: e.note, placeholder: '캐릭터에게도 전해져요', oninput: ev => { e.note = ev.target.value; } })));
    };
    draw();
    const done = () => { onDone?.(); paint(); };
    api.modal({
      title: draft ? 'AI가 짠 일정 고치기' : src ? '일정 고치기' : '일정 추가', body: box,
      actions: [
        ...(src && !draft ? [{ label: '지우기', cls: 'danger', onclick: async () => { if (!(await api.confirm(`「${src.title}」 지울까요?`, '지우기', true))) return false; D.events = D.events.filter(x => x.id !== src.id); save(); syncAll(); done(); } }] : []),
        { label: '취소' },
        { label: draft ? '고치기' : '저장', cls: 'primary', onclick: () => {
          if (!e.title.trim()) { api.toast('제목을 적어 주세요', 'err'); return false; }
          if (!e.who.length) { api.toast('누가 하는지 골라 주세요', 'err'); return false; }
          if (e.allDay || e.kind === 'anniv') { e.allDay = true; }
          e.title = e.title.trim();
          if (draft) { Object.assign(draft, e); done(); return; }
          const i = D.events.findIndex(x => x.id === e.id); if (i >= 0) D.events[i] = e; else D.events.push(e);
          save(); syncAll(); done();
        } },
      ],
    });
  };

  // ── 달력 탭
  const calView = () => {
    const tz = viewTz(), t0 = today(tz);
    if (!ui.ym) ui.ym = t0.slice(0, 7); if (!ui.day) ui.day = t0;
    const y = +ui.ym.slice(0, 4), m = +ui.ym.slice(5, 7), first = `${ui.ym}-01`, lead = dowMon(first), n = dimOf(y, m);
    const a = addDays(first, -lead), cells = Math.ceil((lead + n) / 7) * 7, b = addDays(a, cells - 1);
    const all = instances(a, b, tz).filter(shown), byDay = {};
    for (const i of all) for (let k = i.key < a ? a : i.key; k <= i.endKey && k <= b; k = addDays(k, 1)) (byDay[k] ||= []).push(i);
    const move = d => { const dt = kDate(first); dt.setUTCMonth(dt.getUTCMonth() + d); ui.ym = keyOf(dt).slice(0, 7); paint(); };
    const grid = h('div.ds-grid', DOW.map((d, i) => h('b.ds-dow' + (i === 6 ? '.sun' : i === 5 ? '.sat' : ''), d)),
      Array.from({ length: cells }, (_, i) => {
        const k = addDays(a, i), list = byDay[k] || [], ids = [...new Set(list.flatMap(x => x.e.who))], hol = D.cfg.holidays && holiday(k), sp = special(k);
        const an = list.find(x => x.e.kind === 'anniv'), anC = an ? colorOf(an.e.who[0]) : '';
        return h('button.ds-cell' + (k.slice(0, 7) !== ui.ym ? '.ds-out' : '') + (k === t0 ? '.ds-today' : '') + (k === ui.day ? '.ds-sel' : '') + (hol || dowMon(k) === 6 ? '.ds-red' : '') + (an ? '.ds-anniv' : '') + (sp ? '.ds-spc' : ''),
          { type: 'button', style: an ? { '--an': anC } : {}, onclick: () => { ui.day = k; paint(); } },
          h('span.ds-n', String(+k.slice(8))),
          an && h('span.ds-cake', icon(isBday(an.e) ? 'cake' : 'heart', 12)),
          sp && !an && h('span.ds-spk', icon('star', 9)),
          h('span.ds-dots', ids.slice(0, 5).map(id => dot(id, 6)), ids.length > 5 && h('small', '+')));
      }));
    const dayList = (byDay[ui.day] || []).slice().sort((x, y) => (x.allDay ? 0 : 1) - (y.allDay ? 0 : 1) || (x.from || 0) - (y.from || 0));
    return h('div.ds-col',
      h('div.ds-filter', chip(!D.cfg.show.length, '모두', () => { D.cfg.show = []; save(); paint(); }),
        [...members(), 'me'].map(id => chip(D.cfg.show.includes(id), [dot(id), ' ', nameOf(id)], () => { D.cfg.show = D.cfg.show.includes(id) ? D.cfg.show.filter(x => x !== id) : [...D.cfg.show, id]; save(); paint(); }))),
      h('div.ds-card',
        h('div.ds-mhead', h('button.ds-ib', { type: 'button', onclick: () => move(-1) }, icon('caret-left')), h('b', `${y}년 ${m}월`), h('button.ds-ib', { type: 'button', onclick: () => move(1) }, icon('caret-right')),
          h('span.ds-sp'), h('button.ds-tz', { type: 'button', title: '어느 시간으로 볼지', onclick: ev => api.menu(ev.currentTarget, [{ label: `내 시간 (${zoneName(myTz())})`, ic: 'user', onclick: () => { D.cfg.view = 'me'; save(); paint(); } }, ...members().filter(id => tzOf(id) !== myTz()).map(id => ({ label: `${nameOf(id)} 시간 (${zoneName(tzOf(id))})`, ic: 'lang', onclick: () => { D.cfg.view = id; save(); paint(); } }))]) }, icon('globe-hemisphere-west', 14), U(' ' + (D.cfg.view === 'me' || !cfgOf(D.cfg.view) ? '내 시간' : `${nameOf(D.cfg.view)} 시간`)))),
        grid),
      h('div.ds-card',
        h('div.ds-dhead', h('b', `${+ui.day.slice(5, 7)}월 ${+ui.day.slice(8)}일 ${DOW[dowMon(ui.day)]}요일`), D.cfg.holidays && holiday(ui.day) && h('span.ds-hol', holiday(ui.day)), special(ui.day) && h('span.ds-spl', icon('star', 11), U(' ' + special(ui.day))), h('span.ds-sp'),
          h('button.ds-btn', { type: 'button', onclick: () => editEvent(null) }, icon('plus', 15), '일정')),
        dayList.length ? h('div.ds-list', dayList.map(i => instRow(i, tz))) : h('p.ds-hint', members().length ? '이 날은 일정이 없어요.' : '설정에서 캐릭터를 먼저 넣어 주세요.')),
      h('div.ds-actions', h('button.ds-btn.ds-ai', { type: 'button', onclick: () => monthAI('new') }, icon('sparkle', 15), `${m}월 새로 짜기`), h('button.ds-btn.ds-ai', { type: 'button', onclick: () => monthAI('add') }, icon('plus', 15), '더 짜기')));
  };
  const instRow = (i, tz, onEdit = () => editEvent(D.events.find(x => x.id === i.e.id))) => {
    const tzE = evTz(i.e);
    const time = i.allDay ? (i.endKey > i.key ? `${md(i.key)}~${md(i.endKey)}` : '하루 종일') : `${hm(i.from)}–${hm(i.to)}`;
    const alt = !i.allDay && tzE !== tz ? `${zoneName(tzE)} ${hm(parts(i.start, tzE).min)}` : '';
    const an = i.e.kind === 'anniv';
    return h('button.ds-ev' + (an ? '.ds-anniv' : ''), { type: 'button', style: an ? { '--an': colorOf(i.e.who[0]) } : {}, onclick: onEdit },
      an ? h('span.ds-evic', icon(isBday(i.e) ? 'cake' : 'heart', 18)) : h('span.ds-evbar', { style: { background: colorOf(i.e.who[0]) } }),
      h('span.ds-evt', h('b', U(instLabel(i))), h('small', U([time, alt, i.e.repeat !== 'none' && { weekly: '매주', monthly: '매달', yearly: '매년' }[i.e.repeat], i.e.kind === 'event' && STATUS[i.e.status]].filter(Boolean).join(' · ')))),
      h('span.ds-who', i.e.who.map(w => dot(w, 9))));
  };

  // ── 다가오는 일정 탭
  const upView = () => {
    const tz = myTz(), t0 = today(tz), list = instances(t0, addDays(t0, 90), tz).filter(shown);
    const groups = []; for (const i of list) { const g = groups[groups.length - 1]; if (g && g.k === i.key) g.items.push(i); else groups.push({ k: i.key, items: [i] }); }
    return h('div.ds-col', groups.length ? groups.map(g => h('div.ds-card.ds-up', h('div.ds-uph', h('b', mdw(g.k)), h('span.ds-dd', diffDays(t0, g.k) === 0 ? '오늘' : `D-${diffDays(t0, g.k)}`), D.cfg.holidays && holiday(g.k) && h('span.ds-hol', holiday(g.k)), special(g.k) && h('span.ds-spl', icon('star', 11), U(' ' + special(g.k)))), h('div.ds-list', g.items.map(i => instRow(i, tz)))))
      : h('div.ds-card', h('p.ds-hint', '90일 안에 잡힌 일정이 없어요.')));
  };

  // ── 주간 탭
  const weekView = () => {
    const ms = members(); if (!ui.weekIds && ms.length) ui.weekIds = ms.slice(0, 5);
    const ids = (ui.weekIds || []).filter(id => ms.includes(id)), di = ui.weekDay;
    // 주간 탭은 폰 시간 (= 드림랜드 일정표). 저장은 캐릭터 현지 시간 그대로라 고친 뒤 되돌려 담는다
    const pw = id => shiftWeek(weekOf(id), dlDelta(id));
    const putPw = (id, P) => { D.week[id] = shiftWeek(P, -dlDelta(id)); save(); syncAll(); paint(); };
    const clockName = pc() ? '내 폰 시간' : `내 폰 시간(${zoneName(phoneTz())})`;
    const editBlock = (id, bi) => {
      const P = pw(id), day = P[di], blk = bi >= 0 ? { ...day[bi] } : { from: 9 * 60, to: 10 * 60, status: 'online', activity: '' }, dl = dlDelta(id);
      const f = h('div.ds-form',
        field('하는 일', h('input.ds-in', { value: blk.activity, placeholder: '예: 방송 준비', oninput: ev => { blk.activity = ev.target.value; } })),
        h('div.ds-row2', field('시작', h('input.ds-in', { type: 'time', value: hm(blk.from), onchange: ev => { blk.from = toMin(ev.target.value) ?? blk.from; } })), field('끝', h('input.ds-in', { type: 'time', value: blk.to >= 1440 ? '23:59' : hm(blk.to), onchange: ev => { const v = toMin(ev.target.value); blk.to = v === 1439 ? 1440 : v ?? blk.to; } }))),
        field('상태', sel(blk.status, Object.entries(STATUS), v => { blk.status = v; })),
        h('p.ds-hint', `${clockName}이에요 — 드림랜드 일정표와 같은 시간.${dl ? ` ${placeOf(id)}와는 ${Math.abs(dl / 60)}시간 차이예요.` : ''} 자정을 넘기면 다음 요일에 따로 넣어 주세요.`));
      api.modal({ title: `${nameOf(id)} · ${DOW[di]}요일`, body: f, actions: [
        ...(bi >= 0 ? [{ label: '지우기', cls: 'danger', onclick: () => { day.splice(bi, 1); putPw(id, P); } }] : []),
        { label: '취소' },
        { label: '저장', cls: 'primary', onclick: () => { if (blk.to <= blk.from) { api.toast('끝 시간이 시작보다 늦어야 해요', 'err'); return false; } if (bi >= 0) day.splice(bi, 1); P[di] = carve(day, blk.from, blk.to, blk); putPw(id, P); } }] });
    };
    const copyDay = (id, at) => api.menu(at, DOW.map((d, j) => j === di ? null : { label: `${d}요일에 똑같이`, onclick: () => { const P = pw(id); P[j] = P[di].map(b => ({ ...b })); putPw(id, P); } }).filter(Boolean));
    const anyOv = ids.some(id => cfgOf(id)?.overlay);
    return h('div.ds-col',
      h('div.ds-filter', ms.map(id => chip(ids.includes(id), [dot(id), ' ', nameOf(id)], () => { ui.weekIds = ids.includes(id) ? ids.filter(x => x !== id) : [...ids, id]; paint(); }))),
      h('div.ds-days', DOW.map((d, j) => chip(j === di, d, () => { ui.weekDay = j; paint(); }))),
      h('label.ds-tog.ds-small', h('input', { type: 'checkbox', checked: !ui.weekLocal, onchange: ev => { ui.weekLocal = !ev.target.checked; paint(); } }), h('span', '캐릭터가 사는 곳 시각도 보기')),
      anyOv && h('label.ds-tog.ds-small', h('input', { type: 'checkbox', checked: ui.weekBase, onchange: ev => { ui.weekBase = ev.target.checked; paint(); } }), h('span', '매주 반복 일정만 보기', h('small', '이번 주에만 있는 달력 약속은 숨겨요'))),
      ids.length ? ids.map(id => {
        const P = pw(id), base = P[di] || [], dl = dlDelta(id), from = D.week[id] ? '' : '드림랜드 일정에서 불러옴';
        const day = cfgOf(id)?.overlay && !ui.weekBase ? overlay(id, P)[di] || [] : base;
        const baseIx = b => base.findIndex(x => x.from <= b.from && b.to <= x.to && x.activity === b.activity && x.status === b.status);
        return h('div.ds-card.ds-wk', h('div.ds-wkh', dot(id, 10), h('b', nameOf(id)), h('small', `${placeOf(id)}${dl ? ` · 폰과 ${Math.abs(dl / 60)}시간 차이` : ''}`), h('span.ds-sp'),
            h('button.ds-ib', { type: 'button', title: '다른 요일로 복사', onclick: ev => copyDay(id, ev.currentTarget) }, icon('copy', 16)), h('button.ds-ib', { type: 'button', title: '블록 추가', onclick: () => editBlock(id, -1) }, icon('plus', 16))),
          from && h('p.ds-hint', from),
          day.length ? h('div.ds-blocks', day.map(b => { const bi = baseIx(b), ev = bi < 0;
            return h('button.ds-blk.ds-st-' + b.status, { type: 'button', onclick: () => ev ? api.toast('달력에 넣은 약속이에요. 달력 탭에서 고쳐 주세요') : editBlock(id, bi) },
              h('span.ds-bt', `${hm(b.from)}–${b.to >= 1440 ? '24:00' : hm(b.to)}`), h('span.ds-ba', b.activity || STATUS[b.status]),
              ev ? h('small.ds-bs', '달력 약속') : !ui.weekLocal && dl ? h('small.ds-bm', `${placeOf(id)} ${hm(b.from - dl)}`) : h('small.ds-bs', STATUS[b.status])); })) : h('p.ds-hint', '비어 있어요.'));
      }) : h('div.ds-card', h('p.ds-hint', '위에서 캐릭터를 골라 주세요.')),
      h('div.ds-actions', h('button.ds-btn.ds-ai', { type: 'button', onclick: () => weekAI(ids) }, icon('sparkle', 15), ids.length > 1 ? `${ids.length}명 주간 일정 같이 짜기` : '주간 일정 AI로 짜기')),
      h('p.ds-hint.ds-c', `${clockName} 기준이에요. 드림랜드 캐릭터 일정표와 같은 표라, 여기서 고치면 그대로 들어가요.`));
  };

  // AI 창들
  const guideBox = (title, hint, go, note = '') => {
    const ta = h('textarea.ds-in', { rows: 3, placeholder: hint });
    const ai = D.cfg.ai;
    const tog = (k, label) => h('label.ds-tog.ds-small', h('input', { type: 'checkbox', checked: !!ai[k], onchange: ev => { ai[k] = ev.target.checked; save(); } }), h('span', label));
    api.modal({ title, body: h('div.ds-form', note && h('p.ds-note', note), field('이번에 고려할 것', ta),
      h('div.ds-sub', h('span', '같이 볼 재료'), tog('chat', `최근 대화 ${ai.lines}줄`), tog('mem', '장기기억'), tog('lore', '월드인포'), tog('persona', '내 페르소나'), h('label.ds-tog.ds-small', h('input', { type: 'checkbox', checked: D.cfg.holidays, onchange: ev => { D.cfg.holidays = ev.target.checked; save(); } }), h('span', '한국 공휴일'))),
      h('p.ds-hint', '캐릭터 시트 · 주간 일정 · 이미 잡힌 일정 · 캐릭터별 메모는 늘 들어가요. 재료가 많을수록 토큰이 늘어요.')),
      actions: [{ label: '취소' }, { label: '짜기', cls: 'primary', onclick: () => { go(ta.value); } }] });
  };
  // 새로 짜기: 이 달에 AI가 넣었던 일정(고른 캐릭터가 낀 것)을 지우고 다시. 직접 넣은 일정은 그대로
  const aiMade = (ids, ym) => D.events.filter(e => e.ai && (e.date.slice(0, 7) === ym || (e.end || e.date).slice(0, 7) === ym) && e.who.some(w => ids.includes(w)));
  const monthAI = mode => {
    const ms = members(), picked = D.cfg.show.filter(x => ms.includes(x)), ids = picked.length ? picked : ms; if (!ids.length) return api.toast('설정에서 캐릭터를 먼저 넣어 주세요', 'err');
    const old = mode === 'new' ? aiMade(ids, ui.ym) : [], skip = new Set(old.map(e => e.id)), mon = +ui.ym.slice(5);
    guideBox(`✦ ${mon}월 ${mode === 'new' ? '새로 짜기' : '더 짜기'} · ${ids.map(nameOf).join(', ')}`, mode === 'new' ? '예: 셋째 주 Kyra 생일 파티, 월말에 크루 오프 모임, 합방 3번' : '예: 주말에 하나 더, Renato 개인 일정 위주로', async guide => {
      const b = busy('한 달 짜는 중'); let list;
      try { list = await genMonth(ids, ui.ym, guide, skip); } catch (err) { b.close(); return api.toast('짜지 못했어요: ' + (err?.message || err), 'err'); }
      b.close(); if (!list.length) return api.toast('일정이 비어 돌아왔어요', 'err');
      review(list, old);
    }, mode === 'new' ? (old.length ? `${mon}월에 AI가 넣었던 일정 ${old.length}개를 지우고 새로 짜요. 직접 넣은 일정은 남아요.` : `${mon}월에 AI가 넣은 일정이 없어서 처음부터 짜요.`) : `지금 ${mon}월 일정은 그대로 두고, 겹치지 않게 더 넣어요.`);
  };
  const review = (list, old = []) => {
    const pick = new Set(list.map(x => x.id)), body = h('div.ds-list');
    const draw = () => body.replaceChildren(...list.sort((a, b) => a.date.localeCompare(b.date) || (a.from || '').localeCompare(b.from || '')).map(x => h('div.ds-rv' + (pick.has(x.id) ? '' : '.ds-off'),
      h('input', { type: 'checkbox', checked: pick.has(x.id), onchange: ev => { ev.target.checked ? pick.add(x.id) : pick.delete(x.id); draw(); } }),
      h('button.ds-rvb', { type: 'button', onclick: () => editEvent(x, { draft: x, onDone: draw }) }, h('b', U(`${mdw(x.date)}${x.end ? '~' + md(x.end) : ''} ${x.allDay ? '' : x.from + ' '}${x.title}`)), h('small', U(`${x.who.map(nameOf).join(', ')}${x.allDay ? '' : ` · ${zoneName(x.tz)} 시간`}${x.note ? ' · ' + x.note : ''}`))),
      h('span.ds-who', x.who.map(w => dot(w, 9))))));
    draw();
    api.modal({ title: 'AI가 짠 일정', body: h('div.ds-wrap', h('p.ds-hint', old.length ? `넣으면 예전에 AI가 짠 일정 ${old.length}개는 지워져요. 넣을 것만 남기고, 누르면 고칠 수 있어요.` : '넣을 것만 남기고, 누르면 고칠 수 있어요.'), body),
      actions: [{ label: '버리기' }, { label: old.length ? '바꾸기' : '넣기', cls: 'primary', onclick: () => { const add = list.filter(x => pick.has(x.id)), gone = new Set(old.map(e => e.id)); D.events = D.events.filter(e => !gone.has(e.id)); D.events.push(...add); save(); syncAll(); paint(); api.toast(old.length ? `${old.length}개를 지우고 ${add.length}개 넣었어요` : `${add.length}개 넣었어요`); } }] });
  };
  const weekAI = ids => {
    if (!ids.length) return api.toast('캐릭터를 골라 주세요', 'err');
    guideBox(`✦ 주간 일정 · ${ids.map(nameOf).join(', ')}`, '예: 수요일 밤 합방, Enzo는 새벽형, 주말엔 각자 쉬기', async guide => {
      const b = busy('주간 일정 짜는 중'); let res;
      try { res = await genWeek(ids, guide, b.step); } catch (err) { b.close(); return api.toast('짜지 못했어요: ' + (err?.message || err), 'err'); }
      b.close();
      let cur = ids[0], dd = ui.weekDay; const body = h('div.ds-wrap');
      const draw = () => body.replaceChildren(h('div.ds-filter', ids.map(id => chip(id === cur, [dot(id), ' ', nameOf(id)], () => { cur = id; draw(); }))), h('div.ds-days', DOW.map((d, j) => chip(j === dd, d, () => { dd = j; draw(); }))),
        h('div.ds-blocks', (shiftWeek(res[cur], dlDelta(cur))[dd] || []).map(b2 => h('div.ds-blk.ds-st-' + b2.status, h('span.ds-bt', `${hm(b2.from)}–${b2.to >= 1440 ? '24:00' : hm(b2.to)}`), h('span.ds-ba', b2.activity), h('small.ds-bs', STATUS[b2.status])))));
      draw();
      api.modal({ title: 'AI가 짠 주간 일정', body, actions: [{ label: '버리기' }, { label: '넣기', cls: 'primary', onclick: () => { for (const id of ids) D.week[id] = res[id]; save(); syncAll(); paint(); api.toast('주간 일정을 넣었어요. 주간 탭에서 고칠 수 있어요'); } }] });
    });
  };

  // 색 고르기: 기본 색 + 직접 고르기
  const colorPick = (cur, set, ...pre) => h('div.ds-colors', ...pre, PALETTE.map(p => h('button.ds-sw' + (cur === p ? '.ds-on' : ''), { type: 'button', style: { background: p }, onclick: () => set(p) })),
    h('label.ds-swc' + (cur && !PALETTE.includes(cur) ? '.ds-on' : ''), { title: '직접 고르기', style: { background: cur && !PALETTE.includes(cur) ? cur : 'conic-gradient(red, yellow, lime, cyan, blue, magenta, red)' } }, h('input', { type: 'color', value: /^#[0-9a-f]{6}$/i.test(cur || '') ? cur : '#888888', onchange: ev => set(ev.target.value) })));

  // ── 설정 탭
  const setView = () => {
    const ms = members(), ai = D.cfg.ai;
    const addChar = () => { const w = hw(), rest = (api.data.chars || []).filter(c => !D.chars[c.id] && (!w || w.charIds.includes(c.id))); if (!rest.length) return api.toast(w ? '이 세계 캐릭터는 다 들어가 있어요. 캐릭터는 드림 월드에서 넣어요' : '더 넣을 캐릭터가 없어요');
      let m = null; m = api.modal({ title: '캐릭터 넣기', body: h('div.ds-list', rest.map(c => h('button.ds-pick', { type: 'button', onclick: () => { addMember(c.id); m?.close(); paint(); } }, api.avatar(c, 'sm'), h('span', c.name)))) }); };
    const chats = (api.data.chats || []).filter(c => !c.temp && inHere(c) && (c.charIds || []).some(id => D.chars[id]));
    return h('div.ds-col', worldCard(),
      h('div.ds-card', h('div.ds-title', '나'),
        field('내 색', colorPick(D.cfg.meColor, v => { D.cfg.meColor = v; save(); paint(); }, h('button.ds-sw' + (!D.cfg.meColor ? '.ds-on' : ''), { type: 'button', title: '테마 색', style: { background: 'var(--accent)' }, onclick: () => { D.cfg.meColor = ''; save(); paint(); } }))),
        h('p.ds-hint', '「나」가 낀 일정 · 기념일(내 생일, 사귄 날 같은 것)에 쓰여요. 첫 동그라미는 드림랜드 테마 색이에요.')),
      h('div.ds-card', h('div.ds-title', '캐릭터'),
        ms.length ? ms.map(id => { const c = cfgOf(id); return h('details.ds-mem', h('summary', dot(id, 12), h('b', nameOf(id)), h('small', `${placeOf(id)}${c.overlay ? ' · 달력 약속 넣음' : ''}`), icon('caret-down', 14)),
          h('div.ds-form',
            field('색', colorPick(c.color, v => { c.color = v; save(); paint(); })),
            field('사는 곳', tzSelect(c.tz, v => { c.tz = v; save(); syncAll(); paint(); })),
            field('일정 언어', sel(c.lang || 'auto', [['auto', '전체 설정 따라가기'], ['ko', '한국어'], ['en', 'English'], ['ja', '日本語'], ['zh', '中文']], v => { c.lang = v; save(); })),
            field('늘 고려할 것', h('textarea.ds-in', { rows: 2, value: c.note || '', placeholder: '예: 화요일 휴방, 새벽형, 고양이 키움', onchange: ev => { c.note = ev.target.value; save(); } })),
            h('label.ds-tog', h('input', { type: 'checkbox', checked: !!c.overlay, onchange: async ev => { c.overlay = ev.target.checked; save(); await syncAll(); paint(); } }), h('span', '달력 약속을 드림랜드에도 넣기', h('small', '그날만 드림랜드 일정을 바꿔서 "합방 중" 같은 상태가 떠요. 다음 날 원래대로 돌아와요'))),
            h('div.ds-actions', h('button.ds-btn', { type: 'button', onclick: async () => { if (!(await api.confirm(`${nameOf(id)} — 스케줄에서 뺄까요? 드림랜드에는 반복 주간 일정만 남아요.`, '빼기', true))) return; await release(id); delete D.chars[id]; delete D.week[id]; delete D.sync[id]; save(); await syncAll(); paint(); } }, icon('trash', 14), '빼기')))); })
          : h('p.ds-hint', '스케줄에 쓸 캐릭터를 넣어 주세요.'),
        h('button.ds-btn', { type: 'button', onclick: addChar }, icon('plus', 15), '캐릭터 넣기')),
      h('div.ds-card', h('div.ds-title', '시간 · 언어'),
        h('label.ds-tog', h('input', { type: 'checkbox', checked: !pc(), onchange: ev => { D.cfg.phoneClock = !ev.target.checked; save(); syncAll(); paint(); } }), h('span', '시차 적용', h('small', pc() ? '꺼짐: 모두 내 폰 시간 그대로 살아요. 도시는 AI에게 알려 주는 설정일 뿐이에요' : '켜짐: 사는 곳의 실제 시차를 계산해요. 끄면 모두 내 폰 시간으로 살아요'))),
        field('내가 사는 곳', tzSelect(D.cfg.tz || '', v => { D.cfg.tz = v; save(); syncAll(); paint(); }, [['', `폰 시간 따라가기 (${zoneName(Intl.DateTimeFormat().resolvedOptions().timeZone)})`]])),
        field('일정 언어', sel(D.cfg.lang, [['auto', '한국어 (기본)'], ['ko', '한국어'], ['en', 'English'], ['ja', '日本語'], ['zh', '中文']], v => { D.cfg.lang = v; save(); })),
        h('label.ds-tog', h('input', { type: 'checkbox', checked: D.cfg.holidays, onchange: ev => { D.cfg.holidays = ev.target.checked; save(); paint(); } }), h('span', '한국 공휴일 표시'))),
      h('div.ds-card', h('div.ds-title', '특별한 날'),
        h('p.ds-hint', '켠 날은 달력에 별로 표시되고, 다가오면 캐릭터에게도 알려 줘요. AI로 짤 때도 참고해요.'),
        h('div.ds-chips', SPECIAL.map(([id, label, when]) => chip(D.cfg.special.includes(id), [label, h('small.ds-chd', typeof when === 'function' ? md(when(+today().slice(0, 4))) : md('0000-' + when))], () => { D.cfg.special = D.cfg.special.includes(id) ? D.cfg.special.filter(x => x !== id) : [...D.cfg.special, id]; save(); paint(); })))),
      h('div.ds-card', h('div.ds-title', '대화에 알려 주기'),
        h('p.ds-hint', '그 방 캐릭터의 어제 · 오늘 · 다가오는 일정과 현지 시각을 몇 줄로 넣어요. 방마다 채팅 화면의 스케줄 칸에서도 켜고 끌 수 있어요.'),
        h('label.ds-tog', h('input', { type: 'checkbox', checked: D.cfg.inject, onchange: ev => { D.cfg.inject = ev.target.checked; save(); paint(); } }), h('span', '처음에는 켜 두기', h('small', '따로 정하지 않은 방'))),
        h('label.ds-tog', h('input', { type: 'checkbox', checked: D.cfg.charAdd, onchange: ev => { D.cfg.charAdd = ev.target.checked; save(); paint(); } }), h('span', '캐릭터가 일정 넣기 (처음에는 켜 두기)', h('small', '약속이 정해지면 캐릭터가 일정을 넣자고 하고, 넣기 전에 확인 창이 떠요. 대화에 지시 몇 줄이 더 들어가요'))),
        chats.length ? h('div.ds-list', chats.map(c => h('label.ds-tog.ds-small', h('input', { type: 'checkbox', checked: injectOn(c), onchange: ev => { D.chats[c.id] = { ...(D.chats[c.id] || {}), inject: ev.target.checked }; save(); } }), h('span', c.name || (c.charIds || []).map(nameOf).join(', '))))) : null),
      h('div.ds-card', h('div.ds-title', 'AI로 짜기'),
        field('API 연결', sel(D.cfg.conn, [['', '드림랜드 보조 연결'], ...(api.data.conns || []).map(c => [c.id, c.name || c.model || c.id])], v => { D.cfg.conn = v; save(); })),
        field('최근 대화 줄 수', h('input.ds-in', { type: 'number', min: 4, max: 60, value: ai.lines, onchange: ev => { ai.lines = Math.max(4, Math.min(60, +ev.target.value || 20)); save(); } })),
        h('label.ds-tog', h('input', { type: 'checkbox', checked: ai.lore, onchange: ev => { ai.lore = ev.target.checked; save(); paint(); } }), h('span', '월드인포 넣기', h('small', '항상 켜진 항목과, 캐릭터 이름 · 적은 내용에 걸리는 항목만'))),
        ai.lore && h('div.ds-sub', h('span', '로어북 (안 고르면 캐릭터에 붙은 것)'), h('div.ds-chips', (api.data.lore || []).map(l => chip(ai.loreIds.includes(l.id), l.name, () => { ai.loreIds = ai.loreIds.includes(l.id) ? ai.loreIds.filter(x => x !== l.id) : [...ai.loreIds, l.id]; save(); paint(); }))))),
      h('div.ds-card', h('div.ds-title', '백업'),
        h('div.ds-actions',
          h('button.ds-btn', { type: 'button', onclick: () => { const a = h('a', { href: URL.createObjectURL(new Blob([JSON.stringify(D, null, 1)], { type: 'application/json' })), download: `dream-schedule-${today()}.json` }); document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); }   /* 화면에 붙여야 폰 앱에서도 내려받는다 (다이어리와 같은 방식) */ }, icon('download-simple', 15), '내보내기'),
          h('button.ds-btn', { type: 'button', onclick: () => { const inp = h('input', { type: 'file', accept: '.json,application/json', onchange: async () => { try { const v = JSON.parse(await inp.files[0].text()); if (!v || !Array.isArray(v.events)) throw new Error(); if (!(await api.confirm('지금 스케줄을 이 파일로 바꿀까요?', '바꾸기', true))) return; D = W[DID] = norm(v); save(true); syncAll(); paint(); api.toast('불러왔어요'); } catch { api.toast('스케줄 파일이 아니에요', 'err'); } } }); inp.click(); } }, icon('upload-simple', 15), '불러오기'))),
      h('p.ds-foot', `드림 스케줄 ${manifest.version}`));
  };

  // ── 세계 ──
  const dropWorld = id => {
    if (!W[id]) return; if (genLock && id === DID) throw new Error('busy');
    WL.list = WL.list.filter(x => x.id !== id); delete W[id]; pend.delete(id); stSet(wKey(id), null);
    for (const k of Object.keys(WL.hub || {})) if (WL.hub[k] === id) delete WL.hub[k];
    if (DID === id) { if (!WL.list.length) WL.list.push({ id: 'w' + uid(), name: '기본 세계' }); const next = WL.list[0].id; W[next] ||= fresh(); WL.cur = next; DID = next; D = W[next]; ui.tab = 'cal'; ui.weekIds = null; }
    saveWL(); syncAll(); paint();
  };
  // 드림 월드 세계에 붙은 스케줄 세계 (없으면 새로 만들고 그 세계 캐릭터를 넣는다)
  const ensure = w => {
    let s = WL.hub?.[w.id]; if (s && W[s]) return s;
    s = w.id; if (!W[s]) { W[s] = fresh(); inWorld(s, () => { w.charIds.filter(id => charById(id)).forEach(addMember); save(); }); }
    if (!WL.list.some(x => x.id === s)) WL.list.push({ id: s, name: w.name });
    (WL.hub ||= {})[w.id] = s; saveWL(); return s;
  };
  let hubReg = false, hubUnreg = null, offNote = false;
  // 드림 월드와 맞춘다: 처음 한 번 스케줄 세계를 옮기고, 지운 세계 처리를 맡기고, 지금 세계를 따라간다. 드림 월드가 있으면 true
  const hubSync = async () => {
    const H = hub(); if (!H) return false;
    try { await H.ready(); } catch { }
    if (!WL.hubDone) {
      const ids = H.adopt(WL.list.map(x => inWorld(x.id, () => ({ name: x.name, setting: D.cfg.world || '', personaId: api.data.settings?.activePersona || '', charIds: members() }))));
      WL.hub = {}; ids.forEach((hid, i) => { if (hid && !WL.hub[hid]) WL.hub[hid] = WL.list[i].id; }); WL.hubDone = true; saveWL();
    }
    if (!hubReg) { hubReg = true; const un = H.register({ id: 'dream-schedule', name: '스케줄 (일정 · 캐릭터)', backup: BK, restore: RS, dayFeed, count: hid => { const w = W[WL.hub?.[hid]]; return w ? w.events.length + Object.keys(w.chars).length : 0; }, remove: hid => { const s = WL.hub?.[hid]; if (s) dropWorld(s); } }); hubUnreg = typeof un === 'function' ? un : null; }
    const cur = H.current(); if (cur) { const s = ensure(cur); if (s !== DID && !genLock) switchWorld(s); }
    return true;
  };
  // 다른 세계에서 옮겨 온 캐릭터: 옛 세계(그 캐릭터가 더는 없는 드림 월드 세계)에 남은 일정 · 주간 시간표를 가져올지 한 번 묻는다.
  // 혼자(나와) 잡힌 일정은 옮기고, 옛 세계에 남은 다른 캐릭터와 같이 잡힌 일정은 양쪽에 남긴다 (새 세계엔 복사, 옛 세계에선 이 캐릭터만 뺀다)
  let moveAsking = false;
  const offerMoves = async () => {
    const H = hub(); if (!hubOn() || moveAsking || genLock) return;
    const cur = H.current(); if (!cur) return; const to = WL.hub?.[cur.id]; if (!to || !W[to]) return;
    const T = W[to], found = [];
    for (const [hid, src] of Object.entries(WL.hub || {})) {
      const S = W[src]; if (src === to || !S) continue;
      const hw0 = H.get(hid);
      for (const id of cur.charIds) {
        if (!charById(id) || (hw0 && hw0.charIds.includes(id)) || (T.moveAsked || {})[src + '|' + id]) continue;   // 옛 세계에도 아직 있으면 옮긴 게 아니다
        const evs = S.events.filter(e => e.who.includes(id)), wk = !!S.week[id];
        if (evs.length || wk) found.push({ src, hid, id, evs, wk });
      }
    }
    if (!found.length) return;
    moveAsking = true;
    try {
      for (const src of [...new Set(found.map(f => f.src))]) {
        const fs = found.filter(f => f.src === src), S = W[src], from = H.get(fs[0].hid)?.name || WL.list.find(x => x.id === src)?.name || '다른 세계';
        const n = new Set(fs.flatMap(f => f.evs.map(e => e.id))).size, names = fs.map(f => charById(f.id)?.name).join(', ');
        const ans = await new Promise(res => api.modal({ title: '일정 가져오기', body: h('p.ds-hint', `「${from}」에 ${names}님의 ${[n ? `일정 ${n}개` : '', fs.some(f => f.wk) ? '주간 시간표' : ''].filter(Boolean).join(' · ')}가 남아 있어요. 「${cur.name}」(으)로 가져올까요?\n다른 캐릭터와 같이 잡힌 일정은 양쪽에 남겨요.`),
          actions: [{ label: '나중에', onclick: () => res('later') }, { label: '안 가져오기', onclick: () => res('no') }, { label: '가져오기', cls: 'primary', onclick: () => res('yes') }], onClose: () => res('later') }));
        if (ans === 'later') continue;
        T.moveAsked ||= {}; for (const f of fs) T.moveAsked[src + '|' + f.id] = Date.now();
        if (ans === 'yes') {
          const ids = new Set(fs.map(f => f.id)), stay = new Set((H.get(fs[0].hid)?.charIds || []));
          for (const id of ids) {
            inWorld(to, () => addMember(id));
            const sc = S.chars[id]; if (sc) T.chars[id] = { ...sc, color: T.chars[id]?.color || sc.color };
            if (S.week[id]) { T.week[id] = S.week[id]; delete S.week[id]; }
            if (S.sync?.[id]) { (T.sync ||= {})[id] = S.sync[id]; delete S.sync[id]; }
            delete S.chars[id];
          }
          const keep = [];
          for (const e of S.events) {
            if (!e.who.some(w => ids.has(w))) { keep.push(e); continue; }
            const others = e.who.filter(w => w !== 'me' && !ids.has(w) && stay.has(w));
            if (!others.length) { T.events.push(e); continue; }   // 옮기기
            T.events.push({ ...e, id: uid(), who: e.who.filter(w => w === 'me' || ids.has(w)) });   // 새 세계엔 이 캐릭터 일정으로
            keep.push({ ...e, who: e.who.filter(w => !ids.has(w)) });   // 옛 세계엔 남은 캐릭터 일정으로
          }
          S.events = keep;
          api.toast(`${names}님 일정을 가져왔어요`);
        }
        inWorld(src, () => save()); inWorld(to, () => save());
      }
    } finally { moveAsking = false; }
    syncAll(); paint();
  };
  const onHub = () => { hubSync().then(() => { paint(); if (root) offerMoves(); }); };   // 스케줄 화면을 보고 있을 때만 묻는다
  window.addEventListener('dreamworld:change', onHub);
  const switchWorld = id => { if (!W[id] || id === DID) return true; if (genLock) { api.toast('AI가 일정을 짜는 중이라 세계를 바꿀 수 없어요', 'err'); return false; } save(); WL.cur = id; DID = id; D = W[id]; saveWL(); ui.weekIds = null; syncAll(); paint(); return true; };
  const newWorld = () => {
    const name = h('input.ds-in', { placeholder: '세계 이름 (예: 마법학교, 아이돌 AU)' }), picked = new Set();
    const box = h('div.ds-chips'); const draw = () => box.replaceChildren(...(api.data.chars || []).map(c => h('button.ds-chip' + (picked.has(c.id) ? '.ds-on' : ''), { type: 'button', onclick: () => { picked.has(c.id) ? picked.delete(c.id) : picked.add(c.id); draw(); } }, c.name))); draw();
    const world = h('textarea.ds-in', { rows: 3, placeholder: '세계관 (선택) · AI가 일정을 짤 때 참고해요' });
    api.modal({ title: '새 세계', body: h('div.ds-form', name, h('small.ds-hint', '이 세계의 캐릭터'), box, world),
      actions: [{ label: '취소' }, { label: '만들기', cls: 'primary', onclick: () => { const n = name.value.trim(); if (!n) { api.toast('세계 이름을 적어 주세요', 'err'); return false; } if (genLock) { api.toast('AI가 일정을 짜는 중이에요', 'err'); return false; } const id = 'w' + uid(); W[id] = fresh(); W[id].cfg.world = world.value.trim(); inWorld(id, () => { picked.forEach(addMember); save(); }); WL.list.push({ id, name: n }); saveWL(); switchWorld(id); } }] });
  };
  const worldMenu = () => {
    if (hubOn()) return hub().open();   // 세계는 드림 월드에서 고르고 만든다
    let m = null;
    m = api.modal({ title: '세계', body: h('div.ds-list', ...WL.list.map(x => h('button.ds-wpick' + (x.id === DID ? '.ds-on' : ''), { type: 'button', onclick: () => { m?.close(); switchWorld(x.id); } }, icon('globe', 18), h('span', U(x.name), h('small', `캐릭터 ${Object.keys(W[x.id]?.chars || {}).length}명 · 일정 ${W[x.id]?.events.length || 0}개`)), x.id === DID ? icon('check', 18) : null)),
      h('button.ds-wpick', { type: 'button', onclick: () => { m?.close(); newWorld(); } }, icon('plus', 18), h('span', '새 세계 만들기'))),
      actions: [{ label: '이 세계 설정', onclick: () => { ui.tab = 'set'; paint(); } }, { label: '닫기', cls: 'primary' }] });
  };
  const worldCard = () => h('div.ds-card', h('div.ds-title', '세계'),
    h('p.ds-hint', hubOn() ? '일정 · 기념일 · 주간이 세계마다 따로예요. 세계 이름 · 세계관 · 페르소나 · 캐릭터는 드림 월드에서 정하고, 대화방을 열면 그 방의 세계로 바뀌어요. 한 캐릭터가 여러 세계에 있으면 드림랜드 상태(주간)는 지금 열린 세계 것을 따라요.' : '캐릭터 · 일정 · 기념일 · 주간이 세계마다 따로예요. 위의 세계 단추로 바꿔요. 한 캐릭터를 여러 세계에 넣으면 드림랜드 상태(주간)는 지금 열린 세계 것을 따라요.'),
    hubOn() ? h('button.ds-btn', { type: 'button', onclick: () => hub().open() }, icon('globe', 14), '드림 월드 열기') : null,
    hubOn() ? null : h('label.ds-field', h('span', '세계 이름'), h('input.ds-in', { value: worldName(), onchange: e => { const v = e.target.value.trim(); if (!v) return; WL.list.find(x => x.id === DID).name = v; saveWL(); paint(); } })),
    hubOn() ? null : h('label.ds-field', h('span', '세계관 (AI가 일정을 짤 때 참고해요)'), h('textarea.ds-in', { rows: 3, value: D.cfg.world || '', onchange: e => { D.cfg.world = e.target.value.trim(); save(); } })),
    !hubOn() && WL.list.length > 1 ? h('button.ds-btn', { type: 'button', onclick: async () => { if (genLock) return api.toast('AI가 일정을 짜는 중이에요', 'err'); if (!(await api.confirm(`「${worldName()}」 세계를 지울까요? 이 세계의 일정 · 주간이 모두 지워져요.`, '지우기', true))) return; dropWorld(DID); } }, icon('trash', 14), '이 세계 지우기') : null);
  const TABS = [['cal', '달력', 'calendar-blank'], ['up', '다가오는', 'list'], ['week', '주간', 'clock'], ['set', '설정', 'gear-six']];
  const view = () => h('div.ds',
    h('div.ds-top', h('h2', icon('calendar-dots', 22), '드림 스케줄', h('button.ds-wbtn', { type: 'button', onclick: worldMenu }, icon('globe', 14), h('span', U(worldName())), icon('caret-down', 12))), h('div.ds-tabs', TABS.map(([k, l, ic]) => h('button.ds-tab' + (ui.tab === k ? '.ds-on' : ''), { type: 'button', onclick: () => { ui.tab = k; paint(); } }, icon(ic, 16), l)))),
    h('div.ds-body', ui.tab === 'cal' ? calView() : ui.tab === 'up' ? upView() : ui.tab === 'week' ? weekView() : setView()));
  const PID = api.page({ id: 'main', label: '스케줄', icon: PAGE_IC, render: async r => {
    root = r; await ready;
    const on = await hubSync();
    // 지금 세계가 없으면 고르게 한다 (안 고르면 드림 월드가 뒤로 보낸다)
    if (on && !hub().current()) { if (!(await hub().pick('스케줄')) || root !== r) return; await hubSync(); }
    if (!on && WL.hubDone && !offNote) { offNote = true; api.toast(`드림 월드가 꺼져 있어서 마지막 세계 「${worldName()}」(으)로 켰어요`); }
    paint(); if (on) offerMoves(); } });
  api.on('route', p => { if (p !== PID) root = null; });

  // 채팅 화면 스케줄 칸: 이 방에 알려 줄지 · 오늘 일정
  api.panel({ id: 'sched', title: '스케줄', icon: 'star', render: chat => {
    const box = h('div.ds-panel');
    const draw = () => { if (!D || !chat) return; const wid = worldOfChat(chat) || (hubOn() ? null : DID); if (!wid) return box.replaceChildren(h('p.ds-hint', '이 방은 「세계 없음」이라 스케줄을 알려 주지 않아요. 세계는 드림 월드에서 정해요.')); inWorld(wid, () => drawIn(wid)); };
    const drawIn = wid => { const run = fn => ev => inWorld(wid, () => fn(ev));
      const ids = (chat.charIds || []).filter(id => cfgOf(id)), tz = myTz(), k = today(tz), list = instances(k, addDays(k, 3), tz).filter(i => i.e.who.some(w => ids.includes(w)));
      box.replaceChildren(
        h('label.ds-tog', h('input', { type: 'checkbox', checked: injectOn(chat), onchange: run(ev => { D.chats[chat.id] = { ...(D.chats[chat.id] || {}), inject: ev.target.checked }; save(); setTimeout(draw); }) }), h('span', '이 방에 일정 알려 주기', h('small', '어제 · 오늘 · 다가오는 일정과 캐릭터 현지 시각'))),
        injectOn(chat) && h('label.ds-tog', h('input', { type: 'checkbox', checked: charAddOn(chat), onchange: run(ev => { D.chats[chat.id] = { ...(D.chats[chat.id] || {}), charAdd: ev.target.checked }; save(); setTimeout(draw); }) }), h('span', '캐릭터가 일정 넣기', h('small', '대화에서 약속이 정해지면 캐릭터가 일정을 넣자고 하고, 확인 창이 떠요'))),
        ids.length ? h('div.ds-list', list.length ? list.map(i => instRow(i, tz, () => { if (!switchWorld(wid)) return; editEvent(D.events.find(x => x.id === i.e.id), { onDone: draw }); })) : h('p.ds-hint', '오늘부터 3일 동안 일정이 없어요.')) : h('p.ds-hint', '이 방 캐릭터가 스케줄에 없어요. 스케줄 설정에서 넣어 주세요.'),
        ids.length > 0 && h('div.ds-hint', ids.map(id => `${nameOf(id)} ${placeOf(id)} ${hm(parts(Date.now(), tzOf(id)).min)}`).join(' · ')),
        WL.list.length > 1 ? h('p.ds-hint', `세계: ${worldName(wid)}`) : null,
        h('button.ds-btn', { type: 'button', onclick: () => { switchWorld(wid); api.go(PID); } }, icon('calendar-blank', 15), '스케줄 열기'));
    };
    ready.then(draw); return box;
  } });

  // 다른 확장(내 편의 도구 책상 카드)에서 쓰는 요약
  window.__dreamSchedule = {
    desk: () => { if (!D) return null; const tz = myTz(), k = today(tz); return { key: k, items: instances(k, addDays(k, 30), tz).slice(0, 6).map(i => ({ id: i.e.id, key: i.key, dday: diffDays(k, i.key), title: instLabel(i), time: i.allDay ? '' : hm(i.from), anniv: i.e.kind === 'anniv', who: i.e.who.map(w => ({ name: nameOf(w), color: colorOf(w) })) })) }; },
    open: () => { ui.tab = 'up'; api.go(PID); },
    // 지금 이 캐릭터가 하는 일 (날짜 일정이 있으면 그것, 없으면 주간 일정) — 드림 라이브가 방송 시간인지 볼 때 쓴다
    now: id => { const wid = D && worldFor([id]); return wid ? inWorld(wid, () => nowOf(id)) : null; },
    // 드림 트위터: 캐릭터 현지 시각 · 지금 보통 하는 일 · 어제~7일 뒤 일정 (실제 시각 기준)
    brief: ids => { const wid = D && worldFor(ids); return wid ? inWorld(wid, () => scheduleNote({ id: '', charIds: ids }, true)) : ''; },
  };
  const nowOf = id => {
    {
      if (!D || !cfgOf(id)) return null; const tz = myTz(), now = Date.now(), k = today(tz);
      const ev = instances(addDays(k, -1), k, tz).find(i => i.e.who.includes(id) && !i.allDay && !i.virt && i.start <= now && now < i.end);
      if (ev) return { activity: ev.e.title, status: ev.e.status, with: ev.e.who.filter(w => w !== id && w !== 'me'), event: true };
      const p = parts(now, tzOf(id)), b = (weekOf(id)[dowMon(p.key)] || []).find(x => x.from <= p.min && p.min < x.to);
      return b ? { activity: b.activity, status: b.status, with: [], event: false } : null;
    }
  };

  // 상태 반영: 앱을 열 때 · 10분마다 · 다시 볼 때
  ready.then(() => { syncAll(); });
  const timer = setInterval(syncAll, 10 * 60000);
  const vis = () => { if (document.hidden) { clearTimeout(saveT); flush(); } else syncAll(); };
  const bye = () => { clearTimeout(saveT); flush(); };
  window.addEventListener('pagehide', bye);
  document.addEventListener('visibilitychange', vis);

  api.style(`
  .ds-top h2 { flex-wrap: wrap; } .ds-wbtn { margin-left: auto; display: inline-flex; align-items: center; gap: 4px; max-width: 45%; padding: 4px 10px; border-radius: 99px; border: 1px solid var(--line); background: var(--surface); color: var(--text); font: inherit; font-size: .62em; font-weight: 700; } .ds-wbtn span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .ds-wpick { display: flex; align-items: center; gap: 10px; width: 100%; padding: 10px 12px; border-radius: 10px; border: 1px solid transparent; background: var(--surface2); color: var(--text); font: inherit; font-weight: 600; text-align: left; } .ds-wpick > span { flex: 1; display: flex; flex-direction: column; } .ds-wpick small { font-weight: 400; color: var(--dim); font-size: .8em; } .ds-wpick.ds-on { border-color: var(--accent); }
  :is(#rail, .more-grid, .zt-ic, .zt-folder) svg.ic:has(> path[d="${PAGE_D}"]) { background: currentColor; -webkit-mask: url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 256 256'><path d='${PH['calendar-dots']}'/></svg>`)}") center / contain no-repeat; mask: url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 256 256'><path d='${PH['calendar-dots']}'/></svg>`)}") center / contain no-repeat; }
  :is(#rail, .more-grid, .zt-ic, .zt-folder) svg.ic:has(> path[d="${PAGE_D}"]) > path { display: none; }
  .ds { display: flex; flex-direction: column; height: 100%; color: var(--text); }
  .ds-top { padding: 14px 16px 0; max-width: 720px; width: 100%; margin: 0 auto; box-sizing: border-box; }
  .ds-top h2 { display: flex; align-items: center; gap: 8px; margin: 0 0 10px; font-size: 1.2em; }
  .ds-tabs { display: flex; gap: 4px; border-bottom: 1px solid var(--line); }
  .ds-tab { flex: 1; display: inline-flex; align-items: center; justify-content: center; gap: 5px; padding: 10px 4px; color: var(--dim); font-size: .88em; border-bottom: 2px solid transparent; margin-bottom: -1px; background: none; }
  .ds-tab.ds-on { color: var(--text); font-weight: 700; border-bottom-color: var(--accent); }
  .ds-body { flex: 1; overflow-y: auto; }
  .ds-col { max-width: 720px; margin: 0 auto; padding: 12px 16px 120px; display: flex; flex-direction: column; gap: 12px; }
  .ds-card { background: var(--surface); border: 1px solid var(--line); border-radius: calc(var(--r, 12px) + 2px); padding: 14px; display: flex; flex-direction: column; gap: 10px; }
  .ds-title { font-weight: 700; }
  .ds-hint { margin: 0; font-size: .82em; color: var(--dim); line-height: 1.5; } .ds-hint.ds-c { text-align: center; }
  .ds-foot { text-align: center; font-size: .78em; color: var(--dim); margin: 0; }
  .ds-sp { flex: 1; }
  .ds-dot { display: inline-block; border-radius: 50%; flex: none; vertical-align: middle; }
  .ds-chips, .ds-filter, .ds-days, .ds-actions { display: flex; flex-wrap: wrap; gap: 6px; }
  .ds-filter { flex-wrap: nowrap; overflow-x: auto; overflow-y: hidden; scrollbar-width: none; } .ds-filter > * { flex: none; }
  .ds-days .ds-chip { flex: 1; justify-content: center; min-width: 0; padding: 6px 0; }
  .ds-chip { display: inline-flex; align-items: center; gap: 2px; padding: 6px 11px; border-radius: 999px; border: 1px solid var(--line); background: var(--surface); color: var(--text); font-size: .85em; white-space: nowrap; }
  .ds-chip.ds-on { border-color: var(--accent); background: color-mix(in srgb, var(--accent) 12%, var(--surface)); font-weight: 700; }
  .ds-btn { display: inline-flex; align-items: center; justify-content: center; gap: 5px; padding: 8px 14px; border-radius: 10px; border: 1px solid var(--line); background: var(--surface2); color: var(--text); font-size: .88em; font-weight: 600; white-space: nowrap; }
  .ds-btn.ds-ai { flex: 1; color: var(--accent-ink, var(--accent)); border-color: color-mix(in srgb, var(--accent) 40%, var(--line)); }
  .ds-ib { display: grid; place-items: center; width: 34px; height: 34px; border-radius: 50%; background: none; color: var(--text); }
  .ds-mhead, .ds-dhead { display: flex; align-items: center; gap: 4px; } .ds-mhead b { font-size: 1.05em; min-width: 96px; text-align: center; }
  .ds-tz { display: inline-flex; align-items: center; font-size: .78em; color: var(--dim); padding: 5px 9px; border-radius: 999px; border: 1px solid var(--line); background: none; }
  .ds-grid { display: grid; grid-template-columns: repeat(7, 1fr); grid-auto-rows: auto; gap: 2px; } .ds-grid > .ds-cell { height: 54px; overflow: hidden; }
  .ds-dow { text-align: center; font-size: .72em; color: var(--dim); padding: 2px 0 4px; font-weight: 600; } .ds-dow.sun { color: #d9534f; } .ds-dow.sat { color: #4a7fd6; }
  .ds-cell { position: relative; display: flex; flex-direction: column; align-items: center; gap: 3px; min-height: 50px; padding: 5px 0 4px; border-radius: 10px; background: none; color: var(--text); }
  .ds-cell.ds-out { opacity: .35; } .ds-cell.ds-red .ds-n { color: #d9534f; }
  .ds-cell.ds-today .ds-n { background: var(--accent); color: var(--on-accent, #fff); }
  .ds-cell.ds-sel { background: var(--surface2); box-shadow: inset 0 0 0 1.5px var(--accent); }
  .ds-n { display: grid; place-items: center; min-width: 24px; height: 24px; border-radius: 12px; font-size: .86em; font-weight: 600; }
  .ds-cake { position: absolute !important; top: 3px; right: 3px; color: #e8657a; line-height: 0; }
  .ds-dots { display: flex; flex-wrap: wrap; justify-content: center; gap: 2px; max-width: 34px; } .ds-dots small { font-size: .6em; color: var(--dim); line-height: 6px; }
  .ds-hol { font-size: .74em; color: #d9534f; margin-left: 6px; }
  .ds-spl { display: inline-flex; align-items: center; font-size: .74em; color: #c9932c; margin-left: 6px; } .ds-chd { color: var(--dim); font-size: .82em; margin-left: 4px; font-weight: 400; }
  .ds-cell.ds-anniv { background: color-mix(in srgb, var(--an) 16%, transparent); }
  .ds-cell.ds-anniv .ds-n { color: var(--an); font-weight: 800; } .ds-cell.ds-anniv.ds-today .ds-n { background: var(--an); color: #fff; }
  .ds-cell.ds-anniv .ds-cake { color: var(--an); }
  .ds-spk { position: absolute !important; top: 4px; left: 5px; color: #c9932c; line-height: 0; }
  .ds-ev.ds-anniv { background: color-mix(in srgb, var(--an) 14%, var(--surface)); box-shadow: inset 0 0 0 1.5px color-mix(in srgb, var(--an) 45%, transparent); }
  .ds-evic { flex: none; color: var(--an); display: grid; place-items: center; width: 22px; } .ds-ev.ds-anniv .ds-evt b { color: var(--an); }
  .ds-list { display: flex; flex-direction: column; gap: 6px; }
  .ds-ev { display: flex; align-items: center; gap: 10px; padding: 9px 10px; border-radius: 10px; background: var(--surface2); color: var(--text); text-align: left; width: 100%; border: 0; }
  .ds-evbar { width: 4px; align-self: stretch; border-radius: 2px; flex: none; }
  .ds-evt { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; } .ds-evt b { display: flex; align-items: center; gap: 2px; font-size: .92em; } .ds-evt b svg { color: #e8657a; } .ds-evt small { color: var(--dim); font-size: .78em; }
  .ds-who { display: flex; gap: 3px; flex: none; }
  .ds-up .ds-uph { display: flex; align-items: center; gap: 8px; } .ds-dd { font-size: .78em; font-weight: 700; color: var(--accent-ink, var(--accent)); }
  .ds-wkh { display: flex; align-items: center; gap: 8px; } .ds-wkh small { color: var(--dim); font-size: .78em; }
  .ds-blocks { display: flex; flex-direction: column; gap: 4px; }
  .ds-blk { box-sizing: border-box; display: flex; align-items: center; gap: 10px; padding: 8px 10px; border-radius: 8px; background: var(--surface2); color: var(--text); text-align: left; width: 100%; border: 0; border-left: 4px solid var(--line); font-size: .88em; }
  .ds-blk.ds-st-online { border-left-color: #5fb383; } .ds-blk.ds-st-idle { border-left-color: #d9b43c; } .ds-blk.ds-st-dnd { border-left-color: #e8657a; } .ds-blk.ds-st-offline { border-left-color: #8a8f99; }
  .ds-bt { font-variant-numeric: tabular-nums; font-weight: 600; flex: none; width: 92px; } .ds-ba { flex: 1; min-width: 0; } .ds-bs, .ds-bm { color: var(--dim); font-size: .8em; flex: none; }
  .ds-tog { display: flex; align-items: flex-start; gap: 10px; font-size: .92em; } .ds-tog input { margin-top: 3px; accent-color: var(--accent); flex: none; } .ds-tog span { display: flex; flex-direction: column; gap: 2px; } .ds-tog small { color: var(--dim); font-size: .82em; }
  .ds-tog.ds-small { font-size: .86em; }
  .ds-form { display: flex; flex-direction: column; gap: 12px; }
  .ds-field { display: flex; flex-direction: column; gap: 5px; font-size: .86em; } .ds-field > span { color: var(--dim); font-weight: 600; }
  .ds-row2 { display: flex; gap: 10px; flex-wrap: wrap; } .ds-row2 > * { flex: 1 1 140px; min-width: 0; }
  .ds-in { font: inherit; font-size: 1em; padding: 9px 11px; border-radius: 10px; border: 1px solid var(--line); background: var(--surface); color: var(--text); width: 100%; box-sizing: border-box; min-width: 0; }
  textarea.ds-in { resize: vertical; line-height: 1.5; }
  .ds-sub { display: flex; flex-direction: column; gap: 6px; } .ds-sub > span { font-size: .82em; color: var(--dim); font-weight: 600; }
  .ds-mem { border-radius: 10px; background: var(--surface2); }
  .ds-mem > summary { list-style: none; display: flex; align-items: center; gap: 8px; padding: 10px 12px; cursor: pointer; } .ds-mem > summary::-webkit-details-marker { display: none; }
  .ds-mem > summary small { flex: 1; color: var(--dim); font-size: .78em; } .ds-mem > .ds-form { padding: 4px 12px 12px; }
  .ds-colors { display: flex; flex-wrap: nowrap; gap: 5px; overflow-x: auto; overflow-y: hidden; scrollbar-width: none; } .ds-sw, .ds-swc { flex: none; width: 26px; height: 26px; padding: 0; border-radius: 50%; border: 2px solid transparent; box-sizing: border-box; } .ds-sw.ds-on, .ds-swc.ds-on { border-color: var(--text); }
  .ds-swc { position: relative; overflow: hidden; cursor: pointer; } .ds-swc input { position: absolute; inset: 0; opacity: 0; width: 100%; height: 100%; cursor: pointer; border: 0; padding: 0; }
  .ds-note { margin: 0; padding: 9px 11px; border-radius: 10px; background: var(--surface2); font-size: .84em; line-height: 1.5; }
  .ds-pick { display: flex; align-items: center; gap: 10px; padding: 8px 10px; border-radius: 10px; background: var(--surface2); color: var(--text); text-align: left; border: 0; font-weight: 600; }
  .ds-rv { display: flex; align-items: center; gap: 8px; padding: 6px 4px; border-bottom: 1px solid var(--line); } .ds-rv.ds-off { opacity: .45; } .ds-rv input { accent-color: var(--accent); flex: none; }
  .ds-rvb { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; text-align: left; background: none; border: 0; color: var(--text); padding: 2px 0; } .ds-rvb b { font-size: .9em; } .ds-rvb small { color: var(--dim); font-size: .78em; }
  .ds-wrap { display: flex; flex-direction: column; gap: 10px; }
  .ds-spin { width: 28px; height: 28px; margin: 6px auto; border-radius: 50%; border: 3px solid var(--line); border-top-color: var(--accent); animation: ds-spin 1s linear infinite; } @keyframes ds-spin { to { transform: rotate(360deg); } }
  .ds-panel { display: flex; flex-direction: column; gap: 10px; }
  `);

  ready.then(() => setTimeout(() => hubSync().catch(err => console.warn('[dream-schedule] world', err)), 300));
  return () => { bye(); clearInterval(timer); try { hubUnreg?.(); } catch { } window.removeEventListener('dreamworld:change', onHub); document.removeEventListener('visibilitychange', vis); window.removeEventListener('pagehide', bye); delete window.__dreamSchedule; };
}
