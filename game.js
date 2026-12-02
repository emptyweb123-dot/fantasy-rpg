const heroesButton = document.querySelector('#heroes-button');
const heroes = document.querySelector('#heroes');
const profile = document.querySelector('#hero-profile');
const portrait = document.querySelector('#hero-portrait');
const title = document.querySelector('#hero-title');
const description = document.querySelector('#hero-description');
const backButton = document.querySelector('#hero-back');
let activeCard;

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
  window.scrollTo(0, 0);
  showScreen(profile);
  title.focus();
});

backButton.addEventListener('click', () => {
  showScreen(heroes);
  activeCard.focus();
});
