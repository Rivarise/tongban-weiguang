'use strict';

(() => {
  function renderRoute() {
    const hash=location.hash.slice(1);
    if(hash==='teachers') {location.replace('#journeys');return;}
    const room=['studio','journal','journeys'].includes(hash);
    const nav=select('.room-nav');
    document.body.classList.toggle('in-room',room);
    nav.hidden=!room;
    select('#studio').hidden=hash!=='studio';
    select('#journal').hidden=hash!=='journal';
    select('#journeys').hidden=hash!=='journeys';
    selectAll('.dock a,.room-nav a').forEach(link=>{
      const active=link.hash==='#'+hash || (link.hash==='#books'&&(!hash||hash==='read'));
      if(active) link.setAttribute('aria-current','location');
      else link.removeAttribute('aria-current');
    });
    if(room) {
      narration.pause();
      window.scrollTo({top:0,behavior:'instant'});
      document.dispatchEvent(new Event('storybook-library'));
    } else if(hash==='read') {
      revealReader();
    } else if(hash) {
      const section=document.getElementById(hash);
      section?.scrollIntoView({behavior:'instant'});
    }
  }
  window.addEventListener('hashchange',renderRoute);
  renderRoute();

  const papers={night:'window',wind:'plain',bench:'river',seed:'garden'};
  select('#story-draw').addEventListener('click',async()=>{
    if(document.fullscreenElement===reader) await document.exitFullscreen();
    reader.classList.remove('projection-fallback');
    syncProjection();
    location.hash='studio';
    renderRoute();
    document.dispatchEvent(new CustomEvent('storybook-draw',{detail:{paper:papers[state.story]}}));
  });

  if (!['http:','https:'].includes(location.protocol) || !('serviceWorker' in navigator)) return;
  const install=select('#install-app');
  let promptEvent;
  window.addEventListener('beforeinstallprompt',event=>{
    event.preventDefault();promptEvent=event;install.hidden=false;
  });
  install.addEventListener('click',async()=>{
    if (!promptEvent) return;
    await promptEvent.prompt();promptEvent=null;install.hidden=true;
  });
  window.addEventListener('appinstalled',()=>{promptEvent=null;install.hidden=true;});
  navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).catch(()=>{});
})();
