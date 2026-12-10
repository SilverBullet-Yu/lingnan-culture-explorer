/* 美食合成猜菜：作为独立页面内嵌在 #food-quiz 路由里，
   保留它自己的全局样式、document 级监听与本机记录；主站只负责入口、外壳与标题。 */
export function foodQuizPage() {
  return '<section class="food-quiz-embed">'
    + '<iframe class="food-quiz-frame" src="./food-quiz.html" title="岭南美食合成猜菜"></iframe>'
    + '</section>';
}
