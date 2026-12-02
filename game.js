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
const numberFormat = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 2, useGrouping: false });
const inMemory = new Map();
const screenArea = document.querySelector('main');
const equipment = document.querySelector('#hero-equipment');
const equipmentButton = document.querySelector('#equipment-button');
const equipmentBack = document.querySelector('#equipment-back');
const equipmentTitle = document.querySelector('#equipment-title');
const equipmentPortrait = document.querySelector('#equipment-portrait');
const equipmentHeroName = document.querySelector('#equipment-hero-name');
const equipmentInventory = document.querySelector('#equipment-inventory');
const forge = document.querySelector('#forge');
const forgeButton = document.querySelector('#forge-button');
const forgeTitle = document.querySelector('#forge-title');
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
const healthByRank = [100, 250, 1000, 2500];
const attackByRank = [50, 100, 150, 300];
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
      name: type.name + ' ' + set.suffix,
      rank: set.rank, bonus: set.bonus, flat: flatItemBonuses(folder, type.id, set.rank),
      image: 'assets/' + folder + '/' + id + '.webp',
    };
  })
));
const runeCatalog = [];
const equipmentById = new Map(equipmentCatalog.map(item => [item.id, item]));
const equipmentKey = 'hero-equipment-v1';
const gearItems = document.querySelector('#gear-items');
const gearEmpty = document.querySelector('#gear-empty');
const gearHelp = document.querySelector('#gear-help');
const gearStatus = document.querySelector('#gear-status');
const runeItems = document.querySelector('#rune-items');
const runeEmpty = document.querySelector('#rune-empty');
const equipmentSlots = equipment.querySelectorAll('[data-slot]');
const heroIds = new Set(Array.from(heroes.querySelectorAll('.hero-card'), card => card.dataset.hero));
let equipped = readEquipment();

function readEquipment() {
  try {
    const saved = JSON.parse(localStorage.getItem(equipmentKey));
    if (!Array.isArray(saved)) return [];
    const valid = [];
    for (const entry of saved) {
      const item = equipmentById.get(entry?.item);
      if (!item || !heroIds.has(entry.hero) || !item.slots.includes(entry.slot)) continue;
      if (valid.some(other => other.hero === entry.hero && other.slot === entry.slot)) continue;
      if (valid.filter(other => other.item === item.id).length >= item.quantity) continue;
      valid.push(entry);
    }
    return valid;
  } catch {
    return [];
  }
}

function saveEquipment(next) {
  equipped = next;
  try {
    localStorage.setItem(equipmentKey, JSON.stringify(next));
  } catch {
    // Keep changes available in the current tab if storage is unavailable.
  }
}

function heroEquipment(heroId) {
  return equipped.filter(entry => entry.hero === heroId);
}

function inventoryQuantity(item) {
  return item.quantity - equipped.filter(entry => entry.item === item.id).length;
}

function freeSlot(item, heroId) {
  const worn = heroEquipment(heroId);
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
  for (const item of catalog) {
    const count = inventoryQuantity(item);
    if (count < 1) continue;
    const row = document.createElement('li');
    const card = document.createElement(heroId ? 'button' : 'div');
    card.className = 'stock-item';
    card.dataset.rank = item.rank;
    if (heroId) {
      card.type = 'button';
      card.dataset.item = item.id;
      card.disabled = !freeSlot(item, heroId);
      card.setAttribute('aria-label', 'Надеть: ' + item.name + (count > 1 ? ', количество ' + count : ''));
    }
    card.append(itemPortrait(item, 'stock-portrait'), document.createTextNode(item.name));
    if (count > 1) {
      const quantity = document.createElement('span');
      quantity.className = 'stock-quantity';
      quantity.textContent = '×' + count;
      card.append(quantity);
    }
    if (item.bonus) {
      const bonus = document.createElement('small');
      bonus.textContent = '+' + item.bonus + '% ко всем';
      card.append(bonus);
    }
    for (const [stat, value] of Object.entries(item.flat ?? {})) {
      const bonus = document.createElement('small');
      bonus.textContent = '+' + value + ' ' + shortStatNames[stat];
      card.append(bonus);
    }
    card.title = ranks[item.rank];
    row.append(card);
    entries.push(row);
  }
  list.replaceChildren(...entries);
  empty.hidden = entries.length > 0;
}

function renderEquipment() {
  const heroId = activeCard.dataset.hero;
  const worn = heroEquipment(heroId);
  for (const slot of equipmentSlots) {
    const button = slot.querySelector('button');
    const entry = worn.find(item => item.slot === slot.dataset.slot);
    const item = equipmentById.get(entry?.item);
    button.disabled = !item;
    button.querySelector('.visually-hidden').textContent = item ? ' — снять: ' + item.name : ' — пусто';
    slot.querySelector('.slot-portrait')?.remove();
    if (item) {
      slot.dataset.rank = item.rank;
      slot.prepend(itemPortrait(item, 'slot-portrait'));
    } else {
      delete slot.dataset.rank;
    }
  }
  gearHelp.hidden = false;
  renderStock(gearItems, gearEmpty, equipmentCatalog, heroId);
}

gearItems.addEventListener('click', event => {
  const item = equipmentById.get(event.target.closest('[data-item]')?.dataset.item);
  if (equipment.hidden || !item || inventoryQuantity(item) < 1) return;
  const hero = activeCard.dataset.hero;
  const slot = freeSlot(item, hero);
  if (!slot) return;
  saveEquipment([...equipped, { hero, slot, item: item.id }]);
  renderEquipment();
  renderProgress(activeCard, readProgress(hero));
  gearStatus.textContent = item.name + ': предмет надет.';
  equipment.querySelector('[data-slot="' + slot + '"] button').focus({ preventScroll: true });
});

equipment.addEventListener('click', event => {
  const button = event.target.closest('.gear-slot-button');
  if (!button || button.disabled) return;
  const slot = button.closest('[data-slot]').dataset.slot;
  const hero = activeCard.dataset.hero;
  const entry = equipped.find(e => e.hero === hero && e.slot === slot);
  if (!entry) return;
  saveEquipment(equipped.filter(e => e !== entry));
  renderEquipment();
  renderProgress(activeCard, readProgress(hero));
  gearStatus.textContent = equipmentById.get(entry.item).name + ': предмет снят.';
  gearItems.querySelector('[data-item="' + entry.item + '"]').focus({ preventScroll: true });
});

function readProgress(id) {
  if (inMemory.has(id)) return inMemory.get(id);
  try {
    const saved = JSON.parse(localStorage.getItem('hero-progress:' + id));
    if (saved && Number.isInteger(saved.level) && Number.isInteger(saved.rank) &&
        saved.rank >= 0 && saved.rank < ranks.length &&
        saved.level >= (caps[saved.rank - 1] ?? 1) &&
        saved.level <= (caps[saved.rank] ?? caps.at(-1))) return saved;
  } catch {
    // Fall back to the starting values when storage cannot be read.
  }
  return { level: 1, rank: 0 };
}

function saveProgress(id, state) {
  try {
    localStorage.setItem('hero-progress:' + id, JSON.stringify(state));
  } catch {
    inMemory.set(id, state);
  }
}

function statMultiplier({ level, rank }) {
  return 100 + level - 1 + rank * 15;
}

function heroStats(heroId, state) {
  const items = heroEquipment(heroId).map(entry => equipmentById.get(entry.item));
  const percent = items.reduce((sum, item) => sum + item.bonus, 0);
  const multiplier = statMultiplier(state);
  return Array.from(totals, total => {
    const flat = items.reduce((sum, item) => sum + (item.flat[total.dataset.stat] ?? 0), 0);
    const baseCents = Number(total.dataset.base) * (100 + percent) + flat * 100;
    return { base: baseCents / 100, cents: Math.round(baseCents * multiplier / 100) };
  });
}

function renderCard(card, state, stats = heroStats(card.dataset.hero, state)) {
  const { level, rank } = state;
  card.dataset.rank = rank;
  card.querySelector('.hero-card-rank').textContent = ranks[rank];
  card.querySelector('.hero-card-level').textContent = 'Уровень ' + level;
  const power = stats.reduce((sum, stat) => sum + stat.cents, 0) / 100;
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
    total.textContent = '(' + numberFormat.format(stats[i].cents / 100) + ')';
  });
  const finished = rank === ranks.length - 1;
  upgrade.disabled = finished;
  upgrade.textContent = finished ? 'Максимальный уровень' :
    level === caps[rank] ? 'Перерождение' : 'Повысить уровень';
}

for (const card of heroes.querySelectorAll('.hero-card')) {
  renderCard(card, readProgress(card.dataset.hero));
}

upgrade.addEventListener('click', () => {
  if (!activeCard || profile.hidden) return;
  const id = activeCard.dataset.hero;
  const state = readProgress(id);
  if (state.rank === ranks.length - 1) return;
  const next = state.level === caps[state.rank]
    ? { level: state.level, rank: state.rank + 1 }
    : { level: state.level + 1, rank: state.rank };
  saveProgress(id, next);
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
  for (const view of [heroes, profile, equipment, runes, inventory, forge]) {
    view.hidden = view !== screen;
  }
  heroesButton.setAttribute('aria-expanded', String([heroes, profile, equipment, runes].includes(screen)));
  inventoryButton.setAttribute('aria-expanded', String(screen === inventory));
  forgeButton.setAttribute('aria-expanded', String(screen === forge));
  if (screen === equipment) {
    equipmentInventory.append(gearStock);
    gearStock.hidden = false;
    renderEquipment();
  }
  if (screen === runes) {
    runeInventory.append(runeStock);
    runeStock.hidden = false;
    renderStock(runeItems, runeEmpty, runeCatalog);
  }
  if (screen === inventory) {
    inventory.append(gearStock, runeStock);
    gearHelp.hidden = true;
    renderStock(gearItems, gearEmpty, equipmentCatalog);
    renderStock(runeItems, runeEmpty, runeCatalog);
    showInventoryCategory(inventoryCategory);
  }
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

forgeButton.addEventListener('click', () => {
  const open = forge.hidden;
  showScreen(open ? forge : null);
  if (open) forgeTitle.focus({ preventScroll: true });
});

heroes.addEventListener('click', event => {
  const card = event.target.closest('.hero-card');
  if (!card) return;
  activeCard = card;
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
