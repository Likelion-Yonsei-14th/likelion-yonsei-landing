// 라우터와 부팅. 화면은 #home #write #inbox #recap
(() => {
  const { $, S } = App;
  const NEED_LOGIN = ["write", "inbox", "mine"];

  App.render = () => {
    const v = location.hash.replace("#", "") || "home";
    // 쓰기·나만의 리캡은 홈에서 들어가는 화면이라 HOME 에 불을 켬
    const tab = v === "write" || v === "mine" ? "home" : v;
    document.querySelectorAll("nav a").forEach((a) => a.classList.toggle("on", a.dataset.v === tab));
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
    if (e.target.closest("#logout")) { App.logout(); App.resetInbox && App.resetInbox(); App.resetMine && App.resetMine(); location.hash = "home"; App.render(); }
  });
  window.addEventListener("hashchange", App.render);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && $("#veil").classList.contains("on")) App.closeSheet(); // 편지는 자동 임시저장돼서 닫아도 안전
  });

  (async () => {
    $("#demo").hidden = !App.DEMO;
    const stats = App.getStats().then((st) => { S.stats = st; }).catch(() => {}); // 숫자는 처음부터 병렬로
    try { await App.loadStatic(); } catch { $("#view").innerHTML = `<p class="lead">데이터를 불러오지 못했어요. 새로고침해 주세요.</p>`; return; }
    // 저장된 코드가 있으면 로그인을 기다리지 않고 내 롤링페이퍼·나만의 리캡도 동시에 받기 시작 (각 요청이 코드를 스스로 확인)
    if (S.code) { App.prefetchInbox && App.prefetchInbox().catch(() => {}); App.prefetchMine && App.prefetchMine().catch(() => {}); }
    if (S.code && !S.me) { // 로그인은 뒤에서: 화면은 바로 그리고, 끝나면 다시 그림
      App.authPending = App.login(S.code).catch(() => App.logout()).finally(() => { App.authPending = null; if (location.hash !== "#recap") App.render(); });
    }
    // 주소로 바로 들어왔을 때(첫 화면): 리캡부터 쭉 보여 주고, 끝나면 홈으로
    if (!location.hash) { history.replaceState(null, "", "#recap"); App.introRecap = true; }
    App.render();
    stats.then(() => { if ((location.hash.replace("#", "") || "home") === "home" && !$("#veil").classList.contains("on")) App.render(); });
  })();
})();
