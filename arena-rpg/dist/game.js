import { heroes, stages, newSave, upgradeCost, stats, begin, play } from './rules.mjs';

const key = 'arena-runes-save-v1';
const screen = document.querySelector('#screen');
const wallet = document.querySelector('#runes');
const nav = [...document.querySelectorAll('[data-view]')];
let save = load();
let view = 'campaign';
let battle;
let reward = 0;

function load() {
  const fresh = newSave();
  try {
    const value = JSON.parse(localStorage.getItem(key));
    if (!value) return fresh;
    const safeInt = (n,min,max,fallback) => Number.isSafeInteger(n) && n >= min && n <= max ? n : fallback;
    return {
      selected: safeInt(value.selected,3,5,3),
      cleared: safeInt(value.cleared,0,stages.length,0),
      runes: safeInt(value.runes,0,Number.MAX_SAFE_INTEGER,25),
      levels: Object.fromEntries(heroes.map(h => [h.id,safeInt(value.levels?.[h.id],1,10,1)])),
    };
  } catch {
    return fresh;
  }
}
function persist() {
  try { localStorage.setItem(key,JSON.stringify(save)); } catch {
    // Progress stays available in this tab when storage is disabled.
  }
}
const portrait = h => '<img alt="" src="./assets/hero-' + h.id + '.webp">';
const selected = () => heroes.find(h => h.id === save.selected);
function campaign() {
  const h = selected();
  return '<section class="intro"><h2>Кампания</h2><p>Выберите главу и проведите отряд через пять боёв Ордена Затмения.</p></section>' +
    '<div class="campaign-layout"><section class="stages" aria-label="Главы кампании">' +
    stages.map((s,i) => '<button class="stage" data-stage="'+i+'" '+(i>save.cleared?'disabled':'')+
      '><span class="stage-index">'+(i+1)+'</span><span><strong>'+s.name+'</strong><small>'+s.foes.length+' противника · '+s.reward+
      ' рун за первое прохождение</small></span><span class="status">'+(i<save.cleared?'Пройдено':i===save.cleared?'В бой':'Закрыто')+'</span></button>').join('')+
    '</section><aside class="selected">'+portrait(h)+'<div><strong>'+h.name+'</strong><p class="muted">Капитан · ур. '+save.levels[h.id]+
    '</p></div><button class="secondary" data-go="heroes">Сменить</button></aside></div>';
}
function roster() {
  const h = selected(), level = save.levels[h.id], cost = upgradeCost(level), s = stats(h,level);
  return '<section class="intro"><h2>Герои</h2><p>Капитан ведёт отряд и открывает особую карту. Руны за бои повышают уровень героев.</p></section><div class="roster">' +
    heroes.map(g => '<button class="hero" data-hero="'+g.id+'" aria-pressed="'+(g.id===h.id)+'">'+portrait(g)+
      '<span class="caption"><strong>'+g.name+'</strong><span class="muted">Ур. '+save.levels[g.id]+'</span></span></button>').join('')+
    '</div><section class="hero-detail"><h3>'+h.name+' · '+h.role+'</h3><p class="muted">'+h.description+
    '</p><div class="stats"><span>Здоровье <strong>'+s.hp+'</strong></span><span>Атака <strong>'+s.power+'</strong></span><span>Уровень <strong>'+level+
    ' / 10</strong></span></div><button class="primary" data-upgrade '+(save.runes<cost||level>=10?'disabled':'')+'>'+
    (level>=10?'Максимальный уровень':'Повысить уровень · '+cost+' рун')+'</button></section>';
}
function fighter(u,i,isEnemy) {
  const canTarget = isEnemy && u.hp && !battle.outcome;
  const tag = isEnemy ? 'button' : 'article';
  const attrs = isEnemy ? ' data-target="'+i+'" aria-pressed="'+(i===battle.target)+'" '+(canTarget?'':'disabled') : '';
  const classes = ['fighter',!u.hp&&'defeated',!isEnemy&&battle.captain===i&&'champion',
    isEnemy&&battle.hit.includes(i)&&'hit',!isEnemy&&battle.cast===i&&'cast'].filter(Boolean).join(' ');
  return '<'+tag+' class="'+classes+'"'+attrs+'>'+portrait(u)+'<span class="caption"><strong>'+u.name+
    '</strong><small>'+u.hp+' / '+u.max+(u.shield?' · щит '+u.shield:'')+'</small><span class="hp" aria-hidden="true"><i style="width:'+
    (100*u.hp/u.max)+'%"></i></span></span></'+tag+'>';
}
function duel() {
  const b = battle, h = b.allies[b.captain], win = b.outcome==='win';
  const next = b.stage+1;
  return '<div class="topline"><h2>'+stages[b.stage].name+'</h2><button class="secondary" data-go="campaign">К главам</button></div>'+
    '<section class="arena" aria-label="Поле боя"><div class="cards enemy">'+b.enemies.map((u,i)=>fighter(u,i,true)).join('')+
    '</div><div class="turn">'+(b.outcome?(win?'Бой выигран':'Отряд повержен'):'Раунд '+(b.round+1)+' · Цель: '+b.enemies[b.target].name)+
    '</div><div class="cards">'+b.allies.map((u,i)=>fighter(u,i,false)).join('')+'</div></section>'+
    (b.outcome?'<section class="result"><h3>'+(win?'Победа!':'Поражение')+'</h3><p>'+
      (win?'Награда: '+reward+' рун.'+(save.cleared===stages.length?' Кампания пройдена.':''):'Можно повторить бой или прокачать отряд.')+
      '</p><button class="primary" '+(win&&next<stages.length?'data-stage="'+next+'">Следующая глава':'data-stage="'+b.stage+'">Повторить бой')+
      '</button> <button class="secondary" data-go="heroes">Герои</button></section>':
      '<div class="controls"><button class="action" data-action="strike"><strong>Удар</strong><small>Атака отряда</small></button>'+
      '<button class="action" data-action="guard"><strong>Защита</strong><small>Щит всему отряду</small></button>'+
      '<button class="action" data-action="skill" '+(b.charge<2||!h.hp?'disabled':'')+'><strong>'+h.skill+
      '</strong><small>'+(h.hp?'Заряд '+b.charge+' / 2':'Капитан повержен')+'</small></button></div>')+
      '<p class="log" role="status">'+b.text+'</p>';
}
function animateAttack() {
  if (!battle.hit.length || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const arena = screen.querySelector('.arena');
  const start = arena.querySelector('.cast')?.getBoundingClientRect();
  if (!start) return;
  const origin = arena.getBoundingClientRect();
  const point = r => [r.left + r.width / 2 - origin.left, r.top + r.height / 2 - origin.top];
  const [x,y] = point(start);
  for (const target of arena.querySelectorAll('.hit')) {
    const [endX,endY] = point(target.getBoundingClientRect());
    const bolt = document.createElement('span');
    bolt.className = 'bolt';
    arena.append(bolt);
    const translate = (X,Y) => 'translate(' + X + 'px,' + Y + 'px)';
    const flight = bolt.animate([
      {transform:translate(x,y) + ' scale(.5)'},
      {transform:translate((x+endX)/2+23,(y+endY)/2),offset:.53},
      {transform:translate(endX,endY) + ' scale(1.7)',opacity:0},
    ],{duration:300,easing:'ease-in'});
    flight.finished.then(()=>bolt.remove(),()=>bolt.remove());
  }
}
function render() {
  wallet.textContent = save.runes;
  wallet.parentElement.setAttribute('aria-label','Руны: '+save.runes);
  nav.forEach(b => b.setAttribute('aria-pressed',String(b.dataset.view===view || (view==='battle'&&b.dataset.view==='campaign'))));
  screen.innerHTML = view==='campaign' ? campaign() : view==='heroes' ? roster() : duel();
}
function go(to) {
  if (view==='battle' && !battle.outcome && battle.round>0 && !confirm('Выйти из текущего боя?')) return;
  view = to;
  render();
}
nav.forEach(b => b.addEventListener('click',()=>go(b.dataset.view)));
screen.addEventListener('click',event => {
  const button = event.target.closest('button');
  if (!button || button.disabled) return;
  const {go: destination,hero,stage,target,action} = button.dataset;
  if (destination) { go(destination); return; }
  if (hero !== undefined) {
    save.selected = Number(hero);
    persist();
  } else if ('upgrade' in button.dataset) {
    const id = save.selected, level = save.levels[id], cost = upgradeCost(level);
    if (save.runes < cost || level >= 10) return;
    save.runes -= cost;
    save.levels[id]++;
    persist();
  } else if (stage !== undefined) {
    const next = begin(save,Number(stage));
    if (!next) return;
    battle = next;
    view = 'battle';
  } else if (target !== undefined) {
    battle.target = Number(target);
    battle.hit = [];
    battle.cast = -1;
  } else if (action && play(battle,action) && battle.outcome==='win') {
    const first = battle.stage === save.cleared;
    reward = first ? stages[battle.stage].reward : 15;
    if (first) save.cleared++;
    save.runes += reward;
    persist();
  }
  const selector = Object.entries(button.dataset).map(([k,v])=>'[data-'+k+'="'+v+'"]').join('');
  render();
  if (action) animateAttack();
  screen.querySelector(selector)?.focus({preventScroll:true});
});
render();
