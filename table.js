'use strict';
/* Правила сетевого стола. */
function createTable(E,rnd){
 const d6=()=>rnd(1,7),LIMIT=100;
 const T={money:[200,200],phase:'setup',first:0,turn:0,stake:0,bank:0,wins:[0,0],round:1,dice:[null,null],pending:0,winner:null,seq:0,log:[],held:null};
 /* право ходить первым по жребию, затем переходит каждый раунд; переброс вслепую: кости первого скрыты, пока не выбрал второй */
 const note=(seat,mask)=>{T.log=[...(T.log||[]),{seq:++T.seq,seat,mask}].slice(-4);};
 const endRound=w=>{T.winner=w;T.pending=0;if(w>=0)T.wins[w]++;
  if(T.wins[0]===2||T.wins[1]===2){T.phase='over';T.money[T.wins[0]===2?0:1]+=T.bank;}else T.phase='roundEnd';};
 const pay=(i,x)=>{T.money[i]-=x;T.bank+=x;};
 const maxRaise=i=>Math.max(0,Math.min(LIMIT,T.stake,T.money[i]-T.pending,T.money[1-i]));
 function act(i,type,n){
  const mine=T.turn===i,other=1-i;
  if(type==='forfeit'){if(['setup','over'].includes(T.phase))return false;T.wins[other]=2;endRound2(other);return true;}
  if(type==='stake'&&T.phase==='setup'&&i===0){
   if(!Number.isInteger(n)||n<1||n>Math.min(LIMIT,...T.money))return false;
   T.first=rnd(0,2);Object.assign(T,{stake:n,bank:0,wins:[0,0],round:1,dice:[null,null],held:null,winner:null,pending:0,phase:'roll',turn:T.first});pay(0,n);pay(1,n);return true;}
  if(type==='next'&&T.phase==='roundEnd'){T.round++;T.first=1-T.first;Object.assign(T,{dice:[null,null],held:null,winner:null,phase:'roll',turn:T.first});return true;}
  if(type==='again'&&T.phase==='over'){if(Math.min(...T.money)<1)T.money=[200,200];
   Object.assign(T,{phase:'setup',dice:[null,null],held:null,wins:[0,0],bank:0,winner:null,round:1});return true;}
  if(!mine)return false;
  if(type==='roll'&&T.phase==='roll'){T.dice[i]=[d6(),d6(),d6(),d6(),d6()];note(i,31);
   if(T.dice[other]){T.phase='bet';T.turn=T.first;}else T.turn=other;return true;}
  if(type==='raise'&&T.phase==='bet'){
   const x=n;if(!Number.isInteger(x)||x<0||x>maxRaise(i))return false;
   if(i===T.first){pay(i,x);T.pending=x;T.turn=other;return true;}
   const owed=T.pending;pay(i,owed+x);T.pending=x;
   if(x){T.phase='answer';T.turn=other;}else{T.phase='reroll';T.turn=T.first;}return true;}
  if(type==='call'&&T.phase==='answer'){pay(i,T.pending);T.pending=0;T.phase='reroll';T.turn=T.first;return true;}
  if(type==='fold'&&(T.phase==='answer'||(T.phase==='bet'&&T.pending>0))){
   T.bank-=T.pending;T.money[other]+=T.pending;endRound(other);return true;} /* неуравненное возвращается */
  if(type==='reroll'&&T.phase==='reroll'){
   if(!Number.isInteger(n)||n<0||n>31)return false;
   const next=T.dice[i].map((v,k)=>n>>k&1?d6():v);note(i,n);
   if(i===T.first){T.held=next;T.turn=other;}
   else{T.dice[other]=T.held;T.dice[i]=next;T.held=null;const c=E.compare(T.dice[0],T.dice[1]);endRound(c>0?0:c<0?1:-1);}
   return true;}
  return false;
 }
 function endRound2(w){if(T.held){T.dice[T.first]=T.held;T.held=null;}T.winner=w;T.pending=0;T.phase='over';T.money[w]+=T.bank;}
 /* то, что видит игрок i: он всегда «0», соперник «1» */
 const view=i=>({phase:T.phase,myTurn:T.turn===i,money:T.money[i],oppMoney:T.money[1-i],stake:T.stake,bank:T.bank,round:T.round,opener:T.first===i,
  wins:[T.wins[i],T.wins[1-i]],p:T.held&&i===T.first?T.held:T.dice[i],a:T.dice[1-i],pending:T.pending,maxRaise:T.phase==='bet'?maxRaise(i):0,
  winner:T.winner===null?null:T.winner<0?-1:T.winner===i?0:1,rolls:(T.log||[]).filter(r=>!(T.held&&r.seat===T.first&&r.seat!==i&&r.mask!==undefined&&r.seq===T.log[T.log.length-1].seq)).map(r=>({seq:r.seq,side:r.seat===i?0:1,mask:r.mask})),
  host:i===0,maxStake:Math.max(0,Math.min(LIMIT,...T.money))});
 return {T,act,view};
}

if(typeof module!=='undefined')module.exports=createTable;
