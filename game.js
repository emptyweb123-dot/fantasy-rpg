import { heroSkills, createBattleUnit } from './combat-rules.mjs?v=10';
import { playCampaignBattle } from './campaign-battle.mjs?v=16';

const heroesButton = document.querySelector('#heroes-button');
const heroes = document.querySelector('#heroes');
const profile = document.querySelector('#hero-profile');
const portrait = document.querySelector('#hero-portrait');
const title = document.querySelector('#hero-title');
const description = document.querySelector('#hero-description');
const backButton = document.querySelector('#hero-back');
const progress = document.querySelector('#hero-progress');
const upgrade = document.querySelector('#hero-upgrade');
const totals = profile.querySelectorAll('.hero-total');
const caps = [100, 500, 1000];
const ranks = ['Обычный', 'Редкий', 'Эпический', 'Мифический'];
const numberFormat = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0, useGrouping: false });
const rebirthCosts = [1, 1000, 10000];
const upgradeCost = document.querySelector('#hero-upgrade-cost');
const skills = document.querySelector('#hero-skills');
const skillsButton = document.querySelector('#skills-button');
const skillsTitle = document.querySelector('#skills-title');
const skillsBack = document.querySelector('#skills-back');
const screenArea = document.querySelector('main');
const equipment = document.querySelector('#hero-equipment');
const equipmentButton = document.querySelector('#equipment-button');
const equipmentBack = document.querySelector('#equipment-back');
const equipmentTitle = document.querySelector('#equipment-title');
const equipmentPortrait = document.querySelector('#equipment-portrait');
const equipmentHeroName = document.querySelector('#equipment-hero-name');
const equipmentInventory = document.querySelector('#equipment-inventory');
const campaign = document.querySelector('#campaign');
const campaignButton = document.querySelector('#campaign-button');
const campaignTitle = document.querySelector('#campaign-title');
const battleScreen = document.querySelector('#campaign-battle');
const battleTitle = document.querySelector('#battle-title');
const battleDeck = document.querySelector('#battle-deck');
const battleStart = document.querySelector('#campaign-start');
const battleSetupNote = document.querySelector('#battle-setup-note');
const battleRetry = document.querySelector('#battle-retry');
let battleController;
const campaignMonsterSkill = { chance: 70, attackPercent: 110, type: 'physical', targets: Infinity, ignoresTaunt: true };
const goldBalance = document.querySelector('.currency.gold dd');
const playerProgressKey = 'player-progression-v1';
let playerProgress = { gold: '0', souls: 10, heroes: {} };
let progressIsVolatile = false;

function readPlayerProgress() {
  if (progressIsVolatile) return playerProgress;
  try {
    const saved = JSON.parse(localStorage.getItem(playerProgressKey));
    if (saved && /^\d+$/.test(saved.gold) && Number.isSafeInteger(saved.souls) &&
        saved.souls >= 0 && saved.heroes && typeof saved.heroes === 'object') return saved;
    const legacyGold = localStorage.getItem('campaign-gold');
    return { gold: /^\d+$/.test(legacyGold) ? legacyGold : '0', souls: 10, heroes: {} };
  } catch {
    return playerProgress;
  }
}

function renderGold() {
  const balance = numberFormat.format(BigInt(playerProgress.gold));
  goldBalance.textContent = balance;
  goldBalance.title = balance;
}

function savePlayerProgress(next) {
  try {
    localStorage.setItem(playerProgressKey, JSON.stringify(next));
  } catch {
    // Keep progress available in this tab when storage is unavailable.
    progressIsVolatile = true;
  }
  playerProgress = next;
  renderGold();
}

function awardCampaignLoot(amount) {
  const current = readPlayerProgress();
  const chests = { ...current.chests };
  const drops = [];
  for (const chest of chestCatalog) {
    if (chest.chance && Math.random() < chest.chance) {
      chests[chest.id] = chestCount(current, chest) + 1;
      drops.push(chest.name);
    }
  }
  savePlayerProgress({ ...current, chests, gold: String(BigInt(current.gold) + BigInt(amount)) });
  return '+' + numberFormat.format(amount) + ' золота' + (drops.length ? ' · ' + drops.join(', ') : '');
}

playerProgress = readPlayerProgress();
renderGold();
window.addEventListener('storage', event => {
  if (event.key === playerProgressKey || event.key === 'campaign-gold' || event.key === null) {
    playerProgress = readPlayerProgress();
    renderGold();
    if (activeCard && !profile.hidden) renderProgress(activeCard, readProgress(activeCard.dataset.hero));
    if (!inventory.hidden) renderResourceInventory();
    if (!forgeUpgrade.hidden) renderForge();
  }
});

const campaignLevel = document.querySelector('#campaign-level');
const campaignEnemies = document.querySelector('#campaign-enemies');
const campaignLevels = [
  { title: 'Туманные болота', name: 'Топевик', portrait: 'assets/topevik.webp', skill: 'Болотный удар' },
  { title: 'Каменный разлом', name: 'Скалоед', portrait: 'assets/campaign/crag-eater.webp', skill: 'Каменный обвал' },
  { title: 'Затонувшие руины', name: 'Сумрачный Дозорный', portrait: 'assets/campaign/dusk-warden.webp', skill: 'Крик из руин' },
  { title: 'Пепельные врата', name: 'Углеклык', portrait: 'assets/campaign/emberfang.webp', skill: 'Пепельный рёв' },
  { title: 'Логово белой паутины', name: 'Костяная Пряха', portrait: 'assets/campaign/bone-weaver.webp', skill: 'Размах хитина' },
  { title: 'Ледяной перевал', name: 'Морозорог', portrait: 'assets/campaign/frost-stag.webp', skill: 'Ледяной вихрь' },
  { title: 'Чаща древних корней', name: 'Мохопанцирь', portrait: 'assets/campaign/moss-shell.webp', skill: 'Сотрясение корней' },
  { title: 'Медные дюны', name: 'Медножало', portrait: 'assets/campaign/brass-sting.webp', skill: 'Песчаная буря' },
  { title: 'Безмолвная впадина', name: 'Мракоплав', portrait: 'assets/campaign/deep-lure.webp', skill: 'Удар из глубин' },
  { title: 'Трон вечной ночи', name: 'Владыка Тени', portrait: 'assets/campaign/shadow-king.webp', skill: 'Крылья ночи', guardCount: 4 },
  { title: 'Грозовой карниз', name: 'Громокрыл', portrait: 'assets/campaign/storm-gryphon.webp', skill: 'Грозовой взмах' },
  { title: 'Багряный лабиринт', name: 'Багровый Минотавр', portrait: 'assets/campaign/crimson-minotaur.webp', skill: 'Таран лабиринта' },
  { title: 'Аметистовый грот', name: 'Кристальный Колосс', portrait: 'assets/campaign/crystal-colossus.webp', skill: 'Осколочный удар' },
  { title: 'Роща мёртвых огней', name: 'Пепельный Олень', portrait: 'assets/campaign/ashen-elk.webp', skill: 'Призрачное пламя' },
  { title: 'Затонувший пролив', name: 'Морской Змей', portrait: 'assets/campaign/sea-serpent.webp', skill: 'Удар прилива' },
  { title: 'Храм палящего солнца', name: 'Пожиратель Солнца', portrait: 'assets/campaign/sun-devourer.webp', skill: 'Солнечная вспышка' },
  { title: 'Покинутая домна', name: 'Железный Исполин', portrait: 'assets/campaign/iron-giant.webp', skill: 'Грохот наковальни' },
  { title: 'Пески безмолвия', name: 'Алебастровая Сфинкс', portrait: 'assets/campaign/alabaster-sphinx.webp', skill: 'Рёв пустыни' },
  { title: 'Лунный ледник', name: 'Ледяная Гидра', portrait: 'assets/campaign/ice-hydra.webp', skill: 'Морозное дыхание' },
  { title: 'Врата затмения', name: 'Титан Пустоты', portrait: 'assets/campaign/void-titan.webp', skill: 'Удар затмения', guardCount: 4 },
  { title: 'Мшистая чаща', name: 'Рогатый Медведь', portrait: 'assets/campaign/moss-bear.webp', skill: 'Ярость чащи' },
  { title: 'Базальтовые башни', name: 'Базальтовая Горгулья', portrait: 'assets/campaign/basalt-gargoyle.webp', skill: 'Камнепад' },
  { title: 'Склеп инея', name: 'Рыцарь Инея', portrait: 'assets/campaign/frost-knight.webp', skill: 'Клинок инея' },
  { title: 'Тростниковый омут', name: 'Королева Богомолов', portrait: 'assets/campaign/mantis-queen.webp', skill: 'Взмах жвал' },
  { title: 'Лавовые тоннели', name: 'Огненная Саламандра', portrait: 'assets/campaign/fire-salamander.webp', skill: 'Лавовый выброс' },
  { title: 'Звёздная расщелина', name: 'Астральный Ворон', portrait: 'assets/campaign/astral-raven.webp', skill: 'Звёздный шквал' },
  { title: 'Громовые сугробы', name: 'Северный Мамонт', portrait: 'assets/campaign/northern-mammoth.webp', skill: 'Снежный таран' },
  { title: 'Рубиновое святилище', name: 'Паучья Жрица', portrait: 'assets/campaign/spider-priestess.webp', skill: 'Рубиновые нити' },
  { title: 'Нефритовое подземелье', name: 'Нефритовый Страж', portrait: 'assets/campaign/jade-guardian.webp', skill: 'Водоворот' },
  { title: 'Гробница чёрного солнца', name: 'Драколич Чёрного Солнца', portrait: 'assets/campaign/eclipse-dracolich.webp', skill: 'Дыхание мёртвого солнца', guardCount: 4 },
  { title: 'Хребет гремящих скал', name: 'Грозобаран', portrait: 'assets/campaign/thunder-ram.webp', skill: 'Грозовой таран' },
  { title: 'Багровые утёсы', name: 'Бронекрылый Гриф', portrait: 'assets/campaign/crimson-vulture.webp', skill: 'Удар багровых крыльев' },
  { title: 'Пещеры спор', name: 'Король Грибницы', portrait: 'assets/campaign/fungus-king.webp', skill: 'Облако спор' },
  { title: 'Алый риф', name: 'Коралловый Ужас', portrait: 'assets/campaign/coral-horror.webp', skill: 'Коралловый шквал' },
  { title: 'Чёрные барханы', name: 'Обсидиановый Шакал', portrait: 'assets/campaign/obsidian-jackal.webp', skill: 'Рывок по песку' },
  { title: 'Подземные ходы', name: 'Пещерная Сколопендра', portrait: 'assets/campaign/cave-centipede.webp', skill: 'Зубчатая волна' },
  { title: 'Долина синих теней', name: 'Призрачная Химера', portrait: 'assets/campaign/spectral-chimera.webp', skill: 'Рёв трёх голов' },
  { title: 'Ледяная пристань', name: 'Морозный Клыкач', portrait: 'assets/campaign/frost-walrus.webp', skill: 'Ледяной пролом' },
  { title: 'Латунная обсерватория', name: 'Латунный Филин', portrait: 'assets/campaign/brass-owl.webp', skill: 'Латунные перья' },
  { title: 'Трон расколотой короны', name: 'Аметистовый Владыка', portrait: 'assets/campaign/amethyst-monarch.webp', skill: 'Гнев расколотой короны', guardCount: 4 },
  { title: 'Медные пастбища', name: 'Громовой Бык', portrait: 'assets/campaign/copper-bull.webp', skill: 'Грохот копыт' },
  { title: 'Соляной грот', name: 'Кристальный Краб', portrait: 'assets/campaign/salt-crab.webp', skill: 'Раскол соли' },
  { title: 'Башня мёртвых перьев', name: 'Ворон-Некромант', portrait: 'assets/campaign/raven-necromancer.webp', skill: 'Воронья буря' },
  { title: 'Кварцевый каньон', name: 'Кварцевый Носорог', portrait: 'assets/campaign/quartz-rhino.webp', skill: 'Кварцевый таран' },
  { title: 'Храм под водой', name: 'Утонувший Рыцарь', portrait: 'assets/campaign/drowned-knight.webp', skill: 'Удар прилива' },
  { title: 'Разлом молний', name: 'Грозовая Виверна', portrait: 'assets/campaign/storm-wyvern.webp', skill: 'Цепная молния' },
  { title: 'Кузня железных паутин', name: 'Железная Вдова', portrait: 'assets/campaign/iron-widow.webp', skill: 'Осколки паутины' },
  { title: 'Белые ущелья', name: 'Белый Саблезуб', portrait: 'assets/campaign/white-sabertooth.webp', skill: 'Морозный прыжок' },
  { title: 'Пучина блуждающих огней', name: 'Ведьма-Угорь', portrait: 'assets/campaign/eel-witch.webp', skill: 'Пляска огней' },
  { title: 'Изумрудный престол', name: 'Коронованная Кобра', portrait: 'assets/campaign/emerald-cobra.webp', skill: 'Ядовитый вихрь', guardCount: 4 },
  { title: 'Безлунные поля', name: 'Бронзовое Пугало', portrait: 'assets/campaign/bronze-scarecrow.webp', skill: 'Зов пустого поля' },
  { title: 'Панцирные сады', name: 'Изумрудный Жук', portrait: 'assets/campaign/emerald-beetle.webp', skill: 'Взмах панцирных крыльев' },
  { title: 'Пепельный кратер', name: 'Обсидиановый Феникс', portrait: 'assets/campaign/obsidian-phoenix.webp', skill: 'Крылья чёрного пламени' },
  { title: 'Башни слоновой кости', name: 'Костяной Осадник', portrait: 'assets/campaign/ivory-siege-demon.webp', skill: 'Пролом бастиона' },
  { title: 'Чёрный океан', name: 'Костяная Косатка', portrait: 'assets/campaign/skeletal-orca.webp', skill: 'Полуночный прибой' },
  { title: 'Долина рваных цепей', name: 'Пепельный Волк', portrait: 'assets/campaign/ash-wolf.webp', skill: 'Вой цепей' },
  { title: 'Нефритовый купол', name: 'Нефритовый Джинн', portrait: 'assets/campaign/jade-djinn.webp', skill: 'Шквал нефрита' },
  { title: 'Жемчужные руины', name: 'Владыка Щупалец', portrait: 'assets/campaign/pearl-octopus.webp', skill: 'Вихрь глубин' },
  { title: 'Рубиновые раскопки', name: 'Рубиновый Ящер', portrait: 'assets/campaign/ruby-tyrant.webp', skill: 'Костяной раскат' },
  { title: 'Престол северного сияния', name: 'Король Белых Драконов', portrait: 'assets/campaign/aurora-dragon.webp', skill: 'Дыхание северного сияния', guardCount: 4 },
];
for (const index of campaignLevels.keys()) {
  campaignLevel.add(new Option(String(index + 1), String(index + 1)));
}
const campaignBaseStats = { health: 3500, physicalAttack: 250, magicAttack: 250, physicalDefense: 150, magicDefense: 150 };
const guardFactor = 0.75;
const guardSkill = { ...campaignMonsterSkill, name: 'Удар охраны', chance: 55 };

function currentCampaignEncounter() {
  const index = Number(campaignLevel.value) - 1;
  const { title, name, portrait, skill, guardCount = 2 } = campaignLevels[index];
  const stats = Object.fromEntries(Object.entries(campaignBaseStats).map(([stat, value]) =>
    [stat, value * 103 ** index / 100 ** index]));
  const goldReward = Math.round(5000 * 1.35 ** index);
  return { title, name, portrait, stats, goldReward, guardCount, skill: { ...campaignMonsterSkill, name: skill } };
}

const deckEditor = document.querySelector('#deck-editor');
const deckTitle = document.querySelector('#deck-title');
const deckBack = document.querySelector('#deck-back');
const deckSlots = document.querySelector('#deck-slots');
const deckRoster = document.querySelector('#deck-roster');
const deckSize = 5;
let activeDeck;
let deck;
const forge = document.querySelector('#forge');
const forgeButton = document.querySelector('#forge-button');
const forgeTitle = document.querySelector('#forge-title');
const forgeUpgrade = document.querySelector('#forge-upgrade');
const forgeUpgradeTitle = document.querySelector('#forge-upgrade-title');
const forgeBack = document.querySelector('#forge-back');
const forgeSelection = document.querySelector('#forge-selection');
const forgePlaceholder = document.querySelector('#forge-slot-placeholder');
const forgePortrait = document.querySelector('#forge-portrait');
const forgeLevel = document.querySelector('#forge-level');
const forgeItemName = document.querySelector('#forge-item-name');
const forgeApply = document.querySelector('#forge-apply');
const forgeScrolls = document.querySelector('#forge-scrolls');
const forgeStatus = document.querySelector('#forge-status');
const forgeItems = document.querySelector('#forge-items');
const forgeEmpty = document.querySelector('#forge-empty');
const forgeCategories = {
  armor: 'Улучшение доспехов',
  jewelry: 'Улучшение бижутерии',
  weapon: 'Заточка оружия',
};
const maxEnhancement = 16;
let forgeCategory;
let forgeSelected;
const inventory = document.querySelector('#inventory');
const inventoryButton = document.querySelector('#inventory-button');
const inventoryTitle = document.querySelector('#inventory-title');
const gearStock = document.querySelector('#gear-stock');
const runes = document.querySelector('#hero-runes');
const runesButton = document.querySelector('#runes-button');
const runesBack = document.querySelector('#runes-back');
const runesTitle = document.querySelector('#runes-title');
const runesPortrait = document.querySelector('#runes-portrait');
const runesHeroName = document.querySelector('#runes-hero-name');
const runeInventory = document.querySelector('#hero-rune-inventory');
const runeStock = document.querySelector('#rune-stock');
const resourceItems = document.querySelector('#resource-items');
const resourceEmpty = document.querySelector('#resource-empty');
const enchantmentScroll = {
  id: 'enchantment-scroll',
  name: 'Свиток зачарования',
  quantity: 10,
  image: 'assets/resources/enchantment-scroll.webp',
};
const demonSoul = {
  id: 'demon-soul',
  name: 'Душа демона',
  image: 'assets/resources/demon-soul.webp',
};
const resourceCatalog = [
  ['monster-blood', 'Кровь монстра'],
  ['animal-hide', 'Шкура животных'],
  ['cursed-orb', 'Проклятый орб'],
  ['animal-bones', 'Кости животных'],
  ['coal', 'Уголь'],
  ['iron-ingot', 'Железный слиток'],
  ['cursed-scroll', 'Свиток проклятых'],
  ['monster-eye', 'Глаз монстра'],
  ['sand', 'Песок'],
  ['wool-ball', 'Клубок шерсти'],
  ['fallen-blood', 'Кровь падших'],
  ['armor-blank', 'Заготовка доспехов'],
  ['weapon-blank', 'Заготовка оружия'],
  ['jewelry-blank', 'Заготовка бижутерии'],
  ['gray-powder', 'Серый порошок'],
  ['gold-powder', 'Золотой порошок'],
  ['saints-scroll', 'Свиток святых'],
  ['monster-horn', 'Рог монстра'],
  ['fallen-fang', 'Клык падшего'],
  ['purity-scroll', 'Свиток чистоты'],
  ['lizard-horn', 'Рог ящера'],
  ['truth-key', 'Ключ истины'],
  ['abyss-key', 'Ключ бездны'],
  ['mist-shard', 'Осколок тумана'],
].map(([id, name]) => ({ id, name, quantity: 10, image: 'assets/resources/' + id + '.webp' })).concat(demonSoul, enchantmentScroll);
const resourcesById = new Map(resourceCatalog.map(item => [item.id, item]));
const chestList = document.querySelector('#resource-chests');
const chestResult = document.querySelector('#chest-result');
const chestCatalog = [
  {
    id: 'materials', name: 'Сундук ресурсов', chance: .7, maxItems: 3,
    loot: ['animal-hide', 'animal-bones', 'coal', 'iron-ingot', 'monster-eye', 'sand',
      'wool-ball', 'gray-powder', 'gold-powder', 'fallen-fang'],
  },
  {
    id: 'cursed', name: 'Сундук проклятых', chance: .1, maxItems: 1,
    loot: ['monster-blood', 'fallen-blood', 'cursed-scroll', 'saints-scroll',
      'enchantment-scroll', 'purity-scroll'],
  },
  {
    id: 'oblivion', name: 'Сундук забвения', maxItems: 1,
    loot: ['armor-blank', 'weapon-blank', 'jewelry-blank'],
  },
];

function chestCount(state, chest) {
  return state.chests?.[chest.id] ?? chest.startingCount ?? 1;
}

function bonusResourceCount(state, id) {
  return state.chestResources?.[id] ?? 0;
}

function availableScrolls() {
  return scrolls + bonusResourceCount(playerProgress, enchantmentScroll.id);
}

function renderResourceInventory() {
  const buttons = chestList.querySelectorAll('button');
  for (const [index, chest] of chestCatalog.entries()) {
    const count = chestCount(playerProgress, chest);
    buttons[index].disabled = count === 0;
    buttons[index].querySelector('span:last-child').textContent = '×' + count;
  }
  renderStock(resourceItems, resourceEmpty, resourceCatalog);
}

chestList.addEventListener('click', event => {
  const button = event.target.closest('[data-chest]');
  if (!button || inventory.hidden || inventoryCategory !== 'chest-stock') return;
  const chest = chestCatalog.find(entry => entry.id === button.dataset.chest);
  if (!chest) return;
  const current = readPlayerProgress();
  const count = chestCount(current, chest);
  if (count <= 0) return;
  const pool = [...chest.loot];
  const amount = chest.maxItems === 1 ? 1 : 1 + Math.floor(Math.random() * chest.maxItems);
  const chestResources = { ...current.chestResources };
  const loot = [];
  for (let i = 0; i < amount; i++) {
    const [id] = pool.splice(Math.floor(Math.random() * pool.length), 1);
    chestResources[id] = bonusResourceCount(current, id) + 1;
    loot.push((resourcesById.get(id) ?? itemsById.get(id)).name);
  }
  savePlayerProgress({
    ...current,
    chests: { ...current.chests, [chest.id]: count - 1 },
    chestResources,
  });
  renderResourceInventory();
  if (chest.id === 'equipment') renderStock(gearItems, gearEmpty, equipmentCatalog);
  chestResult.textContent = 'Получено: ' + loot.join(', ') + '.';
});

const inventoryFilters = document.querySelector('#inventory-filters');
let inventoryCategory = 'gear-stock';
let activeCard;
let rosterScroll = 0;

const jewelryTypes = [
  { id: 'earring', name: 'Серьга', quantity: 2, slots: ['earring-1', 'earring-2'] },
  { id: 'ring', name: 'Кольцо', quantity: 2, slots: ['ring-1', 'ring-2'] },
  { id: 'necklace', name: 'Ожерелье', quantity: 1, slots: ['necklace'] },
];
const armorTypes = [
  { id: 'helmet', name: 'Шлем' },
  { id: 'sword', name: 'Меч' },
  { id: 'chestplate', name: 'Нагрудник' },
  { id: 'gloves', name: 'Перчатки' },
  { id: 'trousers', name: 'Штаны' },
  { id: 'boots', name: 'Ботинки' },
].map(type => ({ ...type, quantity: 1, slots: [type.id] }));
const itemSets = [
  { id: 'plain', suffix: 'Дозора', rank: 0, bonus: 2 },
  { id: 'tide', suffix: 'Прилива', rank: 1, bonus: 5 },
  { id: 'twilight', suffix: 'Сумерек', rank: 2, bonus: 15 },
  { id: 'ember', suffix: 'Пламени', rank: 3, bonus: 35 },
];
const defenseByRank = [25, 50, 100, 250];
const healthByRank = [300, 800, 2500, 7000];
const attackByRank = [250, 500, 1500, 3000];
const shortStatNames = {
  health: 'здоровья',
  physicalAttack: 'физ. атаки',
  magicAttack: 'маг. атаки',
  physicalDefense: 'физ. защиты',
  magicDefense: 'маг. защиты',
};

function flatItemBonuses(folder, type, rank) {
  if (folder === 'jewelry') return { health: healthByRank[rank], magicDefense: defenseByRank[rank] };
  if (type === 'sword') return { physicalAttack: attackByRank[rank], magicAttack: attackByRank[rank] };
  return { physicalDefense: defenseByRank[rank] };
}

const equipmentCatalog = [
  { folder: 'jewelry', types: jewelryTypes },
  { folder: 'armor', types: armorTypes },
].flatMap(({ folder, types }) => itemSets.flatMap(set =>
  types.map(type => {
    const id = set.id + '-' + type.id;
    return {
      id, slots: type.slots, quantity: type.quantity,
      category: type.id === 'sword' ? 'weapon' : folder,
      name: type.name + ' ' + set.suffix,
      rank: set.rank, bonus: set.bonus, flat: flatItemBonuses(folder, type.id, set.rank),
      image: 'assets/' + folder + '/' + id + '.webp',
    };
  })
));
const runeTypes = [
  { id: 'berserker', name: 'Руна Берсерка', stats: ['physicalAttack'] },
  { id: 'mystic', name: 'Руна Мистика', stats: ['magicAttack'] },
  { id: 'paladin', name: 'Руна Паладина', stats: ['physicalDefense', 'magicDefense'] },
  { id: 'apostle', name: 'Руна Апостола', stats: ['health'] },
  { id: 'deity', name: 'Руна Божества', allStats: [5, 10, 15, 25] },
];
const runeSlots = Array.from({ length: 5 }, (_, i) => 'rune-' + (i + 1));
const runeCatalog = itemSets.flatMap(set => runeTypes.map(type => {
  const id = set.id + '-' + type.id;
  return {
    id, name: type.name, rank: set.rank, quantity: 1, slots: runeSlots, runeType: type.id,
    ...(type.allStats
      ? { bonus: type.allStats[set.rank] }
      : { statPercent: Object.fromEntries(type.stats.map(stat => [stat, [10, 15, 25, 50][set.rank]])) }),
    image: 'assets/runes/' + id + '.webp',
  };
}));
chestCatalog.push({
  id: 'equipment', name: 'Сундук снаряжения', chance: .7, maxItems: 1, startingCount: 0,
  loot: equipmentCatalog.filter(item => item.rank === 0).map(item => item.id),
});

function itemQuantity(item) {
  return item.quantity + bonusResourceCount(playerProgress, item.id);
}

const itemsById = new Map([...equipmentCatalog, ...runeCatalog].map(item => [item.id, item]));
const equipmentKey = 'hero-equipment-v1';
const gearItems = document.querySelector('#gear-items');
const gearEmpty = document.querySelector('#gear-empty');
const gearHelp = document.querySelector('#gear-help');
const gearStatus = document.querySelector('#gear-status');
const runeItems = document.querySelector('#rune-items');
const runeEmpty = document.querySelector('#rune-empty');
const equipmentLoadout = {
  screen: equipment, list: gearItems, empty: gearEmpty, help: gearHelp, status: gearStatus, catalog: equipmentCatalog,
};
const runeLoadout = {
  screen: runes, list: runeItems, empty: runeEmpty, catalog: runeCatalog,
  help: document.querySelector('#rune-help'), status: document.querySelector('#rune-status'),
};
const heroIds = new Set(Array.from(heroes.querySelectorAll('.hero-card'), card => card.dataset.hero));
let { equipped, enhancements, scrolls } = readEquipment();

function readEquipment() {
  const valid = [];
  const levels = {};
  // Balance before chest rewards, which are stored with the rest of the chest loot.
  let scrolls = enchantmentScroll.quantity;
  try {
    const saved = JSON.parse(localStorage.getItem(equipmentKey));
    if (Number.isSafeInteger(saved?.scrolls)) scrolls = saved.scrolls;
    for (const item of equipmentCatalog) {
      const stored = saved?.enhancements?.[item.id];
      if (Array.isArray(stored)) {
        levels[item.id] = Array.from({ length: itemQuantity(item) }, (_, copy) => {
          const level = stored[copy];
          return Number.isInteger(level) && level > 0 && level <= maxEnhancement ? level : 0;
        });
      }
    }
    const entries = Array.isArray(saved) ? saved : saved?.equipped;
    if (Array.isArray(entries)) {
      for (const entry of entries) {
        const item = itemsById.get(entry?.item);
        if (!item || !heroIds.has(entry.hero) || !item.slots.includes(entry.slot)) continue;
        if (valid.some(other => other.hero === entry.hero && other.slot === entry.slot)) continue;
        const occupied = valid.filter(other => other.item === item.id).map(other => other.copy);
        const copy = Array.isArray(saved)
          ? Array.from({ length: itemQuantity(item) }, (_, i) => i).find(i => !occupied.includes(i))
          : entry.copy;
        if (!Number.isInteger(copy) || copy < 0 || copy >= itemQuantity(item) || occupied.includes(copy)) continue;
        valid.push({ hero: entry.hero, slot: entry.slot, item: item.id, copy });
      }
    }
  } catch {
    // Unavailable storage starts with an empty loadout and unenhanced items.
  }
  const bestRunes = new Map();
  for (const entry of valid) {
    const item = itemsById.get(entry.item);
    if (!item.runeType) continue;
    const key = entry.hero + ':' + item.runeType;
    const current = bestRunes.get(key);
    if (!current || item.rank > itemsById.get(current.item).rank) bestRunes.set(key, entry);
  }
  const equipped = valid.filter(entry => {
    const type = itemsById.get(entry.item).runeType;
    return !type || bestRunes.get(entry.hero + ':' + type) === entry;
  });
  return { equipped, enhancements: levels, scrolls };
}

function saveEquipment() {
  try {
    localStorage.setItem(equipmentKey, JSON.stringify({ equipped, enhancements, scrolls }));
  } catch {
    // Keep changes available in the current tab if storage is unavailable.
  }
}

function heroEquipment(heroId) {
  return equipped.filter(entry => entry.hero === heroId);
}

function enhancementLevel(item, copy) {
  return enhancements[item.id]?.[copy] ?? 0;
}

function inventoryStacks(item) {
  if (resourcesById.has(item.id)) {
    const count = item === demonSoul ? playerProgress.souls : item === enchantmentScroll
      ? availableScrolls()
      : itemQuantity(item);
    return count > 0 ? [{ copy: 0, level: 0, count }] : [];
  }
  const occupied = new Set(equipped.filter(entry => entry.item === item.id).map(entry => entry.copy));
  const levels = new Map();
  for (let copy = 0; copy < itemQuantity(item); copy++) {
    if (occupied.has(copy)) continue;
    const level = enhancementLevel(item, copy);
    const stack = levels.get(level);
    if (stack) stack.count++;
    else levels.set(level, { copy, level, count: 1 });
  }
  return [...levels.values()].sort((a, b) => b.level - a.level);
}

function itemName(item, level) {
  return item.name + (level ? ' +' + level : '');
}

function enhancementBadge(level) {
  const badge = document.createElement('span');
  badge.className = 'stock-upgrade';
  badge.textContent = '+' + level;
  return badge;
}

function freeSlot(item, heroId) {
  const worn = heroEquipment(heroId);
  if (item.runeType && worn.some(entry => itemsById.get(entry.item).runeType === item.runeType)) {
    return undefined;
  }
  return item.slots.find(slot => !worn.some(entry => entry.slot === slot));
}

function itemPortrait(item, className) {
  const image = document.createElement('img');
  image.src = item.image;
  image.alt = '';
  image.className = className;
  return image;
}

function renderStock(list, empty, catalog, heroId) {
  const entries = [];
  const selecting = list === forgeItems;
  for (const item of catalog) {
    for (const { copy, level, count } of inventoryStacks(item)) {
      const row = document.createElement('li');
      const card = document.createElement(heroId || selecting ? 'button' : 'div');
      card.className = 'stock-item';
      if (Number.isInteger(item.rank)) card.dataset.rank = item.rank;
      if (heroId || selecting) {
        card.type = 'button';
        card.dataset.item = item.id;
        card.dataset.copy = copy;
        card.setAttribute('aria-label', (selecting ? 'Выбрать: ' : list === runeItems ? 'Вставить: ' : 'Надеть: ') +
          itemName(item, level) + (count > 1 ? ', количество ' + count : ''));
      }
      if (heroId) card.disabled = !freeSlot(item, heroId);
      if (selecting) {
        const current = forgeSelected?.item === item.id &&
          enhancementLevel(item, forgeSelected.copy) === level;
        card.setAttribute('aria-pressed', String(current));
      }
      card.append(itemPortrait(item, 'stock-portrait'), document.createTextNode(item.name));
      if (level) card.append(enhancementBadge(level));
      if (count > 1) {
        const quantity = document.createElement('span');
        quantity.className = 'stock-quantity';
        quantity.textContent = '×' + count;
        card.append(quantity);
      }
      const strength = 10 + level;
      if (item.bonus) {
        const bonus = document.createElement('small');
        bonus.textContent = '+' + numberFormat.format(item.bonus * strength / 10) + '% ко всем';
        card.append(bonus);
      }
      for (const [stat, value] of Object.entries(item.statPercent ?? {})) {
        const bonus = document.createElement('small');
        bonus.textContent = '+' + value + '% ' + shortStatNames[stat];
        card.append(bonus);
      }
      for (const [stat, value] of Object.entries(item.flat ?? {})) {
        const bonus = document.createElement('small');
        bonus.textContent = '+' + numberFormat.format(value * strength / 10) + ' ' + shortStatNames[stat];
        card.append(bonus);
      }
      if (Number.isInteger(item.rank)) card.title = ranks[item.rank];
      row.append(card);
      entries.push(row);
    }
  }
  list.replaceChildren(...entries);
  empty.hidden = entries.length > 0;
}

function renderLoadout({ screen, list, empty, help, catalog }) {
  const heroId = activeCard.dataset.hero;
  const worn = heroEquipment(heroId);
  for (const slot of screen.querySelectorAll('[data-slot]')) {
    const button = slot.querySelector('button');
    const entry = worn.find(item => item.slot === slot.dataset.slot);
    const item = itemsById.get(entry?.item);
    button.disabled = !item;
    const level = item ? enhancementLevel(item, entry.copy) : 0;
    button.querySelector('.visually-hidden').textContent = item ? ' — снять: ' + itemName(item, level) : ' — пусто';
    slot.querySelector('.slot-portrait')?.remove();
    slot.querySelector('.stock-upgrade')?.remove();
    if (item) {
      slot.dataset.rank = item.rank;
      slot.prepend(itemPortrait(item, 'slot-portrait'));
      if (level) slot.append(enhancementBadge(level));
    } else {
      delete slot.dataset.rank;
    }
  }
  help.hidden = false;
  renderStock(list, empty, catalog, heroId);
}

for (const loadout of [equipmentLoadout, runeLoadout]) {
  const { screen, list, status } = loadout;
  list.addEventListener('click', event => {
    const card = event.target.closest('[data-item]');
    if (screen.hidden || !card || card.disabled) return;
    const item = itemsById.get(card.dataset.item);
    const copy = Number(card.dataset.copy);
    if (!item || !inventoryStacks(item).some(stack => stack.copy === copy)) return;
    const hero = activeCard.dataset.hero;
    const slot = freeSlot(item, hero);
    if (!slot) return;
    equipped = [...equipped, { hero, slot, item: item.id, copy }];
    saveEquipment();
    renderLoadout(loadout);
    renderProgress(activeCard, readProgress(hero));
    status.textContent = item.name + (screen === runes ? ': руна вставлена.' : ': предмет надет.');
    screen.querySelector('[data-slot="' + slot + '"] button').focus({ preventScroll: true });
  });

  screen.addEventListener('click', event => {
    const button = event.target.closest('.gear-slot-button');
    if (!button || button.disabled) return;
    const slot = button.closest('[data-slot]').dataset.slot;
    const hero = activeCard.dataset.hero;
    const entry = equipped.find(e => e.hero === hero && e.slot === slot);
    if (!entry) return;
    equipped = equipped.filter(e => e !== entry);
    saveEquipment();
    renderLoadout(loadout);
    renderProgress(activeCard, readProgress(hero));
    status.textContent = itemsById.get(entry.item).name + (screen === runes ? ': руна снята.' : ': предмет снят.');
    list.querySelector('[data-item="' + entry.item + '"]')?.focus({ preventScroll: true });
  });
}

function readProgress(id) {
  try {
    const saved = playerProgress.heroes[id] ?? JSON.parse(localStorage.getItem('hero-progress:' + id));
    if (saved && Number.isInteger(saved.level) && Number.isInteger(saved.rank) &&
        saved.rank >= 0 && saved.rank < ranks.length &&
        saved.level >= (caps[saved.rank - 1] ?? 1) &&
        saved.level <= (caps[saved.rank] ?? caps.at(-1))) return saved;
  } catch {
    // Fall back to the starting values when storage cannot be read.
  }
  return { level: 1, rank: 0 };
}

function progressPrice({ level, rank }) {
  if (level === caps[rank]) return { souls: rebirthCosts[rank], gold: 0n };
  // Round only the final price, using exact whole-number arithmetic.
  const step = BigInt(level - 1);
  const denominator = 20n ** step;
  return { souls: 0, gold: (100n * 23n ** step + denominator / 2n) / denominator };
}

function canPay(price) {
  return price.gold <= BigInt(playerProgress.gold) && price.souls <= playerProgress.souls;
}

function statMultiplier({ level, rank }) {
  return 100 + level - 1 + rank * 15;
}

function heroStats(heroId, state) {
  const items = heroEquipment(heroId).map(entry => {
    const item = itemsById.get(entry.item);
    return { item, strength: 10 + enhancementLevel(item, entry.copy) };
  });
  const percentTenths = items.reduce((sum, { item, strength }) => sum + (item.bonus ?? 0) * strength, 0);
  const multiplier = statMultiplier(state);
  return Array.from(totals, total => {
    const stat = total.dataset.stat;
    const runePercentTenths = items.reduce((sum, { item }) => sum + (item.statPercent?.[stat] ?? 0) * 10, 0);
    const flatTenths = items.reduce((sum, { item, strength }) =>
      sum + (item.flat?.[stat] ?? 0) * strength, 0);
    const baseCents = Number(total.dataset.base) * (1000 + percentTenths + runePercentTenths) / 10 + flatTenths * 10;
    return { base: baseCents / 100, total: Math.round(baseCents * multiplier / 10000) };
  });
}

function renderCard(card, state, stats = heroStats(card.dataset.hero, state)) {
  const { level, rank } = state;
  card.dataset.rank = rank;
  card.querySelector('.hero-card-rank').textContent = ranks[rank];
  card.querySelector('.hero-card-level').textContent = 'Уровень ' + level;
  const power = stats.reduce((sum, stat) => sum + stat.total, 0);
  card.querySelector('.hero-card-power-value').textContent = numberFormat.format(power);
}

function renderProgress(card, state) {
  const { level, rank } = state;
  const stats = heroStats(card.dataset.hero, state);
  renderCard(card, state, stats);
  portrait.dataset.rank = rank;
  progress.textContent = ranks[rank] + ' · Уровень ' + level;
  totals.forEach((total, i) => {
    total.previousElementSibling.textContent = numberFormat.format(stats[i].base);
    total.textContent = '(' + numberFormat.format(stats[i].total) + ')';
  });
  const finished = rank === ranks.length - 1;
  const price = finished ? null : progressPrice(state);
  upgrade.disabled = finished || !canPay(price);
  upgradeCost.hidden = finished;
  if (price) {
    const cost = price.souls
      ? numberFormat.format(price.souls) + ' · Душа демона'
      : numberFormat.format(price.gold) + ' золота';
    const missing = price.souls ? 'душ демона' : 'золота';
    upgradeCost.textContent = canPay(price) ? cost : cost + ' · Не хватает ' + missing;
  }
  upgrade.textContent = finished ? 'Максимальный уровень' :
    level === caps[rank] ? 'Перерождение' : 'Повысить уровень';
}

for (const card of heroes.querySelectorAll('.hero-card')) {
  renderCard(card, readProgress(card.dataset.hero));
}

upgrade.addEventListener('click', () => {
  if (!activeCard || profile.hidden) return;
  const id = activeCard.dataset.hero;
  playerProgress = readPlayerProgress();
  const state = readProgress(id);
  if (state.rank === ranks.length - 1) return;
  const price = progressPrice(state);
  if (!canPay(price)) {
    renderGold();
    renderProgress(activeCard, state);
    return;
  }
  const next = price.souls
    ? { level: state.level, rank: state.rank + 1 }
    : { level: state.level + 1, rank: state.rank };
  savePlayerProgress({
    ...playerProgress,
    gold: String(BigInt(playerProgress.gold) - price.gold),
    souls: playerProgress.souls - price.souls,
    heroes: { ...playerProgress.heroes, [id]: next },
  });
  renderProgress(activeCard, next);
});

function showInventoryCategory(category) {
  inventoryCategory = category;
  for (const button of inventoryFilters.querySelectorAll('button')) {
    const stockId = button.getAttribute('aria-controls');
    const selected = stockId === category;
    button.setAttribute('aria-pressed', String(selected));
    document.getElementById(stockId).hidden = !selected;
  }
}

inventoryFilters.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (button) showInventoryCategory(button.getAttribute('aria-controls'));
});

function showScreen(screen) {
  if (screen !== battleScreen) battleController?.abort();
  for (const view of [heroes, profile, equipment, runes, skills, inventory, forge, forgeUpgrade, campaign, deckEditor, battleScreen]) {
    view.hidden = view !== screen;
  }
  heroesButton.setAttribute('aria-expanded', String([heroes, profile, equipment, runes, skills].includes(screen)));
  inventoryButton.setAttribute('aria-expanded', String(screen === inventory));
  campaignButton.setAttribute('aria-expanded', String([campaign, deckEditor, battleScreen].includes(screen)));
  forgeButton.setAttribute('aria-expanded', String(screen === forge || screen === forgeUpgrade));
  if (screen === equipment) {
    equipmentInventory.append(gearStock);
    gearStock.hidden = false;
    renderLoadout(equipmentLoadout);
  }
  if (screen === runes) {
    runeInventory.append(runeStock);
    runeStock.hidden = false;
    renderLoadout(runeLoadout);
  }
  if (screen === inventory) {
    inventory.append(gearStock, runeStock);
    gearHelp.hidden = true;
    runeLoadout.help.hidden = true;
    renderStock(gearItems, gearEmpty, equipmentCatalog);
    renderStock(runeItems, runeEmpty, runeCatalog);
    renderResourceInventory();
    showInventoryCategory(inventoryCategory);
  }
  if (screen === campaign) updateBattleDeckChoices();
  screenArea.scrollTop = 0;
}

heroesButton.addEventListener('click', () => {
  showScreen(heroes.hidden && profile.hidden ? heroes : null);
});

inventoryButton.addEventListener('click', () => {
  const open = inventory.hidden;
  showScreen(open ? inventory : null);
  if (open) inventoryTitle.focus({ preventScroll: true });
});

function renderCampaignEncounter() {
  const monster = currentCampaignEncounter();
  campaignTitle.textContent = monster.title;
  const hasExtraGuards = monster.guardCount > 2;
  campaignEnemies.classList.toggle('four-guards', hasExtraGuards);
  const portraits = campaignEnemies.querySelectorAll('.campaign-enemy');
  for (const card of portraits) {
    card.hidden = card.hasAttribute('data-extra-guard') && !hasExtraGuards;
    if (card.hidden) continue;
    card.querySelector('img').src = monster.portrait;
    card.querySelector('figcaption').textContent = monster.name;
  }
  campaign.querySelector('#campaign-gold-reward').textContent = numberFormat.format(monster.goldReward);
  campaign.querySelector('#campaign-monster-name').textContent = monster.name;
  for (const row of campaign.querySelectorAll('[data-monster-stat]')) {
    const value = monster.stats[row.dataset.monsterStat];
    row.cells[1].textContent = numberFormat.format(value);
    row.cells[2].textContent = numberFormat.format(value * guardFactor);
  }
  campaign.querySelector('#campaign-skill').textContent = monster.skill.name;
  const { attackPercent, chance } = monster.skill;
  campaign.querySelector('#campaign-skill-description').textContent =
    'Наносит всем героям физический урон силой ' + attackPercent + '%. Шанс ' + chance + '%.';
  campaign.querySelector('#campaign-guard-skill').textContent = guardSkill.name;
  campaign.querySelector('#campaign-guard-skill-chance').textContent = guardSkill.chance + '%';
}

campaignLevel.addEventListener('change', renderCampaignEncounter);

campaignButton.addEventListener('click', () => {
  const open = campaign.hidden;
  if (open) renderCampaignEncounter();
  showScreen(open ? campaign : null);
  if (open) campaignTitle.focus({ preventScroll: true });
});

const heroCards = new Map(Array.from(heroes.querySelectorAll('.hero-card'), card => [card.dataset.hero, card]));
const savedDecks = new Map();

function readDeck(number) {
  if (savedDecks.has(number)) return savedDecks.get(number);
  let stored;
  try {
    stored = JSON.parse(localStorage.getItem('campaign-deck:' + number));
  } catch {
    // Use an empty deck if storage is unavailable or invalid.
  }
  const seen = new Set();
  return Array.from({ length: deckSize }, (_, index) => {
    const id = Array.isArray(stored) ? stored[index] : null;
    if (!heroCards.has(id) || seen.has(id)) return null;
    seen.add(id);
    return id;
  });
}

function updateBattleDeckChoices() {
  for (const option of battleDeck.options) {
    const count = readDeck(option.value).filter(Boolean).length;
    option.disabled = count === 0;
    option.textContent = 'Колода ' + option.value + ' · ' + count + ' / ' + deckSize;
  }
  if (battleDeck.selectedIndex < 0 || battleDeck.selectedOptions[0].disabled) {
    const available = Array.from(battleDeck.options).find(option => !option.disabled);
    if (available) battleDeck.value = available.value;
  }
  battleStart.disabled = !readDeck(battleDeck.value).some(Boolean);
  battleSetupNote.hidden = !battleStart.disabled;
}

function startBattle() {
  const deckIds = readDeck(battleDeck.value).filter(Boolean);
  if (!deckIds.length) return;
  battleController?.abort();
  battleController = new AbortController();
  const allies = deckIds.map(id => {
    const card = heroCards.get(id);
    const computed = heroStats(id, readProgress(id));
    const stats = Object.fromEntries(Array.from(totals, (entry, i) => [entry.dataset.stat, computed[i].total]));
    return {
      ...createBattleUnit(id, stats, computed[0].base),
      name: card.querySelector('.hero-name').textContent,
      portrait: card.querySelector('img').src,
      rank: card.dataset.rank,
    };
  });
  const monster = currentCampaignEncounter();
  const enemies = Array.from({ length: monster.guardCount + 1 }, (_, index) => {
    const boss = index === monster.guardCount / 2;
    const factor = boss ? 1 : guardFactor;
    const stats = Object.fromEntries(Object.entries(monster.stats).map(([key, value]) => [key, value * factor]));
    return {
      ...createBattleUnit('campaign-monster', stats),
      boss,
      guard: !boss,
      name: boss ? monster.name : 'Охрана',
      portrait: monster.portrait,
      activeSkill: boss ? monster.skill : guardSkill,
    };
  });
  battleTitle.textContent = monster.title;
  showScreen(battleScreen);
  battleTitle.focus({ preventScroll: true });
  void playCampaignBattle(battleScreen, allies, enemies, battleController.signal,
    () => awardCampaignLoot(monster.goldReward));
}

battleDeck.addEventListener('change', updateBattleDeckChoices);
battleStart.addEventListener('click', startBattle);
battleRetry.addEventListener('click', startBattle);
document.querySelector('#battle-back').addEventListener('click', () => {
  showScreen(campaign);
  battleStart.focus();
});

function saveDeck() {
  try {
    localStorage.setItem('campaign-deck:' + activeDeck, JSON.stringify(deck));
  } catch {
    savedDecks.set(activeDeck, deck);
  }
}

function renderDeck() {
  deckSlots.replaceChildren(...deck.map((id, index) => {
    const entry = document.createElement('li');
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'deck-slot';
    button.dataset.deckSlot = index;
    button.disabled = !id;
    if (id) {
      const hero = heroCards.get(id);
      const name = hero.querySelector('.hero-name').textContent;
      button.dataset.rank = hero.dataset.rank;
      button.setAttribute('aria-label', 'Ячейка ' + (index + 1) + ': убрать ' + name);
      const portrait = hero.querySelector('img').cloneNode();
      const label = document.createElement('span');
      label.textContent = name;
      button.append(portrait, label);
    } else {
      button.setAttribute('aria-label', 'Ячейка ' + (index + 1) + ': пусто');
      button.textContent = 'Пусто';
    }
    entry.append(button);
    return entry;
  }));
  const full = !deck.includes(null);
  for (const card of deckRoster.children) {
    const selected = deck.includes(card.dataset.deckHero);
    card.disabled = full || selected;
    card.setAttribute('aria-pressed', String(selected));
  }
}

campaign.addEventListener('click', event => {
  const button = event.target.closest('[data-deck]');
  if (!button) return;
  activeDeck = button.dataset.deck;
  deck = readDeck(activeDeck);
  deckTitle.textContent = 'Колода ' + activeDeck;
  deckRoster.replaceChildren(...Array.from(heroCards, ([id, original]) => {
    const card = original.cloneNode(true);
    delete card.dataset.hero;
    delete card.dataset.description;
    card.dataset.deckHero = id;
    return card;
  }));
  renderDeck();
  showScreen(deckEditor);
  deckTitle.focus({ preventScroll: true });
});

deckRoster.addEventListener('click', event => {
  const card = event.target.closest('[data-deck-hero]');
  const slot = deck.indexOf(null);
  if (!card || slot < 0 || deck.includes(card.dataset.deckHero)) return;
  deck[slot] = card.dataset.deckHero;
  saveDeck();
  renderDeck();
  deckSlots.querySelector('[data-deck-slot="' + slot + '"]').focus({ preventScroll: true });
});

deckSlots.addEventListener('click', event => {
  const button = event.target.closest('[data-deck-slot]');
  if (!button || button.disabled) return;
  const index = Number(button.dataset.deckSlot);
  const id = deck[index];
  deck[index] = null;
  saveDeck();
  renderDeck();
  deckRoster.querySelector('[data-deck-hero="' + id + '"]').focus({ preventScroll: true });
});

deckBack.addEventListener('click', () => {
  showScreen(campaign);
  campaign.querySelector('[data-deck="' + activeDeck + '"]').focus();
});

forgeButton.addEventListener('click', () => {
  const open = forge.hidden && forgeUpgrade.hidden;
  showScreen(open ? forge : null);
  if (open) forgeTitle.focus({ preventScroll: true });
});

function enhancementChance(level) {
  return level < 3 ? 100 : 70 - 5 * (level - 3);
}

function renderForge() {
  const item = itemsById.get(forgeSelected?.item);
  const level = item ? enhancementLevel(item, forgeSelected.copy) : 0;
  forgePlaceholder.hidden = Boolean(item);
  forgePortrait.hidden = !item;
  forgeLevel.hidden = !item;
  if (item) {
    forgeSelection.dataset.rank = item.rank;
    forgePortrait.src = item.image;
    forgeLevel.textContent = '+' + level;
    forgeItemName.textContent = itemName(item, level);
  } else {
    delete forgeSelection.dataset.rank;
    forgeItemName.textContent = '';
  }
  const remainingScrolls = availableScrolls();
  forgeScrolls.textContent = numberFormat.format(remainingScrolls);
  forgeApply.disabled = !item || level === maxEnhancement || remainingScrolls <= 0;
  forgeApply.textContent = !item ? 'Улучшить' : level === maxEnhancement ? 'Максимум +16' :
    remainingScrolls <= 0 ? 'Нет свитков' : 'Улучшить до +' + (level + 1) + ' · ' + enhancementChance(level) + '%';
  renderStock(forgeItems, forgeEmpty, equipmentCatalog.filter(entry => entry.category === forgeCategory));
}

forge.addEventListener('click', event => {
  const option = event.target.closest('[data-forge]');
  if (!option) return;
  forgeCategory = option.dataset.forge;
  forgeSelected = null;
  forgeUpgradeTitle.textContent = forgeCategories[forgeCategory];
  forgeStatus.textContent = 'Выберите предмет из инвентаря.';
  renderForge();
  showScreen(forgeUpgrade);
  forgeUpgradeTitle.focus({ preventScroll: true });
});

forgeBack.addEventListener('click', () => {
  showScreen(forge);
  forge.querySelector('[data-forge="' + forgeCategory + '"]').focus();
});

forgeItems.addEventListener('click', event => {
  const card = event.target.closest('[data-item]');
  if (!card) return;
  forgeSelected = { item: card.dataset.item, copy: Number(card.dataset.copy) };
  forgeStatus.textContent = '';
  renderForge();
  if (forgeApply.disabled) {
    forgeItems.querySelector('[aria-pressed="true"]').focus({ preventScroll: true });
  } else {
    forgeApply.focus();
  }
});

forgeApply.addEventListener('click', () => {
  if (forgeUpgrade.hidden || !forgeSelected) return;
  playerProgress = readPlayerProgress();
  if (availableScrolls() <= 0) {
    renderForge();
    return;
  }
  const { item: id, copy } = forgeSelected;
  const item = itemsById.get(id);
  const level = enhancementLevel(item, copy);
  if (level >= maxEnhancement || equipped.some(entry => entry.item === id && entry.copy === copy)) return;
  scrolls--;
  if (Math.random() * 100 < enhancementChance(level)) {
    enhancements[id] ??= [];
    enhancements[id][copy] = level + 1;
    forgeStatus.textContent = 'Успех! ' + itemName(item, level + 1) + '.';
  } else {
    forgeStatus.textContent = 'Неудача. Уровень предмета сохранился.';
  }
  saveEquipment();
  renderForge();
});

heroes.addEventListener('click', event => {
  const card = event.target.closest('.hero-card');
  if (!card) return;
  activeCard = card;
  skillsButton.disabled = !heroSkills[card.dataset.hero];
  rosterScroll = screenArea.scrollTop;
  portrait.src = card.querySelector('img').src;
  title.textContent = card.querySelector('.hero-name').textContent;
  description.textContent = card.dataset.description;
  renderProgress(card, readProgress(card.dataset.hero));
  showScreen(profile);
  title.focus({ preventScroll: true });
});

backButton.addEventListener('click', () => {
  showScreen(heroes);
  screenArea.scrollTop = rosterScroll;
  activeCard.focus();
});

equipmentButton.addEventListener('click', () => {
  equipmentPortrait.src = portrait.src;
  equipmentPortrait.dataset.rank = portrait.dataset.rank;
  equipmentHeroName.textContent = title.textContent;
  showScreen(equipment);
  equipmentTitle.focus({ preventScroll: true });
});

equipmentBack.addEventListener('click', () => {
  showScreen(profile);
  equipmentButton.focus();
});

runesButton.addEventListener('click', () => {
  runesPortrait.src = portrait.src;
  runesPortrait.dataset.rank = portrait.dataset.rank;
  runesHeroName.textContent = title.textContent;
  showScreen(runes);
  runesTitle.focus({ preventScroll: true });
});

runesBack.addEventListener('click', () => {
  showScreen(profile);
  runesButton.focus();
});

const skillsList = document.querySelector('#skills-list');

skillsButton.addEventListener('click', () => {
  const data = heroSkills[activeCard?.dataset.hero];
  if (!data || profile.hidden) return;
  skillsTitle.textContent = 'Скиллы · ' + title.textContent;
  const cards = [];
  for (const [type, skill] of Object.entries(data)) {
    const article = document.createElement('article');
    article.className = 'gear-stock skill-card';
    const icon = document.createElement('span');
    icon.className = 'skill-icon ' + (type === 'active' ? 'skill-icon-strike' : 'skill-icon-guard');
    icon.setAttribute('aria-hidden', 'true');
    if (skill.icon === 'shield' || skill.icon === 'sword') {
      const shape = document.createElement('i');
      shape.className = 'icon ' + skill.icon;
      icon.append(shape);
    } else {
      icon.textContent = skill.icon;
    }
    const content = document.createElement('div');
    const name = document.createElement('h2');
    name.textContent = skill.name;
    const chance = document.createElement('p');
    chance.className = 'skill-type';
    chance.textContent = (type === 'active' ? 'Активный' : 'Пассивный') + ' · Шанс ' + skill.chance + '%';
    const description = document.createElement('p');
    description.textContent = skill.description;
    content.append(name, chance, description);
    article.append(icon, content);
    cards.push(article);
  }
  skillsList.replaceChildren(...cards);
  showScreen(skills);
  skillsTitle.focus({ preventScroll: true });
});

skillsBack.addEventListener('click', () => {
  showScreen(profile);
  skillsButton.focus();
});
