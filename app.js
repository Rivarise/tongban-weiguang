'use strict';

const select = (selector) => document.querySelector(selector);
const selectAll = (selector) => [...document.querySelectorAll(selector)];
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const embeddedArt = null;
const embeddedNarration = null;
const feelings = {
  missing: ['☾', '今天，我想你了。', '想到一个人时，可以画一画今天发生的小事，等你想分享的时候再拿出来。'],
  happy: ['☀', '我今天好开心！', '想一想今天哪件小事让你笑了。愿意的话，挑一个人讲给他听。'],
  sad: ['☂', '今天，我有点难过。', '你可以安静坐一会儿。想让人陪时，也可以问身边信任的大人：「你能陪陪我吗？」'],
  anger: ['ϟ', '我现在有点生气。', '先把手里的东西放下来，给自己一点时间。等你准备好了，可以试着说说刚刚发生了什么。'],
};

const lessons = {
  letter: {
    title: '画一盏灯', meta: '4–6 岁 · 15 分钟 · 绘画表达',
    goal: '用颜色、形状或一句话表达想记住的事情，练习倾听别人的表达。',
    materials: '白纸、颜色笔、《把晚安送过山》。',
    steps: ['共读绘本，停在小禾拿起黄色蜡笔的一页，请孩子猜猜她准备画什么。', '请孩子画一扇窗或者一件想记住的小事。也可以只用颜色画心情。', '可以把画讲给家人听、自己收藏，也可以请身边的大人帮忙写下一句话。'],
    prompt: '「你想把这幅画留给谁？留给自己也可以。」',
    tip: '孩子可以安静画画或跳过分享。允许选择想念的人、动物、地方或玩具。',
    variants: '3–4 岁可选一张颜色纸贴进窗格，由成人帮忙记一句话。5–6 岁可以给一幅画配两句不同的讲述。',
  },
  wind: {
    title: '在家里找风', meta: '4–6 岁 · 15 分钟 · 自然观察',
    goal: '比较风吹来前后纸带的变化，用观察到的现象描述风。',
    materials: '薄纸条、硬纸板、《等风来的小风车》。',
    steps: ['先看一条静止的纸带，请孩子猜想什么能让它动起来。', '用硬纸板在纸带旁轻扇。试试在远处扇、近处扇，观察纸带怎么变。', '用「我看到……」讲一讲，再一起找找家里还有什么可能随风动。'],
    prompt: '「你从哪里发现风来过了？」',
    tip: '大人可以拿着硬纸板做一次，再和孩子轮流试。',
    variants: '3–4 岁用动作比一比纸条有没有动。5–6 岁可在改变距离前先猜，再说观察是否和猜想一致。',
  },
  bench: {
    title: '坐下来，接一句', meta: '4–6 岁 · 10 分钟 · 语言接龙',
    goal: '听清伙伴句子中的一个细节，借这个细节往下讲。',
    materials: '纸折小船或小船图片、《门口的小长凳》。',
    steps: ['读到小禾和阿栩一起讲故事时停下来，一个人先说：「小船遇到了一片大叶子。」', '轮流接一句，想不出时可以指一指图，请另一个人接。', '一起画下故事最后发生的事，再试着接一个不同的结尾。'],
    prompt: '「如果小船停下来，它会先遇见谁？」',
    tip: '可以用动作或画画接龙，允许孩子只听和观察。',
    variants: '3–4 岁可说一个物品或模仿声音。5–6 岁可尝试换角色再讲一次同一段故事。',
  },
  seed: {
    title: '今天冒出来了什么', meta: '4–6 岁 · 每天 5 分钟 · 连续观察',
    goal: '在同一位置重复观察，用图画记录看见的变化。',
    materials: '家里已有的盆栽幼苗、纸和笔、《种下一小片春天》。',
    steps: ['共读小芽出土的一页，请孩子指出最先注意到的地方。', '给盆栽选定一个观察位置，每天在同一个位置看一小会儿。', '连续记录三次，用「第一次……，后来……」比较其中两个发现。'],
    prompt: '「把图放在一起看，哪一个地方变了？哪里还一样？」',
    tip: '可以使用园内已有的盆栽。观察时请把植物留在原处。',
    variants: '3–4 岁用两种颜色画下最显眼的变化。5–6 岁可以给图加日期或画记号比较叶片数量。',
  },
  weather: {
    title: '我的心情天气', meta: '3–6 岁 · 12 分钟 · 情绪辨识',
    goal: '通过图案、动作和词语辨认人物心情，尝试表达自己的感受。',
    materials: '心情小驿站、纸和彩笔。',
    steps: ['先选一张网页心情卡，看图猜猜是什么意思。', '给故事人物选一张卡，指出故事中让自己这么想的一句话。', '邀请孩子画当前的天气，也可以为一个虚构人物画。'],
    prompt: '「如果这个人物希望有人陪一会儿，可以怎样开口？」',
    tip: '同一情境可以有多种感受。让孩子决定是否把作品给别人看。',
    variants: '3–4 岁从两张图里选。5–6 岁可以给同一角色画两种并存的心情。',
  },
  postcards: {
    title: '给明天的明信片', meta: '4–6 岁 · 10 分钟 · 一起读故事',
    goal: '从共同阅读中选一个细节，画给指定对象或留给明天的自己。',
    materials: '一张白纸或空白卡片、彩笔、《把晚安送过山》。',
    steps: ['和孩子重读一幕，分别挑出一个想记住的物件。', '在卡的正面画这个物件，在背面请孩子口述一句话，由成人代写也可以。', '把卡放到约好的地方。下次共读时，可以从这张卡接着讲。'],
    prompt: '「明天再看这张卡，你希望先想起什么？」',
    tip: '可以把卡画给爷爷奶奶、爸爸妈妈、朋友，也可以留给自己。由孩子决定存放和分享方式。',
    variants: '3–4 岁可以只画一个形状。5–6 岁可以画正反两面，配上发生时间或地点。',
  },
};

const reader = select('.reader');
const hero = select('.hero');
const heroArt = select('#hero-art');
const windowSpot = select('#window-spot');
const lightWindow = select('#light-window');
const readerTitle = select('#reader-title');
const postcardDialog = select('#postcard-dialog');
const lessonDialog = select('#lesson-dialog');
const projection = select('#projection');
const narration = select('#narration');
const narrationButton = select('#read-aloud');
const continuousButton = select('#continuous');
const audioStatus = select('#audio-status');
const storyCards = selectAll('[data-story]');
const bookmarkKey = '童伴微光.reading.v2';
let bookmarks = {};
try {
  const saved = JSON.parse(localStorage.getItem(bookmarkKey));
  if (saved && typeof saved === 'object') bookmarks = saved;
} catch { /* Reading remains available if the browser disables local storage. */ }
const state = { story: 'night', page: 0, flying: false, readerRevision: 0 };

function savedPage(id) {
  const page = bookmarks[id];
  return Number.isInteger(page) && page >= 0 && page < stories[id].pages.length ? page : 0;
}

function refreshShelf() {
  storyCards.forEach((card) => {
    const id = card.dataset.story;
    const caption = card.querySelector('[data-caption]');
    const page = savedPage(id);
    const pages = stories[id].pages.length;
    caption.textContent = page === 0 ? caption.dataset.caption : '读到第 ' + (page + 1) + ' / ' + pages + ' 页';
  });
}

function savePosition() {
  bookmarks[state.story] = state.page;
  try { localStorage.setItem(bookmarkKey, JSON.stringify(bookmarks)); }
  catch { /* The current session still remembers the page. */ }
  refreshShelf();
}

function resetNarration() {
  narration.pause();
  if (narration.hasAttribute('src')) {
    narration.removeAttribute('src');
    narration.load();
  }
  audioStatus.hidden = true;
}

function syncNarration() {
  const playing = !narration.paused && !narration.ended;
  narrationButton.setAttribute('aria-pressed', playing);
  narrationButton.textContent = playing ? '暂停朗读' : '朗读本页';
}

async function playNarration() {
  const revision = state.readerRevision;
  if (!narration.hasAttribute('src')) {
    const clip = state.story + '-' + String(state.page + 1).padStart(2, '0');
    narration.src = embeddedNarration?.[clip] ?? 'assets/' + clip + '.mp3';
  }
  audioStatus.hidden = true;
  try { await narration.play(); }
  catch {
    if (revision !== state.readerRevision || !narration.hasAttribute('src')) return;
    audioStatus.textContent = '暂时无法播放朗读。';
    audioStatus.hidden = false;
  }
  syncNarration();
}

function renderReader(animate) {
  document.dispatchEvent(new CustomEvent('storybook-page', { detail: { book: state.story, page: state.page } }));
  const story = stories[state.story];
  const page = story.pages[state.page];
  const art = select('#reader-image');
  const prev = select('#page-prev');
  const next = select('#page-next');
  const oldFocus = document.activeElement;
  const exercise = story.exercises[state.page];
  resetNarration();
  readerTitle.textContent = story.title;
  select('#reader-category').textContent = story.category;
  select('#chapter-name').textContent = story.chapters.findLast(([start]) => start <= state.page)[1];
  select('#page-title').textContent = page.title;
  select('#page-text').textContent = page.text;
  art.src = embeddedArt?.[page.image] ?? page.image;
  art.alt = page.alt;
  select('#page-count').textContent = (state.page + 1) + ' / ' + story.pages.length;
  prev.disabled = state.page === 0;
  next.disabled = state.page === story.pages.length - 1;
  select('#page-meter').style.width = ((state.page + 1) / story.pages.length * 100) + '%';
  select('#practice').hidden = !exercise;
  if (exercise) select('#practice').textContent = exercise.label;
  select('#story-lesson').hidden = !next.disabled;
  select('#story-draw').hidden = !next.disabled;
  select('#reader-actions').hidden = !exercise && !next.disabled;
  select('#postcard').hidden = state.story !== 'night' || !next.disabled;
  if (oldFocus === next && next.disabled) prev.focus({ preventScroll: true });
  if (oldFocus === prev && prev.disabled) next.focus({ preventScroll: true });
  if (animate && !reduceMotion.matches) {
    reader.classList.remove('page-turn');
    void reader.offsetWidth;
    reader.classList.add('page-turn');
  }
}

function selectStory(id, animate, resume = false, page) {
  state.story = id;
  state.page = page ?? (resume ? savedPage(id) : 0);
  state.readerRevision += 1;
  renderReader(animate);
}

function revealReader() {
  select('#read').scrollIntoView({ behavior: reduceMotion.matches ? 'instant' : 'smooth' });
  readerTitle.focus({ preventScroll: true });
}

function openStory(id,page) {
  const leavingRoom = document.body.classList.contains('in-room');
  selectStory(id, true, true,page);
  if(page!==undefined) savePosition();
  if (leavingRoom) location.hash = 'read';
  else revealReader();
}

function goToPage(next, play = false) {
  if (next < 0 || next >= stories[state.story].pages.length) return;
  state.page = next;
  state.readerRevision += 1;
  renderReader(true);
  savePosition();
  if (play) void playNarration();
}

function flipPage(step) {
  const keepNarrating = continuousButton.getAttribute('aria-pressed') === 'true' && !narration.paused;
  goToPage(state.page + step, keepNarrating);
}

function unfoldReader(revision) {
  if (revision !== state.readerRevision) return;
  reader.classList.remove('arrival', 'page-turn');
  const observer = new IntersectionObserver(([entry]) => {
    if (entry.intersectionRatio < .42) return;
    observer.disconnect();
    if (revision === state.readerRevision) reader.classList.add('arrival');
  }, { threshold: .42 });
  observer.observe(reader);
  setTimeout(() => observer.disconnect(), 2200);
  revealReader();
}

function scenePoint(x, y) {
  const width = hero.clientWidth;
  const height = hero.clientHeight;
  const scale = Math.max(width / heroArt.naturalWidth, height / heroArt.naturalHeight);
  const artWidth = heroArt.naturalWidth * scale;
  const artHeight = heroArt.naturalHeight * scale;
  const position = Number(getComputedStyle(hero).getPropertyValue('--art-position'));
  return [x * artWidth + (width - artWidth) * position, y * artHeight + (height - artHeight) * .5];
}

function placeWindow() {
  if (!heroArt.naturalWidth) return;
  const [left, top] = scenePoint(.783, .636);
  windowSpot.style.left = left + 'px';
  windowSpot.style.top = top + 'px';
  windowSpot.classList.toggle('ready', left > 28 && left < hero.clientWidth - 28);
}

function flyLight() {
  if (state.flying) return;
  state.flying = true;
  lightWindow.setAttribute('aria-pressed', 'true');
  selectStory('night', false);
  const revision = state.readerRevision;
  if (reduceMotion.matches || !heroArt.naturalWidth) {
    state.flying = false;
    revealReader();
    return;
  }
  const canvas = select('#flight');
  const width = hero.clientWidth;
  const height = hero.clientHeight;
  const scale = Math.min(devicePixelRatio || 1, 2);
  canvas.width = width * scale;
  canvas.height = height * scale;
  const ctx = canvas.getContext('2d');
  ctx.scale(scale, scale);
  const [fromX, fromY] = scenePoint(.783, .636);
  const pointA = [Math.max(25, Math.min(width - 25, fromX)), fromY];
  const pointB = [width * .53, height * .12];
  const pointC = [width * .62, height * .39];
  const location = (t) => [
    (1 - t) ** 2 * pointA[0] + 2 * t * (1 - t) * pointB[0] + t ** 2 * pointC[0],
    (1 - t) ** 2 * pointA[1] + 2 * t * (1 - t) * pointB[1] + t ** 2 * pointC[1],
  ];
  const startTime = performance.now();
  let opened = false;

  function frame(time) {
    const elapsed = time - startTime;
    const progress = Math.min(1, elapsed / 720);
    const fade = Math.max(0, 1 - Math.max(0, elapsed - 770) / 320);
    ctx.clearRect(0, 0, width, height);
    ctx.lineCap = 'round';
    ctx.lineWidth = 2;
    ctx.shadowBlur = 16;
    ctx.shadowColor = '#ffbd63';
    for (let step = 1; step <= 24; step++) {
      const prior = Math.max(0, progress - (25 - step) * .018);
      const latest = Math.max(0, progress - (24 - step) * .018);
      ctx.strokeStyle = 'rgba(255,210,125,' + (fade * step / 24) + ')';
      ctx.beginPath();
      ctx.moveTo(...location(prior));
      ctx.lineTo(...location(latest));
      ctx.stroke();
    }
    const [x, y] = location(progress);
    const glow = ctx.createRadialGradient(x, y, 1, x, y, progress === 1 ? 40 : 19);
    glow.addColorStop(0, 'rgba(255,245,207,' + fade + ')');
    glow.addColorStop(.3, 'rgba(255,194,103,' + fade * .6 + ')');
    glow.addColorStop(1, 'rgba(255,184,85,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - 44, y - 44, 88, 88);
    if (!opened && elapsed > 770) {
      opened = true;
      unfoldReader(revision);
    }
    if (fade > 0) requestAnimationFrame(frame);
    else {
      ctx.clearRect(0, 0, width, height);
      state.flying = false;
    }
  }
  requestAnimationFrame(frame);
}

heroArt.addEventListener('load', placeWindow);
new ResizeObserver(placeWindow).observe(hero);
placeWindow();
lightWindow.addEventListener('click', flyLight);
windowSpot.addEventListener('click', flyLight);
select('#page-prev').addEventListener('click', () => flipPage(-1));
select('#page-next').addEventListener('click', () => flipPage(1));
selectAll('[data-story]').forEach((button) => {
  button.addEventListener('click', () => openStory(button.dataset.story));
});
selectAll('[data-filter]').forEach((button) => {
  button.addEventListener('click', () => {
    const category = button.dataset.filter;
    selectAll('[data-filter]').forEach((filter) => filter.setAttribute('aria-pressed', filter === button));
    selectAll('[data-story]').forEach((card) => {
      card.hidden = category !== '全部' && card.dataset.category !== category;
    });
  });
});

function syncProjection() {
  const active = document.fullscreenElement === reader || reader.classList.contains('projection-fallback');
  projection.setAttribute('aria-pressed', active);
  projection.textContent = active ? '退出投屏' : '投屏阅读';
}

projection.addEventListener('click', async () => {
  if (reader.classList.contains('projection-fallback')) reader.classList.remove('projection-fallback');
  else if (document.fullscreenElement === reader) await document.exitFullscreen();
  else {
    try { await reader.requestFullscreen(); }
    catch { reader.classList.add('projection-fallback'); }
  }
  syncProjection();
});
document.addEventListener('fullscreenchange', syncProjection);
document.addEventListener('keydown', (event) => {
  if (document.querySelector('dialog[open]')) return;
  if (event.key === 'Escape' && reader.classList.contains('projection-fallback')) {
    reader.classList.remove('projection-fallback');
    syncProjection();
  }
  if (!reader.contains(document.activeElement)) return;
  const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
  if (!step) return;
  event.preventDefault();
  flipPage(step);
});

selectAll('[data-feeling]').forEach((button) => {
  button.addEventListener('click', () => {
    const key = button.dataset.feeling;
    const [icon, title, text] = feelings[key];
    selectAll('[data-feeling]').forEach((item) => item.setAttribute('aria-pressed', item === button));
    select('#feeling-card').dataset.tone = key;
    select('#feeling-symbol').textContent = icon;
    select('#feeling-title').textContent = title;
    select('#feeling-text').textContent = text;
  });
});

function addText(parent, tag, text) {
  const element = document.createElement(tag);
  element.textContent = text;
  parent.append(element);
  return element;
}

const contentsDialog = select('#contents-dialog');
select('#contents').addEventListener('click', () => {
  const story = stories[state.story];
  const root = select('#contents-body');
  root.replaceChildren();
  select('#contents-title').textContent = story.title + ' · 目录';
  story.chapters.forEach(([start, name], chapter) => {
    const section = addText(root, 'section', '');
    section.className = 'contents-group';
    addText(section, 'h3', name);
    const list = addText(section, 'ul', '');
    const end = story.chapters[chapter + 1]?.[0] ?? story.pages.length;
    story.pages.slice(start, end).forEach((page, offset) => {
      const index = start + offset;
      const row = addText(list, 'li', '');
      const button = addText(row, 'button', '');
      button.type = 'button';
      button.dataset.gotoPage = index;
      if (index === state.page) button.setAttribute('aria-current', 'page');
      addText(button, 'span', String(index + 1).padStart(2, '0')).className = 'contents-num';
      button.append(document.createTextNode(page.title));
      const extra = story.exercises[index];
      if (extra) button.append(document.createTextNode(' · 共读互动'));
      button.addEventListener('click', () => {
        contentsDialog.close();
        goToPage(index);
        readerTitle.focus({ preventScroll: true });
      });
    });
  });
  contentsDialog.showModal();
  root.querySelector('[aria-current="page"]').focus({ preventScroll: true });
});

const practiceDialog = select('#practice-dialog');
select('#practice').addEventListener('click', () => {
  const exercise = stories[state.story].exercises[state.page];
  const choices = select('#practice-choices');
  const feedback = select('#practice-feedback');
  choices.replaceChildren();
  feedback.hidden = true;
  feedback.textContent = '';
  select('#practice-title').textContent = exercise.label;
  select('#practice-question').textContent = exercise.question;
  exercise.choices.forEach(([label, response], index) => {
    const button = addText(choices, 'button', label);
    button.type = 'button';
    button.className = 'reader-chip';
    button.dataset.choice = index;
    button.setAttribute('aria-pressed', false);
    button.addEventListener('click', () => {
      choices.querySelectorAll('button').forEach((item) => item.setAttribute('aria-pressed', item === button));
      feedback.hidden = false;
      feedback.textContent = response;
    });
  });
  practiceDialog.showModal();
});

function showLesson(id) {
  const lesson = lessons[id];
  select('#lesson-title').textContent = lesson.title;
  select('#lesson-meta').textContent = lesson.meta;
  const body = select('#lesson-body');
  body.replaceChildren();
  addText(body, 'h3', '活动目标');
  addText(body, 'p', lesson.goal);
  addText(body, 'h3', '准备材料');
  addText(body, 'p', lesson.materials);
  addText(body, 'h3', '活动步骤');
  const steps = addText(body, 'ol', '');
  lesson.steps.forEach((step) => addText(steps, 'li', step));
  addText(body, 'h3', '可以这样问');
  addText(body, 'p', lesson.prompt);
  addText(body, 'h3', '年龄调整');
  addText(body, 'p', lesson.variants);
  addText(body, 'h3', '带领提示');
  addText(body, 'p', lesson.tip);
  lessonDialog.showModal();
}

selectAll('[data-lesson]').forEach((button) => {
  button.addEventListener('click', () => showLesson(button.dataset.lesson));
});
select('#story-lesson').addEventListener('click', () => showLesson(stories[state.story].lesson));
select('#print-lesson').addEventListener('click', () => window.print());

['play', 'pause', 'ended', 'emptied'].forEach((event) => narration.addEventListener(event, syncNarration));
narration.addEventListener('ended', () => {
  if (continuousButton.getAttribute('aria-pressed') === 'true') goToPage(state.page + 1, true);
});
narrationButton.addEventListener('click', () => {
  if (narration.paused || narration.ended) void playNarration();
  else narration.pause();
});
continuousButton.addEventListener('click', () => {
  const enabled = continuousButton.getAttribute('aria-pressed') !== 'true';
  continuousButton.setAttribute('aria-pressed', enabled);
  if (enabled && narration.paused) void playNarration();
});

const postcardMessage = select('#postcard-message');
const postcardStatus = select('#postcard-status');
const getMessage = () => postcardMessage.value.trim() || postcardMessage.placeholder;

select('#postcard').addEventListener('click', async () => {
  if (document.fullscreenElement === reader) await document.exitFullscreen();
  if (reader.classList.contains('projection-fallback')) {
    reader.classList.remove('projection-fallback');
    syncProjection();
  }
  postcardStatus.textContent = '';
  postcardDialog.showModal();
});
postcardMessage.addEventListener('input', () => {
  select('#postcard-preview-text').textContent = getMessage();
  postcardStatus.textContent = '';
});
selectAll('[data-close]').forEach((button) => {
  button.addEventListener('click', () => button.closest('dialog').close());
});

function splitLines(ctx, message, maxWidth) {
  const lines = [];
  let pending = '';
  for (const character of message) {
    if (pending && ctx.measureText(pending + character).width > maxWidth) {
      lines.push(pending);
      pending = '';
    }
    pending += character;
  }
  if (pending) lines.push(pending);
  return lines;
}

select('#download-postcard').addEventListener('click', async () => {
  const canvas = document.createElement('canvas');
  canvas.width = 1400;
  canvas.height = 840;
  const ctx = canvas.getContext('2d');
  const img = select('.postcard-preview img');
  try {
    await img.decode();
    const zoom = Math.max(canvas.width / img.width, canvas.height / img.height);
    const width = img.width * zoom;
    const height = img.height * zoom;
    ctx.drawImage(img, (canvas.width - width) / 2, (canvas.height - height) / 2, width, height);
    const shade = ctx.createLinearGradient(0, 410, 0, canvas.height);
    shade.addColorStop(0, 'transparent');
    shade.addColorStop(1, '#0b1931f4');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 410, canvas.width, 430);
    ctx.font = 'bold 59px "Songti SC", SimSun, serif';
    ctx.fillStyle = '#fff7e7';
    const lines = splitLines(ctx, getMessage(), 1230);
    lines.forEach((line, index) => ctx.fillText(line, 74, 702 - (lines.length - 1 - index) * 72));
    ctx.font = '28px "Microsoft YaHei", sans-serif';
    ctx.fillStyle = '#f8d89b';
    ctx.fillText('童伴微光', 76, 768);
    const png = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
    if (!png) throw new Error('PNG export failed');
    const url = URL.createObjectURL(png);
    const a = document.createElement('a');
    a.href = url;
    a.download = '童伴微光-晚安明信片.png';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 3000);
    postcardStatus.textContent = '已生成明信片。';
  } catch {
    postcardStatus.textContent = '暂时无法保存，仍可截取上方的明信片。';
  }
});

const ambience = select('#ambience');
const ambienceLabel = select('#ambience-label');
let audio;
let master;
let timer;
function playChimes() {
  const notes = [[261.63, 0], [392, .8], [329.63, 1.7], [440, 3.15], [392, 4.4]];
  const time = audio.currentTime + .04;
  notes.forEach(([frequency, offset]) => {
    const note = audio.createOscillator();
    const envelope = audio.createGain();
    const start = time + offset;
    note.type = 'sine';
    note.frequency.value = frequency;
    envelope.gain.setValueAtTime(.0001, start);
    envelope.gain.exponentialRampToValueAtTime(.16, start + .08);
    envelope.gain.exponentialRampToValueAtTime(.0001, start + 2.35);
    note.connect(envelope).connect(master);
    note.start(start);
    note.stop(start + 2.4);
  });
}
ambience.addEventListener('click', async () => {
  ambience.disabled = true;
  try {
    if (timer) {
      clearInterval(timer);
      timer = undefined;
      master.gain.setTargetAtTime(0, audio.currentTime, .035);
      ambience.setAttribute('aria-pressed', false);
      ambienceLabel.textContent = '开启音景';
      return;
    }
    if (!audio) {
      audio = new AudioContext();
      master = audio.createGain();
      master.connect(audio.destination);
    }
    await audio.resume();
    master.gain.setTargetAtTime(.35, audio.currentTime, .06);
    playChimes();
    timer = setInterval(playChimes, 8100);
    ambience.setAttribute('aria-pressed', true);
    ambienceLabel.textContent = '关闭音景';
  } catch {
    ambienceLabel.textContent = '音景不可用';
  } finally { ambience.disabled = false; }
});

refreshShelf();

