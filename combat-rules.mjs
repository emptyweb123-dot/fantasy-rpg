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
