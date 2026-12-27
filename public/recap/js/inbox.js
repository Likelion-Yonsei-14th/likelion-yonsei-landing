// 내 롤링페이퍼: 공개 전엔 잠긴 편지봉투 + 카운트다운, 공개 후엔 롤링페이퍼 벽
(() => {
  const { S, $, esc, post, DEMO, Demo, store } = App;
  let data = null, tick = null;

  // 봉인된 편지봉투: 접힌 뚜껑 위에 연세대 멋사 로고를 찍은 실링왁스
  const LOGO = ["M30.0391 5.39563C26.6796 5.19115 23.5354 4.38331 20.9074 3.07003C19.5826 2.41339 19.1304 2.15491 18.5062 1.71355C18.2261 1.50907 17.9676 1.34779 17.9136 1.35787C17.8704 1.35787 17.5046 1.60555 17.0842 1.90723C14.4029 3.81307 10.2031 5.13787 5.96088 5.39635L4.75488 5.47195V11.0606C4.75488 17.7796 4.84128 18.8351 5.6268 21.4307C6.58512 24.575 8.082 27.0626 10.4616 29.4638C12.4538 31.4776 14.3273 32.8341 16.9229 34.1373L17.9136 34.6435L18.9907 34.1373C20.2291 33.5664 21.8016 32.6188 23.1473 31.6173C24.4181 30.6806 26.7221 28.3327 27.6163 27.0842C29.0268 25.092 30.3192 22.0982 30.8038 19.697C31.1911 17.7804 31.2451 16.66 31.2451 11.0073V5.47267L30.0391 5.39707V5.39563ZM27.6271 23.3035L24.4397 28.9137L17.9784 28.8921L11.5171 28.8597L8.39448 23.3675C6.67152 20.3414 5.23944 17.7681 5.21784 17.6385C5.18544 17.488 5.35752 17.0676 5.7024 16.4541C7.51176 13.2451 11.2694 6.63331 11.3882 6.42883L11.5495 6.19195L18.0108 6.21355L24.4829 6.24595L24.881 6.94579C25.1071 7.33315 26.5284 9.83155 28.0469 12.5128C29.5654 15.1941 30.8146 17.4556 30.8146 17.5305C30.8146 17.6169 29.3825 20.2118 27.6271 23.302V23.3035Z", "M26.3455 12.5242L22.9536 10.532C21.091 9.43324 19.4645 8.49652 19.3356 8.45404C19.2067 8.40004 18.8618 8.21716 18.571 8.03428C18.2693 7.8514 17.9892 7.7002 17.9359 7.7002C17.8826 7.7002 15.9977 8.78812 13.747 10.1122L9.6552 12.5242L9.6228 17.5318L9.6012 22.5286L13.7578 24.973L17.9251 27.4066L18.6358 27.0084C19.0231 26.7824 19.4004 26.5779 19.4544 26.5563C19.5192 26.5347 21.1018 25.6196 22.9867 24.5208L26.4002 22.5178L26.3786 17.521L26.3462 12.5242H26.3455ZM15.1898 19.9114V16.896L13.639 15.8189C12.7778 15.2372 12.0773 14.7209 12.0773 14.6669C12.0773 14.6237 12.8311 14.5913 13.7462 14.5913H15.4152V19.8675H20.5841L20.5733 17.251L20.5625 14.6453L22.2422 14.6129C23.1682 14.6021 23.922 14.6237 23.922 14.6669C23.922 14.7209 23.2114 15.2271 22.3603 15.8189L20.7986 16.8744V19.8682L20.3926 20.1879C20.0268 20.468 20.0304 20.4608 19.3558 20.9453C19.291 20.9777 18.972 21.2088 18.6343 21.4515C18.1469 21.8007 18.311 21.6826 17.9345 21.9144C17.8884 21.9425 17.2562 21.4623 16.5456 20.9129"]; App.LOGO = LOGO; // 리캡 멋쟁이사자 장에서도 사용
  const blob = (() => { // 살짝 울퉁불퉁한 왁스 테두리 (고정값이라 매번 같은 모양)
    const pts = Array.from({ length: 22 }, (_, i) => {
      const a = (i / 22) * Math.PI * 2, r = 36 + Math.sin(i * 2.7) * 3.2 + Math.cos(i * 1.9) * 2.1;
      return [160 + Math.cos(a) * r, 128 + Math.sin(a) * r];
    });
    // 이웃 점의 중점을 잇는 Q 곡선 (예전 경로는 Q 사이에 좌표만 끼어 있어 SVG 오류였음)
    const f = (v) => v.toFixed(1), mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const m0 = mid(pts[pts.length - 1], pts[0]);
    return `M${f(m0[0])} ${f(m0[1])}` + pts.map((p, i) => { const m = mid(p, pts[(i + 1) % pts.length]); return ` Q${f(p[0])} ${f(p[1])} ${f(m[0])} ${f(m[1])}`; }).join("") + "Z";
  })();
  const DEFS = `<defs>
      <linearGradient id="ep" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbf5ea"/><stop offset="1" stop-color="#efe3cf"/></linearGradient>
      <linearGradient id="ef" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4eadb"/><stop offset="1" stop-color="#e3d2b6"/></linearGradient>
      <linearGradient id="ei" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cdb999"/><stop offset="1" stop-color="#e6d8c0"/></linearGradient>
      <radialGradient id="wx" cx=".38" cy=".32" r=".75"><stop offset="0" stop-color="#ff9a3c"/><stop offset=".55" stop-color="#e8640a"/><stop offset="1" stop-color="#a83f00"/></radialGradient>
      <radialGradient id="wi" cx=".5" cy=".5" r=".5"><stop offset=".7" stop-color="#c95400"/><stop offset="1" stop-color="#e8710f"/></radialGradient>
      <filter id="sh" x="-20%" y="-20%" width="140%" height="160%"><feDropShadow dx="0" dy="3" stdDeviation="3" flood-color="#000" flood-opacity=".3"/></filter>
    </defs>`;
  const seal = `<svg viewBox="118 86 84 84" aria-hidden="true"><g filter="url(#sh)"><path d="${blob}" fill="url(#wx)"/></g>
    <circle cx="160" cy="128" r="27" fill="url(#wi)" opacity=".9"/>
    <circle cx="160" cy="128" r="27.5" fill="none" stroke="#8c3600" stroke-opacity=".45" stroke-width="2"/>
    <circle cx="160" cy="129" r="28.5" fill="none" stroke="#fff" stroke-opacity=".18" stroke-width="1"/>
    <path id="sring" d="M160 128 m-22.6 0 a22.6 22.6 0 1 1 45.2 0 a22.6 22.6 0 1 1 -45.2 0" fill="none"/>
    <circle cx="160" cy="128" r="17.6" fill="none" stroke="#7a2c00" stroke-opacity=".35" stroke-width=".6"/>
    <text font-size="5.2" font-weight="800" fill="#7a2c00" fill-opacity=".85" letter-spacing=".2" dominant-baseline="central"><textPath href="#sring" startOffset="0" textLength="140" lengthAdjust="spacing">LIKELION YONSEI · 14TH · LIKELION YONSEI · 14TH ·</textPath></text>
    <g transform="translate(160 128) scale(.86) translate(-18 -18)">
      <g transform="translate(-.5 -.6)" fill="#fff" opacity=".28">${LOGO.map((d) => `<path d="${d}"/>`).join("")}</g>
      <g fill="#7a2c00" opacity=".85">${LOGO.map((d) => `<path d="${d}"/>`).join("")}</g></g>
    <ellipse cx="141" cy="104" rx="7" ry="3" fill="#fff" opacity=".35" transform="rotate(-28 146 106)"/></svg>`;
  // 리캡 오프닝 봉투에서도 같은 실링을 씀 (id가 겹치지 않게 접미사를 붙여 그라디언트까지 함께 넘김)
  App.sealSVG = (k) => (seal.replace('aria-hidden="true">', `aria-hidden="true">${DEFS}`))
    .replace(/id="(\w+)"/g, `id="$1${k}"`).replace(/url\(#(\w+)\)/g, `url(#$1${k})`).replace(/href="#(\w+)"/g, `href="#$1${k}"`);
  // 층: 봉투 안쪽 → 편지지 → 앞주머니 → 뚜껑 → 실링 (열릴 때 뚜껑이 뒤로 넘어가고 편지지가 올라옴)
  const envelope = (n, open) => `<div class="envx${open ? " can" : ""}" ${open ? `role="button" tabindex="0" aria-label="봉투 열기, ${n}개의 롤링페이퍼"` : `role="img" aria-label="연세대 멋사 실링왁스로 봉인된 편지봉투, ${n}개 도착"`}>
    <svg class="e-back" viewBox="0 0 320 232" aria-hidden="true">${DEFS}<ellipse cx="160" cy="216" rx="140" ry="9" fill="#000" opacity=".35"/><rect x="12" y="20" width="296" height="186" rx="8" fill="url(#ei)"/></svg>
    <div class="e-letters">${["p-pink", "p-mint", "p-sky"].map((c) => `<i class="${c}"></i>`).join("")}</div>
    <svg class="e-front" viewBox="0 0 320 232" aria-hidden="true"><path d="M12 28 L160 126 L308 28 L308 198 Q308 206 300 206 L20 206 Q12 206 12 198 Z" fill="url(#ep)"/>
      <path d="M14 204 L132 116 M306 204 L188 116" stroke="#e2d2b6" stroke-width="2" fill="none"/></svg>
    <svg class="e-flap" viewBox="0 0 320 232" aria-hidden="true"><path d="M12 26 Q12 20 20 20 L300 20 Q308 20 308 26 L172 128 Q160 137 148 128 Z" fill="url(#ef)" filter="url(#sh)"/><clipPath id="fc"><path d="M12 26 Q12 20 20 20 L300 20 Q308 20 308 26 L172 128 Q160 137 148 128 Z"/></clipPath><g class="e-mark" clip-path="url(#fc)"><circle cx="160" cy="128" r="30" fill="#e8640a" opacity=".1"/><circle cx="160" cy="128" r="26" fill="none" stroke="#c95400" stroke-opacity=".18" stroke-width="1.5"/></g></svg>
    <div class="e-seal"><span class="l">${seal}</span></div>
    ${open ? `<div class="e-spk" aria-hidden="true">${"<i>✦</i>".repeat(6)}</div>` : ""}
  </div>`;

  // 내 롤링페이퍼에 들어올 때마다 봉투 개봉부터 다시 시작 (다 읽고 닫으면 그때만 전체보기 벽)
  let seen = false;
  // 다시 들어오면 받아 둔 내용으로 바로 그리고(봉투 개봉은 처음부터), 최신 내용은 뒤에서 다시 받아 바뀐 게 있으면 그때 다시 그림
  let stale = false, gotAt = 0; // 방금(1분 안) 받은 편지함이면 다시 들어와도 새로 묻지 않음

  window.addEventListener("hashchange", () => { if (location.hash === "#inbox") { seen = false; stale = true; } });
  document.addEventListener("click", (e) => {
    if (location.hash === "#inbox" && e.target.closest('a[href="#inbox"],[data-go="inbox"]') && seen) { seen = false; App.render(); }
  }, true);
  const who = (m) => (m.from ? "from. " + esc(m.from) : "익명의 사자");

  const revealAt = () => new Date(S.revealAt || (S.stats && S.stats.revealAt) || "2026-12-28T20:00:00+09:00");
  App.views.inbox = () => {
    // 공개 전 봉투는 고정된 모양이라 서버를 기다리지 않고 바로 그림. 이름·개수만 도착하면 채움
    if (!data && Date.now() < revealAt()) {
      const ph = (w) => `<span class="sk" style="display:inline-block;width:${w};height:.86em;vertical-align:-.06em;border-radius:8px"></span>`;
      return `<section class="sealed"><div class="env">${envelope(0, false)}</div><div aria-busy="true">
        <h2>${S.me ? esc(S.me) : ph("3em")}님에게<br>🧡 ${ph("1.4em")}개가 도착했어요</h2>
        <p class="lead">한 해를 함께한 마음들이 이곳에 고이 봉해져 있어요.<br>우리의 마지막 날, 다 같이 모인 자리에서 열어 볼게요.</p></div></section>`;
    }
    // 필수 편지를 다 쓰고 돌아오면 잠긴 편지함 정보를 버리고 다시 받아 바로 열리게
    if (data && data.needWrite && S.assigned.length && S.assigned.every((t) => S.sent[t])) data = null;
    if (!data) return App.skel.inbox();
    const n = Number(data.count) || 0;
    const peek = DEMO ? `<button class="toggle" id="peek">미리보기: ${data.locked ? "공개된 뒤 화면 보기" : "공개 전 화면으로"}</button>` : "";
    if (data.locked) {
      // 필수 6통을 다 써야 내 편지함이 열림: 공개 전에도 진행 상황을 보여 주고, 공개 뒤 미완료면 남은 편지부터 쓰게 안내
      const need = S.assigned.length || App.REQUIRED;
      const left = data.needWrite ? data.left || [] : S.assigned.filter((t) => !S.sent[t]);
      const done = Math.max(0, need - left.length);
      const gate = !S.assigned.length && !data.needWrite ? "" : left.length
        ? `<div class="gate"><p class="g-k">${data.needWrite ? "편지함이 아직 잠겨 있어요" : "열리기 전에 꼭!"}</p>
            <p class="g-t">필수 ${need}통 중 <b>${done}통</b>을 썼어요. ${data.needWrite ? "남은 편지를 다 쓰면 바로 열려요." : `${need}통을 모두 써야 12월 28일에 내 편지함이 열려요.`}</p>
            <div class="g-bar" role="img" aria-label="필수 ${need}통 중 ${done}통"><i style="width:${(done / need) * 100}%"></i></div>
            <p class="g-left">남은 사람 · ${left.map(esc).join(", ")}</p>
            <button class="b2 pri" data-go="write">남은 ${left.length}통 쓰러 가기</button></div>`
        : `<div class="gate ok"><p class="g-t">✅ 필수 ${need}통 완료! 12월 28일 20:00에 함께 열어요.</p></div>`;
      return `<section class="sealed"><div class="env">${envelope(n, false)}</div><div>
        <h2>${esc(data.name)}님에게<br>🧡 ${n}개가 도착했어요</h2>
        <p class="lead">${data.needWrite ? "모두의 편지가 열렸어요. 내가 써야 할 편지를 마저 쓰면 내 편지함도 열려요." : "한 해를 함께한 마음들이 이곳에 고이 봉해져 있어요.<br>우리의 마지막 날, 다 같이 모인 자리에서 열어 볼게요."}</p>${gate}${peek}${App.reviewLink}</div></section>`;
    }
    if (!data.messages.length) return `<h2>${esc(data.name)}님에게 온 편지</h2><p class="lead">아직 도착한 롤링페이퍼가 없어요.</p>${App.reviewLink}`;
    if (!seen) return `<section class="unseal"><div class="env">${envelope(n, true)}</div>
        <h2>${esc(data.name)}님에게<br>🧡 ${n}개가 도착했어요</h2>
        <p class="lead" id="tap">봉투를 눌러 열어 보세요</p>${peek}</section>`;
    const tilt = [-2, 1.5, -1, 2, -1.5, 1];
    return `<div class="head"><div><h2>${esc(data.name)}님에게 온 편지</h2>
        <p class="lead" style="margin:0">${n}명이 남긴 1년치 마음이에요. 쪽지를 누르면 크게 읽을 수 있어요.</p></div>
        ${peek ? `<div class="mini">${peek}</div>` : ""}</div>
      <div class="wall">${data.messages.map((m, i) =>
        `<button class="note p-${esc(m.paper)}" data-read="${i}" style="transform:rotate(${tilt[i % 6]}deg)">${photo(m, "sm")}${esc(m.body)}<span class="who">${who(m)}</span><span class="st">${esc(m.sticker)}</span></button>`).join("")}</div>
      ${App.reviewLink}`;
  };

  /* ---------- 한 장씩 읽기 ---------- */
  let at = 0, busy = false;
  const reduce = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const photo = (m, cls) => (m.img ? App.polaroid("id:" + m.img, { id: m.img }, cls) : "");
  // 소인: 우표 위에 반쯤 걸친 날짜 도장
  const POST = '<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="27" fill="none" stroke="currentColor" stroke-width="1.4"/><circle cx="32" cy="32" r="21" fill="none" stroke="currentColor" stroke-width=".8"/><path id="pm" d="M32 32 m-24 0 a24 24 0 1 1 48 0 a24 24 0 1 1 -48 0" fill="none"/><text font-size="5.4" font-weight="700" fill="currentColor" letter-spacing=".6"><textPath href="#pm" startOffset="2">LIKELION YONSEI ✦ 14TH ✦ SEOUL ✦</textPath></text><text x="32" y="30" text-anchor="middle" font-size="7.5" font-weight="800" fill="currentColor">12.28</text><text x="32" y="39" text-anchor="middle" font-size="5.5" font-weight="700" fill="currentColor">2026</text></svg>';
  const letter = (i) => { const m = data.messages[i];
    return `<article class="lt p-${esc(m.paper)}"><header class="lh"><span class="to">To. ${esc(data.name)}</span><span class="stamp"><b></b><i>${esc(m.sticker)}</i>${POST}</span></header>${photo(m)}<p>${esc(m.body)}</p><footer><span class="who">${who(m)}</span></footer></article>`; };
  const CHL = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>', CHR = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';
  function openReader(i) {
    at = i;
    const rd = document.createElement("div");
    rd.className = "reader"; rd.id = "reader"; rd.setAttribute("role", "dialog"); rd.setAttribute("aria-modal", "true"); rd.setAttribute("aria-label", "롤링페이퍼 읽기");
    rd.innerHTML = `<button class="rx" data-rd="close" aria-label="닫기">✕</button>
      <div class="stage" id="stage">${letter(at).replace('class="lt ', 'class="lt first ')}</div>
      <div class="rnav"><button data-rd="prev" aria-label="이전 쪽지">${CHL}</button><span id="rc"></span><button data-rd="next" aria-label="다음 쪽지">${CHR}</button></div>`;
    document.body.appendChild(rd); document.body.classList.add("lock");
    requestAnimationFrame(() => rd.classList.add("on"));
    sync(); rd.querySelector("[data-rd=next]").focus();
  }
  function sync() {
    const total = data.messages.length, rc = $("#rc"); if (!rc) return;
    rc.textContent = `${at + 1} / ${total}`;
    $("#reader [data-rd=prev]").disabled = at === 0;
    const nx = $("#reader [data-rd=next]");
    nx.innerHTML = at === total - 1 ? "전체보기" : CHR; nx.classList.toggle("end", at === total - 1);
    nx.setAttribute("aria-label", at === total - 1 ? "전체보기" : "다음 쪽지");
  }
  function go(d) {
    const total = data.messages.length, to = at + d;
    if (busy) return;
    if (to >= total) return closeReader();
    if (to < 0) return;
    const stage = $("#stage"), old = stage.firstElementChild;
    at = to; sync();
    if (reduce()) { stage.innerHTML = letter(at); return; }
    busy = true;
    stage.insertAdjacentHTML("beforeend", letter(at));
    const nu = stage.lastElementChild;
    nu.classList.add(d > 0 ? "in-next" : "in-prev");
    old.classList.add(d > 0 ? "out-next" : "out-prev");
    setTimeout(() => { old.remove(); nu.classList.remove("in-next", "in-prev"); busy = false; }, 620);
  }
  function closeReader() {
    const rd = $("#reader"); if (!rd) return;
    seen = true;
    rd.classList.remove("on"); document.body.classList.remove("lock");
    setTimeout(() => { rd.remove(); if (location.hash === "#inbox") App.render(); }, reduce() ? 0 : 360);
  }
  // 봉인 해제: 실링이 갈라지고 → 뚜껑이 넘어가고 → 편지지가 올라온 뒤 읽기 화면
  function unseal(env) {
    if (env.classList.contains("opening")) return;
    env.classList.add("opening"); try { navigator.vibrate && navigator.vibrate(12); } catch {} const tap = $("#tap"); if (tap) tap.textContent = "여는 중…";
    setTimeout(() => openReader(0), reduce() ? 0 : 2350);
  }

  document.addEventListener("click", (e) => {
    const env = e.target.closest(".envx.can"); if (env) return unseal(env);
    const r = e.target.closest("[data-read]"); if (r && data) return openReader(Number(r.dataset.read));
    const b = e.target.closest("[data-rd]"); if (!b) return;
    if (b.dataset.rd === "close") closeReader(); else go(b.dataset.rd === "next" ? 1 : -1);
  });
  document.addEventListener("keydown", (e) => {
    if ($("#reader")) {
      if (e.key === "ArrowRight") go(1); else if (e.key === "ArrowLeft") go(-1); else if (e.key === "Escape") closeReader();
      return;
    }
    const env = e.target.closest && e.target.closest(".envx.can");
    if (env && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); unseal(env); }
  });
  let sx = null; // 좌우로 밀어서 넘기기
  document.addEventListener("touchstart", (e) => { if ($("#reader")) sx = e.touches[0].clientX; }, { passive: true });
  document.addEventListener("touchend", (e) => {
    if (sx == null || !$("#reader")) return;
    const dx = e.changedTouches[0].clientX - sx; sx = null;
    if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
  });

  App.after = App.after || {};
  App.after.inbox = async () => {
    clearInterval(tick);
    if (!data) {
      try { await App.prefetchInbox(); }
      catch (err) { $("#view").innerHTML = `<p class="lead">${esc(err.message || "불러오지 못했어요.")}</p>`; return; }
      if (location.hash !== "#inbox") return;
      $("#view").innerHTML = App.views.inbox();
    } else if (stale && Date.now() - gotAt > 60000) {
      stale = false; gotAt = Date.now();
      const before = JSON.stringify(data);
      post("inbox", { code: S.code }).then((j) => {
        if (JSON.stringify(j) === before) return;
        data = j; photosOf(j);
        // 봉투를 여는 중이거나 읽는 중이면 화면을 바꾸지 않음
        if (location.hash === "#inbox" && !$("#reader") && !document.querySelector(".envx.opening")) $("#view").innerHTML = App.views.inbox();
      }).catch(() => {});
    }
    if (data.locked) tick = setInterval(() => {
      if (location.hash !== "#inbox") return clearInterval(tick);
      if (!data.needWrite && new Date() >= new Date(data.revealAt)) { data = null; clearInterval(tick); return App.render(); } // 공개 시각이 되면 자동으로 열림
    }, 30000);
  };

  document.addEventListener("click", async (e) => {
    if (e.target.id !== "peek" || !DEMO) return;
    Demo.db.revealed = !Demo.db.revealed; S.revealed = Demo.db.revealed; seen = false; data = null; App.render();
  });
  let inflight = null;
  // 사진은 한 장에 2~3초라, 편지함이 열리면 봉투 여는 동안 뒤에서 미리 받아 둠
  const photosOf = (j) => { if (j && !j.locked) App.getPhotos((j.messages || []).filter((m) => m.img).map((m) => m.img)); };
  App.seedInbox = (j) => { if (j && !j.error) { data = j; gotAt = Date.now(); photosOf(j); } };
  App.prefetchInbox = () => { // 로그인 직후 미리 받아 두고, 화면에 들어오면 같은 요청을 이어서 기다림
    if (data) return Promise.resolve(data);
    if (App.bootFlight) return App.bootFlight.then(() => data || App.prefetchInbox());
    if (!inflight && S.code) inflight = post("inbox", { code: S.code }).then((j) => { data = j; gotAt = Date.now(); photosOf(j); return j; }).finally(() => { inflight = null; });
    return inflight || Promise.reject(new Error("코드를 다시 입력해 주세요."));
  };
  App.resetInbox = () => { data = null; inflight = null; stale = false; };
})();
