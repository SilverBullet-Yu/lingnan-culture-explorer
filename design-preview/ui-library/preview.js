import '../../ui/components.css';
import { action, choiceGroup, disclosure, feedback, folio, noteField, photo, progress } from '../../ui/components.js';

const get = id => document.getElementById(id);
get('examples').append(
  action({ label: '查看观察样例', href: '#observation' }),
  action({ label: '返回样例索引', href: '#usage', variant: 'secondary' }),
  action({ label: '查看状态规则', href: '#feedback', variant: 'text' }),
  action({ label: '等待解锁', disabled: true }),
);

const stops = [
  { id: 'gz', mark: '01', title: '广州 · 骑楼', description: '从柱廊寻找遮雨证据', image: '../../assets/gz-arcade.png', alt: '广州骑楼廊下示意图', caption: '广州骑楼廊下示意图 · 项目既有素材，仅供内部演示', question: '连续柱廊怎样支持雨天通行？' },
  { id: 'cz', mark: '02', title: '潮汕 · 普宁', description: '找一找动作配合的线索', image: '../../yingge/assets/pn-yingge-performance.png', alt: '普宁英歌表演现场', caption: '普宁英歌表演 · 仅供内部演示，公开授权待确认', question: '画面中哪些细节能用来讨论队员配合？' },
];
const outcome = feedback({ label: '当前观察样例' });
outcome.classList.add('sheet-outcome');
const paper = get('paper');
function updateFolio(stop) {
  const sheet = folio({ title: stop.title, kicker: '现场观察 / ' + stop.mark, meta: '课堂样例' });
  sheet.append(photo({ src: stop.image, alt: stop.alt, caption: stop.caption }));
  const question = document.createElement('p');
  question.textContent = '观察问题：' + stop.question;
  sheet.append(question);
  if (paper.firstElementChild) paper.firstElementChild.replaceWith(sheet);
  else paper.append(sheet);
}
updateFolio(stops[0]);
paper.append(outcome);
get('choices').append(choiceGroup({
  label: '观察地点样例', items: stops, controls: 'paper',
  onChange(id) {
    const stop = stops.find(item => item.id === id);
    updateFolio(stop);
    outcome.textContent = '已选：' + stop.title;
  },
}));

get('feedbacks').append(
  feedback({ title: '说明 · 未开始', message: '先查看照片，再提交观察。' }),
  feedback({ tone: 'success', title: '成功 · 找到证据', message: '接下来用一句话解释它怎样影响通行。' }),
  feedback({ tone: 'warning', title: '待修正 · 证据不足', message: '先指出图里哪处能遮雨，再试一次。' }),
  feedback({ tone: 'error', title: '失败 · 笔记未保存', message: '保留输入内容，确认本机存储后再试。' }),
);
get('progress-sample').prepend(progress({ label: '观察步骤', value: 1, max: 3 }));

const hint = disclosure({ label: '查看观察线索' });
const hintText = document.createElement('p');
hintText.textContent = '从照片中找具体位置，不用从景点名称猜答案。';
hint.content.append(hintText, action({ label: '查看规则示例', href: '#feedback', variant: 'text' }));
const note = noteField({ label: '观察笔记', placeholder: '记下你看见的一处证据。' });
const notice = feedback({ label: '笔记反馈' });
const tryNote = action({ label: '预览笔记反馈', variant: 'secondary' });
tryNote.addEventListener('click', () => {
  notice.dataset.tone = note.input.value.trim() ? 'info' : 'warning';
  notice.textContent = note.input.value.trim() ? '这是演示，不保存笔记。草稿仍在输入框。' : '先写下一处证据；预览不保存笔记。';
});
get('note-sample').append(hint.node, note.node, tryNote, notice);
