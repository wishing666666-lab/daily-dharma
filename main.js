const quote = document.querySelector('#quote');
const notice = document.querySelector('#notice');
const today = new Date();
const year = today.getFullYear();
const month = today.getMonth();
const day = today.getDate();
const weekday = '日一二三四五六'[today.getDay()];
document.querySelector('.date').textContent =
  `${year} 年 ${month + 1} 月 ${day} 日　星期${weekday}`;

// 用當地日曆日期計算天數，避免夏令時間影響。
let index = Date.UTC(year, month, day) / 86400000 % wisdom.length;

function showQuote() {
  quote.textContent = wisdom[index].replace('，', '，\n');
  notice.textContent = '';
}

showQuote();
document.querySelector('#next').onclick = () => {
  index = (index + 1) % wisdom.length;
  showQuote();
};

document.querySelector('#copy').onclick = async () => {
  const text = wisdom[index];
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    // 部分離線瀏覽器需要先選取文字才能複製。
    const selection = window.getSelection();
    selection.selectAllChildren(quote);
    if (!document.execCommand('copy')) {
      notice.textContent = '請長按法語或按 Ctrl+C 複製';
      return;
    }
    selection.removeAllRanges();
  }
  if (text === wisdom[index]) notice.textContent = '已複製法語';
};
