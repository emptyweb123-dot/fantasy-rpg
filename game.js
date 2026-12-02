const heroesButton = document.querySelector('#heroes-button');
const heroes = document.querySelector('#heroes');

heroesButton.addEventListener('click', () => {
  const open = heroes.hidden;
  heroes.hidden = !open;
  heroesButton.setAttribute('aria-expanded', String(open));
});
