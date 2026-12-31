'use strict';
/* Сетевой режим: сервер решает всё, здесь только показ и кнопки. */
(()=>{
const P2P=window.NETLINK,key=new URLSearchParams(location.search).get('k');
let id;try{id=localStorage.getItem('tavern-net-id');}catch(e){}
if(!id){id=Array.from(crypto.getRandomValues(new Uint32Array(4)),x=>x.toString(36)).join('');try{localStorage.setItem('tavern-net-id',id);}catch(e){}}
const api=p=>`${p}${p.includes('?')?'&':'?'}k=${key}&id=${id}`;
const send=(type,n)=>P2P?P2P.send(type,n):fetch(api(`/act?type=${type}${n===undefined?'':'&n='+n}`),{method:'POST'}).catch(()=>{$('msg').textContent='Нет связи с компьютером.';});
const base=render;
let V=null,seen=null,queue=Promise.resolve(),netStake=10,netRaise=10;
say=()=>{};greet=()=>{};
const sync=()=>{dice.forEach((set,side)=>{const h=S.match&&(side?S.match.a:S.match.p);set.forEach((d,i)=>{d.moving=false;d.marked=false;d.show=!!h;if(h&&d.v!==h[i]){d.v=h[i];d.M=orient(h[i]);}});});place();draw();};
function toMatch(v){
 const phase=['reroll','bet','answer'].includes(v.phase)&&!v.myTurn?'wait':v.phase;
 return {opp:'novice',stake:v.stake,bank:v.bank,wins:v.wins.slice(),round:v.round,phase,p:v.p,a:v.a,pending:v.pending,winner:v.winner,paid:true};
}
render=function(){
 base();if(!V)return;
 const c=$('controls'),v=V,m=S.match;c.textContent='';
 $('money').textContent=coins(v.money);$('oppName').dataset.id='net';$('oppName').textContent=`Соперник: ${coins(v.oppMoney)}`;
 $('quit').style.display=['setup','over'].includes(v.phase)?'none':'';
 if(busy){$('msg').textContent=note;return;}
 let t='';
 const step=(val,set,max,label)=>{const w=document.createElement('span');w.className='step';const o=document.createElement('output');o.textContent=label+val;
  const mk=(x,d)=>{const b=document.createElement('button');b.className='btn alt';b.textContent=x;b.setAttribute('aria-label',d>0?'Больше':'Меньше');b.onclick=()=>{set(Math.max(1,Math.min(max,val+d*(val+d>10?5:1))));render();};return b;};
  w.append(mk('−',-1),o,mk('+',1));c.append(w);};
 if(!v.online&&P2P){t='Связь с соперником потеряна.';button('Соединить заново',()=>P2P.repair());}
 else if(!v.online){t=v.host&&v.urls?'Ждём второго игрока. Он открывает в Safari: '+(v.urls.join('  или  ')||'сеть не найдена, проверьте Wi‑Fi'):'Соперник отключился. Ждём…';}
 else if(v.phase==='setup'){
  if(!v.host)t='Хозяин стола выбирает ставку…';
  else{netStake=Math.max(1,Math.min(netStake,v.maxStake));t='Назначьте ставку. Её вносят оба.';step(netStake,x=>netStake=x,v.maxStake,'');button('Начать матч',()=>send('stake',netStake));}}
 else if(v.phase==='over'){t=m.wins[0]===2?`Матч выигран! Банк ${coins(v.bank)} ваш.`:'Матч проигран. Банк забирает соперник.';button('Ещё матч',()=>send('again'));}
 else if(v.phase==='roundEnd'){t=v.winner<0?'Ничья. Раунд переигрывается.':v.winner?'Раунд за соперником.':'Раунд за вами!';button('Следующий раунд',()=>send('next'));}
 else if(!v.myTurn){t={roll:'Соперник берёт кубок…',bet:'Соперник решает о ставке…',answer:'Соперник отвечает на повышение…',reroll:'Соперник выбирает кости…'}[v.phase];}
 else if(v.phase==='roll'){t=`Раунд ${v.round}. Ваш бросок. Торг открываете ${v.opener?'вы':'не вы'}.`;button('Бросить кости',()=>send('roll'));}
 else if(v.phase==='bet'){
  t=v.pending?`Соперник поднимает на ${coins(v.pending)}.`:'Оставить ставку или поднять?';
  button(v.pending?'Уравнять':'Оставить',()=>send('raise',0),false,v.pending>v.money);
  if(v.maxRaise>0){netRaise=Math.max(1,Math.min(netRaise,v.maxRaise));step(netRaise,x=>netRaise=x,v.maxRaise,'+');button('Поднять',()=>send('raise',netRaise),true);}
  if(v.pending)button('Сдать раунд',()=>send('fold'),true);}
 else if(v.phase==='answer'){t=`Соперник поднимает на ${coins(v.pending)}. Уравнять?`;button('Уравнять',()=>send('call'),false,v.pending>v.money);button('Сдать раунд',()=>send('fold'),true);}
 else if(v.phase==='reroll'){const n=[0,1,2,3,4].filter(i=>selected>>i&1).length;t='Отметьте кости для переброса.';button(n?`Перебросить (${n})`:'Оставить все кости',()=>{const k=selected;selected=0;send('reroll',k);});}
 $('msg').textContent=t;
};
async function apply(v){
 const last=v.rolls.length?v.rolls[v.rolls.length-1].seq:0,fresh=seen===null?[]:v.rolls.filter(r=>r.seq>seen);
 if(v.phase==='roll'||v.phase==='setup'){fxClear();if(!v.p&&!v.a){shown='';selected=0;}}
 seen=seen===null?last:Math.max(seen,last);skipNow=false;
 for(const{side,mask}of fresh){
  const vals=side?v.a:v.p;if(!mask||!vals)continue;
  busy=true;V=v;S.match=toMatch(v);S.match.phase='wait';turnOf=side;note=side?'Бросает соперник…':'Ваш бросок…';
  dice[side].forEach((d,i)=>{if(mask>>i&1)d.show=false;});render();
  if(!side)await shakeCup(mask===31?600:400);await throwDice(side,mask,vals);
  busy=false;
 }
 V=v;S.match=toMatch(v);atMain=atMain&&!v.online;scr='table';sync();render();
}
doRoll=()=>{if(V&&V.myTurn&&V.phase==='roll'&&V.online&&!busy)send('roll');};
$('quit').onclick=()=>{if(confirm('Сдать матч? Банк достанется сопернику.'))send('forfeit');};
for(const i of['mNet','mHot','mCont','mNew','mTour','mTrain','mShop','mDaily','mProfile','mSet','mAbout'])if($(i))$(i).style.display='none';
$('mQuick').textContent='Вернуться к столу';$('mQuick').onclick=()=>{atMain=false;scr='table';render();};
$('mExit').textContent='Выйти из сети';
$('mExit').onclick=()=>{if(P2P)location.reload();else if(/Electron/.test(navigator.userAgent))location.href='https://solo.invalid/';else{es.close();$('bye').classList.add('on');}};
$('comeBack').onclick=()=>location.reload();
S.match=null;atMain=false;scr='table';selected=0;
const feed=v=>(queue=queue.then(()=>apply(v)).catch(x=>console.error(x)));
if(P2P){P2P.listen(feed);return;}
const es=new EventSource(api('/events'));
es.onmessage=e=>feed(JSON.parse(e.data));
es.onerror=()=>{if(!busy)$('msg').textContent='Нет связи со столом. Проверьте Wi‑Fi и адрес: возможно, за столом уже двое.';};
})();
