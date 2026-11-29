'use strict';

(() => {
  const dialog=select('#route-editor');
  const form=select('#edit-route-form');
  const list=select('#edit-step-list');
  const coverList=select('#edit-route-cover');
  const title=select('#edit-route-name');
  const status=select('#edit-route-status');
  const save=select('#edit-route-save');
  const add=select('#edit-add-step');
  let draft,revision;
  let dirty=false,saving=false;

  function control(text,element) {
    const label=document.createElement('label');
    label.append(text,element);
    return label;
  }
  function selector(field,options,value,update) {
    const element=document.createElement('select');
    element.dataset.field=field;
    element.replaceChildren(...options.map(([id,label])=>new Option(label,id)));
    element.value=String(value);
    element.onchange=()=>{update(element.value);dirty=true;};
    return element;
  }
  function fieldText(field,value,max,update,multiline=false) {
    const input=document.createElement(multiline?'textarea':'input');
    if(multiline) input.rows=2;
    input.dataset.field=field;input.value=value||'';input.maxLength=max;
    input.oninput=()=>{update(input.value);dirty=true;};
    return input;
  }
  function defaults(kind) {
    if(kind==='read') return {book:Object.keys(stories)[0],page:0};
    if(kind==='draw') return {paper:Object.keys(StudioCatalog.papers)[0]};
    if(kind==='mood') return {mood:Object.keys(CustomJourney.moods)[0]};
    if(kind==='lesson') return {lesson:Object.keys(lessons)[0]};
    return {};
  }
  function refocus(index,field,scroll=false) {
    renderSteps();
    const element=list.children[index]?.querySelector(field);
    if(scroll) element?.scrollIntoView({block:'center'});
    element?.focus({preventScroll:true});
  }
  function controlsFor(step,index) {
    const row=document.createElement('div');
    row.className='step-destination';
    if(step.kind==='read') {
      const book=selector('book',Object.entries(stories).map(([id,item])=>[id,item.title]),step.book,id=>{
        step.book=id;step.page=0;refocus(index,'[data-field=book]');
      });
      const pages=stories[step.book].pages.map((page,i)=>[i,'第 '+(i+1)+' 页 · '+page.title]);
      row.append(control('绘本',book),control('页码',selector('page',pages,step.page,value=>{step.page=Number(value);})));
    }
    if(step.kind==='draw') {
      const papers=Object.entries(StudioCatalog.papers).map(([id,paper])=>[id,paper.name]);
      row.append(control('画纸',selector('paper',papers,step.paper,value=>{step.paper=value;})));
    }
    if(step.kind==='mood') row.append(control('心情互动',selector('mood',Object.entries(CustomJourney.moods),step.mood,value=>{step.mood=value;})));
    if(step.kind==='lesson') {
      const cards=Object.entries(lessons).map(([id,lesson])=>[id,lesson.title]);
      row.append(control('活动卡',selector('lesson',cards,step.lesson,value=>{step.lesson=value;})));
    }
    return row;
  }
  function renderSteps() {
    select('#edit-step-count').textContent=draft.steps.length+' / 16 步';
    add.disabled=draft.steps.length>=16;
    list.replaceChildren(...draft.steps.map((step,index)=>{
      const card=document.createElement('section');card.className='editor-step';
      const heading=addText(card,'div','');heading.className='editor-step-heading';
      addText(heading,'strong','第 '+(index+1)+' 步');
      const buttons=addText(heading,'div','');
      function operation(label,key,disabled,action) {
        const button=addText(buttons,'button',label);
        button.type='button';button.className='reader-chip';button.dataset.action=key;
        button.disabled=disabled;button.setAttribute('aria-label',label+'第 '+(index+1)+' 步');
        button.onclick=()=>{dirty=true;action();};
      }
      const move=(amount)=>{
        const target=index+amount;
        [draft.steps[index],draft.steps[target]]=[draft.steps[target],draft.steps[index]];
        refocus(target,'[data-field=title]');
      };
      operation('上移','up',index===0,()=>move(-1));
      operation('下移','down',index===draft.steps.length-1,()=>move(1));
      operation('复制','clone',draft.steps.length>=16,()=>{
        draft.steps.splice(index+1,0,{...step,id:CustomJourney.uid()});
        refocus(index+1,'[data-field=title]',true);
      });
      operation('删除','remove',false,()=>{
        draft.steps.splice(index,1);
        refocus(Math.min(index,draft.steps.length-1),'[data-field=title]');
        if(!draft.steps.length) add.focus();
      });
      const common=addText(card,'div','');common.className='step-destination';
      common.append(control('步骤名称',fieldText('title',step.title,45,value=>{step.title=value;})));
      common.append(control('活动类型',selector('kind',Object.entries(CustomJourney.kinds),step.kind,kind=>{
        draft.steps[index]={id:step.id,title:step.title,text:step.text,kind,...defaults(kind)};
        refocus(index,'[data-field=kind]');
      })));
      if(step.kind!=='manual') card.append(controlsFor(step,index));
      card.append(control('怎么玩 · 选填',fieldText('text',step.text,220,value=>{step.text=value;},true)));
      return card;
    }));
  }
  function renderCovers() {
    coverList.replaceChildren(...Object.entries(CustomJourney.covers).map(([id,cover])=>{
      const button=document.createElement('button');
      button.type='button';button.dataset.cover=id;
      button.setAttribute('aria-pressed',String(draft.cover===id));
      const image=new Image();image.src=cover.art;image.alt='';
      button.append(image,cover.label);
      button.onclick=()=>{
        draft.cover=id;dirty=true;
        coverList.querySelectorAll('button').forEach(item=>item.setAttribute('aria-pressed',String(item===button)));
      };
      return button;
    }));
  }
  function start(source,mode,cover) {
    if(dialog.open) return;
    revision=mode==='edit'?{id:source.id,updated:source.updated}:undefined;
    draft=source?{
      name:mode==='copy'?(source.name.slice(0,31)+' · 副本'):source.name, age:source.age, intro:source.intro,
      cover:source.cover||cover||'lantern',
      steps:source.steps.map(step=>({...step})),
    }:{name:'',age:'',intro:'',cover:'lantern',steps:[]};
    title.value=draft.name;
    select('#edit-route-age').value=draft.age;
    select('#edit-route-intro').value=draft.intro;
    select('#edit-route-heading').textContent=mode==='edit'?'编辑路线':mode==='copy'?'改编一条路线':'自编路线';
    status.textContent='';dirty=false;
    renderCovers();renderSteps();
    dialog.showModal();title.focus();
  }
  function dismiss() {
    if(saving) return;
    if(dirty&&!window.confirm('这次的路线还没保存。要离开编辑器吗？')) return;
    dialog.close();
  }
  add.onclick=()=>{
    if(draft.steps.length>=16) return;
    draft.steps.push({id:CustomJourney.uid(),kind:'manual',title:'',text:''});
    dirty=true;refocus(draft.steps.length-1,'[data-field=title]',true);
  };
  [title,select('#edit-route-age'),select('#edit-route-intro')].forEach(input=>input.oninput=()=>{dirty=true;});
  select('#edit-route-close').onclick=dismiss;
  dialog.addEventListener('cancel',event=>{event.preventDefault();dismiss();});
  select('#route-new').onclick=()=>start();
  document.addEventListener('storybook-route-edit',({detail})=>start(detail.route,detail.mode,detail.cover));
  form.addEventListener('submit',async event=>{
    event.preventDefault();
    if(saving) return;
    saving=true;save.disabled=true;
    try {
      const route=await StudioStore.saveRoute({...draft,name:title.value,age:select('#edit-route-age').value,intro:select('#edit-route-intro').value},revision);
      dirty=false;dialog.close();
      document.dispatchEvent(new CustomEvent('storybook-route',{detail:{path:route.id}}));
    } catch(error) {status.textContent=error.message||'暂时无法保存路线。';}
    finally {save.disabled=false;saving=false;}
  });
})();
