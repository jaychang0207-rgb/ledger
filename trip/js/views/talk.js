// 翻譯: offline phrase cards by situation (read aloud, shown big, favourites, your own phrases,
// fill-in-the-blank from trip data), the allergy card, conversation mode with tap-to-answer,
// and quick translation through Google Translate with voice input and history.
import { esc } from '../util.js';
import { canSpeak } from '../ui.js';
import { ui } from '../state.js';
import { arr, st, loc, members, readOnly } from '../store.js';

// id, situation, 中文, 日文, romaji, slot (what goes into ___)
const B = [
  ['seat', '餐廳', '我們 4 個人，有位子嗎？', '4人ですが、席は空いていますか？', 'yonin desu ga, seki wa aite imasu ka'],
  ['wait', '餐廳', '要等多久？', 'どのくらい待ちますか？', 'dono kurai machimasu ka'],
  ['menu', '餐廳', '請給我菜單', 'メニューをください', 'menyū o kudasai'],
  ['zhmenu', '餐廳', '有中文菜單嗎？', '中国語のメニューはありますか？', 'chūgokugo no menyū wa arimasu ka'],
  ['this', '餐廳', '我要這個', 'これをください', 'kore o kudasai'],
  ['recommend', '餐廳', '推薦哪一道？', 'おすすめは何ですか？', 'osusume wa nan desu ka'],
  ['water', '餐廳', '請給我水', 'お水をください', 'omizu o kudasai'],
  ['nomore', '餐廳', '這個不要加 ___', '___を抜いてください', '___ o nuite kudasai', 'food'],
  ['bill', '餐廳', '麻煩結帳', 'お会計をお願いします', 'okaikei o onegaishimasu'],
  ['split', '餐廳', '可以分開結帳嗎？', '別々に払えますか？', 'betsubetsu ni haraemasu ka'],
  ['allergy', '過敏', '我對 ___ 過敏', '___アレルギーがあります', '___ arerugī ga arimasu', 'allergen'],
  ['contains', '過敏', '這道菜有 ___ 嗎？', 'この料理に___は入っていますか？', 'kono ryōri ni ___ wa haitte imasu ka', 'allergen'],
  ['cantEat', '過敏', '一點點都不能吃', '少しでも食べられません', 'sukoshi demo taberaremasen'],
  ['price', '購物', '多少錢？', 'おいくらですか？', 'oikura desu ka'],
  ['card', '購物', '可以刷卡嗎？', 'カードは使えますか？', 'kādo wa tsukaemasu ka'],
  ['taxfree', '購物', '可以免稅嗎？', '免税できますか？', 'menzei dekimasu ka'],
  ['size', '購物', '有其他尺寸嗎？', '他のサイズはありますか？', 'hoka no saizu wa arimasu ka'],
  ['bag', '購物', '不用袋子', '袋はいりません', 'fukuro wa irimasen'],
  ['try', '購物', '可以試穿嗎？', '試着してもいいですか？', 'shichaku shite mo ii desu ka'],
  ['stop', '交通', '這班車有停 ___ 嗎？', 'この電車は___に止まりますか？', 'kono densha wa ___ ni tomarimasu ka', 'station'],
  ['platform', '交通', '往 ___ 的車在幾號月台？', '___行きは何番線ですか？', '___ yuki wa nanbansen desu ka', 'station'],
  ['ticket', '交通', '請給我到 ___ 的車票', '___までの切符をください', '___ made no kippu o kudasai', 'station'],
  ['address', '交通', '請到這個地址', 'この住所までお願いします', 'kono jūsho made onegaishimasu'],
  ['taxi', '交通', '請幫我叫計程車', 'タクシーを呼んでください', 'takushī o yonde kudasai'],
  ['way', '問路', '___ 車站要怎麼去？', '___駅はどうやって行けばいいですか？', '___ eki wa dō yatte ikeba ii desu ka', 'station'],
  ['toilet', '問路', '廁所在哪裡？', 'トイレはどこですか？', 'toire wa doko desu ka'],
  ['locker', '問路', '投幣置物櫃在哪裡？', 'コインロッカーはどこですか？', 'koin rokkā wa doko desu ka'],
  ['photo', '問路', '可以幫我們拍照嗎？', '写真を撮ってもらえますか？', 'shashin o totte moraemasu ka'],
  ['luggage', '飯店', '可以寄放行李嗎？', '荷物を預かってもらえますか？', 'nimotsu o azukatte moraemasu ka'],
  ['checkin', '飯店', '我要辦理入住', 'チェックインをお願いします', 'chekkuin o onegaishimasu'],
  ['wifi', '飯店', 'Wi-Fi 密碼是什麼？', 'Wi-Fiのパスワードは何ですか？', 'waifai no pasuwādo wa nan desu ka'],
  ['towel', '飯店', '可以多給我毛巾嗎？', 'タオルをもう少しいただけますか？', 'taoru o mō sukoshi itadakemasu ka'],
  ['ambulance', '緊急', '請叫救護車', '救急車を呼んでください', 'kyūkyūsha o yonde kudasai'],
  ['lost', '緊急', '我們迷路了', '道に迷いました', 'michi ni mayoimashita'],
  ['help', '緊急', '請幫幫我', '助けてください', 'tasukete kudasai'],
  ['hospital', '緊急', '我想去醫院', '病院に行きたいです', 'byōin ni ikitai desu'],
  ['pharmacy', '緊急', '附近有藥局嗎？', '近くに薬局はありますか？', 'chikaku ni yakkyoku wa arimasu ka'],
  ['lostItem', '緊急', '我的東西不見了', '落とし物をしました', 'otoshimono o shimashita'],
  ['police', '緊急', '請叫警察', '警察を呼んでください', 'keisatsu o yonde kudasai'],
  ['separated', '緊急', '我和家人走散了', '家族とはぐれました', 'kazoku to hagure mashita'],
  ['phone', '緊急', '可以借我打個電話嗎？', '電話を貸していただけますか？', 'denwa o kashite itadakemasu ka'],
];
export const BUILTIN = B.map(([id, cat, zh, ja, ro, slot]) => ({ id, cat, zh, ja, ro, slot }));
export const SITUATIONS = ['餐廳', '過敏', '購物', '交通', '問路', '飯店', '緊急'];
/** Built-in phrases followed by the family's own (collection "phrases"). */
export const allPhrases = () => [...BUILTIN, ...arr('phrases').map((p) => ({ ...p, own: true }))];
export const phrase = (id) => allPhrases().find((p) => p.id === id) || null;
const favs = () => loc.prefs.fav || [];

// Words to put into ___ : [中文, 日文]
export const ALLERGENS = [['蝦', 'えび'], ['螃蟹', 'かに'], ['蟹', 'かに'], ['花生', '落花生'], ['蛋', '卵'], ['雞蛋', '卵'], ['牛奶', '乳製品'], ['乳製品', '乳製品'], ['小麥', '小麦'], ['蕎麥', 'そば'], ['大豆', '大豆'], ['堅果', 'ナッツ類'], ['核桃', 'くるみ'], ['杏仁', 'アーモンド'], ['芝麻', 'ごま'], ['魚', '魚'], ['鮭魚', 'さけ'], ['鯖魚', 'さば'], ['魷魚', 'いか'], ['貝類', '貝類'], ['牡蠣', 'かき'], ['海鮮', '魚介類'], ['豬肉', '豚肉'], ['牛肉', '牛肉'], ['雞肉', '鶏肉'], ['奇異果', 'キウイ'], ['香蕉', 'バナナ'], ['桃子', 'もも'], ['蘋果', 'りんご'], ['酒精', 'アルコール']];
const FOODS = [['蔥', 'ねぎ'], ['香菜', 'パクチー'], ['芥末', 'わさび'], ['洋蔥', 'たまねぎ'], ['大蒜', 'にんにく'], ['辣椒', '唐辛子'], ['冰塊', '氷'], ['美乃滋', 'マヨネーズ'], ['生的', '生もの'], ['酒', 'お酒']];
const toJa = (w) => (ALLERGENS.find(([z]) => z === w) || FOODS.find(([z]) => z === w) || [w, w])[1];
/** A member's allergies as words: "蝦、花生" → ['蝦', '花生']. */
const words = (s) => String(s || '').split(/[、,，/／\s]+|和|跟/).map((x) => x.trim()).filter(Boolean);

function suggestions(slot) {
  if (slot === 'allergen') {
    const mine = [...new Set(members().flatMap((m) => words(m.allergies)))];
    return [...mine.map((w) => [w, toJa(w)]), ...ALLERGENS.filter(([z]) => !mine.includes(z) && z !== '蟹' && z !== '雞蛋')];
  }
  if (slot === 'food') return FOODS;
  if (slot === 'station') {
    const seen = new Map();
    arr('cards').filter((c) => c.sec === 'train').forEach((c) => [[c.fromStation, c.fromJa], [c.toStation, c.toJa]].forEach(([z, j]) => { if (z && j) seen.set(z, j.replace(/駅$/, '')); }));
    return [...seen.entries()];
  }
  return [];
}

/** Sheet to fill the ___ in a phrase, then show it big. */
export function fillSheet(p) {
  const sug = suggestions(p.slot);
  return `<div class="sh-head"><div><span class="tag">${esc(p.cat)}</span><h3>${esc(p.zh)}</h3><p class="ja" lang="ja">${esc(p.ja)}</p></div></div>
  <p class="note" style="margin:0">選一個填進「___」：</p>
  <div class="chips fillchips">${sug.map(([z, j]) => `<button type="button" class="chip" data-fill="${esc(p.id)}" data-fz="${esc(z)}" data-fj="${esc(j)}">${esc(z)}${j !== z ? `<small lang="ja">${esc(j)}</small>` : ''}</button>`).join('') || '<span class="note">（沒有建議，請自己輸入）</span>'}</div>
  <form id="fillForm" class="pass" data-pid="${esc(p.id)}"><label>或自己輸入日文（可用漢字）<input id="fillIn" autocomplete="off" placeholder="例：${p.slot === 'station' ? '京都' : 'えび'}" lang="ja"></label><button class="btn pri" type="submit">給對方看</button></form>
  <div class="acts"><button class="btn" type="button" data-show="${esc(p.id)}">不填，直接給對方看</button><button class="btn pri" type="button" data-sheetclose>關閉</button></div>`;
}
/** Lines for the big "show it to them" card, with ___ filled in when given. */
export function bigLines(p, fz = '', fj = '') {
  const fill = (s, v) => (v ? s.replace(/_{2,}/g, v) : s);
  return { lines: [{ t: fill(p.ja, fj), cls: 'ja huge' }, ...(fj ? [] : [{ t: p.ro || '', cls: 'ro' }]), { t: fill(p.zh, fz), cls: 'zh' }], say: fill(p.ja, fj) };
}

/** 過敏卡 for each member with allergies (Japanese, ready to show). */
export function allergyCards() {
  return members().filter((m) => words(m.allergies).length).map((m) => {
    const ws = words(m.allergies); const ja = ws.map(toJa);
    return { m, zh: `${m.name}對 ${ws.join('、')} 過敏，一點點都不能吃。這道菜裡有嗎？`, ja: `【食物アレルギー】\n${m.romanName ? m.romanName + 'は' : '私は'}${ja.join('・')}のアレルギーがあります。\n少しでも食べられません。\nこの料理に入っていますか？` };
  });
}

// ---------- conversation mode: answers the other person can tap ----------
export const ANSWERS = [['はい', '是／好'], ['いいえ', '不是／不要'], ['あります', '有'], ['ありません', '沒有'], ['大丈夫です', '沒問題'], ['できません', '不行'], ['少々お待ちください', '請稍等一下'], ['わかりません', '不知道'], ['こちらです', '在這邊（看對方指的方向）'], ['満席です', '客滿了'], ['現金のみです', '只收現金'], ['もう一度お願いします', '請再說一次']];

// ---------- page ----------
export function renderTalk() {
  const ro = readOnly(); const fv = favs(); const all = allPhrases();
  const cats = [...(fv.length ? ['★ 收藏'] : []), '全部', ...SITUATIONS, ...(arr('phrases').length ? ['自訂'] : [])];
  if (!cats.includes(ui.talkCat)) ui.talkCat = '全部';
  const cat = ui.talkCat;
  const list = all.filter((p) => cat === '全部' || (cat === '★ 收藏' ? fv.includes(p.id) : cat === '自訂' ? p.own : p.cat === cat));
  const seg = `<div class="seg">${cats.map((c) => `<button type="button" data-talk="${c}" class="${c === cat ? 'on' : ''}">${c}</button>`).join('')}</div>`;
  const ac = allergyCards();
  const allergy = (cat === '過敏' || cat === '全部') ? (ac.length ? `<div class="win acard"><b class="px">過敏卡</b><p class="note" style="margin:4px 0 8px">根據家人資料自動產生，吃飯前拿給店員看。</p><div class="row">${ac.map((a) => `<button class="btn ${cat === '過敏' ? 'pri' : ''} sm" type="button" data-acard="${esc(a.m.id)}">${esc(a.m.name)}的過敏卡</button>`).join('')}</div></div>` : (cat === '過敏' ? '<div class="win acard"><p style="margin:0">在「更多 → 隊伍成員」填上過敏原，這裡會自動產生日文過敏卡。</p></div>' : '')) : '';
  const card = (p) => `<li class="win phrase ${p.slot ? 'slot' : ''}"><div class="ph-top"><span class="zh">${esc(p.zh)}</span><button type="button" class="star ${fv.includes(p.id) ? 'on' : ''}" data-fav="${esc(p.id)}" aria-pressed="${fv.includes(p.id)}" aria-label="收藏：${esc(p.zh)}">${fv.includes(p.id) ? '★' : '☆'}</button></div><span class="jp" lang="ja">${esc(p.ja)}</span>${p.ro ? `<span class="ro">${esc(p.ro)}</span>` : ''}<div class="row">${canSpeak() ? `<button class="btn sm" type="button" data-say="${esc(p.id)}">唸出來</button>` : ''}${/_{2,}/.test(p.ja) ? `<button class="btn sm pri" type="button" data-fillsheet="${esc(p.id)}">填空・給對方看</button>` : `<button class="btn sm pri" type="button" data-show="${esc(p.id)}">給對方看</button>`}<button class="btn sm" type="button" data-convo="${esc(p.id)}">對話</button>${p.own && !ro ? `<button class="btn sm" type="button" data-editphrase="${esc(p.id)}">編輯</button>` : ''}</div></li>`;
  const tools = `<div class="row tools"><button class="btn pri" type="button" data-convo="">對話模式</button><a class="btn" href="https://translate.google.com/?sl=ja&tl=zh-TW&op=images" target="_blank" rel="noopener">相機翻譯</a>${ro ? '' : '<button class="btn" type="button" data-newphrase>＋ 自己加一句</button>'}</div>`;
  const hist = (loc.trHist || []).slice(0, ui.trAll ? 50 : 5);
  const sr = !!(window.SpeechRecognition || window.webkitSpeechRecognition);
  const tr = `<h3>即時翻譯 <small>需要網路，用 Google 翻譯打開</small></h3><form class="win trbox" id="trForm"><label for="trText">輸入中文或日文${sr ? '，也可以按麥克風用說的' : ''}</label><textarea id="trText" rows="2" placeholder="例：請問這附近有藥局嗎？"></textarea>${sr ? '<div class="row mic"><button class="btn sm" type="button" data-mic="zh-TW">🎤 說中文</button><button class="btn sm" type="button" data-mic="ja-JP">🎤 日本人說</button></div>' : ''}<div class="row"><button class="btn pri" type="submit">中文 → 日文</button><button class="btn" type="button" id="trJa">日文 → 中文</button></div></form>
  ${hist.length ? `<h3>翻譯紀錄 <small>最近 ${(loc.trHist || []).length} 筆，只存在這支手機</small></h3><ul class="win places tlog">${hist.map((h, i) => `<li><div><b>${esc(h.t)}</b><span class="pl">${h.dir === 'ja' ? '日 → 中' : '中 → 日'}</span></div><div class="row"><button class="btn sm" type="button" data-retr="${i}">再翻一次</button>${ro ? '' : `<button class="btn sm" type="button" data-savetr="${i}">存成常用語</button>`}</div></li>`).join('')}</ul>${(loc.trHist || []).length > 5 && !ui.trAll ? '<button class="btn add" type="button" data-trall>看全部紀錄</button>' : ''}` : ''}`;
  document.getElementById('v-talk').innerHTML = `<h2>咒語書<small>常用日語，沒網路也能用</small></h2>` + tools + seg + allergy + `<ul class="phrases">${list.map(card).join('') || '<li class="empty">這一類還沒有句子</li>'}</ul>` + tr;
}

/** Conversation mode: the top half faces the other person (upside down), the bottom half faces us. */
export function convoHtml(p, answer) {
  const sug = allPhrases().filter((x) => !/_{2,}/.test(x.ja));
  return `<div class="them" lang="ja"><p class="cv-ja">${esc(p ? p.ja : 'こんにちは。日本語が少ししか話せません。')}</p><p class="cv-hint">答えをタップしてください</p><div class="cv-ans">${ANSWERS.map(([j], i) => `<button type="button" data-ans="${i}">${esc(j)}</button>`).join('')}</div><label class="cv-num">数字・時間などはここに入力<input id="cvNum" inputmode="text" autocomplete="off"></label></div>
  <div class="us"><p class="cv-zh">${esc(p ? p.zh : '你好，我只會說一點點日文。')}</p><div class="cv-reply" aria-live="polite">${answer ? `對方回答：<b>${esc(answer)}</b>` : '<span class="note">對方點選的回答會出現在這裡</span>'}</div>
  <div class="row"><select id="cvPick" aria-label="換一句">${sug.map((x) => `<option value="${esc(x.id)}" ${p && x.id === p.id ? 'selected' : ''}>${esc(x.cat)}｜${esc(x.zh)}</option>`).join('')}</select></div>
  <div class="row">${canSpeak() ? '<button class="btn sm" type="button" id="cvSay">唸出來</button>' : ''}<button class="btn pri sm" type="button" id="cvClose">關閉</button></div></div>`;
}
