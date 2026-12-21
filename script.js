const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
const ease=n=>n<.5?4*n*n*n:1-Math.pow(-2*n+2,3)/2;
const easeQuint=n=>n<.5?16*n**5:1-(-2*n+2)**5/2;
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const $=s=>document.querySelector(s);
const intro=$('.intro'),sequence=$('.sequence'),sequenceEnd=$('.sequence-end');
const track=$('#sequence-track'),cycle=$('.sequence-cycle');
const definition=$('.momentum-definition'),visual=$('.celebration-visual'),collage=$('.celebration-three');
const bridge=$('.momentum-bridge'),bridgeOrigin=$('.bridge-origin'),definitionTitle=$('.definition-title');
const transition=$('.profile-transition');
let bridgeStart=null;
const profiles=$('.profiles'),profileTrack=$('#profile-track');
const cards=[...document.querySelectorAll('.profile-card')];
const nameField=$('.name-field'),nameChips=[...document.querySelectorAll('.name-chip')];
const spreadPoints=[[402,272],[918,466],[341,117],[854,110],[1142,113],[92,287],[298,419],[809,647],[638,206],[1085,242],[204,532],[461,619],[663,532],[1085,625],[1183,422]];
const mobileSpread=[[.04,.30],[.66,.66],[.56,.22],[.66,.30],[.38,.14],[.05,.14],[.35,.30],[.58,.74],[.68,.14],[.18,.22],[.07,.66],[.22,.74],[.38,.66],[.42,.82],[.05,.82]];
const binaryCanvas=$('.binary-canvas'),binaryCtx=binaryCanvas.getContext('2d');
const solidNumber=$('.solid-number');
let binaryParticles=[],binaryCentroids=[],binaryScale=1,binaryFontSize=120;
const progress=$('.progress span'),cursor=$('.cursor-horse'),cursorTrail=$('.cursor-trail');
let sequenceState='idle',sequencePhase=0,settleUntil=0;
let bridgeAllowed=false;
function stageProgress(element){
  const distance=element.offsetHeight-innerHeight;
  return distance>0?clamp(-element.getBoundingClientRect().top/distance):0;
}
for(let n=0;n<4;n++)track.append(cycle.cloneNode(true));
nameChips.forEach((chip,i)=>{chip.dataset.bit=String(i%2);});
function sizeBinaryCanvases(){
  const ratio=Math.min(devicePixelRatio||1,2);
  binaryScale=ratio;
  binaryCanvas.width=Math.max(1,Math.round(nameField.clientWidth*ratio));
  binaryCanvas.height=Math.max(1,Math.round(nameField.clientHeight*ratio));
  rebuildBinary();
}
function rebuildBinary(){
  const mask=document.createElement('canvas');
  mask.width=binaryCanvas.width;mask.height=binaryCanvas.height;
  const m=mask.getContext('2d');
  /* 모바일: 숫자를 화면 폭의 약 80%까지 키우고 촘촘하게 샘플링해야 0·1 조각으로 [ 06 ]이 읽힌다 */
  const w=nameField.clientWidth,narrow=w<900;
  m.font='100px D2Coding';
  const per100=Math.max(1,m.measureText('[ 06 ]').width);
  binaryFontSize=narrow?Math.min(120,w*.8/(per100/100)):Math.min(120,Math.max(54,w*.0833));
  solidNumber.style.fontSize=binaryFontSize+'px';
  m.fillStyle='#fff';
  m.font=(binaryFontSize*binaryScale)+'px D2Coding';
  m.textAlign='center';m.textBaseline='middle';
  const solidText='[ 06 ]';
  m.fillText(solidText,mask.width/2,mask.height/2);
  {m.strokeStyle='#fff';m.lineWidth=binaryFontSize*(narrow?.045:.03)*binaryScale;m.strokeText(solidText,mask.width/2,mask.height/2);}
  const pixels=m.getImageData(0,0,mask.width,mask.height).data;
  const step=narrow?Math.max(4,Math.round(4.6*binaryScale)):Math.max(5,Math.round(6.5*binaryScale));
  binaryParticles=[];
  const ownerOrder=[0,2,3,4,5,6,7,8,9,10,11,12,13,14,1];
  const totals=Array.from({length:15},()=>({x:0,y:0,count:0}));
  for(let y=step/2;y<mask.height;y+=step){
    for(let x=step/2;x<mask.width;x+=step){
      const index=(Math.floor(y)*mask.width+Math.floor(x))*4+3;
      if(pixels[index]>110){
        binaryParticles.push({x:x/binaryScale,y:y/binaryScale,bit:binaryParticles.length%2,owner:0});
      }
    }
  }
  binaryParticles.sort((a,b)=>a.x-b.x);
  binaryParticles.forEach((point,i)=>{
    const owner=ownerOrder[Math.min(14,Math.floor(i/binaryParticles.length*15))];
    point.owner=owner;
    totals[owner].x+=point.x;totals[owner].y+=point.y;totals[owner].count++;
  });
  const placed=Array(15).fill(0);
  binaryParticles.forEach(point=>{point.rank=placed[point.owner]++/Math.max(1,totals[point.owner].count-1);});
  binaryCentroids=totals.map(total=>total.count?[total.x/total.count,total.y/total.count]:[nameField.clientWidth/2,nameField.clientHeight/2]);
}
function renderSequence(){
  const distance=cycle.getBoundingClientRect().height*3.55;
  const position=easeQuint(sequencePhase);
  track.style.transform='translate3d(0,'+(-distance*position)+'px,0)';
  const speed=600*sequencePhase**4*(1-sequencePhase)**4;
  sequence.style.setProperty('--speed-blur',Math.min(1.4,speed*.65)+'px');
  $('.sequence-counter').textContent=String(Math.min(6,Math.floor(position*6)+1)).padStart(2,'0')+' / 06';
}
function renderBinary(p,mobile,owners){
  binaryCtx.setTransform(1,0,0,1,0,0);
  binaryCtx.clearRect(0,0,binaryCanvas.width,binaryCanvas.height);
  if(p<.23||p>.90)return;
  binaryCtx.setTransform(binaryScale,0,0,binaryScale,0,0);
  binaryCtx.fillStyle='#fff';
  binaryCtx.font=(mobile?6:7.5)+'px D2Coding';
  binaryCtx.textAlign='center';binaryCtx.textBaseline='middle';
  const solid=ease(clamp((p-.82)/.07));
  binaryParticles.forEach(particle=>{
    const owner=owners[particle.owner];
    if(!owner||owner.deposit<=0)return;
    binaryCtx.globalAlpha=ease(clamp((owner.deposit-particle.rank*.55)/.45))*(1-solid);
    binaryCtx.fillText(particle.bit?'1':'0',particle.x,particle.y);
  });
  binaryCtx.globalAlpha=1;
}
function renderNameField(){
  const p=stageProgress(transition),w=nameField.clientWidth,h=nameField.clientHeight,mobile=w<900;
  const fly=ease(clamp((p-.92)/.08));
  const sx=w/1440,sy=h/752;
  const columnOffsets=[0,150,307,439,571];
  const desktopLastWidth=Math.max(...nameChips.filter((_,i)=>i%5===4).map(chip=>chip.offsetWidth));
  const desktopGridLeft=(w-(columnOffsets[4]*sx+desktopLastWidth))/2;
  const mobileGap=w*.29;
  const mobileLastWidth=Math.max(...nameChips.filter((_,i)=>i%3===2).map(chip=>chip.offsetWidth));
  const mobileGridLeft=(w-(mobileGap*2+mobileLastWidth))/2;
  const owners=[];
  nameChips.forEach((chip,i)=>{
    const col=i%5,row=Math.floor(i/5);
    const gx=mobile?mobileGridLeft+(i%3)*mobileGap:desktopGridLeft+columnOffsets[col]*sx;
    const gy=mobile?h*(.27+Math.floor(i/3)*.10):(89+row*54)*sy;
    const px=mobile?mobileSpread[i][0]*w:spreadPoints[i][0]*sx;
    const py=mobile?mobileSpread[i][1]*h:spreadPoints[i][1]*sy;
    const start=i===0?.23:i===1?.245:.29+(i-2)*.024;
    const approach=ease(clamp((p-start)/.075));
    const deposit=ease(clamp((p-start-.078)/.055));
    const depart=ease(clamp((p-start-.14)/.10));
    const center=binaryCentroids[i];
    const placeX=center[0]-chip.offsetWidth-7;
    const placeY=center[1]-14;
    const direction=px<w/2?-1:1;
    const exitX=px+direction*(w+220);
    const appear=ease(clamp((p-(.04+i*.014))/.07));
    const x=gx+(placeX-gx)*approach+(px-placeX)*depart+(exitX-px)*fly+8;
    const y=gy+(placeY-gy)*approach+(py-placeY)*depart+((py-h/2)*.65)*fly+8;
    owners[i]={deposit};
    chip.style.transform='translate3d('+x+'px,'+y+'px,0) scale('+(.82+appear*.18)+')';
    chip.style.opacity=String(appear*(1-ease(clamp((fly-.65)/.35))));
    chip.style.setProperty('--token-opacity',String(approach*(1-deposit)));
  });
  renderBinary(p,mobile,owners);
  const solid=ease(clamp((p-.82)/.07));
  solidNumber.style.setProperty('--solid-opacity',String(solid));
  solidNumber.style.setProperty('--solid-scale',String(1+ease(clamp((p-.89)/.11))*1.55));
  const distortion=Math.sin(Math.PI*clamp((p-.90)/.08))**2;
  solidNumber.style.setProperty('--glitch-opacity',String(distortion*.38));
  transition.style.setProperty('--white-wipe',(ease(clamp((p-.92)/.08))*100)+'%');
}
function startSequence(){
  if(reduced||sequenceState!=='idle')return;
  sequenceState='running';updateGuide();
  intro.classList.add('is-departing');
  sequence.classList.add('is-running');
  setTimeout(()=>{
    if(sequenceState!=='running')return;
    scrollTo(0,sequence.offsetTop);
    const start=performance.now(),duration=6000;
    function frame(now){
      if(sequenceState!=='running')return;
      sequencePhase=clamp((now-start)/duration);
      renderSequence();
      const arrival=clamp((sequencePhase-.88)/.12);
      if(arrival>0)scrollTo(0,sequence.offsetTop+ease(arrival)*sequence.offsetHeight);
      if(sequencePhase<1)requestAnimationFrame(frame);
      else{
        sequence.classList.remove('is-running');
        sequenceState='done';
        scrollTo(0,sequenceEnd.offsetTop);
        bridgeAllowed=false;
        const originRect=bridgeOrigin.getBoundingClientRect();
        bridgeStart={x:originRect.left,y:originRect.top};
        settleUntil=performance.now()+1100;setTimeout(updateGuide,1150);
        update();
      }
    }
    requestAnimationFrame(frame);
  },630);
}
/* ── 장면 단위 자동 스크롤 ──
   한 번의 휠·스와이프·키 입력으로 다음(또는 이전) 장면이 완성되는 지점까지
   연출을 자동 재생하며 이동한다. 지점은 화면 크기에 따라 매번 다시 계산한다. */
const visualPauseY=()=>visual.offsetTop+(visual.offsetHeight-innerHeight)*.78;
const easeSine=t=>-(Math.cos(Math.PI*t)-1)/2;
const stageY=(el,p)=>el.offsetTop+Math.max(0,el.offsetHeight-innerHeight)*p;
function invertEase(target){let lo=0,hi=1;for(let i=0;i<24;i++){const mid=(lo+hi)/2;if(ease(mid)<target)lo=mid;else hi=mid;}return (lo+hi)/2;}
function sceneStops(){
  const ih=innerHeight,mobile=innerWidth<=760,stops=[{y:0}];
  stops.push({y:sequenceEnd.offsetTop});
  stops.push({y:stageY(definition,.72)});
  stops.push({y:visualPauseY(),min:2600});
  const inner=collage.firstElementChild,collageEnd=collage.offsetTop+collage.offsetHeight-ih;
  /* 콜라주는 한 화면 레이아웃: 제목·사진·시가 모두 나타난 지점에서 한 번만 멈춘다 */
  stops.push({y:Math.min(collageEnd,collage.offsetTop-ih+.92*(ih+inner.offsetHeight*.30)),min:1800});
  stops.push({y:stageY(rolling,1)}); /* 고정된 소개 화면의 끝: 다음 입력 때 바로 이름 연출 시작 */
  stops.push({y:stageY(transition,.895),min:6200});
  stops.push({y:profiles.offsetTop,min:2400}); /* 프로필(편지) 구간은 자유 스크롤: 입구에서만 멈춘다 */
  const max=document.documentElement.scrollHeight-ih;
  return stops.map(s=>({...s,y:Math.round(clamp(s.y,0,max))})).sort((a,b)=>a.y-b.y);
}
const rolling=$('.rolling');
let autoScrolling=false,autoEnd=0,lastWheelAt=0;
function engineActive(){return !reduced&&sequenceState!=='running'&&scrollY>=sequenceEnd.offsetTop-8;}
/* 프로필(편지) 구간 안에서는 데스크톱·모바일 모두 평소처럼 스크롤하고, 맨 위에서 위로 올릴 때만 이전 장면으로 */
const inFreeZone=dir=>scrollY>=profiles.offsetTop-4&&!(dir<0&&scrollY<=profiles.offsetTop+4);

/* ── 우측 하단 스크롤 안내 ── */
const guide=$('.scroll-guide'),guideEn=$('.sg-en'),guideKo=$('.sg-ko');
const coarse=matchMedia('(pointer:coarse)').matches;
let guideKey='';
function updateGuide(){
  if(reduced){guide.hidden=true;return;}
  const mobile=innerWidth<=760,max=document.documentElement.scrollHeight-innerHeight;
  const playing=autoScrolling||sequenceState==='running'||performance.now()<settleUntil;
  const inProfiles=scrollY>=profiles.offsetTop-4;
  let state,en,ko;
  if(performance.now()<hintUntil){state='hint';en='TAP KDM+ BUSAN ↖';ko='처음부터 다시 보려면 왼쪽 위 로고를 눌러 주세요';}
  else if(playing){state='playing';en='PLAYING';ko='장면이 재생되는 중이에요. 잠시만 기다려 주세요';}
  else if(inProfiles&&(mobile||scrollY>=max-4)){state='done';en=coarse?'TAP A NAME':'CLICK A NAME';ko='이름을 누르면 편지가 열려요';}
  else if(inProfiles){state='side';en='SCROLL →';ko='스크롤해서 이름을 찾고, 누르면 편지가 열려요';}
  else{state='next';en=coarse?'SWIPE UP ONCE':'SCROLL ONCE';ko=coarse?'한 번만 밀어 올리면 다음 장면이 재생돼요':'한 번만 스크롤하면 다음 장면이 재생돼요';}
  if(state+en===guideKey)return;
  guideKey=state+en;
  guide.dataset.state=state;guideEn.textContent=en;guideKo.textContent=ko;
}
/* ── 편지(프로필) 구간 잠금 ──
   한 번 프로필까지 내려오면 위로 올려도 인트로·장면으로 돌아가지 않는다.
   처음부터 다시 보려면 왼쪽 위 KDM+ BUSAN 로고를 누른다. 편지 화면에서 돌아올 때도 유지. */
const LOCK_KEY='kdm-letters-locked';
let lettersLocked=sessionStorage.getItem(LOCK_KEY)==='1'||location.hash==='#profiles';
let autoToken=0,hintUntil=0;
/* 잠기면 프로필 위의 장면을 문서에서 빼 둔다(body.letters-only).
   스크롤을 강제로 되돌리지 않으므로 휴대폰 관성 스크롤과 싸우며 떨리거나 맨 위까지 밀려 인트로가 재생되는 일이 없다. */
function applyLettersOnly(on){
  if(document.body.classList.contains('letters-only')===on)return;
  const offset=scrollY-profiles.offsetTop;
  document.body.classList.toggle('letters-only',on);
  if(on)scrollTo({top:Math.max(0,offset),behavior:'instant'});
}
function lockLetters(){
  if(!lettersLocked){lettersLocked=true;sessionStorage.setItem(LOCK_KEY,'1');}
  applyLettersOnly(true);
}
function guardLetters(){
  if(reduced||autoScrolling)return;
  if(scrollY>=profiles.offsetTop-4)lockLetters();
}
function showLogoHint(){hintUntil=performance.now()+2800;updateGuide();setTimeout(updateGuide,2850);}
function restartIntro(){
  lettersLocked=false;sessionStorage.removeItem(LOCK_KEY);
  applyLettersOnly(false);sizeBinaryCanvases();
  autoToken++;autoScrolling=false;document.body.classList.remove('is-auto');
  sequenceState='idle';sequencePhase=0;settleUntil=0;bridgeAllowed=false;bridgeStart=null;
  intro.classList.remove('is-departing');sequence.classList.remove('is-running');
  renderSequence();
  history.replaceState(null,'',location.pathname+location.search);
  scrollTo({top:0,behavior:'instant'});
  hintUntil=0;update();
}
document.querySelector('.site-header a[href="#intro"]').addEventListener('click',e=>{e.preventDefault();restartIntro();});
function goScene(dir){
  if(autoScrolling)return;
  let stops=sceneStops();const y=scrollY;
  if(lettersLocked)stops=stops.filter(s=>s.y>=profiles.offsetTop-4);
  const target=dir>0?stops.find(s=>s.y>y+4):[...stops].reverse().find(s=>s.y<y-4);
  if(!target){if(dir<0&&lettersLocked)showLogoHint();return;}
  if(dir>0&&sequenceState==='done')bridgeAllowed=true;
  const from=y,distance=target.y-from,screens=Math.abs(distance)/innerHeight;
  const back=dir<0;
  const duration=back?clamp(500+screens*260,650,1600):Math.max(target.min||0,clamp(700+screens*620,900,4600));
  autoScrolling=true;document.body.classList.add('is-auto');updateGuide();
  const start=performance.now(),token=++autoToken;
  (function frame(now){
    if(token!==autoToken)return;
    const t=clamp((now-start)/duration);
    scrollTo({top:from+distance*easeSine(t),behavior:'instant'});
    update();
    if(t<1)requestAnimationFrame(frame);
    else{autoScrolling=false;autoEnd=performance.now();document.body.classList.remove('is-auto');guardLetters();updateGuide();}
  })(start);
}
function interceptForward(event){
  if(reduced)return;
  if(sequenceState==='running'||performance.now()<settleUntil){event.preventDefault();return;}
  if(!engineActive()){
    if(event.deltaY>0&&sequenceState==='idle'){event.preventDefault();startSequence();}
    return;
  }
  const dirW=(Math.abs(event.deltaY)>=Math.abs(event.deltaX)?event.deltaY:event.deltaX)>0?1:-1;
  if(inFreeZone(dirW))return;
  event.preventDefault();
  const now=performance.now(),gap=now-lastWheelAt;lastWheelAt=now;
  if(autoScrolling)return;
  const delta=Math.abs(event.deltaY)>=Math.abs(event.deltaX)?event.deltaY:event.deltaX;
  if(Math.abs(delta)<3)return;
  if(gap<200&&now-autoEnd<1400)return; /* 트랙패드 관성으로 연달아 넘어가지 않도록 */
  goScene(delta>0?1:-1);
}
addEventListener('wheel',interceptForward,{passive:false});
let touchX=0,touchY=0,touchUsed=false;
addEventListener('touchstart',e=>{
  touchX=e.touches[0]?.clientX??0;touchY=e.touches[0]?.clientY??0;touchUsed=false;
},{passive:true});
addEventListener('touchmove',e=>{
  if(reduced)return;
  if(sequenceState==='running'||performance.now()<settleUntil){e.preventDefault();return;}
  const t=e.touches[0];if(!t)return;
  const dx=touchX-t.clientX,dy=touchY-t.clientY;
  if(!engineActive()){
    if(dy>12&&sequenceState==='idle'){e.preventDefault();startSequence();}
    return;
  }
  if(!autoScrolling&&scrollY>=profiles.offsetTop-4&&(Math.abs(dy)<=6||inFreeZone(dy>0?1:-1)))return;
  e.preventDefault();
  if(touchUsed||autoScrolling)return;
  const inProfiles=scrollY>=profiles.offsetTop-4;
  const horizontal=inProfiles&&Math.abs(dx)>Math.abs(dy);
  const d=horizontal?dx:dy;
  if(Math.abs(d)<28)return;
  touchUsed=true;goScene(d>0?1:-1);
},{passive:false});
addEventListener('keydown',e=>{
  if(reduced||e.altKey||e.ctrlKey||e.metaKey)return;
  const next=['ArrowDown','PageDown','ArrowRight'].includes(e.key)||(e.key===' '&&!e.shiftKey);
  const prev=['ArrowUp','PageUp','ArrowLeft'].includes(e.key)||(e.key===' '&&e.shiftKey);
  if(!next&&!prev)return;
  if(sequenceState==='running'||performance.now()<settleUntil){e.preventDefault();return;}
  if(!engineActive()){
    if(next&&sequenceState==='idle'){e.preventDefault();startSequence();}
    return;
  }
  if(inFreeZone(next?1:-1))return;
  e.preventDefault();
  if(!e.repeat)goScene(next?1:-1);
});
function update(){
  const max=document.documentElement.scrollHeight-innerHeight;
  progress.style.transform='scaleX('+(max>0?scrollY/max:0)+')';
  if(reduced)return;
  guardLetters();
  visual.classList.toggle('is-paused',Math.abs(scrollY-visualPauseY())<6);
  updateGuide();
  if(sequenceState==='done'&&scrollY<intro.offsetTop+innerHeight*.35){
    sequenceState='idle';sequencePhase=0;bridgeAllowed=false;bridgeStart=null;renderSequence();intro.classList.remove('is-departing');
  }
  const definitionTop=definition.getBoundingClientRect().top;
  const bridgeP=clamp((innerHeight-definitionTop)/innerHeight);
  const bridgeActive=bridgeAllowed&&definitionTop>0&&definitionTop<innerHeight;
  if(definitionTop>innerHeight+1)bridgeStart=null;
  if(bridgeActive){
    if(!bridgeStart){const r=bridgeOrigin.getBoundingClientRect();bridgeStart={x:r.left,y:r.top};}
    const t=ease(bridgeP),scale=innerWidth<=760?1+1.67*t:1+1.5*t;
    const targetX=(innerWidth-bridge.offsetWidth*scale)/2;
    const targetY=innerHeight*.243;
    bridge.style.transform='translate3d('+(bridgeStart.x+(targetX-bridgeStart.x)*t)+'px,'+(bridgeStart.y+(targetY-bridgeStart.y)*t)+'px,0) scale('+scale+')';
  }
  bridge.style.opacity=bridgeActive?'1':'0';
  bridgeOrigin.style.opacity=bridgeActive?'0':'';
  definitionTitle.style.opacity=definitionTop<=0?'1':'0';
  const dp=stageProgress(definition);
  definition.style.setProperty('--term-opacity',ease(clamp((dp-.05)/.07)));
  definition.style.setProperty('--en-opacity',ease(clamp((dp-.29)/.11)));
  definition.style.setProperty('--ko-opacity',ease(clamp((dp-.55)/.11)));
  const vp=stageProgress(visual);
  const imageIn=ease(clamp((vp-.02)/.29));
  const imageOut=ease(clamp((vp-.79)/.17));
  const imageFade=1-ease(clamp((vp-.91)/.08));
  visual.style.setProperty('--visual-opacity',String(imageFade));
  visual.style.setProperty('--visual-scale',String(.72+.28*imageIn-.17*imageOut));
  visual.style.setProperty('--visual-y',((1-imageIn)*innerHeight*1.12-imageOut*innerHeight*1.1)+'px');
  visual.style.setProperty('--visual-radius',((1-imageIn)*22+imageOut*18)+'px');
  const whiteIn=ease(clamp((vp-.03)/.13));
  const whiteOut=ease(clamp((vp-.65)/.22));
  visual.style.setProperty('--canvas-white',String(whiteIn*(1-whiteOut)));
  const messageIn=ease(clamp((vp-.56)/.13));
  const messageOut=ease(clamp((vp-.88)/.10));
  visual.style.setProperty('--scrim-opacity',String(ease(clamp((vp-.52)/.13))*(1-messageOut)));
  visual.style.setProperty('--message-opacity',String(messageIn*(1-messageOut)));
  visual.style.setProperty('--message-ko-opacity',String(ease(clamp((vp-.63)/.12))*(1-messageOut)));
  const cp=clamp((innerHeight-collage.getBoundingClientRect().top)/(innerHeight+collage.firstElementChild.offsetHeight*.30));
  const mainIn=ease(clamp((cp-.28)/.15));
  const rightIn=ease(clamp((cp-.44)/.14));
  const leftIn=ease(clamp((cp-.68)/.14));
  collage.style.setProperty('--main-enter',String(mainIn));
  collage.style.setProperty('--right-enter',String(rightIn));
  collage.style.setProperty('--left-enter',String(leftIn));
  collage.style.setProperty('--main-shift',((1-mainIn)*64)+'px');
  collage.style.setProperty('--right-shift',((1-rightIn)*64)+'px');
  collage.style.setProperty('--left-shift',((1-leftIn)*64)+'px');
  collage.style.setProperty('--poem-enter',String(ease(clamp((cp-.73)/.13))));
  renderNameField();
  const pp=stageProgress(profiles),travel=Math.max(0,profileTrack.scrollWidth-innerWidth);
  profileTrack.style.transform='translate3d('+(-ease(pp)*travel)+'px,0,0)';
  cards.forEach((card,index)=>{
    const local=ease(clamp((pp*15-index)/2));
    card.style.setProperty('--spread-y',((1-local)*(index%2?65:-65))+'px');
    card.style.setProperty('--spread-scale',String(.75+local*.25));
    card.style.setProperty('--spread-opacity',String(.15+local*.85));
  });
}
let scheduled=false;
addEventListener('scroll',()=>{guardLetters();if(!scheduled)requestAnimationFrame(()=>{update();scheduled=false;});scheduled=true;},{passive:true});
addEventListener('resize',()=>{sizeBinaryCanvases();renderSequence();update();});
if(lettersLocked&&!reduced)applyLettersOnly(true);
sizeBinaryCanvases();renderSequence();update();
document.fonts?.load('120px D2Coding').then(()=>{rebuildBinary();update();});
if(matchMedia('(pointer:fine)').matches&&!reduced){
  let targetX=-120,targetY=-120,x=-120,y=-120;
  let lastPointerX=null,lastPointerY=null,runTimer=0;
  let lastStampX=null,lastStampY=null,hoofStep=0;
  addEventListener('pointermove',event=>{
    targetX=event.clientX-60;targetY=event.clientY-45;
    if(lastPointerX!==null&&Math.hypot(event.clientX-lastPointerX,event.clientY-lastPointerY)>1){
      cursor.classList.add('is-running');
      clearTimeout(runTimer);
      runTimer=setTimeout(()=>cursor.classList.remove('is-running'),170);
    }
    lastPointerX=event.clientX;lastPointerY=event.clientY;
    if(lastStampX===null){lastStampX=event.clientX;lastStampY=event.clientY;return;}
    const dx=event.clientX-lastStampX,dy=event.clientY-lastStampY;
    const distance=Math.hypot(dx,dy);
    if(distance<30)return;
    const ux=dx/distance,uy=dy/distance,side=hoofStep++%2?1:-1;
    const hoof=document.createElement('span');
    hoof.className='hoof-print';
    hoof.textContent='× ×\n×××\n ×';
    hoof.style.left=(event.clientX-ux*22-uy*side*9)+'px';
    hoof.style.top=(event.clientY-uy*22+ux*side*9)+'px';
    hoof.style.setProperty('--hoof-angle',(Math.atan2(dy,dx)*180/Math.PI+90)+'deg');
    cursorTrail.append(hoof);
    setTimeout(()=>hoof.remove(),1200);
    lastStampX=event.clientX;lastStampY=event.clientY;
  });
  document.addEventListener('mouseleave',()=>{cursor.classList.remove('is-running');clearTimeout(runTimer);});
  function moveCursor(){x+=(targetX-x)*.19;y+=(targetY-y)*.19;cursor.style.transform='translate3d('+x+'px,'+y+'px,0)';requestAnimationFrame(moveCursor);}
  moveCursor();
  document.querySelectorAll('a,.profile-card').forEach(item=>{
    item.addEventListener('pointerenter',()=>cursor.classList.add('is-hover'));
    item.addEventListener('pointerleave',()=>cursor.classList.remove('is-hover'));
  });
}
