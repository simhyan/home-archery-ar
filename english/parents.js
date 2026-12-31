"use strict";
/* ───────── 엄마 아빠 ───────── */
const lvName = lv => LEVELS[lv].name;
function gate() {
  const a = 6 + Math.floor(Math.random() * 4), b = 12 + Math.floor(Math.random() * 7);
  show(`${headLine(back())}<main class="screen lobby"><form class="lobby__in" id="f"><h1 class="title">엄마 아빠만 들어올 수 있어요</h1>
    <label class="sum">${a} × ${b} = <input name="x" inputmode="numeric" autocomplete="off" required aria-describedby="e"></label><p class="err" id="e" role="alert"></p>
    <button class="btn">들어가기</button></form></main>`, {}, "gate");
  const f = $("#f"); f.x.focus();
  f.onsubmit = e => { e.preventDefault(); if (+f.x.value === a * b) parents(S.cur); else { $("#e").textContent = "답이 달라요."; f.x.value = ""; } };
}
// 모두 지우기는 두 번 눌러야 지워진다
function wipe(b) {
  if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = "정말 지울까요? 되돌릴 수 없어요"; return; }
  S = { v: 3, kids: [], cur: 0, custom: [] }; changed(); home();
}

/* 갈래: 아이마다 하나, 영상, 설정 */
function parents(at = 0, msg = "", more = {}) {
  if (at < 0 || (typeof at === "number" && !S.kids[at])) at = S.kids.length ? 0 : "set";
  if (CLIENT_ID && at === "films") loadGis().catch(() => {}); // 미리 불러 두어야 단추를 눌렀을 때 창이 바로 뜬다
  const tabs = [...S.kids.map((k, i) => [i, esc(k.name)]), ["films", "영상"], ["set", "설정"]];
  const [html, acts2, ready] = at === "films" ? filmsTab(more) : at === "set" ? setTab() : kidTab(at);
  show(`<header class="bar wrap"><h1 class="sr">엄마 아빠</h1><nav class="tabs" aria-label="엄마 아빠 메뉴">${tabs.map(([v, t]) => `<button data-do="tab" data-v="${v}"${v === at ? ' aria-current="page"' : ""}>${t}</button>`).join("")}</nav><button class="quiet" data-do="home">나가기</button></header>
    <main class="screen parents wrap">${msg ? `<p class="note" role="status">${esc(msg)}</p>` : ""}${html}</main>`, { tab: v => parents(v === "films" || v === "set" ? v : +v), ...acts2 }, "parents");
  if (ready) ready();
}

/* ── 아이 ── */
const FEELS = { fun: "재미있어", hard: "어려워", dull: "심심해" };
const toggles = (act, on, list) => `<div class="chips">${list.map(([id, t]) => `<button class="chip" data-do="${act}" data-v="${id}" aria-pressed="${on.has(id)}">${t[0]}</button>`).join("")}</div>`;
// 엄마 아빠에게는 고른 까닭을 풀어서 말해 준다
function whyFor(k, r) {
  const v = r.v, gap = v.d - Fit.comfort(k), main = v.tp[0], out = [];
  out.push(gap > 6 ? "편하게 듣는 것보다 조금 어렵고" : gap < -12 ? "편하게 듣는 것보다 쉽고" : "듣는 힘에 잘 맞고");
  const best = v.tp.slice().sort((a, b) => Fit.taste(k, b) - Fit.taste(k, a))[0];
  out.push(!main ? "주제는 정해지지 않았어요" : Fit.taste(k, best) > 0.25 ? `좋아하는 주제(${topicName(best)})예요` : !Fit.seenTopic(k, main) ? `아직 잘 모르는 주제(${topicName(main)})예요` : `주제는 ${topicName(main)}예요`);
  let s = out.join(" ") + ".";
  if (r.why === "half") s = "보다가 멈춘 영상이라 이어서 보게 했어요. " + s;
  if (r.why === "series") s = `첫걸음 영상은 닷새를 되풀이해요. ${r.days}일 봤어요. ` + s;
  if (r.due) s += ` 다시 만날 말 ${r.due}개가 나와요.`;
  return s;
}
function kidTab(i) {
  const k = Fit.setup(S.kids[i], day()), t = day(), again = m => parents(i, m), here = () => { S.cur = i; };
  const c = Fit.comfort(k), age = Fit.age(k, t), was = tested(k); here(); // 아이 화면도 이 아이로 이어진다
  const r = was ? chooseFor(k) : null, mem = Object.entries(memOf(k)), group = (t2, ok) => { const l = mem.filter(([, m]) => ok(m.b)); return l.length ? `<p><b>${t2} ${l.length}</b> <span lang="en">${l.slice(-40).map(([w]) => esc(w)).join(", ")}</span></p>` : ""; };
  const known = Object.entries(TOPICS).filter(([id]) => Fit.seenTopic(k, id) >= 1).map(([id, x]) => [id, x, Fit.taste(k, id)]).sort((a, b) => b[2] - a[2]);
  const up = known.filter(x => x[2] > 0.25).slice(0, 4), down = known.filter(x => x[2] < -0.2).slice(-3), say2 = l => l.map(x => x[1][0]).join(", ");
  const spread = Math.min(16, 4 + k.fit.s * 0.7), a = Math.max(0, c - spread), b = Math.min(100, c + spread);
  return [`<section class="part"><h2>편하게 듣는 영어</h2>
      <div class="range" aria-hidden="true">${was ? `<i style="left:${a}%;width:${b - a}%"></i><b style="left:${c}%"></b>` : ""}</div>
      <div class="range__names" role="group" aria-label="수준 직접 정하기">${[0, 1, 2, 3].map(l => `<button style="left:${[0, ...Fit.EDGE][l]}%" data-do="level" data-v="${l}" aria-pressed="${was && Fit.zone(c) === l}">${lvName(l)}</button>`).join("")}</div>
      <p class="lead">${was ? "처음 들은 낱말의 답과 영상을 본 느낌으로 조금씩 움직여요." : "아직 낱말을 들어 보지 않았어요."} 이름을 누르면 그 수준으로 바로 정해요.</p>
      <div class="acts">${was ? `<button class="btn btn--soft" data-do="push" data-v="-5"${k.push <= -20 ? " disabled" : ""}>더 쉽게</button><button class="btn btn--soft" data-do="push" data-v="5"${k.push >= 20 ? " disabled" : ""}>더 어렵게</button>${k.push ? '<button class="quiet" data-do="push" data-v="0">원래대로</button>' : ""}` : ""}<button class="btn btn--soft" data-do="retest">${was ? "수준 다시 찾기" : "수준 찾기"}</button></div>
      <div class="fields"><label>나이${ageSelect("age", age)}</label></div></section>
    ${r && r.main ? `<section class="part"><h2>오늘 고른 영상</h2><button class="film film--row" data-do="peek" data-v="${esc(r.main.v.id)}">${thumb(r.main.v)}<span class="film__name">${esc(r.main.v.ko)}</span><span class="film__tag">${esc(whyFor(k, r.main))}</span></button></section>` : ""}
    <section class="part"><h2>좋아하는 것</h2>${toggles("like", new Set(k.like || []), Object.entries(TOPICS))}
      ${up.length ? `<p class="lead">요즘 좋아한 주제: ${say2(up)}</p>` : ""}${down.length ? `<p class="lead">요즘 덜 좋아한 주제: ${say2(down)}</p>` : ""}</section>
    <section class="part"><h2>빼고 싶은 주제</h2><p class="lead">누르면 이 주제의 영상은 나오지 않아요.</p>${toggles("no", new Set(k.no), Object.entries(TOPICS))}</section>
    <section class="part"><h2>본 영상</h2>${k.hist.length ? `<div class="scroll"><table><tr><th>날짜</th><th>영상</th><th>느낌</th><th>떠올린 말</th><th>따라 말하기</th></tr>${k.hist.slice(-20).reverse().map(h => `<tr><td>${esc(h.d.slice(5).replace("-", "."))}</td><td>${esc(h.ko)}</td><td>${h.left ? "보다 말았어요" : FEELS[h.fl] || ""}</td><td>${h.left || !h.n ? "" : `${h.n}개 가운데 ${h.s}개`}</td><td>${h.sp ? h.sp + "번" : ""}</td></tr>`).join("")}</table></div>` : '<p class="lead">아직 본 영상이 없어요.</p>'}</section>
    <section class="part"><h2>만난 말</h2>${mem.length ? group("기억하는 말", b2 => b2 >= KNOWN) + group("다시 만날 말", b2 => b2 > 0 && b2 < KNOWN) + group("새로 온 말", b2 => b2 === 0) : ""}<p class="lead">만난 말은 1일, 2일, 5일, 12일, 28일 뒤에 다시 나와요. 생각이 안 난 말은 다음 날 다시 나와요. 닷새 뒤에도 떠올리면 기억하는 말로 옮겨요.</p></section>
    <section class="part"><button class="quiet" data-do="gone">${esc(k.name)}의 기록 지우기</button></section>`, {
    push: n => { k.push = +n ? Fit.clamp((k.push || 0) + +n, -20, 20) : 0; k.lv = Fit.zone(Fit.comfort(k)); save(); again(+n ? (n > 0 ? "조금 더 어려운 영상을 골라요." : "조금 더 쉬운 영상을 골라요.") : "처음처럼 골라요."); },
    level: l => { k.lv = +l; Fit.setLevel(k, k.lv, t); save(); again(`${lvName(k.lv)}부터 골라요.`); },
    retest: () => { save(); beforeTest(); }, peek: id => watch(id, { peek: true, back: () => parents(i) }),
    like: (id, el) => { const s = new Set(k.like || []); s.has(id) ? s.delete(id) : s.add(id); k.like = [...s]; el.setAttribute("aria-pressed", s.has(id)); save(); },
    no: (id, el) => { const s = new Set(k.no); s.has(id) ? s.delete(id) : s.add(id); k.no = [...s]; el.setAttribute("aria-pressed", s.has(id)); save(); },
    gone: (_, el) => { if (!el.dataset.sure) { el.dataset.sure = 1; el.textContent = "정말 지울까요? 되돌릴 수 없어요"; return; } S.kids.splice(i, 1); S.cur = 0; save(); S.kids.length ? parents(0, "기록을 지웠어요.") : home(); },
  }, () => {
    $("[name=age]").onchange = e => { if (e.target.value) k.age = { n: +e.target.value, at: t }; else delete k.age; save(); again("나이를 바꿨어요."); };
  }];
}

/* ── 영상 ── */
const WHY = {
  gis: "구글 로그인 창을 불러오지 못했어요. 인터넷 연결을 확인해 주세요.", popup: "로그인 창이 막혔어요. 브라우저에서 이 사이트의 팝업을 허용하고 다시 눌러 주세요.",
  denied: "유튜브를 볼 수 있게 허락하지 않아서 찾지 못했어요. 다시 눌러 허락해 주세요.", login: "로그인 시간이 지났어요. 다시 눌러 주세요.",
  quota: "오늘 유튜브에 물어볼 수 있는 횟수를 다 썼어요. 내일 다시 해 주세요.", setup: "구글 쪽 준비가 덜 됐어요. YouTube Data API를 켜야 해요.",
  none: "알맞은 새 영상을 찾지 못했어요.", net: "유튜브에 연결하지 못했어요. 잠시 뒤에 다시 해 주세요.",
};
function finder() {
  if (!CLIENT_ID) return "";
  const f = S.found, likes = allLikes();
  return `<section class="part"><h2>유튜브에서 자동으로 찾기</h2>
    <p>구글 계정으로 로그인하면 어린이 영어 채널 ${CHANNELS.length}곳에서 길이와 수준이 맞는 영상을 찾아 넣어요. 영상 목록만 읽고, 계정 정보는 저장하지 않아요.</p>
    <p class="lead">${CHANNELS.map(c => esc(c[1])).join(", ")}</p>
    <p>${likes.length ? `좋아하는 것: ${likes.map(topicName).join(", ")}. 이런 영상을 더 많이 찾아요.` : "아이의 좋아하는 것을 고르면 그런 영상을 더 많이 찾아요."}</p>
    ${f && [...(f.like || [])].sort().join() !== likes.sort().join() ? "<p><b>좋아하는 것이 바뀌었어요. 다시 찾으면 맞는 영상이 더 들어와요.</b></p>" : ""}
    ${f ? `<p>${esc(day(new Date(f.at)))}에 찾은 영상 ${f.list.length}편이 있어요. ${FIND.days}일이 지나면 사라지니 그 전에 다시 찾아 주세요.</p>` : ""}
    <p class="lead">낱말은 영상 소개 글에서 저절로 고른 것이라 영상에 안 나오는 말이 섞일 수 있어요.</p>
    <p class="err" id="fe" role="alert"></p>
    <div class="acts"><button class="btn btn--soft" data-do="find">${f ? "다시 찾기" : "구글 로그인하고 찾기"}</button>${f ? '<button class="quiet" data-do="unfind">찾은 영상 모두 빼기</button>' : ""}</div></section>`;
}
async function find() {
  const b = $("[data-do=find]"), er = $("#fe"), word = b.textContent, here = () => b.isConnected; if (b.disabled) return;
  b.disabled = true; er.textContent = ""; b.textContent = "로그인을 기다리고 있어요";
  try {
    if (!(window.google && google.accounts)) await loadGis();
    const token = ytToken = await signIn();
    const have = new Set(VIDEOS.concat(S.custom).map(v => v.id));
    const got = await findVideos(token, have, (n, all, by) => { b.textContent = `${by} 살펴보는 중 (${n + 1}/${all})`; }, allLikes());
    S.found = { at: Date.now(), list: got.list, like: allLikes() }; changed();
    if (here()) parents("films", `영상 ${got.list.length}편을 찾아 넣었어요.${got.part ? " 연결이 안 된 채널은 빠졌어요." : ""}`);
  } catch (e) { if (here()) { b.disabled = false; b.textContent = word; er.textContent = WHY[e.message] || WHY.net; } }
}
const filmRow = (v, off) => `<li><button class="film film--row" data-do="peek" data-v="${esc(v.id)}">${thumb(v)}<span class="film__name">${esc(v.ko)}</span><span class="film__tag">${[lvName(v.lv), v.sec ? mmss(v.sec) : "", esc(v.by || "직접 넣음")].filter(Boolean).join(", ")}</span></button>
  <button class="quiet" data-do="${off ? "on" : "off"}" data-v="${esc(v.id)}">${off ? "다시 넣기" : "빼기"}</button></li>`;
function filmsTab({ topic = "" }) {
  const all = allVideos(), off = new Set(S.off || []), inTopic = id => all.filter(v => (id === "mine" ? S.custom.some(c => c.id === v.id) : id === "off" ? off.has(v.id) : id === "none" ? !v.tp.length : v.tp.includes(id)));
  const names = [...(S.custom.length ? [["mine", "직접 넣은 영상"]] : []), ...Object.entries(TOPICS).map(([id, t]) => [id, t[0]]), ...(all.some(v => !v.tp.length) ? [["none", "주제 없는 영상"]] : []), ...(off.size ? [["off", "뺀 영상"]] : [])];
  const cur = names.find(n => n[0] === topic) ? topic : names[0][0], list = inTopic(cur).sort((a, b) => a.d - b.d);
  return [`<section class="part"><h2>모든 영상 ${all.length}편</h2><p class="lead">누르면 미리 볼 수 있어요. 뺀 영상은 아이 화면에 나오지 않아요.</p>
      <div class="chips">${names.map(([id, t]) => `<button class="chip" data-do="group" data-v="${id}" aria-pressed="${id === cur}">${t} ${inTopic(id).length}</button>`).join("")}</div>
      <ul class="films">${list.map(v => filmRow(v, off.has(v.id))).join("")}</ul>${CREDIT}</section>
    ${finder()}
    <section class="part"><h2>영상 직접 넣기</h2><form class="form" id="vf">
      <label>유튜브 주소<input name="u" required placeholder="https://www.youtube.com/watch?v=..." autocomplete="off"></label>
      <label>아이에게 보일 제목<input name="t" required maxlength="40" autocomplete="off"></label>
      <div class="fields"><label>수준<select name="lv">${[0, 1, 2, 3].map(l => `<option value="${l}">${lvName(l)}</option>`).join("")}</select></label>
        <label>주제<select name="tp"><option value="">고르지 않음</option>${Object.entries(TOPICS).map(([id, t]) => `<option value="${id}">${t[0]}</option>`).join("")}</select></label></div>
      <label>익힐 말 (한 줄에 하나, 3개에서 12개)<textarea name="w" required placeholder="apple = 사과&#10;run = 달리다&#10;happy = 행복한"></textarea></label>
      <p class="err" id="e" role="alert"></p><button class="btn btn--soft">넣기</button></form></section>`, {
    find, unfind: () => { S.found = null; changed(); parents("films", "찾은 영상을 모두 뺐어요."); },
    group: id => parents("films", "", { topic: id }), peek: id => watch(id, { peek: true, back: () => parents("films", "", { topic: cur }) }),
    off: id => { if (S.custom.some(c => c.id === id)) S.custom = S.custom.filter(c => c.id !== id); else S.off = [...off, id]; changed(); parents("films", "영상을 뺐어요.", { topic: cur }); },
    on: id => { S.off = [...off].filter(x => x !== id); changed(); parents("films", "영상을 다시 넣었어요.", { topic: cur }); },
  }, () => { $("#vf").onsubmit = addFilm; }];
}
function addFilm(e) {
  e.preventDefault();
  const f = e.target, m = f.u.value.match(/(?:v=|youtu\.be\/|shorts\/|embed\/|live\/)([\w-]{11})/), err = t => { $("#e").textContent = t; };
  if (!m) return err("유튜브 영상 주소가 아니에요. 주소를 다시 붙여 넣어 주세요.");
  if (video(m[1])) return err("이미 있는 영상이에요.");
  const seen = new Set(), words = [], bad = [];
  for (const line of f.w.value.split("\n").map(x => x.trim()).filter(Boolean)) {
    const p = line.split(/\s*[=:,]\s*/), w = (p[0] || "").trim(), ko = p.slice(1).join(", ").trim();
    if (!/^[A-Za-z][A-Za-z' -]*$/.test(w) || !ko) { bad.push(line); continue; }
    if (!seen.has(w.toLowerCase())) { seen.add(w.toLowerCase()); words.push([w, ko, "", null, "", ""]); }
  }
  if (bad.length) return err(`이 줄을 고쳐 주세요: ${bad[0]} (예: apple = 사과)`);
  if (words.length < 3 || words.length > 12) return err("익힐 말을 3개에서 12개까지 적어 주세요.");
  S.custom.push({ id: m[1], lv: +f.lv.value, ko: f.t.value.trim(), en: "", by: "직접 넣음", sec: 0, words, ...(f.tp.value && { tp: [f.tp.value] }) });
  changed(); parents("films", "영상을 넣었어요. 아이 화면에서 먼저 골라 줘요.", { topic: "mine" });
}

/* ── 설정 ── */
function setTab() {
  return [`<section class="part"><h2>영상 보기</h2><label class="check"><input type="checkbox" id="an"${autoNext() ? " checked" : ""}> 단어 놀이가 끝나면 다음 영상을 저절로 보여 주기</label></section>
    ${S.kids.length < 4 ? `<section class="part"><h2>아이 더하기</h2><form class="form" id="kidf"><div class="pairline"><label>이름<input name="n" maxlength="10" required autocomplete="off"></label>${ageSelect("na")}</div><button class="btn btn--soft">더하기</button></form></section>` : ""}
    ${typeof Shortcut !== "undefined" && Shortcut.wanted() ? '<section class="part"><h2>바탕화면 바로가기</h2><button class="btn btn--soft" data-do="shortcut">바로가기 만들기</button></section>' : ""}
    <section class="part"><h2>안내</h2><p>영상은 YouTube에서 재생돼요. 이 앱을 쓰면 ${outLink(TERMS, "YouTube 서비스 약관")}에 동의하는 것이 돼요. 아이의 기록은 이 기기에만 저장돼요.</p>
      <p class="links">${outLink("privacy.html", "개인정보 처리방침")} ${outLink(GPRIV, "Google 개인정보처리방침")}${CLIENT_ID ? ` ${outLink(GPERM, "구글 계정에서 연결 관리")}` : ""}</p></section>
    <section class="part"><h2>지우기</h2><div class="acts">${CLIENT_ID && (S.found || ytToken) ? '<button class="btn btn--soft" data-do="cut">구글 연결 끊기</button>' : ""}<button class="btn btn--soft" data-do="wipe">이 기기의 기록 모두 지우기</button></div></section>`, {
    wipe: (_, b) => wipe(b), cut: () => cutGoogle(),
  }, () => {
    $("#an").onchange = e => { S.auto = e.target.checked; save(); };
    if ($("#kidf")) $("#kidf").onsubmit = e => { e.preventDefault(); const n = e.target.n.value.trim(); if (n) { S.kids.push(newKid(n, +e.target.na.value)); save(); parents(S.kids.length - 1, `${n} 이름을 더했어요.`); } };
  }];
}
function cutGoogle() {
  const on = ytToken && window.google && google.accounts; if (on) { google.accounts.oauth2.revoke(ytToken, () => {}); ytToken = ""; }
  S.found = null; changed(); parents("set", on ? "구글 연결을 끊고 찾은 영상을 지웠어요." : "찾은 영상을 지웠어요. '구글 계정에서 연결 관리'에서 영어극장 연결도 끊을 수 있어요.");
}
