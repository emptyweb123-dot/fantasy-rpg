import { applyEntrySkill, heroSkills, resolveHeroTurn } from './combat-rules.mjs?v=4';

const statNames = {
  physicalAttack: 'физ. атака',
  magicAttack: 'маг. атака',
  physicalDefense: 'физ. защита',
  magicDefense: 'маг. защита',
};
const number = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0, useGrouping: false });
const alive = unit => unit.onBoard && unit.health > 0;
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

function makeCard(unit) {
  const card = document.createElement('article');
  card.className = unit.boss ? 'battle-card battle-boss' : 'battle-card';
  card.dataset.unit = unit.heroId;
  if (unit.rank !== undefined) card.dataset.rank = unit.rank;
  const portrait = document.createElement('img');
  portrait.src = unit.portrait;
  portrait.alt = '';
  const name = document.createElement('strong');
  name.textContent = unit.name;
  const health = document.createElement('span');
  health.className = 'battle-health';
  const meter = document.createElement('meter');
  meter.min = 0;
  meter.max = unit.maxHealth;
  meter.setAttribute('aria-label', 'Здоровье: ' + unit.name);
  const buffs = document.createElement('span');
  buffs.className = 'battle-buffs';
  const effect = document.createElement('span');
  effect.className = 'battle-effect';
  effect.setAttribute('aria-hidden', 'true');
  card.append(portrait, name, meter, health, buffs, effect);
  return { card, health, meter, buffs, effect };
}

function describeTurn(actor, turn) {
  const messages = [];
  if (turn.skipped) return [actor.name + ' пропускает ход из-за окаменения.'];
  for (const unit of turn.revived) {
    messages.push(actor.name + ' — «Зов из бездны»: воскрешён ' + unit.name + '.');
    if (unit.heroId === 'elara') messages.push('Элара — «Чары Мистика»: союзникам +50% магической атаки.');
  }
  if (turn.petrified) {
    messages.push(actor.name + ' — «Проклятие окаменения»: ' + turn.petrified.name + ' пропустит ход.');
  }
  if (turn.healed > 0) {
    const skill = heroSkills[actor.heroId][actor.heroId === 'silvan' ? 'active' : 'passive'];
    messages.push(actor.name + ' — «' + skill.name + '»: +' + number.format(turn.healed) + ' здоровья.');
  }
  const action = turn.skillTriggered ? heroSkills[actor.heroId].active.name : actor.attackName ?? 'Обычный удар';
  if (turn.hits.length) {
    const kind = turn.attackType === 'magic' ? 'маг.' : 'физ.';
    const damage = turn.hits.map(hit => hit.target.name + ' −' + number.format(hit.damage)).join(', ');
    messages.push(actor.name + ' — «' + action + '»: ' + damage + ' (' + kind + ' урон).');
  }
  for (const hit of turn.hits) {
    if (hit.target.heroId === 'darian') messages.push('Дариан — «Вызов стража»: принимает удар на себя.');
    if (hit.guardBuff) messages.push('Грум — «Стойкость отряда»: союзникам +5% к обеим защитам.');
    if (hit.reflected) messages.push('Карга — «Ответный удар»: отражает ' + number.format(hit.reflected) + ' урона.');
    if (hit.revived) {
      messages.push('Элара — «Второе дыхание»: воскресает с полным здоровьем.');
      messages.push('Элара — «Чары Мистика»: союзникам +50% магической атаки.');
    }
  }
  return messages;
}

export async function playCampaignBattle(screen, allies, enemies, signal) {
  const allyRow = screen.querySelector('#battle-allies');
  const enemyRow = screen.querySelector('#battle-enemies');
  const status = screen.querySelector('#battle-turn');
  const retry = screen.querySelector('#battle-retry');
  const log = screen.querySelector('#battle-log');
  const views = new Map([...allies, ...enemies].map(unit => [unit, makeCard(unit)]));
  const turnDelay = matchMedia('(prefers-reduced-motion: reduce)').matches ? 220 : 610;
  allyRow.replaceChildren(...allies.map(unit => views.get(unit).card));
  enemyRow.replaceChildren(...enemies.map(unit => views.get(unit).card));
  log.closest('details').open = false;
  log.replaceChildren();
  retry.hidden = true;
  status.textContent = 'Бой начинается';

  function record(message) {
    const line = document.createElement('li');
    line.textContent = message;
    log.prepend(line);
    if (log.children.length > 120) log.lastElementChild.remove();
  }

  function updateCards(actor, turn) {
    for (const [unit, view] of views) {
      const hit = turn?.hits.find(entry => entry.target === unit);
      const impact = hit?.damage || (unit === actor ? turn?.hits.reduce((sum, entry) => sum + entry.reflected, 0) : 0);
      const revived = hit?.revived || turn?.revived.includes(unit);
      const healing = unit === actor ? turn?.healed : 0;
      view.card.classList.toggle('battle-dead', !alive(unit));
      view.card.classList.toggle('battle-acting', unit === actor && !turn?.skipped);
      view.card.classList.toggle('battle-hit', Boolean(hit?.damage || impact));
      view.card.classList.toggle('battle-petrified', unit.petrifiedTurns > 0);
      view.health.textContent = number.format(unit.health) + '/' + number.format(unit.maxHealth);
      view.meter.value = unit.health;
      view.buffs.textContent = Object.entries(unit.buffs)
        .map(([stat, amount]) => '+' + number.format(amount) + '% ' + statNames[stat]).join(' · ');
      view.effect.textContent = revived ? 'Воскрешён' : healing ? '+' + number.format(healing) :
        impact ? '−' + number.format(impact) : unit.petrifiedTurns > 0 ? 'Камень' : '';
      view.effect.classList.toggle('battle-heal', Boolean(revived || healing));
    }
  }

  for (const ally of allies) {
    applyEntrySkill(ally, allies);
    if (ally.heroId === 'elara') record('Элара — «Чары Мистика»: союзникам +50% магической атаки.');
  }
  updateCards();
  await wait(turnDelay);

  for (let round = 1; round <= 100 && !signal.aborted; round++) {
    for (let i = 0; i < Math.max(allies.length, enemies.length) && !signal.aborted; i++) {
      for (const [actor, team, targets] of [[allies[i], allies, enemies], [enemies[i], enemies, allies]]) {
        if (signal.aborted || !allies.some(alive) || !enemies.some(alive)) break;
        if (!actor || !alive(actor)) continue;
        const turn = resolveHeroTurn(actor, team, targets);
        status.textContent = 'Раунд ' + round + ' · ' + actor.name;
        for (const message of describeTurn(actor, turn)) record(message);
        updateCards(actor, turn);
        await wait(turnDelay);
        if (!signal.aborted) updateCards();
      }
      if (!allies.some(alive) || !enemies.some(alive)) break;
    }
    if (!allies.some(alive) || !enemies.some(alive)) break;
  }
  if (signal.aborted) return;
  const result = !allies.some(alive) ? 'Поражение' : !enemies.some(alive) ? 'Победа' : 'Ничья';
  status.textContent = result;
  record(result + '.');
  retry.hidden = false;
}
