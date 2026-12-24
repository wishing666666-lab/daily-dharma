const quote = document.querySelector('#quote');
const notice = document.querySelector('#notice');
const byId = id => document.getElementById(id);
const topic = byId('topic');
const query = byId('query');
const size = byId('size');
let wisdom = [];
let matches = [];
let index = 0;

function attribution(row) {
  return [row.author, row.book, row.source].filter(Boolean).join(' · ');
}

function showQuote() {
  const row = matches[index];
  notice.textContent = '';
  quote.classList.toggle("long", (row?.text.length || 0) > 40);
  quote.textContent = row ? row.text.replace('，', '，\n') : '找不到法語，請換個關鍵字或主題';
  byId('source').textContent = row ? attribution(row) : '';
  byId('tags').textContent = row ? [...row.tags, row.kind].filter(Boolean).join('　') : '';
  byId('results').textContent = (topic.value || query.value) && row
    ? '第 ' + (index + 1) + ' 則 ／ 共 ' + matches.length + ' 則' : '';
  for (const id of ['copy', 'card', 'random', 'next']) byId(id).disabled = !row;
}

function filter() {
  const keyword = query.value.trim().toLowerCase();
  matches = wisdom.filter(row =>
    (!topic.value || row.tags.includes(topic.value)) &&
    [row.text, attribution(row), ...row.tags, row.kind].join(' ').toLowerCase().includes(keyword)
  );
  index = 0;
  showQuote();
}

function reset() {
  const today = new Date();
  const year = today.getFullYear();
  const month = today.getMonth();
  const day = today.getDate();
  const weekday = '日一二三四五六'[today.getDay()];
  document.querySelector('.date').textContent =
    `${year} 年 ${month + 1} 月 ${day} 日　星期${weekday}`;
  
  // 用當地日曆日期計算天數，避免夏令時間影響。
  topic.value = query.value = '';
  matches = wisdom;
  index = wisdom.length ? Date.UTC(year, month, day) / 86400000 % wisdom.length : 0;
  showQuote();
}

topic.onchange = query.oninput = filter;
byId('today').onclick = reset;
byId('next').onclick = () => {
  index = (index + 1) % matches.length;
  showQuote();
};
byId('random').onclick = () => {
  if (matches.length > 1) {
    index = (index + 1 + Math.floor(Math.random() * (matches.length - 1))) % matches.length;
  }
  showQuote();
};
size.onchange = () => {
  quote.classList.remove('normal', 'small', 'large');
  quote.classList.add(size.value);
  try { localStorage.setItem('dharma-size', size.value); } catch {}
};
try { size.value = localStorage.getItem('dharma-size') || 'normal'; } catch {}
size.onchange();
byId('copy').onclick = async () => {
  const row = matches[index];
  try {
    await navigator.clipboard.writeText(row.text);
  } catch {
    const selection = window.getSelection();
    selection.selectAllChildren(quote);
    if (!document.execCommand('copy')) {
      notice.textContent = '請長按法語或按 Ctrl+C 複製';
      return;
    }
    selection.removeAllRanges();
  }
  if (row === matches[index]) notice.textContent = '已複製法語';
};

topic.add(new Option('全部主題', ''));
if (typeof publicWisdom !== 'undefined' && Array.isArray(publicWisdom) &&
    publicWisdom.every(row => typeof row.text === 'string' && Array.isArray(row.tags))) {
  wisdom = publicWisdom;
  for (const tag of new Set(wisdom.flatMap(row => row.tags))) topic.add(new Option(tag, tag));
  reset();
} else {
  showQuote();
  quote.textContent = '無法載入法語，請稍後重新整理';
}

const canvas = document.querySelector('canvas');
const ctx = canvas.getContext('2d');
const theme = byId('theme');
const ratio = byId('ratio');
const save = byId('save');
let revision = 0;

function wrap(text, pixels) {
  ctx.font = '600 ' + pixels + 'px Wisdom, Interface, Traditional, "Songti TC", serif';
  const lines = [];
  for (const paragraph of text.split('\n')) {
    let line = '';
    for (const char of paragraph) {
      if (line && ctx.measureText(line + char).width > canvas.width * .77 && !'，。？！、；」'.includes(char)) {
        lines.push(line);
        line = '';
      }
      line += char;
    }
    if (line) lines.push(line);
  }
  return lines;
}

function paintCard(image, row) {
  const [width, height] = [[1080,1080], [1080,1920], [1920,1080]][ratio.selectedIndex];
  canvas.width = width;
  canvas.height = height;
  const side = Math.max(width, height);
  ctx.drawImage(image, (width - side) / 2, height - side, side, side);
  const center = height * .41;
  const wash = ctx.createLinearGradient(0, 0, 0, height);
  wash.addColorStop(0, '#fffaf000');
  wash.addColorStop(.18, '#fffaf0bd');
  wash.addColorStop(.54, '#fffaf0dc');
  wash.addColorStop(.82, '#fffaf000');
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, width, height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let font = width > height ? 92 : 80; font >= 16; font -= 2) {
    const lines = wrap(row.text.replace('，','，\n'), font);
    const small = Math.round(font * .55);
    const credits = wrap(attribution(row), small);
    const block = lines.length * font * 1.6 + credits.length * small * 1.6;
    if (block > height * .54) continue;
    let y = center - block / 2;
    for (const [group, size, color] of [[lines, font, '#223e35'], [credits, small, '#71462b']]) {
      ctx.font = '600 ' + size + 'px Wisdom, Interface, Traditional, "Songti TC", serif';
      ctx.fillStyle = color;
      for (const line of group) {
        ctx.fillText(line, width / 2, y + size * .8, width * .9);
        y += size * 1.6;
      }
    }
    return;
  }
  throw new Error('文字太長，請改選直式或縮短法語與出處');
}

async function preview() {
  const current = ++revision;
  save.disabled = true;
  byId('error').textContent = '';
  const image = new Image();
  image.src = 'scene' + theme.selectedIndex + '.webp';
  try {
    // The visible quote and attribution use the same font stack as the canvas.
    // Wait for their layout without fetching unused fallback fonts.
    await image.decode();
    await document.fonts.ready;
    if (current !== revision) return;
    paintCard(image, matches[index]);
    save.disabled = false;
  } catch (error) {
    if (current === revision) byId('error').textContent = error.message;
  }
}
theme.onchange = ratio.onchange = preview;
byId('card').onclick = () => {
  document.querySelector('dialog').showModal();
  preview();
};
save.onclick = () => {
  const link = document.createElement('a');
  link.download = '每日法語-' + canvas.width + 'x' + canvas.height + '.png';
  link.href = canvas.toDataURL('image/png');
  link.click();
};
