import {width,height,adjacent,swap,matches,availableMove,newBoard,refill,
  waves,party,maxHealth,chargeNeeded,startBattle,advance,applyMatch,retaliation,cast} from './rules.mjs';

const icons=['❧','♨','❄','✦','◈'];
const names=['Жизнь','Огонь','Лёд','Свет','Тень'];
const boardEl=document.querySelector('#board');
const enemiesEl=document.querySelector('#enemies');
const partyEl=document.querySelector('#party');
const resultEl=document.querySelector('#result');
const statusEl=document.querySelector('#status');
const restart=document.querySelector('#restart');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const wait=ms=>new Promise(resolve=>setTimeout(resolve,reduced.matches?0:ms));
const cells=Array.from({length:width*height},(_,i)=>{
  const button=document.createElement('button');
  button.className='rune';
  button.dataset.cell=i;
  button.type='button';
  boardEl.append(button);
  return button;
});
const image=id=>'<img alt="" draggable="false" src="../arena-rpg/dist/assets/hero-'+id+'.webp">';
const bar=percent=>'<div class="meter" aria-hidden="true"><i style="width:'+percent+'%"></i></div>';
let board, state, selected, busy, pointer, lastSwipe=-Infinity;

function drawBoard(mark=[],effect='') {
  cells.forEach((cell,i)=>{
    cell.textContent=icons[board[i]];
    cell.dataset.rune=board[i];
    cell.setAttribute('aria-pressed',String(i===selected));
    cell.setAttribute('aria-label',names[board[i]]+', ряд '+(Math.floor(i/width)+1)+', столбец '+(i%width+1));
    cell.className='rune'+(mark.includes(i)?' '+effect:'');
  });
}
function drawBattle(damage=[]) {
  document.querySelector('#wave').textContent='Волна '+(state.wave+1)+' / '+waves.length;
  enemiesEl.innerHTML=state.enemies.map((e,i)=>
    '<article class="enemy'+(!e.hp?' defeated':'')+(damage[i]?' hit':'')+'">'+image(e.portrait)+'<b>'+e.name+'</b>'+
    '<small>'+e.hp+' / '+e.max+'</small>'+bar(e.hp/e.max*100)+
    (damage[i]?'<span class="damage" aria-hidden="true">−'+damage[i]+'</span>':'')+'</article>').join('');
  document.querySelector('#hp').textContent='Отряд '+state.hp+' / '+maxHealth+(state.shield?' · щит '+state.shield:'');
  document.querySelector('#health').style.width=(state.hp/maxHealth*100)+'%';
  partyEl.innerHTML=party.map((h,i)=>{
    const ready=state.charge[i]===chargeNeeded;
    return '<button class="hero'+(ready?' ready':'')+'" data-hero="'+i+'" '+(!ready||busy||state.result?'disabled':'')+
      ' aria-label="'+h.name+', '+h.skill+', заряд '+state.charge[i]+' из '+chargeNeeded+'">'+image(h.portrait)+'<b>'+h.name+'</b><small>'+
      (ready?h.skill:icons[h.rune]+' '+state.charge[i]+' / '+chargeNeeded)+
      '</small>'+bar(state.charge[i]/chargeNeeded*100)+'</button>';
  }).join('');
}
function setBusy(value){
  busy=value;
  restart.disabled=value;
  boardEl.setAttribute('aria-busy',String(value));
}
function reset(){
  if(busy)return;
  if(resultEl.open)resultEl.close();
  board=newBoard();
  state=startBattle();
  selected=null;
  setBusy(false);
  drawBoard();
  drawBattle();
  statusEl.textContent='Соберите три одинаковые руны.';
}
function showResult(){
  if(!state.result)return;
  document.querySelector('#result-title').textContent=state.result==='win'?'Победа!':'Отряд повержен';
  document.querySelector('#result-text').textContent=state.result==='win'?'Лунная застава свободна. Обе волны побеждены.':'Попробуйте собрать больше каскадов и зарядить умения.';
  if(!resultEl.open)resultEl.showModal();
}
function animateSwap(a,b){
  if(reduced.matches||!cells[a].animate)return;
  const A=cells[a].getBoundingClientRect(), B=cells[b].getBoundingClientRect();
  const dx=B.left-A.left, dy=B.top-A.top;
  for(const [cell,x,y] of [[cells[a],dx,dy],[cells[b],-dx,-dy]])
    cell.animate([{transform:'translate(0,0)'},{transform:'translate('+x+'px,'+y+'px)'}],{duration:150,easing:'ease-in-out'});
}
async function attempt(a,b){
  if(busy||state.result||!adjacent(a,b))return;
  selected=null;
  setBusy(true);
  drawBoard();
  drawBattle();
  const previous=board;
  animateSwap(a,b);
  await wait(150);
  board=swap(board,a,b);
  let hits=matches(board);
  if(!hits.length){
    drawBoard([a,b],'invalid');
    statusEl.textContent='Здесь нет ряда из трёх. Попробуйте другой ход.';
    await wait(145);
    animateSwap(a,b);
    await wait(150);
    board=previous;
  }else{
    let combo=0, total=0;
    while(hits.length&&combo<20){
      const damage=applyMatch(state,board,hits,++combo);
      total+=damage.reduce((sum,n)=>sum+n,0);
      statusEl.textContent=(combo>1?'Каскад ×'+combo+' · ':'')+'Урон: '+total;
      drawBoard(hits,'pop');
      drawBattle(damage);
      await wait(230);
      const next=refill(board,hits);
      board=next.board;
      drawBoard(next.moved,'drop');
      await wait(245);
      hits=matches(board);
    }
    const wonWave=advance(state);
    if(wonWave){
      statusEl.textContent=state.result?'Обе волны побеждены.':'Следующая волна!';
    }else{
      const counter=retaliation(state);
      statusEl.textContent='Урон: '+total+' · Ответ врагов: '+counter+(combo>1?' · Каскад ×'+combo:'');
    }
    if((hits.length||!availableMove(board))&&!state.result){
      board=newBoard();
      statusEl.textContent+=' · Руны перемешаны.';
    }
  }
  setBusy(false);
  drawBoard();
  drawBattle();
  showResult();
}
function select(i){
  if(busy||state.result)return;
  if(i===selected)selected=null;
  else if(adjacent(selected,i)){void attempt(selected,i);return;}
  else selected=i;
  drawBoard();
}
boardEl.addEventListener('click',e=>{
  const cell=e.target.closest('button[data-cell]');
  if(cell&&(e.detail===0||performance.now()-lastSwipe>480))select(Number(cell.dataset.cell));
});
boardEl.addEventListener('pointerdown',e=>{
  const cell=e.target.closest('button[data-cell]');
  if(!cell||!e.isPrimary||e.button!==0||busy||state.result)return;
  pointer={id:e.pointerId,cell:Number(cell.dataset.cell),x:e.clientX,y:e.clientY};
  cell.setPointerCapture(e.pointerId);
});
boardEl.addEventListener('pointercancel',()=>{pointer=null;});
boardEl.addEventListener('pointerup',e=>{
  if(!pointer||pointer.id!==e.pointerId)return;
  const {cell,x,y}=pointer;
  pointer=null;
  const dx=e.clientX-x, dy=e.clientY-y;
  if(Math.max(Math.abs(dx),Math.abs(dy))<12)return;
  const target=cell+(Math.abs(dx)>Math.abs(dy)?Math.sign(dx):Math.sign(dy)*width);
  lastSwipe=performance.now();
  if(adjacent(cell,target))void attempt(cell,target);
});
partyEl.addEventListener('click',async e=>{
  const button=e.target.closest('[data-hero]');
  if(!button||busy||state.result)return;
  const hero=Number(button.dataset.hero);
  const damage=cast(state,hero);
  if(!damage)return;
  selected=null;
  setBusy(true);
  drawBoard();
  drawBattle(damage);
  statusEl.textContent=party[hero].skill+'!';
  await wait(380);
  if(advance(state)&&!state.result)statusEl.textContent='Следующая волна!';
  setBusy(false);
  drawBattle();
  showResult();
});
restart.addEventListener('click',reset);
document.querySelector('#retry').addEventListener('click',reset);
reset();
