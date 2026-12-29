'use strict';
/* Прямое соединение двух телефонов: коды передаются QR-картинкой с экрана на экран, сервер не нужен. */
(()=>{
const box=document.createElement('div');box.className='overlay';box.id='p2p';
box.innerHTML='<div class="card"><h2>По сети</h2><div id="pBody"></div></div>';
document.body.append(box);
const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e;};
let pc=null,ch=null,stream=null,scanning=0,table=null,host=false,listener=null,started=false,lastView=null;

function screen(text,buttons,extra){
 scanning++;const b=$('pBody');b.textContent='';b.append(el('p',text));if(extra)b.append(...extra);
 const row=el('div','','row');for(const[t,fn,alt]of buttons){const x=el('button',t,'btn'+(alt?' alt':''));x.onclick=fn;row.append(x);}b.append(row);
 box.classList.add('on');
}
const stopCamera=()=>{if(stream)stream.getTracks().forEach(t=>t.stop());stream=null;};
const close=()=>{scanning++;stopCamera();box.classList.remove('on');};
async function camera(){
 if(stream)return true;
 try{stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}});return true;}catch(e){return false;}
}

/* ---- короткий код вместо полного описания соединения ---- */
function pack(desc){
 const s=desc.sdp,get=r=>(s.match(r)||[])[1];
 const c=[...s.matchAll(/a=candidate:\S+ 1 udp \d+ (\S+) (\d+) typ host/gi)].slice(0,4).map(m=>[m[1],+m[2]]);
 return 'TK1'+JSON.stringify([desc.type[0],get(/a=ice-ufrag:(\S+)/),get(/a=ice-pwd:(\S+)/),get(/a=fingerprint:sha-256 (\S+)/).replace(/:/g,''),c]);
}
function unpack(code,want){
 if(!code.startsWith('TK1'))throw new Error('чужой код');
 const[t,u,p,f,c]=JSON.parse(code.slice(3));
 if(t!==want[0]||!/^[0-9A-F]{64}$/i.test(f)||![u,p].every(x=>/^[\w+\/]+$/.test(x))||!c.every(([ip,port])=>/^[\w.:-]+$/.test(ip)&&Number.isInteger(port)))throw new Error('не тот код');
 const sdp=['v=0','o=- 1 2 IN IP4 127.0.0.1','s=-','t=0 0','a=group:BUNDLE 0','m=application 9 UDP/DTLS/SCTP webrtc-datachannel','c=IN IP4 0.0.0.0',
  'a=ice-ufrag:'+u,'a=ice-pwd:'+p,'a=fingerprint:sha-256 '+f.match(/../g).join(':'),'a=setup:'+(t==='o'?'actpass':'active'),'a=mid:0','a=sctp-port:5000','a=max-message-size:262144',
  ...c.map(([ip,port],i)=>`a=candidate:${i+1} 1 udp ${2113937151-i} ${ip} ${port} typ host`),''].join('\r\n');
 return {type:want,sdp};
}
const gathered=p=>new Promise(done=>{if(p.iceGatheringState==='complete')return done();const t=setTimeout(done,3000);p.addEventListener('icegatheringstatechange',()=>{if(p.iceGatheringState==='complete'){clearTimeout(t);done();}});});

function showCode(text,code,buttons){
 const q=qrcode(0,'L');q.addData(code);q.make();
 const n=q.getModuleCount(),cv=el('canvas'),k=Math.floor(560/(n+8));cv.width=cv.height=k*(n+8);
 const g=cv.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,cv.width,cv.height);g.fillStyle='#000';
 for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(q.isDark(y,x))g.fillRect((x+4)*k,(y+4)*k,k,k);
 cv.style.cssText='position:static;width:min(100%,300px,48vh);height:auto;margin:6px auto;image-rendering:pixelated';cv.id='qrOut';
 const d=el('details'),ta=el('textarea');d.append(el('summary','Камера не работает?'),ta);ta.value=code;ta.readOnly=true;ta.rows=3;ta.style.width='100%';ta.id='codeOut';
 screen(text,buttons,[cv,d]);
}
async function scan(text,onCode,back){
 const v=el('video');v.playsInline=true;v.muted=true;v.style.cssText='width:100%;max-height:44vh;background:#000';
 const d=el('details'),ta=el('textarea'),ok=el('button','Принять код','btn alt');d.append(el('summary','Вставить код вручную'),ta,ok);ta.rows=3;ta.style.width='100%';ta.id='codeIn';ok.id='codeOk';
 let done=false;const take=code=>{if(done)return;try{const r=onCode(code.trim());done=true;r.catch(fail);}catch(e){}};
 ok.onclick=()=>take(ta.value);
 screen(text,[['Назад',back,true]],[v,d]);const my=scanning;
 if(!await camera()){v.replaceWith(el('p','Нет доступа к камере. Вставьте код вручную.'));d.open=true;return;}
 if(my!==scanning)return;v.srcObject=stream;v.play().catch(()=>{});
 const c=document.createElement('canvas'),g=c.getContext('2d',{willReadFrequently:true});
 (function tick(){if(my!==scanning||done)return;
  if(v.videoWidth){const k=Math.min(1,720/v.videoWidth);c.width=v.videoWidth*k;c.height=v.videoHeight*k;g.drawImage(v,0,0,c.width,c.height);
   const r=jsQR(g.getImageData(0,0,c.width,c.height).data,c.width,c.height);if(r)take(r.data);}
  setTimeout(tick,180);})();
}
const fail=()=>screen('Не получилось соединиться. Проверьте, что оба телефона в одной сети Wi‑Fi, и повторите.',[['Заново',host?create:join],['Отмена',cancel,true]]);
const cancel=()=>{drop();close();};
function drop(){if(pc){const p=pc;pc=ch=null;p.close();}}

/* ---- канал ---- */
function wire(p,c){
 ch=c;let timer=setTimeout(()=>{if(pc===p&&c.readyState!=='open')fail();},60000);
 c.onopen=()=>{clearTimeout(timer);if(pc!==p)return;close();begin();if(host)push();else c.send(JSON.stringify({hello:1}));};
 c.onmessage=e=>{if(pc!==p)return;let m;try{m=JSON.parse(e.data);}catch(x){return;}
  if(host){if(m.act&&table.act(1,String(m.act),Number(m.n||0)))push();else if(m.hello)push();}
  else if(m.view){lastView=m.view;listener(m.view);}};
 const lost=()=>{if(pc!==p)return;drop();if(started){if(host)listener({...table.view(0),online:false});else if(lastView)listener({...lastView,online:false});}else fail();};
 c.onclose=lost;p.onconnectionstatechange=()=>{if(['failed','closed'].includes(p.connectionState))lost();};
}
function push(){const open=!!ch&&ch.readyState==='open';if(open)ch.send(JSON.stringify({view:{...table.view(1),online:true}}));listener({...table.view(0),online:open});}
function begin(){
 if(started)return;started=true;
 window.NETLINK={
  send:(type,n)=>{if(host){if(table.act(0,type,n||0))push();}else if(ch&&ch.readyState==='open')ch.send(JSON.stringify({act:type,n:n||0}));},
  listen:f=>{listener=f;},
  repair:()=>host?create():join()};
 const s=document.createElement('script');s.src='net.js';
 let early=[];listener=v=>early.push(v);
 s.onload=()=>early.forEach(v=>listener(v));document.body.append(s);
}

async function create(){
 host=true;drop();screen('Готовим стол…',[['Отмена',cancel,true]]);
 await camera(); /* с доступом к камере Safari отдаёт настоящий адрес в сети */
 const random=(a,b)=>{const u=new Uint32Array(1);do crypto.getRandomValues(u);while(u[0]>=4294967292);return a+u[0]%(b-a);};
 table=table||createTable(E,random);
 const p=pc=new RTCPeerConnection({iceServers:[]});wire(p,p.createDataChannel('dice'));
 await p.setLocalDescription(await p.createOffer());await gathered(p);if(pc!==p)return;
 showCode('1. Второй игрок нажимает «Сесть за стол» и сканирует этот код.',pack(p.localDescription),[
  ['Сканировать ответ',()=>scan('2. Наведите камеру на код второго телефона.',code=>{const a=unpack(code,'answer');return p.setRemoteDescription(a).then(()=>{stopCamera();screen('Соединяемся…',[['Отмена',cancel,true]]);});},create)],
  ['Отмена',cancel,true]]);
}
async function join(){
 host=false;drop();
 scan('Наведите камеру на код того, кто создал стол.',code=>{
  const offer=unpack(code,'offer'),p=pc=new RTCPeerConnection({iceServers:[]});
  p.ondatachannel=e=>wire(p,e.channel);screen('Готовим ответ…',[['Отмена',cancel,true]]);
  return (async()=>{await p.setRemoteDescription(offer);await p.setLocalDescription(await p.createAnswer());await gathered(p);if(pc!==p)return;
   stopCamera();showCode('Покажите этот код создателю стола и дождитесь начала.',pack(p.localDescription),[['Отмена',cancel,true]]);})();
 },cancel);
}
window.openP2P=()=>{
 if(!window.RTCPeerConnection)return alert('Этот браузер не умеет соединять устройства напрямую.');
 screen('Оба телефона должны быть в одной сети Wi‑Fi и держать игру открытой.',[['Создать стол',create],['Сесть за стол',join],['Назад',close,true]]);
};
})();
