'use strict';
// Portraits are independent of seats. Only a server-confirmed join owns an image.
let draftPortrait=null,editingPortrait=null,profilePending=false;
const portraitId=t=>t.avatar??t.id;
const occupied=n=>state.teams.some(t=>!t.mine&&portraitId(t)===n);
function suggestPortrait(){
  if(draftPortrait==null||occupied(draftPortrait)){
    const free=design.avatars.map((_,id)=>id).filter(n=>!occupied(n));
    draftPortrait=free[Math.floor(Math.random()*free.length)];
  }
  return draftPortrait;
}
function portraitButton(){
  const id=suggestPortrait();
  return button('portraits',avatar({avatar:id,name:design.names[id]})+'<span>'+icon('edit')+'</span>',null,'pickPortrait',
    'aria-label="Figur wählen: '+esc(design.names[id])+'" aria-haspopup="dialog"');
}
function openPortraits(){
  if(state.phase!=='lobby'||dialog.open)return;
  editingPortrait=mine?portraitId(mine):suggestPortrait();
  profilePending=false;
  const grid=design.names.map((name,id)=>button('portrait',avatar({avatar:id,name})+'<span>'+icon('check')+'</span>',null,
    'portraitChoice','aria-label="'+esc(name)+'" data-portrait="'+id+'"')).join('');
  dialog.innerHTML=`<div class="profilePicker">
    <div class="profileTitle"><h2 id="dialogtitle">${mine?'Team bearbeiten':'Figur wählen'}</h2>${round('cancel','Schließen','close')}</div>
    ${mine?`<label for="profileName">Name oder Teamname</label><input autocomplete="off" id="profileName" maxlength="20" value="${esc(mine.name)}">`:''}
    <div class="portraitGrid" role="group" aria-label="Figuren">${grid}</div>
    <div class="portraitHint" role="status"></div>
    ${mine?button('saveProfile','Speichern',null,'primary'):''}</div>`;
  syncPortraits();
  dialog.showModal();
  (dialog.querySelector('[aria-pressed=true]:enabled')||dialog.querySelector('.portraitChoice:enabled'))?.focus({preventScroll:true});
}
function syncPortraits(error=''){
  if(!dialog.querySelector('.profilePicker'))return;
  for(const b of dialog.querySelectorAll('[data-portrait]')){
    const id=Number(b.dataset.portrait);
    b.disabled=occupied(id)||profilePending;
    b.setAttribute('aria-pressed',String(id===editingPortrait));
    b.title=design.names[id]+(occupied(id)?' · Vergeben':'');
  }
  const invalid=occupied(editingPortrait);
  dialog.querySelector('.portraitHint').textContent=error||(invalid?'Schon vergeben. Bitte eine freie Figur wählen.':design.names[editingPortrait]);
  const save=dialog.querySelector('[data-a=saveProfile]');
  if(save)$('#profileName').readOnly=profilePending;
  if(save)save.disabled=profilePending||invalid||!$('#profileName').value.trim();
}
function updateProfiles(before){
  if(state.phase!=='lobby'){
    draftPortrait=null;profilePending=false;return;
  }
  if(!mine&&before){nameDraft='';draftPortrait=null;}
  if(!dialog.open||!dialog.querySelector('.profilePicker'))return;
  if(!!mine!==!!before||(!mine&&state.teams.length>=state.maxTeams)){
    profilePending=false;dialog.close();return;
  }
  if(profilePending&&mine&&portraitId(mine)===editingPortrait&&
      mine.name===$('#profileName').value.trim().replace(/\s+/g,' ')){
    profilePending=false;dialog.close();return;
  }
  syncPortraits();
}
function profileAction(action,el){
  if(action==='portraits'){openPortraits();return true}
  if(action==='portrait'){
    const n=Number(el.dataset.portrait);
    if(occupied(n))return true;
    if(mine){editingPortrait=n;syncPortraits()}
    else {
      draftPortrait=n;dialog.close();
      const trigger=$('.pickPortrait');
      if(trigger){trigger.outerHTML=portraitButton();$('.pickPortrait').focus({preventScroll:true})}
    }
    return true;
  }
  if(action==='saveProfile'){
    if(!mine||profilePending||!$('#profileName')?.value.trim()||occupied(editingPortrait))return true;
    if(ws.readyState!==1){syncPortraits('Noch nicht verbunden.');return true}
    profilePending=true;syncPortraits();
    act('profile',{name:$('#profileName').value.trim(),avatar:editingPortrait});return true;
  }
  return false;
}
