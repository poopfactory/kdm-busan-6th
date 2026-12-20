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
const mobileSpread=[[.10,.28],[.70,.62],[.62,.17],[.70,.27],[.40,.12],[.05,.47],[.28,.53],[.66,.59],[.50,.44],[.72,.42],[.10,.66],[.24,.76],[.45,.65],[.70,.79],[.62,.70]];
const binaryCanvas=$('.binary-canvas'),binaryCtx=binaryCanvas.getContext('2d');
const solidNumber=$('.solid-number');
let binaryParticles=[],binaryCentroids=[],binaryScale=1,binaryFontSize=120;
const progress=$('.progress span'),cursor=$('.cursor-horse'),cursorTrail=$('.cursor-trail');
let sequenceState='idle',sequencePhase=0,settleUntil=0;
let bridgeAllowed=false;
let visualHold='pending',lastPageY=scrollY,touchCanReleaseVisual=false;
let visualReady=false,visualIdleTimer=0;
const visualPauseY=()=>visual.offsetTop+(visual.offsetHeight-innerHeight)*.78;
function armVisualAfterIdle(){
  clearTimeout(visualIdleTimer);
  visualIdleTimer=setTimeout(()=>{visualReady=true;},170);
}
function enterVisualHold(){
  visualHold='holding';
  visualReady=false;
  visual.classList.add('is-paused');
  armVisualAfterIdle();
  scrollTo(0,visualPauseY());
}
function releaseVisualHold(distance){
  visualHold='released';
  visual.classList.remove('is-paused');
  clearTimeout(visualIdleTimer);
  scrollBy(0,distance);
}
function interceptVisualWheel(event){
  if(reduced)return false;
  const pauseY=visualPauseY();
  if(event.deltaY<0){
    if(visualHold==='holding'){
      visualHold='pending';
      visual.classList.remove('is-paused');
      clearTimeout(visualIdleTimer);
    }
    return false;
  }
  if(event.deltaY<=0)return false;
  if(visualHold==='holding'){
    event.preventDefault();
    if(visualReady)releaseVisualHold(Math.max(120,event.deltaY));
    else armVisualAfterIdle();
    return true;
  }
  const delta=event.deltaY*(event.deltaMode===1?16:event.deltaMode===2?innerHeight:1);
  if(visualHold==='pending'&&scrollY<=pauseY&&scrollY+delta>=pauseY-4){
    event.preventDefault();enterVisualHold();return true;
  }
  return false;
}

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
  binaryFontSize=Math.min(120,Math.max(54,nameField.clientWidth*.0833));
  rebuildBinary();
}
function rebuildBinary(){
  const mask=document.createElement('canvas');
  mask.width=binaryCanvas.width;mask.height=binaryCanvas.height;
  const m=mask.getContext('2d');
  m.fillStyle='#fff';
  m.font=(binaryFontSize*binaryScale)+'px D2Coding';
  m.textAlign='center';m.textBaseline='middle';
  const solidText='[ 06 ]';
  m.fillText(solidText,mask.width/2,mask.height/2);
  const pixels=m.getImageData(0,0,mask.width,mask.height).data;
  const step=Math.max(5,Math.round(8*binaryScale));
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
  binaryCtx.font=(mobile?7:8)+'px D2Coding';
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
  sequenceState='running';
  intro.classList.add('is-departing');
  sequence.classList.add('is-running');
  setTimeout(()=>{
    scrollTo(0,sequence.offsetTop);
    const start=performance.now(),duration=6000;
    function frame(now){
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
        settleUntil=performance.now()+1100;
        update();
      }
    }
    requestAnimationFrame(frame);
  },630);
}
function interceptForward(event){
  if(reduced)return;
  if(sequenceState==='running'||performance.now()<settleUntil){event.preventDefault();return;}
  if(interceptVisualWheel(event))return;
  if(event.deltaY<=0)return;
  if(sequenceState==='done'&&!bridgeAllowed&&scrollY>=sequenceEnd.offsetTop-innerHeight*.1){
    bridgeAllowed=true;
  }
  if(sequenceState==='idle'&&scrollY<sequenceEnd.offsetTop){
    event.preventDefault();startSequence();
  }
}
addEventListener('wheel',interceptForward,{passive:false});
let touchY=0;
addEventListener('touchstart',e=>{
  touchY=e.touches[0]?.clientY??0;
  touchCanReleaseVisual=visualHold==='holding'&&visualReady;
},{passive:true});
addEventListener('touchmove',e=>{
  if(reduced)return;
  if(sequenceState==='running'||performance.now()<settleUntil){e.preventDefault();return;}
  const downward=touchY-(e.touches[0]?.clientY??touchY)>12;
  if(visualHold==='holding'){
    if(!downward){visualHold='pending';visual.classList.remove('is-paused');return;}
    if(touchCanReleaseVisual){visualHold='released';visual.classList.remove('is-paused');return;}
    e.preventDefault();return;
  }
  if(downward&&visualHold==='pending'&&scrollY>=visualPauseY()-35&&scrollY<=visualPauseY()){
    e.preventDefault();enterVisualHold();return;
  }
  if(downward&&sequenceState==='done'&&!bridgeAllowed&&scrollY>=sequenceEnd.offsetTop-innerHeight*.1)bridgeAllowed=true;
  if(downward&&sequenceState==='idle'&&scrollY<sequenceEnd.offsetTop){e.preventDefault();startSequence();}
},{passive:false});
addEventListener('keydown',e=>{
  if(reduced||!['ArrowDown','PageDown',' '].includes(e.key))return;
  if(sequenceState==='running'||performance.now()<settleUntil){e.preventDefault();return;}
  if(visualHold==='holding'){
    e.preventDefault();
    if(!e.repeat&&visualReady)releaseVisualHold(innerHeight*.45);
    return;
  }
  if(visualHold==='pending'&&scrollY>=visualPauseY()-35&&scrollY<=visualPauseY()){
    e.preventDefault();enterVisualHold();return;
  }
  if(sequenceState==='done'&&!bridgeAllowed&&scrollY>=sequenceEnd.offsetTop-innerHeight*.1)bridgeAllowed=true;
  if(sequenceState==='idle'&&scrollY<sequenceEnd.offsetTop){e.preventDefault();startSequence();}
});
function update(){
  const max=document.documentElement.scrollHeight-innerHeight;
  progress.style.transform='scaleX('+(max>0?scrollY/max:0)+')';
  if(reduced)return;
  const pauseY=visualPauseY(),visualEnd=visual.offsetTop+visual.offsetHeight-innerHeight;
  if(visualHold==='released'&&scrollY<pauseY-40)visualHold='pending';
  if(visualHold==='pending'&&scrollY>=pauseY&&scrollY<=visualEnd+2&&scrollY>lastPageY+1)enterVisualHold();
  if(visualHold==='holding'&&Math.abs(scrollY-pauseY)>2)scrollTo(0,pauseY);
  lastPageY=scrollY;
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
addEventListener('scroll',()=>{if(!scheduled)requestAnimationFrame(()=>{update();scheduled=false;});scheduled=true;},{passive:true});
addEventListener('resize',()=>{sizeBinaryCanvases();renderSequence();update();});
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
