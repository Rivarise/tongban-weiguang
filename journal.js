'use strict';

(() => {
  const today = StudioStore.localDay();
  let chosen = today;
  let month = new Date();
  let filter='all';
  let requestNumber = 0;
  const grid = select('#calendar');
  const events = select('#day-events');
  const status = select('#journal-status');
  const monthName = new Intl.DateTimeFormat('zh-CN',{year:'numeric',month:'long'});
  const dateName = new Intl.DateTimeFormat('zh-CN',{month:'long',day:'numeric',weekday:'long'});

  async function show() {
    if (select('#journal').hidden) return;
    const request = ++requestNumber;
    const first = new Date(month.getFullYear(),month.getMonth(),1);
    const last = new Date(month.getFullYear(),month.getMonth()+1,0);
    select('#month-label').textContent = monthName.format(first);
    select('#journal-summary-label').textContent=monthName.format(first)+'记录';
    select('#day-label').textContent = dateName.format(new Date(chosen+'T12:00:00'));
    try {
      const {days,works,steps,routes} = await StudioStore.month(StudioStore.localDay(first),StudioStore.localDay(last));
      if(request!==requestNumber) return;
      const activeDays = new Set([...days,...works,...steps].map(item=>item.day));
      select('#journal-days').textContent=activeDays.size;
      select('#journal-reads').textContent=days.reduce((sum,item)=>sum+item.pages.length,0);
      select('#journal-works').textContent=works.length;
      select('#journal-steps').textContent=steps.length;
      const cells = Array.from({length:(first.getDay()+6)%7},()=>document.createElement('span'));
      for(let day=1;day<=last.getDate();day++) {
        const key = StudioStore.localDay(new Date(first.getFullYear(),first.getMonth(),day));
        const button = document.createElement('button');
        button.type = 'button';button.textContent = day;
        button.dataset.marked = String(activeDays.has(key));
        button.setAttribute('aria-pressed',String(key===chosen));
        button.setAttribute('aria-label',key+(activeDays.has(key)?' 有记录':''));
        button.onclick=()=>{chosen=key;show();};
        cells.push(button);
      }
      grid.replaceChildren(...cells);
      events.replaceChildren();
      const visible=kind=>filter==='all'||filter===kind;
      for(const item of days.filter(item=>item.day===chosen&&visible('days'))) {
        const book=stories[item.book];
        entry('▤',book.title,'绘本 · '+item.pages.length+' 页记录 · 回到第 '+(item.pages.at(-1)+1)+' 页',()=>openStory(item.book,item.pages.at(-1)));
      }
      for(const art of works.filter(item=>item.day===chosen&&visible(item.mood?'moods':'works'))) {
        const mood=CustomJourney.moods[art.mood]?.split(' · ')[0];
        const caption=mood?'心情画 · '+mood+' · 打开原画':'作品 · 打开原画';
        entry(mood?'♡':'✎',art.title,caption,()=>document.dispatchEvent(new CustomEvent('storybook-edit',{detail:{id:art.id}})));
      }
      const catalog=CustomJourney.combined(routes);
      for(const item of steps.filter(item=>item.day===chosen&&visible('steps'))) {
        const route=catalog[item.path];
        const step=route?.steps.find(step=>step.id===item.step);
        if(!step) continue;
        entry('◇',step.done,route.name+' · 回看路线',()=>{
          location.hash='journeys';
          document.dispatchEvent(new CustomEvent('storybook-route',{detail:{path:item.path}}));
        });
      }
      if(!events.childElementCount) addText(events,'p',filter==='all'?'这一天还没有活动记录。':'这一天没有这类记录。');
    } catch {
      if(request===requestNumber) status.textContent='当前浏览器无法读取成长手记。';
    }
  }
  function entry(icon,title,caption,onClick) {
    const button=addText(events,'button','');
    button.type='button';button.className='entry-link journal-entry';
    const symbol=addText(button,'span',icon);symbol.className='entry-symbol';symbol.setAttribute('aria-hidden','true');
    const copy=addText(button,'span','');addText(copy,'strong',title);addText(copy,'small',caption);
    button.onclick=onClick;
  }
  function changeMonth(step) {
    month=new Date(month.getFullYear(),month.getMonth()+step,1);
    const first=StudioStore.localDay(month);
    const currentDay=StudioStore.localDay();
    chosen=currentDay.startsWith(first.slice(0,7))?currentDay:first;
    show();
  }
  select('#month-prev').onclick=()=>changeMonth(-1);
  select('#month-next').onclick=()=>changeMonth(1);
  select('#journal-today').onclick=()=>{month=new Date();chosen=StudioStore.localDay();show();};
  select('#share-growth').onclick=()=>{
    document.dispatchEvent(new CustomEvent('storybook-growth',{detail:{day:chosen}}));
  };
  function applyFilter(kind) {
    filter=kind;
    selectAll('#journal-filter button').forEach(item=>item.setAttribute('aria-pressed',String(item.dataset.activity===kind)));
    show();
  }
  selectAll('#journal-filter button').forEach(button=>button.onclick=()=>applyFilter(button.dataset.activity));
  document.addEventListener('storybook-journal-date',({detail})=>{
    chosen=detail.day;
    month=new Date(chosen+'T12:00:00');
    applyFilter('moods');
  });
  document.addEventListener('storybook-library',show);
  select('#backup').onclick=async()=>{
    try {
      const data=await StudioStore.snapshot();
      downloadLocal(new Blob([JSON.stringify(data)],{type:'application/json'}),'童伴微光备份-'+StudioStore.localDay()+'.json');
      status.textContent='备份已导出。';
    } catch {status.textContent='暂时无法导出备份。';}
  };
  const input=select('#restore-file');
  select('#restore').onclick=()=>input.click();
  input.onchange=async()=>{
    if(!input.files.length) return;
    try {
      const file=input.files[0];
      if(file.size>48*1024*1024) throw new Error('此备份超过 48 MB。');
      let data;
      try {data=JSON.parse(await file.text());} catch {throw new Error('无法读取这份 JSON 备份。');}
      await StudioStore.restore(data);
      status.textContent='导入完成。作品、手记、书签和路线进度已合并。';
      document.dispatchEvent(new Event('storybook-library'));
    } catch(error) {status.textContent=error.message||'导入失败。';}
    finally {input.value='';}
  };
})();
