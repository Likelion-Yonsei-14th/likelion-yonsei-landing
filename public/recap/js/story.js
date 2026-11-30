// 나의 한 장: 인스타 스토리처럼 사진 한 장 + 글 + 스티커를 꾸며 리캡 뒤에 이어 붙임
// 사진은 9:16(1080x1920)으로 잘라 JPEG로 압축해 저장, 글·스티커는 위치(%)만 저장해 볼 때 선명하게 다시 그림
(() => {
  const { S, $, esc, post, toast, STICKERS } = App;
  const TONES = ["ink", "orange", "cream", "pink", "mint"];
  const STYLES = [["plain", "기본"], ["dark", "검정 상자"], ["light", "흰 상자"]];
  const OUT_W = 1080, OUT_H = 1920, MAX_LEN = 440000;

  /* ---------- 보기용(리캡·미리보기 공통) ---------- */
  App.storyHTML = (meta, img) => {
    const m = meta || {};
    return `<div class="sc t-${esc(m.tone || "ink")}">${img ? `<img class="sc-img" src="${esc(img)}" alt="">` : ""}
      ${m.text ? `<div class="sc-t s-${esc(m.style || "plain")}" style="left:${+m.tx}%;top:${+m.ty}%"><span>${esc(m.text)}</span></div>` : ""}
      ${m.sticker ? `<div class="sc-s" style="left:${+m.sx}%;top:${+m.sy}%">${esc(m.sticker)}</div>` : ""}</div>`;
  };

  /* ---------- 편집기 상태 ---------- */
  let ed = null; // { img, iw, ih, zoom, ox, oy, fresh, meta, saved }
  const blank = () => ({ img: null, iw: 0, ih: 0, zoom: 1, ox: 0, oy: 0, fresh: false, saved: false,
    meta: { text: "", style: "plain", tx: 50, ty: 72, sticker: "", sx: 76, sy: 22, tone: "ink" } });

  App.views.mine = () => {
    if (!ed) return `<p class="lead">불러오는 중이에요…</p>`;
    const m = ed.meta;
    return `<div class="head"><div><h2>나의 한 장</h2>
        <p class="lead" style="margin:0">사진 한 장으로 나의 14기를 남겨 주세요. 종무식 날 리캡 뒤에 부원들의 한 장이 이어서 나와요.</p></div></div>
      <section class="mine">
        <div class="sc-wrap"><div class="sc edit t-${m.tone}" id="sc">
          ${ed.img ? `<img class="sc-img" id="scimg" src="${ed.img.src}" alt="" draggable="false">` : `<label class="sc-empty" for="pick"><b>＋</b>사진 고르기</label>`}
          <div class="sc-t s-${m.style}" id="sct" style="left:${m.tx}%;top:${m.ty}%;${m.text ? "" : "display:none"}"><span>${esc(m.text)}</span></div>
          <div class="sc-s" id="scs" style="left:${m.sx}%;top:${m.sy}%;${m.sticker ? "" : "display:none"}">${esc(m.sticker)}</div>
        </div><p class="sc-hint">${ed.img ? "사진은 끌어서 위치를, 두 손가락이나 아래 막대로 크기를 맞춰요. " : ""}글과 스티커도 끌어서 옮길 수 있어요.</p></div>
        <div class="tools">
          <div class="trow"><label class="b2" for="pick">${ed.img ? "사진 바꾸기" : "사진 고르기"}</label>
            <input type="file" id="pick" accept="image/*" hidden>
            ${ed.img ? `<button class="b2" id="noimg">사진 빼기</button>` : ""}</div>
          ${ed.img ? `<label class="tl">크기<input type="range" id="zoom" min="1" max="3" step="0.01" value="${ed.zoom}"></label>` : `<div class="trow"><span class="tl">배경</span>${TONES.map((t) => `<button class="sw t-${t}${m.tone === t ? " on" : ""}" data-tone="${t}" aria-label="${t} 배경"></button>`).join("")}</div>`}
          <label class="tl" for="txt">글 <small id="tc">${m.text.length}/80</small></label>
          <textarea id="txt" maxlength="80" rows="2" placeholder="예) 올해 커밋 312개, 내년엔 더 많이">${esc(m.text)}</textarea>
          <div class="trow">${STYLES.map(([k, n]) => `<button class="chip${m.style === k ? " done" : ""}" data-style="${k}">${n}</button>`).join("")}</div>
          <div class="trow"><span class="tl">스티커</span><button class="stk${m.sticker ? "" : " on"}" data-stk="" aria-label="스티커 없음">✕</button>${STICKERS.map((s) => `<button class="stk${m.sticker === s ? " on" : ""}" data-stk="${s}">${s}</button>`).join("")}</div>
          <div class="foot">${ed.saved ? `<button class="b2 del" id="sdel">지우기</button>` : ""}<button class="b2 pri" id="ssave">저장하기</button></div>
        </div>
      </section>`;
  };

  App.after = App.after || {};
  App.after.mine = async () => {
    if (!ed) {
      ed = blank();
      try {
        const j = await post("mystory", { code: S.code });
        if (j.story) {
          Object.assign(ed.meta, j.story.meta); ed.saved = true;
          if (j.story.img) await setImg(j.story.img, false);
        }
      } catch (err) { toast(err.message || "불러오지 못했어요."); }
      $("#view").innerHTML = App.views.mine();
    }
    bind();
  };
  App.resetMine = () => { ed = null; };

  async function setImg(src, fresh) {
    const im = new Image(); im.src = src;
    await im.decode();
    Object.assign(ed, { img: im, iw: im.naturalWidth, ih: im.naturalHeight, zoom: 1, ox: 0, oy: 0, fresh });
  }
  const rerender = () => { $("#view").innerHTML = App.views.mine(); bind(); };

  // 사진 위치: 화면을 꽉 채우는 크기(cover) × zoom, 가운데 기준 이동량(ox, oy)은 틀 크기 대비 비율
  function geom(W, H) {
    const s = Math.max(W / ed.iw, H / ed.ih) * ed.zoom, dw = ed.iw * s, dh = ed.ih * s;
    const mx = (dw - W) / 2 / W, my = (dh - H) / 2 / H;
    ed.ox = Math.max(-mx, Math.min(mx, ed.ox)); ed.oy = Math.max(-my, Math.min(my, ed.oy));
    return { dw, dh, x: (W - dw) / 2 + ed.ox * W, y: (H - dh) / 2 + ed.oy * H };
  }
  function place() {
    const im = $("#scimg"), sc = $("#sc"); if (!im || !sc) return;
    const g = geom(sc.clientWidth, sc.clientHeight);
    Object.assign(im.style, { width: g.dw + "px", height: g.dh + "px", left: g.x + "px", top: g.y + "px" });
  }

  function bind() {
    const sc = $("#sc"); if (!sc) return;
    place();
    const m = ed.meta;
    // 끌기: 글·스티커는 위치 이동, 그 외 영역은 사진 이동, 두 손가락은 확대
    const pts = new Map(); let drag = null, pinch = null;
    sc.onpointerdown = (e) => {
      if (e.target.closest(".sc-empty")) return;
      sc.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (pts.size === 2 && ed.img) { const [a, b] = [...pts.values()]; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), z: ed.zoom }; drag = null; return; }
      const t = e.target.closest("#sct") ? "t" : e.target.closest("#scs") ? "s" : ed.img ? "p" : null;
      drag = t && { t, x: e.clientX, y: e.clientY, ox: ed.ox, oy: ed.oy };
    };
    sc.onpointermove = (e) => {
      if (!pts.has(e.pointerId)) return;
      pts.set(e.pointerId, [e.clientX, e.clientY]);
      const r = sc.getBoundingClientRect();
      if (pinch && pts.size === 2) {
        const [a, b] = [...pts.values()];
        ed.zoom = Math.max(1, Math.min(3, pinch.z * Math.hypot(a[0] - b[0], a[1] - b[1]) / pinch.d));
        const z = $("#zoom"); if (z) z.value = ed.zoom; return place();
      }
      if (!drag) return;
      if (drag.t === "p") { ed.ox = drag.ox + (e.clientX - drag.x) / r.width; ed.oy = drag.oy + (e.clientY - drag.y) / r.height; return place(); }
      const px = Math.max(8, Math.min(92, ((e.clientX - r.left) / r.width) * 100)), py = Math.max(8, Math.min(92, ((e.clientY - r.top) / r.height) * 100));
      const el = drag.t === "t" ? $("#sct") : $("#scs");
      if (drag.t === "t") { m.tx = px; m.ty = py; } else { m.sx = px; m.sy = py; }
      el.style.left = px + "%"; el.style.top = py + "%";
    };
    sc.onpointerup = sc.onpointercancel = (e) => { pts.delete(e.pointerId); if (pts.size < 2) pinch = null; if (!pts.size) drag = null; };
    sc.onwheel = (e) => { if (!ed.img) return; e.preventDefault(); ed.zoom = Math.max(1, Math.min(3, ed.zoom - e.deltaY * 0.002)); const z = $("#zoom"); if (z) z.value = ed.zoom; place(); };

    $("#pick").onchange = async (e) => {
      const f = e.target.files[0]; if (!f) return;
      const url = URL.createObjectURL(f);
      try { await setImg(url, true); rerender(); } catch { toast("이 사진은 열 수 없어요. 다른 사진으로 해 볼까요?"); }
    };
    const z = $("#zoom"); if (z) z.oninput = () => { ed.zoom = +z.value; place(); };
    const no = $("#noimg"); if (no) no.onclick = () => { Object.assign(ed, { img: null, fresh: true }); rerender(); };
    const txt = $("#txt");
    txt.oninput = () => {
      m.text = txt.value; $("#tc").textContent = `${m.text.length}/80`;
      const t = $("#sct"); t.firstElementChild.textContent = m.text; t.style.display = m.text ? "" : "none";
    };
    document.querySelectorAll("[data-style]").forEach((b) => (b.onclick = () => { m.style = b.dataset.style; rerender(); }));
    document.querySelectorAll("[data-stk]").forEach((b) => (b.onclick = () => { m.sticker = b.dataset.stk; rerender(); }));
    document.querySelectorAll("[data-tone]").forEach((b) => (b.onclick = () => { m.tone = b.dataset.tone; rerender(); }));
    $("#ssave").onclick = save;
    const del = $("#sdel"); if (del) del.onclick = remove;
  }
  window.addEventListener("resize", () => { if (location.hash === "#mine") place(); });

  // 저장: 지금 보이는 그대로 1080x1920으로 잘라 JPEG 압축(용량 넘으면 화질을 조금씩 낮춤)
  function bake() {
    const c = document.createElement("canvas"); c.width = OUT_W; c.height = OUT_H;
    const g = geom(OUT_W, OUT_H);
    c.getContext("2d").drawImage(ed.img, g.x, g.y, g.dw, g.dh);
    for (let q = 0.85; q >= 0.4; q -= 0.08) { const u = c.toDataURL("image/jpeg", q); if (u.length <= MAX_LEN) return u; }
    throw new Error("사진 용량을 줄이지 못했어요. 다른 사진으로 해 볼까요?");
  }
  async function save() {
    const b = $("#ssave"); b.disabled = true; b.textContent = "저장하는 중…";
    try {
      if (!ed.img && !ed.meta.text.trim()) throw new Error("사진이나 글 중 하나는 넣어 주세요.");
      const img = ed.img ? bake() : "";
      await post("savestory", { code: S.code, img, meta: ed.meta });
      ed.saved = true; toast("저장했어요. 종무식 날 리캡에서 함께 봐요!"); rerender();
    } catch (err) { toast(err.message || "저장하지 못했어요."); b.disabled = false; b.textContent = "저장하기"; }
  }
  async function remove() {
    if (!confirm("나의 한 장을 지울까요?")) return;
    try { await post("delstory", { code: S.code }); ed = blank(); toast("지웠어요."); rerender(); }
    catch (err) { toast(err.message || "지우지 못했어요."); }
  }
})();
