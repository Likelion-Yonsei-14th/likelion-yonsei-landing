// 라우터와 부팅. 화면은 #home #write #inbox #recap
(() => {
  const { $, S } = App;
  const NEED_LOGIN = ["write", "inbox", "mine"];

  try { if (sessionStorage.getItem("rp14:bye")) { sessionStorage.removeItem("rp14:bye"); setTimeout(() => App.toast && App.toast("로그아웃했어요"), 300); } } catch {}
  App.render = () => {
    const v = location.hash.replace("#", "") || "home";
    // 쓰기·나만의 리캡은 홈에서 들어가는 화면이라 HOME 에 불을 켬
    const tab = v === "write" || v === "mine" ? "home" : v;
    document.querySelectorAll("nav a").forEach((a) => a.classList.toggle("on", a.dataset.v === tab));
    const lo = document.getElementById("logout"); if (lo) lo.hidden = !S.code; // 로그인했을 때만 로그아웃 버튼
    const view = App.views[v] ? v : "home";
    if (view !== "recap" && App.stopStory) App.stopStory(); // 뒤로 가기 등으로 리캡을 벗어나면 오버레이 닫기
    if (NEED_LOGIN.includes(view) && !S.me) {
      // 저장된 코드로 로그인하는 중이면 기다리게 하지 말고 그 화면 모양의 스켈레톤부터
      if (App.authPending) { $("#view").innerHTML = view === "inbox" ? App.views.inbox() : App.skel[view](); return; }
      $("#view").innerHTML = App.views.home(); return App.askCode(view);
    }
    if (view === "recap") { $("#view").innerHTML = App.views.home(); return App.startStory && App.startStory(); }
    $("#view").innerHTML = App.views[view]();
    App.after && App.after[view] && App.after[view]();
  };

  document.addEventListener("click", (e) => {
    const g = e.target.closest("[data-go]");
    if (g) { App.stopStory && App.stopStory(); location.hash = g.dataset.go; return; }
    if (e.target.closest("[data-close]")) { App.closeSheet(); return; }
    // 바깥(어두운 영역) 탭: 쓰는 중인 편지는 실수로 닫히지 않게 무시
    if (e.target.id === "veil") { if (!$("#sheet").dataset.guard) App.closeSheet(); return; }
    if (e.target.closest("#logout")) { App.logout(); try { sessionStorage.setItem("rp14:bye", "1"); } catch {} location.replace(location.pathname + "#home"); location.reload(); } // 화면에 남은 내 정보(편지함·리캡·사진 캐시)까지 비우려고 새로고침
  });
  window.addEventListener("hashchange", App.render);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && $("#veil").classList.contains("on")) App.closeSheet(); // 편지는 자동 임시저장돼서 닫아도 안전
  });

  (async () => {
    $("#demo").hidden = !App.DEMO;
    // 숫자는 지난번 값으로 먼저 보여 주고, 처음부터 병렬로 새로 받음
    S.stats = App.store.get("stats") || null;
    // 코드가 있으면 현황도 로그인(boot) 응답에 함께 오므로 따로 묻지 않음
    const stats = S.code ? Promise.resolve() : App.getStats().then((st) => { S.stats = st; App.store.set("stats", st); }).catch(() => {});
    // 지난번 로그인 정보가 있으면 바로 로그인된 화면으로 그리고, 로그인은 뒤에서 새로 확인
    const cached = S.code && App.store.get("me");
    if (cached) { try { App.applyLogin(cached); } catch { App.store.del("me"); } }
    try { await App.loadStatic(); } catch { $("#view").innerHTML = `<p class="lead">데이터를 불러오지 못했어요. 새로고침해 주세요.</p>`; return; }
    // 저장된 코드가 있으면 로그인을 기다리지 않고 내 롤링페이퍼·나만의 리캡도 동시에 받기 시작 (각 요청이 코드를 스스로 확인)
    if (S.code) { // 로그인은 뒤에서: 화면은 바로 그리고, 끝나면 다시 그림
      const hadMe = !!S.me;
      const p = App.login(S.code).catch((err) => {
        // 코드가 틀린 경우에만 로그아웃. 잠깐 인터넷이 끊긴 정도로는 로그인을 풀지 않음
        if (/코드/.test(err && err.message || "")) App.logout();
      }).finally(() => {
        App.authPending = null;
        // 편지를 쓰는 중(시트 열림)이나 리캡 중에는 화면을 갈아엎지 않음
        if (location.hash !== "#recap" && !$("#veil").classList.contains("on")) App.render();
      });
      if (!hadMe) App.authPending = p;
    }
    // 주소로 바로 들어왔을 때(첫 화면): 리캡부터 쭉 보여 주고, 끝나면 홈으로
    if (!location.hash) { history.replaceState(null, "", "#recap"); App.introRecap = true; }
    App.render();
    stats.then(() => { if ((location.hash.replace("#", "") || "home") === "home" && !$("#veil").classList.contains("on")) App.render(); });
  })();

  // 손글씨 폰트(나눔펜)는 구글 폰트가 한글을 93묶음으로 나눠 필요할 때만 받음.
  // '괘'처럼 드문 글자가 든 묶음이 늦게 오면 그 글자만 폰 기본 글씨체로 보여서, 화면이 뜬 뒤 한글 전체(약 1.3MB)를 미리 받아 둠
  const warmFont = () => {
    try {
      let s = ""; for (let c = 0xac00; c <= 0xd7a3; c++) s += String.fromCharCode(c);
      for (let c = 0x3131; c <= 0x318e; c++) s += String.fromCharCode(c); // 자음·모음 낱자
      document.fonts.load('28px "Nanum Pen Script"', s).catch(() => {});
    } catch {}
  };
  if (document.readyState === "complete") setTimeout(warmFont, 1500); else addEventListener("load", () => setTimeout(warmFont, 1500), { once: true });
})();
