import { animateUntilAbort, cardCenter, heroSkillMotion } from './hero-skill-motion.mjs?v=2';
import { playAshFlame3D } from './ash-flame-3d.mjs?v=1';
import { applyEntrySkill, heroSkills, resolveHeroTurn } from './combat-rules.mjs?v=10';

const statNames = {
  health: 'здоровье',
  physicalAttack: 'физ. атака',
  magicAttack: 'маг. атака',
  physicalDefense: 'физ. защита',
  magicDefense: 'маг. защита',
};
const number = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0, useGrouping: false });
const alive = unit => unit.onBoard && unit.health > 0;
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

const attackEffects = {
  darian: 'steel',
  silvan: 'life',
  grum: 'earth',
  brokk: 'gold',
  karga: 'rage',
  chitin: 'spark',
  thornfang: 'thorn',
  abyssal: 'tide',
  cindermaw: 'fire',
  kharven: 'fire',
};
const battleEffects = {
  magic: 'arcane',
  ward: 'shield',
  taunt: 'shield',
  heal: 'life',
  revive: 'revive',
  reflect: 'rage',
  stone: 'stone',
  health: 'gold',
};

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
  const effects = document.createElement('div');
  effects.className = 'battle-card-effects';
  effects.hidden = true;
  effects.setAttribute('aria-hidden', 'true');
  card.append(portrait, name, meter, health, buffs, effect, effects);
  return { card, health, meter, buffs, effect, effects };
}

function entrySkill(unit) {
  const active = heroSkills[unit.heroId]?.active;
  return active?.entryStats ? active : undefined;
}

function entryMessage(unit, skill) {
  if (skill.entryStats.includes('skillChance')) {
    return unit.name + ' — «' + skill.name + '»: союзникам +' + skill.amount + ' п. п. к шансу навыка.';
  }
  const stats = skill.entryStats.includes('health') ? 'ко всем характеристикам' : 'магической атаки';
  return unit.name + ' — «' + skill.name + '»: союзникам +' + skill.amount + '% ' + stats + '.';
}

function reactionHits(turn) {
  return turn.hits.flatMap(hit => hit.reflection ? [hit, hit.reflection] : [hit]);
}

function describeTurn(actor, turn) {
  const messages = [];
  if (turn.skipped) return [actor.name + ' пропускает ход из-за окаменения.'];
  for (const unit of turn.revived) {
    messages.push(actor.name + ' — «Зов из бездны»: воскрешён ' + unit.name + '.');
    const skill = entrySkill(unit);
    if (skill) messages.push(entryMessage(unit, skill));
  }
  if (turn.petrified) {
    messages.push(actor.name + ' — «Проклятие окаменения»: ' + turn.petrified.name + ' пропустит ход.');
  }
  if (turn.healed > 0) {
    const skill = heroSkills[actor.heroId][actor.heroId === 'silvan' ? 'active' : 'passive'];
    messages.push(actor.name + ' — «' + skill.name + '»: +' + number.format(turn.healed) + ' здоровья.');
  }
  if (turn.teamHealing) {
    const restored = [...turn.teamHealing].map(([unit, amount]) => unit.name + ' +' + number.format(amount));
    messages.push(actor.name + ' — «' + turn.skillName + '»: ' +
      (restored.length ? restored.join(', ') + ' здоровья.' : 'у союзников полное здоровье.'));
  }
  for (const hit of reactionHits(turn)) {
    if (hit.selfBuff) messages.push(hit.target.name + ' — «' + heroSkills.kharven.passive.name + '»: +5% ко всем характеристикам.');
    if (hit.deathCurse) messages.push(hit.target.name + ' — «' + heroSkills.neris.passive.name + '»: врагам −10% ко всем характеристикам.');
  }
  const action = turn.skillName ?? 'Обычный удар';
  if (turn.hits.length) {
    const kind = turn.attackType === 'magic' ? 'маг.' : 'физ.';
    const damage = turn.hits.map(hit => hit.target.name + ' −' + number.format(hit.damage)).join(', ');
    messages.push(actor.name + ' — «' + action + '»: ' + damage + ' (' + kind + ' урон).');
  }
  if (turn.guarded && (turn.hits.length || turn.petrified)) {
    messages.push('Охрана — «Прикрытие»: защищает главного монстра.');
  }
  for (const hit of turn.hits) {
    if (turn.taunted) {
      const taunt = heroSkills[hit.target.heroId].passive.name;
      messages.push(hit.target.name + ' — «' + taunt + '»: принимает удар на себя.');
    }
    if (hit.guardBuff) messages.push('Грум — «Стойкость отряда»: союзникам +5% к обеим защитам.');
    if (hit.reflected) messages.push('Карга — «Ответный удар»: отражает ' + number.format(hit.reflected) + ' урона.');
    if (hit.revived) {
      messages.push('Элара — «Второе дыхание»: воскресает с полным здоровьем.');
      messages.push('Элара — «Чары Мистика»: союзникам +50% магической атаки.');
    }
  }
  return messages;
}

function triggeredSkills(actor, turn) {
  const skills = new Set();
  if (turn.skillName) skills.add(turn.skillName);
  if (turn.revived.length) skills.add('Зов из бездны');
  for (const unit of turn.revived) {
    const skill = entrySkill(unit);
    if (skill) skills.add(skill.name);
  }
  if (turn.healed > 0 && actor.heroId === 'obsidian') skills.add(heroSkills.obsidian.passive.name);
  if (turn.guarded && (turn.hits.length || turn.petrified)) skills.add('Прикрытие');
  for (const hit of turn.hits) {
    if (turn.taunted) skills.add(heroSkills[hit.target.heroId].passive.name);
    if (hit.guardBuff) skills.add('Стойкость отряда');
    if (hit.reflected) skills.add('Ответный удар');
    if (hit.revived) {
      skills.add('Второе дыхание');
      skills.add('Чары Мистика');
    }
  }
  for (const hit of reactionHits(turn)) {
    if (hit.selfBuff) skills.add(heroSkills.kharven.passive.name);
    if (hit.deathCurse) skills.add(heroSkills.neris.passive.name);
  }
  return [...skills];
}

async function playAttackMotion(field, source, targets, type, empowered, signal, theme) {
  const ashFlame = theme === 'fire';
  const animate = (element, frames, options) => animateUntilAbort(element, frames, options, signal);

  if (!targets.length) return;
  const [x, y] = cardCenter(source);
  if (ashFlame && await playAshFlame3D(field, [x, y], targets.map(cardCenter), signal)) return;
  if (type === 'physical') {
    const [tx, ty] = cardCenter(targets[0]);
    const distance = Math.hypot(tx - x, ty - y);
    const factor = Math.min(.24, 60 / Math.max(1, distance));
    await animate(source, [
      { transform: 'translate(0, 0)' },
      { transform: 'translate(' + (tx - x) * factor + 'px,' + (ty - y) * factor + 'px)', offset: .55 },
      { transform: 'translate(0, 0)' },
    ], { duration: 320, easing: 'ease-out' });
    return;
  }
  const bounds = field.getBoundingClientRect();
  async function fireBurst(px, py, phase) {
    const burst = document.createElement('span');
    burst.className = 'battle-fire-burst battle-fire-' + phase;
    burst.setAttribute('aria-hidden', 'true');
    burst.style.left = px - bounds.left + 'px';
    burst.style.top = py - bounds.top + 'px';
    field.append(burst);
    const charge = phase === 'charge';
    try {
      await animate(burst, [
        { transform: 'translate(-50%, -50%) scale(.35)', opacity: 0 },
        { transform: 'translate(-50%, -50%) scale(.9)', opacity: 1, offset: .45 },
        { transform: 'translate(-50%, -50%) scale(' + (charge ? '1.1' : '1.55') + ')', opacity: .05 },
      ], { duration: charge ? 170 : 250, easing: 'ease-out' });
    } finally {
      burst.remove();
    }
  }

  if (ashFlame) {
    await fireBurst(x, y, 'charge');
    if (signal.aborted) return;
  }
  await Promise.all(targets.map(async target => {
    const [tx, ty] = cardCenter(target);
    const projectile = document.createElement('span');
    projectile.className = empowered ? 'battle-projectile battle-projectile-skill' : 'battle-projectile';
    if (theme) projectile.dataset.theme = theme;
    if (ashFlame) projectile.classList.add('battle-firebolt');
    projectile.setAttribute('aria-hidden', 'true');
    projectile.style.left = x - bounds.left + 'px';
    projectile.style.top = y - bounds.top + 'px';
    field.append(projectile);
    const dx = tx - x;
    const dy = ty - y;
    const angle = Math.atan2(dy, dx) * 180 / Math.PI;
    const translate = (a, b) => 'translate(' + a + 'px,' + b + 'px) translate(-50%,-50%) rotate(' + angle + 'deg)';
    try {
      await animate(projectile, [
        { transform: translate(0, 0) + ' scale(.65)', opacity: .45 },
        { transform: translate(dx * .48 + (ashFlame ? dx * .16 : 0), dy * .48) + ' scale(1.1)', opacity: 1, offset: .48 },
        { transform: translate(dx, dy) + ' scale(.8)', opacity: 1 },
      ], { duration: ashFlame ? 290 : 360, easing: 'ease-in' });
    } finally {
      projectile.remove();
    }
    if (ashFlame && !signal.aborted) await fireBurst(tx, ty, 'impact');
  }));
}

export async function playCampaignBattle(screen, allies, enemies, signal, awardVictory) {
  const allyRow = screen.querySelector('#battle-allies');
  const enemyRow = screen.querySelector('#battle-enemies');
  const status = screen.querySelector('#battle-turn');
  const retry = screen.querySelector('#battle-retry');
  const log = screen.querySelector('#battle-log');
  const field = screen.querySelector('.battle-field');
  const skillEffect = screen.querySelector('#battle-skill-effect');
  const motion = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  const skillMotion = heroSkillMotion(field, signal);
  const views = new Map([...allies, ...enemies].map(unit => [unit, makeCard(unit)]));
  const impactDelay = motion ? 390 : 180;
  allyRow.replaceChildren(...allies.map(unit => views.get(unit).card));
  enemyRow.classList.toggle('four-guards', enemies.length === 5);
  enemyRow.replaceChildren(...enemies.map(unit => views.get(unit).card));
  log.closest('details').open = false;
  log.replaceChildren();
  retry.hidden = true;
  status.textContent = 'Бой начинается';
  skillEffect.hidden = true;

  function record(message) {
    const line = document.createElement('li');
    line.textContent = message;
    log.prepend(line);
    if (log.children.length > 120) log.lastElementChild.remove();
  }

  function showSkillEffect(names) {
    skillEffect.hidden = !names.length;
    skillEffect.replaceChildren(...names.map(name => {
      const label = document.createElement('span');
      label.textContent = name;
      return label;
    }));
    if (motion && names.length) {
      skillEffect.animate([{ opacity: .3 }, { opacity: 1 }], { duration: 180 });
    }
  }

  function showCardEffects(effectsByUnit) {
    for (const [unit, theme] of effectsByUnit) {
      const holder = views.get(unit).effects;
      holder.dataset.theme = theme;
      holder.hidden = false;
    }
  }

  function collectEffects() {
    const effects = new Map();
    return {
      effects,
      add(unit, theme) {
        if (!effects.has(unit)) effects.set(unit, theme);
      },
    };
  }

  function updateCards(actor, turn, pendingHealing = false) {
    for (const [unit, view] of views) {
      if (!turn) view.effects.hidden = true;
      const hit = turn?.hits.find(entry => entry.target === unit);
      const impact = hit?.damage || (unit === actor ? turn?.hits.reduce((sum, entry) => sum + entry.reflected, 0) : 0);
      const revived = hit?.revived || turn?.revived.includes(unit);
      const healing = turn?.teamHealing?.get(unit) ?? (unit === actor ? turn?.healed ?? 0 : 0);
      view.card.classList.toggle('battle-dead', !alive(unit));
      if (!alive(unit)) skillMotion.clearStone(view.card);
      view.card.classList.toggle('battle-acting', unit === actor && !turn?.skipped);
      view.card.classList.toggle('battle-hit', Boolean(hit?.damage || impact));
      view.card.classList.toggle('battle-skill-hit', Boolean(hit && turn.skillTriggered));
      view.card.classList.toggle('battle-petrified', unit.petrifiedTurns > 0);
      const shownHealth = unit.health - (pendingHealing ? healing : 0);
      const healthRatio = shownHealth / unit.maxHealth;
      const percent = Math.round(healthRatio * 100);
      view.health.textContent = healthRatio > 0 && percent === 0 ? '<1%' :
        healthRatio < 1 && percent === 100 ? '>99%' : percent + '%';
      view.meter.max = unit.maxHealth;
      view.meter.value = shownHealth;
      const allBonus = unit.buffs.health ?? 0;
      const signed = amount => (amount > 0 ? '+' : '−') + number.format(Math.abs(amount));
      const bonuses = allBonus ? [signed(allBonus) + '% ко всем'] : [];
      for (const [stat, amount] of Object.entries(unit.buffs)) {
        if (stat === 'skillChance') {
          bonuses.push(signed(amount) + ' п. п. к шансу');
        } else {
          const extra = amount - allBonus;
          if (extra) bonuses.push(signed(extra) + '% ' + statNames[stat]);
        }
      }
      view.buffs.textContent = bonuses.join(' · ');
      view.effect.textContent = revived ? 'Воскрешён' : healing && !pendingHealing ? '+' + number.format(healing) :
        impact ? '−' + number.format(impact) : unit.petrifiedTurns > 0 ? 'Камень' : '';
      view.effect.classList.toggle('battle-heal', Boolean(revived || (healing && !pendingHealing)));
    }
  }

  const entry = collectEffects();
  const entryNames = [];
  for (const ally of allies) {
    const active = applyEntrySkill(ally, allies);
    const passive = heroSkills[ally.heroId]?.passive;
    if (active) {
      record(entryMessage(ally, active));
      entryNames.push(active.name);
      for (const unit of allies) entry.add(unit, battleEffects.magic);
    }
    if (ally.heroId === 'brokk' || passive?.stat) {
      entryNames.push(passive.name);
      entry.add(ally, ally.heroId === 'brokk' ? battleEffects.health : attackEffects[ally.heroId]);
    }
  }
  updateCards();
  showSkillEffect(entryNames);
  showCardEffects(entry.effects);
  const entrySources = allies.filter(unit => alive(unit) && entrySkill(unit));
  if (motion && entrySources.length) {
    const cards = allies.filter(alive).map(unit => views.get(unit).card);
    for (const unit of entrySources) {
      await skillMotion.enchant(views.get(unit).card, cards);
      if (signal.aborted) return;
    }
  } else {
    await wait(entryNames.length ? 820 : impactDelay);
  }

  for (let round = 1; round <= 100 && !signal.aborted; round++) {
    for (let i = 0; i < Math.max(allies.length, enemies.length) && !signal.aborted; i++) {
      for (const [actor, team, targets] of [[allies[i], allies, enemies], [enemies[i], enemies, allies]]) {
        if (signal.aborted || !allies.some(alive) || !enemies.some(alive)) break;
        if (!actor || !alive(actor)) continue;
        const turn = resolveHeroTurn(actor, team, targets);
        status.textContent = 'Раунд ' + round + ' · ' + actor.name;
        const names = triggeredSkills(actor, turn);
        showSkillEffect(names);
        const attack = turn.skillTriggered && attackEffects[actor.heroId];
        if (attack) showCardEffects(new Map([[actor, attack]]));
        const source = views.get(actor).card;
        const firstHit = turn.hits[0];
        const firstTarget = firstHit && views.get(firstHit.target).card;
        if (motion && turn.skipped) await skillMotion.shatter(source);
        if (motion && turn.petrified) await skillMotion.petrify(source, views.get(turn.petrified).card);
        if (signal.aborted) return;
        if (motion && firstHit) {
          if (turn.taunted && firstHit.target.heroId === 'darian') {
            await skillMotion.guard(source, firstTarget);
          } else if (actor.heroId === 'silvan') {
            await skillMotion.silvanShot(source, firstTarget, turn.skillTriggered);
          } else {
            const cards = turn.hits.map(hit => views.get(hit.target).card);
            const theme = attack || undefined;
            await playAttackMotion(field, source, cards, turn.attackType, turn.skillTriggered, signal, theme);
          }
          if (signal.aborted) return;
        }
        for (const message of describeTurn(actor, turn)) record(message);
        const pendingHealing = motion && (turn.healed > 0 || turn.teamHealing?.size > 0);
        updateCards(actor, turn, pendingHealing);
        const turnEffects = collectEffects();
        if (attack) turnEffects.add(actor, attack);
        if (turn.healed) turnEffects.add(actor, battleEffects.heal);
        for (const unit of turn.teamHealing?.keys() ?? []) turnEffects.add(unit, battleEffects.heal);
        for (const hit of reactionHits(turn)) {
          if (hit.selfBuff) turnEffects.add(hit.target, 'fire');
          if (hit.deathCurse) {
            const cursed = team.includes(hit.target) ? targets : team;
            for (const unit of cursed.filter(alive)) turnEffects.add(unit, 'rage');
          }
        }
        if (turn.petrified) {
          turnEffects.add(actor, battleEffects.stone);
          turnEffects.add(turn.petrified, battleEffects.stone);
        }
        if (turn.revived.length) turnEffects.add(actor, battleEffects.revive);
        for (const unit of turn.revived) turnEffects.add(unit, battleEffects.revive);
        for (const hit of turn.hits) {
          if (attack) turnEffects.add(hit.target, attack);
          if (turn.taunted) turnEffects.add(hit.target, battleEffects.taunt);
          if (hit.revived) turnEffects.add(hit.target, battleEffects.revive);
          if (hit.reflected) {
            turnEffects.add(hit.target, battleEffects.reflect);
            turnEffects.add(actor, battleEffects.reflect);
          }
        }
        if (turn.hits.some(hit => hit.guardBuff)) {
          for (const unit of targets.filter(alive)) turnEffects.add(unit, battleEffects.ward);
        }
        if (turn.revived.some(entrySkill)) {
          for (const unit of team.filter(alive)) turnEffects.add(unit, battleEffects.magic);
        }
        if (turn.hits.some(hit => hit.revived)) {
          for (const unit of targets.filter(alive)) turnEffects.add(unit, battleEffects.magic);
        }
        showCardEffects(turnEffects.effects);
        if (motion) {
          if (firstHit && actor.heroId === 'darian' && turn.skillTriggered) {
            await skillMotion.slash(firstTarget);
          }
          if (firstHit && actor.heroId === 'grum' && turn.skillTriggered) {
            await skillMotion.heavy(firstTarget);
          }
          if (firstHit && actor.heroId === 'silvan') {
            const impact = skillMotion.silvanImpact(firstTarget, turn.skillTriggered);
            await Promise.all([impact, turn.healed > 0 ? skillMotion.drain(source, firstTarget) : null]);
          }
          if (pendingHealing) {
            const recipients = turn.teamHealing ? [...turn.teamHealing.keys()] : [actor];
            await Promise.all(recipients.map((unit, i) => skillMotion.heal(views.get(unit).card, () => {
              if (i === 0) updateCards(actor, turn);
            })));
          }
          const guard = turn.hits.find(hit => hit.guardBuff);
          if (guard) {
            await skillMotion.fortify(views.get(guard.target).card, targets.filter(alive).map(unit => views.get(unit).card));
          }
          for (const hit of turn.hits) {
            if (!hit.revived || hit.target.heroId !== 'elara') continue;
            const revivedCard = views.get(hit.target).card;
            await skillMotion.revive(revivedCard);
            await skillMotion.enchant(revivedCard, targets.filter(alive).map(unit => views.get(unit).card));
          }
          for (const unit of turn.revived) {
            if (entrySkill(unit)) {
              await skillMotion.enchant(views.get(unit).card, team.filter(alive).map(ally => views.get(ally).card));
            }
          }
        }
        if (signal.aborted) return;
        await wait(names.length ? 660 : impactDelay);
        if (!signal.aborted) updateCards();
      }
      if (!allies.some(alive) || !enemies.some(alive)) break;
    }
    if (!allies.some(alive) || !enemies.some(alive)) break;
  }
  if (signal.aborted) return;
  const result = !allies.some(alive) ? 'Поражение' : !enemies.some(alive) ? 'Победа' : 'Ничья';
  const reward = result === 'Победа' ? awardVictory() : '';
  const outcome = reward ? result + ' · ' + reward : result;
  status.textContent = outcome;
  showSkillEffect([]);
  record(outcome + '.');
  retry.hidden = false;
}
