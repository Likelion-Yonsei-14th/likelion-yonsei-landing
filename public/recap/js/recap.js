// 리캡: 인스타 스토리처럼 넘기는 1년 정리 (data/recap.json)
(() => {
  const { S, $, esc, post } = App;
  const DUR = 5500;
  let i = 0, timer = null, list = [];
  const imgs = {}; // 부원 스토리 사진 캐시 (이름 → data URL)

  // 리캡 마지막 장 앞에 '부원들의 한 장'을 끼워 넣음. 공개 전·로그인 전에는 안내 한 장만
  async function build() {
    const base = S.recap.slice(), last = base[base.length - 1]?.cta ? base.pop() : null;
    let extra = [{ tone: "ink", kicker: "부원들의 한 장", big: "사진 한 장으로\n남기는 14기", sub: "각자 꾸민 한 장은 종무식 날 이 자리에서 함께 열려요.", mine: true }];
    if (S.me) {
      try {
        const j = await post("stories", { code: S.code });
        if (!j.locked && j.stories.length) {
          const shuffled = j.stories.map((x) => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
          extra = [{ tone: "orange", kicker: "부원들의 한 장", big: `${shuffled.length}명이\n남긴 14기`, sub: "한 장씩 넘겨 보세요." }, ...shuffled.map((st) => ({ story: st }))];
        } else if (j.locked) extra[0].big = `${j.count}명이\n한 장씩 꾸몄어요`;
      } catch {}
    }
    return [...base, ...extra, ...(last ? [last] : [])];
  }
  async function loadImg(st) {
    if (!st || st.name in imgs) return;
    imgs[st.name] = "";
    try { imgs[st.name] = (await post("storyimg", { code: S.code, name: st.name })).img || ""; } catch {}
    const cur = list[i];
    if (cur && cur.story && cur.story.name === st.name && $("#story").classList.contains("on")) draw();
  }

  function draw() {
    const st = $("#story"), s = list[i];
    clearTimeout(timer); paused = false;
    const live = S.stats ? S.stats.total : "–";
    const big = esc(String(s.big).replace("__LIVE_TOTAL__", live));
    const max = s.parts ? Math.max(...s.parts.map((p) => p[1])) : 1;
    // parts: [이름, 전체, 운영진] — 운영진 수가 있으면 막대를 운영진(진하게)·아기사자(옅게)로 나눔
    const parts = s.parts ? `<div class="parts">${s.parts.map(([, v, staff]) => `<div style="height:${(v / max) * 100}%">${staff != null ? `<i class="pb" style="height:${((v - staff) / v) * 100}%"></i><em>${v}</em>` : v}</div>`).join("")}</div>
      <div class="parts" style="height:auto;margin-top:0">${s.parts.map(([n, v, staff]) => `<span style="flex:1">${esc(n)}${staff != null ? `<small>운영진 ${staff} · 아기사자 ${v - staff}</small>` : ""}</span>`).join("")}</div>
      ${s.parts.some((p) => p[2] != null) ? `<div class="plegend"><span><b></b>운영진</span><span><b class="lt2"></b>아기사자</span></div>` : ""}` : "";
    const cta = s.cta ? `<div style="margin-top:28px;display:flex;gap:10px;flex-wrap:wrap">
      <button class="b2 pri" data-go="write">롤링페이퍼 쓰러 가기</button><button class="b2" data-go="inbox" style="border-color:#4a453f">내 롤링페이퍼</button></div>` : s.mine ? `<div style="margin-top:28px"><button class="b2 pri" data-go="mine">나만의 리캡 만들기</button></div>` : "";
    if (s.story) return drawStory(st, s.story);
    st.className = `story on t-${esc(s.tone)}`;
    st.innerHTML = `<div class="bars">${list.map((_, k) => `<i><b style="width:${k < i ? 100 : 0}%"></b></i>`).join("")}</div>
      <button class="pz" aria-label="일시정지">❚❚</button><button class="x" aria-label="리캡 닫기">×</button>
      <div class="slide t-${esc(s.tone)}${s.img ? " ph" : ""}" aria-live="polite">${s.img ? `<img class="sp" src="${esc(s.img)}" alt="" style="object-position:${esc(s.pos || "center")}">` : ""}<div class="k">${esc(s.kicker)}</div><p class="bg">${big}</p><div class="sb">${esc(s.sub)}</div>${parts}${cta}</div>`;
    preload(); tick();
  }
  const bars = () => `<div class="bars">${list.map((_, k) => `<i><b style="width:${k < i ? 100 : 0}%"></b></i>`).join("")}</div>`;
  // 진행 막대와 자동 넘김. 일시정지하면 막대를 그 자리에 멈추고 남은 시간만큼 이어서 재생
  let paused = false, tStart = 0, tDur = DUR;
  const finish = () => { App.stopStory(true); if (App.introRecap) { App.introRecap = false; App.toast("이제 롤링페이퍼를 써 볼까요? ✍️"); } }; // 마지막 장이 끝나면 홈으로
  function tick(d = DUR) {
    const bar = $("#story").querySelectorAll(".bars b")[i];
    tStart = Date.now(); tDur = d;
    requestAnimationFrame(() => { bar.style.transition = `width ${d}ms linear`; bar.style.width = "100%"; });
    timer = setTimeout(i < list.length - 1 ? next : finish, d);
    syncPause();
  }
  function setPaused(on) {
    if (on === paused) return;
    const bar = $("#story").querySelectorAll(".bars b")[i]; if (!bar) return;
    paused = on;
    if (on) {
      clearTimeout(timer);
      const w = bar.getBoundingClientRect().width / bar.parentElement.getBoundingClientRect().width;
      bar.style.transition = "none"; bar.style.width = `${w * 100}%`;
      tDur = Math.max(300, tDur - (Date.now() - tStart));
      syncPause();
    } else tick(tDur);
  }
  function syncPause() {
    const b = $("#story .pz"); if (!b) return;
    b.textContent = paused ? "▶" : "❚❚"; b.setAttribute("aria-label", paused ? "다시 재생" : "일시정지");
  }
  function drawStory(st, x) {
    const img = imgs[x.name];
    st.className = "story on t-ink";
    st.innerHTML = `${bars()}<button class="pz" aria-label="일시정지">❚❚</button><button class="x" aria-label="리캡 닫기">×</button>
      <div class="slide t-ink sv" aria-live="polite"><div class="sv-who"><b>${esc(x.name)}</b><span>${esc(x.part)}</span></div>
      ${img === undefined || (img === "" && !x.meta.text) ? `<div class="sv-load">사진 불러오는 중…</div>` : App.storyHTML(x.meta, img)}</div>`;
    loadImg(x); loadImg(list[i + 1] && list[i + 1].story); tick();
  }
  // 다음 장 사진을 미리 받아 두어 넘길 때 깜빡이지 않게
  const preload = () => { const n = list[i + 1]; if (n && n.img) new Image().src = n.img; if (n && n.story) loadImg(n.story); };
  const next = () => { if (i < list.length - 1) { i++; draw(); } };
  const prev = () => { if (i > 0) { i--; draw(); } };

  App.views.recap = App.views.home; // 배경은 홈
  App.startStory = () => {
    if (!S.recap.length) return;
    if (!S.stats) App.getStats().then((st) => { S.stats = st; }).catch(() => {}); // 리캡으로 바로 들어와도 실시간 개수 표시
    i = 0; list = S.recap.slice(); const st = $("#story"); st.classList.add("on"); draw();
    build().then((l) => { const cur = list[i]; list = l; i = Math.max(0, list.indexOf(cur)); if ($("#story").classList.contains("on")) draw(); });
    st.onclick = (e) => {
      if (e.target.closest(".x")) return App.stopStory(true);
      if (e.target.closest(".pz")) return setPaused(!paused);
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
    if (e.key === "p" || e.key === "P") setPaused(!paused);
    if (e.key === "Escape") App.stopStory(true);
  });
})();
