/* 美食厨房独立入口：不加载文化地图、三维场景或种子数据接口，便于直接分享。 */
import '../../styles/styles.css';
import './style.css';
import { foodPage, mountFood } from './page.js';

const app = document.getElementById('app');
app.innerHTML = foodPage();
app.setAttribute('aria-busy', 'false');
const root = app.querySelector('.food-game');
mountFood(root);

root.addEventListener('click', event => {
  const link = event.target.closest('a[href^="#"]');
  if (!link) return;
  const hash = link.getAttribute('href');
  if (hash !== '#home' && hash !== '#topics/food') return;
  event.preventDefault();
  window.location.assign(`index.html${hash}`);
});
