// 리캡: 인스타 스토리처럼 넘기는 1년 정리 (data/recap.json)
(() => {
  const { S, $, esc } = App;
  const DUR = 5500;
  let i = 0, timer = null;

  function draw() {
    const st = $("#story"), s = S.recap[i];
    clearTimeout(timer);
    const live = S.stats ? S.stats.total : "–";
    const big = esc(String(s.big).replace("__LIVE_TOTAL__", live));
    const max = s.parts ? Math.max(...s.parts.map((p) => p[1])) : 1;
    const parts = s.parts ? `<div class="parts">${s.parts.map(([, v]) => `<div style="height:${(v / max) * 100}%">${v}</div>`).join("")}</div>
      <div class="parts" style="height:auto;margin-top:0">${s.parts.map(([n]) => `<span style="flex:1">${esc(n)}</span>`).join("")}</div>` : "";
    const cta = s.cta ? `<div style="margin-top:28px;display:flex;gap:10px;flex-wrap:wrap">
      <button class="b2 pri" data-go="write">롤링페이퍼 쓰러 가기</button><button class="b2" data-go="inbox" style="border-color:#4a453f">내 롤링페이퍼</button></div>` : "";
    st.className = `story on t-${esc(s.tone)}`;
    st.innerHTML = `<div class="bars">${S.recap.map((_, k) => `<i><b style="width:${k < i ? 100 : 0}%"></b></i>`).join("")}</div>
      <button class="x" aria-label="리캡 닫기">×</button>
      <div class="slide t-${esc(s.tone)}" aria-live="polite"><div class="k">${esc(s.kicker)}</div><p class="bg">${big}</p><div class="sb">${esc(s.sub)}</div>${parts}${cta}</div>`;
    const bar = st.querySelectorAll(".bars b")[i];
    requestAnimationFrame(() => { bar.style.transition = `width ${DUR}ms linear`; bar.style.width = "100%"; });
    if (i < S.recap.length - 1) timer = setTimeout(next, DUR);
  }
  const next = () => { if (i < S.recap.length - 1) { i++; draw(); } };
  const prev = () => { if (i > 0) { i--; draw(); } };

  App.views.recap = App.views.home; // 배경은 홈
  App.startStory = () => {
    if (!S.recap.length) return;
    if (!S.stats) App.getStats().then((st) => { S.stats = st; }).catch(() => {}); // 리캡으로 바로 들어와도 실시간 개수 표시
    i = 0; const st = $("#story"); st.classList.add("on"); draw();
    st.onclick = (e) => {
      if (e.target.closest(".x")) return App.stopStory(true);
      if (e.target.closest("[data-go]")) return;
      e.clientX < st.clientWidth * 0.3 ? prev() : next();
    };
  };
  App.stopStory = (goHome) => {
    clearTimeout(timer); const st = $("#story"); if (!st.classList.contains("on")) return; st.classList.remove("on");
    if (goHome) location.hash = "home";
  };
  document.addEventListener("keydown", (e) => {
    if (!$("#story").classList.contains("on")) return;
    if (e.key === "ArrowRight" || e.key === " ") { e.preventDefault(); next(); }
    if (e.key === "ArrowLeft") prev();
    if (e.key === "Escape") App.stopStory(true);
  });
})();
