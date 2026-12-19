// 观察页与手记共用一套控件，切换横竖屏时不重新挂载。
export function journalShell(html,compact=false){
  return '<div class="journal-shell '+(compact?'journal-compact':'jdesk')+'">'+html+'</div>';
}

export function journalHeading(title,kicker,intro){return '<div class="hero"><div><div class="kicker"><i></i> '+kicker+'</div><h1>'+title+'</h1><p>'+intro+'</p></div><div class="atlas" aria-hidden="true"><img src="assets/home-provincial-map.svg" alt=""><span>北<br>↑</span></div></div>'}
