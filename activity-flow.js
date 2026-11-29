'use strict';

const ActivityFlow=(()=>{
  const panel=select('#activity-return');
  const title=select('#flow-title');
  const status=select('#flow-status');
  const finish=select('#flow-complete');
  const back=select('#flow-return');
  const drawAgain=select('#flow-draw-again');
  const sessionKey='tongban-route-activity';
  let task;
  let busy=false;
  try {
    const saved=JSON.parse(sessionStorage.getItem(sessionKey));
    if(saved&&typeof saved.id==='string'&&typeof saved.path==='string'&&typeof saved.step==='string'&&typeof saved.target==='string'&&['read','draw','lesson','mood'].includes(saved.kind)) task=saved;
  } catch {}
  function remember() {
    try {
      if(task) sessionStorage.setItem(sessionKey,JSON.stringify(task));
      else sessionStorage.removeItem(sessionKey);
    } catch {}
  }

  function refresh() {
    if(!task){panel.hidden=true;return;}
    let position;
    const hash=location.hash;
    if(task.kind==='read'&&hash==='#read') position=select('.reader-footer');
    if(task.kind==='draw'&&hash==='#studio') position=select('#studio .examples-panel');
    if(task.kind==='mood'&&select('#mood-dialog').open&&select('#mood-dialog').dataset.tone===task.mood) position=select('#mood-dialog');
    if(task.kind==='lesson'&&select('#lesson-dialog').open) position=select('#lesson-dialog');
    if(!position){panel.hidden=true;return;}
    if(task.kind==='draw') {
      if(panel.nextElementSibling!==position) position.before(panel);
    } else if(panel.parentElement!==position) position.append(panel);
    panel.hidden=false;
    title.textContent=task.title;
    panel.dataset.kind=task.kind;
    const instructions={
      read:'读完这页，带着一个发现回到路线。',
      draw:task.work?'这幅画已保存。可以把它带回路线。':'画完后存入作品册，就能把这幅画带回路线。',
      lesson:'做完活动，可以把这一步标记完成。',
      mood:task.ready?'这次互动完成了，可以回到路线。':'玩完这次互动，再回到路线。',
    };
    status.textContent=instructions[task.kind];
    finish.hidden=(task.kind==='draw'&&!task.work)||(task.kind==='mood'&&!task.ready);
    drawAgain.hidden=task.kind!=='draw'||Boolean(task.work)||select('#paint-dialog').open;
  }

  function begin(path,name,step) {
    task={id:crypto.randomUUID(),path,name,step:step.id,title:step.title,kind:step.kind,
      target:CustomJourney.target(step),mood:step.mood,paper:step.paper,book:step.book,page:step.page,ready:false,work:null};
    remember();
    refresh();
    return task.id;
  }

  async function returnToRoute(complete) {
    if(!task||busy) return;
    const current=task;
    if(complete&&((current.kind==='draw'&&!current.work)||(current.kind==='mood'&&!current.ready))) return;
    busy=true;
    finish.disabled=back.disabled=true;
    try {
      if(complete) await StudioStore.setStep(current.path,current.step,true,{target:current.target,work:current.work});
      task=null;
      remember();
      panel.hidden=true;
      const container=panel.closest('dialog');
      if(container?.open) container.close();
      if(document.fullscreenElement===reader) await document.exitFullscreen();
      reader.classList.remove('projection-fallback');
      syncProjection();
      location.hash='journeys';
      document.dispatchEvent(new CustomEvent('storybook-route',{detail:{path:current.path}}));
    } catch(error) {status.textContent=error.message||'暂时无法保存路线进度。';}
    finally {busy=false;finish.disabled=back.disabled=false;}
  }
  window.addEventListener('hashchange',refresh);
  back.onclick=()=>returnToRoute(false);
  finish.onclick=()=>returnToRoute(true);
  drawAgain.onclick=()=>{
    if(task?.kind!=='draw'||!Object.hasOwn(StudioCatalog.papers,task.paper)||select('#paint-dialog').open) return;
    document.dispatchEvent(new CustomEvent('storybook-draw',{detail:{paper:task.paper,task:task.id}}));
    refresh();
  };
  select('#mood-dialog').addEventListener('close',refresh);
  select('#lesson-dialog').addEventListener('close',refresh);
  select('#paint-dialog').addEventListener('close',refresh);
  document.addEventListener('storybook-work-saved',({detail})=>{
    if(task?.id!==detail.task) return;
    task.work=detail.work;
    remember();
    refresh();
    if(!panel.hidden) panel.scrollIntoView({block:'nearest'});
  });
  document.addEventListener('storybook-mood-finished',({detail})=>{
    if(task?.kind==='mood'&&task.mood===detail.mood) {task.ready=true;remember();refresh();}
  });
  if(task?.kind==='read'&&location.hash==='#read'&&Object.hasOwn(stories,task.book)&&stories[task.book].pages[task.page]) openStory(task.book,task.page);
  refresh();
  return {begin,refresh};
})();
