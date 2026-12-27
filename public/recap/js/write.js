// 쓰기: 필수 6명 카드 + '+'로 추가한 사람 + 편지지 에디터
(() => {
  const { S, $, esc, part, PARTS, PAPERS, STICKERS, REQUIRED, post, store, toast, openSheet, closeSheet } = App;
  const TILT = [-1.5, 1, -0.5, 1.5, -1, 0.6, -0.8];
  let draft = null;

  const ring = (n, t) => {
    const r = 26, c = 2 * Math.PI * r, f = c * Math.min(n, t) / t;
    return `<svg class="ring" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="${r}" fill="none" stroke="#2e2b28" stroke-width="7"/><circle cx="32" cy="32" r="${r}" fill="none" stroke="#ff7710" stroke-width="7" stroke-linecap="round" stroke-dasharray="${f} ${c}" transform="rotate(-90 32 32)"/></svg>`;
  };
  // 임시저장: 받는 사람별로 기기에 저장해 두고, 보내면 지움
  const dkey = (to) => `draft:${S.code}:${to}`;
  const saveDraft = (to) => { if (draft && draft.body.trim()) store.set(dkey(to), draft); else store.del(dkey(to)); };
  // 보낸 편지엔 우표 + 소인. 우표 테두리는 구멍(천공)을 mask로 뚫고, 가운데 멋사 로고
  let sid = 0;
  // 받는 사람에 따라 우표가 달라짐: 아기사자 · 운영진 · 파트장 · 대표(이스터에그, 왕관 금색)
  const BOSS = "우태호";
  const kindOf = (n) => {
    const m = (S.members || []).find((x) => x.name === n) || {};
    return n === BOSS || m.note === "대표" ? "boss" : m.note === "파트장" ? "lead" : m.role === "운영진" ? "staff" : "cub";
  };
  const STAMP = { // 종이색 · 하단 글씨 · 글씨색 · 라벨
    cub: ["#fffaf0", "BABY LION", "#2b2620", "아기사자"],
    staff: ["#fffaf0", "STAFF", "#2b2620", "운영진"],
    lead: ["#f6efe2", "PART LEAD", "#7a2f0b", "파트장"],
    boss: ["#fbf3dc", "BOSS ONLY", "#8a6414", "대표"],
  };
  const stamp = (kind) => {
    const vip = kind === "boss";
    const id = "pf" + sid++, holes = [];
    for (let k = 0; k <= 8; k++) { const x = 2 + k * 5; holes.push(`<circle cx="${x}" cy="0" r="1.6"/><circle cx="${x}" cy="52" r="1.6"/>`); }
    for (let k = 0; k <= 10; k++) { const y = 1 + k * 5; holes.push(`<circle cx="0" cy="${y}" r="1.6"/><circle cx="42" cy="${y}" r="1.6"/>`); }
    const logo = (App.LOGO || []).map((d) => `<path d="${d}"/>`).join("");
    const star = (x, y, r, c) => { let d = ""; for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? r * .45 : r; d += `${k ? "L" : "M"}${(x + rr * Math.cos(a)).toFixed(2)} ${(y + rr * Math.sin(a)).toFixed(2)}`; } return `<path d="${d}Z" fill="${c}"/>`; };
    const face = kind === "staff"
      ? `<rect x="4.5" y="4.5" width="33" height="34" rx="1.5" fill="#1a0d00"/>
      <rect x="6.2" y="6.2" width="29.6" height="30.6" rx="1" fill="none" stroke="#ff7710" stroke-width=".5" stroke-dasharray="1.4 1"/>
      <g transform="translate(10 9) scale(.61)" fill="#ff7710">${logo}</g>`
      : kind === "lead"
      ? `<rect x="4.5" y="4.5" width="33" height="34" rx="1.5" fill="#ff7710"/>
      <path d="M4.5 4.5h33v12L4.5 30Z" fill="#ff8f33" opacity=".55"/>
      <rect x="6.2" y="6.2" width="29.6" height="30.6" rx="1" fill="none" stroke="#1a0d00" stroke-width=".9"/>
      ${star(11, 11, 2.6, "#1a0d00")}
      <g transform="translate(11.5 11.5) scale(.56)" fill="#1a0d00">${logo}</g>`
      : vip
      ? `<rect x="4.5" y="4.5" width="33" height="34" rx="1.5" fill="#1a0d00"/>
      <rect x="6" y="6" width="30" height="31" rx="1" fill="none" stroke="#e8b84a" stroke-width=".6"/>
      <path d="M14.5 13.2 L15.6 7.6 L18.6 10.6 L21 6.4 L23.4 10.6 L26.4 7.6 L27.5 13.2 Z" fill="#e8b84a"/>
      <circle cx="15.6" cy="7.4" r=".9" fill="#e8b84a"/><circle cx="21" cy="6.2" r=".9" fill="#e8b84a"/><circle cx="26.4" cy="7.4" r=".9" fill="#e8b84a"/>
      <g transform="translate(12.2 14.2) scale(.48)" fill="#e8b84a">${logo}</g>`
      : `<rect x="4.5" y="4.5" width="33" height="34" rx="1.5" fill="#ff7710"/>
      <g transform="translate(9.5 8.5) scale(.64)" fill="#fffaf0">${logo}</g>`;
    const [paper, label, ink, ko] = STAMP[kind] || STAMP.cub;
    return `<span class="stamp ${kind}${vip ? " vip" : ""}" role="img" aria-label="${ko}에게 보냄"><svg viewBox="-2 -2 46 56" aria-hidden="true">
      <defs><mask id="${id}"><rect x="0" y="0" width="42" height="52" fill="#fff"/><g fill="#000">${holes.join("")}</g></mask></defs>
      <g mask="url(#${id})"><rect x="0" y="0" width="42" height="52" fill="${paper}"/></g>
      ${face}
      <text x="21" y="47.5" text-anchor="middle" font-size="5.6" font-weight="800" fill="${ink}" letter-spacing=".3">${label}</text></svg>
      <svg class="pmk" viewBox="0 0 60 40" aria-hidden="true"><g fill="none" stroke="#b8361a" stroke-width="1.6" opacity=".78">
        <circle cx="20" cy="20" r="15"/><circle cx="20" cy="20" r="11.5" stroke-width=".8"/>
        <path d="M36 12 q4 -3 8 0 t8 0 t8 0 M36 20 q4 -3 8 0 t8 0 t8 0 M36 28 q4 -3 8 0 t8 0 t8 0"/></g>
        <text x="20" y="23" text-anchor="middle" font-size="8.6" font-weight="800" fill="#b8361a" opacity=".85" letter-spacing="-.2">14th</text></svg></span>`;
  };
  const card = (n, i, sub, tag, removable) =>
    `<button class="card ${PARTS[part(n)] || "p-cream"} ${S.sent[n] ? "done" : ""}" data-to="${esc(n)}" style="--r:${TILT[i % 7]}deg">
      <span><span class="nm">${esc(n)}</span><br><span class="pt">${esc(sub)}</span></span>
      <span class="tag">${S.sent[n] ? "다시 고치기" : tag}</span>${S.sent[n] ? stamp(kindOf(n)) : ""}${removable ? `<span class="rm" data-rm="${esc(n)}" role="button" aria-label="${esc(n)} 목록에서 빼기">×</span>` : ""}</button>`;

  const firstGrapheme = (v) => {
    if (!v) return "";
    try { return [...new Intl.Segmenter("ko", { granularity: "grapheme" }).segment(v)][0].segment; } catch { return [...v][0]; }
  };

  // 이스터에그: 필수가 덜 된 상태에서 마지막 한 장을 보내 다 채운 순간마다 (지웠다 다시 채워도 다시 나옴)
  function egg() {
    const el = document.createElement("div");
    el.className = "egg"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true");
    // 봉투 6통: 실링 도장이 하나씩 찍히고 → 편지들이 팔랑이며 제각각 곡선을 그리다 저 멀리 날아감
    const n = S.assigned.length || 6, cols = Math.min(3, n), R = (a) => (Math.random() * 2 - 1) * a;
    const evs = Array.from({ length: n }, (_, k) => {
      const col = k % cols, row = Math.floor(k / cols), side = col - (cols - 1) / 2;
      const v = { x: side * 84, y: row * 64 - 32,
        p1x: side * 70 + R(60), p1y: -60 + R(50), p2x: -side * 90 + R(140), p2y: -170 + R(70), p3x: R(260), r1: R(40), r2: R(160), r3: R(220) };
      const st = Object.entries(v).map(([k2, val]) => `--${k2}:${k2.startsWith("r") ? val.toFixed(0) + "deg" : val.toFixed(0) + "px"}`).join(";");
      return `<div class="ev" style="${st};--i:${k}"><div class="evw">
        <svg viewBox="0 0 64 44" aria-hidden="true"><rect x="1" y="1" width="62" height="42" rx="4" fill="#fbf3df"/>
        <path d="M2 3 L32 27 L62 3" fill="#efe3cf" stroke="#dccbaa" stroke-width="1.2"/>
        <g class="sl"><circle cx="32" cy="27" r="7.5" fill="#e8640a"/><circle cx="32" cy="27" r="5" fill="none" stroke="#8c3600" stroke-opacity=".5"/></g></svg></div></div>`;
    }).join("");
    // 운영진에게는 다른 멘트
    const mm = S.members.find((m) => m.name === S.me) || {}, role = mm.note === "대표" ? "대표" : mm.role; // 대표 본인은 '부족한 대표' 멘트 대신 아기사자 버전
    const staff = role === "운영진";
    const msg = staff
      ? { b: `<span>1년 동안</span><br><span>많이 부족한 대표와</span><br>함께해줘서 고마워요.`, sr: "잠깐, ", ok: "우리 자주 봐요!" }
      : { b: `<span>우리 15기에서도</span><br>볼 수 있죠?`, sr: "잠깐, ", ok: "당연하죠!!😍" };
    el.innerHTML = `<div class="egg-fly">${evs}</div><p class="egg-wait" aria-hidden="true">잠깐!</p><div class="egg-in"><p class="egg-k">${esc(S.me)}님의 소중한 마음, 잘 전달할게요</p>
      <p class="egg-b"><span class="sr">${msg.sr}</span>${msg.b}</p>
      <p class="egg-s">이제 마음이 닿는 누구에게든 이어서 쓸 수 있어요.</p>
      <button class="b2 pri" id="eggok">${msg.ok}</button></div>`;
    el.style.setProperty("--n", n);
    document.body.appendChild(el); document.body.classList.add("lock");
    requestAnimationFrame(() => el.classList.add("on"));
    const close = () => { el.classList.remove("on"); document.body.classList.remove("lock"); setTimeout(() => el.remove(), 350); };
    el.querySelector("#eggok").onclick = close; el.querySelector("#eggok").focus();
  }

  App.views.write = () => {
    const leftNow = S.assigned.filter((n) => !S.sent[n]);
    if (App.isRevealed() && leftNow.length) // 공개 뒤에도 필수를 다 못 쓴 사람은 남은 필수 편지만 쓸 수 있음
      return `<div class="head wh"><div style="min-width:0"><h2>${esc(S.me)}님, 편지가 남았어요</h2>
        <p class="lead" style="margin:0">편지 쓰기는 마감됐지만, 남은 ${leftNow.length}통을 쓰면 내 편지함이 바로 열려요.</p></div>
        <div class="pring" role="img" aria-label="필수 ${S.assigned.length}명 중 ${S.assigned.length - leftNow.length}명 보냄">${ring(S.assigned.length - leftNow.length, S.assigned.length)}<b>${S.assigned.length - leftNow.length}<small>/${S.assigned.length}</small></b></div></div>
        <p class="sec">남은 필수 ${leftNow.length}명</p>
        <div class="grid">${leftNow.map((n, i) => card(n, i, part(n), "필수")).join("")}</div>`;
    if (App.isRevealed()) return `<div class="wclosed"><p class="wc-k">편지 쓰기 마감</p><h2>모든 편지가<br>열렸어요</h2>
      <p class="lead">우리의 마지막 날, 함께 열어 본 그 마음들은 이제 그대로 간직할게요.<br>받은 편지는 MY PAPER에서 언제든 다시 볼 수 있어요.</p>
      <button class="b2 pri" data-go="inbox">내 롤링페이퍼 보기</button> <button class="b2" data-go="review">멋사 활동 후기</button></div>`;
    const need = S.assigned.length || REQUIRED, done = S.assigned.filter((n) => S.sent[n]).length, open = done >= need;
    const exDone = S.extra.filter((n) => S.sent[n]).length;
    // 제목 옆 링 안에 진행 숫자: 한눈에 '몇 장 남았는지'
    return `<div class="head wh"><div style="min-width:0"><h2>${esc(S.me)}님이 보낼 편지</h2>
        <p class="lead" style="margin:0">${open ? "필수 완료! 🎉 이제 더 쓸 수 있어요." : `필수 ${need}명을 다 쓰면 더 쓸 수 있어요.`}</p></div>
      <div class="pring" role="img" aria-label="필수 ${need}명 중 ${done}명 보냄">${ring(done, need)}<b>${done}<small>/${need}</small></b></div></div>
      <p class="sec">필수 ${need}명</p>
      <div class="grid">${S.assigned.map((n, i) => card(n, i, part(n), "필수")).join("")}</div>
      <p class="sec">내가 추가한 사람${S.extra.length ? ` · ${exDone}/${S.extra.length} 보냄` : ""}</p>
      <div class="grid">${S.extra.map((n, i) => card(n, i + 3, `${part(n)} · 내가 추가`, "쓰기", !S.sent[n])).join("")}
        ${open ? `<button class="card add" id="addp"><span class="plus">+</span><span>더 쓰고 싶은 사람<br><small>원하는 만큼 추가</small></span></button>`
          : `<button class="card add locked" id="addp" aria-disabled="true"><span class="plus">🔒</span><span>필수 ${need}명을 다 쓰면<br><small>추가 작성이 열려요 · ${need - done}명 남음</small></span></button>`}</div>
      ${App.reviewLink}`;
  };

  function picker() {
    const pool = () => S.members.filter((m) => m.rp !== false && m.name !== S.me && !S.assigned.includes(m.name) && !S.extra.includes(m.name));
    openSheet(`<button class="sx" data-close aria-label="닫기"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
      <h3>누구에게 더 쓸까요?</h3><p class="hint">필수 ${REQUIRED}명 말고도 고마운 사람이 있다면 추가해 주세요.</p>
      <input class="srch" id="q" placeholder="이름 검색" aria-label="이름 검색"><div class="plist" id="pl"></div>`);
    const draw = () => {
      const q = $("#q").value.trim();
      $("#pl").innerHTML = pool().filter((m) => !q || m.name.includes(q)).map((m) =>
        `<button class="pi" data-add="${esc(m.name)}"><span class="dot ${PARTS[m.part]}"></span><b>${esc(m.name)}</b><span>${esc(m.part)}</span><i>+ 추가</i></button>`).join("")
        || `<p class="hint">${pool().length ? "검색 결과가 없어요." : "모든 부원을 이미 추가했어요!"}</p>`;
    };
    draw(); $("#q").oninput = draw;
  }

  function editor(to) {
    // 새 편지는 편지지 색을 매번 랜덤으로
    const cur = S.sent[to] || { body: "", paper: PAPERS[Math.floor(Math.random() * PAPERS.length)], sticker: "🦁", anonymous: false };
    const saved = store.get(dkey(to));
    const restored = saved && saved.body && saved.body !== cur.body;
    draft = restored ? { ...cur, ...saved } : { ...cur };
    openSheet(`<button class="sx" data-close aria-label="닫기"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
      <h3>To. ${esc(to)}</h3>
      <p class="hint">${esc(part(to))} · 우리의 마지막 날 ${esc(to)}님만 볼 수 있어요. 공개 전까지 언제든 다시 고칠 수 있어요.</p>
      ${restored ? `<p class="hint saved">✎ 쓰다 만 글을 불러왔어요.</p>` : ""}
      <div class="paper p-${esc(draft.paper)}" id="pp"><textarea id="tx" maxlength="600" placeholder="1년 동안 고마웠던 순간, 기억나는 장면, 하고 싶었던 말…">${esc(draft.body)}</textarea><div class="count" id="cnt">${draft.body.length}/600</div><span class="st" id="pst">${esc(draft.sticker)}</span></div>
      <div class="row"><span class="lb">종이</span>${PAPERS.map((p) => `<button class="sw p-${p} ${p === draft.paper ? "on" : ""}" data-paper="${p}" aria-label="${p} 종이"></button>`).join("")}</div>
      <div class="row emo"><span class="lb">이모지</span>${STICKERS.map((s) => `<button class="stk ${s === draft.sticker ? "on" : ""}" data-stk="${s}">${s}</button>`).join("")}
        <input class="stk-in${STICKERS.includes(draft.sticker) ? "" : " on"}" id="stkin" maxlength="16" placeholder="직접" aria-label="이모지 직접 입력" value="${STICKERS.includes(draft.sticker) ? "" : esc(draft.sticker)}"></div>
      <div class="row ph"><span class="lb">사진</span><div class="phbox" id="phbox"></div><input type="file" id="phin" accept="image/*" hidden></div>
      <div class="row"><label class="tog"><input type="checkbox" id="anon" ${draft.anonymous ? "checked" : ""}> 익명으로 보내기 <span style="color:var(--dim);font-size:13px">(‘익명의 사자’로 표시)</span></label></div>
      <div class="err" id="werr"></div>
      <div class="foot">${S.sent[to] ? `<button class="b2 del" id="del">지우기</button>` : ""}<button class="b2 pri" id="save">${S.sent[to] ? "고쳐서 보내기" : "보내기"}</button></div>
      <p class="hint" style="margin:10px 0 0;text-align:right;font-size:12px">쓰는 중인 글은 이 기기에 자동 저장돼요.</p>`, { guard: true });
    App.onSheetClose = () => saveDraft(to);
    // 사진(선택 1장): phNew 가 undefined 면 그대로, "" 면 빼기, 문자열이면 새 사진
    let phNew;
    const drawPh = () => {
      const has = phNew === undefined ? !!(S.sent[to] && S.sent[to].img) : !!phNew;
      $("#phbox").innerHTML = has
        ? `${phNew ? `<figure class="lph sm" data-pk="new"><div class="ip"><img src="${phNew}" alt="함께 보낼 사진" onload="this.naturalHeight>this.naturalWidth&&this.closest('.lph').classList.add('mini')"></div></figure>` : App.polaroid("to:" + to, { to }, "sm")}
           <div class="phact"><label class="chip" for="phin">바꾸기</label><button class="chip" id="phx">빼기</button></div>`
        : `<label class="chip phadd" for="phin">＋ 사진 한 장 <small>선택</small></label>`;
      const x = $("#phx"); if (x) x.onclick = () => { phNew = ""; drawPh(); };
    };
    drawPh();
    $("#phin").onchange = async (e) => {
      const f = e.target.files[0]; e.target.value = ""; if (!f) return;
      $("#phbox").innerHTML = `<span class="hint" style="margin:0">사진 준비 중…</span>`;
      try { phNew = await App.makePhoto(f); } catch (err) { toast(err.message || "이 사진은 열 수 없어요."); }
      drawPh();
    };
    // 이모지: 기본 목록에서 고르거나 직접 입력(첫 글자 하나만 사용)
    const setStk = (v) => { draft.sticker = v || "🦁"; $("#pst").textContent = draft.sticker;
      document.querySelectorAll("[data-stk]").forEach((x) => x.classList.toggle("on", x.dataset.stk === draft.sticker));
      $("#stkin").classList.toggle("on", !STICKERS.includes(draft.sticker)); saveDraft(to); };
    document.querySelectorAll("[data-stk]").forEach((b) => (b.onclick = () => { $("#stkin").value = ""; setStk(b.dataset.stk); }));
    // 한글 조합 중(예: 고 → 괘)에 값을 덮어쓰면 조합이 끊겨 겹모음 글자가 안 써짐 → 조합이 끝난 뒤에만 첫 글자로 정리
    const stkApply = (el) => { const g = firstGrapheme(el.value.trim()); if (g) { if (el.value !== g) el.value = g; setStk(g); } };
    $("#stkin").oninput = (e) => { if (e.isComposing) return; stkApply(e.target); };
    $("#stkin").addEventListener("compositionend", (e) => stkApply(e.target));
    let t;
    $("#tx").oninput = (e) => { draft.body = e.target.value; $("#cnt").textContent = `${draft.body.length}/600`; clearTimeout(t); t = setTimeout(() => saveDraft(to), 400); };
    $("#anon").onchange = (e) => (draft.anonymous = e.target.checked);
    $("#save").onclick = async () => {
      const body = draft.body.trim();
      if (!body) { $("#tx").focus(); return; }
      const b = $("#save"); b.disabled = true; b.textContent = "보내는 중…";
      const wasOpen = S.assigned.every((n) => S.sent[n]);
      try {
        await post("write", { code: S.code, to, body, paper: draft.paper, sticker: draft.sticker, anonymous: draft.anonymous, ...(phNew !== undefined ? { img: phNew } : {}) });
        const isNew = !S.sent[to], hadImg = !!(S.sent[to] && S.sent[to].img);
        if (phNew !== undefined) App.setPhoto("to:" + to, phNew);
        S.sent[to] = { to, body, paper: draft.paper, sticker: draft.sticker, anonymous: draft.anonymous, img: phNew === undefined ? hadImg : !!phNew };
        if (isNew && S.stats) S.stats.total++;
        App.cacheMe();
        store.del(dkey(to)); App.onSheetClose = null;
        closeSheet(); App.render();
        const all = S.assigned.every((n) => S.sent[n]);
        if (all && S.assigned.includes(to) && wasOpen === false) egg(); else toast(`${to}님에게 보냈어요 ✉`);
      } catch (err) { $("#werr").textContent = err.message || "보내지 못했어요. 잠시 후 다시 시도해 주세요."; b.disabled = false; b.textContent = "다시 보내기"; }
    };
    const d = $("#del");
    if (d) d.onclick = async () => {
      d.disabled = true;
      try { await post("delete", { code: S.code, to }); delete S.sent[to]; App.cacheMe(); if (S.stats) S.stats.total--; store.del(dkey(to)); App.onSheetClose = null; closeSheet(); App.render(); toast("지웠어요"); }
      catch (err) { $("#werr").textContent = err.message; d.disabled = false; }
    };
  }

  document.addEventListener("click", (e) => {
    if (e.target.closest("#addp")) {
      if (S.assigned.some((n) => !S.sent[n])) return toast(`필수 ${S.assigned.length}명을 먼저 다 써 주세요`);
      return picker();
    }
    const ad = e.target.closest("[data-add]");
    const rm = e.target.closest("[data-rm]");
    if (rm) { e.stopPropagation(); S.extra = S.extra.filter((x) => x !== rm.dataset.rm); store.set("extra", S.extra); App.render(); toast("목록에서 뺐어요"); return; }
    if (ad) { const n = ad.dataset.add; if (!S.extra.includes(n)) S.extra.push(n); store.set("extra", S.extra); App.render(); return editor(n); }
    const t = e.target.closest("[data-to]");
    if (t) return editor(t.dataset.to);
    const p = e.target.closest("[data-paper]");
    if (p && draft) { draft.paper = p.dataset.paper; $("#pp").className = `paper p-${draft.paper}`; document.querySelectorAll("[data-paper]").forEach((x) => x.classList.toggle("on", x === p)); return; }
  });
})();
