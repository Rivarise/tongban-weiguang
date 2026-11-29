'use strict';

(() => {
  const scenes={
    missing:{
      title:'把灯摆在想念的地方',paper:'window',book:'night',page:6,
      intro:'把灯拖到你想留光的地方，再选你想把这盏灯留给谁。换个位置或收信人，画面也会跟着变。',
      prompt:'这盏灯想留给谁？',
      choices:[['family','家里的人','信封可以装下一件今天发生的小事。','envelope'],['friend','想念的朋友','想想你们一起做过的一件事。','star'],['self','留给自己','也可以给自己留一盏晚一点关的灯。','moon']],
    },
    happy:{
      title:'把开心放进花圃',paper:'garden',book:'seed',page:5,
      intro:'挑一种贴纸，再点花圃里的空位。换过种类可以换种，再点同一种就收回来。试着摆出今天的一件小事。',
      prompt:'你想记住哪一类开心？',
      choices:[['sound','听到的声音','可以画下声音是从哪里来的。'],['action','做成的小事','想想自己先做了哪一步。'],['person','一起玩的人','可以给那个人留一个位置。']],
    },
    sad:{
      title:'给纸船选个停靠处',paper:'river',book:'night',page:6,
      intro:'左右拖小船，或用滑杆。它可以停在出发的这一边、桥下，或者靠到另一边的岸；你随时能把它移回来。',
      prompt:'今天想怎么陪着自己？',
      choices:[['quiet','安静一会儿','先留一点安静的地方。','cloud'],['company','想有人陪','可以说：「你能陪我坐一会儿吗？」','lantern'],['talk','想说一句话','想好再开口也可以。','envelope']],
      slider:'纸船的位置',places:[['出发处',14],['桥下',50],['岸边',88]],
    },
    anger:{
      title:'风有多大由你调',paper:'garden',book:'wind',page:5,
      intro:'把滑杆往右拉，风车转得更快。也可以直接在画里左右拨。试试不同风力，什么时候停由你决定。',
      prompt:'如果还想做一件事？',
      choices:[['pause','给我一点时间','可以先说：「我想等一会儿。」','cloud'],['speak','说说刚才发生的事','可以从「我刚才看到……」开始。','envelope'],['help','找个大人帮忙','你可以指给大人看，或告诉他们你需要什么。','lantern']],
      slider:'现在的风力',places:[['小风',27],['大风',83]],
    },
  };
  const plants=['flower','sprout','butterfly','ladybug','mushroom'];
  const plots=[[.25,.54],[.50,.54],[.75,.54],[.25,.79],[.50,.79],[.75,.79]];
  const dialog=select('#mood-dialog');
  const stage=select('#mood-stage');
  const layers=select('#mood-layers');
  const plotBox=select('#mood-plots');
  const range=select('#mood-range');
  const choices=select('#mood-choices');
  const outcome=select('#mood-outcome');
  const finish=select('#mood-finish');
  const note=select('#mood-note');
  const journal=select('#mood-journal');
  const studio=select('#mood-studio');
  const stageItems=new Map();
  let key,scene,model,pointer=null;

  const asset=name=>studioAsset('assets/sticker-'+name+'.webp');
  const sticker=(name,x,y,size,angle=0,mover=false)=>({id:'sticker-'+name,x,y,size,angle,mirror:false,mover});
  const labelOf=name=>StudioCatalog.stickers['sticker-'+name].label;
  const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));

  function selectedChoice() {return scene.choices.find(([id])=>id===model.choice);}
  function composition() {
    const extra=selectedChoice()?.[3];
    if(key==='missing') {
      const {x,y}=model;
      const lights=[sticker('moon',.79,.17,.13),sticker('cottage',.84,.72,.19)];
      [.33,.62].forEach((t,i)=>lights.push(sticker('star',.13+(x-.13)*t,.67+(y-.67)*t-.045,.06+i*.015)));
      if(extra) lights.push(sticker(extra,clamp(x+.13,.15,.86),clamp(y+.14,.22,.82),.13,-14));
      return [...lights,sticker('lantern',x,y,.13,0,true)];
    }
    if(key==='happy') return [
      sticker('cloud',.28,.21,.16),sticker('cloud',.71,.19,.14),
      ...model.plants.flatMap((name,i)=>name?[sticker(name,plots[i][0],plots[i][1]-(name==='butterfly'?.07:0),.155,i%2===0?-8:10)]:[]),
    ];
    if(key==='sad') {
      const x=.14+model.value*.0072;
      const ornaments=[sticker('reeds',.13,.71,.15),sticker('bridge',.51,.60,.22),sticker('ripple',x,.72,.21)];
      if(extra) ornaments.push(sticker(extra,model.value<45?.21:.85,.44,.15));
      return [...ornaments,sticker('boat',x,.63+.05*Math.sin(model.value/100*Math.PI),.21,-8,true)];
    }
    const wind=[sticker('cloud',.25,.22,.15),sticker('leaf',.28+model.value*.005,.67,.11,-15+model.value),sticker('pinwheel',.46,.55,.23,0,true)];
    if(extra) wind.push(sticker(extra,.78,.7,.13));
    return wind;
  }
  function reflection() {
    let main;
    if(key==='missing') main=model.x<.38?'灯留在窗边。':model.x<.67?'灯照到了山坡。':'灯挪到了远处的小屋旁。';
    if(key==='happy') {
      const count=model.plants.filter(Boolean).length;
      main=count?'花圃里有 '+count+' 样你选的小东西。':'花圃还留着空位。';
    }
    if(key==='sad') main=model.value<33?'纸船还在出发的这一边。':model.value<68?'纸船在桥下等一等。':'纸船靠岸了。';
    if(key==='anger') main=model.value===0?'风车停下来了。':model.value<56?'风轻轻地吹。':'风很急，风车转得更快。';
    const copy=[main,selectedChoice()?.[2]].filter(Boolean).join(' ');
    const line=select('#mood-line');
    if(line.textContent!==copy) line.textContent=copy;
  }

  function renderLayers() {
    const entries=composition();
    entries.forEach((entry,index)=>{
      const isWind=key==='anger'&&entry.mover;
      const type=entry.id+(isWind?'-rotor':'');
      let node=stageItems.get(index);
      if(!node||node.dataset.type!==type) {
        const next=document.createElement('span');
        next.className='mood-layer';
        next.dataset.type=type;
        const image=new Image();
        image.alt='';image.src=asset(entry.id.slice(8));
        next.append(image);
        if(isWind) {
          const stem=document.createElement('i');
          stem.className='mood-wind-stick';next.prepend(stem);
          next.classList.add('mood-wind');
        }
        if(node) node.replaceWith(next);
        else layers.append(next);
        node=next;stageItems.set(index,node);
      }
      if(entry.mover) {
        node.dataset.mover='';
        node.dataset.x=entry.x.toFixed(3);
      } else {delete node.dataset.mover;delete node.dataset.x;}
      node.style.setProperty('--mood-x',entry.x*100+'%');
      node.style.setProperty('--mood-y',entry.y*100+'%');
      node.style.setProperty('--mood-size',entry.size*100+'%');
      node.style.setProperty('--mood-angle',entry.angle+'deg');
      if(isWind) {
        node.dataset.blowing=String(model.value>0);
        node.style.setProperty('--wind-duration',4.0-model.value*.035+'s');
        node.style.setProperty('--wind-angle',model.value*.55+'deg');
      }
    });
    for(const [index,node] of stageItems) if(index>=entries.length) {node.remove();stageItems.delete(index);}
  }
  function render() {
    renderLayers();reflection();
    finish.disabled=!model.changed||model.saving;
    choices.querySelectorAll('button').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.moodChoice===model.choice)));
    if(key==='happy') {
      plotBox.querySelectorAll('button').forEach((button,i)=>{
        const plant=model.plants[i];
        button.dataset.planted=plant||'';
        button.setAttribute('aria-label',plant?'花圃第 '+(i+1)+' 格 '+labelOf(plant)+'，可更换或收回':'花圃第 '+(i+1)+' 格，空位');
      });
      selectAll('#mood-plants button').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.plant===model.plant)));
    }
  }
  function setValue(value) {
    const next=clamp(Math.round(Number(value)),0,100);
    if(next!==model.value) model.changed=true;
    model.value=next;
    range.value=next;
    range.setAttribute('aria-valuetext',key==='sad'?(next<33?'出发处':next<68?'桥下':'岸边'):(next===0?'停风':next<56?'小风':'大风'));
    render();
  }
  function placeLight(x,y) {
    const nextX=clamp(x,.14,.87),nextY=clamp(y,.22,.79);
    if(Math.abs(nextX-model.x)+Math.abs(nextY-model.y)>.004) model.changed=true;
    model.x=nextX;model.y=nextY;render();
  }

  function button(text,action) {
    const node=document.createElement('button');
    node.type='button';node.className='reader-chip';node.textContent=text;node.onclick=action;
    return node;
  }
  function setup() {
    model={choice:'',x:.25,y:.55,plants:Array(plots.length).fill(null),plant:plants[0],value:key==='sad'?18:0,changed:false,record:null,saving:false};
    journal.hidden=true;
    studio.disabled=false;
    stageItems.clear();layers.replaceChildren();
    stage.dataset.game=key;
    stage.setAttribute('aria-label',{
      missing:'灯光画布。按方向键移动灯。',
      happy:'花圃画布，内有六个可以种植的格子。',
      sad:'纸船画布。按左右键移动纸船。',
      anger:'风车画布。按左右键调风力。',
    }[key]);
    select('#mood-backdrop').src=studioAsset(StudioCatalog.papers[scene.paper].image);
    select('#mood-choice-label').textContent=scene.prompt;
    choices.replaceChildren(...scene.choices.map(([id,text])=>{
      const item=button(text,()=>{
        if(model.choice!==id) model.changed=true;
        model.choice=id;render();
      });
      item.dataset.moodChoice=id;
      return item;
    }));
    const isGarden=key==='happy';
    plotBox.hidden=select('#mood-plants-panel').hidden=!isGarden;
    if(isGarden) {
      select('#mood-plants').replaceChildren(...plants.map(name=>{
        const item=button(labelOf(name),()=>{model.plant=name;render();});
        item.dataset.plant=name;
        const image=new Image();image.src=asset(name);image.alt='';item.prepend(image);
        return item;
      }));
      plotBox.replaceChildren(...plots.map(([x,y],index)=>{
        const item=button('',()=>{
          model.plants[index]=model.plants[index]===model.plant?null:model.plant;
          model.changed=true;render();
        });
        item.dataset.plot=index;
        item.style.left=x*100+'%';item.style.top=y*100+'%';
        return item;
      }));
    } else plotBox.replaceChildren();
    select('#mood-range-panel').hidden=!scene.slider;
    select('#mood-stop').hidden=key!=='anger';
    if(scene.slider) {
      select('#mood-range-label').textContent=scene.slider;
      select('#mood-places').replaceChildren(...scene.places.map(([text,value])=>button(text,()=>setValue(value))));
      setValue(model.value);
    } else render();
    outcome.hidden=true;note.value='';pointer=null;
    select('#mood-output-status').textContent='';
  }

  function changeFromPointer(event) {
    const rect=stage.getBoundingClientRect();
    const x=(event.clientX-rect.left)/rect.width,y=(event.clientY-rect.top)/rect.height;
    if(key==='missing') placeLight(x,y);
    if(key==='sad') setValue((x-.14)/.0072);
    if(key==='anger') setValue((x-.1)*125);
  }
  stage.addEventListener('pointerdown',event=>{
    if(key==='happy'||event.button!==0||!event.isPrimary) return;
    pointer=event.pointerId;stage.setPointerCapture(pointer);
    stage.focus({preventScroll:true});changeFromPointer(event);
  });
  stage.addEventListener('pointermove',event=>{if(event.pointerId===pointer) changeFromPointer(event);});
  ['pointerup','pointercancel','lostpointercapture'].forEach(event=>stage.addEventListener(event,()=>{pointer=null;}));
  stage.addEventListener('keydown',event=>{
    if(event.target!==stage||key==='happy') return;
    const offsets={ArrowLeft:[-.04,0],ArrowRight:[.04,0],ArrowUp:[0,-.05],ArrowDown:[0,.05]};
    const delta=offsets[event.key];
    if(!delta) return;
    if(key==='missing') placeLight(model.x+delta[0],model.y+delta[1]);
    else if(delta[0]) setValue(model.value+Math.sign(delta[0])*7);
    else return;
    event.preventDefault();event.stopPropagation();
  });
  range.oninput=()=>setValue(range.value);
  select('#mood-stop').onclick=()=>setValue(0);

  selectAll('[data-feeling]').forEach(item=>item.addEventListener('click',()=>{
    select('#mood-action').textContent=scenes[item.dataset.feeling].title;
  }));
  select('#mood-action').onclick=()=>{
    if(dialog.open) return;
    key=select('#feeling-card').dataset.tone;
    scene=scenes[key];
    dialog.dataset.tone=key;
    select('#mood-play-title').textContent=scene.title;
    select('#mood-play-intro').textContent=scene.intro;
    setup();
    dialog.showModal();
  };

  function artwork() {
    return {title:scene.title,mood:key,paper:scene.paper,paperStyle:'illustrated',strokes:[],
      stickers:composition().map(({mover,...entry})=>entry)};
  }
  finish.onclick=async()=>{
    if(!model.changed||model.saving) return;
    const session=model;
    const mood=key;
    const draft={...artwork(),id:session.record?.id||crypto.randomUUID()};
    const status=select('#mood-output-status');
    session.saving=true;
    finish.disabled=studio.disabled=journal.disabled=true;
    outcome.hidden=false;
    status.textContent='正在保存到成长手记…';
    outcome.scrollIntoView({block:'nearest'});
    try {
      session.record=await StudioStore.save(draft,session.record?.updated);
      document.dispatchEvent(new Event('storybook-library'));
      if(model!==session||!dialog.open) return;
      status.textContent='已记入这一天的成长手记。';
      journal.hidden=false;
      document.dispatchEvent(new CustomEvent('storybook-mood-finished',{detail:{mood}}));
    } catch {
      if(model===session) status.textContent='手记暂时保存失败，可以重试或保存为图片。';
    } finally {
      session.saving=false;
      if(model===session) {
        finish.disabled=!model.changed;
        studio.disabled=journal.disabled=false;
      }
    }
  };
  journal.onclick=()=>{
    if(!model.record) return;
    const {day}=model.record;
    dialog.close();
    location.hash='journal';
    document.dispatchEvent(new CustomEvent('storybook-journal-date',{detail:{day}}));
  };
  studio.onclick=()=>{
    const draft={...model.record,...artwork()};
    dialog.close();
    location.hash='studio';
    document.dispatchEvent(new CustomEvent('storybook-draw',{detail:{artwork:draft}}));
  };
  select('#mood-save').onclick=async()=>{
    const button=select('#mood-save');
    const status=select('#mood-output-status');
    button.disabled=true;
    const draft=artwork();
    const sentence=note.value.trim().replace(/\s+/g,' ');
    try {
      const art=await StudioArtwork.preview(draft,1080);
      const canvas=document.createElement('canvas');
      canvas.width=1080;canvas.height=sentence?825:746;
      const ctx=canvas.getContext('2d');
      ctx.fillStyle='#f7ead2';ctx.fillRect(0,0,canvas.width,canvas.height);
      ctx.drawImage(art,0,0);
      ctx.fillStyle='#283852';ctx.font='700 34px system-ui, "Microsoft YaHei", sans-serif';
      ctx.fillText(draft.title,34,708,1012);
      if(sentence) {
        ctx.font='32px system-ui, "Microsoft YaHei", sans-serif';
        ctx.fillText(sentence,34,768,1012);
      }
      const png=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
      if(!png) throw new Error('PNG export failed');
      downloadLocal(png,'童伴微光-心情画-'+draft.title+'.png');
      status.textContent='心情画已保存。';
    } catch {status.textContent='暂时无法保存图片，请再试一次。';}
    finally {button.disabled=false;}
  };
  select('#mood-close').onclick=()=>dialog.close();
  select('#mood-read').onclick=()=>{
    const {book,page}=scene;
    dialog.close();
    location.hash='read';
    openStory(book,page);
  };
})();
