/* 墩头蓝织染工坊：作为独立子应用内嵌在 #workshop 路由里，
   保留它自己的工序导航、作品会话与全部素材；主站只负责入口、外壳与标题。
   摄像头权限通过 iframe 的 allow="camera" 透传，供手势织布/浸染使用。 */
export function workshopPage() {
  return '<section class="workshop-embed">'
    + '<iframe class="workshop-frame" src="./workshop/index.html" title="墩头蓝织染工坊" allow="camera"></iframe>'
    + '</section>';
}
