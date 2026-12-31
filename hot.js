'use strict';
/* Вдвоём на одном телефоне: тот же стол, что и по сети, но без всякой связи. */
(()=>{
const KEY='tavern-hot';
const btn=document.createElement('button');btn.className='btn alt';btn.id='mHot';btn.textContent='Вдвоём';
$('mQuick').after(btn);
const box=document.createElement('div');box.className='overlay';box.id='pass';
box.innerHTML='<div class="card"><h2 id="passTitle"></h2><p>Передайте телефон и нажмите, когда будете готовы.</p><div class="row"><button class="btn" id="passOk">Я готов</button></div></div>';
document.body.append(box);

function start(){
 if(busy||window.NETLINK)return;
 const random=(a,b)=>{const u=new Uint32Array(1);do crypto.getRandomValues(u);while(u[0]>=4294967292);return a+u[0]%(b-a);};
 const table=createTable(E,random),T=table.T;
 try{const s=JSON.parse(localStorage.getItem(KEY));if(s&&Array.isArray(s.money))Object.assign(T,s);}catch(e){}
 const turns=()=>['roll','bet','answer','reroll'].includes(T.phase);
 let seat=turns()?T.turn:0,feed=null;
 const view=()=>({...table.view(seat),online:true});
 const store=()=>{try{localStorage.setItem(KEY,JSON.stringify(T));}catch(e){}};
 const handOver=()=>{$('passTitle').textContent=`Ход: игрок ${T.turn+1}`;box.classList.add('on');};
 $('passOk').onclick=()=>{seat=T.turn;box.classList.remove('on');feed(view());};
 window.NETLINK={
  send(type,n){
   if(box.classList.contains('on')||!table.act(seat,type,n||0))return;store();
   if(type==='again')seat=0;
   feed(view()).then(async()=>{if(!turns()||T.turn===seat)return;await sleep(1100);if(turns()&&T.turn!==seat)handOver();});
  },
  listen(f){feed=f;f(view());},
  repair(){}};
 /* подписи: не «вы и соперник», а два игрока */
 const s=document.createElement('script');s.src='net.js';
 s.onload=()=>{const inner=render;render=function(){inner();
   $('oppName').textContent=`Игрок ${2-seat}: ${coins(T.money[1-seat])}`;
   $('pHand').closest('.plate').firstElementChild.textContent=`Игрок ${seat+1}`;
   $('money').textContent=coins(T.money[seat]);};
  if(V_ready())render();};
 const V_ready=()=>!!S.match;
 document.body.append(s);
}
btn.onclick=()=>{audio();ambience();go('quick');reset();atMain=false;scr='table';start();};
})();
