export const darianSkills = {
  passive: { name: 'Вызов стража', chance: 100, taunt: true },
  active: { name: 'Мощный удар', chance: 70, attackPercent: 110, type: 'physical' },
};

export function redirectEnemyAttack(target, defenders) {
  return defenders.find(unit => heroSkills[unit.heroId]?.passive?.taunt && isOnBoard(unit)) ?? target;
}

export function attackDamage(attackerStats, defenderStats, type, attackPercent = 100) {
  const attack = attackerStats[type + 'Attack'];
  const defense = defenderStats[type + 'Defense'];
  return Math.max(0, attack * attackPercent / 100 - defense);
}

export function resolveDarianAttack(attackerStats, defenderStats, random = Math.random) {
  const skill = darianSkills.active;
  const skillTriggered = random() * 100 < skill.chance;
  const damage = attackDamage(attackerStats, defenderStats, skill.type, skillTriggered ? skill.attackPercent : 100);
  return { skillTriggered, damage };
}

const allStats = ['health', 'physicalAttack', 'magicAttack', 'physicalDefense', 'magicDefense'];

export const heroSkills = {
  aerina: {
    active: { name: 'Благословение рассвета', chance: 100, amount: 10, entryStats: allStats, icon: '✦',
      description: 'При выходе на поле даёт всем союзникам +10% ко всем итоговым характеристикам. Усиления складываются.' },
  },
  veyron: {
    active: { name: 'Завет созвездий', chance: 100, amount: 25, entryStats: allStats, icon: '✧',
      description: 'При выходе на поле даёт всем союзникам +25% ко всем итоговым характеристикам. Усиления складываются.' },
  },
  kharven: {
    active: { name: 'Пламя пролома', chance: 75, attackPercent: 135, type: 'magic', targets: Infinity,
      ignoresTaunt: true, ignoresGuards: true, icon: '✷',
      description: 'Наносит всем противникам 135% магического урона, обходя прикрытие охраны.' },
    passive: { name: 'Закалка пламенем', chance: 35, amount: 5, icon: '◆',
      description: 'Получив урон, повышает все свои итоговые характеристики на 5%. Усиления складываются.' },
  },
  neris: {
    active: { name: 'Источник жизни', chance: 75, healTeam: 25, icon: '✚',
      description: 'Восстанавливает всем живым союзникам 25% их максимального здоровья.' },
    passive: { name: 'Последнее проклятие', chance: 100, amount: 10, icon: '◆',
      description: 'При каждой гибели снижает все характеристики живых противников на 10%. Ослабления складываются.' },
  },
  astrel: {
    active: { name: 'Звёздное предзнаменование', chance: 100, amount: 20, entryStats: ['skillChance'], icon: '✧',
      description: 'При выходе на поле повышает шанс срабатывания навыков союзников на 20 п. п., максимум до 100%. Усиления складываются.' },
  },
  darian: {
    passive: { ...darianSkills.passive, icon: 'shield', description: 'Пытается получить удар первым.' },
    active: { ...darianSkills.active, icon: 'sword', description: 'Наносит физический урон силой 110%.' },
  },
  elara: {
    active: { name: 'Чары Мистика', chance: 100, amount: 50, type: 'magic', entryStats: ['magicAttack'], icon: '✦',
      description: 'При выходе на поле даёт союзникам +50% магической атаки. Бафы суммируются.' },
    passive: { name: 'Второе дыхание', chance: 10, icon: '✚',
      description: 'При гибели воскресает с полным здоровьем.' },
  },
  silvan: {
    active: { name: 'Пожирание плоти', chance: 70, attackPercent: 80, type: 'magic', icon: '◈',
      description: 'Наносит дальний магический урон силой 80% и лечится на величину нанесённого урона.' },
  },
  grum: {
    active: { name: 'Тяжёлый удар', chance: 70, attackPercent: 110, type: 'physical', icon: 'sword',
      description: 'Наносит физический урон силой 110%.' },
    passive: { name: 'Стойкость отряда', chance: 40, amount: 5, icon: 'shield',
      description: 'Получив урон, даёт союзникам +5% к обеим защитам. Бафы суммируются.' },
  },
  brokk: {
    active: { name: 'Размашистый удар', chance: 60, attackPercent: 90, type: 'physical', targets: 4, icon: 'sword',
      description: 'Наносит физический урон силой 90% до четырёх противников.' },
    passive: { name: 'Крепость гнома', chance: 100, amount: 50, icon: '✚',
      description: 'Получает +50% здоровья от базового значения.' },
  },
  karga: {
    active: { name: 'Яростный удар', chance: 70, attackPercent: 110, type: 'physical', icon: 'sword',
      description: 'Наносит физический урон силой 110%.' },
    passive: { name: 'Ответный удар', chance: 50, icon: '↶',
      description: 'Отражает весь урон в атакующего. При смертельном ударе остаётся с 1 здоровьем.' },
  },
  obsidian: {
    active: { name: 'Проклятие окаменения', chance: 40, icon: '◆',
      description: 'Цель не атакует и не применяет навыки один ход.' },
    passive: { name: 'Лечение', chance: 40, amount: 60, icon: '✚',
      description: 'В свой ход восстанавливает 60% максимального здоровья.' },
  },
  morrak: {
    passive: { name: 'Зов из бездны', chance: 50, icon: '✚',
      description: 'В свой ход воскрешает всех погибших союзников.' },
  },
  chitin: {
    active: { name: 'Хитиновый разряд', chance: 70, attackPercent: 110, type: 'magic', targets: 2, icon: '✦',
      description: 'Наносит магический урон силой 110% двум противникам.' },
    passive: { name: 'Хитиновый резонанс', chance: 100, amount: 15, stat: 'magicAttack', icon: '◈',
      description: 'Повышает свою магическую атаку на 15% от итогового значения.' },
  },
  thornfang: {
    active: { name: 'Хватка шипов', chance: 70, attackPercent: 100, type: 'magic', targets: 3, icon: '✦',
      description: 'Наносит магический урон силой 100% трём противникам.' },
    passive: { name: 'Сила терний', chance: 100, amount: 15, stat: 'magicAttack', icon: '◈',
      description: 'Повышает свою магическую атаку на 15% от итогового значения.' },
  },
  abyssal: {
    active: { name: 'Удар глубин', chance: 70, attackPercent: 120, type: 'physical', targets: Infinity, icon: 'sword',
      description: 'Наносит всем противникам физический урон силой 120%.' },
    passive: { name: 'Ярость глубин', chance: 100, amount: 20, stat: 'physicalAttack', icon: '◆',
      description: 'Повышает свою физическую атаку на 20% от итогового значения.' },
  },
  cindermaw: {
    active: { name: 'Пепельное пламя', chance: 70, attackPercent: 120, type: 'magic', targets: Infinity, icon: '✦',
      description: 'Наносит всем противникам магический урон силой 120%.' },
    passive: { name: 'Жар пепла', chance: 100, amount: 20, stat: 'magicAttack', icon: '◈',
      description: 'Повышает свою магическую атаку на 20% от итогового значения.' },
  },
};

const isOnBoard = unit => unit.onBoard && unit.health > 0;
const triggers = (skill, unit, random) => random() * 100 < Math.min(100, skill.chance + (unit.buffs.skillChance ?? 0));

export function createBattleUnit(heroId, stats, baseHealth = stats.health) {
  const bonusHealth = heroId === 'brokk' ? baseHealth * heroSkills.brokk.passive.amount / 100 : 0;
  const maxHealth = stats.health + bonusHealth;
  const passive = heroSkills[heroId]?.passive;
  const buffs = passive?.stat ? { [passive.stat]: passive.amount } : {};
  return { heroId, stats: { ...stats }, baseMaxHealth: maxHealth, maxHealth, health: maxHealth, onBoard: true, buffs, petrifiedTurns: 0 };
}

function buffAllies(allies, stats, amount) {
  for (const ally of allies.filter(isOnBoard)) {
    for (const stat of stats) ally.buffs[stat] = (ally.buffs[stat] ?? 0) + amount;
    if (stats.includes('health')) {
      const maxHealth = Math.max(1, ally.baseMaxHealth * (100 + ally.buffs.health) / 100);
      if (maxHealth < ally.maxHealth) ally.health *= maxHealth / ally.maxHealth;
      else ally.health += maxHealth - ally.maxHealth;
      ally.maxHealth = maxHealth;
    }
  }
}

export function applyEntrySkill(unit, allies) {
  const skill = heroSkills[unit.heroId]?.active;
  if (!skill?.entryStats || !isOnBoard(unit)) return;
  buffAllies(allies, skill.entryStats, skill.amount);
  return skill;
}

export function effectiveStats(unit) {
  const stats = { ...unit.stats, health: unit.maxHealth };
  for (const [stat, percentage] of Object.entries(unit.buffs)) {
    if (stat !== 'health' && stat !== 'skillChance') stats[stat] = stats[stat] * Math.max(0, 100 + percentage) / 100;
  }
  return stats;
}

function revive(unit) {
  unit.health = unit.maxHealth;
  unit.petrifiedTurns = 0;
}

function heal(unit, amount) {
  if (!isOnBoard(unit)) return 0;
  const restored = Math.min(amount, unit.maxHealth - unit.health);
  unit.health += restored;
  return restored;
}

export function receiveBattleDamage(target, amount, defenders, attacker, attackers, random = Math.random) {
  if (!isOnBoard(target) || amount <= 0) return { damage: 0, reflected: 0, revived: false };
  const reflect = target.heroId === 'karga' && attacker && isOnBoard(attacker) &&
    triggers(heroSkills.karga.passive, target, random);
  const before = target.health;
  target.health = Math.max(reflect ? 1 : 0, before - amount);
  const damage = before - target.health;
  const guardBuff = target.heroId === 'grum' && triggers(heroSkills.grum.passive, target, random);
  if (guardBuff) {
    buffAllies(defenders, ['physicalDefense', 'magicDefense'], heroSkills.grum.passive.amount);
  }

  const revived = target.heroId === 'elara' && target.health === 0 && triggers(heroSkills.elara.passive, target, random);
  if (revived) {
    revive(target);
    applyEntrySkill(target, defenders);
  }
  const selfBuff = target.heroId === 'kharven' && damage > 0 && isOnBoard(target) &&
    triggers(heroSkills.kharven.passive, target, random);
  if (selfBuff) buffAllies([target], allStats, heroSkills.kharven.passive.amount);
  const deathCurse = target.heroId === 'neris' && target.health === 0;
  if (deathCurse) buffAllies(attackers, allStats, -heroSkills.neris.passive.amount);

  const reflection = reflect ? { target: attacker, ...receiveBattleDamage(attacker, amount, attackers, null, defenders, random) } : null;
  return { damage, reflected: reflect ? amount : 0, revived, guardBuff, selfBuff, deathCurse, reflection };
}

export function resolveHeroTurn(unit, allies, enemies, random = Math.random) {
  const turn = { skipped: false, skillTriggered: false, healed: 0, revived: [], hits: [] };
  if (!isOnBoard(unit)) return turn;
  if (unit.petrifiedTurns > 0) {
    unit.petrifiedTurns--;
    turn.skipped = true;
    return turn;
  }
  if (unit.heroId === 'morrak') {
    const fallen = allies.filter(ally => ally.onBoard && ally.health <= 0);
    if (fallen.length && triggers(heroSkills.morrak.passive, unit, random)) {
      for (const ally of fallen) revive(ally);
      for (const ally of fallen) applyEntrySkill(ally, allies);
      turn.revived = fallen;
    }
  }
  if (unit.heroId === 'obsidian' && unit.health < unit.maxHealth && triggers(heroSkills.obsidian.passive, unit, random)) {
    turn.healed = heal(unit, unit.maxHealth * heroSkills.obsidian.passive.amount / 100);
  }
  const targets = enemies.filter(isOnBoard);
  if (!targets.length) return turn;
  const active = unit.activeSkill ?? heroSkills[unit.heroId]?.active;
  turn.skillTriggered = Boolean(active && !active.entryStats && triggers(active, unit, random));
  turn.skillName = turn.skillTriggered ? active.name : null;
  if (turn.skillTriggered && active.healTeam) {
    turn.teamHealing = new Map();
    for (const ally of allies) {
      const amount = heal(ally, ally.maxHealth * active.healTeam / 100);
      if (amount > 0) turn.teamHealing.set(ally, amount);
    }
    return turn;
  }
  const bypassTaunt = turn.skillTriggered && active.ignoresTaunt;
  const taunt = bypassTaunt ? null : redirectEnemyAttack(null, targets);
  const guards = turn.skillTriggered && active.ignoresGuards ? [] : targets.filter(unit => unit.guard);
  const available = guards.length ? guards : targets;
  const randomTarget = unit.heroId === 'campaign-monster' && !turn.skillTriggered && available.length > 1;
  const target = taunt ?? available[randomTarget ? Math.floor(random() * available.length) : 0];
  turn.taunted = Boolean(taunt);
  turn.guarded = !taunt && guards.length > 0;
  if (unit.heroId === 'obsidian' && turn.skillTriggered) {
    target.petrifiedTurns = 1;
    turn.petrified = target;
    return turn;
  }
  const attackType = active?.type ?? 'physical';
  turn.attackType = attackType;
  const attackPercent = turn.skillTriggered ? active.attackPercent : 100;
  const victims = turn.skillTriggered && active.targets && !taunt ? available.slice(0, active.targets) : [target];
  const stats = effectiveStats(unit);
  for (const victim of victims) {
    if (!isOnBoard(unit)) break;
    const amount = attackDamage(stats, effectiveStats(victim), attackType, attackPercent);
    const hit = receiveBattleDamage(victim, amount, enemies, unit, allies, random);
    turn.hits.push({ target: victim, ...hit });
    if (unit.heroId === 'silvan' && turn.skillTriggered) turn.healed = heal(unit, hit.damage);
  }
  return turn;
}
