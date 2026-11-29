'use strict';

(() => {
  const dialog=select('#growth-dialog');
  const note=select('#growth-note');
  const art=select('#growth-art');
  const checks=select('#growth-checks');
  const message=select('#growth-status');
  const options=select('#growth-options');
  const save=select('#growth-export');
  const share=select('#growth-share-native');
  const dateFormat=new Intl.DateTimeFormat('zh-CN',{year:'numeric',month:'long',day:'numeric'});
  let data, date, artworkPreview, serial=0, opening=false, exporting=false, sample=false;
  const limit=4;
  const fileShare=typeof navigator.canShare==='function'&&typeof navigator.share==='function'&&typeof File==='function'
    && navigator.canShare({files:[new File(['preview'],'成长小报.png',{type:'image/png'})]});
  share.hidden=!fileShare;

  const current=()=>({
    day:date,
    sample,
    note:note.value.trim().replace(/\s+/g,' '),
    work:data.works.find(item=>item.id===art.value),
    records:[...checks.querySelectorAll('input:checked')].map(input=>data.records[Number(input.value)]),
  });
  function render() {
    const report=current();
    const text=select('#growth-preview-note');
    const list=select('#growth-preview-readings');
    const figure=select('#growth-art-figure');
    const container=select('#growth-art-preview');
    text.textContent=report.note;
    text.hidden=!report.note;
    list.replaceChildren(...report.records.map(record=>{
      const item=document.createElement('li');
      item.textContent=record.caption;
      return item;
    }));
    list.hidden=!report.records.length;
    checks.querySelectorAll('input').forEach(input=>{input.disabled=!input.checked&&report.records.length>=limit;});
    const empty=!report.work&&!report.note&&!report.records.length;
    select('#growth-preview-empty').hidden=!empty;
    save.disabled=share.disabled=empty||exporting;
    figure.hidden=!report.work;
    if(artworkPreview===report.work?.id) return;
    const revision=++serial;
    artworkPreview=report.work?.id;
    container.replaceChildren();
    if(!report.work) return;
    select('#growth-art-title').textContent=report.work.title;
    const id=report.work.id;
    StudioArtwork.preview(report.work,540).then(canvas=>{
      if(artworkPreview!==id||revision!==serial||!dialog.open) return;
      const image=new Image();
      image.src=canvas.toDataURL('image/png');
      image.alt=report.work.title;
      container.replaceChildren(image);
    }).catch(()=>{message.textContent='暂时无法生成这幅画的预览。';});
  }
  note.addEventListener('input',render);
  art.addEventListener('change',render);
  checks.addEventListener('change',render);
  dialog.addEventListener('close',()=>{serial++;artworkPreview=undefined;});
  function openCard(day,details,exampleNote) {
    date=day;
    data=details;
    sample=Boolean(exampleNote);
    const label=sample?'周末的一天':dateFormat.format(new Date(date+'T12:00:00'));
    select('#growth-date-label').textContent=sample?'这是一张玩法示例，可以试着换一句话。':label+' · 只分享你选中的内容';
    select('#growth-preview-date').textContent=label;
    if(sample) select('#growth-preview-date').removeAttribute('datetime');
    else select('#growth-preview-date').dateTime=date;
    select('#growth-sample-badge').hidden=!sample;
    note.value=exampleNote||'';
    message.textContent='';
    art.replaceChildren(new Option('这次不放画',''),...data.works.map(work=>new Option((work.mood?'心情画 · ':'')+work.title,work.id)));
    art.value=data.works.find(work=>!work.mood)?.id||'';
    art.disabled=!data.works.length;
    checks.replaceChildren(...data.records.map((record,index)=>{
      const label=document.createElement('label');
      const input=document.createElement('input');
      input.type='checkbox';input.checked=index<limit;input.value=index;input.dataset.record=record.kind;
      label.append(input,record.caption);
      return label;
    }));
    options.hidden=!data.records.length;
    artworkPreview=undefined;
    select('#growth-art-preview').replaceChildren();
    dialog.showModal();
    render();
  }
  select('#growth-example').onclick=()=>{
    if(dialog.open||opening) return;
    openCard(StudioStore.localDay(),{
      works:[{...exampleArtwork(StudioExamples[0]),id:'growth-sample'}],
      records:[
        {kind:'days',caption:'读了《把晚安送过山》 · 2 页'},
        {kind:'steps',caption:'把一封灯光信画给远方的家人'},
      ],
    },'奶奶，山这头的窗亮了。你那边看得到星星吗？');
  };
  document.addEventListener('storybook-growth',async({detail})=>{
    if(dialog.open||opening) return;
    opening=true;
    try {
      const records=await StudioStore.month(detail.day,detail.day);
      const catalog=CustomJourney.combined(records.routes);
      openCard(detail.day,{works:records.works,records:[
        ...records.days.map(item=>({kind:'days',caption:'读了《'+stories[item.book].title+'》 · '+item.pages.length+' 页'})),
        ...records.steps.flatMap(item=>{
          const step=catalog[item.path]?.steps.find(step=>step.id===item.step);
          return step?[{kind:'steps',caption:step.done}]:[];
        }),
      ]});
    } catch {select('#journal-status').textContent='暂时无法读取这一天的成长记录。';}
    finally {opening=false;}
  });

  function wrap(ctx,text,width) {
    const lines=[];
    let line='';
    for(const char of text) {
      if(char==='\n') {if(line)lines.push(line);line='';continue;}
      if(line&&ctx.measureText(line+char).width>width){lines.push(line);line='';}
      line+=char;
    }
    if(line) lines.push(line);
    return lines;
  }
  function cover(ctx,image,x,y,w,h) {
    const sourceWidth=image.naturalWidth,sourceHeight=image.naturalHeight;
    const scale=Math.max(w/sourceWidth,h/sourceHeight);
    const visibleWidth=w/scale,visibleHeight=h/scale;
    ctx.drawImage(image,(sourceWidth-visibleWidth)/2,(sourceHeight-visibleHeight)/2,visibleWidth,visibleHeight,x,y,w,h);
  }
  async function makePoster(report) {
    const canvas=document.createElement('canvas');
    canvas.width=1080;canvas.height=1440;
    const c=canvas.getContext('2d');
    c.fillStyle='#faf2df';c.fillRect(0,0,1080,1440);
    const texture=new Image();
    texture.src=studioAsset('assets/paper-plain.webp');
    try {
      await texture.decode();
      c.save();c.globalAlpha=.44;cover(c,texture,0,305,1080,1135);c.restore();
    } catch {}
    const hero=select('.journal-hero img');
    try {await hero.decode();cover(c,hero,0,0,1080,310);} catch {}
    const shade=c.createLinearGradient(0,0,1080,0);
    shade.addColorStop(0,'#122039');
    shade.addColorStop(.52,'#122039e5');
    shade.addColorStop(1,'#14243843');
    c.fillStyle=shade;c.fillRect(0,0,1080,310);
    c.fillStyle='#f6d499';c.font='600 28px system-ui, "Microsoft YaHei", sans-serif';c.fillText('童伴微光',72,85);
    c.fillStyle='#fff3dd';c.font='700 88px Georgia, "Songti SC", SimSun, serif';c.fillText('成长小报',69,180);
    c.fillStyle='#f8e6c3';c.font='34px system-ui, "Microsoft YaHei", sans-serif';c.fillText(report.sample?'玩法示例 · 周末的一天':dateFormat.format(new Date(report.day+'T12:00:00')),73,248);
    let y=405;
    if(report.work) {
      const picture=await StudioArtwork.preview(report.work,936);
      c.save();
      c.beginPath();c.roundRect(72,348,936,562,18);c.clip();
      c.drawImage(picture,72,348,936,562);c.restore();
      c.fillStyle='#735638';c.font='600 30px system-ui, "Microsoft YaHei", sans-serif';
      c.fillText(report.work.title,72,953,936);
      y=1008;
    }
    if(report.note) {
      c.fillStyle='#26354a';
      c.font=(report.work?'37':'48')+'px system-ui, "Microsoft YaHei", sans-serif';
      const noteLines=wrap(c,report.note,936);
      const noteStep=report.work?43:59;
      noteLines.forEach(line=>{c.fillText(line,72,y);y+=noteStep;});
      y+=report.work?11:27;
    }
    if(report.records.length) {
      c.fillStyle='#79583c';c.font='700 27px system-ui, "Microsoft YaHei", sans-serif';c.fillText('这一天的小事',72,y);y+=40;
      c.font='26px system-ui, "Microsoft YaHei", sans-serif';
      for(const record of report.records) {
        c.fillStyle='#ba8e58';c.beginPath();c.arc(82,y-9,4,0,Math.PI*2);c.fill();
        c.fillStyle='#283854';c.fillText(record.caption,106,y,898);
        y+=36;
      }
    }
    c.strokeStyle='#e0ca9d';c.lineWidth=2;c.beginPath();c.moveTo(72,1390);c.lineTo(1008,1390);c.stroke();
    return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(new Error('无法生成图片')),'image/png'));
  }
  async function exportCard(mode) {
    if(exporting) return;
    const report=current();
    if(!report.note&&!report.work&&!report.records.length) return;
    exporting=true;
    save.disabled=share.disabled=true;
    message.textContent='';
    try {
      const png=await makePoster(report);
      const filename='童伴微光-成长小报-'+(report.sample?'示例':report.day)+'.png';
      if(mode==='share') await navigator.share({files:[new File([png],filename,{type:'image/png'})]});
      else {downloadLocal(png,filename);message.textContent='图片已保存，可以发给想念的家人。';}
    } catch(error) {
      if(error.name!=='AbortError') message.textContent=mode==='share'?'分享未完成。可以先保存小报图片。':'暂时无法生成小报图片。';
    } finally {exporting=false;if(dialog.open) render();}
  }
  save.onclick=()=>exportCard('save');
  share.onclick=()=>exportCard('share');
})();
