// 나만의 리캡: 인스타 스토리 편집기처럼 사진 한 장에 글·스티커를 얹어 리캡 끝에 이어 붙임
// 사진은 9:16(1080x1920)으로 잘라 JPEG로 압축해 저장, 글·스티커는 위치(%)만 저장해 볼 때 선명하게 다시 그림
(() => {
  const { S, $, esc, post, toast } = App;
  const TONES = ["ink", "orange", "cream", "pink", "mint"];
  const STYLES = ["plain", "dark", "light"];
  const STICKERS = ["🦁", "🔥", "💛", "🎉", "🍀", "☕", "🌙", "👏", "🥹", "💻"]; // 서버(cleanMeta_)와 같은 목록
  const OUT_W = 1080, OUT_H = 1920, MAX_LEN = 440000, MAX_TXT = 80;
  const svg = (d, w = 2) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const I = {
    close: svg('<path d="M6 6l12 12M18 6L6 18"/>', 2.4),
    photo: svg('<rect x="3" y="4" width="18" height="16" rx="4"/><circle cx="9" cy="10" r="1.8"/><path d="M21 16l-5-5-9 9"/>'),
    sticker: svg('<path d="M15.5 3H8a5 5 0 0 0-5 5v8a5 5 0 0 0 5 5h4.5L21 12.5V8.5A5.5 5.5 0 0 0 15.5 3z"/><path d="M12.5 21v-3.5a5 5 0 0 1 5-5H21"/><path d="M8.5 13.5c.8 1 2 1.5 3.2 1.4"/><circle cx="9" cy="9.5" r=".6" fill="currentColor"/><circle cx="14" cy="9.5" r=".6" fill="currentColor"/>'),
    trash: svg('<path d="M4 7h16M9 7V4h6v3M6.5 7l1 13h9l1-13"/>'),
    plus: svg('<path d="M12 5v14M5 12h14"/>', 2.6),
    arrow: svg('<path d="M5 12h13M13 6l6 6-6 6"/>', 2.4),
  };

  /* ---------- 보기용(리캡·내 카드 공통) ---------- */
  App.storyHTML = (meta, img) => {
    const m = meta || {};
    return `<div class="sc t-${esc(m.tone || "ink")}">${img ? `<img class="sc-img" src="${esc(img)}" alt="">` : ""}
      ${m.text ? `<div class="sc-t s-${esc(m.style || "plain")}" style="left:${+m.tx}%;top:${+m.ty}%;--fs:${+(m.size || 1)}"><span>${esc(m.text)}</span></div>` : ""}
      ${m.sticker ? `<div class="sc-s" style="left:${+m.sx}%;top:${+m.sy}%">${esc(m.sticker)}</div>` : ""}</div>`;
  };

  /* ---------- 내 카드 화면 ---------- */
  // 아직 안 만든 사람에게: 뒤에 '다른 사람들이 올린 스토리' 느낌의 아이폰 두 대를 사선으로 은은하게
  const DEMO_STORIES = [
    { img: "img/recap/mt.jpg", name: "15기", part: "", meta: { text: "처음으로 다 같이\n웃던 밤", style: "dark", size: 1.05, tx: 50, ty: 76, sticker: "🥹", sx: 78, sy: 18, tone: "ink" } },
    { img: "img/recap/sinchonthon.jpg", name: "화이팅", part: "", meta: { text: "신촌톤 밤샘 성공", style: "light", size: 1, tx: 50, ty: 24, sticker: "🔥", sx: 24, sy: 70, tone: "orange" } },
  ];
  const phone = (d, i) => `<div class="ph3 ph3-${i}"><div class="ph3-scr">${App.storyHTML(d.meta, d.img)}
      <div class="ph3-bars"><i></i><i></i><i></i></div><div class="ph3-who"><b>${esc(d.name)}</b><span>${esc(d.part)}</span></div></div></div>`;
  App.storyPhones = () => DEMO_STORIES.map(phone).join(""); // 리캡 '나의 한 장' 안내 장에서도 사용

  let saved; // undefined: 아직 안 불러옴, null: 없음, { meta, img }
  const META0 = () => ({ text: "", style: "plain", size: 1, tx: 50, ty: 50, sticker: "", sx: 72, sy: 24, tone: "ink" });

  App.views.mine = () => {
    if (saved === undefined) return App.skel.mine();
    const part = (S.members.find((m) => m.name === S.me) || {}).part || "";
    return `<div class="head"><div><h2>나만의 리캡</h2>
        <p class="lead" style="margin:0">${App.isRevealed() ? (saved ? "14기 리캡 끝에 이 장면이 이어서 나와요." : "사진 한 장으로 나의 14기를 남겨 주세요. 14기 리캡 끝에 모두의 장면과 함께 나와요.") : saved ? "우리의 마지막 날, 14기 리캡 끝에 이 장면이 이어서 나와요." : "사진 한 장으로 나의 14기를 남겨 주세요. 우리의 마지막 날, 14기 리캡 끝에 모두의 장면이 이어서 나와요."}</p></div></div>
      <section class="mine-p">${saved
        ? `<div class="mp-card">${App.storyHTML(saved.meta, saved.img)}<div class="mp-who"><b>${esc(S.me)}</b><span>${esc(part)}</span></div></div>
           <div class="mp-act"><button class="b2 pri" id="medit">수정하기</button><button class="b2" id="mdel">지우기</button></div>`
        : `<div class="mp-stage" aria-hidden="true">${DEMO_STORIES.map(phone).join("")}</div>
           <button class="b2 pri mp-cta" id="mnew">나만의 리캡 만들기</button>`}
      </section>`;
  };

  App.after = App.after || {};
  // 로그인 직후 뒤에서 미리 받아 두고, 화면에 들어오면 같은 요청을 이어서 기다림
  let flight = null;
  App.seedMine = (j) => { if (j && !j.error) saved = j.story ? { meta: { ...META0(), ...j.story.meta }, img: j.story.img || "" } : null; };
  App.prefetchMine = () => {
    if (saved !== undefined) return Promise.resolve();
    if (App.bootFlight) return App.bootFlight.then(() => saved !== undefined ? undefined : App.prefetchMine());
    if (!flight && S.code) flight = post("mystory", { code: S.code })
      .then((j) => { saved = j.story ? { meta: { ...META0(), ...j.story.meta }, img: j.story.img || "" } : null; })
      .finally(() => { flight = null; });
    return flight || Promise.reject(new Error("코드를 다시 입력해 주세요."));
  };
  App.after.mine = async () => {
    if (saved === undefined) {
      try { await App.prefetchMine(); } catch (err) { saved = null; toast(err.message || "불러오지 못했어요."); }
      if (location.hash !== "#mine") return;
      $("#view").innerHTML = App.views.mine();
    }
    const n = $("#mnew"), e = $("#medit"), d = $("#mdel");
    if (n) n.onclick = () => open(null);
    if (e) e.onclick = () => open(saved);
    if (d) d.onclick = remove;
  };
  App.resetMine = () => { saved = undefined; flight = null; close(true); };

  async function remove() {
    if (!confirm("내가 만든 장면을 지울까요?")) return;
    try { await post("delstory", { code: S.code }); saved = null; toast("지웠어요."); $("#view").innerHTML = App.views.mine(); App.after.mine(); }
    catch (err) { toast(err.message || "지우지 못했어요."); }
  }

  /* ---------- 편집기 (화면 전체) ---------- */
  let ed = null, root = null;
  // ed: { img, iw, ih, zoom, ox, oy, meta, dirty, mode: null | "text" | "stk" }

  async function open(from) {
    ed = { img: null, iw: 0, ih: 0, zoom: 1, ox: 0, oy: 0, meta: { ...META0(), ...(from ? from.meta : {}) }, dirty: false, mode: null };
    if (from && from.img) { try { await setImg(from.img); } catch {} }
    root = document.createElement("div");
    root.className = "ige"; root.setAttribute("role", "dialog"); root.setAttribute("aria-label", "나만의 리캡 편집");
    document.body.appendChild(root); document.body.classList.add("lock");
    draw(); requestAnimationFrame(() => root && root.classList.add("on"));
  }
  function close(force) {
    if (!root) return;
    if (!force && ed && ed.dirty && !confirm("저장하지 않고 나갈까요? 편집한 내용은 사라져요.")) return;
    root.remove(); root = null; ed = null; document.body.classList.remove("lock");
  }
  async function setImg(src) {
    const im = new Image(); im.src = src; await im.decode();
    Object.assign(ed, { img: im, iw: im.naturalWidth, ih: im.naturalHeight, zoom: 1, ox: 0, oy: 0 });
  }

  function draw() {
    const m = ed.meta, img = ed.img, empty = !img && !m.text && !m.sticker;
    root.innerHTML = `<div class="ige-stage"><div class="sc edit t-${m.tone}" id="sc">
        ${img ? `<img class="sc-img" id="scimg" src="${img.src}" alt="" draggable="false">` : ""}
        <i class="ige-gv"></i><i class="ige-gh"></i>
        <div class="sc-t s-${m.style}" id="sct" style="left:${m.tx}%;top:${m.ty}%;--fs:${m.size};${m.text ? "" : "display:none"}"><span>${esc(m.text)}</span></div>
        <div class="sc-s" id="scs" style="left:${m.sx}%;top:${m.sy}%;${m.sticker ? "" : "display:none"}">${esc(m.sticker)}</div>
        ${empty ? `<div class="ige-empty"><button class="ige-add" id="iadd"><span>${I.photo}</span><b>사진 추가</b></button>
          <button class="ige-txtonly" id="itxt0">글만 쓸래요</button></div>` : ""}
        <div class="ige-top"><button class="ige-ic" id="iclose" aria-label="닫기">${I.close}</button>
          <div class="ige-tools"><button class="ige-ic ige-aa" id="itext" aria-label="글 쓰기">Aa</button>
            <button class="ige-ic" id="istk" aria-label="스티커">${I.sticker}</button>
            ${img ? `<button class="ige-ic" id="iphoto" aria-label="사진 바꾸기">${I.photo}</button>` : ""}
            <button class="ige-ic ige-tone" id="itone" aria-label="배경 색 바꾸기"><i class="t-${m.tone}"></i></button></div></div>
        <div class="ige-trash" id="itrash">${I.trash}</div>
      </div></div>
      <div class="ige-bot">${img ? `<button class="ige-pill ghost" id="inoimg">사진 빼기</button>` : "<span></span>"}
        <button class="ige-pill pri" id="isave">저장 ${I.arrow}</button></div>
      <input type="file" id="ipick" accept="image/*" hidden>
      ${ed.mode === "text" ? textLayer() : ed.mode === "stk" ? stickerSheet() : ""}`;
    bind();
  }

  const textLayer = () => `<div class="ige-tx" id="itx" style="--fs:${ed.meta.size}">
      <div class="ige-tx-top"><button class="ige-ic ige-sty" id="isty" aria-label="글 배경 바꾸기"><span class="y-${ed.meta.style}">A</span></button>
        <button class="ige-done" id="idone">완료</button></div>
      <div class="ige-size" id="isize" role="slider" aria-label="글자 크기" aria-valuemin="0.6" aria-valuemax="1.8" aria-valuenow="${ed.meta.size}"><i style="top:${(1.8 - ed.meta.size) / 1.2 * 100}%"></i></div>
      <div class="ige-tx-mid" id="itxm"><div class="sc-t s-${ed.meta.style} ige-tt" id="itt"><span id="ttxt" spellcheck="false" data-ph="하고 싶은 말">${esc(ed.meta.text)}</span></div></div>
    </div>`;
  const stickerSheet = () => `<div class="ige-sh" id="ish"><div class="ige-sheet"><div class="ige-grab"></div>
      <div class="ige-stks">${STICKERS.map((s) => `<button data-stk="${s}" class="${ed.meta.sticker === s ? "on" : ""}" aria-label="${s} 스티커">${s}</button>`).join("")}</div>
      ${ed.meta.sticker ? `<button class="ige-unstk" id="iunstk">스티커 빼기</button>` : ""}</div></div>`;

  // 사진 위치: 기본은 사진 전체가 보이는 크기(contain, 남는 곳은 배경색) × zoom, 가운데 기준 이동량(ox, oy)은 틀 크기 대비 비율
  const TONE_BG = { ink: "#151413", orange: "#ff7710", cream: "#fbf3df", pink: "#ffd0d8", mint: "#c4ebd6" };
  // 확대는 틀을 꽉 채우는 크기(cover)의 3배까지
  const maxZoom = () => (ed.iw ? Math.max(9 / ed.iw, 16 / ed.ih) / Math.min(9 / ed.iw, 16 / ed.ih) * 3 : 4);
  function geom(W, H) {
    const s = Math.min(W / ed.iw, H / ed.ih) * ed.zoom, dw = ed.iw * s, dh = ed.ih * s;
    const mx = Math.abs(dw - W) / 2 / W, my = Math.abs(dh - H) / 2 / H;
    ed.ox = Math.max(-mx, Math.min(mx, ed.ox)); ed.oy = Math.max(-my, Math.min(my, ed.oy));
    return { dw, dh, x: (W - dw) / 2 + ed.ox * W, y: (H - dh) / 2 + ed.oy * H };
  }
  function place() {
    const sc = $("#sc"); if (!sc) return;
    root.style.setProperty("--cwpx", sc.clientWidth + "px");
    const im = $("#scimg"); if (!im) return;
    const g = geom(sc.clientWidth, sc.clientHeight);
    Object.assign(im.style, { width: g.dw + "px", height: g.dh + "px", left: g.x + "px", top: g.y + "px" });
  }
  const touch = () => { ed.dirty = true; };
  const pick = () => $("#ipick").click();

  function bind() {
    const sc = $("#sc"), m = ed.meta;
    place();
    $("#iclose").onclick = () => close(false);
    $("#itext").onclick = () => mode("text");
    $("#istk").onclick = () => mode("stk");
    const ph = $("#iphoto"); if (ph) ph.onclick = pick;
    const add = $("#iadd"); if (add) add.onclick = pick;
    const t0 = $("#itxt0"); if (t0) t0.onclick = () => mode("text");
    const tone = $("#itone");
    if (tone) tone.onclick = () => {
      m.tone = TONES[(TONES.indexOf(m.tone) + 1) % TONES.length]; touch();
      sc.className = `sc edit t-${m.tone}`; tone.firstElementChild.className = `t-${m.tone}`;
    };
    const no = $("#inoimg"); if (no) no.onclick = () => { ed.img = null; touch(); draw(); };
    $("#ipick").onchange = async (e) => {
      const f = e.target.files[0]; if (!f) return;
      try { await setImg(URL.createObjectURL(f)); touch(); draw(); } catch { toast("이 사진은 열 수 없어요. 다른 사진으로 해 볼까요?"); }
    };
    $("#isave").onclick = save;
    if (ed.mode === "text") bindText();
    if (ed.mode === "stk") bindSheet();

    // 캔버스: 글·스티커는 끌어서 옮기고(휴지통에 놓으면 삭제), 글을 톡 누르면 고치기. 나머지는 사진 이동·두 손가락 확대
    const pts = new Map(); let drag = null, pinch = null;
    const trash = $("#itrash");
    const overTrash = (x, y) => { const r = trash.getBoundingClientRect(); return Math.hypot(x - (r.left + r.width / 2), y - (r.top + r.height / 2)) < 46; };
    sc.onpointerdown = (e) => {
      if (ed.mode || e.target.closest(".ige-top,.ige-empty")) return;
      sc.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (pts.size === 2 && ed.img) { const [a, b] = [...pts.values()]; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), z: ed.zoom }; drag = null; return; }
      const t = e.target.closest("#sct") ? "t" : e.target.closest("#scs") ? "s" : ed.img ? "p" : null;
      drag = t && { t, x: e.clientX, y: e.clientY, ox: ed.ox, oy: ed.oy, moved: false, at: Date.now() };
    };
    sc.onpointermove = (e) => {
      if (!pts.has(e.pointerId)) return;
      pts.set(e.pointerId, [e.clientX, e.clientY]);
      const r = sc.getBoundingClientRect();
      if (pinch && pts.size === 2) {
        const [a, b] = [...pts.values()];
        ed.zoom = Math.max(1, Math.min(maxZoom(), pinch.z * Math.hypot(a[0] - b[0], a[1] - b[1]) / pinch.d)); touch(); return place();
      }
      if (!drag) return;
      if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6) return;
      drag.moved = true; touch();
      if (drag.t === "p") { ed.ox = drag.ox + (e.clientX - drag.x) / r.width; ed.oy = drag.oy + (e.clientY - drag.y) / r.height; return place(); }
      let px = Math.max(4, Math.min(96, ((e.clientX - r.left) / r.width) * 100)), py = Math.max(4, Math.min(96, ((e.clientY - r.top) / r.height) * 100));
      const snapX = Math.abs(px - 50) < 2.5, snapY = Math.abs(py - 50) < 2.5;
      if (snapX) px = 50; if (snapY) py = 50;
      if ((snapX && !sc.classList.contains("snapx")) || (snapY && !sc.classList.contains("snapy"))) navigator.vibrate && navigator.vibrate(8);
      sc.classList.toggle("snapx", snapX); sc.classList.toggle("snapy", snapY); sc.classList.add("dragging");
      const el = drag.t === "t" ? $("#sct") : $("#scs"), hot = overTrash(e.clientX, e.clientY);
      trash.classList.toggle("hot", hot); el.classList.toggle("over", hot);
      if (drag.t === "t") { m.tx = px; m.ty = py; } else { m.sx = px; m.sy = py; }
      el.style.left = px + "%"; el.style.top = py + "%";
    };
    sc.onpointerup = sc.onpointercancel = (e) => {
      pts.delete(e.pointerId); if (pts.size < 2) pinch = null;
      if (pts.size || !drag) { if (!pts.size) drag = null; return; }
      const d = drag; drag = null;
      sc.classList.remove("dragging", "snapx", "snapy");
      if (!d.moved && e.type === "pointerup") { if (d.t === "t") mode("text"); else if (d.t === "s") mode("stk"); return; }
      if ((d.t === "t" || d.t === "s") && trash.classList.contains("hot")) {
        if (d.t === "t") m.text = ""; else m.sticker = "";
        touch(); draw();
      }
      trash.classList.remove("hot");
    };
    sc.onwheel = (e) => { if (!ed.img || ed.mode) return; e.preventDefault(); ed.zoom = Math.max(1, Math.min(maxZoom(), ed.zoom - e.deltaY * 0.002)); touch(); place(); };
  }

  function mode(k) {
    if (ed.mode === "text" && k !== "text") commitText();
    ed.mode = k; draw();
    if (k === "text") {
      const sp = $("#ttxt");
      try { sp.contentEditable = "plaintext-only"; } catch { sp.contentEditable = "true"; }
      if (sp.contentEditable !== "plaintext-only") sp.contentEditable = "true";
      sp.focus();
      const sel = getSelection(), rg = document.createRange(); rg.selectNodeContents(sp); rg.collapse(false); sel.removeAllRanges(); sel.addRange(rg);
    }
  }
  function commitText() {
    const sp = $("#ttxt"); if (!sp) return;
    const t = sp.innerText.replace(/ /g, " ").replace(/\n{3,}/g, "\n\n").trim().slice(0, MAX_TXT);
    if (t !== ed.meta.text) { ed.meta.text = t; touch(); }
  }

  function bindText() {
    const lay = $("#itx"), sp = $("#ttxt"), m = ed.meta;
    $("#sct").style.visibility = "hidden";
    // 키보드가 올라와도 글이 가려지지 않게: 보이는 영역(visualViewport)에 맞춤
    const fit = () => { const v = window.visualViewport; if (!v || !lay.isConnected) return; lay.style.top = v.offsetTop + "px"; lay.style.height = v.height + "px"; };
    fit(); if (window.visualViewport) { visualViewport.onresize = fit; visualViewport.onscroll = fit; }
    sp.oninput = () => {
      if (sp.innerText.length > MAX_TXT) {
        sp.innerText = sp.innerText.slice(0, MAX_TXT);
        const sel = getSelection(), rg = document.createRange(); rg.selectNodeContents(sp); rg.collapse(false); sel.removeAllRanges(); sel.addRange(rg);
      }
    };
    sp.onpaste = (e) => { e.preventDefault(); document.execCommand("insertText", false, (e.clipboardData.getData("text/plain") || "").slice(0, MAX_TXT)); };
    $("#idone").onclick = () => mode(null);
    $("#itxm").onclick = (e) => { if (!e.target.closest("#itt")) mode(null); };
    $("#isty").onclick = () => {
      m.style = STYLES[(STYLES.indexOf(m.style) + 1) % STYLES.length]; touch();
      $("#itt").className = `sc-t s-${m.style} ige-tt`; $("#isty").firstElementChild.className = `y-${m.style}`;
      sp.focus();
    };
    // 왼쪽 세로 막대: 위로 올릴수록 글자가 커짐
    const bar = $("#isize"), th = bar.firstElementChild;
    const setSize = (y) => {
      const r = bar.getBoundingClientRect(), f = Math.max(0, Math.min(1, (y - r.top) / r.height));
      m.size = Math.round((1.8 - f * 1.2) * 100) / 100; touch();
      th.style.top = f * 100 + "%"; lay.style.setProperty("--fs", m.size); bar.setAttribute("aria-valuenow", m.size);
    };
    bar.onpointerdown = (e) => { e.preventDefault(); bar.setPointerCapture(e.pointerId); setSize(e.clientY); bar.onpointermove = (ev) => setSize(ev.clientY); };
    bar.onpointerup = bar.onpointercancel = () => { bar.onpointermove = null; sp.focus(); };
  }

  function bindSheet() {
    const sh = $("#ish"), m = ed.meta;
    sh.onclick = (e) => {
      const b = e.target.closest("[data-stk]");
      if (b) { if (!m.sticker) { m.sx = 72; m.sy = 24; } m.sticker = b.dataset.stk; touch(); return mode(null); }
      if (e.target.closest("#iunstk")) { m.sticker = ""; touch(); return mode(null); }
      if (!e.target.closest(".ige-sheet")) mode(null);
    };
  }

  document.addEventListener("keydown", (e) => {
    if (!root || e.key !== "Escape") return;
    if (ed.mode) mode(null); else close(false);
  });
  window.addEventListener("resize", () => { if (root) place(); });
  window.addEventListener("hashchange", () => { if (root && location.hash !== "#mine") close(true); });

  // 저장: 지금 보이는 그대로 1080x1920으로 잘라 JPEG 압축(용량 넘으면 화질을 조금씩 낮춤)
  function bake() {
    const c = document.createElement("canvas"); c.width = OUT_W; c.height = OUT_H;
    const g = geom(OUT_W, OUT_H), x = c.getContext("2d");
    x.fillStyle = TONE_BG[ed.meta.tone] || TONE_BG.ink; x.fillRect(0, 0, OUT_W, OUT_H); // 사진이 다 안 덮는 곳은 배경색
    x.drawImage(ed.img, g.x, g.y, g.dw, g.dh);
    for (let q = 0.85; q >= 0.4; q -= 0.08) { const u = c.toDataURL("image/jpeg", q); if (u.length <= MAX_LEN) return u; }
    throw new Error("사진 용량을 줄이지 못했어요. 다른 사진으로 해 볼까요?");
  }
  async function save() {
    if (ed.mode === "text") commitText();
    const m = ed.meta, b = $("#isave");
    if (!ed.img && !m.text) return toast("사진이나 글 중 하나는 넣어 주세요.");
    b.disabled = true; b.innerHTML = `<i class="ige-spin"></i>저장 중`;
    try {
      const img = ed.img ? bake() : "";
      await post("savestory", { code: S.code, img, meta: m });
      saved = { meta: { ...m }, img };
      close(true); toast("저장했어요. 우리의 마지막 날 리캡에서 함께 봐요!");
      if (location.hash === "#mine") { $("#view").innerHTML = App.views.mine(); App.after.mine(); }
    } catch (err) { toast(err.message || "저장하지 못했어요."); b.disabled = false; b.innerHTML = `저장 ${I.arrow}`; }
  }
})();
