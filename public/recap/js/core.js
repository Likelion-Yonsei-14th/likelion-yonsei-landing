// 공통: 상태, API 호출(실제/미리보기), 유틸, 로그인 시트
window.App = (() => {
  const CFG = window.CONFIG || {};
  const REQUIRED = CFG.REQUIRED || 6;
  const DEMO = !CFG.API;
  const PARTS = { "기획/디자인": "p-pink", "프론트엔드": "p-sky", "백엔드": "p-mint" };
  const PAPERS = ["cream", "pink", "mint", "sky", "lilac", "lemon"];
  const STICKERS = ["🦁", "🔥", "💛", "🎉", "🍀"]; // 자주 쓰는 5개 + 직접 입력

  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const store = {
    // 카톡 인앱 브라우저를 닫아도 로그인이 유지되도록 localStorage 사용 (개인 폰 링크 전제)
    get(k) { try { return JSON.parse(localStorage.getItem("rp14:" + k)); } catch { return null; } },
    set(k, v) { try { localStorage.setItem("rp14:" + k, JSON.stringify(v)); } catch {} },
    del(k) { try { localStorage.removeItem("rp14:" + k); } catch {} },
  };

  // 상태
  const S = {
    members: [], recap: [], stats: null,
    code: store.get("code"), me: null, part: "", assigned: [], sent: {}, extra: store.get("extra") || [],
    revealAt: null, revealed: false,
  };
  const part = (n) => (S.members.find((m) => m.name === n) || {}).part || "";

  function toast(msg) {
    const t = $("#toast"); t.textContent = msg; t.classList.add("on");
    clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove("on"), 2200);
  }

  async function loadStatic() {
    const get = (u) => fetch(u, { cache: "no-store" }).then((r) => (r.ok ? r.json() : Promise.reject(r.status)));
    const [m, r] = await Promise.all([get("data/members.json"), get("data/recap.json")]);
    S.members = m; S.recap = r.slides;
  }

  /* ---------- API ---------- */
  // 공개 순간처럼 한꺼번에 몰리면 Apps Script가 동시 실행 한도(계정당 30)로 요청을 튕겨 냄.
  // 그때는 1·2·4초(+무작위)를 두고 최대 3번 다시 보냄. 쓰기·삭제는 같은 칸을 덮어써서 다시 보내도 안전
  const busy = (m) => /too many|simultaneous|invoked|rate|exceeded|timed out|Service/i.test(m || "");
  const nap = (i) => new Promise((ok) => setTimeout(ok, 1000 * 2 ** i + Math.random() * 800));
  async function post(action, payload) {
    if (DEMO) return Demo.post(action, payload);
    let last;
    for (let i = 0; i < 4; i++) {
      if (i) await nap(i - 1);
      let r, j;
      try {
        r = await fetch(CFG.API, {
          method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify({ action, ...payload }),
        });
      } catch { last = new Error("인터넷 연결을 확인하고 다시 시도해 주세요."); continue; }
      try { j = await r.json(); } catch { last = new Error("서버가 잠시 응답하지 않아요. 조금 뒤에 다시 시도해 주세요."); continue; }
      if (j.error && busy(j.error)) { last = new Error("서버가 잠시 붐벼요. 조금 뒤에 다시 시도해 주세요."); continue; }
      if (j.error) throw new Error(j.error);
      return j;
    }
    throw last;
  }
  // 이스터에그를 처음 연 순간을 남김. 화면은 기다리지 않고, 실패해도 조용히 넘어감 (페이지당 에그별 한 번)
  const eggSent = {};
  function egg(name) {
    if (eggSent[name]) return; eggSent[name] = true;
    post("egg", { code: S.code || "", egg: name }).catch(() => {});
  }
  async function getStats() {
    if (DEMO) return Demo.stats();
    for (let i = 0; ; i++) { // 첫 요청이 서버도 깨워 둠(콜드 스타트 완화)
      try { const j = await (await fetch(CFG.API + "?action=stats")).json(); if (!j.error || i >= 2) return j; } catch (e) { if (i >= 2) throw e; }
      await nap(i);
    }
  }

  /* ---------- 로딩 스켈레톤: 앱스 스크립트 응답(1~3초) 동안 실제 화면 자리를 반투명 칸으로 ---------- */
  const sk = (st) => `<i class="sk" style="${st}"></i>`;
  const skel = {
    write: () => `<div class="head" aria-busy="true"><div style="flex:1;min-width:0">${sk("height:34px;width:min(320px,72%)")}${sk("height:16px;width:min(240px,58%);margin-top:12px")}</div>${sk("width:132px;height:58px;border-radius:999px")}</div>
      ${sk("height:14px;width:70px;margin:28px 0 12px")}<div class="grid">${Array.from({ length: 6 }, () => sk("").replace('class="sk"', 'class="sk sk-card"')).join("")}</div>`,
    inbox: () => `<section class="sealed" aria-busy="true"><div class="env">${sk("aspect-ratio:320/232;width:100%;max-width:480px;margin:0 auto;border-radius:14px")}</div>
      <div>${sk("height:36px;width:min(280px,70%)")}${sk("height:36px;width:min(340px,85%);margin-top:10px")}${sk("height:16px;width:min(300px,75%);margin-top:18px")}</div></section>`,
    mine: () => `<div class="head" aria-busy="true"><div style="flex:1;min-width:0">${sk("height:34px;width:min(280px,70%)")}${sk("height:16px;width:min(320px,80%);margin-top:12px")}</div></div>
      ${sk("aspect-ratio:9/16;width:min(300px,100%);margin:8px auto 0;border-radius:20px")}`,
  };

  // 공개 시각: 서버가 알려 준 값이 오기 전에도 화면을 바로 그릴 수 있게 기본값을 둠
  const revealAt = () => new Date(S.revealAt || (S.stats && S.stats.revealAt) || "2026-12-28T20:00:00+09:00");
  // 공개되면 편지 쓰기·수정은 마감 (서버도 같은 기준으로 막음)
  const isRevealed = () => !!(S.revealed || (S.stats && S.stats.revealed)) || Date.now() >= revealAt().getTime();
  // 로그인 = boot 한 번: 로그인·내 롤링페이퍼·나만의 리캡·리캡 장면·현황을 한 요청으로 받음.
  // (공개 순간 28명이 동시에 열어도 서버 동시 실행 한도 30 안에 들어가게)
  // 서버가 아직 boot 를 모르면 예전처럼 따로따로 받음
  async function login(code) {
    let done; // 편지함·나만의 리캡·리캡 화면은 이 약속이 끝날 때(받은 값을 다 넣은 뒤)까지 기다렸다 씀
    App.bootFlight = new Promise((r) => { done = r; });
    try { return await loginBoot(code); } finally { App.bootFlight = null; done(); }
  }
  async function loginBoot(code) {
    const b = await post("boot", { code }).catch((e) => { if (/unknown action/.test(e.message)) return null; throw e; });
    const j = b ? b.login : await post("login", { code });
    S.code = code; store.set("code", code);
    store.set("me", j); // 다음 방문 땐 이걸로 바로 그리고 뒤에서 새로 받음 (내 기기에만 저장)
    applyLogin(j);
    if (b) {
      if (b.stats && !b.stats.error) { S.stats = b.stats; store.set("stats", b.stats); }
      App.seedInbox && App.seedInbox(b.inbox);
      App.seedMine && App.seedMine(b.mystory);
      S.bootStories = b.stories;
    } else {
      // 내 롤링페이퍼·나만의 리캡도 리캡을 보는 동안 뒤에서 미리 받아 둠 (들어가면 바로 뜸)
      setTimeout(() => { App.prefetchInbox && App.prefetchInbox().catch(() => {}); App.prefetchMine && App.prefetchMine().catch(() => {}); }, 0);
    }
    return j;
  }
  // 편지를 쓰거나 지우면 저장해 둔 로그인 정보의 '보낸 편지'도 맞춰 둠 (다음 방문 첫 화면이 최신)
  const cacheMe = () => { const m = store.get("me"); if (m) store.set("me", { ...m, sent: Object.values(S.sent) }); };
  function applyLogin(j) {
    S.me = j.name; S.part = j.part; S.assigned = j.assigned;
    S.sent = Object.fromEntries(j.sent.map((m) => [m.to, m]));
    S.revealAt = new Date(j.revealAt); S.revealed = j.revealed;
    // 서버에 글이 있는 '추가한 사람'은 다시 목록에 복원
    j.sent.forEach((m) => { if (!S.assigned.includes(m.to) && !S.extra.includes(m.to)) S.extra.push(m.to); });
    store.set("extra", S.extra);
  }
  function logout() { store.del("code"); store.del("extra"); store.del("me"); Object.assign(S, { code: null, me: null, assigned: [], sent: {}, extra: [] }); }

  /* ---------- 로그인 시트 ---------- */
  // 시트(모달): 열릴 때 뒤 화면 스크롤 잠금, 포커스는 시트 안으로
  let lastFocus = null;
  function openSheet(html, opts = {}) {
    lastFocus = document.activeElement;
    const sh = $("#sheet"); sh.innerHTML = html; sh.dataset.guard = opts.guard ? "1" : "";
    $("#veil").classList.add("on"); document.body.classList.add("lock");
  }
  function closeSheet() {
    if (App.onSheetClose) { try { App.onSheetClose(); } catch {} App.onSheetClose = null; }
    $("#veil").classList.remove("on"); document.body.classList.remove("lock");
    if (lastFocus && lastFocus.focus) try { lastFocus.focus(); } catch {}
  }

  function askCode(next) {
    openSheet(`<button class="sx" data-close aria-label="닫기"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
      <h3>개인 코드를 입력해 주세요</h3>
      <p class="hint">운영진이 카톡으로 보낸 6자리 코드예요. 이 코드로 쓰고, 우리의 마지막 날 현장에서 내 롤링페이퍼도 열어요.</p>
      <form class="code" id="cf"><input id="code" maxlength="6" autocomplete="one-time-code" autocapitalize="characters" placeholder="A1B2C3" aria-label="개인 코드"><button class="b2 pri" id="cbtn">확인</button></form>
      <div class="err" id="err"></div>`);
    setTimeout(() => $("#code").focus(), 50);
    $("#cf").onsubmit = async (e) => {
      e.preventDefault();
      const c = $("#code").value.trim().toUpperCase();
      if (c.length < 4) { $("#err").textContent = "코드를 다시 확인해 주세요."; return; }
      $("#cbtn").disabled = true; $("#cbtn").textContent = "확인 중…";
      try { await login(c); closeSheet(); location.hash = next; App.render(); toast(`${S.me}님, 반가워요!`); }
      catch (err) { $("#err").textContent = err.message || "잠시 후 다시 시도해 주세요."; }
      finally { const b = $("#cbtn"); if (b) { b.disabled = false; b.textContent = "확인"; } }
    };
  }

  /* ---------- 편지 사진 (선택 1장) ----------
     가로 사진은 인스탁스 와이드(99:62), 세로 사진은 인스탁스 미니(46:62) 비율로 가운데를 잘라 작게 압축 */
  const PHOTO_MAX = 150000; // 서버 한도(4칸 × 45,000자) 안쪽
  async function makePhoto(file) {
    const url = URL.createObjectURL(file), im = new Image(); im.src = url;
    try { await im.decode(); } finally { setTimeout(() => URL.revokeObjectURL(url), 2000); }
    const w = im.naturalWidth, h = im.naturalHeight, wide = w >= h, r = wide ? 99 / 62 : 46 / 62;
    let sw = w, sh = h; if (w / h > r) sw = h * r; else sh = w / r;
    for (const L of [1000, 820, 660]) {
      const c = document.createElement("canvas");
      c.width = wide ? L : Math.round(L * r); c.height = wide ? Math.round(L / r) : L;
      c.getContext("2d").drawImage(im, (w - sw) / 2, (h - sh) / 2, sw, sh, 0, 0, c.width, c.height);
      for (let q = 0.82; q >= 0.5; q -= 0.08) { const u = c.toDataURL("image/jpeg", q); if (u.length <= PHOTO_MAX) return u; }
    }
    throw new Error("사진 용량을 줄이지 못했어요. 다른 사진으로 해 볼까요?");
  }
  // 받아 온 사진은 기억해 두고, 같은 사진을 그린 자리(data-pk)를 한꺼번에 채움
  const photos = {};
  function getPhoto(key, req) {
    if (!(key in photos)) photos[key] = post("letterimg", { code: S.code, ...req }).then((j) => (photos[key] = j.img || "")).catch(() => { delete photos[key]; return null; });
    return Promise.resolve(photos[key]);
  }
  function getPhotos(ids) { // 편지함의 사진을 한 요청으로. 실패하면 사진마다 따로 받는 예전 방식으로 넘어감
    ids = ids.filter((id) => !(("id:" + id) in photos));
    if (!ids.length) return;
    const all = post("letterimgs", { code: S.code, ids }).then((j) => j.imgs || {}).catch(() => null);
    ids.forEach((id) => { const k = "id:" + id; photos[k] = all.then((m) => m === null ? (delete photos[k], null) : (photos[k] = m[id] || "")); });
  }
  const setPhoto = (key, src) => { photos[key] = src; fillPhoto(key, src); };
  function fillPhoto(key, src) {
    document.querySelectorAll(`[data-pk="${CSS.escape(key)}"]`).forEach((f) => {
      if (!src) return f.remove();
      f.classList.remove("ld"); f.querySelector(".ip").innerHTML = `<img src="${esc(src)}" alt="함께 보낸 사진" onload="this.naturalHeight>this.naturalWidth&&this.closest('.lph').classList.add('mini')">`;
    });
  }
  // 인스탁스 프레임. 아직 없으면 빈 프레임을 먼저 그리고 받아 오는 대로 채움
  function polaroid(key, req, cls = "") {
    const has = typeof photos[key] === "string";
    if (has && !photos[key]) return "";
    if (!has) getPhoto(key, req).then((src) => src !== null ? fillPhoto(key, src)
      : setTimeout(() => getPhoto(key, req).then((s) => s !== null && fillPhoto(key, s)), 4000 + Math.random() * 3000));
    return `<figure class="lph ${cls}${has ? "" : " ld"}" data-pk="${esc(key)}"><div class="ip">${has ? `<img src="${esc(photos[key])}" alt="함께 보낸 사진" onload="this.naturalHeight>this.naturalWidth&&this.closest('.lph').classList.add('mini')">` : ""}</div></figure>`;
  }

  /* ---------- 미리보기용 가짜 서버 ---------- */
  const Demo = {
    db: {
      assigned: ["고선태", "구서영", "이수정", "이유준", "이윤서", "이정준"],
      sent: [
        { to: "고선태", body: "선태야 백엔드 파트 1년 동안 진짜 든든했다. 세션 자료 새벽까지 만들던 거 다 봤어. 고맙다!", paper: "mint", sticker: "🔥", anonymous: false },
        { to: "이윤서", body: "윤서 덕분에 우리 행사 포스터가 늘 제일 예뻤어요 💛", paper: "pink", sticker: "💛", anonymous: false },
      ],
      total: 143, writers: 24, revealed: false,
      inbox: [
        { from: "고선태", body: "대표님 1년 동안 진짜 고생 많으셨어요. 경진대회 준비하면서 새벽마다 단톡 울리던 거 평생 못 잊을 듯 ㅋㅋ", paper: "mint", sticker: "🔥" },
        { from: null, body: "형 덕분에 처음으로 서비스 배포까지 해봤어요. 내년에도 밥 사주세요!!", paper: "lemon", sticker: "🦁" },
        { from: "이윤서", body: "회의 때마다 정리 깔끔하게 해주셔서 늘 감사했어요. 졸업 전까지 자주 봐요 :)", paper: "pink", sticker: "💛" },
        { from: "임기주", body: "대동제 오픈 전날 밤, 같이 버그 잡던 거 레전드였다", paper: "sky", sticker: "💻", img: "demo-unity" },
        { from: null, body: "멋사 하길 진짜 잘했다고 생각하게 해준 사람. 고마워요", paper: "cream", sticker: "🥹" },
        { from: "조민준", body: "대상 받은 거 반은 형 덕분임 ㅋㅋ 고생했어", paper: "lilac", sticker: "🎉", img: "demo-chak" },
      ],
    },
    reveal: new Date("2026-12-28T20:00:00+09:00"),
    async post(action, p) {
      await new Promise((r) => setTimeout(r, 250));
      const d = this.db;
      if (action === "login") return { name: "우태호", part: "백엔드", assigned: d.assigned, sent: d.sent, revealAt: this.reveal.toISOString(), revealed: d.revealed };
      if (action === "write") {
        if (d.revealed && (!d.assigned.includes(p.to) || d.sent.some((m) => m.to === p.to))) return { error: "롤링페이퍼가 공개되어 이제 편지를 쓰거나 고칠 수 없어요." };
        d.imgs = d.imgs || {}; if (p.img !== undefined) d.imgs[p.to] = p.img;
        const i = d.sent.findIndex((m) => m.to === p.to); const row = { to: p.to, body: p.body, paper: p.paper, sticker: p.sticker, anonymous: !!p.anonymous, img: !!d.imgs[p.to] };
        if (i >= 0) d.sent[i] = row; else { d.sent.push(row); d.total++; }
        return { ok: true };
      }
      if (action === "delete") { const i = d.sent.findIndex((m) => m.to === p.to); if (i >= 0) { d.sent.splice(i, 1); d.total--; } return { ok: true }; }
      if (action === "inbox") {
        if (!d.revealed) return { locked: true, name: "우태호", count: d.inbox.length, revealAt: this.reveal.toISOString() };
        const left = d.assigned.filter((t) => !d.sent.some((m) => m.to === t)); // 서버와 같게: 필수 6통을 다 써야 열림
        if (left.length) return { locked: true, needWrite: true, left, name: "우태호", count: d.inbox.length, revealAt: this.reveal.toISOString() };
        return { locked: false, name: "우태호", count: d.inbox.length, messages: d.inbox };
      }
      if (action === "myreview") return { review: this.reviews?.get(p.code) || null };
      if (action === "savereview") {
        this.reviews = this.reviews || new Map();
        this.reviews.set(p.code, p.review);
        return { ok: true };
      }
      if (action === "mystory") return { story: d.story ? { name: "우태호", part: "백엔드", ...d.story } : null };
      if (action === "savestory") { d.story = { meta: p.meta, img: p.img }; return { ok: true }; }
      if (action === "delstory") { d.story = null; return { ok: true }; }
      if (action === "stories") {
        const all = [...(d.story ? [{ name: "우태호", part: "백엔드", meta: d.story.meta }] : []),
          { name: "이윤서", part: "기획/디자인", meta: { text: "포스터만 47장 만든 해", style: "dark", tx: 50, ty: 78, sticker: "💛", sx: 78, sy: 20, tone: "pink" } },
          { name: "임기주", part: "프론트엔드", meta: { text: "대동제 전날 밤 새벽 4시", style: "plain", tx: 50, ty: 50, sticker: "🌙", sx: 30, sy: 30, tone: "ink" } }];
        return d.revealed ? { locked: false, stories: all } : { locked: true, count: all.length };
      }
      if (action === "letterimg") return { img: p.to ? (d.imgs || {})[p.to] || "" : ({ "demo-unity": "img/recap/unity.jpg", "demo-chak": "img/recap/chak.jpg" })[p.id] || "" };
      if (action === "boot") return { login: await this.post("login", p), inbox: await this.post("inbox", p), mystory: await this.post("mystory", p), stories: await this.post("stories", p), stats: await this.stats() };
      if (action === "letterimgs") { const m = { "demo-unity": "img/recap/unity.jpg", "demo-chak": "img/recap/chak.jpg" }, o = {}; if (d.revealed) (p.ids || []).forEach((id) => { if (m[id]) o[id] = m[id]; }); return { imgs: o }; }
      if (action === "egg") return { ok: true };
      if (action === "storyimg") return { img: p.name === "우태호" && d.story ? d.story.img : "" };
      throw new Error("unknown");
    },
    async stats() { return { members: 29, total: this.db.total, writers: this.db.writers, doneRequired: 9, revealAt: this.reveal.toISOString(), revealed: this.db.revealed }; },
  };

  return { revealAt, isRevealed, applyLogin, cacheMe, makePhoto, getPhoto, getPhotos, setPhoto, polaroid, skel, CFG, REQUIRED, DEMO, PARTS, PAPERS, STICKERS, $, esc, S, part, store, toast, loadStatic, post, egg, getStats, login, logout, openSheet, closeSheet, askCode, Demo, views: {} };
})();
