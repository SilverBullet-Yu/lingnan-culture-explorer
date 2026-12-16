// 只切换静态画面。题目、计分和解锁记录均为同一局的固定样例。
const scenes = [...document.querySelectorAll('.scene')];
const links = [...document.querySelectorAll('nav a')];
const names = ['chaoshan-guotiao', 'yuefu-xiajiao', 'hakka-niangdoufu'];
const lock = document.createElement('span');
lock.className = 'locked';
lock.setAttribute('aria-label', '未解锁');
lock.innerHTML = '<svg aria-hidden="true"><use href="#lock"/></svg>';

// 依照题库原顺序留出锁定菜位，不填入隐藏菜品的名称和图片。
document.querySelectorAll('.catalogue [data-count]').forEach((list, index) => {
  const dish = list.firstElementChild;
  const image = new Image();
  image.src = '../../public/assets/food/' + names[index] + '.jpg';
  image.alt = '';
  dish.prepend(image);
  for (let i = 1; i <= Number(list.dataset.count); i++) {
    list.append(i === Number(list.dataset.at) ? dish : lock.cloneNode(true));
  }
});

if (new URLSearchParams(location.search).has('art')) {
  document.body.classList.add('art');
  document.querySelector('nav').hidden = true;
}

function render() {
  const active = Math.max(0, links.findIndex(a => a.hash === location.hash));
  scenes.forEach((scene, i) => {
    scene.hidden = i !== active;
    if (i === active) links[i].setAttribute('aria-current', 'page');
    else links[i].removeAttribute('aria-current');
  });
  document.title = '岭南食桌 · ' + links[active].textContent + '效果图';
  window.scrollTo(0, 0);
}

window.addEventListener('hashchange', render);
window.addEventListener('keydown', event => {
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
  const i = scenes.findIndex(scene => !scene.hidden);
  const next = links[(i + (event.key === 'ArrowRight' ? 1 : -1) + links.length) % links.length];
  event.preventDefault();
  if (!document.body.classList.contains('art')) next.focus();
  location.hash = next.hash;
});
render();
