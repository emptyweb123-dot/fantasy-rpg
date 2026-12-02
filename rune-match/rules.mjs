export const width = 7;
export const height = 5;
const types = 5;
const size = width * height;

export const adjacent = (a,b) => Number.isInteger(a) && Number.isInteger(b) &&
  a >= 0 && b >= 0 && a < size && b < size &&
  Math.abs(a % width - b % width) + Math.abs(Math.floor(a / width) - Math.floor(b / width)) === 1;

export function swap(board,a,b) {
  const next = board.slice();
  [next[a],next[b]] = [next[b],next[a]];
  return next;
}

export function matches(board) {
  const found = new Set();
  for (const [lines,length,index] of [
    [height,width,(line,i)=>line*width+i],
    [width,height,(line,i)=>i*width+line],
  ]) {
    for(let line=0;line<lines;line++){
      let start=0;
      for(let end=1;end<=length;end++){
        const value=board[index(line,start)];
        if(end<length&&value===board[index(line,end)])continue;
        if(value!==null&&end-start>=3)
          for(let p=start;p<end;p++)found.add(index(line,p));
        start=end;
      }
    }
  }
  return [...found];
}

export function availableMove(board) {
  for(let a=0;a<size;a++){
    for(const b of [a+1,a+width]){
      if(adjacent(a,b)&&board[a]!==board[b]&&matches(swap(board,a,b)).length)return [a,b];
    }
  }
  return null;
}

export function newBoard(random=Math.random) {
  let board;
  do {
    board=[];
    for(let i=0;i<size;i++){
      const options=Array.from({length:types},(_,n)=>n).filter(n=>
        !(i%width>=2&&board[i-1]===n&&board[i-2]===n)&&
        !(i>=2*width&&board[i-width]===n&&board[i-2*width]===n));
      board.push(options[Math.floor(random()*options.length)]);
    }
  } while(!availableMove(board));
  return board;
}

export function refill(board,removed,random=Math.random) {
  const empty=new Set(removed), next=board.slice(), moved=[];
  for(let col=0;col<width;col++){
    let write=height-1;
    for(let row=height-1;row>=0;row--){
      const at=row*width+col;
      if(empty.has(at))continue;
      const dest=write--*width+col;
      next[dest]=board[at];
      if(dest!==at)moved.push(dest);
    }
    while(write>=0){
      const dest=write--*width+col;
      next[dest]=Math.floor(random()*types);
      moved.push(dest);
    }
  }
  return {board:next,moved};
}

export const waves=[
  [{name:'Пепельный ловчий',hp:35,col:1,portrait:2},{name:'Ночной страж',hp:39,col:5,portrait:0}],
  [{name:'Теневой клинок',hp:42,col:1,portrait:0},{name:'Хранитель тумана',hp:66,col:3,portrait:1},{name:'Пепельный маг',hp:42,col:5,portrait:2}],
];
export const party=[
  {name:'Рыцарь',skill:'Рунный щит',portrait:3,rune:2},
  {name:'Громовик',skill:'Гроза',portrait:4,rune:3},
  {name:'Алхимик',skill:'Зелье жизни',portrait:5,rune:0},
];
export const maxHealth=190;
export const chargeNeeded=6;
export function startBattle() {
  return {wave:0,hp:maxHealth,shield:0,charge:[0,0,0],result:null,enemies:spawn(0)};
}
const spawn=index=>waves[index].map(e=>({...e,max:e.hp}));
export function advance(state) {
  if(state.enemies.some(e=>e.hp))return false;
  if(state.wave===waves.length-1)state.result='win';
  else state.enemies=spawn(++state.wave);
  return true;
}
export function applyMatch(state,board,indices,combo) {
  const damage=state.enemies.map(()=>0);
  for(const i of indices){
    let target=-1;
    state.enemies.forEach((e,n)=>{
      if(e.hp&&(target<0||Math.abs(e.col-i%width)<Math.abs(state.enemies[target].col-i%width)))target=n;
    });
    if(target>=0)damage[target]+=4+Math.min(combo,4);
    const hero=party.findIndex(h=>h.rune===board[i]);
    if(hero>=0)state.charge[hero]=Math.min(chargeNeeded,state.charge[hero]+1);
  }
  return deal(state,damage);
}
function deal(state,damage){
  return damage.map((value,i)=>{
    const enemy=state.enemies[i], actual=Math.min(value,enemy.hp);
    enemy.hp-=actual;
    return actual;
  });
}
export function retaliation(state) {
  const attack=state.enemies.filter(e=>e.hp).length*(state.wave?5:4);
  const blocked=Math.min(state.shield,attack);
  state.shield-=blocked;
  state.hp=Math.max(0,state.hp-attack+blocked);
  if(!state.hp)state.result='loss';
  return attack-blocked;
}
export function cast(state,hero) {
  if(state.result||state.charge[hero]!==chargeNeeded)return null;
  state.charge[hero]=0;
  if(hero===0)state.shield+=24;
  if(hero===2)state.hp=Math.min(maxHealth,state.hp+38);
  return deal(state,state.enemies.map((_,i)=>hero===1?24:hero===0&&i===state.enemies.findIndex(e=>e.hp)?15:0));
}
