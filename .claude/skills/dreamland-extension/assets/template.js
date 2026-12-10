// my-extension.js — 드림랜드 확장의 가장 작은 모양
export const manifest = { id: 'my-extension', name: '내 확장', version: '1.0.0', author: '나', description: '설명' };

export function activate(api) {
  // 명령어:  /hello 이름
  api.command('hello', { help: '인사를 건넵니다', run: (arg) => api.toast('안녕, ' + (arg || '여행자')) });
  // 매크로:  {{moon}}
  api.macro('moon', () => ['초승달', '반달', '보름달'][new Date().getDate() % 3]);
  // 메시지 메뉴 · 장면 패널 · 입력창 메뉴 · 전용 화면
  api.messageAction({ label: '글자 수 세기', icon: 'note', run: (msg) => api.toast(msg.swipes[msg.sw].text.length + '자') });
  api.panel({ title: '내 패널', icon: 'heart', render: (chat, msgs) => api.h('p', '메시지 ' + msgs.length + '개') });
  // 이벤트: ready, route, chat:open, message:sent, message:received, prompt:ready, generate:start, generate:end
  api.on('prompt:ready', ({ messages }) => { /* messages 배열을 직접 고치면 전송 내용이 바뀝니다 */ });
  // 화면에 보이기 직전의 글 바꾸기 · CSS · 테마
  api.textFilter((text) => text);
  api.style('.msg-body { }');
  // 저장소:  await api.store.get('key', 기본값) / await api.store.set('key', 값)
  // 채팅:    api.chat.current() / send(text) / insert(text) / generate() / addSystemMessage(text) / redraw()
  // AI:      await api.ai.quick(시스템문, 사용자문)
  return () => { /* 끌 때 정리할 일 (등록한 것들은 자동으로 치워집니다) */ };
}
