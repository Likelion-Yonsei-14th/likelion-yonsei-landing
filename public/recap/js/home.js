// 홈: 롤링페이퍼 보드 + 진행 현황 + 바로가기
(() => {
  const { S, esc, REQUIRED } = App;
  // 예시 보드: 실제 부원 이름 대신 익명·가명만 사용
  const BOARD = [
    ["1년 동안 고생했어! 마지막 날에 보자", "새벽 3시의 커밋러", "p-mint", "🔥", 5, 6, -4],
    ["같이 밤샌 해커톤, 평생 기억할게요", "익명의 사자", "p-lemon", "🦁", 51, 4, 3],
    ["너 덕분에 개발이 좋아졌어", "머지 버튼 수호자", "p-sky", "💻", 8, 38, 2],
    ["포스터 장인 인정합니다 💛", "피그마 유랑자", "p-pink", "💛", 52, 36, -3],
    ["15기에서도 꼭 보자", "익명의 사자", "p-cream", "🍀", 4, 69, -2],
    ["데모데이 무대 레전드였다!!", "아메리카노 3샷", "p-lilac", "🎉", 50, 68, 4],
  ];

  const dday = () => {
    if (!S.stats) return "–";
    const d = Math.ceil((new Date(S.stats.revealAt) - new Date()) / 864e5);
    return S.stats.revealed ? "공개" : d > 0 ? `D-${d}` : "D-DAY";
  };

  const KNUM = { 3: "세 사람", 4: "네 사람", 5: "다섯 사람", 6: "여섯 사람", 7: "일곱 사람", 8: "여덟 사람" };
  // 버튼 아이콘: 같은 크기·굵기의 선 아이콘으로 통일
  const svg = (d) => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const ICON = {
    go: svg('<path d="M5 12h14M13 6l6 6-6 6"/>'),
    mail: svg('<rect x="3" y="5.5" width="18" height="13" rx="2"/><path d="M3.5 7l8.5 6 8.5-6"/>'),
    plus: svg('<path d="M12 5v14M5 12h14"/>'),
  };

  App.views.home = () => {
    const st = S.stats || {};
    const notes = BOARD.map(([t, w, p, s, x, y, r]) =>
      `<div class="note ${p}" style="left:${x}%;top:${y}%;transform:rotate(${r}deg)">${esc(t)}<span class="who">${esc(w)}</span><span class="st">${s}</span></div>`).join("");
    return `<section class="home"><div>
      <h1>14기,<br>정말 <em>수고했어요</em></h1>
      <p class="lead">한 해 동안 아껴 둔 말을 ${KNUM[REQUIRED] || REQUIRED + "명"}에게 건네 주세요. 모두 전하고 나면, 마음이 닿는 누구에게든 이어서 쓸 수 있습니다. 모든 편지는 우리의 마지막 날, 그 자리에서 함께 열립니다.</p>
      <div class="stats">
        <div><b>${st.total ?? "–"}</b><span>지금까지 쓴 롤링페이퍼</span></div>
        <div><b>${st.writers ?? "–"}<small style="font-size:18px;color:var(--dim)">/${st.members ?? 29}</small></b><span>참여한 사자</span></div>
        <div><b>${dday()}</b><span>${S.stats?.revealed ? "지금 열어 보세요" : "공개까지"}</span></div>
      </div>
      <div class="acts">
        <button class="btn main" data-go="write"><span>롤링페이퍼 쓰러 가기<small>${S.me ? `${esc(S.me)}님의 필수 ${REQUIRED}명` : `내가 맡은 ${REQUIRED}명 확인하기`}</small></span><span class="arr">${ICON.go}</span></button>
        <button class="btn" data-go="inbox"><span>내 롤링페이퍼<small>${S.stats?.revealed ? "지금 열려 있어요" : "우리의 마지막 날 현장에서 열립니다"}</small></span><span class="arr">${ICON.mail}</span></button>
        <button class="btn" data-go="mine"><span>나만의 리캡 만들기<small>사진 한 장 꾸미면 14기 리캡에 함께 나와요</small></span><span class="arr">${ICON.plus}</span></button>
      </div></div>
      <div class="board" aria-label="롤링페이퍼 보드 예시">${notes}<span class="sample">예시 문구</span></div></section>`;
  };
})();
