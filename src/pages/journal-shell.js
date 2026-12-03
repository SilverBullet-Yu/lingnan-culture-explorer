import { directoryItems, directoryPanel } from './directory.js';
export function journalShell(html,compact=false){return '<div class="journal-shell '+(compact?'journal-compact':'jdesk')+'">'+html+'<footer class="jfoot"><span>岭南游纪 / 粤港澳文化地图　·　内部演示版，素材待授权</span><button type="button" class="directory-motion" data-jmotion></button></footer></div>'}
export function bindJournal(root){if(!root)return;const btn=root.querySelector('[data-jmotion]'),original=document.getElementById('motion');if(btn&&original){const sync=()=>{btn.textContent=original.textContent;btn.setAttribute('aria-pressed',original.getAttribute('aria-pressed'))};sync();btn.onclick=()=>{original.click();sync()}}}

export function journalHeading(title,kicker,intro){return '<div class="hero"><div><div class="kicker">田野手记 <i></i> '+kicker+'</div><h1>'+title+'</h1><p>'+intro+'</p></div><div class="atlas" aria-hidden="true"><img src="assets/home-provincial-map.svg" alt=""><span>北<br>↑</span></div></div>'}
