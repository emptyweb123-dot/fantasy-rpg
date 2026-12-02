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
let activeCard;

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

function renderCard(card, state) {
  const { level, rank } = state;
  card.dataset.rank = rank;
  card.querySelector('.hero-card-rank').textContent = ranks[rank];
  card.querySelector('.hero-card-level').textContent = 'Уровень ' + level;
  const baseSum = Array.from(totals).reduce((sum, total) => sum + Number(total.dataset.base), 0);
  const power = baseSum * statMultiplier(state) / 100;
  card.querySelector('.hero-card-power-value').textContent = numberFormat.format(power);
}

function renderProgress(card, state) {
  const { level, rank } = state;
  renderCard(card, state);
  portrait.dataset.rank = rank;
  progress.textContent = ranks[rank] + ' · Уровень ' + level;
  const multiplier = statMultiplier(state);
  for (const total of totals) {
    total.textContent = '(' + numberFormat.format(Number(total.dataset.base) * multiplier / 100) + ')';
  }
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

function showScreen(screen) {
  heroes.hidden = screen !== heroes;
  profile.hidden = screen !== profile;
  heroesButton.setAttribute('aria-expanded', String(Boolean(screen)));
}

heroesButton.addEventListener('click', () => {
  showScreen(heroes.hidden && profile.hidden ? heroes : null);
});

heroes.addEventListener('click', event => {
  const card = event.target.closest('.hero-card');
  if (!card) return;
  activeCard = card;
  portrait.src = card.querySelector('img').src;
  title.textContent = card.querySelector('.hero-name').textContent;
  description.textContent = card.dataset.description;
  renderProgress(card, readProgress(card.dataset.hero));
  window.scrollTo(0, 0);
  showScreen(profile);
  title.focus();
});

backButton.addEventListener('click', () => {
  showScreen(heroes);
  activeCard.focus();
});
