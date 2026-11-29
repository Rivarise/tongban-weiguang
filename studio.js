'use strict';

const StudioArtwork = (() => {
  const dialog = select('#paint-dialog');
  const canvas = select('#drawing');
  let ctx = canvas.getContext('2d');
  const title = select('#work-name');
  const paper = select('#paper');
  const brush = select('#brush');
  const status = select('#paint-status');
  const colors = ['#f5ba55','#fff1c8','#d65148','#4c83b6','#42816d','#553a79','#20354d'];
  const stock = {
    window: ['#172a4c','#f5c66f','窗边的一盏灯'],
    river: ['#d3e5e6','#438497','小船要去哪里'],
    garden: ['#e3ecd3','#57835e','春天冒出头'],
    plain: ['#fbf2de','#c69e6d','我的新画'],
  };
  const catalogue=StudioCatalog.stickers;
  const papers=StudioCatalog.papers;
  const pictures=new Map();
  const mediaReady=Promise.all([...Object.values(papers),...Object.values(catalogue)].map(({image})=>{
    const picture=new Image();
    pictures.set(image,picture);
    picture.src=studioAsset(image);
    return picture.decode().catch(()=>{});
  }));
  let art, revision, active, dirty, saving, drag, gesture, activity;
  const touches=new Map();
  let selected=-1;
  let moving=true;
  let history=[];
  let undone = [];
  let color = colors[0];
  let cursor = [.5,.5];

  function shape(points, fill, border) {
    ctx.beginPath();
    points.forEach(([x,y],index) => index ? ctx.lineTo(x,y) : ctx.moveTo(x,y));
    ctx.closePath();
    if (fill) {ctx.fillStyle=fill;ctx.fill();}
    if (border) {ctx.strokeStyle=border;ctx.stroke();}
  }

  function background(key,paperStyle) {
    const texture=pictures.get(papers[key].image);
    if(paperStyle!=='classic'&&texture?.complete&&texture.naturalWidth) {
      const crop=texture.width/texture.height;
      const target=900/540;
      const width=crop<target?900:540*crop;
      const height=crop<target?900/crop:540;
      ctx.drawImage(texture,(900-width)/2,(540-height)/2,width,height);
      return;
    }
    const [base,accent] = stock[key];
    ctx.fillStyle=base;
    ctx.fillRect(0,0,900,540);
    ctx.strokeStyle=accent;
    ctx.lineWidth=2;
    ctx.globalAlpha=.32;
    ctx.strokeRect(28,28,844,484);
    if (key==='window') {
      ctx.strokeRect(575,100,220,280);
      ctx.strokeRect(587,112,196,256);
      ctx.beginPath();ctx.moveTo(685,112);ctx.lineTo(685,368);ctx.moveTo(587,238);ctx.lineTo(783,238);ctx.stroke();
    } else if (key==='river') {
      [340,394,448].forEach(y=>{
        ctx.beginPath();ctx.moveTo(29,y);ctx.bezierCurveTo(280,y-145,515,y+145,872,y-58);ctx.stroke();
      });
    } else if (key==='garden') {
      shape([[290,340],[610,340],[571,490],[329,490]],null,accent);
      ctx.strokeRect(278,326,344,27);
    }
    ctx.globalAlpha=1;
  }

  function paint(stroke) {
    const point = ([x,y]) => [x*900,y*540];
    const [x,y] = point(stroke.points[0]);
    ctx.strokeStyle=stroke.color;
    ctx.fillStyle=stroke.color;
    ctx.lineJoin='round';
    ctx.lineCap='round';
    ctx.lineWidth=11;
    if (stroke.tool==='line') {
      if (stroke.points.length===1) {
        ctx.beginPath();ctx.arc(x,y,5.5,0,Math.PI*2);ctx.fill();return;
      }
      ctx.beginPath();ctx.moveTo(x,y);
      stroke.points.slice(1).forEach(p=>ctx.lineTo(...point(p)));
      ctx.stroke();return;
    }
    if (stroke.tool==='star') {
      shape(Array.from({length:10},(_,i)=>{
        const r=i%2?15:32, a=i*Math.PI/5-Math.PI/2;
        return [x+Math.cos(a)*r,y+Math.sin(a)*r];
      }),stroke.color);
    } else if (stroke.tool==='leaf') {
      ctx.save();ctx.translate(x,y);ctx.rotate(-.65);ctx.beginPath();
      ctx.ellipse(0,0,31,17,0,0,Math.PI*2);ctx.fill();
      ctx.globalAlpha=.4;ctx.strokeStyle='#ffffff';ctx.lineWidth=2;
      ctx.beginPath();ctx.moveTo(-24,0);ctx.lineTo(25,0);ctx.stroke();ctx.restore();
    } else {
      shape([[x-36,y+2],[x+36,y+2],[x+20,y+22],[x-21,y+22]],stroke.color);
      shape([[x-16,y-3],[x-4,y-28],[x+18,y-3]],stroke.color);
    }
  }

  function geometry(layer) {
    const image=pictures.get(catalogue[layer.id].image);
    const width=layer.size*900;
    const ratio=(image.naturalHeight||1)/(image.naturalWidth||1);
    return {image,width,height:width*ratio,x:layer.x*900,y:layer.y*540,angle:layer.angle*Math.PI/180};
  }
  function drawSticker(layer,outline=false) {
    const {image,width,height,x,y,angle}=geometry(layer);
    if(!image.naturalWidth) return;
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(angle);
    if(layer.mirror) ctx.scale(-1,1);
    if(outline) {
      ctx.strokeStyle='#eebc6c';ctx.lineWidth=4;ctx.setLineDash([11,8]);
      ctx.strokeRect(-width/2-5,-height/2-5,width+10,height+10);
    } else {
      ctx.shadowColor='#20140b4d';ctx.shadowBlur=11;ctx.shadowOffsetY=5;
      ctx.drawImage(image,-width/2,-height/2,width,height);
    }
    ctx.restore();
  }
  function topSticker([x,y]) {
    return art.stickers.findLastIndex(layer=>{
      const g=geometry(layer);
      const dx=x*900-g.x,dy=y*540-g.y;
      const [a,b]=[Math.cos(g.angle),Math.sin(g.angle)];
      return Math.abs(dx*a+dy*b)<=g.width/2 && Math.abs(-dx*b+dy*a)<=g.height/2;
    });
  }
  function snapshot() {return {paper:art.paper,paperStyle:art.paperStyle,strokes:art.strokes.slice(),stickers:art.stickers.slice()};}
  function checkpoint() {
    history.push(snapshot());
    if(history.length>50) history.shift();
    undone=[];dirty=true;
  }
  function restoreView(snapshot) {
    Object.assign(art,snapshot);
    selected=Math.min(selected,art.stickers.length-1);
    dirty=true;syncTools();redraw();
  }
  function changeSticker(values) {
    if(selected<0) return;
    art.stickers[selected]={...art.stickers[selected],...values};
  }
  function moveMode(value) {
    moving=value;
    select('#mode-move').setAttribute('aria-pressed',String(value));
    select('#mode-ink').setAttribute('aria-pressed',String(!value));
    canvas.dataset.mode=value?'move':'ink';
    syncTools();
    if(art) redraw();
  }
  function syncTools() {
    const layer=art?.stickers[selected];
    const layers=select('#sticker-layers');
    select('#sticker-controls').hidden=!art?.stickers.length;
    if(art?.stickers.length) {
      layers.replaceChildren(new Option('未选贴纸','-1'),...art.stickers.map((item,index)=>new Option((index+1)+' · '+catalogue[item.id].label,index)));
      layers.value=selected;
    }
    select('#sticker-name').textContent=layer?catalogue[layer.id].label:'请选择贴纸';
    const size=select('#sticker-size'),angle=select('#sticker-angle');
    size.value=layer?layer.size*100:18;angle.value=layer?.angle||0;
    size.disabled=angle.disabled=!layer;
    select('#sticker-mirror').disabled=select('#sticker-copy').disabled=select('#sticker-remove').disabled=!layer;
    select('#sticker-front').disabled=!layer||selected>=art.stickers.length-1;
    select('#sticker-back').disabled=!layer||selected<=0;
    if(art) {
      paper.value=art.paper;
      select('#scene-prompt').textContent=StudioCatalog.prompts[art.paper];
      selectAll('[data-paper]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.paper===art.paper&&art.paperStyle!=='classic')));
    }
  }

  function redraw(showCursor=false) {
    background(art.paper,art.paperStyle);
    art.strokes.forEach(paint);
    art.stickers.forEach(layer=>drawSticker(layer));
    if(moving&&selected>=0) drawSticker(art.stickers[selected],true);
    if (showCursor) {
      const [x,y]=[cursor[0]*900,cursor[1]*540];
      ctx.strokeStyle='#cc8159';ctx.lineWidth=3;
      ctx.beginPath();ctx.arc(x,y,16,0,Math.PI*2);ctx.stroke();
    }
    select('#undo').disabled=!history.length;
    select('#redo').disabled=!undone.length;
  }
  function palette() {
    select('#palette').replaceChildren(...colors.map(value=>{
      const button=document.createElement('button');
      button.type='button';button.style.setProperty('--swatch',value);
      button.setAttribute('aria-label',['金黄','米白','朱红','湖蓝','松绿','紫色','深蓝'][colors.indexOf(value)]);
      button.setAttribute('aria-pressed',String(value===color));
      button.onclick=()=>{
        color=value;
        selectAll('#palette button').forEach(item=>item.setAttribute('aria-pressed',String(item===button)));
      };
      return button;
    }));
  }
  function load(work,{recipe,task}={}) {
    art=structuredClone(work);
    activity=task;
    art.paperStyle ||= art.stickers ? 'illustrated' : 'classic';
    art.stickers ||= [];
    revision=art.updated;undone=[];history=[];dirty=false;active=null;drag=null;gesture=null;selected=-1;
    touches.clear();rangeEditing.clear();
    select('#remove-work').hidden=revision===undefined;
    select('#duplicate-work').hidden=revision===undefined;
    title.value=art.title;paper.value=art.paper;brush.value='line';status.textContent='';
    color=art.paper==='window'?colors[0]:colors[6];
    palette();moveMode(true);
    const guide=select('#paint-recipe');
    guide.hidden=!recipe;
    guide.open=false;
    guide.querySelector('ol').replaceChildren(...(recipe||[]).map(text=>{
      const step=document.createElement('li');step.textContent=text;return step;
    }));
    dialog.showModal();
    mediaReady.then(()=>{if(dialog.open) redraw();});
  }
  function fresh(key='window',task) {
    load({id:crypto.randomUUID(),title:papers[key].title,paper:key,paperStyle:'illustrated',strokes:[],stickers:[]},{task});
  }
  function leave() {
    if(saving) return;
    if(dirty && !window.confirm('这张画还没保存。离开画室吗？')) return;
    dialog.close();
  }
  function add(point) {
    checkpoint();
    active={tool:brush.value,color,points:[point]};art.strokes.push(active);
    redraw();
  }
  function coords(event) {
    const rect=canvas.getBoundingClientRect();
    const limit=n=>Math.max(0,Math.min(1,n));
    return [limit((event.clientX-rect.left)/rect.width),limit((event.clientY-rect.top)/rect.height)];
  }
  function touchGeometry() {
    const [[x1,y1],[x2,y2]]=[...touches.values()];
    const dx=(x2-x1)*900,dy=(y2-y1)*540;
    return {x:(x1+x2)/2,y:(y1+y2)/2,span:Math.max(1,Math.hypot(dx,dy)),angle:Math.atan2(dy,dx)*180/Math.PI};
  }
  canvas.addEventListener('pointerdown',event=>{
    if(event.button!==0) return;
    const point=coords(event);
    if(event.pointerType==='touch'&&moving) {
      if(touches.size>=2) return;
      touches.set(event.pointerId,point);
      if(touches.size===2&&selected>=0) {
        canvas.setPointerCapture(event.pointerId);
        if(!drag?.moved) checkpoint();
        gesture={start:touchGeometry(),layer:art.stickers[selected]};
        drag=null;
        return;
      }
    }
    if(!event.isPrimary) return;
    canvas.setPointerCapture(event.pointerId);
    if(!moving) {add(point);return;}
    selected=topSticker(point);
    const layer=art.stickers[selected];
    drag=layer?{dx:layer.x-point[0],dy:layer.y-point[1],moved:false}:null;
    syncTools();redraw();
  });
  canvas.addEventListener('pointermove',event=>{
    if(!canvas.hasPointerCapture(event.pointerId)) return;
    const point=coords(event);
    if(touches.has(event.pointerId)) touches.set(event.pointerId,point);
    if(gesture&&touches.size===2) {
      const now=touchGeometry();
      const {start,layer}=gesture;
      const angle=((layer.angle+now.angle-start.angle+540)%360)-180;
      const size=Math.max(.06,Math.min(.65,layer.size*now.span/start.span));
      changeSticker({x:limit(layer.x+now.x-start.x),y:limit(layer.y+now.y-start.y),angle,size});
      redraw();return;
    }
    if(drag) {
      if(!drag.moved) {checkpoint();drag.moved=true;}
      changeSticker({x:limit(point[0]+drag.dx),y:limit(point[1]+drag.dy)});redraw();return;
    }
    if(!active||active.tool!=='line') return;
    const last=active.points.at(-1);
    if(Math.hypot(last[0]-point[0],last[1]-point[1])<.002) return;
    active.points.push(point);
    paint({tool:'line',color:active.color,points:[last,point]});
  });
  const limit=n=>Math.max(0,Math.min(1,n));
  ['pointerup','pointercancel','lostpointercapture'].forEach(type=>canvas.addEventListener(type,event=>{
    touches.delete(event.pointerId);
    active=null;drag=null;
    if(gesture) {gesture=null;syncTools();}
  }));
  canvas.addEventListener('keydown',event=>{
    const offsets={ArrowUp:[0,-.025],ArrowDown:[0,.025],ArrowLeft:[-.025,0],ArrowRight:[.025,0]};
    if(event.key===' '&&!moving) {event.preventDefault();add(cursor);active=null;redraw(true);}
    if(Object.hasOwn(offsets,event.key)) {
      event.preventDefault();event.stopPropagation();
      const [dx,dy]=offsets[event.key];
      if(moving&&selected>=0) {
        checkpoint();
        const item=art.stickers[selected];
        changeSticker({x:limit(item.x+dx),y:limit(item.y+dy)});redraw();
      } else if(!moving) {
        cursor=cursor.map((n,i)=>limit(n+offsets[event.key][i]));redraw(true);
      }
    }
  });
  canvas.addEventListener('blur',()=>redraw());
  paper.onchange=()=>{checkpoint();art.paper=paper.value;art.paperStyle='illustrated';syncTools();redraw();};
  brush.onchange=()=>moveMode(false);
  select('#mode-ink').onclick=()=>moveMode(false);
  select('#mode-move').onclick=()=>moveMode(true);
  paper.replaceChildren(...Object.entries(papers).map(([key,item])=>new Option(item.name,key)));
  function thumbnail(path) {
    const image=new Image();
    image.alt='';image.src=studioAsset(path);image.loading='lazy';image.decoding='async';
    return image;
  }
  select('#paper-shelf').replaceChildren(...Object.entries(papers).map(([key,item])=>{
    const button=document.createElement('button');
    button.type='button';button.dataset.paper=key;button.append(thumbnail(item.image),item.name);
    button.onclick=()=>{if(art.paper!==key||art.paperStyle==='classic'){paper.value=key;paper.onchange();}};
    return button;
  }));
  const filters=select('#sticker-filters');
  const stickerList=select('#sticker-list');
  const addLayer=(id,x=.5,y=.5,size=.19,angle=0,mirror=false)=>({id,x,y,size,angle,mirror});
  function addStickers(layers,illustrated=false) {
    checkpoint();
    if(illustrated) art.paperStyle='illustrated';
    art.stickers.push(...layers);
    selected=art.stickers.length-1;
    moveMode(true);
  }
  function stickerFilter(category) {
    [...filters.children].forEach(button=>button.setAttribute('aria-pressed',String(button.textContent===category)));
    stickerList.replaceChildren(...Object.entries(catalogue).filter(([,item])=>category==='全部'||item.category===category).map(([id,item])=>{
      const button=document.createElement('button');
      button.type='button';button.dataset.sticker=id;button.append(thumbnail(item.image),item.label);
      button.onclick=()=>{
        const offset=(art.stickers.length%4)*.03;
        addStickers([addLayer(id,.5+offset,.5+offset)]);
      };
      return button;
    }));
  }
  filters.replaceChildren(...['全部',...StudioCatalog.groups.map(([name])=>name)].map(name=>{
    const button=document.createElement('button');
    button.type='button';button.className='reader-chip';button.textContent=name;button.onclick=()=>stickerFilter(name);
    return button;
  }));
  stickerFilter('山村夜色');
  select('#scene-starter').onclick=()=>addStickers(papers[art.paper].composition.map(args=>addLayer(...args)),true);
  select('#sticker-layers').onchange=event=>{selected=Number(event.target.value);moveMode(true);};
  const rangeEditing=new Set();
  [['#sticker-size','size',100],['#sticker-angle','angle',1]].forEach(([selector,key,divisor])=>{
    const range=select(selector);
    range.oninput=()=>{
      if(selected<0) return;
      if(!rangeEditing.has(key)){checkpoint();rangeEditing.add(key);}
      changeSticker({[key]:Number(range.value)/divisor});
      redraw();
    };
    range.onchange=range.onblur=()=>rangeEditing.delete(key);
  });
  select('#sticker-mirror').onclick=()=>{
    checkpoint();
    changeSticker({mirror:!art.stickers[selected].mirror});
    redraw();
  };
  select('#sticker-copy').onclick=()=>{
    const layer=art.stickers[selected];
    const shift=n=>n>.89?n-.08:n+.08;
    addStickers([{...layer,x:shift(layer.x),y:shift(layer.y)}]);
  };
  function shiftLayer(direction) {
    checkpoint();
    const next=selected+direction;
    [art.stickers[next],art.stickers[selected]]=[art.stickers[selected],art.stickers[next]];
    selected=next;syncTools();redraw();
  }
  select('#sticker-back').onclick=()=>shiftLayer(-1);
  select('#sticker-front').onclick=()=>shiftLayer(1);
  select('#sticker-remove').onclick=()=>{
    checkpoint();art.stickers.splice(selected,1);
    selected=Math.min(selected,art.stickers.length-1);syncTools();redraw();
  };
  title.oninput=()=>{art.title=title.value;dirty=true;};
  select('#undo').onclick=()=>{if(history.length){undone.push(snapshot());restoreView(history.pop());}};
  select('#redo').onclick=()=>{if(undone.length){history.push(snapshot());restoreView(undone.pop());}};
  select('#close-paint').onclick=leave;
  dialog.addEventListener('cancel',event=>{event.preventDefault();leave();});
  select('#new-work').onclick=()=>fresh();
  document.addEventListener('storybook-draw',({detail})=>{
    if(detail.artwork) load({...detail.artwork,id:detail.artwork.id||crypto.randomUUID()},{task:detail.task});
    else fresh(detail.paper,detail.task);
  });
  document.addEventListener('storybook-edit',async({detail})=>{
    try {
      const work=await StudioStore.work(detail.id);
      if(!work) throw new Error('missing work');
      load(work);
    } catch {select('#journal-status').textContent='暂时无法打开这幅作品。';}
  });

  async function saveWork(copy) {
    if(saving) return;
    const button=select('#save-work');
    button.disabled=true;saving=true;
    try {
      const chosenTitle=title.value.trim()||'我的新画';
      const draft={...art,title:chosenTitle};
      if(copy) {
        draft.id=crypto.randomUUID();
        draft.title=chosenTitle.slice(0,36)+' · 副本';
      }
      art=await StudioStore.save(draft,copy?undefined:revision);revision=art.updated;dirty=false;
      dialog.close();
      if(activity) document.dispatchEvent(new CustomEvent('storybook-work-saved',{detail:{task:activity,work:art.id}}));
      document.dispatchEvent(new Event('storybook-library'));
    } catch {
      status.textContent='当前浏览器保存失败。可以用「导出 PNG」保留作品。';
    } finally {button.disabled=false;saving=false;}
  }
  select('#save-work').onclick=()=>saveWork(false);
  select('#duplicate-work').onclick=()=>saveWork(true);
  select('#save-image').onclick=async()=>{
    await mediaReady;
    const editing=art;
    const filename=(title.value.trim()||'童伴微光作品').replace(/[<>:"/\\|?*]/g,'-')+'.png';
    const output=document.createElement('canvas');
    output.width=1800;output.height=1080;
    renderArtwork(output,editing,2);
    output.toBlob(blob=>{
      if(blob) downloadLocal(blob,filename);
      else status.textContent='暂时无法生成 PNG。';
    },'image/png');
  };
  select('#remove-work').onclick=async()=>{
    if(saving||!window.confirm('从作品册删除这幅画吗？')) return;
    saving=true;
    try {
      await StudioStore.remove(art.id,revision);
      dirty=false;
      dialog.close();
      document.dispatchEvent(new Event('storybook-library'));
    } catch(error) {status.textContent=error.message||'暂时无法删除作品。';}
    finally {saving=false;}
  };

  function renderArtwork(output,work,scale) {
    const editorContext=ctx;
    ctx=output.getContext('2d');
    ctx.scale(scale,scale);
    try {background(work.paper,work.paperStyle||(work.stickers?'illustrated':'classic'));work.strokes.forEach(paint);(work.stickers||[]).forEach(layer=>drawSticker(layer));}
    finally {ctx=editorContext;}
  }
  async function preview(work,width=900) {
    await mediaReady;
    const canvas=document.createElement('canvas');
    canvas.width=width;
    canvas.height=Math.round(width*.6);
    renderArtwork(canvas,work,width/900);
    return canvas;
  }
  const examples=select('#example-grid');
  StudioExamples.forEach(entry=>{
    const card=document.createElement('article');card.dataset.example=entry.id;
    const artSlot=document.createElement('div');artSlot.className='example-art';
    const copy=document.createElement('div');copy.className='example-copy';
    addText(copy,'h4',entry.title);addText(copy,'p',entry.prompt);
    const buttons=addText(copy,'div','');buttons.className='example-actions';
    const edit=addText(buttons,'button','用这个开画');edit.type='button';edit.className='ink-button';edit.dataset.exampleOpen=entry.id;
    edit.onclick=()=>load({...exampleArtwork(entry),id:crypto.randomUUID()},{recipe:entry.recipe});
    const route=addText(buttons,'button','配套路线');route.type='button';route.className='reader-chip';
    route.onclick=()=>{
      location.hash='journeys';
      document.dispatchEvent(new CustomEvent('storybook-route',{detail:{path:entry.route}}));
    };
    card.append(artSlot,copy);examples.append(card);
    preview(exampleArtwork(entry),630).then(canvas=>{
      canvas.setAttribute('role','img');canvas.setAttribute('aria-label',entry.title);
      artSlot.replaceChildren(canvas);
    }).catch(()=>{artSlot.textContent='打开画室看这个示例';});
  });
  document.addEventListener('storybook-library',async ()=>{
    const gallery=select('#gallery');
    try {
      const [works]=await Promise.all([StudioStore.works(),mediaReady]);
      select('#work-count').textContent=works.length+' 幅作品';
      select('#work-empty').hidden=works.length>0;
      if(!works.length) select('#work-empty').textContent='第一张画纸已经准备好了。作品保存在当前浏览器，可以再打开接着画。';
      gallery.replaceChildren(...works.reverse().map(work=>{
        const button=document.createElement('button');button.className='gallery-card';button.type='button';
        const preview=document.createElement('canvas');
        preview.width=225;preview.height=135;preview.className='gallery-swatch';preview.setAttribute('aria-hidden','true');
        renderArtwork(preview,work,.25);
        const label=document.createElement('strong');label.textContent=work.title;
        const date=document.createElement('small');date.textContent=work.day;
        button.append(preview,label,date);button.onclick=async()=>{try{load(await StudioStore.work(work.id));}catch{select('#work-count').textContent='暂时无法打开作品';}};
        return button;
      }));
    } catch {select('#work-empty').textContent='当前浏览器无法打开作品册。画完后仍可导出 PNG。';}
  });
  return {preview};
})();
