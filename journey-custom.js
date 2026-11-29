'use strict';

const CustomJourney = (() => {
  const covers={
    lantern:{label:'夜里的灯',art:JourneyCatalog.lantern.art},
    field:{label:'春天的田野',art:JourneyCatalog.field.art},
    bench:{label:'柿子树下',art:JourneyCatalog.bench.art},
    window:{label:'蓝夜山村',art:studioAsset(StudioCatalog.papers.window.image)},
    river:{label:'青水纸船',art:studioAsset(StudioCatalog.papers.river.image)},
    garden:{label:'春日花圃',art:studioAsset(StudioCatalog.papers.garden.image)},
  };
  const moods={missing:'想念 · 把灯摆在想念的地方',happy:'开心 · 把开心放进花圃',sad:'难过 · 给纸船选个停靠处',anger:'生气 · 风有多大由你调'};
  const kinds={manual:'线下小任务',read:'绘本指定页',draw:'拼贴画纸',mood:'心情互动',lesson:'家庭活动卡'};
  const actions={read:'打开这页绘本',draw:'打开画纸',mood:'去玩心情互动',lesson:'打开活动卡'};
  const keyPattern=/^[a-z0-9-]{1,60}$/;
  const routePattern=/^local-[a-f0-9-]{36}$/;
  const uid=()=>crypto.randomUUID();
  const text=(value,max)=>typeof value==='string'?value.trim().slice(0,max):'';

  function clean(input) {
    const name=text(input?.name,36);
    if(!name) throw new Error('给这条路线起个名字。');
    if(!Object.hasOwn(covers,input.cover)) throw new Error('请选择一张路线封面。');
    if(!Array.isArray(input.steps)||input.steps.length<1||input.steps.length>16) throw new Error('每条路线需要 1 到 16 个步骤。');
    const ids=new Set();
    const steps=input.steps.map((step,index)=>{
      const title=text(step?.title,45);
      const id=step?.id;
      const kind=step?.kind;
      if(!title) throw new Error('请填写第 '+(index+1)+' 步的名称。');
      if(typeof id!=='string'||!keyPattern.test(id)||ids.has(id)||!Object.hasOwn(kinds,kind)) throw new Error('第 '+(index+1)+' 步的结构有误。');
      ids.add(id);
      const base={id,title,kind,text:text(step.text,220)};
      if(kind==='read') {
        if(!Object.hasOwn(stories,step.book)||!Number.isInteger(step.page)||step.page<0||step.page>=stories[step.book].pages.length) throw new Error('请选择绘本和页码。');
        return {...base,book:step.book,page:step.page};
      }
      if(kind==='draw') {
        if(!Object.hasOwn(StudioCatalog.papers,step.paper)) throw new Error('请选择画纸。');
        return {...base,paper:step.paper};
      }
      if(kind==='mood') {
        if(!Object.hasOwn(moods,step.mood)) throw new Error('请选择心情互动。');
        return {...base,mood:step.mood};
      }
      if(kind==='lesson') {
        if(!Object.hasOwn(lessons,step.lesson)) throw new Error('请选择活动卡。');
        return {...base,lesson:step.lesson};
      }
      return base;
    });
    return {name,age:text(input.age,22),intro:text(input.intro,140),cover:input.cover,steps};
  }
  function checkedRecord(raw) {
    if(!raw||typeof raw.id!=='string'||!routePattern.test(raw.id)||!Number.isSafeInteger(raw.updated)||raw.updated<0||raw.updated>=Number.MAX_SAFE_INTEGER) throw new Error('自编路线记录格式有误。');
    return {id:raw.id,updated:raw.updated,...clean(raw)};
  }
  function combined(routes) {
    return {...JourneyCatalog,...Object.fromEntries(routes.map(route=>[route.id,{
      ...route,art:covers[route.cover].art,custom:true,
      steps:route.steps.map(step=>({...step,action:actions[step.kind],done:'已完成 '+step.title})),
    }]))};
  }
  function target(step) {
    return [step.kind,step.book||'',step.page??'',step.paper||'',step.mood||'',step.lesson||''].join('/');
  }
  return {covers,moods,kinds,uid,clean,checkedRecord,combined,target};
})();
