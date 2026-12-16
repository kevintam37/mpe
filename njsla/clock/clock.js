/* Clock practice for 3rd grade: analog + digital clocks, setting the clock, a.m./p.m., elapsed time.
   Questions are generated from a seed (same style as the NJSLA practice pages). All original. */
NJ.subjects.length=0;
NJ.subjects.push({id:'clock',name:'Clock Practice',blurb:'Analog and digital clocks, setting the clock, a.m./p.m., elapsed time'});

let LVL=2;try{LVL=+localStorage.getItem('clock_lvl')||2}catch(e){}
const T2=(h,m)=>h+':'+(m<10?'0':'')+m;
const nxt=h=>h%12+1;
const prv=h=>(h+10)%12+1;
const m12=h=>((h-1)%12+12)%12+1;

/* ---------- drawing ---------- */
function handXY(a,L){const r=a*Math.PI/180;return [100+L*Math.sin(r),100-L*Math.cos(r)]}
function clockSVG(h,m,o){
 o=o||{};const size=o.size||200,hA=(h%12)*30+m*0.5,mA=m*6;
 let s=`<svg class="clk" ${o.id?'id="'+o.id+'" ':''}viewBox="0 0 200 200" width="${size}" height="${size}" role="img" aria-label="Analog clock" style="touch-action:none;max-width:100%;height:auto">`;
 s+='<circle cx="100" cy="100" r="95" fill="var(--card)" stroke="var(--ink)" stroke-width="4"/>';
 for(let k=0;k<60;k++){const a=k*6,big=k%5===0,p1=handXY(a,big?80:86),p2=handXY(a,92);s+=`<line x1="${p1[0].toFixed(1)}" y1="${p1[1].toFixed(1)}" x2="${p2[0].toFixed(1)}" y2="${p2[1].toFixed(1)}" stroke="var(--ink)" stroke-width="${big?3:1.2}" opacity="${big?1:.55}"/>`}
 for(let k=1;k<=12;k++){if(o.nums==='quarter'&&k%3!==0)continue;const p=handXY(k*30,68);s+=`<text x="${p[0].toFixed(1)}" y="${p[1].toFixed(1)}" text-anchor="middle" dominant-baseline="central" font-size="19" font-weight="800" fill="var(--ink)" font-family="system-ui,sans-serif">${k}</text>`}
 const hp=handXY(hA,46),mp=handXY(mA,74);
 s+=`<line id="hh" x1="100" y1="100" x2="${hp[0].toFixed(1)}" y2="${hp[1].toFixed(1)}" stroke="var(--indigo)" stroke-width="8" stroke-linecap="round"/>`;
 s+=`<line id="mh" x1="100" y1="100" x2="${mp[0].toFixed(1)}" y2="${mp[1].toFixed(1)}" stroke="var(--coral)" stroke-width="5" stroke-linecap="round"/>`;
 if(o.grab)s+=`<circle id="hg" cx="${hp[0].toFixed(1)}" cy="${hp[1].toFixed(1)}" r="9" fill="var(--indigo)" opacity=".28"/><circle id="mg" cx="${mp[0].toFixed(1)}" cy="${mp[1].toFixed(1)}" r="9" fill="var(--coral)" opacity=".3"/>`;
 s+='<circle cx="100" cy="100" r="6" fill="var(--ink)"/></svg>';
 return s;
}
const clkPic=(h,m,size,nums)=>`<div class="pics">${clockSVG(h,m,{size:size||210,nums:nums})}</div>`;
const digPic=(h,m,ap)=>`<div class="pics"><div class="dig">${T2(h,m)}${ap?'<small>'+ap.toUpperCase().replace(/\./g,'')+'</small>':''}</div></div>`;
const isPic=q=>!!(q.opts&&q.opts.some(o=>String(o).indexOf('<svg')>=0));

/* ---------- interactive "set the clock" ---------- */
let CK=null;
function setHands(){const svg=document.getElementById('clkSvg');if(!svg||!CK)return;
 const hp=handXY((CK.h%12)*30+CK.m*0.5,46),mp=handXY(CK.m*6,74);
 const put=(id,p)=>{const e=svg.querySelector('#'+id);if(!e)return;if(e.tagName==='line'){e.setAttribute('x2',p[0]);e.setAttribute('y2',p[1])}else{e.setAttribute('cx',p[0]);e.setAttribute('cy',p[1])}};
 put('hh',hp);put('hg',hp);put('mh',mp);put('mg',mp);
 const r=document.getElementById('clkr');if(r)r.innerHTML='You set the clock to <b>'+T2(CK.h,CK.m)+'</b>'}
function clkWidget(){return '<div class="pics" id="clkw"></div><div class="clkr" id="clkr"></div><div class="clkb" id="clkb"><button class="pill" onclick="clkStep(\'h\',-1)">Hour −</button><button class="pill" onclick="clkStep(\'h\',1)">Hour +</button><button class="pill" onclick="clkStep(\'m\',-1)">Minute −</button><button class="pill" onclick="clkStep(\'m\',1)">Minute +</button></div><p class="small" style="text-align:center;margin:4px 0 8px">Drag the <b style="color:var(--coral)">long hand</b> (minutes) and the <b>short hand</b> (hours), or use the buttons.</p><button class="nb" id="chk" onclick="chkClk()">Check</button>'}
function clkStep(w,d){if(!CK||CK.locked)return;if(w==='h')CK.h=m12(CK.h+d);else CK.m=(CK.m+d+60)%60;setHands()}
function initClk(q){
 CK={h:12,m:0,drag:null,locked:false};
 const w=document.getElementById('clkw');w.innerHTML=clockSVG(12,0,{size:260,id:'clkSvg',grab:true,nums:LVL===3?'quarter':'all'});setHands();
 const svg=document.getElementById('clkSvg');
 const ang=e=>{const r=svg.getBoundingClientRect(),k=200/r.width,dx=(e.clientX-r.left-r.width/2)*k,dy=(e.clientY-r.top-r.height/2)*k;let a=Math.atan2(dx,-dy)*180/Math.PI;if(a<0)a+=360;return {a:a,d:Math.sqrt(dx*dx+dy*dy)}};
 const upd=e=>{if(!CK||CK.locked||!CK.drag)return;const p=ang(e);
  if(CK.drag==='m'){CK.m=Math.round(p.a/6)%60}
  else{let hr=Math.round((p.a-CK.m*0.5)/30);hr=((hr%12)+12)%12;CK.h=hr===0?12:hr}
  setHands()};
 svg.addEventListener('pointerdown',e=>{if(CK.locked)return;e.preventDefault();const p=ang(e);CK.drag=p.d>52?'m':'h';try{svg.setPointerCapture(e.pointerId)}catch(x){}upd(e)});
 svg.addEventListener('pointermove',upd);
 svg.addEventListener('pointerup',()=>{if(CK)CK.drag=null});
 svg.addEventListener('pointercancel',()=>{if(CK)CK.drag=null});
}
function chkClk(){const q=cur();if(!CK||CK.locked)return;CK.locked=true;
 const ok=CK.h===q.h&&CK.m===q.m;lastGiven=T2(CK.h,CK.m);pending={val:lastGiven};
 const b=document.getElementById('clkb');if(b)b.style.display='none';
 fin(ok,(ok?'':'The correct time is <b>'+T2(q.h,q.m)+'</b>. ')+q.exp)}
function clkStatic(q,a){const p=String(a.val||'12:00').split(':');const w=document.getElementById('clkw');if(w)w.innerHTML=clockSVG(+p[0]||12,+p[1]||0,{size:240});
 const r=document.getElementById('clkr');if(r)r.innerHTML='You set the clock to <b>'+(a.val||'(nothing)')+'</b>';const b=document.getElementById('clkb');if(b)b.style.display='none'}

/* ---------- helpers for questions ---------- */
function wordsOf(h,m){
 if(m===0)return h+" o'clock";if(m===15)return 'quarter past '+h;if(m===30)return 'half past '+h;if(m===45)return 'quarter to '+nxt(h);
 return m<30?m+' minutes past '+h:(60-m)+' minutes to '+nxt(h)}
function durText(d){const hh=Math.floor(d/60),mm=d%60,a=hh?hh+(hh===1?' hour':' hours'):'',b=mm?mm+' minutes':'';return a&&b?a+' '+b:a||b}
/* wrong times that kids commonly pick */
function tDist(R,h,m){
 const c=[[(Math.round(m/5)%12)||12,(h%12)*5],[h,(m+30)%60],[nxt(h),m],[prv(h),m],[h,(m+5)%60],[h,(m+55)%60],[h,(m+15)%60],[h,(m+45)%60],[m12(h+5),(m+30)%60],[nxt(h),(m+5)%60],[prv(h),(m+55)%60]];
 const seen=new Set([T2(h,m)]),out=[];
 R.shuffle(c).forEach(p=>{const s=T2(p[0],p[1]);if(!seen.has(s)){seen.add(s);out.push(p)}});return out}
function expRead(h,m){
 const hm=m/5;
 if(m===0)return 'The short hand points to the '+h+' and the long hand points to the 12, so it is '+T2(h,m)+'.';
 if(m===30)return 'The short hand is halfway between '+h+' and '+nxt(h)+'. The long hand points to the 6, which is 30 minutes. The time is '+T2(h,m)+'.';
 if(m%5===0)return 'The short hand is just past the '+h+', so the hour is '+h+'. The long hand points to the '+hm+'. Count by 5s: that is '+m+' minutes. The time is '+T2(h,m)+'.';
 const base=Math.floor(m/5);
 return 'The short hand is just past the '+h+'. The long hand is '+(m%5)+' little mark'+(m%5>1?'s':'')+' after the '+(base||12)+'. Count by 5s to '+(base*5)+', then count '+(m%5)+' more: '+m+' minutes. The time is '+T2(h,m)+'.'}
function readQ(R,h,m,kind,ptxt,nums){
 const pics=clkPic(h,m,210,nums),exp=expRead(h,m);
 if(kind==='txt')return txt('What time does the clock show? Type the time like <b>4:15</b>.',[T2(h,m),String(h)+(m<10?'0':'')+m],exp,{pics});
 return mk(R,ptxt||'What time does the clock show?',T2(h,m),tDist(R,h,m).map(p=>T2(p[0],p[1])),exp,{pics})}
const rK=(R,p)=>R.f()<p?'txt':'mc';


const addT=(h,m,d)=>{let t=((h%12)*60+m+d)%720;if(t<0)t+=720;return [Math.floor(t/60)||12,t%60]};
const pairT=p=>T2(p[0],p[1]);
function exAdd(h,m,dm){const e=addT(h,m,dm),h1=Math.floor(dm/60),r=dm%60;let t=[h,m],o='Start at '+T2(h,m)+'. ';
 if(h1){t=addT(t[0],t[1],h1*60);o+='Add '+h1+(h1>1?' hours':' hour')+' to get '+pairT(t)+'. '}
 if(r){const to=60-t[1];o+=(r>to&&t[1]!==0?'From '+pairT(t)+' it is '+to+' minutes to '+nxt(t[0])+':00. Then add the other '+(r-to)+' minutes. ':'Add '+r+' minutes. ')}
 return o+'The time is <b>'+pairT(e)+'</b>.'}
const LV=(a,b,c)=>LVL===1?a:LVL===3?c:b;

/* ---------- topics (each one changes with the difficulty level: 1 Easy, 2 Normal, 3 Hard) ---------- */
NJ.reg({id:'c1',subj:'clock',name:'1. Hour and Half Hour',desc:'Read a clock to the hour and half hour',n:6,full:2,daily:1,gen:(R,n)=>gather(n,()=>{
 const h=R.int(1,12);
 if(LVL===3){const k=R.int(0,2);
  if(k===1){const m=R.pick([20,30,40,45]);return mk(R,'The clock shows <b>'+T2(h,m)+'</b>. Between which two numbers is the short (hour) hand?',h+' and '+nxt(h),[prv(h)+' and '+h,nxt(h)+' and '+m12(h+2),m12(h+5)+' and '+m12(h+6)],'At '+T2(h,m)+' the hour hand has moved past the '+h+' but has not reached the '+nxt(h)+' yet. It is between <b>'+h+' and '+nxt(h)+'</b>.',{pics:clkPic(h,m,200,'quarter')})}
  return readQ(R,h,R.pick([0,30]),rK(R,.5),null,'quarter')}
 return readQ(R,h,R.pick([0,0,30]),rK(R,LV(.2,.35,0)))})});

NJ.reg({id:'c2',subj:'clock',name:'2. Quarter Hours',desc:'Quarter past, half past, quarter to',n:6,full:2,daily:1,gen:(R,n)=>gather(n,()=>{
 const h=R.int(1,12),m=LVL===1?R.pick([0,30,15,45]):R.pick([15,45,15,45,30,0]),k=LVL===1?R.pick([0,2]):R.int(0,LVL===3?3:2);
 if(k===0){
  const w=wordsOf(h,m),pool=[];[0,15,30,45].forEach(mm=>[h,nxt(h),prv(h)].forEach(hh=>{if(!(hh===h&&mm===m))pool.push(wordsOf(hh,mm))}));
  const d=R.shuffle([...new Set(pool)].filter(x=>x!==w));
  return mk(R,'Which words tell the time on the clock?',w,d,expRead(h,m)+' In words, that is <b>'+w+'</b>.',{pics:clkPic(h,m,210,LVL===3?'quarter':'all')})}
 if(k===1){
  const w=wordsOf(h,m),d=tDist(R,h,m).filter(p=>p[1]%15===0).map(pairT);
  const e=m===45?'Quarter to '+nxt(h)+' means 15 minutes before '+nxt(h)+':00, so the time is '+T2(h,m)+'.':m===15?'A quarter of an hour is 15 minutes. Quarter past '+h+' is '+T2(h,m)+'.':m===30?'Half past '+h+' means 30 minutes past '+h+', so it is '+T2(h,m)+'.':h+" o'clock is "+T2(h,m)+'.';
  return mk(R,'Which time is the same as <b>'+w+'</b>?',T2(h,m),d,e)}
 if(k===3){const sm=R.pick([0,15,30,45]),op=R.pick([[15,'a quarter of an hour (15 minutes) after'],[-15,'a quarter of an hour (15 minutes) before'],[30,'half an hour (30 minutes) after'],[-30,'half an hour (30 minutes) before']]);
  const e=addT(h,sm,op[0]);return mk(R,'What time is <b>'+op[1]+'</b> <b>'+T2(h,sm)+'</b>?',pairT(e),[addT(h,sm,-op[0]),addT(h,sm,op[0]+60),addT(h,sm,op[0]-60),addT(h,sm,Math.sign(op[0])*45)].map(pairT),'Move '+(op[0]>0?'forward ':'back ')+Math.abs(op[0])+' minutes from '+T2(h,sm)+': you get <b>'+pairT(e)+'</b>.')}
 return readQ(R,h,m,rK(R,.3),'What time does the clock show?')})});

NJ.reg({id:'c3',subj:'clock',name:'3. Count by Fives',desc:'Read a clock to the nearest 5 minutes',n:6,full:2,daily:1,gen:(R,n)=>gather(n,()=>{
 const h=R.int(1,12);
 if(LVL===1)return readQ(R,h,5*R.pick([1,2,4,5]),rK(R,.25));
 if(LVL===3){if(R.f()<.3){const m=5*R.int(7,11),left=60-m;return txt('The clock shows <b>'+T2(h,m)+'</b>. How many minutes until <b>'+nxt(h)+':00</b>?',[String(left)],'The long hand is on the '+(m/5)+'. From '+m+' to 60 is '+left+' minutes (60 − '+m+' = '+left+').',{num:true,pics:clkPic(h,m,200,'quarter')})}
  return readQ(R,h,5*R.int(1,11),rK(R,.5),null,'quarter')}
 return readQ(R,h,5*R.pick([1,2,4,5,7,8,10,11,1,2,4,5,7,8]),rK(R,.4))})});

NJ.reg({id:'c4',subj:'clock',name:'4. Exact Minute',desc:'Read a clock to the minute, and add minutes',n:6,full:2,daily:2,gen:(R,n)=>gather(n,()=>{
 const h=R.int(1,12);
 if(LVL===1){if(R.f()<.3){const m=5*R.int(7,11),left=60-m;return txt('It is <b>'+T2(h,m)+'</b>. How many minutes until <b>'+nxt(h)+':00</b>?',[String(left)],'From '+m+' to 60 is '+left+' minutes: 60 − '+m+' = '+left+'.',{num:true,pics:digPic(h,m)})}
  return readQ(R,h,5*R.int(0,11)+R.pick([1,2,4]),'mc')}
 let m=R.int(1,59);const k=R.int(0,3);
 if(LVL===3&&k===1){const dm=R.pick([7,9,12,13,17,18,22,26,28,33,38,42]);while(m%5===0)m=R.int(1,59);const e=addT(h,m,dm);
  return mk(R,'It is <b>'+T2(h,m)+'</b>. What time will it be in <b>'+dm+' minutes</b>?',pairT(e),[addT(h,m,dm+10),addT(h,m,dm-10),addT(h,m,dm+60),addT(h,m,-dm),addT(h,m,dm+5)].map(pairT),exAdd(h,m,dm),{pics:digPic(h,m)})}
 if(k===0||k===1){while(m%5===0)m=R.int(1,59);return readQ(R,h,m,rK(R,.45),null,LVL===3?'quarter':'all')}
 if(k===2){while(m%5===0||m<31)m=R.int(31,59);const left=60-m;return txt('It is <b>'+T2(h,m)+'</b>. How many minutes until <b>'+nxt(h)+':00</b>?',[String(left)],'From '+m+' to 60 is '+left+' minutes. Count up from '+m+' to 60, or do 60 − '+m+' = '+left+'.',{num:true,pics:digPic(h,m)})}
 while(m<6||m>54||m%5===0)m=R.int(6,54);
 return mk(R,'The long hand on a clock is exactly on the <b>'+Math.floor(m/5)+'</b> and then moves '+(m%5)+' more little marks. How many minutes after the hour is it?',String(m),[String(Math.floor(m/5)),String(Math.floor(m/5)*5),String(m+5),String(m-5),String(m+1)],'Count by 5s to '+(Math.floor(m/5)*5)+' and then add '+(m%5)+' more: '+m+' minutes.',{},true)})});

NJ.reg({id:'c5',subj:'clock',name:'5. Time in Words',desc:'Minutes past and minutes to the hour',n:6,full:2,daily:1,gen:(R,n)=>gather(n,()=>{
 const h=R.int(1,12);let m=5*R.pick(LVL===1?[1,2,4,5]:[1,2,4,5,7,8,10,11]);
 if(LVL===3){do{m=R.pick([R.int(1,29),R.int(31,59)])}while(m%15===0)}
 const k=R.int(0,1);
 if(k===0){const w=wordsOf(h,m),H=h,M=m;
  const d=[T2(H,60-M),T2(nxt(H),M),T2(nxt(H),60-M)].concat(tDist(R,H,M).map(pairT));
  const e=m<30?w+': the time is '+m+' minutes <b>after</b> '+h+':00, so it is '+T2(h,m)+'.':w+': the time is '+(60-m)+' minutes <b>before</b> '+nxt(h)+':00. That is '+h+':'+m+'. So the time is '+T2(h,m)+'.';
  return mk(R,'Which time is the same as <b>'+w+'</b>?',T2(h,m),d,e)}
 const w=wordsOf(h,m),sw=m<30?[m+' minutes to '+h,(60-m)+' minutes past '+h,m+' minutes past '+nxt(h)]:[(60-m)+' minutes past '+h,m+' minutes to '+nxt(h),(60-m)+' minutes past '+nxt(h)];
 return mk(R,'Which words tell the time on the clock?',w,sw,expRead(h,m)+' The minute hand is '+(m<30?'on the right side of the clock, so we say "past".':'on the left side of the clock, so we say "to" the next hour.'),{pics:clkPic(h,m,210,LVL===3?'quarter':'all')})})});

function closeD(R,h,m){const c=[[h,(m+3)%60],[h,(m+57)%60],[h,(m+2)%60],[h,(m+58)%60],[nxt(h),m],[prv(h),m],[(Math.round(m/5)%12)||12,(h%12)*5],[h,(m+30)%60]];const seen=new Set([T2(h,m)]),o=[];R.shuffle(c).forEach(p=>{const s=T2(p[0],p[1]);if(!seen.has(s)){seen.add(s);o.push(p)}});return o}
NJ.reg({id:'c6',subj:'clock',name:'6. Match Digital and Analog',desc:'Match digital clocks to analog clocks',n:6,full:3,daily:1,gen:(R,n)=>gather(n,()=>{
 const h=R.int(1,12),k=LVL===1?R.int(0,1):R.int(0,2),nm=LVL===3?'quarter':'all';
 if(k===0){let m=R.pick(LVL===1?[0,15,30,45]:[0,15,30,45,5,10,20,25,35,40,50,55]);if(LVL===3)m=R.int(1,59);
  const d=(LVL===3?closeD(R,h,m):tDist(R,h,m)).slice(0,3);
  return mk(R,'Which analog clock shows the same time as the digital clock?',clockSVG(h,m,{size:112,nums:nm}),d.map(p=>clockSVG(p[0],p[1],{size:112,nums:nm})),'The digital clock shows '+T2(h,m)+'. '+expRead(h,m).replace(/ The time is.*$/,'')+' That matches the clock with the short hand near '+h+' and the long hand '+(m%5===0?'on the '+(m/5||12):'near the '+(Math.round(m/5)||12))+'.',{pics:digPic(h,m)})}
 if(k===1){
  if(LVL===3){let m=R.int(1,59);while(m%5===0)m=R.int(1,59);const a=Math.floor(m/5)||12,b=nxt(a);
   return mk(R,'The digital clock shows <b>'+T2(h,m)+'</b>. Between which two numbers is the long (minute) hand?',a+' and '+b,[m12(a+1)+' and '+m12(a+2),m12(a-1)+' and '+a,h+' and '+nxt(h)],'Count by 5s: '+(Math.floor(m/5)*5)+' minutes is on the '+a+' and '+(Math.floor(m/5)*5+5)+' minutes is on the '+b+'. '+m+' is in between, so the long hand is between the <b>'+a+' and '+b+'</b>.',{pics:digPic(h,m)})}
  const m=R.pick([5,10,15,20,25,30,35,40,45,50,55]),mm=m/5,pool=[];for(let x=1;x<=12;x++)if(x!==mm)pool.push(x);
  return mk(R,'The digital clock shows <b>'+T2(h,m)+'</b>. Which number does the long (minute) hand point to on an analog clock?',String(mm),R.sample(pool,3).map(String),'Minutes are counted by 5s around the clock. '+m+' minutes is '+mm+' groups of 5, so the long hand points to the <b>'+mm+'</b>.',{pics:digPic(h,m)},true)}
 const m=LVL===3?R.int(1,59):R.pick([0,15,30,45,10,20,40,50]);
 return mk(R,'Which digital time matches the analog clock?',T2(h,m),(LVL===3?closeD(R,h,m):tDist(R,h,m)).slice(0,3).map(pairT),expRead(h,m),{pics:clkPic(h,m,210,nm)})})});

NJ.reg({id:'c7',subj:'clock',name:'7. Set the Clock',desc:'Drag the hands to show a time',n:5,full:3,daily:1,gen:(R,n)=>gather(n,()=>{
 const h=R.int(1,12);let m=R.pick([0,30,15,45,5,10,20,25,35,40,50,55,0,30,R.int(1,59)]);
 if(LVL===1)m=R.pick([0,30,0,30,15,45]);
 if(LVL===3){m=R.int(1,59);if(R.f()<.2)m=R.pick([0,30,15,45])}
 const e=m===0?'For '+T2(h,m)+', put the short hand on the '+h+' and the long hand on the 12.':m%5===0?'For '+T2(h,m)+', the short hand goes just past the '+h+'. The long hand goes to the '+(m/5)+' because '+(m/5)+' × 5 = '+m+' minutes.':'For '+T2(h,m)+', the short hand goes just past the '+h+'. For '+m+' minutes, put the long hand '+(m%5)+' little mark'+(m%5>1?'s':'')+' past the '+(Math.floor(m/5)||12)+'.';
 return {t:'clk',q:'Set the clock to <b>'+T2(h,m)+'</b>.'+(LVL===3?' This clock only shows 12, 3, 6 and 9.':''),h:h,m:m,exp:e}})});

const EVENTS=[['wake up',7,0,'a.m.'],['eat breakfast',7,30,'a.m.'],['start school',8,30,'a.m.'],['have morning recess',10,15,'a.m.'],['eat lunch',12,0,'p.m.'],['get out of school',3,0,'p.m.'],['play outside after school',4,30,'p.m.'],['eat dinner',6,15,'p.m.'],['take a bath',7,30,'p.m.'],['go to bed',8,30,'p.m.'],['watch the sunrise',6,10,'a.m.'],['look at the stars',9,0,'p.m.'],['eat an afternoon snack',3,45,'p.m.'],['brush teeth after waking up',7,10,'a.m.']];
const NAMES=['Maya','Sam','Leo','Ava','Noah','Zoe','Ben','Lily'];
const ap24=x=>({h:(Math.floor(x/60)%12)||12,m:x%60,ap:Math.floor(x/60)%24>=12?'p.m.':'a.m.'});
NJ.reg({id:'c8',subj:'clock',name:'8. A.M. and P.M.',desc:'Morning, afternoon and night times',n:6,full:2,daily:1,gen:(R,n)=>gather(n,()=>{
 const e=R.pick(EVENTS),nm=R.pick(NAMES),k=LVL===1?R.int(0,1):LVL===3?R.pick([1,3,4,4,5,5]):R.int(0,3),why='a.m. is from midnight to noon (morning). p.m. is from noon to midnight (afternoon and night). ';
 const part=e[3]==='a.m.'?'in the morning':(e[1]>=6&&e[1]!==12?(e[1]>=8?'at night':'in the evening'):'in the afternoon');
 if(k===0)return mk(R,nm+' will <b>'+e[0]+'</b> at <b>'+T2(e[1],e[2])+'</b>. Is that a.m. or p.m.?',e[3],[e[3]==='a.m.'?'p.m.':'a.m.'],why+'People '+e[0]+' '+part+', so the answer is <b>'+e[3]+'</b>.',{},false,2);
 if(k===1){const other=EVENTS.filter(x=>x[3]!==e[3]&&x!==e),o2=R.sample(other,2);
  const opts=[T2(e[1],e[2])+' '+e[3],T2(e[1],e[2])+' '+(e[3]==='a.m.'?'p.m.':'a.m.')].concat(o2.map(x=>T2(x[1],x[2])+' '+x[3]));
  return mk(R,'Which is the best time to <b>'+e[0]+'</b>?',opts[0],opts.slice(1),why+'People '+e[0]+' '+part+', so <b>'+opts[0]+'</b> fits best.')}
 if(k===2){if(R.f()<.5)return mk(R,'Which time is <b>midnight</b>?','12:00 a.m.',['12:00 p.m.','6:00 a.m.','6:00 p.m.'],'Midnight is the middle of the night and the start of a new day: 12:00 a.m. Noon is 12:00 p.m.');return mk(R,'Which time is <b>noon</b>?','12:00 p.m.',['12:00 a.m.','6:00 a.m.','6:00 p.m.'],'Noon is the middle of the day: 12:00 p.m. Midnight is 12:00 a.m.')}
 if(k===3)return mk(R,'The digital clock shows the time '+nm+' will <b>'+e[0]+'</b>. Which part of the day is it?',e[3]==='a.m.'?'morning':(e[1]>=6&&e[1]!==12&&e[1]<12?'evening / night':'afternoon'),e[3]==='a.m.'?['afternoon','evening / night','midnight']:['morning','midnight','sunrise'],why+T2(e[1],e[2])+' '+e[3]+' is in the '+(e[3]==='a.m.'?'morning':(e[1]>=6&&e[1]!==12?'evening or night':'afternoon'))+'.',{pics:digPic(e[1],e[2],e[3])});
 if(k===4){const sh=R.int(10,11),sm=R.pick([0,10,15,20,30,40,45,50]),st=sh*60+sm,dur=R.pick([30,35,40,45,50,55,60,75,90]);
  if(st+dur<720)return null;const en=ap24(st+dur),good=en.h+':'+(en.m<10?'0':'')+en.m+' '+en.ap,flip=en.h+':'+(en.m<10?'0':'')+en.m+' '+(en.ap==='p.m.'?'a.m.':'p.m.');
  const opts=[good,flip];[15,-15,60,-60].forEach(d=>{const z=ap24(st+dur+d);const s=z.h+':'+(z.m<10?'0':'')+z.m+' '+z.ap;if(opts.indexOf(s)<0)opts.push(s)});
  return mk(R,nm+' starts lunch at <b>'+T2(sh,sm)+' a.m.</b> and it lasts <b>'+durText(dur)+'</b>. What time does it end?',good,opts.slice(1),'Start at '+T2(sh,sm)+' a.m. Add '+durText(dur)+'. When the clock passes 11:59 a.m., it becomes 12:00 <b>p.m.</b> (noon). The lunch ends at <b>'+good+'</b>.')}
 const bh=R.int(7,9),wh=R.int(5,8),hrs=(12-bh)+wh;
 return mk(R,nm+' went to bed at <b>'+bh+':00 p.m.</b> and woke up at <b>'+wh+':00 a.m.</b> How many hours did '+nm+' sleep?',hrs+' hours',[(hrs+1)+' hours',(hrs-1)+' hours',(hrs+2)+' hours',(hrs-2)+' hours'],'From '+bh+':00 p.m. to midnight is '+(12-bh)+' hours. From midnight to '+wh+':00 a.m. is '+wh+' more hours. '+(12-bh)+' + '+wh+' = <b>'+hrs+' hours</b>.')})});

NJ.reg({id:'c9',subj:'clock',name:'9. Elapsed Time',desc:'How long did it take? What time will it end?',n:6,full:2,daily:1,gen:(R,n)=>gather(n,()=>{
 const sh=R.int(1,9),k=LVL===1?R.int(0,1):R.int(0,3);
 const sm=LVL===1?R.pick([0,30]):LVL===3?5*R.int(0,11):R.pick([0,15,30,45]),start=sh*60+sm;
 const tm=x=>{let hh=Math.floor(x/60)%12;if(hh===0)hh=12;return [hh,x%60]};
 if(k<=1){const dur=R.pick(LVL===1?[30,60,30,60,90]:LVL===3?[35,40,55,65,80,95,110,130,145,170,185]:[15,30,45,60,75,90,120]),end=start+dur,[eh,em]=tm(end);
  const th=R.pick(['A movie','Art class','A soccer game','Reading time','A bike ride','A birthday party']);
  const opts=[T2(eh,em)],tryAdd=x=>{const z=tm(x),s=T2(z[0],z[1]);if(opts.indexOf(s)<0)opts.push(s)};
  [end+15,end-15,end+60,end-60,end+30,end-30,end+10,end-10].forEach(tryAdd);
  const exp=exAdd(sh,sm,dur);
  if(k===0)return txt(th+' starts at <b>'+T2(sh,sm)+'</b> and lasts <b>'+durText(dur)+'</b>. What time does it end? Type it like <b>4:15</b>.',[T2(eh,em),String(eh)+(em<10?'0':'')+em],exp,{pics:clkPic(sh,sm,170)});
  return mk(R,th+' starts at <b>'+T2(sh,sm)+'</b> and lasts <b>'+durText(dur)+'</b>. What time does it end?',opts[0],opts.slice(1,4),exp)}
 if(k===2){const dur=LVL===3?R.pick([35,50,65,80,95,110,125,140,155]):R.pick([15,20,30,45,50,60,75,90]),sm2=LVL===3?5*R.int(0,11):R.pick([0,5,10,15,20,30,45]),st=sh*60+sm2,[eh,em]=tm(st+dur),nm=R.pick(NAMES);
  const exp='From '+T2(sh,sm2)+' to '+T2(eh,em)+': '+(dur>=60?'count the hours first. '+Math.floor(dur/60)+' hour'+(dur>=120?'s':'')+(dur%60?' and '+(dur%60)+' minutes':'')+' passed. ':'count up the minutes. ')+'That is <b>'+durText(dur)+'</b>'+(dur>=60?' ('+dur+' minutes)':'')+'.';
  if(LVL===3||dur>=90)return mk(R,nm+' started homework at <b>'+T2(sh,sm2)+'</b> and finished at <b>'+T2(eh,em)+'</b>. How long did it take?',durText(dur),[dur+15,dur-15,dur+30,dur-30,dur+60,dur-60,dur+10].filter(x=>x>0).map(durText),exp);
  return mk(R,nm+' started homework at <b>'+T2(sh,sm2)+'</b> and finished at <b>'+T2(eh,em)+'</b>. How many minutes did it take?',String(dur),[dur+15,dur-15,dur+10,dur-10,dur+30].filter(x=>x>0).map(String),exp,{},true)}
 const hrs=R.int(1,4),sh2=R.int(1,12);
 if(LVL===3){const dm=R.pick([30,45,15]),tot=hrs*60+dm,e=addT(sh2,0,tot);
  return mk(R,'It is <b>'+T2(sh2,0)+'</b> now. What time will it be in <b>'+durText(tot)+'</b>?',pairT(e),[addT(sh2,0,tot+30),addT(sh2,0,tot-30),addT(sh2,0,hrs*60),addT(sh2,0,tot+60)].map(pairT),exAdd(sh2,0,tot),{pics:clkPic(sh2,0,170,'quarter')})}
 const eh2=m12(sh2+hrs);
 return mk(R,'It is <b>'+T2(sh2,0)+'</b> now. What time will it be in <b>'+hrs+' hour'+(hrs>1?'s':'')+'</b>?',T2(eh2,0),[T2(m12(eh2+1),0),T2(prv(eh2),0),T2(m12(sh2-hrs),0),T2(sh2,hrs*10)].filter((x,i,a)=>x!==T2(eh2,0)&&a.indexOf(x)===i),'Count '+hrs+' hour'+(hrs>1?'s':'')+' forward from '+sh2+': you reach '+eh2+'. The time will be <b>'+T2(eh2,0)+'</b>.',{})})});
