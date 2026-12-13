// 翻譯 (first version): offline phrase cards by situation, read aloud in Japanese, shown big to the other person.
import { esc } from '../util.js';
import { canSpeak } from '../ui.js';
import { ui } from '../state.js';

// [category, 中文, 日文, romaji]
export const PHRASES = [
  ['餐廳', '我們 4 個人，有位子嗎？', '4人ですが、席は空いていますか？', 'yonin desu ga, seki wa aite imasu ka'],
  ['餐廳', '請給我菜單', 'メニューをください', 'menyū o kudasai'],
  ['餐廳', '有中文菜單嗎？', '中国語のメニューはありますか？', 'chūgokugo no menyū wa arimasu ka'],
  ['餐廳', '我要這個', 'これをください', 'kore o kudasai'],
  ['餐廳', '麻煩結帳', 'お会計をお願いします', 'okaikei o onegaishimasu'],
  ['餐廳', '這個不要加 ___', '___を抜いてください', '___ o nuite kudasai'],
  ['過敏', '我對 ___ 過敏', '___アレルギーがあります', '___ arerugī ga arimasu'],
  ['過敏', '這道菜有 ___ 嗎？', 'この料理に___は入っていますか？', 'kono ryōri ni ___ wa haitte imasu ka'],
  ['購物', '多少錢？', 'おいくらですか？', 'oikura desu ka'],
  ['購物', '可以刷卡嗎？', 'カードは使えますか？', 'kādo wa tsukaemasu ka'],
  ['購物', '可以免稅嗎？', '免税できますか？', 'menzei dekimasu ka'],
  ['購物', '有其他尺寸嗎？', '他のサイズはありますか？', 'hoka no saizu wa arimasu ka'],
  ['交通', '這班車有停 ___ 嗎？', 'この電車は___に止まりますか？', 'kono densha wa ___ ni tomarimasu ka'],
  ['交通', '請到這個地址', 'この住所までお願いします', 'kono jūsho made onegaishimasu'],
  ['問路', '___ 車站要怎麼去？', '___駅はどうやって行けばいいですか？', '___ eki wa dō yatte ikeba ii desu ka'],
  ['問路', '廁所在哪裡？', 'トイレはどこですか？', 'toire wa doko desu ka'],
  ['問路', '可以幫我們拍照嗎？', '写真を撮ってもらえますか？', 'shashin o totte moraemasu ka'],
  ['飯店', '可以寄放行李嗎？', '荷物を預かってもらえますか？', 'nimotsu o azukatte moraemasu ka'],
  ['飯店', '我要辦理入住', 'チェックインをお願いします', 'chekkuin o onegaishimasu'],
  ['緊急', '請叫救護車', '救急車を呼んでください', 'kyūkyūsha o yonde kudasai'],
  ['緊急', '我們迷路了', '道に迷いました', 'michi ni mayoimashita'],
  ['緊急', '請幫幫我', '助けてください', 'tasukete kudasai'],
  ['緊急', '我想去醫院', '病院に行きたいです', 'byōin ni ikitai desu'],
];
const CATS = ['全部', ...new Set(PHRASES.map((p) => p[0]))];

export function renderTalk() {
  const cat = ui.talkCat; const list = PHRASES.map((p, i) => [...p, i]).filter((p) => cat === '全部' || p[0] === cat);
  const seg = `<div class="seg">${CATS.map((c) => `<button type="button" data-talk="${c}" class="${c === cat ? 'on' : ''}">${c}</button>`).join('')}</div>`;
  const cards = list.map(([c, zh, ja, ro, i]) => `<li class="win phrase"><span class="zh">${esc(zh)}</span><span class="jp" lang="ja">${esc(ja)}</span><span class="ro">${esc(ro)}</span><div class="row">${canSpeak() ? `<button class="btn sm" type="button" data-say="${i}">唸出來</button>` : ''}<button class="btn sm pri" type="button" data-show="${i}">給對方看</button><button class="btn sm" type="button" data-copy="${i}">複製</button></div></li>`).join('');
  const tr = `<h3>即時翻譯 <small>需要網路</small></h3><form class="win trbox" id="trForm"><label for="trText">輸入中文（或日文），用 Google 翻譯打開</label><textarea id="trText" rows="2" placeholder="例：請問這附近有藥局嗎？"></textarea><div class="row"><button class="btn pri" type="submit">中文 → 日文</button><button class="btn" type="button" id="trJa">日文 → 中文</button></div></form>`;
  document.getElementById('v-talk').innerHTML = `<h2>咒語書<small>常用日語，沒網路也能用；「___」的地方請自己替換</small></h2>` + seg + `<ul class="phrases">${cards}</ul>` + tr;
}
