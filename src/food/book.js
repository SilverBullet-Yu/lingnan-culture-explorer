import { esc } from '../store.js';
import { RECIPES, RECIPE_MAP, REGIONS } from './data/recipes.js';
import { DISH_INFO } from './data/encyclopedia.js';
import './book.css';

function plate(dish) {
  return `<button type="button" data-dish="${esc(dish.id)}">
    <img loading="lazy" src="${esc(dish.image)}" alt="">
    <span><small>${esc(dish.region)}</small>${esc(dish.name)}</span>
  </button>`;
}

function entry(dish) {
  const { origin, method, taste, videos } = DISH_INFO[dish.id];
  const notes = [['来历', origin], ['做法', method], ['风味', taste]];
  return `<div class="dish-spread">
    <figure>
      <img src="${esc(dish.image)}" alt="${esc(dish.name)}">
      <figcaption>食桌选料　${dish.ingredients.map(esc).join(' · ')}</figcaption>
    </figure>
    <div class="dish-notes">
      <small>${esc(dish.region)}风味</small>
      <h3 tabindex="-1">${esc(dish.name)}</h3>
      <dl>${notes.map(([title, text]) => `<dt>${title}</dt><dd>${esc(text)}</dd>`).join('')}</dl>
      <div class="dish-films">
        <strong>视频选读</strong>　<small>在新标签页打开哔哩哔哩</small>
        ${videos.map(video => `<a href="https://www.bilibili.com/video/${esc(video.id)}" target="_blank" rel="noopener noreferrer">${esc(video.label)}　↗</a>`).join('')}
      </div>
    </div>
  </div>`;
}

// 百科只查阅食谱，独立于游戏的图鉴解锁和学习记录。
export function openFoodBook(root) {
  const existing = root.querySelector('dialog.food-book');
  if (existing) {
    existing.showModal();
    return;
  }
  const book = document.createElement('dialog');
  book.className = 'food-book';
  book.setAttribute('aria-labelledby', 'food-book-title');
  book.innerHTML = `
    <div class="food-book-top">
      <h2 id="food-book-title">岭南美食百科</h2>
      <button type="button" class="regions-paper-button" data-close>收起</button>
    </div>
    <div class="dish-tabs" role="group" aria-label="菜系"></div>
    <div class="dish-list"></div>
    <div class="dish-detail" hidden></div>`;
  const tabs = book.querySelector('.dish-tabs');
  tabs.innerHTML = ['', ...REGIONS.map(r => r.id)].map(id =>
    `<button type="button" data-region="${esc(id)}" aria-pressed="${!id}">${esc(id || '全部')}</button>`
  ).join('') + '<span role="status"></span>';
  const list = book.querySelector('.dish-list');
  const detail = book.querySelector('.dish-detail');
  let selected;
  function filter(region) {
    const dishes = RECIPES.filter(dish => !region || dish.region === region);
    tabs.querySelectorAll('button').forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset.region === region));
    });
    tabs.querySelector('[role=status]').textContent = dishes.length + ' 道';
    list.innerHTML = dishes.map(plate).join('');
    list.scrollTop = 0;
  }
  function returnToList() {
    detail.hidden = true;
    list.hidden = tabs.hidden = false;
    selected.focus({ preventScroll: true });
  }
  tabs.onclick = event => {
    const button = event.target.closest('[data-region]');
    if (button) filter(button.dataset.region);
  };
  list.onclick = event => {
    const button = event.target.closest('[data-dish]');
    if (!button) return;
    selected = button;
    detail.innerHTML = `<button type="button" class="regions-paper-button">← 返回菜目</button>` + entry(RECIPE_MAP[button.dataset.dish]);
    detail.querySelector('button').onclick = returnToList;
    list.hidden = tabs.hidden = true;
    detail.hidden = false;
    detail.scrollTop = 0;
    detail.querySelector('h3').focus({ preventScroll: true });
  };
  book.querySelector('[data-close]').onclick = () => book.close();
  book.oncancel = event => {
    if (detail.hidden) return;
    event.preventDefault();
    returnToList();
  };
  filter('');
  root.append(book);
  book.showModal();
}
