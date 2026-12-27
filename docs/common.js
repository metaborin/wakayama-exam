// すべて同一サイト内の教材。解答・得点を外部に送らない。
export const $ = id => document.getElementById(id);
const paths = {
  printer: 'M6 8V3h12v5M6 17H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2M6 14h12v7H6zM18 11h1',
  timer: 'M9 2h6m-3 0v3m6 2 2-2M12 9v5l3 1m5-2a8 8 0 1 1-16 0 8 8 0 0 1 16 0',
  headphones: 'M3 15v-3a9 9 0 1 1 18 0v3M3 14a2 2 0 0 1 2-2h2a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1H6a3 3 0 0 1-3-3ZM21 14a2 2 0 0 0-2-2h-2a1 1 0 0 0-1 1v7a1 1 0 0 0 1 1h1a3 3 0 0 0 3-3Z',
  check: 'm4 12 5 5 11-11',
  checklist: 'M8 5H5a1 1 0 0 0-1 1v15h16V6a1 1 0 0 0-1-1h-3M9 3h6v4H9zM8 14l3 3 5-6',
  chart: 'M3 3v18h18M7 16v-4m5 4V9m5 7V5',
  next: 'm9 5 7 7-7 7', prev: 'm15 5-7 7 7 7', down: 'm5 9 7 7 7-7',
  external: 'M14 3h7v7M21 3 10 14m0-9H4v15h15v-6',
  download: 'M4 15v5h16v-5M12 3v12m-5-5 5 5 5-5',
  pdf: 'M14 2H6a1 1 0 0 0-1 1v18a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V7l-5-5zm0 0v6h5m-10 5h6m-6 4h6',
  close: 'M6 6l12 12M6 18 18 6', zoom: 'M16 10a6.5 6.5 0 1 1-13 0 6.5 6.5 0 0 1 13 0zm-1.6 4.5 6.5 6.5m-11.4-14v6M6.5 10h6',
  shrink: 'M16 10a6.5 6.5 0 1 1-13 0 6.5 6.5 0 0 1 13 0zm-1.6 4.5 6.5 6.5M6.5 10h6',
  open: 'M12 6Q8 3 2 4v15q5-1 10 2 5-3 10-2V4q-6-1-10 2v15',
  japanese: 'M12 6Q8 3 2 4v15q5-1 10 2 5-3 10-2V4q-6-1-10 2v15M5 9q2-.3 4 .5m-4 3q2-.3 4 .5m6-3.5q2-.8 4-.5m-4 4q2-.8 4-.5',
  social: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM2 12h20M12 2c-6 4-6 16 0 20 6-4 6-16 0-20ZM4 6.5q8 3 16 0M4 17.5q8-3 16 0',
  math: 'M3 21H21L3 3zM7 17h5l-5-5ZM7 7l-1.5 1.5M11 11l-1.5 1.5M15 15l-1.5 1.5M15 6h6m-3-3v6',
  science: 'M8 2h8m-7 0v7L3 19q-1 3 2 3h14q3 0 2-3L15 9V2M6.5 13.5c3-2.7 6.5 2.3 11.5.5m-8 3h.1m4 2h.1',
  english: 'M7 19H5a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3h14a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3h-6l-6 3zm1.5-4L12 7l3.5 8M10 12.5h4',
  play: 'M6 4v16l14-8z', pause: 'M8 5v14m8-14v14', stop: 'M5 5h14v14H5z',
  sound: 'M3 9h4l5-4v14l-5-4H3zm13-1q4 4 0 8m3-11q6 7 0 14',
  repeat: 'M3 10a9 9 0 1 1 .5 6M3 4v6h6', arrow: 'M3 12h17m-7-7 7 7-7 7',
  settings: 'M3 7h7m4 0h7M3 17h11m4 0h3M10 4h4v6h-4zm4 10h4v6h-4z',
  pen: 'M4 16 16 4q2-2 4 0t0 4L8 20l-5 1zm10-10 4 4',
  info: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M12 8h.01M12 12v5'
};
export function icon(name){
  return '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="'+
    (name==='pause'?3.3:1.85)+'" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[name]+'"/></svg>';
}
export const closeButton = '<button type="button" class="icon-btn close" data-close aria-label="閉じる">'+icon('close')+'</button>';
export const blank = ' target="_blank" rel="noopener noreferrer"';
export const nameFor = {q:'問題',s:'解答用紙',a:'解答・解説',qs:'問題と解答用紙'};
export const pdf = (slug,key) => 'pdf/'+slug+'-'+({q:'questions',s:'sheets',a:'answers',qs:'set'})[key]+'.pdf';
export const pdfLink = (url,title) => '<a class="link" href="'+url+'"'+blank+'>'+icon('pdf')+title+'</a>';
export const subjectIcon = s => '<span class="subject-icon '+s.slug+'">'+icon(s.slug)+'</span>';
export const inputTag = (value,max,attr) => '<input type="number" min="0" step="1" max="'+max+'" inputmode="numeric" autocomplete="off" value="'+(value??'')+'" '+attr+'>';
const files = new Map();
export function loadFile(name){
  if (!files.has(name)) files.set(name,fetch('data/'+name+'.json').then(r=>{
    if (!r.ok) throw new Error(name);
    return r.json();
  }).catch(e=>{files.delete(name); throw e;}));
  return files.get(name);
}
let dismiss;
export function toast(message){
  const t=$('toast');
  clearTimeout(dismiss);
  t.hidden=false;
  t.textContent=message;
  dismiss=setTimeout(()=>t.hidden=true,4200);
}
const prefix='wakayama-2027-v1-';
const memory=new Map();
let storageWarning=false;
export function read(key){
  if (memory.has(key)) return memory.get(key);
  try {return JSON.parse(localStorage.getItem(prefix+key));}
  catch {return null;}
}
export function save(key,value){
  memory.set(key,value);
  try {
    if (value===null) localStorage.removeItem(prefix+key);
    else localStorage.setItem(prefix+key,JSON.stringify(value));
  } catch {
    if(!storageWarning) toast('このブラウザーでは記録を保存できません。ページを閉じると消えます。');
    storageWarning=true;
  }
}
export function message(title,detail,ok='閉じる',cancel=''){
  const box=$('alertbox');
  if(box.open) return Promise.resolve(false);
  box.innerHTML='<form method="dialog"><h2 id="noticeTitle"></h2><p></p><div class="action-row">'+
    (cancel?'<button value="no" class="outline" autofocus>'+cancel+'</button>':'')+
    '<button class="primary" value="yes">'+ok+'</button></div></form>';
  $('noticeTitle').textContent=title;
  box.querySelector('p').textContent=detail;
  box.returnValue='';
  box.showModal();
  return new Promise(resolve=>box.addEventListener('close',()=>resolve(box.returnValue==='yes'),{once:true}));
}
export const fmt = n => [Math.floor(n/60),n%60].map(v=>String(v).padStart(2,'0')).join(':');
export const sectionTitle = (title,sub,actions='') => '<div class="page-heading"><div><h1>'+title+'</h1><p>'+sub+'</p></div><div class="action-row">'+actions+'</div></div>';
export function gotoTop(node){
  node.scrollIntoView({block:'start',behavior:'instant'});
}
