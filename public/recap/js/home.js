// 홈: 롤링페이퍼 보드 + 진행 현황 + 바로가기
(() => {
  const { S, esc, REQUIRED } = App;
  // 예시 보드: 실제 부원 이름 대신 익명·가명만 사용
  const BOARD = [
    ["1년 동안 고생했어! 종무식에서 보자", "새벽 3시의 커밋러", "p-mint", "🔥", 5, 6, -4],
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

  App.views.home = () => {
    const st = S.stats || {};
    const notes = BOARD.map(([t, w, p, s, x, y, r]) =>
      `<div class="note ${p}" style="left:${x}%;top:${y}%;transform:rotate(${r}deg)">${esc(t)}<span class="who">${esc(w)}</span><span class="st">${s}</span></div>`).join("");
    return `<section class="home"><div>
      <h1>14기,<br>정말 <em>수고했어요</em></h1>
      <p class="lead">한 사람이 ${REQUIRED}명에게, 1년 동안 하지 못한 말을 남겨 주세요. ${REQUIRED}명을 다 쓰면 더 쓰고 싶은 사람에게도 쓸 수 있어요. 롤링페이퍼는 종무식 날 현장에서 열립니다.</p>
      <div class="stats">
        <div><b>${st.total ?? "–"}</b><span>지금까지 쓴 롤링페이퍼</span></div>
        <div><b>${st.writers ?? "–"}<small style="font-size:18px;color:var(--dim)">/${st.members ?? 29}</small></b><span>참여한 사자</span></div>
        <div><b>${dday()}</b><span>${S.stats?.revealed ? "지금 열어 보세요" : "공개까지"}</span></div>
      </div>
      <div class="acts">
        <button class="btn main" data-go="write"><span>롤링페이퍼 쓰러 가기<small>${S.me ? `${esc(S.me)}님의 필수 ${REQUIRED}명` : `내가 맡은 ${REQUIRED}명 확인하기`}</small></span><span class="arr">→</span></button>
        <button class="btn" data-go="inbox"><span>내 롤링페이퍼<small>${S.stats?.revealed ? "지금 열려 있어요" : "종무식 날 현장에서 열립니다"}</small></span><span class="arr">✉</span></button>
        <button class="btn" data-go="mine"><span>나의 한 장 꾸미기<small>사진 한 장으로 리캡에 함께 나와요</small></span><span class="arr">＋</span></button>
        <button class="btn" data-go="recap"><span>14기 리캡 보기<small>1년을 ${S.recap.length || 9}장으로</small></span><span class="arr">▶</span></button>
      </div></div>
      <div class="board" aria-label="롤링페이퍼 보드 예시">${notes}<span class="sample">예시 문구</span></div></section>`;
  };
})();
