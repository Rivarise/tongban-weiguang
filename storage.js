'use strict';

const StudioStore = (() => {
  let opening;
  function db() {
    if (opening) return opening;
    opening = new Promise((resolve,reject) => {
      const request = indexedDB.open('tongban-weiguang-library',3);
      request.onupgradeneeded = ({oldVersion}) => {
        const database = request.result;
        if(oldVersion<1) {
          database.createObjectStore('days',{keyPath:'id'}).createIndex('day','day');
          const works = database.createObjectStore('works',{keyPath:'id'});
          works.createIndex('day','day');
          works.createIndex('updated','updated');
        }
        if(oldVersion<2) database.createObjectStore('steps',{keyPath:'id'}).createIndex('day','day');
        request.transaction.objectStore('steps').createIndex('path','path');
        database.createObjectStore('routes',{keyPath:'id'});
      };
      request.onerror = () => {opening = undefined; reject(request.error);};
      request.onsuccess = () => {
        const database = request.result;
        database.onversionchange = () => {database.close(); opening = undefined;};
        resolve(database);
      };
    });
    return opening;
  }
  function requestResult(request) {
    return new Promise((resolve,reject) => {
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }
  async function transaction(stores,mode,run) {
    const database = await db();
    const tx = database.transaction(stores,mode);
    const done = new Promise((resolve,reject) => {
      tx.oncomplete = resolve;
      tx.onabort = () => reject(tx.error || new Error('操作中断'));
    });
    try {
      const result = await Promise.all([run(tx),done]);
      return result[0];
    } catch (error) {
      try { tx.abort(); } catch { /* Already completed or aborted. */ }
      throw error;
    }
  }
  function localDay(date = new Date()) {
    return [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
  }
  async function mergeDay(store, day) {
    const id = day.day + '/' + day.book;
    const previous = await requestResult(store.get(id));
    const pages = [...new Set([...(previous?.pages || []),...day.pages])].sort((a,b)=>a-b);
    store.put({id,day:day.day,book:day.book,pages});
  }
  function record(book,page) {
    return transaction(['days'],'readwrite',tx=>mergeDay(tx.objectStore('days'),{day:localDay(),book,pages:[page]}));
  }
  function routeState() {
    return transaction(['steps','routes'],'readonly',async tx=>{
      const [steps,routes]=await Promise.all(['steps','routes'].map(key=>requestResult(tx.objectStore(key).getAll())));
      return {steps,routes};
    });
  }
  function setStep(path,step,complete,result={}) {
    const id=path+'/'+step;
    return transaction(['steps','routes','works'],'readwrite',async tx=>{
      const route=JourneyCatalog[path]||await requestResult(tx.objectStore('routes').get(path));
      const activity=route?.steps.find(item=>item.id===step);
      if(!activity||(result.target&&result.target!==CustomJourney.target(activity))) throw new Error('这一步已经修改。请回到路线重新打开。');
      const store=tx.objectStore('steps');
      if(!complete) return requestResult(store.delete(id));
      const previous=await requestResult(store.get(id));
      const record={id,path,step,day:previous?.day||localDay()};
      const work=result.work||previous?.work;
      if(activity.kind==='draw'&&work) {
        if(await requestResult(tx.objectStore('works').get(work))) record.work=work;
        else if(result.work) throw new Error('这幅作品已删除。回到画室再存一幅。');
      }
      return requestResult(store.put(record));
    });
  }
  function saveRoute(draft,previous) {
    const clean=CustomJourney.clean(draft);
    return transaction(['routes','steps'],'readwrite',async tx=>{
      const routes=tx.objectStore('routes');
      const old=previous&&await requestResult(routes.get(previous.id));
      if(previous&&(!old||old.updated!==previous.updated)) throw new Error('这条路线刚有更新。请重新打开后再改。');
      const route={...clean,id:old?.id||'local-'+CustomJourney.uid(),updated:Math.max(Date.now(),(old?.updated||0)+1)};
      if(old) {
        const steps=tx.objectStore('steps');
        const next=new Map(route.steps.map(step=>[step.id,CustomJourney.target(step)]));
        old.steps.filter(step=>next.get(step.id)!==CustomJourney.target(step)).forEach(step=>steps.delete(route.id+'/'+step.id));
      }
      routes.put(route);
      return route;
    });
  }
  function removeRoute(previous) {
    return transaction(['routes','steps'],'readwrite',async tx=>{
      const routes=tx.objectStore('routes');
      const saved=await requestResult(routes.get(previous.id));
      if(!saved||saved.updated!==previous.updated) throw new Error('这条路线刚有更新。请重新打开后再删。');
      const steps=tx.objectStore('steps');
      const keys=await requestResult(steps.index('path').getAllKeys(previous.id));
      keys.forEach(key=>steps.delete(key));
      routes.delete(previous.id);
    });
  }
  function snapshot() {
    return transaction(['days','works','steps','routes'],'readonly',async tx => {
      const [days,works,steps,routes] = await Promise.all(['days','works','steps','routes'].map(key=>requestResult(tx.objectStore(key).getAll())));
      return {format:'tongban-library',version:4,days,steps,routes,works:works.map(work=>({...work,paperStyle:work.paperStyle||(work.stickers?'illustrated':'classic'),stickers:work.stickers||[]})),bookmarks:{...bookmarks}};
    });
  }
  function month(first,last) {
    return transaction(['days','works','steps','routes'],'readonly',async tx => {
      const range = IDBKeyRange.bound(first,last);
      const [days,works,steps,routes] = await Promise.all([...['days','works','steps'].map(key => requestResult(tx.objectStore(key).index('day').getAll(range))),requestResult(tx.objectStore('routes').getAll())]);
      return {days,works,steps,routes};
    });
  }
  function works() {return transaction(['works'],'readonly',tx=>requestResult(tx.objectStore('works').index('updated').getAll()));}
  function work(id) {return transaction(['works'],'readonly',tx=>requestResult(tx.objectStore('works').get(id)));}
  function save(work,revision) {
    return transaction(['works'],'readwrite',async tx=>{
      const store=tx.objectStore('works');
      const old=await requestResult(store.get(work.id));
      const saved={...work,updated:Date.now()};
      const conflict=old && old.updated!==revision;
      if (conflict) saved.id=crypto.randomUUID();
      saved.day=conflict ? localDay() : old?.day || localDay();
      store.put(saved);
      return saved;
    });
  }
  function remove(id,revision) {
    return transaction(['works','steps'],'readwrite',async tx=>{
      const store=tx.objectStore('works');
      const old=await requestResult(store.get(id));
      if (old && old.updated!==revision) throw new Error('作品在另一个页面中更新过。请重新打开后再试。');
      store.delete(id);
      const steps=tx.objectStore('steps');
      const references=await requestResult(steps.getAll());
      for(const record of references.filter(item=>item.work===id)) {
        delete record.work;
        steps.put(record);
      }
    });
  }
  function validDate(s) {
    if (typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
    return localDay(new Date(s+'T12:00:00'))===s;
  }
  function validate(data) {
    const goodBook = id => typeof id==='string' && Object.hasOwn(stories,id);
    const goodPage = (book,n) => Number.isInteger(n)&&n>=0&&n<stories[book].pages.length;
    if (data?.format!=='tongban-library'||![1,2,3,4].includes(data.version)||!Array.isArray(data.days)||!Array.isArray(data.works)) throw new Error('请选择童伴微光备份文件。');
    for (const day of data.days) {
      if (!day || !validDate(day.day)||!goodBook(day.book)||!Array.isArray(day.pages)||!day.pages.length||!day.pages.every(n=>goodPage(day.book,n))) throw new Error('阅读记录格式有误。');
    }
    for (const art of data.works) {
      if (!art || typeof art.id!=='string'||art.id.length>100||typeof art.title!=='string'||art.title.length>40||!validDate(art.day)||!Number.isSafeInteger(art.updated)||!Object.hasOwn(StudioCatalog.papers,art.paper)||!Array.isArray(art.strokes)) throw new Error('作品格式有误。');
      for(const stroke of art.strokes) {
        if (!stroke||!['line','star','leaf','boat'].includes(stroke.tool)||!/^#[0-9a-f]{6}$/i.test(stroke.color)||!Array.isArray(stroke.points)||!stroke.points.length||!stroke.points.every(pt=>Array.isArray(pt)&&pt.length===2&&pt.every(n=>Number.isFinite(n)&&n>=0&&n<=1))) throw new Error('画笔记录格式有误。');
      }
      if(data.version>=2 || art.stickers!==undefined) {
        const inRange=(n,min,max)=>Number.isFinite(n)&&n>=min&&n<=max;
        if(!Array.isArray(art.stickers)||!art.stickers.every(layer=>layer&&typeof layer.id==='string'&&Object.hasOwn(StudioCatalog.stickers,layer.id)&&inRange(layer.x,0,1)&&inRange(layer.y,0,1)&&inRange(layer.size,.06,.65)&&inRange(layer.angle,-180,180)&&typeof layer.mirror==='boolean')) throw new Error('贴纸图层格式有误。');
      }
      if(art.paperStyle!==undefined&&!['classic','illustrated'].includes(art.paperStyle)) throw new Error('画纸版本格式有误。');
      if(art.mood!==undefined&&!Object.hasOwn(CustomJourney.moods,art.mood)) throw new Error('心情画类型有误。');
    }
    if(data.version===4&&!Array.isArray(data.routes)) throw new Error('备份缺少自编路线。');
    const routes=data.version===4?data.routes.map(CustomJourney.checkedRecord):[];
    if(new Set(routes.map(route=>route.id)).size!==routes.length) throw new Error('备份中有重复的路线编号。');
    const catalog=CustomJourney.combined(routes);
    const workIds=new Set(data.works.map(work=>work.id));
    if(data.version>=3 && (!Array.isArray(data.steps)||!data.steps.every(entry=>entry&&validDate(entry.day)&&Object.hasOwn(catalog,entry.path)&&catalog[entry.path].steps.some(step=>step.id===entry.step&&(entry.work===undefined||(step.kind==='draw'&&workIds.has(entry.work))))&&entry.id===entry.path+'/'+entry.step))) throw new Error('路线进度格式有误。');
    if (data.bookmarks && Object.entries(data.bookmarks).some(([key,value])=>!goodBook(key)||!goodPage(key,value))) throw new Error('书签格式有误。');
    return {routes,catalog};
  }
  async function restore(data) {
    const incoming=validate(data);
    await transaction(['days','works','steps','routes'],'readwrite',async tx=>{
      const works=tx.objectStore('works');
      for(const day of data.days) await mergeDay(tx.objectStore('days'),day);
      for(const art of data.works) if (!await requestResult(works.get(art.id))) works.put(art);
      const steps=tx.objectStore('steps');
      const routes=tx.objectStore('routes');
      const local=await requestResult(routes.getAll());
      const saved=CustomJourney.combined(local);
      for(const route of incoming.routes) {
        if(!Object.hasOwn(saved,route.id)) routes.put(route);
      }
      for(const entry of data.version>=3?data.steps:[]) {
        const from=incoming.catalog[entry.path].steps.find(step=>step.id===entry.step);
        const to=saved[entry.path]?.steps.find(step=>step.id===entry.step);
        if(saved[entry.path]&&(!to||CustomJourney.target(to)!==CustomJourney.target(from))) continue;
        const previous=await requestResult(steps.get(entry.id));
        if(!previous) {
          const savedStep={id:entry.id,path:entry.path,step:entry.step,day:entry.day};
          if(entry.work) savedStep.work=entry.work;
          steps.put(savedStep);
        } else if(entry.work&&!previous.work) {
          steps.put({...previous,work:entry.work});
        }
      }
    });
    Object.entries(data.bookmarks||{}).forEach(([id,n])=>{if (!Object.hasOwn(bookmarks,id)) bookmarks[id]=n;});
    try { localStorage.setItem(bookmarkKey,JSON.stringify(bookmarks)); } catch {}
    refreshShelf();
  }
  return {localDay,record,snapshot,month,works,work,save,remove,restore,routeState,setStep,saveRoute,removeRoute};
})();

function downloadLocal(blob,filename) {
  const url=URL.createObjectURL(blob);
  const link=document.createElement('a');
  link.href=url;
  link.download=filename;
  link.click();
  setTimeout(()=>URL.revokeObjectURL(url),3000);
}
document.addEventListener('storybook-page',({detail})=>{
  StudioStore.record(detail.book,detail.page).catch(()=>{
    document.querySelector('#reader-tip').textContent='当前浏览器无法保存阅读手记。仍可继续翻页和朗读。';
  });
});
