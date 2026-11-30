// 배포 설정. Apps Script 웹 앱 주소(/exec)를 넣으면 실제 모드, 비워 두면 예시 데이터로 도는 미리보기 모드입니다.
window.CONFIG = {
  API: "https://script.google.com/macros/s/AKfycbxVkeHLBZQTKkBxbUhmtxmREo3egb3A-U6wiNh4ggkxaR-RoZapgd8BZxP5sJz1GMxj/exec",
  REQUIRED: 6,
  // 운영진 QA 기간에만 true. 정식 오픈 때 false로 바꾸고 시트의 messages 탭을 비우기
  QA: true
};
