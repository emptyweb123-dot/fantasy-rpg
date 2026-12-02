export const heroes = [
  { id: 3, name: 'Рыцарь', role: 'Защитник', hp: 126, power: 24, skill: 'Рунный щит', description: 'Наносит удар и прикрывает самого раненого союзника.' },
  { id: 4, name: 'Громовик', role: 'Удар по отряду', hp: 102, power: 30, skill: 'Цепная молния', description: 'Поражает выбранную цель и задевает остальных врагов.' },
  { id: 5, name: 'Алхимик', role: 'Лекарь', hp: 110, power: 25, skill: 'Зелье жизни', description: 'Наносит удар и лечит самого раненого союзника.' },
];
const foes = [
  { id: 0, name: 'Страж', hp: 73, power: 18 },
  { id: 1, name: 'Провидица', hp: 60, power: 20 },
  { id: 2, name: 'Пиромант', hp: 64, power: 22 },
];
export const stages = [
  { name: 'Каменные ворота', foes: [0, 2], bonus: 0, reward: 45 },
  { name: 'Галерея теней', foes: [0, 1, 2], bonus: 4, reward: 55 },
  { name: 'Ущелье искр', foes: [2, 0, 2], bonus: 13, reward: 65 },
  { name: 'Башня затмения', foes: [1, 2, 1], bonus: 23, reward: 80 },
  { name: 'Тронный зал', foes: [0, 1, 2], bonus: 34, reward: 110 },
];
export const newSave = () => ({ selected: 3, runes: 25, levels: {3:1,4:1,5:1}, cleared: 0 });
export const upgradeCost = level => 25 + (level - 1) * 20;
export function stats(hero, level) {
  return { hp: hero.hp + (level - 1) * 15, power: hero.power + (level - 1) * 5 };
}
const unit = (data, hp, power) => ({...data, hp, max: hp, power, shield: 0});
export function begin(save, stage) {
  if (!stages[stage] || stage > save.cleared) return null;
  const mission = stages[stage];
  const allies = heroes.map(h => {
    const s = stats(h, save.levels[h.id]);
    return unit(h, s.hp, s.power);
  });
  const enemies = mission.foes.map(i => {
    const f = foes[i];
    return unit(f, f.hp + mission.bonus, f.power + Math.floor(mission.bonus / 4));
  });
  return {stage, allies, enemies, captain: allies.findIndex(h => h.id === save.selected),
    target: 0, round: 0, charge: 0, outcome: null, text: 'Выберите цель и разыграйте карту.', hit: [], cast: -1};
}
const alive = units => units.filter(u => u.hp > 0);
function hurt(u, amount) {
  const blocked = Math.min(u.shield, amount);
  u.shield -= blocked;
  const inflicted = Math.min(u.hp, amount - blocked);
  u.hp -= inflicted;
  return inflicted;
}
const weakest = units => alive(units).reduce((a,b) => b.hp / b.max < a.hp / a.max ? b : a);
export function play(b, kind) {
  if (b.outcome || !['strike','guard','skill'].includes(kind)) return false;
  const leader = b.allies[b.captain];
  if (kind === 'skill' && (b.charge < 2 || !leader.hp)) return false;
  const foe = b.enemies[b.target];
  if (!foe?.hp) return false;
  const party = alive(b.allies);
  const attacker = leader.hp ? leader : party[0];
  const support = party.filter(u => u !== attacker).reduce((n,u) => n + Math.round(u.power * .27), 0);
  const words = [];
  b.hit = [];
  b.cast = b.allies.indexOf(attacker);
  if (kind === 'guard') {
    for (const friend of party) friend.shield = Math.max(friend.shield, 17);
    words.push('Отряд поднял щиты');
  } else {
    const damage = hurt(foe, attacker.power + support + (kind === 'skill' ? 12 : 0));
    b.hit.push(b.target);
    words.push(attacker.name + ' наносит ' + damage + ' урона');
  }
  if (kind === 'skill') {
    b.charge = 0;
    if (leader.id === 4) b.enemies.forEach((e,i) => {
      if (e !== foe && e.hp) {
        hurt(e, Math.round(leader.power * .65));
        b.hit.push(i);
      }
    });
    if (leader.id === 3) weakest(b.allies).shield += 30;
    if (leader.id === 5) {
      const ally = weakest(b.allies);
      ally.hp = Math.min(ally.max, ally.hp + 35);
    }
  } else {
    b.charge = Math.min(2,b.charge + 1);
  }
  if (alive(b.enemies).length === 0) {
    b.outcome = 'win';
  } else {
    const living = alive(b.enemies);
    const enemy = living[b.round % living.length];
    const target = party[b.round % party.length];
    words.push(enemy.name + ' отвечает: ' + hurt(target, enemy.power) + ' урона');
    if (alive(b.allies).length === 0) b.outcome = 'loss';
    if (!foe.hp) b.target = b.enemies.findIndex(e => e.hp > 0);
  }
  b.round++;
  b.text = words.join('. ') + '.';
  return true;
}
