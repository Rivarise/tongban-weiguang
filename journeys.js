'use strict';

(() => {
  const room=select('#journeys');
  const grid=select('#route-grid');
  const detail=select('#route-detail');
  const list=select('#route-steps');
  const status=select('#journey-status');
  let picked;
  let serial=0;
  let importing=false;
  let catalog=JourneyCatalog;
  let filter='all';
  try {picked=localStorage.getItem('tongban-active-journey');} catch {}

  function choose(id,focus=false) {
    picked=id;
    try {localStorage.setItem('tongban-active-journey',id);} catch {}
    render().then(()=>{
      if(focus) {
        select('#route-name').focus({preventScroll:true});
        detail.scrollIntoView({block:'start'});
      }
    });
  }
  function openStep(step,path,route) {
    const task=ActivityFlow.begin(path,route.name,step);
    if(step.kind==='read') openStory(step.book,step.page);
    if(step.kind==='lesson') {showLesson(step.lesson);ActivityFlow.refresh();}
    if(step.kind==='mood') {
      location.hash='feelings';
      select('[data-feeling="'+step.mood+'"]').click();
      select('#mood-action').click();
      ActivityFlow.refresh();
    }
    if(step.kind==='draw') {
      location.hash='studio';
      document.dispatchEvent(new CustomEvent('storybook-draw',{detail:{paper:step.paper,task}}));
    }
  }
  async function render() {
    if(room.hidden) return;
    const generation=++serial;
    let loaded={steps:[],routes:[]};
    try {loaded=await StudioStore.routeState();}
    catch {status.textContent='当前浏览器无法读取路线进度。路线内容仍可浏览。';}
    if(generation!==serial||room.hidden) return;
    catalog=CustomJourney.combined(loaded.routes);
    const records=new Map(loaded.steps.map(entry=>[entry.id,entry]));
    grid.replaceChildren();
    const query=select('#route-search').value.trim().toLocaleLowerCase();
    const matched=Object.entries(catalog).filter(([,route])=>{
      if(filter==='custom'&&!route.custom) return false;
      if(!query) return true;
      return [route.name,route.intro,...route.steps.flatMap(step=>[step.title,step.text])].some(text=>text?.toLocaleLowerCase().includes(query));
    });
    select('#route-no-results').hidden=matched.length>0;
    matched.forEach(([id,route])=>{
      const card=document.createElement('article');
      card.dataset.routeCard=id;
      const art=document.createElement('img');art.alt='';art.src=route.art;
      card.append(art);
      const body=addText(card,'div','');
      const count=route.steps.filter(step=>records.has(id+'/'+step.id)).length;
      const progress=count?'已完成 '+count+' / '+route.steps.length:route.steps.length+' 个活动';
      addText(body,'span',[route.custom?'自编':'',progress,route.age].filter(Boolean).join(' · '));
      addText(body,'h3',route.name);
      if(route.intro) addText(body,'p',route.intro);
      const button=addText(body,'button',count===route.steps.length?'回看路线':count?'继续路线':'打开路线');
      button.className='reader-chip';button.type='button';button.setAttribute('aria-expanded',String(id===picked));
      button.onclick=()=>choose(id,true);
      grid.append(card);
    });
    const route=Object.hasOwn(catalog,picked)?catalog[picked]:null;
    detail.hidden=!route;
    if(!route) return;
    select('#route-age').textContent=[route.age,route.steps.length+' 个共读活动'].filter(Boolean).join(' · ');
    select('#route-name').textContent=route.name;
    const count=route.steps.filter(step=>records.has(picked+'/'+step.id)).length;
    select('#route-progress').textContent=count===route.steps.length?'路线已完成':count+' / '+route.steps.length+' 已完成';
    select('#route-wrap').hidden=!count;
    select('#route-wrap-title').textContent=count===route.steps.length?'这条路线走完了':'带走今天的成果';
    list.replaceChildren();
    const path=picked;
    const next=route.steps.find(step=>!records.has(path+'/'+step.id));
    select('#route-next').hidden=!count||!next;
    if(next&&count) {
      select('#route-next-title').textContent=next.title;
      select('#route-next-go').onclick=()=>{
        if(next.action) openStep(next,path,route);
        else {
          const button=list.querySelector('[data-step-done="'+next.id+'"]');
          button?.scrollIntoView({block:'center'});
          button?.focus({preventScroll:true});
        }
      };
    }
    route.steps.forEach((step,index)=>{
      const item=addText(list,'li','');
      const result=records.get(path+'/'+step.id);
      const complete=Boolean(result);
      item.dataset.done=String(complete);
      const stateMark=addText(item,'span',complete?'✓':String(index+1));
      stateMark.className='step-marker';stateMark.setAttribute('aria-hidden','true');
      const copy=addText(item,'div','');
      addText(copy,'h4',step.title);
      if(step.text) addText(copy,'p',step.text);
      const actions=addText(copy,'div','');actions.className='step-actions';
      if(step.action) {
        const go=addText(actions,'button',step.action);go.className='ink-button';go.dataset.stepGo=step.id;
        go.onclick=()=>openStep(step,path,route);
      }
      if(result?.work) {
        const show=addText(actions,'button','打开这幅画');
        show.type='button';show.className='reader-chip';show.dataset.resultOpen=result.work;
        show.onclick=()=>document.dispatchEvent(new CustomEvent('storybook-edit',{detail:{id:result.work}}));
      }
      const toggle=addText(actions,'button',complete?('✓ '+step.done):'标记完成');
      toggle.className='reader-chip';toggle.dataset.stepDone=step.id;
      toggle.setAttribute('aria-pressed',String(complete));
      toggle.setAttribute('aria-label',(complete?'取消完成 ':'标记完成 ')+step.done);
      toggle.onclick=async()=>{
        toggle.disabled=true;
        try {
          await StudioStore.setStep(path,step.id,!complete);
          status.textContent='';
          await render();
          if(picked===path) list.querySelector('[data-step-done="'+step.id+'"]')?.focus({preventScroll:true});
        } catch {status.textContent='暂时无法保存这一步的进度。';toggle.disabled=false;}
      };
    });
    select('#route-edit').hidden=select('#route-remove').hidden=!route.custom;
  }
  function selectedRoute() {return Object.hasOwn(catalog,picked)?catalog[picked]:null;}
  function edit(mode) {
    const route=selectedRoute();
    if(!route) return;
    document.dispatchEvent(new CustomEvent('storybook-route-edit',{detail:{route,mode,cover:picked}}));
  }
  select('#route-edit').onclick=()=>edit('edit');
  select('#route-copy').onclick=()=>edit('copy');
  select('#route-search').addEventListener('input',render);
  selectAll('[data-route-filter]').forEach(button=>button.onclick=()=>{
    filter=button.dataset.routeFilter;
    selectAll('[data-route-filter]').forEach(item=>item.setAttribute('aria-pressed',String(item===button)));
    render();
  });
  select('#route-remove').onclick=async()=>{
    const route=selectedRoute();
    if(!route?.custom||!window.confirm('删除这条自编路线及它的完成记录吗？')) return;
    try {
      await StudioStore.removeRoute(route);
      picked=null;
      try {localStorage.removeItem('tongban-active-journey');} catch {}
      await render();
      status.textContent='自编路线已删除。';
    } catch(error) {status.textContent=error.message||'暂时无法删除该路线。';}
  };
  select('#route-export').onclick=()=>{
    const route=selectedRoute();
    if(!route) return;
    const pack={format:'tongban-journey',version:1,route:CustomJourney.clean({...route,cover:route.cover||picked})};
    const name=route.name.replace(/[<>:"/\\|?*]/g,'-');
    downloadLocal(new Blob([JSON.stringify(pack,null,2)],{type:'application/json'}),'童伴微光路线-'+name+'.json');
    status.textContent='路线已导出，可以发给家人导入。';
  };
  const fileInput=select('#route-import-file');
  select('#route-import').onclick=()=>fileInput.click();
  fileInput.onchange=async()=>{
    const file=fileInput.files[0];
    fileInput.value='';
    if(!file||importing) return;
    importing=true;
    try {
      if(file.size>128*1024) throw new Error('这份路线文件超过 128 KB。');
      let pack;
      try {pack=JSON.parse(await file.text());} catch {throw new Error('无法读取这份路线文件。');}
      if(pack?.format!=='tongban-journey'||pack.version!==1) throw new Error('请选择童伴微光导出的路线文件。');
      const imported=await StudioStore.saveRoute(pack.route);
      choose(imported.id,true);
      status.textContent='导入完成。路线已加入，可重新安排和标记进度。';
    } catch(error) {status.textContent=error.message||'导入失败。';}
    finally {importing=false;}
  };
  document.addEventListener('storybook-library',render);
  document.addEventListener('storybook-route',({detail})=>{
    if(typeof detail.path==='string') choose(detail.path,true);
  });
})();
