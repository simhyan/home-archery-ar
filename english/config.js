/* 유튜브 로그인에 쓰는 구글 "클라이언트 ID". 비밀번호가 아니라서 공개돼도 괜찮고, 아래 적힌 주소에서만 쓸 수 있다.
   비어 있으면 로그인 단추가 나오지 않는다. */
// 스토어 판: 안드로이드 앱은 주소 끝에 ?app=store 를 붙여 열고, 아이폰 앱은 window.STORE 를 미리 넣는다.
// 아이가 쓰는 앱에는 구글 로그인을 넣지 않고, 다음 영상 저절로 보기도 부모가 켤 때만 쓴다.
if (/[?&]app=store/.test(location.search)) try { sessionStorage.setItem("store", "android"); } catch (e) {}
try { window.STORE = window.STORE || sessionStorage.getItem("store") || ""; } catch (e) { window.STORE = window.STORE || ""; }
window.GOOGLE_CLIENT_ID = window.STORE ? "" : "744182030642-ak51gaqariefa9j3eu9vd88hqf0bon0k.apps.googleusercontent.com";
