// 리캡: 인스타 스토리처럼 넘기는 1년 정리 (data/recap.json)
(() => {
  const { S, $, esc, post } = App;
  const DUR = 5500;
  let i = 0, timer = null, roarT = null, list = [];
  const imgs = {}; // 부원 스토리 사진 캐시 (이름 → data URL)

  // 공개 후에는 리캡 마지막 장 앞에 부원들의 '나만의 리캡'을 끼워 넣고, 안내 장(아이폰 두 대)은 뺌.
  // 공개 전·로그인 전에는 recap.json 의 안내 장만 보임
  function withExtra(extra) {
    const base = S.recap.filter((x) => !(extra.length && x.phones)), last = base[base.length - 1]?.cta ? base.pop() : null;
    return [...base, ...extra, ...(last ? [last] : [])];
  }
  async function build() {
    let extra = [];
    if (S.me) {
      try {
        if (App.bootFlight) await App.bootFlight;
        const j = S.bootStories && !S.bootStories.error ? S.bootStories : await post("stories", { code: S.code });
        S.bootStories = null;
        if (!j.locked && j.stories.length) {
          const shuffled = j.stories.map((x) => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
          extra = [{ tone: "orange", kicker: "RECAP", big: `${shuffled.length}명이\n남긴 14기`, sub: "한 장씩 넘겨 보세요." }, ...shuffled.map((st) => ({ story: st }))];
        }
      } catch {}
    }
    return withExtra(extra);
  }
  async function loadImg(st) {
    if (!st || st.name in imgs) return;
    imgs[st.name] = "";
    try { imgs[st.name] = (await post("storyimg", { code: S.code, name: st.name })).img || ""; } catch {}
    const cur = list[i];
    if (cur && cur.story && cur.story.name === st.name && $("#story").classList.contains("on")) draw();
  }

  // 대회 장: 인스탁스 와이드 폴라로이드에 단체 사진. 사진을 못 불러오면 프레임째 숨김
  const instaxOk = {};
  function instax(s) {
    if (!s.instax || instaxOk[s.instax] === false) return "";
    const fig = `<figure class="instax" style="--tilt:${s.tilt != null ? Number(s.tilt) : -1}deg">
      <div class="ip"><img src="${esc(s.instax)}" alt="" draggable="false" onerror="App.instaxMiss && App.instaxMiss('${esc(s.instax)}')"></div></figure>`;
    // egg: 사진을 손으로 들어 올리면 밑에 숨겨 둔 쿠폰이 보임 (이스터에그)
    if (!s.egg) return fig;
    return `<div class="ixw"><div class="ixeg" aria-hidden="true"><span class="eg-stub">No.14</span><span class="eg-body"><small>이스터에그 발견! 선착순 3명</small><b>${esc(s.egg)}</b><small>캡처해서 대표에게 카톡 주세요</small></span></div>${fig}</div>`;
  }
  App.instaxMiss = (src) => { if (instaxOk[src] === false) return; instaxOk[src] = false; if (list[i] && list[i].instax === src) draw(); };
  // 내 롤링페이퍼는 공개 시각(12/28 20:00) 전에는 막아 둠
  // 12/28 22:00(KST)부터는 🍿 이스터에그 대신 마지막 장 뒤에 정식 엔딩크레딧이 자동으로 이어짐
  const official = () => Date.now() >= new Date("2026-12-28T22:00:00+09:00").getTime();
  const revealed = () => !!(App.S.stats && App.S.stats.revealed) || Date.now() >= new Date((App.S.stats && App.S.stats.revealAt) || "2026-12-28T20:00:00+09:00").getTime();
  function draw() {
    const st = $("#story"), s = list[i];
    clearTimeout(timer); clearTimeout(roarT); paused = false;
    const live = S.stats ? S.stats.total : "–";
    const big = esc(String(s.big).replace("__LIVE_TOTAL__", live));
    const max = s.parts ? Math.max(...s.parts.map((p) => p[1])) : 1;
    // parts: [이름, 전체, 운영진] — 운영진 수가 있으면 막대를 운영진(진하게)·아기사자(옅게)로 나눔
    // merge: 파트별 막대가 아기사자 칸까지 꽉 차오르며 하나로 합쳐지고, 아래 이름이 '멋쟁이사자'로 바뀜
    const pm = s.merge ? " pm" : "";
    const parts = s.parts ? `<div class="pwrap${pm}"><div class="parts">${s.parts.map(([, v, staff]) => `<div style="height:${(v / max) * 100}%">${staff != null ? `<i class="pb" style="height:${((v - staff) / v) * 100}%"></i><em>${v}</em>` : v}</div>`).join("")}</div>
      <div class="parts plabels" style="height:auto;margin-top:0">${s.parts.map(([n, v, staff]) => `<span style="flex:1">${esc(n)}${staff != null ? `<small>운영진 ${staff} · 아기사자 ${v - staff}</small>` : ""}</span>`).join("")}</div>
      ${s.merge ? `<div class="pone" aria-hidden="true"><b><i class="rw"></i><i class="rw"></i><i class="rw"></i><svg viewBox="0 0 36 36" fill="currentColor">${(App.LOGO || []).map((d) => `<path d="${d}"/>`).join("")}</svg><em class="roar">어흥!</em></b><span>우리 모두 멋쟁이사자로 성장!!</span></div>` : ""}</div>
      ${s.parts.some((p) => p[2] != null) ? `<div class="plegend"><span><b></b>운영진</span><span><b class="lt2"></b>아기사자</span></div>` : ""}` : "";
    // miles: [[숫자, 이름, 설명]] — 이정표. 숫자만큼 칸이 차례로 켜짐
    let mi = 0;
    const miles = s.miles ? `<div class="miles">${s.miles.map(([n, label, note], r) => `<div class="ml" style="--r:${r}">
      <b class="mn">${n}</b><div class="mt"><p>${esc(label)}</p><small>${esc(note || "")}</small>
      <span class="mp">${Array.from({ length: n }, () => `<i style="--k:${mi++}"></i>`).join("")}</span></div></div>`).join("")}</div>` : "";
    const cta = s.cta ? `<div style="margin-top:28px;display:flex;gap:10px;flex-wrap:wrap">
      ${revealed() ? `<button class="b2 pri" data-go="inbox">내 롤링페이퍼</button>` : `<button class="b2 pri" data-go="write">롤링페이퍼 쓰러 가기</button>`}${revealed() ? "" : `<button class="b2" disabled aria-disabled="true" style="border-color:#4a453f;opacity:.45;cursor:default">내 롤링페이퍼</button>`}</div>` : s.mine ? `<div style="margin-top:28px"><button class="b2 pri" data-go="mine">나만의 리캡 만들기</button></div>` : "";
    if (s.story) return drawStory(st, s.story);
    st.className = `story on t-${esc(s.tone)}`;
    st.innerHTML = `<div class="bars">${list.map((_, k) => `<i><b style="width:${k < i ? 100 : 0}%"></b></i>`).join("")}</div>
      <button class="pz" aria-label="일시정지"></button><button class="x" aria-label="리캡 닫기">×</button>${navs()}
      <div class="slide t-${esc(s.tone)}${s.merge ? " pmx" : ""}${s.img ? " ph" : ""}${s.align === "right" ? " ar" : ""}" aria-live="polite" data-fx="${s.confetti ? 1 : s.swarm ? 2 : ""}">${s.merge ? `<i class="pflood" aria-hidden="true"></i>` : ""}${s.phones && App.storyPhones ? `<div class="mp-bg sl-ph" aria-hidden="true">${App.storyPhones()}</div>` : ""}${s.img ? `<img class="sp" src="${esc(s.img)}" alt="" style="object-position:${esc(s.pos || "center")}">` : ""}${instax(s)}${s.img ? "" : `<i class="gnum" aria-hidden="true">${String(i + 1).padStart(2, "0")}</i>`}<div class="k">${esc(s.kicker)}</div><p class="bg">${big}</p>${s.sub ? `<div class="sb">${s.sub.split("\n").map((l, k, a) => `<span class="sl${s.fit === k ? " fit" : ""}">${esc(l)}${s.cta && k === a.length - 1 && !official() ? `<button class="pop" data-credits aria-label="엔딩 크레딧 보기">🍿</button>` : ""}</span>`).join("")}</div>` : ""}${parts}${miles}${cta}<div class="cr">© 2026 LIKELION YONSEI</div></div>`;
    preload(); tick(); paint();
    eggDrag(st);
    // merge: 합쳐진 검은 막대 자리에서 검은 바탕이 화면 전체로 퍼짐 — 시작 모양을 막대 상자 위치에 맞춤
    const fl = st.querySelector(".pflood"), pb = st.querySelector(".pm .parts:not(.plabels)");
    if (fl && pb) {
      const a = fl.parentElement.getBoundingClientRect(), b = pb.getBoundingClientRect();
      fl.style.cssText = `--t:${b.top - a.top}px;--r:${a.right - b.right}px;--b:${a.bottom - b.bottom}px;--l:${b.left - a.left}px`;
    }
    // 어흥: 로고가 울부짖는 순간(CSS 3.3s)에 폰 진동. 진동을 지원하는 기기(안드로이드)에서만, 일시정지 중엔 건너뜀
    if (s.merge && navigator.vibrate) roarT = setTimeout(() => { if (!paused) navigator.vibrate([70, 50, 140, 40, 70]); }, 3400);
    // fit: 이름 줄처럼 한 줄로 쭉 보여야 하는 줄은 화면 폭에 맞춰 글자 크기를 줄임
    st.querySelectorAll(".sl.fit").forEach((el) => {
      let fs = parseFloat(getComputedStyle(el).fontSize);
      while (el.scrollWidth > el.clientWidth + 1 && fs > 11) el.style.fontSize = (fs -= 0.5) + "px";
    });
    const sl = st.querySelector('.slide[data-fx="1"]'); if (sl) confetti(sl);
    const sw = st.querySelector('.slide[data-fx="2"]'); if (sw) swarm(sw);
  }
  const bars = () => `<div class="bars">${list.map((_, k) => `<i><b style="width:${k < i ? 100 : 0}%"></b></i>`).join("")}</div>`;
  // 폭죽: 슬라이드에 "confetti": true 가 있으면 뜨는 순간 양쪽 아래에서 터짐 (모션 줄이기 설정이면 생략)
  let fx = null;
  function confetti(host) {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    cancelAnimationFrame(fx);
    const c = document.createElement("canvas"); c.className = "fx"; host.appendChild(c);
    const r = host.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1);
    c.width = r.width * dpr; c.height = r.height * dpr;
    const g = c.getContext("2d"); g.scale(dpr, dpr);
    const COL = ["#ff7710", "#ffb27a", "#fff1a6", "#ffffff", "#ffd0d8", "#c4ebd6", "#2b2620"];
    const ps = [];
    const burst = (x, dir, delay) => { for (let k = 0; k < 70; k++) {
      const a = (-Math.PI / 2) + dir * (0.08 + Math.random() * 0.42), v = (0.026 + Math.random() * 0.012) * r.height;
      ps.push({ x, y: r.height + 10, vx: Math.cos(a) * v, vy: Math.sin(a) * v, w: 6 + Math.random() * 6, h: 3 + Math.random() * 5,
        rot: Math.random() * 6, vr: (Math.random() - .5) * .4, c: COL[k % COL.length], t: -delay - Math.random() * 6 });
    } };
    burst(r.width * 0.12, 1, 0); burst(r.width * 0.88, -1, 8); burst(r.width * 0.5, (Math.random() > .5 ? 1 : -1) * .3, 22);
    let f = 0;
    const step = () => {
      if (paused && host.isConnected) { fx = requestAnimationFrame(step); return; } // 일시정지: 그 장면 그대로 멈춤
      g.clearRect(0, 0, r.width, r.height); f++;
      let live = 0;
      for (const p of ps) {
        if (++p.t < 0) { live++; continue; }
        p.vy += p.vy < 0 ? 0.36 : 0.12; p.vx *= 0.985; p.vy *= 0.985; p.x += Math.sin((f + p.rot * 40) / 18) * 0.6; p.x += p.vx; p.y += p.vy; p.rot += p.vr;
        if (p.y > r.height + 40) continue;
        live++;
        g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.fillStyle = p.c;
        g.fillRect(-p.w / 2, -p.h / 2 * Math.abs(Math.cos(p.rot * 2)), p.w, p.h * Math.abs(Math.cos(p.rot * 2)) + .5); g.restore();
      }
      if (live && f < 420) fx = requestAnimationFrame(step); else c.remove();
    };
    fx = requestAnimationFrame(step);
  }

  App.confetti = confetti;

  // 봉투 180통이 화면 위에서 촤라라락 쏟아져 아래로 떨어짐
  function swarm(host) {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    cancelAnimationFrame(fx);
    const c = document.createElement("canvas"); c.className = "fx"; host.prepend(c);
    const W = host.clientWidth, H = host.clientHeight, dpr = Math.min(2, devicePixelRatio || 1);
    c.width = W * dpr; c.height = H * dpr; const g = c.getContext("2d"); g.scale(dpr, dpr);
    const N = 180;
    const env = Array.from({ length: N }, () => {
      const z = Math.random(); // 0 = 멀리(작고 흐릿) ~ 1 = 가까이(크고 빠름)
      return { x: Math.random() * W, y: -60 - Math.random() * H * 0.75, w: 20 + z * 44, vy: (0.0024 + z * 0.0018 + Math.random() * 0.0010) * H * 1.2,
        vx: (Math.random() - .5) * 0.5, rot: (Math.random() - .5) * .9, vr: (Math.random() - .5) * .02, sw: 0.5 + Math.random() * 0.9, ph: Math.random() * 6.28, z };
    }).sort((a, b) => a.z - b.z);
    const draw = (e) => {
      // 원근: 화면 위(가까이)에선 크고 선명, 아래로 떨어질수록 멀어지며 작고 희미해짐
      const k = Math.max(0, Math.min(1, 1 - e.y / H));
      const w = e.w * (0.3 + 1.0 * k), h = w * 0.68, flap = Math.abs(Math.sin(e.ph));
      g.save(); g.translate(e.x, e.y); g.rotate(e.rot); g.scale(1, 0.35 + 0.65 * flap); g.globalAlpha = (0.08 + 0.92 * k) * (0.55 + e.z * 0.45);
      g.shadowColor = "rgba(0,0,0,.45)"; g.shadowBlur = 6 + e.z * 8; g.shadowOffsetY = 2 + e.z * 4;
      g.fillStyle = "#ffffff"; g.fillRect(-w / 2, -h / 2, w, h);
      g.shadowColor = "transparent";
      g.strokeStyle = "#d9c7a6"; g.lineWidth = 1; g.strokeRect(-w / 2 + .5, -h / 2 + .5, w - 1, h - 1);
      g.beginPath(); g.moveTo(-w / 2, -h / 2); g.lineTo(0, h * 0.08); g.lineTo(w / 2, -h / 2); g.stroke();
      g.fillStyle = "#e8640a"; g.beginPath(); g.arc(0, h * 0.08, w * 0.1, 0, 6.29); g.fill();
      g.restore();
    };
    let f = 0;
    const step = () => {
      if (paused && host.isConnected) { fx = requestAnimationFrame(step); return; } // 일시정지: 그 장면 그대로 멈춤
      g.clearRect(0, 0, W, H); f++; let live = 0;
      for (const e of env) {
        // 컨페티처럼 살랑살랑: 느린 낙하 + 좌우 흔들림 + 천천히 뒤집힘
        e.y += e.vy; e.x += e.vx + Math.sin(f / 38 + e.ph) * e.sw; e.rot += e.vr + Math.cos(f / 45 + e.ph) * 0.006; e.ph += 0.05 + e.z * 0.04;
        if (e.y > H + 80) continue; live++; draw(e);
      }
      if (live && f < 1200 && host.isConnected) fx = requestAnimationFrame(step); else c.remove();
    };
    fx = requestAnimationFrame(step);
  } // 이스터에그 등 다른 화면에서도 사용

  // 이스터에그 사진 끌기: 누르는 동안 재생을 멈추고 사진을 손가락에 붙여 움직임.
  // 조금만 움직였으면 제자리로, 충분히 끌었으면 그 자리에 두고 밑의 쿠폰을 보여 줌
  let eggT = 0;
  function eggDrag(st) {
    const w = st.querySelector(".ixw"), f = w && w.querySelector(".instax"); if (!f) return;
    let sx = 0, sy = 0, ox = 0, oy = 0, dx = 0, dy = 0, was = false;
    f.onpointerdown = (e) => {
      e.preventDefault(); f.setPointerCapture(e.pointerId);
      sx = e.clientX; sy = e.clientY; was = paused; setPaused(true); f.classList.add("up");
    };
    f.onpointermove = (e) => {
      if (!f.hasPointerCapture(e.pointerId)) return;
      dx = ox + e.clientX - sx; dy = oy + e.clientY - sy;
      f.style.translate = `${dx}px ${dy}px`; f.style.rotate = `${Math.max(-14, Math.min(14, dx / 12))}deg`;
    };
    f.onpointerup = f.onpointercancel = () => {
      if (!f.classList.contains("up")) return;
      f.classList.remove("up"); if (Math.hypot(dx - ox, dy - oy) > 6) eggT = Date.now();
      if (Math.hypot(dx, dy) < 48 && !w.classList.contains("found")) {
        dx = dy = 0; f.style.translate = f.style.rotate = "";
        if (!was) setPaused(false);
      } else if (!w.classList.contains("found")) {
        w.classList.add("found"); App.egg("instax"); if (navigator.vibrate) navigator.vibrate(30);
      }
      ox = dx; oy = dy;
    };
  }

  // 진행 막대와 자동 넘김. 일시정지하면 막대를 그 자리에 멈추고 남은 시간만큼 이어서 재생
  let paused = false, tStart = 0, tDur = DUR;
  // 이스터에그: 마지막 장 구석의 🍿 를 누르면 영화처럼 엔딩 크레딧이 올라감
  function credits(st) {
    if (st.querySelector(".credits")) return;
    const ending = official();
    if (!ending) App.egg("credits");
    const was = paused; setPaused(true);
    const ms = S.members || [];
    // 대표·파트장 표시는 이름 왼쪽에 띄워 두어 이름 줄 정렬은 그대로
    const row = (m) => `<li><span class="nm">${m.note === "파트장" || m.note === "대표" ? `<small>${esc(m.note)}</small>` : ""}${esc(m.name)}</span></li>`;
    const sec = ["기획/디자인", "프론트엔드", "백엔드"].map((p) => {
      const g = ms.filter((m) => m.part === p).sort((x, y) => x.name.localeCompare(y.name, "ko")); // 가나다순
      const lead = g.filter((m) => m.role === "운영진"), cubs = g.filter((m) => m.role !== "운영진");
      return `<section><h4>${esc(p)}</h4><div class="c2"><div><p class="cl">운영진</p><ul>${lead.map(row).join("")}</ul></div><div><p class="cl">아기사자</p><ul>${cubs.map(row).join("")}</ul></div></div></section>`;
    }).join("");
    const el = document.createElement("div");
    el.className = "credits"; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "엔딩 크레딧");
    el.innerHTML = `<button class="cx" aria-label="크레딧 닫기">✕</button><div class="roll">
      <p class="ck">LIKELION YONSEI</p><h3>14th</h3><p class="cs">2026.01 — 2026.12</p>
      ${sec}
      <div class="clogo"><img src="img/recap/yonsei-seal.png" alt="연세대학교" loading="eager"><p>연세대학교 멋쟁이사자처럼</p></div>
      <div class="clogo ll"><img src="img/recap/likelion-logo.svg" alt="멋쟁이사자처럼"><p>LIKELION</p></div>
      <div class="fin"><div class="fph"><figure class="cfav"><img src="img/recap/favorite.jpg" alt="14기 단체 사진" loading="eager"><figcaption>My favs 🧡</figcaption></figure><p class="pwb"><span>Powered by</span><b>@EHHO</b></p></div>
      <div class="fw"><b>Farewell.</b><span>© 2026 LIKELION YONSEI</span></div></div></div><i class="ff" aria-hidden="true">▶▶ 2x</i>`;
    st.appendChild(el); st.classList.add("cr-on"); // 크레딧 동안 뒤 장은 숨김 (iOS 꾹 누르기 때 뒤 글자가 비치지 않게)
    // 꾹 누르고 있는 동안 2배속 (손 떼면 원래 속도)
    // 롤은 JS로 직접 굴림: 배속을 바꿔도 위치가 튀지 않고 그 자리에서 속도만 바뀜
    const roll = el.querySelector(".roll"), SPEED = 156; // px/s
    let hold = 0, spd = 1, y = innerHeight, last = 0, wait = 500, raf = 0, done = false;
    const rate = (r) => { spd = r; el.classList.toggle("fast", r > 1); };
    const step = (t) => {
      if (!el.isConnected) return;
      const dt = last ? Math.min(t - last, 100) : 0; last = t;
      if (wait > 0) wait -= dt; else y -= (SPEED * spd * dt) / 1000;
      roll.style.transform = `translateY(${y}px)`;
      if (y <= -roll.offsetHeight) { if (!done) { done = true; setTimeout(fadeOut, 1000); } return; } // 다 올라가면 1초 여운
      raf = requestAnimationFrame(step);
    };
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) raf = requestAnimationFrame(step);
    const up = () => { clearTimeout(hold); rate(1); };
    el.addEventListener("pointerdown", (e) => { if (e.target.closest(".cx")) return; clearTimeout(hold); hold = setTimeout(() => rate(2), 180); });
    ["pointerup", "pointercancel", "pointerleave"].forEach((t) => el.addEventListener(t, up));
    el.addEventListener("contextmenu", (e) => e.preventDefault());
    // 끝: 검은 화면에서 천천히 투명해지며 뒤 화면(정식 엔딩이면 홈, 이스터에그면 마지막 장)이 드러남
    const fadeOut = () => {
      if (!el.isConnected) return;
      st.classList.remove("cr-on");
      if (ending) { document.body.appendChild(el); el.classList.add("solo"); finish(); }
      requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add("out")));
      setTimeout(() => (ending ? el.remove() : close()), 1300);
    };
    const close = () => { cancelAnimationFrame(raf); el.remove(); st.classList.remove("cr-on"); if (ending) return finish(); if (!was) setPaused(false); }; // 정식 엔딩이면 끝나고 홈으로
    el.querySelector(".cx").onclick = (e) => { e.stopPropagation(); close(); };
    el.onclick = (e) => e.stopPropagation(); // 크레딧 위 탭으로 장이 넘어가지 않게
  }
  const finish = () => { App.stopStory(true); if (App.introRecap) { App.introRecap = false; App.toast("이제 롤링페이퍼를 써 볼까요? ✍️"); } }; // 마지막 장이 끝나면 홈으로
  function tick(d = DUR) {
    const bar = $("#story").querySelectorAll(".bars b")[i];
    tStart = Date.now(); tDur = d;
    requestAnimationFrame(() => { bar.style.transition = `width ${d}ms linear`; bar.style.width = "100%"; });
    timer = setTimeout(i < list.length - 1 ? next : official() ? () => credits($("#story")) : finish, d);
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
    b.classList.toggle("on", paused); b.setAttribute("aria-label", paused ? "다시 재생" : "일시정지");
    $("#story").classList.toggle("paused", paused); // CSS 연출(이정표 칸, 등장 애니메이션 등)도 함께 멈춤
  }
  function drawStory(st, x) {
    const img = imgs[x.name];
    st.className = "story on t-ink";
    st.innerHTML = `${bars()}<button class="pz" aria-label="일시정지"></button><button class="x" aria-label="리캡 닫기">×</button>${navs()}
      <div class="slide t-ink sv" aria-live="polite"><div class="sv-who"><b>${esc(x.name)}</b><span>${esc(x.part)}</span></div>
      ${img === undefined || (img === "" && !x.meta.text) ? `<div class="sv-load" role="status" aria-label="사진 불러오는 중"><div class="spin"></div></div>` : App.storyHTML(x.meta, img)}<div class="cr">© 2026 LIKELION YONSEI</div></div>`;
    loadImg(x); loadImg(list[i + 1] && list[i + 1].story); tick(); paint();
  }
  // 아이폰 사파리: 주소창·상태바 뒤로 보이는 바탕을 지금 장 색으로 맞춰 아래·위 경계선이 안 생기게
  const meta = document.querySelector('meta[name="theme-color"]'), META0 = meta && meta.content;
  function paint(off) {
    const sl = !off && $("#story .slide"), bg = sl ? getComputedStyle(sl).backgroundColor : "";
    document.documentElement.style.backgroundColor = bg; document.body.style.backgroundColor = bg;
    if (meta) meta.content = bg || META0;
  }
  // 다음 장 사진을 미리 받아 두어 넘길 때 깜빡이지 않게
  const preload = () => { const n = list[i + 1]; if (n && n.img) new Image().src = n.img; if (n && n.story) loadImg(n.story); };
  // 노트북: 카드 양옆 이전·다음 화살표 (모바일은 화면 탭으로 넘김, CSS에서 숨김)
  const CV = (d) => `<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
  const navs = () => `<button class="snav l" data-d="-1" aria-label="이전 장"${i ? "" : " disabled"}>${CV("M15 5l-7 7 7 7")}</button><button class="snav r" data-d="1" aria-label="다음 장"${i < list.length - 1 || official() ? "" : " disabled"}>${CV("M9 5l7 7-7 7")}</button>`;
  const next = () => { if (i < list.length - 1) { i++; draw(); } else if (official()) credits($("#story")); };
  const prev = () => { if (i > 0) { i--; draw(); } };

  /* ---------- 오프닝: 실링 찍힌 초대장 봉투 → 눌러서 열면 초대장이 올라오고 리캡 시작 ---------- */
  const invite = (st) => {
    const X = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
    st.className = "story on";
    st.innerHTML = `<div class="inv" role="button" tabindex="0" aria-label="초대장 봉투 열기">
      <button class="x inv-x" aria-label="닫기">${X}</button>
      <p class="inv-k">✦&nbsp; 열네 번째 겨울 &nbsp;✦</p>
      <div class="ienv">
        <div class="ib"></div>
        <div class="icard"><small>LIKELION YONSEI</small><b>14th</b><i></i><span>당신을 초대합니다</span><em>2026.01 — 2026.12</em></div>
        <div class="ifront"></div>
        <div class="iflap"></div>
        <div class="iseal">${App.sealSVG ? App.sealSVG("R") : ""}</div>
      </div>
      <p class="inv-t">눌러서 열기</p>
    </div>`;
    requestAnimationFrame(() => { const v = st.querySelector(".inv"); v && v.focus({ preventScroll: true }); });
  };
  const openInvite = (st) => {
    const v = st.querySelector(".inv"); if (!v || v.classList.contains("open")) return;
    v.classList.add("open"); try { navigator.vibrate && navigator.vibrate(12); } catch {}
    const rm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    // 초대장이 올라오면(약 1초) 봉투 화면을 먼저 완전히 걷어낸 뒤 첫 장을 그려서 제목과 겹치지 않게
    const done = () => { if (!v.isConnected) return; clearTimeout(t1); if (st.classList.contains("on")) draw(); else v.remove(); }; // draw()가 봉투 화면을 첫 장으로 바꿔 끼움
    const t1 = setTimeout(() => { v.classList.add("go"); setTimeout(done, 280); }, rm ? 0 : 1050);
    v.onclick = (e) => { e.stopPropagation(); if (e.target.closest(".x")) return App.stopStory(true); done(); }; // 여는 중 한 번 더 누르면 바로 시작
  };

  App.views.recap = App.views.home; // 배경은 홈
  App.startStory = () => {
    if (!S.recap.length) return;
    if (!S.stats && !App.bootFlight) App.getStats().then((st) => { S.stats = st; }).catch(() => {}); // 리캡으로 바로 들어와도 실시간 개수 표시
    i = 0; list = withExtra([]); const st = $("#story"); st.classList.add("on");
    invite(st); // 첫 장 전에 초대장 봉투부터 (열면 그때 draw)
    build().then((l) => { // 지금 보는 장은 그대로 두고 목록만 교체. 칸 수가 바뀔 때(공개 후 부원 스토리)만 다시 그림
      const cur = list[i], k = l.indexOf(cur), changed = l.length !== list.length || k < 0;
      list = l; if (k >= 0) i = k;
      if (changed && $("#story").classList.contains("on") && !$("#story .inv")) draw();
    });
    st.onclick = (e) => {
      if (e.target.closest(".x")) return App.stopStory(true);
      if (st.querySelector(".inv:not(.go)")) return openInvite(st);
      if (e.target.closest(".pz")) return setPaused(!paused);
      if (e.target.closest("[data-credits]")) return credits(st);
      const nv = e.target.closest(".snav"); if (nv) return nv.dataset.d < 0 ? prev() : next();
      if (e.target.closest("[data-go]") || Date.now() - eggT < 350) return;
      // 카드 기준 왼쪽 30%는 이전 장 (노트북에선 카드가 가운데 작게 떠 있어 화면 기준이면 카드 안 클릭이 전부 '다음'이 됨)
      const r = (st.querySelector(".slide") || st).getBoundingClientRect();
      e.clientX < r.left + r.width * 0.3 ? prev() : next();
    };
  };
  // iOS 사파리는 overflow:hidden 만으로는 손가락으로 끌 때 뒤 페이지가 움직일 수 있어 리캡 위 끌기 자체를 막음 (탭·버튼은 그대로)
  $("#story").addEventListener("touchmove", (e) => { if ($("#story").classList.contains("on")) e.preventDefault(); }, { passive: false });
  App.stopStory = (goHome) => {
    clearTimeout(timer); clearTimeout(roarT); const st = $("#story"); if (!st.classList.contains("on")) return; st.classList.remove("on"); paint(true);
    if (goHome) location.hash = "home";
    // 사파리에서 주소창을 접으려고 뒤 화면을 스크롤해 둔 상태로 끝나도 홈은 맨 위부터 보이게
    requestAnimationFrame(() => window.scrollTo(0, 0));
  };
  document.addEventListener("keydown", (e) => {
    if (!$("#story").classList.contains("on")) return;
    if ($("#story .inv:not(.go)")) { if (e.key === "Escape") App.stopStory(true); else if (e.key === "Enter" || e.key === " " || e.key === "ArrowRight") { e.preventDefault(); openInvite($("#story")); } return; }
    const cr = $("#story .credits"); if (cr) { if (e.key === "Escape") cr.querySelector(".cx").click(); return; }
    if (e.key === "ArrowRight" || e.key === " ") { e.preventDefault(); next(); }
    if (e.key === "ArrowLeft") prev();
    if (e.key === "p" || e.key === "P") setPaused(!paused);
    if (e.key === "Escape") App.stopStory(true);
  });
})();
