"use strict";
/* ───────── 관심사 ─────────
   제목에 하나라도 나오거나, 소개 글과 단어에 둘 넘게 나오면 그 관심사의 영상으로 본다. */
const TOPICS = {
  animal: ["동물", "🐶", "animal animals pet pets dog dogs puppy cat cats kitten rabbit bunny bear bears lion tiger elephant giraffe zebra monkey panda koala kangaroo horse horses cow pig pigs sheep goat hen chicken duck ducks farm zoo bird birds owl penguin penguins frog snake turtle fox wolf hamster cheetah eagle otter otters badger rooster goose geese puppies bunnies wolves safari wildlife butterfly caterpillar insect insects bug bugs spider bee bees ant ants"],
  dino: ["공룡", "🦖", "dinosaur dinosaurs dino dinos rex triceratops stegosaurus fossil fossils velociraptor pterodactyl prehistoric jurassic brachiosaurus raptor"],
  ride: ["자동차와 기차", "🚗", "car cars bus train trains truck trucks tractor tractors excavator garbage fire-truck firetruck police ambulance airplane airplanes plane helicopter boat boats ship bike bicycle vehicle vehicles monster-truck digger crane race wheels taxi"],
  space: ["우주", "🚀", "space planet planets moon rocket rockets astronaut astronauts sun star stars mars earth jupiter saturn solar galaxy telescope alien aliens"],
  sea: ["바다", "🐳", "sea ocean shark sharks whale whales dolphin dolphins fish octopus crab beach mermaid submarine underwater jellyfish seahorse squid coral seal"],
  princess: ["공주와 요정", "👸", "princess princesses prince fairy fairies queen castle unicorn unicorns crown mermaid ballet ballerina magic magical"],
  food: ["음식과 요리", "🍕", "food foods fruit fruits vegetable vegetables cook cooking bake baking pizza cake cookie cookies ice-cream apple apples banana bananas pancake sandwich lunch breakfast dinner chocolate candy snack restaurant kitchen soup donut noodle noodles"],
  music: ["노래와 춤", "🎵", "song songs dance dancing sing singing music musical drum drums guitar piano instrument instruments rhymes rhyme orchestra lullaby lullabies"],
  sport: ["운동", "⚽", "sport sports ball soccer football baseball basketball hockey swim swimming run running jump jumping yoga exercise workout skate skating tennis gym olympics race"],
  science: ["실험과 로봇", "🔬", "science experiment experiments robot robots volcano volcanoes magnet magnets electricity energy machine machines invent invention inventions engineer engineering chemistry slime germs dna"],
  art: ["그리기와 만들기", "🎨", "draw drawing paint painting color colors craft crafts origami art artist make lego clay sketch build building"],
  home: ["우리 집과 하루", "🏡", "family mommy daddy mom dad mother father brother sister grandma grandpa house home bedroom school morning bedtime pajamas shoes clothes weather rain rainy snow snowy sunny friend friends birthday"],
  brave: ["모험과 괴물", "👻", "adventure adventures monster monsters ghost ghosts pirate pirates treasure witch witches dragon dragons hero heroes superhero halloween broom haunted zombie knight giant explore explorer"],
};
const TOPIC_OF = new Map();
for (const [id, t] of Object.entries(TOPICS)) for (const w of t[2].split(" ")) TOPIC_OF.set(w, [...(TOPIC_OF.get(w) || []), id]);
const topicWords = s => { const t = String(s).toLowerCase().replace(/ice cream/g, "ice-cream").replace(/fire truck/g, "firetruck").replace(/monster truck/g, "monster-truck"); return new Set(t.match(/[a-z]+(?:-[a-z]+)*/g) || []); };
const topicIds = w => TOPIC_OF.get(w) || TOPIC_OF.get(w.replace(/s$/, "")) || TOPIC_OF.get(w.replace(/es$/, "")) || []; // goats 는 goat 로
// title에 나온 말은 세게, body에 나온 말은 둘이 모여야 친다
function topicsOf(title, body) {
  const n = {};
  for (const w of topicWords(title)) for (const id of topicIds(w)) n[id] = (n[id] || 0) + 2;
  for (const w of body) for (const id of topicIds(w)) n[id] = (n[id] || 0) + 1;
  return Object.keys(n).filter(id => n[id] >= 2);
}
const topicName = id => TOPICS[id][0];
