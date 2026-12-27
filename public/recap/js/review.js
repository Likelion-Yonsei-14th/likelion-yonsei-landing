// 편지와 별도로 작성하는 개인별 후기. 편지 공개 전후 모두 열어 둔다.
(() => {
  const { S, post, esc } = App;
  const growth = ["아주 모르겠다", "잘 모르겠다", "보통", "성장", "매우 성장"];
  const activities = ["정규세션", "아이디어톤", "중앙해커톤", "데모데이"];
  const recommend = ["매우 추천", "추천", "보통", "비추천", "매우 비추천"];
  App.reviewLink = '<button class="b2 rv-link" data-go="review">멋사 활동 후기 →</button>';
  const intro = `<header class="rv-intro">
    <div><h1>멋사 <em>활동 후기</em></h1>
    <p>14기로 보낸 한 해는 어땠나요?<br>여러분의 의견을 15기 활동에 반영할게요.</p></div>
    <img src="img/review-lion.png" width="200" height="200" alt="">
  </header>`;
  const loading = () => '<div class="rv-load" role="status">내 후기를 불러오는 중이에요…</div>';
  App.skel.review = loading;
  App.views.review = () => `<section class="rv">${intro}<div id="rv-body">${loading()}</div></section>`;

  function choices(num, field, label, options, value) {
    return `<fieldset class="rv-row"><legend><b>0${num}</b>${label}</legend>
      <div class="rv-options ${field === "activity" ? "rv-acts" : ""}">
      ${options.map((item, index) => {
        const option = field === "satisfaction" ? index + 1 : item;
        return `<label><input type="radio" name="${field}" value="${option}" required ${value === option ? "checked" : ""}>
          <span>${item}</span></label>`;
      }).join("")}</div>
      ${field === "satisfaction" ? '<div class="rv-ends"><span>매우 불만족</span><span>매우 만족</span></div>' : ""}
    </fieldset>`;
  }
  function written(num, field, label, hint, value) {
    return `<div class="rv-row"><label for="rv-${field}"><b>0${num}</b>${label} <small>선택</small></label>
      <textarea id="rv-${field}" name="${field}" rows="3" maxlength="600" placeholder="${hint}">${esc(value)}</textarea>
      <div class="rv-ends"><span>${field === "improvement" ? "운영진만 읽을 수 있어요." : "공개에 동의한 후기만 이름 없이 소개해요."}</span>
      <output for="rv-${field}">${(value || "").length}/600</output></div></div>`;
  }
  function editor(review) {
    const r = review || {};
    return `<form id="rv-form">
      ${choices(1,"satisfaction","전체 만족도",["1점","2점","3점","4점","5점"],r.satisfaction)}
      ${choices(2,"growth","활동 전과 비교해 얼마나 성장했나요?",growth,r.growth)}
      ${choices(3,"activity","가장 좋았던 활동은 무엇인가요?",activities,r.activity)}
      ${written(4,"improvement","아쉽거나 개선했으면 하는 점","다음 기수에서 바뀌었으면 하는 점을 알려 주세요.",r.improvement)}
      ${written(5,"feedback","자유로운 활동 후기","가장 기억에 남는 순간이나 멋사에 지원할 후배에게 해 주고 싶은 말을 적어 주세요.",r.feedback)}
      <label class="rv-consent"><input type="checkbox" name="publish" ${r.publish ? "checked" : ""}>
        <span>5번 후기를 연세대 멋사 인스타그램 모집 콘텐츠에 익명으로 싣는 데 동의해요. <small>선택</small></span></label>
      ${choices(6,"recommendation","다른 학우들에게 멋사를 추천할 의향이 있나요?",recommend,r.recommendation)}
      <p class="rv-error" role="alert"></p>
      <div class="rv-actions"><button class="b2" type="button" data-go="home">홈으로</button>
      <button class="b2 pri" type="submit">${review ? "후기 수정하기" : "후기 제출하기"}</button></div>
    </form>`;
  }

  function showEditor(host, review, code) {
    host.innerHTML = editor(review);
    const form = host.querySelector("form");
    const { publish, feedback } = form.elements;
    const error = form.querySelector(".rv-error");
    form.oninput = ({target}) => {
      if (target.tagName === "TEXTAREA") target.parentElement.querySelector("output").textContent = target.value.length + "/600";
      error.textContent = "";
      feedback.setCustomValidity("");
    };
    form.onsubmit = async e => {
      e.preventDefault();
      if (publish.checked && !feedback.value.trim()) {
        feedback.setCustomValidity("인스타그램에 소개할 후기를 적거나 공개 동의를 해제해 주세요.");
        feedback.reportValidity();
        return;
      }
      if (form.hasAttribute("aria-busy")) return;
      const data = Object.fromEntries(new FormData(form));
      data.satisfaction = Number(data.satisfaction);
      data.publish = publish.checked;
      error.textContent = "";
      const submit = form.querySelector('[type="submit"]'), label = submit.textContent;
      form.setAttribute("aria-busy", "true");
      for (const el of form.querySelectorAll("input,textarea,button")) el.disabled = true;
      submit.textContent = "저장 중…";
      try {
        const saved = await post("savereview", {code, review:data});
        if (!saved.ok) throw new Error("후기를 저장하지 못했어요. 다시 시도해 주세요.");
        if (!host.isConnected || S.code !== code) return;
        host.innerHTML = `<div class="rv-done" role="status"><h2 tabindex="-1">후기를 남겼어요!</h2>
          <p>${data.publish ? "5번 후기는 인스타그램 모집 콘텐츠에 이름 없이 소개될 수 있어요." : "작성한 내용은 운영진에게만 전달돼요."}</p>
          <div class="rv-actions"><button class="b2" id="rv-edit">다시 수정하기</button><button class="b2 pri" data-go="home">홈으로</button></div></div>`;
        window.scrollTo(0, 0);
        host.querySelector("h2").focus({preventScroll:true});
        host.querySelector("#rv-edit").onclick = () => showEditor(host, data, code);
      } catch (err) {
        error.textContent = err.message || "저장하지 못했어요. 잠시 후 다시 시도해 주세요.";
        form.removeAttribute("aria-busy");
        for (const el of form.querySelectorAll("input,textarea,button")) el.disabled = false;
        submit.textContent = label;
      }
    };
  }
  App.after = App.after || {};
  App.after.review = async () => {
    const host = document.getElementById("rv-body"), code = S.code;
    window.scrollTo(0,0);
    try {
      if (App.bootFlight) await App.bootFlight;
      if (!host.isConnected || S.code !== code) return;
      const result = await post("myreview", {code});
      if (host.isConnected && S.code === code) showEditor(host, result.review, code);
    } catch {
      if (!host.isConnected || S.code !== code) return;
      host.innerHTML = '<p role="alert">후기를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.</p><button class="b2" id="rv-retry">다시 시도</button>';
      host.querySelector("button").onclick = App.render;
    }
  };
})();
