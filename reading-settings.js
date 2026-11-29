'use strict';

(() => {
  const key='tongban-reading-preferences';
  const size=select('#read-size');
  const speed=select('#read-speed');
  const dialog=select('#reading-dialog');
  const valid=(control,value,fallback)=>[...control.options].some(item=>item.value===value)?value:fallback;
  try {
    const preferences=JSON.parse(localStorage.getItem(key));
    size.value=valid(size,preferences?.size,'medium');
    speed.value=valid(speed,preferences?.speed,'1');
  } catch {}
  function apply() {
    reader.dataset.readingSize=size.value;
    select('#read-settings-preview').dataset.readingSize=size.value;
    narration.defaultPlaybackRate=Number(speed.value);
    narration.playbackRate=Number(speed.value);
  }
  function update() {
    apply();
    try {localStorage.setItem(key,JSON.stringify({size:size.value,speed:speed.value}));} catch {}
  }
  size.onchange=update;
  speed.onchange=update;
  narration.addEventListener('loadedmetadata',apply);
  select('#reading-settings').onclick=()=>{
    dialog.showModal();
    size.focus();
  };
  select('#reading-done').onclick=()=>dialog.close();
  apply();
})();
