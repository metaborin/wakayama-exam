import {$, blank, icon, pdf, pdfLink, subjectIcon, nameFor, closeButton, message} from './common.js';

let subjects, display, pending;
const titles = ['q','s','a'];
const name = slug => slug==='all' ? '5教科' : subjects.find(s=>s.slug===slug).name;
function pages(slug,key){
  const group=subjects.filter(s=>slug==='all'||s.slug===slug);
  const result=[];
  for(const letter of key){
    for(const s of group){
      const [first,last]=s.pages[letter];
      for(let n=first;n<=last;n++) result.push(letter+String(n).padStart(2,'0'));
    }
  }
  return result;
}
const pageFile = code => 'pages/'+code+'.webp';
function chooseSubjects(slug){
  return '<option value="all" '+(slug==='all'?'selected':'')+'>5教科すべて</option>'+
    subjects.map(s=>'<option value="'+s.slug+'" '+(s.slug===slug?'selected':'')+'>'+s.name+'</option>').join('');
}
export function initBooks(data){
  subjects=data;
  $('subjects').innerHTML=subjects.map(s=>
    '<article class="subject '+s.slug+'"><div class="subject-top">'+subjectIcon(s)+
    '<div><h3>'+s.name+'</h3><small>50分・大問'+s.items.length+'題</small></div></div>'+
    '<div class="subject-tools"><button class="read" aria-label="'+s.name+'の問題を見る" data-view="'+s.slug+'" aria-haspopup="dialog">問題を見る'+icon('next')+'</button>'+
    '<button class="icon-btn" data-print="'+s.slug+'" title="'+s.name+'を印刷" aria-label="'+s.name+'を印刷" aria-haspopup="dialog">'+icon('printer')+'</button></div></article>').join('');
  $('allBooks').innerHTML=titles.map(k=>pdfLink(pdf('all',k),nameFor[k]+' PDF')).join('');
  $('periods').innerHTML=subjects.map(s=>'<span><b>'+s.name+'</b>　'+s.time+'</span>').join('');
  document.addEventListener('click',e=>{
    const b=e.target.closest('[data-view],[data-print],[data-pages]');
    if(!b) return;
    if(b.dataset.view) view(b.dataset.view,b.dataset.key||'q',Number(b.dataset.page)||1);
    if(b.dataset.print) printBox(b.dataset.print,b.dataset.key||'qs');
    if(b.dataset.pages) printPages(b,b.dataset.pages.split(','),b.dataset.pages==='q23,q24'?'pdf/listening.pdf':'pdf/script.pdf');
  });
}
function view(slug,key,page){
  const box=$('viewer');
  display={slug,key,page,codes:pages(slug,key)};
  box.innerHTML='<div class="modal-heading"><h2>'+icon('open')+'教材を見る</h2>'+closeButton+'</div>'+
    '<div class="book-head"><select id="viewSub" aria-label="教科">'+chooseSubjects(slug)+'</select>'+
    '<div class="segments" id="viewKeys" aria-label="教材の種類">'+titles.map(k=>'<button data-tab="'+k+'">'+nameFor[k]+'</button>').join('')+'</div></div>'+
    '<div id="preview" tabindex="0" aria-label="ページの拡大表示"><img id="sheetPreview" alt=""><p id="imageError" hidden>ページを表示できません。下のPDFを開いてください。</p></div>'+
    '<div class="book-foot"><div class="page-turn"><button class="icon-btn" aria-label="前のページ" id="prevPage">'+icon('prev')+'</button>'+
    '<span aria-live="polite" id="viewPage"></span><button id="nextPage" class="icon-btn" aria-label="次のページ">'+icon('next')+'</button>'+
    '<button class="icon-btn" id="zoom" aria-pressed="false" aria-label="拡大">'+icon('zoom')+'</button></div>'+
    '<div class="action-row"><a class="outline" id="viewPDF"'+blank+'>'+icon('external')+'PDF<span class="wide">を開く</span></a>'+
    '<button id="viewPrint" class="primary">'+icon('printer')+'印刷</button></div></div>';
  const book=$('preview');
  const setWidth=()=>{
    const zoomed=book.classList.toggle('zoomed');
    $('zoom').setAttribute('aria-pressed',String(zoomed));
    $('zoom').setAttribute('aria-label',zoomed?'縮小':'拡大');
    $('zoom').innerHTML=icon(zoomed?'shrink':'zoom');
    if(!zoomed) book.scrollTo(0,0);
  };
  $('zoom').onclick=setWidth;
  $('sheetPreview').onclick=e=>{
    const x=e.offsetX/e.target.width, y=e.offsetY/e.target.height;
    setWidth();
    if(book.classList.contains('zoomed')) book.scrollTo(x*e.target.width-book.clientWidth/2,y*e.target.height-book.clientHeight/2);
  };
  $('sheetPreview').onerror=()=>{ $('imageError').hidden=false; $('sheetPreview').hidden=true; };
  function turn(n){
    if(n<1||n>display.codes.length) return;
    display.page=n;
    const total=display.codes.length;
    $('viewPage').textContent=n+' / '+total;
    const target=document.activeElement;
    $('prevPage').disabled=n===1;
    $('nextPage').disabled=n===total;
    if(target===$('nextPage')&&n===total) $('prevPage').focus({preventScroll:true});
    if(target===$('prevPage')&&n===1) $('nextPage').focus({preventScroll:true});
    $('imageError').hidden=true;
    const im=$('sheetPreview');
    im.hidden=false;
    im.alt=name(display.slug)+' '+nameFor[display.key]+' '+n+'ページ';
    im.src=pageFile(display.codes[n-1]);
    book.scrollTo(0,0);
    $('viewPDF').href=pdf(display.slug,display.key)+'#page='+n;
    box.querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.tab===display.key));
    if(n<total) (new Image()).src=pageFile(display.codes[n]);
  }
  $('prevPage').onclick=()=>turn(display.page-1);
  $('nextPage').onclick=()=>turn(display.page+1);
  box.onkeydown=e=>{
    if(e.target.tagName==='SELECT'||book.classList.contains('zoomed')||e.altKey||e.ctrlKey||e.metaKey) return;
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();turn(display.page+(e.key==='ArrowLeft'?-1:1));}
  };
  function change(slug,key){
    display.slug=slug;
    display.key=key;
    display.codes=pages(slug,key);
    turn(1);
  }
  $('viewSub').onchange=e=>change(e.target.value,display.key);
  $('viewKeys').onclick=e=>{if(e.target.dataset.tab) change(display.slug,e.target.dataset.tab);};
  $('viewPrint').onclick=()=>{box.close();printBox(display.slug,display.key);};
  turn(Math.max(1,Math.min(page,display.codes.length)));
  box.showModal();
}
function printBox(slug,key){
  const box=$('printer');
  box.innerHTML='<div class="modal-heading"><h2>'+icon('printer')+'教材を印刷する</h2>'+closeButton+'</div>'+
    '<div class="modal-inner"><label class="field">教科<select id="printSub">'+chooseSubjects(slug)+'</select></label>'+
    '<fieldset id="printTypes"><legend>印刷するもの</legend>'+
    titles.map(k=>'<label class="print-type"><input type="checkbox" value="'+k+'" '+(key.includes(k)?'checked':'')+'>'+nameFor[k]+'<small id="count'+k+'"></small></label>').join('')+
    '</fieldset><div class="estimate" id="estimate" aria-live="polite"></div>'+
    '<p class="help" id="printNote">用紙はA4縦、倍率は100%または「用紙に合わせる」を選びます。両面印刷では長辺とじを選んでください。</p>'+
    '<button class="primary large" id="doPrint">'+icon('printer')+'印刷画面を開く</button>'+
    '<div class="alternate" id="altPDF"></div></div>';
  const go=$('doPrint');
  function update(){
    slug=$('printSub').value;
    key=[...$('printTypes').querySelectorAll('input:checked')].map(x=>x.value).join('');
    for(const k of titles) $('count'+k).textContent=pages(slug,k).length+'ページ';
    const count=pages(slug,key).length;
    $('estimate').innerHTML=count?'A4・全 <strong>'+count+'</strong> ページ<span>両面で'+Math.ceil(count/2)+'枚</span>':'印刷するものを選んでください。';
    go.disabled=!count;
    const pieces=key.includes('qs')?['qs',...(key.includes('a')?['a']:[])]:[...key];
    $('altPDF').innerHTML=count?'<small>印刷画面が開かない場合は、PDFから印刷できます。</small><div class="action-row">'+pieces.map(k=>pdfLink(pdf(slug,k),nameFor[k]+' PDF')).join('')+'</div>':'';
  }
  box.onchange=update;
  go.onclick=()=>printPages(go,pages(slug,key),pdf(slug,key.startsWith('qs')?'qs':key[0]),box);
  box.onclose=()=>{if(pending?.box===box) pending.cancelled=true;};
  update();
  box.showModal();
}
function printNow(){
  document.body.classList.add('printing');
  try { window.print(); }
  catch {
    finishPrint();
    message('印刷画面を開けませんでした','お使いのブラウザーのメニューから、PDFを開いて印刷してください。');
  }
}
function finishPrint(){
  document.body.classList.remove('printing');
  $('paper').replaceChildren();
}
window.addEventListener('afterprint',finishPrint);

export function printScore(html){
  if(pending) return;
  $('paper').innerHTML=html;
  printNow();
}

async function printPages(button,codes,fallback,box){
  if(pending||!codes.length) return;
  const job=pending={cancelled:false,box};
  const original=button.innerHTML;
  const controls=box?[...box.querySelectorAll('select,input')]:[];
  button.disabled=true;
  controls.forEach(n=>n.disabled=true);
  const report=n=>button.textContent='準備中 '+n+' / '+codes.length;
  report(0);
  // 同時読込数を抑え、印刷時にページ順が入れ替わらないようにする。
  const nodes=codes.map(()=>{const div=document.createElement('div');div.className='paper-page';return div;});
  let next=0, done=0;
  async function load(){
    while(!job.cancelled && next<codes.length){
      const index=next++, img=new Image();
      img.alt='';
      nodes[index].append(img);
      await new Promise((resolve,reject)=>{
        img.onload=resolve;
        img.onerror=reject;
        img.src=pageFile(codes[index]);
      });
      if(!job.cancelled) report(++done);
    }
  }
  try {
    await Promise.all(Array.from({length:Math.min(5,codes.length)},load));
    if(job.cancelled) return;
    $('paper').replaceChildren(...nodes);
    if(box?.open) box.close();
    printNow();
  } catch {
    if(job.cancelled) return;
    job.cancelled=true;
    if(box) $('printNote').textContent='読み込めなかったページがあります。下のPDFを開いて印刷してください。';
    else if(await message('ページを読み込めませんでした','PDFからも印刷できます。','PDFを開く','閉じる')) location.href=fallback;
  } finally {
    button.disabled=false;
    button.innerHTML=original;
    controls.forEach(n=>n.disabled=false);
    pending=null;
  }
}
