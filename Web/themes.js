'use strict';
// Shared contract for the host, projector and remotes. Only bundled assets.
const designs={
  christmas:{
    greeting:'We wish you a',title:'Merry Quizmas',closing:'Merry Quizmas!',
    wallpaper:'/art/nacht.jpg',snow:true,
    palette:{gold:'#efd29a',paper:'#fff5df',mute:'#c2d5ca',ink:'#103934',ruby:'#882536'},
    names:['Fuchs','Hirsch','Eule','Braunbär','Weihnachtsmann','Weihnachtsfrau','Wichtel','Engel',
      'Lebkuchenmann','Schneemann','Nussknacker','Weihnachtsbaum','Pinguin','Robbe','Husky','Eichhörnchen'],
    lights:{
      star:[[430,96],[593,119],[1038,88],[91,288],[831,137],[638,59]],
      tree:[[1162,292],[1164,335],[1143,357],[1182,377],[1131,389],[1191,394],[1105,419],[1178,428],[1135,457],[1203,439],[1114,475],[1209,495],[1151,511],[1100,531],[1220,538],[1161,528],[1136,560],[1097,574],[1143,584],[1079,606],[1210,587],[1126,643]],
      village:[[90,633],[117,633],[154,630],[179,630],[203,630],[157,669],[202,667],[237,581],[254,616],[278,642],[810,677],[855,696],[1193,617],[1210,617],[1177,664],[1232,664]]
    }
  },
  midnight:{
    greeting:'Quizmas',title:'Silvester',closing:'Frohes neues Jahr!',
    wallpaper:'/art/silvester.jpg',portrait:'/art/silvester-hoch.jpg',snow:false,
    palette:{gold:'#ffda98',paper:'#fff8eb',mute:'#d6d9f0',ink:'#151d42',ruby:'#80517a'},
    prefix:'gala-',fireworks:true,
    names:['Fuchs','Hirsch','Eule','Braunbär','Hase','Dachs','Katze','Luchs',
      'Roter Panda','Waschbär','Löwe','Panda','Pinguin','Robbe','Husky','Eichhörnchen']
  }
};
const portraitScene=matchMedia('(max-aspect-ratio: 4/5)');
for(const theme of Object.values(designs)){
  theme.avatars=theme.names.map((_,id)=>'/art/'+(theme.prefix||'')+id+'.jpg');
}
let design=designs.christmas;
function applyScenery(id){
  const root=document.documentElement;
  if(!Object.hasOwn(designs,id))id='christmas';
  if(root.dataset.scenery===id)return;
  design=designs[id];root.dataset.scenery=id;
  for(const [name,value] of Object.entries(design.palette))root.style.setProperty('--'+name,value);
  root.style.setProperty('--backdrop','url('+design.wallpaper+')');
  if(design.portrait)root.style.setProperty('--portrait-scene','url('+design.portrait+')');
  else root.style.removeProperty('--portrait-scene');
  document.querySelector('meta[name=theme-color]').content=design.palette.ink;
  // Swap images in place, preserving team titles, drafts, focus and podium clocks.
  for(const image of document.querySelectorAll('.avatar[data-avatar]')){
    const n=image.dataset.avatar;
    image.src=design.avatars[n];
    const picker=image.closest('.pickPortrait,.portraitChoice');
    if(!picker)continue;
    image.title=design.names[n];
    const label=(picker.matches('.pickPortrait')?'Figur wählen: ':'')+design.names[n];
    picker.setAttribute('aria-label',label);
    picker.title=label;
  }
  if(document.querySelector('dialog[open] .profilePicker'))syncPortraits();
  const labels={'.greeting .title':design.title,'.greeting .salute':design.greeting,
    '.honourTitle h1 span:last-child':design.closing,'[data-scene-name]':design.title};
  for(const [selector,copy] of Object.entries(labels)){
    const el=document.querySelector(selector);if(el)el.textContent=copy;
  }
}
