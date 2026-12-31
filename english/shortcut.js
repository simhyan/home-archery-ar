"use strict";
/* ───────── 바탕화면 바로가기 ─────────
   QR(주소 끝 ?add=1)로 들어오면 만들기 안내를 띄운다. 저절로 만드는 것은 태블릿이 막아서 한 번은 눌러야 한다. */
const Shortcut = (() => {
  const ua = navigator.userAgent, touch = navigator.maxTouchPoints > 1;
  const ios = /iPhone|iPod|iPad/.test(ua) || (navigator.platform === "MacIntel" && touch);
  const tablet = ios || /Android/i.test(ua) || (/Linux|CrOS/.test(ua) && touch); // 갤럭시 탭은 PC용 화면으로 열려 Android라고 안 적힐 때가 있다
  const kakao = /KAKAOTALK/i.test(ua), inapp = kakao || /NAVER\(|Instagram|FBAN|FBAV|Line\/|; wv\)/i.test(ua), samsung = /SamsungBrowser/i.test(ua);
  if (/[?&]app=/.test(location.search)) try { sessionStorage.setItem("app", 1); } catch (e) {} // 설치한 앱으로 열었으면 바로가기가 필요 없다
  const inApp = () => { if (window.STORE) return true; try { return !!sessionStorage.getItem("app"); } catch (e) { return false; } };
  const inside = () => inApp() || navigator.standalone === true || matchMedia("(display-mode: standalone)").matches;
  let made = false;
  addEventListener("appinstalled", () => { made = true; const d = document.getElementById("add"); if (d) d.dispatchEvent(new Event("made")); });

  function open() {
    if (document.getElementById("add")) return;
    const full = location.origin + location.pathname + "?add=1";
    const box = document.createElement("div");
    box.id = "add"; box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true"); box.setAttribute("aria-labelledby", "addh");
    box.innerHTML = `<div class="panel"><img src="icon192.png" alt=""><h1 id="addh">바탕화면에 바로가기 만들기</h1><div id="addb"></div>
      <button class="btn" id="addgo">바로가기 만들기</button><button class="btn btn--soft" id="addno">나중에 하기</button></div>`;
    document.body.append(box); app.inert = true;
    const at = i => box.querySelector("#" + i), go = at("addgo"), no = at("addno");
    const text = t => { at("addb").innerHTML = `<p>${t}</p>`; };
    const steps = a => { at("addb").innerHTML = `<ol>${a.map(t => `<li><span>${t}</span></li>`).join("")}</ol>`; go.hidden = true; no.textContent = "닫기"; };
    const done = () => { at("addh").textContent = "만들었어요"; text("잠시 뒤 바탕화면에 영어극장 아이콘이 생겨요. 다음부터는 아이콘만 누르면 돼요."); go.hidden = true; no.textContent = "닫기"; };
    const byHand = () => steps(ios ? ["공유 단추(네모에 위쪽 화살표)를 눌러요.", "목록을 내려 '홈 화면에 추가'를 눌러요.", "오른쪽 위 '추가'를 눌러요."]
      : samsung ? ["메뉴 단추(줄 세 개)를 눌러요.", "'현재 페이지 추가'나 '페이지 추가'를 눌러요.", "'홈 화면'을 고르고 '추가'를 눌러요."]
      : tablet ? ["오른쪽 위 점 세 개 단추를 눌러요.", "'홈 화면에 추가'를 눌러요.", "'설치'나 '추가'를 눌러요."]
      : ["태블릿에 만들려면 태블릿 카메라로 QR을 찍어 열어 주세요.", "이 컴퓨터에 만들려면 주소창 오른쪽의 설치 단추를 눌러요."]);
    no.onclick = () => { box.remove(); app.inert = false; };
    box.addEventListener("made", done); go.focus();
    if (made) return done();
    if (inapp) {
      if (ios && !kakao) return steps(["화면의 메뉴 단추를 눌러요.", "'Safari로 열기'나 '브라우저로 열기'를 눌러요.", "이 안내가 다시 나오면 따라 해요."]);
      text("이 화면에서는 만들 수 없어요. 인터넷 앱으로 열어 주세요."); go.textContent = "인터넷 앱으로 열기";
      go.onclick = () => { location.href = kakao ? "kakaotalk://web/openExternal?url=" + encodeURIComponent(full)
        : "intent://" + full.replace(/^https?:\/\//, "") + "#Intent;scheme=https;action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;end"; };
      return;
    }
    if (ios || !("onbeforeinstallprompt" in window)) return byHand();
    text("단추를 누르고 '설치'나 '추가'를 누르면 바탕화면에 영어극장 아이콘이 생겨요.");
    // 브라우저가 준비되면 바로 묻고, 3초를 기다려도 안 되면 손으로 하는 법을 보여 준다
    go.onclick = async () => {
      go.disabled = true;
      for (let n = 0; n < 30 && !window.askAdd; n++) await new Promise(r => setTimeout(r, 100));
      const q = window.askAdd; window.askAdd = null;
      if (!q) return byHand();
      try { await q.prompt(); if ((await q.userChoice).outcome === "accepted") return done(); } catch (e) { return byHand(); }
      go.disabled = false; text("아직 만들지 않았어요. 만들려면 다시 눌러 주세요.");
    };
  }
  const u = new URL(location.href);
  if (u.searchParams.has("add")) {
    u.searchParams.delete("add");
    if (!inapp) history.replaceState(null, "", u.pathname + u.search + u.hash); // 주소를 되돌려야 바로가기가 안내 없이 열린다
    if (!inside()) open();
  }
  return { open, wanted: () => tablet && !inside() && !made };
})();
