export const darianSkills = {
  passive: { name: 'Вызов стража', chance: 100 },
  active: { name: 'Мощный удар', chance: 70, attackPercent: 110, type: 'physical' },
};

export function redirectEnemyAttack(target, defenders) {
  return defenders.find(unit => unit.heroId === 'darian' && unit.onBoard && unit.health > 0) ?? target;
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

export const heroSkills = {
  darian: {
    passive: { ...darianSkills.passive, icon: 'shield', description: 'Пытается получить удар первым.' },
    active: { ...darianSkills.active, icon: 'sword', description: 'Наносит физический урон силой 110%.' },
  },
  elara: {
    active: { name: 'Чары Мистика', chance: 100, amount: 50, icon: '✦',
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
    passive: { name: 'Стойкость отряда', chance: 60, amount: 5, icon: 'shield',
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
    passive: { name: 'Каменное восстановление', chance: 40, amount: 60, icon: '✚',
      description: 'В свой ход восстанавливает 60% максимального здоровья.' },
  },
};

const isOnBoard = unit => unit.onBoard && unit.health > 0;
const triggers = (skill, random) => random() * 100 < skill.chance;

export function createBattleUnit(heroId, stats, baseHealth = stats.health) {
  const bonusHealth = heroId === 'brokk' ? baseHealth * heroSkills.brokk.passive.amount / 100 : 0;
  const maxHealth = stats.health + bonusHealth;
  return { heroId, stats: { ...stats }, maxHealth, health: maxHealth, onBoard: true, buffs: {}, petrifiedTurns: 0 };
}

function buffAllies(allies, stats, amount) {
  for (const ally of allies.filter(isOnBoard)) {
    for (const stat of stats) ally.buffs[stat] = (ally.buffs[stat] ?? 0) + amount;
  }
}

export function applyEntrySkill(unit, allies) {
  if (unit.heroId === 'elara' && isOnBoard(unit)) {
    buffAllies(allies, ['magicAttack'], heroSkills.elara.active.amount);
  }
}

export function effectiveStats(unit) {
  const stats = { ...unit.stats, health: unit.maxHealth };
  for (const [stat, percentage] of Object.entries(unit.buffs)) {
    stats[stat] = stats[stat] * (100 + percentage) / 100;
  }
  return stats;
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
    triggers(heroSkills.karga.passive, random);
  const before = target.health;
  target.health = Math.max(reflect ? 1 : 0, before - amount);
  const damage = before - target.health;
  if (target.heroId === 'grum' && triggers(heroSkills.grum.passive, random)) {
    buffAllies(defenders, ['physicalDefense', 'magicDefense'], heroSkills.grum.passive.amount);
  }

  const revived = target.heroId === 'elara' && target.health === 0 && triggers(heroSkills.elara.passive, random);
  if (revived) {
    target.health = target.maxHealth;
    target.petrifiedTurns = 0;
    applyEntrySkill(target, defenders);
  }
  if (reflect) receiveBattleDamage(attacker, amount, attackers, null, [], random);
  return { damage, reflected: reflect ? amount : 0, revived };
}

export function resolveHeroTurn(unit, allies, enemies, random = Math.random) {
  const turn = { skipped: false, skillTriggered: false, healed: 0, hits: [] };
  if (!isOnBoard(unit)) return turn;
  if (unit.petrifiedTurns > 0) {
    unit.petrifiedTurns--;
    turn.skipped = true;
    return turn;
  }
  if (unit.heroId === 'obsidian' && unit.health < unit.maxHealth && triggers(heroSkills.obsidian.passive, random)) {
    turn.healed = heal(unit, unit.maxHealth * heroSkills.obsidian.passive.amount / 100);
  }
  const targets = enemies.filter(isOnBoard);
  if (!targets.length) return turn;
  const taunt = redirectEnemyAttack(null, targets);
  const target = taunt ?? targets[0];
  const active = heroSkills[unit.heroId]?.active;
  turn.skillTriggered = Boolean(active && unit.heroId !== 'elara' && triggers(active, random));
  if (unit.heroId === 'obsidian' && turn.skillTriggered) {
    target.petrifiedTurns = 1;
    turn.petrified = target;
    return turn;
  }
  const attackType = active?.type ?? 'physical';
  const attackPercent = turn.skillTriggered ? active.attackPercent : 100;
  const victims = turn.skillTriggered && active.targets && !taunt ? targets.slice(0, active.targets) : [target];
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
