"use strict";
/* ───────── 영상 자동으로 찾기 ─────────
   유튜브에 로그인하면 아래 공식 어린이 채널의 새 영상을 살펴보고,
   한국에서 볼 수 있고 길이가 알맞은 것만 단계에 맞게 넣는다.
   익힐 말은 영상 제목과 소개 글(노래는 가사가 적혀 있음)에서 아래 사전에 있는 말을 고른다. */
const CHANNELS = [ // [채널 주소 이름, 보이는 이름, 단계, 그 채널 영상이면 모두 붙이는 관심사]
  ["SuperSimpleSongs", "Super Simple Songs", 1, "music"],
  ["EnglishSingsing", "English Singsing", 1],
  ["MapleLeafLearning", "Maple Leaf Learning", 1, "music"],
  ["LittleFoxKids", "Little Fox", 2],
  ["StorylineOnline", "Storyline Online", 2],
  ["Blippi", "Blippi", 2],
  ["SesameStreet", "Sesame Street", 1],
  ["Pinkfong", "Pinkfong", 1, "music"],
  ["ArtforKidsHub", "Art for Kids Hub", 2],
  ["SciShowKids", "SciShow Kids", 3, "science"],
  ["natgeokids", "Nat Geo Kids", 3],
  ["FreeSchool", "Free School", 3],
  ["HomeschoolPop", "Homeschool Pop", 3],
];
const FIND = { min: 50, max: 720, words: 4, perChannel: 25, liked: 18, other: 7, days: 30 }; // 관심사가 있으면 채널마다 관심사 영상 18편까지, 그 밖의 영상 7편까지;

const BANK = `rabbit 토끼 🐰|lion 사자 🦁|elephant 코끼리 🐘|giraffe 기린 🦒|zebra 얼룩말 🦓|penguin 펭귄 🐧|owl 부엉이 🦉|snake 뱀 🐍|turtle 거북이 🐢|crocodile 악어 🐊|shark 상어 🦈|dolphin 돌고래 🐬|whale 고래 🐋|octopus 문어 🐙|crab 게 🦀|spider 거미 🕷️|ant 개미 🐜|ladybug 무당벌레 🐞|snail 달팽이 🐌|worm 지렁이 🪱|reindeer 순록 🦌|deer 사슴 🦌|camel 낙타 🐫|gorilla 고릴라 🦍|panda 판다 🐼|koala 코알라 🐨|kangaroo 캥거루 🦘|hen 암탉 🐔|rooster 수탉 🐓|puppy 강아지 🐶|kitten 새끼 고양이 🐱|parrot 앵무새 🦜|bat 박쥐 🦇|dragon 용 🐉|unicorn 유니콘 🦄|fox 여우 🦊|squirrel 다람쥐 🐿️|hedgehog 고슴도치 🦔|cheetah 치타 🐆|leopard 표범 🐆|seal 물개 🦭|animal 동물|apple 사과 🍎|grape 포도 🍇|watermelon 수박 🍉|lemon 레몬 🍋|peach 복숭아 🍑|cherry 체리 🍒|pineapple 파인애플 🍍|tomato 토마토 🍅|potato 감자 🥔|carrot 당근 🥕|corn 옥수수 🌽|onion 양파 🧅|mushroom 버섯 🍄|pumpkin 호박 🎃|bread 빵 🍞|cheese 치즈 🧀|butter 버터 🧈|cake 케이크 🍰|cookie 쿠키 🍪|candy 사탕 🍬|chocolate 초콜릿 🍫|honey 꿀 🍯|rice 밥, 쌀 🍚|noodle 국수 🍜|sandwich 샌드위치 🥪|hamburger 햄버거 🍔|water 물 💧|milk 우유 🥛|tea 차 🍵|egg 달걀, 알 🥚|salad 샐러드 🥗|vegetable 채소 🥬|fruit 과일|food 음식|tree 나무 🌳|flower 꽃 🌼|rose 장미 🌹|sun 해 ☀️|moon 달 🌙|star 별 ⭐|sky 하늘|cloud 구름 ☁️|rain 비 🌧️|snow 눈 ❄️|snowflake 눈송이 ❄️|wind 바람 🌬️|storm 폭풍 ⛈️|rainbow 무지개 🌈|sea 바다 🌊|ocean 큰 바다, 대양 🌊|beach 바닷가 🏖️|river 강|lake 호수|desert 사막 🏜️|rock 바위 🪨|sand 모래|fire 불 🔥|ice 얼음 🧊|earth 지구 🌍|space 우주 🌌|rocket 로켓 🚀|astronaut 우주 비행사 🧑‍🚀|robot 로봇 🤖|car 자동차 🚗|train 기차 🚂|truck 트럭 🚚|boat 배 ⛵|ship 큰 배 🚢|airplane 비행기 ✈️|helicopter 헬리콥터 🚁|bicycle 자전거 🚲|bike 자전거 🚲|taxi 택시 🚕|ambulance 구급차 🚑|tractor 트랙터 🚜|ball 공 ⚽|balloon 풍선 🎈|doll 인형 🪆|kite 연 🪁|drum 북 🥁|guitar 기타 🎸|piano 피아노 🎹|book 책 📖|pencil 연필 ✏️|crayon 크레용 🖍️|scissors 가위 ✂️|bag 가방 🎒|clock 시계 🕰️|phone 전화 📱|key 열쇠 🔑|umbrella 우산 ☂️|lamp 등 💡|candle 초 🕯️|gift 선물 🎁|present 선물 🎁|sock 양말 🧦|glove 장갑 🧤|dress 원피스 👗|shirt 셔츠 👕|pants 바지 👖|crown 왕관 👑|king 왕 🤴|princess 공주 👸|prince 왕자 🤴|witch 마녀 🧙‍♀️|broom 빗자루 🧹|wizard 마법사 🧙|magic 마법 🪄|pirate 해적 🏴‍☠️|ghost 유령 👻|monster 괴물 👾|fairy 요정 🧚|elf 꼬마 요정 🧝|santa 산타 🎅|snowball 눈뭉치|baby 아기 👶|mother 엄마 👩|father 아빠 👨|sister 자매|grandma 할머니 👵|grandpa 할아버지 👴|family 가족 👪|boy 남자아이 👦|girl 여자아이 👧|teacher 선생님 🧑‍🏫|doctor 의사 🧑‍⚕️|farmer 농부 🧑‍🌾|firefighter 소방관 🧑‍🚒|chef 요리사 🧑‍🍳|farm 농장 🚜|zoo 동물원|park 공원 🏞️|store 가게 🏪|hospital 병원 🏥|library 도서관 📚|castle 성 🏰|bridge 다리 🌉|bedroom 침실|bathroom 욕실 🛁|door 문 🚪|table 탁자|bath 목욕 🛁|soap 비누 🧼|toothbrush 칫솔 🪥|arm 팔 💪|leg 다리 🦵|foot 발 🦶|finger 손가락 ☝️|hand 손 ✋|tooth 이 🦷|tummy 배(몸)|heart 심장 ❤️|bone 뼈 🦴|brain 뇌 🧠|blood 피 🩸|body 몸|happy 행복한 😊|sad 슬픈 😢|angry 화난 😠|scared 무서워하는 😨|sleepy 졸린 😪|sick 아픈 🤒|surprised 놀란 😲|brave 용감한|kind 친절한|funny 웃긴 😆|hot 뜨거운, 더운 🥵|cold 차가운, 추운 🥶|warm 따뜻한|new 새로운|old 오래된, 늙은|tall 키가 큰|long 긴|short 짧은|heavy 무거운|dark 어두운|bright 밝은|round 둥근|sweet 달콤한|sour 신 |sticky 끈적한|white 하얀색 ⚪|black 검은색 ⚫|brown 갈색 🟤|pink 분홍색 🩷|circle 동그라미 ⭕|square 네모 🟦|triangle 세모 🔺|swim 헤엄치다 🏊|walk 걷다 🚶|run 달리다 🏃|eat 먹다|drink 마시다|cook 요리하다 🧑‍🍳|bake 굽다|draw 그리다|paint 색칠하다 🎨|write 쓰다 ✍️|read 읽다 📖|throw 던지다|catch 잡다|kick 발로 차다|push 밀다|pull 당기다|dig 땅을 파다|hide 숨다 🫣|build 짓다, 만들다|cry 울다 😭|laugh 웃다 😂|smile 미소 짓다 🙂|hug 껴안다 🤗|share 나누다|count 수를 세다|summer 여름 🏖️|winter 겨울 ⛄|night 밤 🌃|birthday 생일 🎂|christmas 크리스마스 🎄|halloween 핼러윈 🎃|party 파티 🎉|fossil 화석|bug 벌레 🐛|nest 둥지 🪺|feather 깃털 🪶|tail 꼬리|claw 날카로운 발톱|shell 껍데기 🐚|beak 부리|seed 씨앗|root 뿌리|soil 흙|air 공기|energy 에너지, 힘 ⚡|electricity 전기 ⚡|magnet 자석 🧲|experiment 실험 🧪|germ 세균 🦠|telescope 망원경 🔭|machine 기계 ⚙️|camouflage 위장, 몸 숨기기|habitat 서식지, 사는 곳|predator 잡아먹는 동물|adventure 모험|treasure 보물 💎|secret 비밀 🤫|dream 꿈 💭|friendship 우정|chess 체스 ♟️|map 지도 🗺️|world 세계 🌐|flag 깃발 🚩|city 도시 🏙️|airport 공항`;
const SKIP = new Set("you say good great in out help find different listen stop hello today high open".split(" ")); // 소개 글에 흔히 나와 익힐 말로 알맞지 않은 말

// 뜻이 여럿이거나 소개말에 흔한 말. 제목에 나올 때만 쓴다.
const WEAK = new Set("hard round new old long short fast run count stick share world animal body head hand sing fly book friend big small light school eat hunt walk food kind halloween surface triangle teacher library".split(" "));

const DICT = new Map();
for (const e of BANK.split("|")) {
  const m = e.trim().match(/^(\S+) (.+?)(?: ([^\s가-힣()]+))?$/);
  if (m) DICT.set(m[1], [m[1], m[2].trim(), m[3] || "", null, "", ""]);
}
for (const v of VIDEOS) for (const r of v.words) // 골라 둔 영상의 단어도 사전에 넣는다(예문까지)
  if (/^[a-z]+$/.test(r[0]) && !SKIP.has(r[0]) && !DICT.has(r[0])) DICT.set(r[0], [r[0], r[1], r[2], null, r[4] || "", r[5] || ""]);
const FORMS = new Map();
for (const w of DICT.keys()) {
  const y = /[^aeiou]y$/.test(w), e = /e$/.test(w), es = /(s|x|z|ch|sh)$/.test(w);
  const f = [w, y ? w.slice(0, -1) + "ies" : w + (es ? "es" : "s"), e ? w.slice(0, -1) + "ing" : w + "ing"];
  if (/[^aeiou][aeiou][bdgmnpt]$/.test(w)) f.push(w + w.slice(-1) + "ing");
  if (/f$/.test(w)) f.push(w.slice(0, -1) + "ves");
  for (const x of f) if (!FORMS.has(x) || x === w) FORMS.set(x, w);
}
for (const [a, b] of [["mice", "mouse"], ["geese", "goose"], ["leaves", "leaf"], ["babies", "baby"], ["children", ""], ["mom", "mother"], ["dad", "father"], ["mommy", "mother"], ["daddy", "father"]]) if (DICT.has(b)) FORMS.set(a, b);

// 채널마다 되풀이해 붙이는 광고 글을 지우고 영상 이야기만 남긴다
function story(v) {
  const lines = String(v.desc).split("\n").map(x => x.trim()), out = [];
  for (const l of lines) {
    if (/standards?:|next generation science|\b(?:LS|ESS|PS|ETS)\d|sources?:$|lyrics? by|credits?:/i.test(l)) break; // 여기부터는 학습 기준이나 만든 사람 이름
    if (/©|all rights reserved|subscribe|follow us|social media/i.test(l)) { if (/©|all rights/i.test(l)) break; continue; }
    if (/https?:\/\/|www\.|^[#@►♥✅👉]/.test(l)) continue;
    out.push(l);
  }
  return out.join("\n");
}
const tokens = s => s.toLowerCase().replace(/#\w+|@\w+/g, " ").match(/[a-z]+/g) || [];
const cleanTitle = t => t.split(/\s*\|\s*|\s[–-]\s|\s+read by\s/)[0].replace(/^['‘"“](.*)['’"”]$/, "$1").replace(/\[[^\]]*\]/g, "").replace(/#\w+|@\w+/g, "").replace(/[\p{Extended_Pictographic}\u200d\ufe0f\u20e3]/gu, "").replace(/([!?])(?=[A-Za-z])/g, "$1 ").replace(/\s+/g, " ").trim();
const badVideo = t => /^\s*ad\s*\||compilation|trailer|#shorts|\blive\b|\+ more|collection|hours?\b|\d+\s*min/i.test(t);

// 한 채널의 영상 묶음 → 앱에 넣을 영상. 같은 채널 소개 글 열 개 가운데 셋 넘게 나오는 말은 채널 소개말로 보고 뺀다.
function choose(list, by, lv, known, likes = [], base = "") {
  const bag = list.map(v => new Set(tokens(story(v)).map(t => FORMS.get(t)).filter(Boolean))), df = {};
  for (const b of bag) for (const w of b) df[w] = (df[w] || 0) + 1;
  const names = new Set(), common = w => list.length >= 8 && df[w] / list.length > 0.3, out = [], hit = v => v.tp.some(t => likes.includes(t));
  list.forEach(v => {
    if (known.has(v.id)) return;
    if (!(v.sec >= FIND.min && v.sec <= FIND.max) || !v.ok || badVideo(v.title)) return;
    const title = tokens(cleanTitle(v.title)).map(t => FORMS.get(t)).filter(w => w && !SKIP.has(w)), n = {};
    for (const t of tokens(story(v))) { const w = FORMS.get(t); if (w && !common(w) && !WEAK.has(w)) n[w] = (n[w] || 0) + 1; }
    for (const w of title) if (!common(w)) n[w] = (n[w] || 0) + 5; // 제목에 나온 말이 먼저
    const seenKo = new Set(), words = [];
    for (const w of Object.keys(n).sort((a, b) => n[b] - n[a])) {
      const r = DICT.get(w); if (seenKo.has(r[1])) continue;
      seenKo.add(r[1]); words.push(r); if (words.length === 8) break;
    }
    const name = cleanTitle(v.title);
    const tp = topicsOf(name, words.map(r => r[0]));
    if (base ? !tp.includes(base) : !tp.length && /\blyrics\b/i.test(v.desc)) tp.push(base || "music");
    if (words.length < FIND.words - (hit({ tp }) ? 1 : 0) || !name || names.has(name)) return; // 좋아하는 영상은 단어가 하나 적어도 넣는다
    names.add(name);
    out.push({ id: v.id, lv, ko: name.slice(0, 70), en: "", by, sec: v.sec, words, tp });
  });
  if (!likes.length) return out.slice(0, FIND.perChannel);
  return [...out.filter(hit).slice(0, FIND.liked), ...out.filter(v => !hit(v)).slice(0, FIND.other)];
}

/* ───────── 유튜브에 물어보기 ─────────
   로그인 열쇠(token)는 저장하지 않는다. 화면을 닫으면 사라진다. */
const CLIENT_ID = window.GOOGLE_CLIENT_ID || "";
let ytToken = ""; // 연결 끊기에 쓴다. 화면을 닫으면 사라진다
const API = "https://www.googleapis.com/youtube/v3/";
let gis = null;
function loadGis() {
  return gis || (gis = new Promise((ok, no) => {
    if (window.google && google.accounts && google.accounts.oauth2) return ok();
    const s = document.createElement("script"); s.src = "https://accounts.google.com/gsi/client"; s.async = true;
    s.onload = ok; s.onerror = () => { gis = null; s.remove(); no(new Error("gis")); };
    document.head.append(s);
  }));
}
// 단추를 누른 그 순간에 불러야 로그인 창이 막히지 않는다
const signIn = () => new Promise((ok, no) => {
  google.accounts.oauth2.initTokenClient({
    client_id: CLIENT_ID, scope: "https://www.googleapis.com/auth/youtube.readonly", prompt: "",
    callback: r => (r.access_token && google.accounts.oauth2.hasGrantedAllScopes(r, "https://www.googleapis.com/auth/youtube.readonly") ? ok(r.access_token) : no(new Error("denied"))),
    error_callback: e => no(new Error(e.type === "popup_failed_to_open" ? "popup" : "denied")),
  }).requestAccessToken();
});
async function ask(token, what, q) {
  const r = await fetch(API + what + "?" + new URLSearchParams(q), { headers: { Authorization: "Bearer " + token } });
  if (r.ok) return r.json();
  let why = ""; try { why = (await r.json()).error.errors[0].reason; } catch (e) {}
  throw new Error(r.status === 401 ? "login" : /quota|rateLimit/i.test(why) ? "quota" : why === "accessNotConfigured" ? "setup" : r.status === 403 ? "denied" : "net");
}
const seconds = t => { const m = /^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(t || ""); return m ? (m[1] || 0) * 86400 + (m[2] || 0) * 3600 + (m[3] || 0) * 60 + +(m[4] || 0) : 0; };
const inKorea = c => { const x = c.regionRestriction; return !x || (x.allowed ? x.allowed.includes("KR") : !(x.blocked || []).includes("KR")); };
async function channelVideos(token, handle, pages) {
  const c = await ask(token, "channels", { part: "contentDetails", forHandle: handle });
  if (!c.items || !c.items.length) return [];
  const list = c.items[0].contentDetails.relatedPlaylists.uploads, out = [];
  let page = "";
  for (let n = 0; n < pages; n++) { // 새 영상부터 50편씩
    const p = await ask(token, "playlistItems", { part: "contentDetails", playlistId: list, maxResults: 50, ...(page && { pageToken: page }) });
    const ids = (p.items || []).map(i => i.contentDetails.videoId);
    if (ids.length) for (const v of (await ask(token, "videos", { part: "snippet,contentDetails,status", id: ids.join(","), maxResults: 50 })).items || [])
      out.push({ id: v.id, title: v.snippet.title, desc: v.snippet.description || "", sec: seconds(v.contentDetails.duration),
        ok: v.status.embeddable && v.status.madeForKids === true && // 유튜브가 아동용으로 정한 영상만
           v.status.privacyStatus === "public" && inKorea(v.contentDetails) && !(v.contentDetails.contentRating || {}).ytRating && (v.snippet.liveBroadcastContent || "none") === "none" });
    page = p.nextPageToken; if (!page) break;
  }
  return out;
}
// 채널 하나가 안 되면 건너뛰고, 모두 안 되면 까닭을 던진다. known: 이미 있는 영상 번호
async function findVideos(token, known, onStep, likes = []) {
  const lists = []; let fail = null, done = 0, stop = false;
  const wait = CHANNELS.map((c, i) => [i, ...c]);
  const work = async () => { // 네 채널씩 함께. 관심사가 있으면 더 깊이(400편까지) 살펴본다
    while (wait.length && !stop) {
      const [i, handle, by, lv, base] = wait.shift(); onStep(done++, CHANNELS.length, by);
      try { lists[i] = choose(await channelVideos(token, handle, likes.length ? 8 : 3), by, lv, known, likes, base); }
      catch (e) { fail = e; if (/login|quota|setup|denied/.test(e.message)) stop = true; }
    }
  };
  await Promise.all([work(), work(), work(), work()]);
  if (!lists.some(l => l && l.length)) throw fail || new Error("none");
  const out = []; // 채널이 번갈아 나오게 섞는다
  for (let i = 0; i < FIND.perChannel; i++) for (const l of lists) if (l && l[i]) out.push(l[i]);
  return { list: out, missed: CHANNELS.filter((c, i) => !lists[i]).map(c => c[1]) }; // missed: 이번에 살펴보지 못한 채널
}
