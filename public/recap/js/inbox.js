// 내 롤링페이퍼: 공개 전엔 잠긴 편지봉투 + 카운트다운, 공개 후엔 롤링페이퍼 벽
(() => {
  const { S, $, esc, post, DEMO, Demo } = App;
  let data = null, tick = null;

  // 편지지 3장이 봉투 위로 살짝 삐져나온 모양 (편지지 → 봉투 몸통 → 접힌 선 → 봉인 순서로 겹침)
  const envelope = (n) => `<svg viewBox="0 -30 290 230" role="img" aria-label="잠긴 편지봉투, ${n}개 도착">
    ${[0, 1, 2].map((i) => `<rect x="${62 + i * 16}" y="${-14 + i * 5}" width="150" height="90" rx="4" fill="${["#ffd9df", "#cdeedd", "#d3e6fb"][i]}" transform="rotate(${-7 + i * 6} 145 40)"/>`).join("")}
    <rect x="10" y="30" width="270" height="160" rx="10" fill="#fbf3df"/>
    <path d="M10 36 L145 118 L280 36" fill="none" stroke="#e5d4ad" stroke-width="3" stroke-linejoin="round"/>
    <path d="M14 186 L118 108 M276 186 L172 108" stroke="#eadcb9" stroke-width="3"/>
    <circle cx="145" cy="118" r="24" fill="#ff7710"/><text x="145" y="126" text-anchor="middle" font-size="22" font-weight="800" fill="#1a0d00" font-family="Noto Sans KR,sans-serif">${n}</text></svg>`;

  const left = () => {
    const d = Math.max(0, new Date(data.revealAt) - new Date());
    return [Math.floor(d / 864e5), Math.floor(d / 36e5) % 24, Math.floor(d / 6e4) % 60];
  };

  App.views.inbox = () => {
    if (!data) return `<p class="lead">롤링페이퍼를 확인하는 중이에요…</p>`;
    const peek = DEMO ? `<button class="toggle" id="peek">미리보기: ${data.locked ? "공개된 뒤 화면 보기" : "공개 전 화면으로"}</button>` : "";
    if (data.locked) {
      const [D, H, M] = left();
      return `<section class="lock"><div class="env">${envelope(Number(data.count) || 0)}</div><div>
        <h2>${esc(data.name)}님에게<br>${Number(data.count) || 0}개의 마음이 도착했어요</h2>
        <p class="lead">누가 뭐라고 썼는지는 공개 시각에 열려요. 조금만 기다려 주세요.</p>
        <div class="dd" id="dd"><div><b>${D}</b><span>일</span></div><div><b>${H}</b><span>시간</span></div><div><b>${M}</b><span>분</span></div></div>${peek}</div></section>`;
    }
    if (!data.messages.length) return `<h2>${esc(data.name)}님의 롤링페이퍼</h2><p class="lead">아직 도착한 롤링페이퍼가 없어요.</p>`;
    const tilt = [-2, 1.5, -1, 2, -1.5, 1];
    return `<div class="head"><div><h2>${esc(data.name)}님의 롤링페이퍼</h2>
        <p class="lead" style="margin:0">${Number(data.count) || 0}명이 남긴 1년치 마음이에요.</p></div>${peek}</div>
      <div class="wall">${data.messages.map((m, i) =>
        `<div class="note p-${esc(m.paper)}" style="transform:rotate(${tilt[i % 6]}deg)">${esc(m.body)}<span class="who">${m.from ? "from. " + esc(m.from) : "익명의 사자"}</span><span class="st">${esc(m.sticker)}</span></div>`).join("")}</div>`;
  };

  App.after = App.after || {};
  App.after.inbox = async () => {
    clearInterval(tick);
    if (!data) {
      try { data = await post("inbox", { code: S.code }); }
      catch (err) { $("#view").innerHTML = `<p class="lead">${esc(err.message || "불러오지 못했어요.")}</p>`; return; }
      $("#view").innerHTML = App.views.inbox();
    }
    if (data.locked) tick = setInterval(() => {
      if (location.hash !== "#inbox") return clearInterval(tick);
      if (new Date() >= new Date(data.revealAt)) { data = null; clearInterval(tick); return App.render(); } // 공개 시각이 되면 자동으로 열림
      const dd = $("#dd"); if (dd) dd.querySelectorAll("b").forEach((b, i) => (b.textContent = left()[i]));
    }, 20000);
  };

  document.addEventListener("click", async (e) => {
    if (e.target.id !== "peek" || !DEMO) return;
    Demo.db.revealed = !Demo.db.revealed; data = null; App.render();
  });
  App.resetInbox = () => { data = null; };
})();
