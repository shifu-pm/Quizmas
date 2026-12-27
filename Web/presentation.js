'use strict';
// The same budget is used before and after the reveal. Never resize in
// response to someone else's vote, badges, the clock or the correct answer.
function fitBoard(){
  const board=document.querySelector('body:not(.team) .choices,body:not(.team) .numeric:not(.revealed)');
  if(!board)return;
  const title=board.querySelector('.ask h1'),pic=board.querySelector('.questionimg');
  if(!title)return;
  if(pic&&pic.naturalWidth){
    const ratio=pic.naturalWidth/pic.naturalHeight;
    board.dataset.shape=ratio<.86?'portrait':ratio>1.38?'wide':'square';
  }
  title.style.removeProperty('font-size');
  board.style.removeProperty('--option-size');
  board.classList.remove('dense');
  const budget=innerHeight-head.offsetHeight-foot.offsetHeight-18;
  const px=node=>parseFloat(getComputedStyle(node).fontSize);
  const size=px(title),option=board.querySelector('.option');
  const surplus=()=>board.offsetHeight-budget;
  // Use actual line metrics, not a character threshold: a single long word,
  // a picture and several short lines make very different demands on the board.
  if(surplus()>0)board.classList.add('dense');
  if(surplus()>0){
    let lo=Math.ceil(size*.72),hi=Math.floor(size);
    while(lo<hi){
      const mid=Math.ceil((lo+hi)/2);
      title.style.fontSize=mid+'px';
      if(surplus()>0)hi=mid-1;else lo=mid;
    }
    title.style.fontSize=lo+'px';
  }
  if(option&&surplus()>0){
    let n=Math.floor(px(option)),floor=Math.max(15,Math.floor(n*.7));
    while(n>floor&&surplus()>0)board.style.setProperty('--option-size',--n+'px');
  }
}
function prepareBoard(){
  const pic=main.querySelector('.questionimg');
  if(pic&&!pic.complete)pic.addEventListener('load',fitBoard,{once:true});
  fitBoard();
  if(document.fonts.status==='loading')document.fonts.ready.then(fitBoard);
}
window.addEventListener('resize',fitBoard);

// Only the server-confirmed result may start feedback. A later reconnect
// jumps to the actual value and does not replay the celebration.
function personalResult(node,late){
  if(!node)return;
  node.outerHTML=myAward();
  if(!teamPad)return;
  const award=main.querySelector('.padresult .award');
  if(!award)return;
  const win=mine.award>0,still=reduced.matches||late>=440;
  award.classList.toggle('settled',still);
  if(!win||still)return;
  const photo=head.querySelector('.myname .avatar');
  if(photo)photo.classList.add('earned');
  const value=award.querySelector('.earnedValue');
  if(!value)return;
  const start=performance.now()-Math.max(0,late);
  function countUp(now){
    if(!value.isConnected)return;
    const f=reduced.matches?1:Math.min(1,Math.max(0,(now-start)/420));
    value.textContent=String(Math.floor(mine.award*(1-(1-f)**3)));
    if(f<1)requestAnimationFrame(countUp);
  }
  countUp(performance.now());
}
function points(n){
  if(!teamPad)return '+'+n+' Punkte';
  return '<span class="pointTotal" aria-label="Plus '+n+' Punkte"><span aria-hidden="true">+<span class="earnedValue">'+n+'</span> Punkte</span></span>';
}

// Use the visible area above the keyboard. Don't suppress accessibility zoom.
function viewport(){
  const area=window.visualViewport;
  if(!area||!document.body.classList.contains('team'))return;
  const editing=document.activeElement?.id==='estimate'&&area.scale===1&&area.height<innerHeight-90;
  document.body.classList.toggle('typing',editing);
  if(editing){
    document.body.style.setProperty('--available',Math.floor(area.height)+'px');
    document.body.style.setProperty('--top',Math.round(area.offsetTop)+'px');
  }
}
window.visualViewport?.addEventListener('resize',viewport);
window.visualViewport?.addEventListener('scroll',viewport);
document.addEventListener('focusin',viewport);
document.addEventListener('focusout',()=>requestAnimationFrame(viewport));

function numericPreview(){
  const field=$('#estimate'),el=$('[data-a=answer]');
  if(!field||!el)return;
  const n=parseEstimate();
  field.toggleAttribute('data-long',field.value.length>11);
  field.setAttribute('aria-invalid',String(n==null&&estimate.length>1&&!estimate.endsWith(',')));
  el.disabled=n==null||waiting;
  const formatted=n==null?'':n.toLocaleString('de-DE',{maximumFractionDigits:16});
  el.classList.toggle('longValue',formatted.length>12);
  el.innerHTML=(n==null?'Tipp abgeben':formatted+' abgeben')+icon('next');
}
