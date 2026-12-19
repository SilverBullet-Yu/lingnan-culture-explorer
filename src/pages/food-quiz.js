/* 美食合成猜菜：作为独立页面内嵌在 #food-quiz 路由里，
   保留它自己的全局样式、document 级监听与本机记录；主站只负责入口、外壳与标题。 */
import { visitBack } from '../visit.js';
import { esc } from '../store.js';

export function foodQuizPage() {
  const {hash,label} = visitBack();
  return '<section class="food-quiz-embed">'
    + '<iframe class="food-quiz-frame" data-return="' + esc(hash) + '" data-return-label="' + esc(label) + '" src="./food-quiz.html" title="岭南美食合成猜菜"></iframe>'
    + '</section>';
}
