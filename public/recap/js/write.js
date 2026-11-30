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
  const card = (n, i, sub, tag, removable) =>
    `<button class="card ${PARTS[part(n)] || "p-cream"} ${S.sent[n] ? "done" : ""}" data-to="${esc(n)}" style="--r:${TILT[i % 7]}deg">
      <span><span class="nm">${esc(n)}</span><br><span class="pt">${esc(sub)}</span></span>
      <span class="tag">${S.sent[n] ? "다시 고치기" : tag}</span>${removable ? `<span class="rm" data-rm="${esc(n)}" role="button" aria-label="${esc(n)} 목록에서 빼기">×</span>` : ""}</button>`;

  const firstGrapheme = (v) => {
    if (!v) return "";
    try { return [...new Intl.Segmenter("ko", { granularity: "grapheme" }).segment(v)][0].segment; } catch { return [...v][0]; }
  };

  // 봉투 100통이 화면 아래에서 촤라라락 솟구쳐 위로 빠져나감 (캔버스, 모션 줄이기면 생략)
  function swarm(host) {
    if (!host.isConnected || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const c = document.createElement("canvas"); c.className = "fx"; host.prepend(c);
    const W = host.clientWidth, H = host.clientHeight, dpr = Math.min(2, devicePixelRatio || 1);
    c.width = W * dpr; c.height = H * dpr; const g = c.getContext("2d"); g.scale(dpr, dpr);
    const env = Array.from({ length: 100 }, (_, i) => {
      const z = Math.random();               // 0 = 멀리(작고 흐릿) ~ 1 = 가까이(크고 빠름)
      return { x: Math.random() * W, y: H + 30 + Math.random() * H * 0.9, w: 22 + z * 46, vy: 7 + z * 11 + Math.random() * 4,
        vx: (Math.random() - .5) * 2.4, rot: (Math.random() - .5) * .9, vr: (Math.random() - .5) * .08, ph: Math.random() * 6.28, z };
    }).sort((a, b) => a.z - b.z);
    const draw = (e) => {
      const w = e.w, h = w * 0.68, flap = Math.abs(Math.sin(e.ph));   // 팔랑임: 세로로 접혔다 펴짐
      g.save(); g.translate(e.x, e.y); g.rotate(e.rot); g.scale(1, 0.35 + 0.65 * flap); g.globalAlpha = 0.45 + e.z * 0.55;
      g.fillStyle = "#fbf3df"; g.fillRect(-w / 2, -h / 2, w, h);
      g.strokeStyle = "#dccbaa"; g.lineWidth = 1; g.beginPath(); g.moveTo(-w / 2, -h / 2); g.lineTo(0, h * 0.08); g.lineTo(w / 2, -h / 2); g.stroke();
      g.fillStyle = "#e8640a"; g.beginPath(); g.arc(0, h * 0.08, w * 0.1, 0, 6.29); g.fill();
      g.restore();
    };
    let f = 0;
    const step = () => {
      g.clearRect(0, 0, W, H); f++; let live = 0;
      for (const e of env) {
        e.y -= e.vy; e.x += e.vx + Math.sin((f + e.ph * 20) / 14) * 1.2; e.rot += e.vr; e.ph += 0.35 + e.z * 0.2;
        if (e.y < -80) continue; live++; draw(e);
      }
      if (live && f < 400 && host.isConnected) requestAnimationFrame(step); else c.remove();
    };
    requestAnimationFrame(step);
  }

  // 이스터에그: 필수가 덜 된 상태에서 마지막 한 장을 보내 다 채운 순간마다 (지웠다 다시 채워도 다시 나옴)
  function egg(lastTo) {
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
    el.innerHTML = `<div class="egg-fly">${evs}</div><div class="egg-in"><p class="egg-k">필수 ${S.assigned.length}명, 모두 전했어요</p>
      <p class="egg-b">우리,<br>15기에서도<br>볼 수 있죠?</p>
      <p class="egg-s">이제 마음이 닿는 누구에게든 이어서 쓸 수 있어요.</p>
      <button class="b2 pri" id="eggok">그럼요 🦁</button></div>`;
    el.style.setProperty("--n", n);
    setTimeout(() => swarm(el), 1150 + n * 60);
    document.body.appendChild(el); document.body.classList.add("lock");
    requestAnimationFrame(() => el.classList.add("on"));
    // QA: 설정한 계정은 연출을 보고 닫으면 방금 채운 필수 편지를 지워 다시 볼 수 있게 함
    const reset = App.CFG.QA && App.CFG.QA_EGG_RESET === S.me ? lastTo : null;
    const close = async () => {
      if (reset) { try { await post("delete", { code: S.code, to: reset }); delete S.sent[reset]; App.render(); toast("QA: 연출을 다시 볼 수 있게 한 장을 지웠어요"); } catch {} } el.classList.remove("on"); document.body.classList.remove("lock"); setTimeout(() => el.remove(), 350); };
    el.querySelector("#eggok").onclick = close; el.querySelector("#eggok").focus();
  }

  App.views.write = () => {
    const need = S.assigned.length || REQUIRED, done = S.assigned.filter((n) => S.sent[n]).length, open = done >= need;
    const exDone = S.extra.filter((n) => S.sent[n]).length;
    return `<div class="head"><div><h2>${esc(S.me)}님의 롤링페이퍼</h2>
        <p class="lead" style="margin:0">필수 ${need}명을 다 쓰면 더 쓰고 싶은 사람에게도 쓸 수 있어요.</p></div>
      <div class="prog">${ring(done, need)}<div><b>${done}/${need}</b><span>${open ? "필수 완료! 🎉" : `필수 ${need - done}명 남았어요`}</span></div></div></div>
      <p class="sec">필수 ${need}명</p>
      <div class="grid">${S.assigned.map((n, i) => card(n, i, part(n), "필수")).join("")}</div>
      <p class="sec">내가 추가한 사람${S.extra.length ? ` · ${exDone}/${S.extra.length} 보냄` : ""}</p>
      <div class="grid">${S.extra.map((n, i) => card(n, i + 3, `${part(n)} · 내가 추가`, "쓰기", !S.sent[n])).join("")}
        ${open ? `<button class="card add" id="addp"><span class="plus">+</span><span>더 쓰고 싶은 사람<br><small>원하는 만큼 추가</small></span></button>`
          : `<button class="card add locked" id="addp" aria-disabled="true"><span class="plus">🔒</span><span>필수 ${need}명을 다 쓰면<br><small>추가 작성이 열려요 · ${need - done}명 남음</small></span></button>`}</div>
      <p class="sec" style="margin-top:40px"><button class="toggle" id="logout">다른 코드로 들어가기</button></p>`;
  };

  function picker() {
    const pool = () => S.members.filter((m) => m.name !== S.me && !S.assigned.includes(m.name) && !S.extra.includes(m.name));
    openSheet(`<h3>누구에게 더 쓸까요?</h3><p class="hint">필수 ${REQUIRED}명 말고도 고마운 사람이 있다면 추가해 주세요.</p>
      <input class="srch" id="q" placeholder="이름 검색" aria-label="이름 검색"><div class="plist" id="pl"></div>
      <div class="foot"><button class="b2" data-close>닫기</button></div>`);
    const draw = () => {
      const q = $("#q").value.trim();
      $("#pl").innerHTML = pool().filter((m) => !q || m.name.includes(q)).map((m) =>
        `<button class="pi" data-add="${esc(m.name)}"><span class="dot ${PARTS[m.part]}"></span><b>${esc(m.name)}</b><span>${esc(m.part)}</span><i>+ 추가</i></button>`).join("")
        || `<p class="hint">${pool().length ? "검색 결과가 없어요." : "모든 부원을 이미 추가했어요!"}</p>`;
    };
    draw(); $("#q").oninput = draw;
  }

  function editor(to) {
    const cur = S.sent[to] || { body: "", paper: "cream", sticker: "🦁", anonymous: false };
    const saved = store.get(dkey(to));
    const restored = saved && saved.body && saved.body !== cur.body;
    draft = restored ? { ...cur, ...saved } : { ...cur };
    openSheet(`<h3>To. ${esc(to)}</h3>
      <p class="hint">${esc(part(to))} · 우리의 마지막 날 ${esc(to)}님만 볼 수 있어요. 공개 전까지 언제든 다시 고칠 수 있어요.</p>
      ${restored ? `<p class="hint saved">✎ 쓰다 만 글을 불러왔어요.</p>` : ""}
      <div class="paper p-${esc(draft.paper)}" id="pp"><textarea id="tx" maxlength="600" placeholder="1년 동안 고마웠던 순간, 기억나는 장면, 하고 싶었던 말…">${esc(draft.body)}</textarea><div class="count" id="cnt">${draft.body.length}/600</div><span class="st" id="pst">${esc(draft.sticker)}</span></div>
      <div class="row"><span class="lb">종이</span>${PAPERS.map((p) => `<button class="sw p-${p} ${p === draft.paper ? "on" : ""}" data-paper="${p}" aria-label="${p} 종이"></button>`).join("")}</div>
      <div class="row"><span class="lb">이모지</span>${STICKERS.map((s) => `<button class="stk ${s === draft.sticker ? "on" : ""}" data-stk="${s}">${s}</button>`).join("")}
        <input class="stk-in${STICKERS.includes(draft.sticker) ? "" : " on"}" id="stkin" maxlength="16" placeholder="직접" aria-label="이모지 직접 입력" value="${STICKERS.includes(draft.sticker) ? "" : esc(draft.sticker)}"></div>
      <div class="row"><label class="tog"><input type="checkbox" id="anon" ${draft.anonymous ? "checked" : ""}> 익명으로 보내기 <span style="color:var(--dim);font-size:13px">(‘익명의 사자’로 표시)</span></label></div>
      <div class="err" id="werr"></div>
      <div class="foot">${S.sent[to] ? `<button class="b2 del" id="del">지우기</button>` : ""}<button class="b2" data-close>닫기</button><button class="b2 pri" id="save">${S.sent[to] ? "고쳐서 보내기" : "보내기"}</button></div>
      <p class="hint" style="margin:10px 0 0;text-align:right;font-size:12px">쓰는 중인 글은 이 기기에 자동 저장돼요.</p>`, { guard: true });
    App.onSheetClose = () => saveDraft(to);
    // 이모지: 기본 목록에서 고르거나 직접 입력(첫 글자 하나만 사용)
    const setStk = (v) => { draft.sticker = v || "🦁"; $("#pst").textContent = draft.sticker;
      document.querySelectorAll("[data-stk]").forEach((x) => x.classList.toggle("on", x.dataset.stk === draft.sticker));
      $("#stkin").classList.toggle("on", !STICKERS.includes(draft.sticker)); saveDraft(to); };
    document.querySelectorAll("[data-stk]").forEach((b) => (b.onclick = () => { $("#stkin").value = ""; setStk(b.dataset.stk); }));
    $("#stkin").oninput = (e) => { const g = firstGrapheme(e.target.value.trim()); if (g) { e.target.value = g; setStk(g); } };
    let t;
    $("#tx").oninput = (e) => { draft.body = e.target.value; $("#cnt").textContent = `${draft.body.length}/600`; clearTimeout(t); t = setTimeout(() => saveDraft(to), 400); };
    $("#anon").onchange = (e) => (draft.anonymous = e.target.checked);
    $("#save").onclick = async () => {
      const body = draft.body.trim();
      if (!body) { $("#tx").focus(); return; }
      const b = $("#save"); b.disabled = true; b.textContent = "보내는 중…";
      const wasOpen = S.assigned.every((n) => S.sent[n]);
      try {
        await post("write", { code: S.code, to, body, paper: draft.paper, sticker: draft.sticker, anonymous: draft.anonymous });
        const isNew = !S.sent[to];
        S.sent[to] = { to, body, paper: draft.paper, sticker: draft.sticker, anonymous: draft.anonymous };
        if (isNew && S.stats) S.stats.total++;
        store.del(dkey(to)); App.onSheetClose = null;
        closeSheet(); App.render();
        const all = S.assigned.every((n) => S.sent[n]);
        if (all && S.assigned.includes(to) && wasOpen === false) egg(to); else toast(`${to}님에게 보냈어요 ✉`);
      } catch (err) { $("#werr").textContent = err.message || "보내지 못했어요. 잠시 후 다시 시도해 주세요."; b.disabled = false; b.textContent = "다시 보내기"; }
    };
    const d = $("#del");
    if (d) d.onclick = async () => {
      d.disabled = true;
      try { await post("delete", { code: S.code, to }); delete S.sent[to]; if (S.stats) S.stats.total--; store.del(dkey(to)); App.onSheetClose = null; closeSheet(); App.render(); toast("지웠어요"); }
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
