import {$, icon, loadFile, closeButton, sectionTitle, subjectIcon, blank, fmt, read, save, message} from './common.js';
import {initBooks} from './books.js';
import {initListening, leaveListening} from './listening.js';
import {initScore} from './score.js';

const headings={home:'令和9年度 5教科の予想問題',listening:'英語リスニング',score:'自己採点',archive:'出題傾向と公式過去問'};
let subjects, serial=0, current='home',clock;
const duration=50*60;
function updateTitle(){
  const text=clock?.end?fmt(clock.left)+'　'+subjects[clock.subject].name+'｜':'';
  const next=text+headings[current]+'｜和歌山県立高校入試';
  if(document.title!==next) document.title=next;
}

function initTimer(){
  const box=$('timebox');
  box.innerHTML='<div class="modal-heading"><h2>'+icon('timer')+'50分タイマー</h2>'+closeButton+'</div>'+
    '<div class="modal-inner"><select id="clockSub" aria-label="時間を計る教科">'+subjects.map((s,i)=>'<option value="'+i+'">'+s.name+'　'+s.time+'</option>').join('')+
    '</select><div class="time-display" id="clockNumber" role="timer"></div><progress max="3000" id="clockBar"></progress><p class="help" id="clockMsg"></p>'+
    '<div class="action-row"><button class="primary" id="clockStart"></button><button class="outline" id="clockReset">'+icon('repeat')+'リセット</button></div></div>';
  const initial={left:duration,subject:0,end:0};
  const saved=read('timer');
  clock=saved&&Number.isInteger(saved.subject)&&subjects[saved.subject]&&Number.isInteger(saved.left)&&saved.left>=0&&saved.left<=duration&&Number.isFinite(saved.end)?saved:{...initial};
  $('timer').onclick=()=>{showTime();box.showModal();};
  $('clockSub').onchange=e=>{clock.subject=Number(e.target.value);save('timer',clock);showTime();};
  $('clockStart').onclick=()=>{
    if(clock.end){showTime();clock.end=0;}
    else {if(clock.left===0) clock.left=duration; clock.end=Date.now()+clock.left*1000;}
    save('timer',clock);
    showTime();
  };
  $('clockReset').onclick=async()=>{
    if(await message('計測をリセットしますか？','残り時間を50分に戻します。','リセット','キャンセル')){
      clock={...initial,subject:clock.subject}; save('timer',clock);showTime();
    }
  };
  function showTime(){
    if(clock.end){
      clock.left=Math.min(duration,Math.max(0,Math.ceil((clock.end-Date.now())/1000)));
      if(clock.left===0){
        clock.end=0;
        save('timer',clock);
        message('50分が経過しました',subjects[clock.subject].name+'の解答を終えてください。');
      }
    }
    const busy=!!clock.end,used=busy||clock.left!==duration;
    $('timerText').textContent=used?subjects[clock.subject].name+' '+fmt(clock.left):'50分タイマー';
    $('timer').classList.toggle('on',busy);
    $('timer').classList.toggle('low',clock.left<=300);
    $('clockSub').value=clock.subject;
    $('clockSub').disabled=used;
    $('clockNumber').textContent=fmt(clock.left);
    $('clockBar').value=duration-clock.left;
    $('clockMsg').textContent=busy?'閉じても計測を続けます。時間になると画面でお知らせします。':clock.left===0?'時間です。解答を終えてください。':used?'一時停止中です。':'音声の再生とは別に計測できます。';
    $('clockStart').innerHTML=icon(busy?'pause':'play')+(busy?'一時停止':clock.left===0?'もう一度開始':used?'再開':'計測を開始');
    $('clockReset').disabled=!used;
    updateTitle();
  }
  setInterval(()=>{if(clock.end) showTime();},500);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden) showTime();});
  showTime();
  return async function startEnglish(){
    if((clock.end||clock.left!==duration)&&!await message('英語の計測を始めますか？','現在の計測をリセットして50分のタイマーを開始します。','開始','キャンセル')) return false;
    clock={subject:4,left:duration,end:Date.now()+duration*1000};
    save('timer',clock);showTime();
    return true;
  };
}

function archive(data){
  const years=Object.keys(data).sort((a,b)=>b-a);
  const trends=[
    ['読解と条件作文','2022〜2026年度は大問二・三の合計が54〜57点で、大問四は毎年15点。書く目的や字数を確かめ、資料の根拠と自分の意見を結び付けましょう。'],
    ['地理・歴史・公民を均等に','直近5年間は地理33点、歴史34点、公民33点。資料の違いを読み、理由を簡潔に説明する練習が役立ちます。'],
    ['大問1・2の配点は6割以上','2022年度から大問は4題で、前半2題が62〜65点。18年とも最後の大問に図形の証明があります。'],
    ['実験結果の理由を説明する','18年とも大問2〜5は生物・地学・化学・物理の順。2017年度以降は大問1も含め、5題が各20点です。'],
    ['聞き取りと理由を書く英作文','18年とも聞き取りは25点。2022年度から問1の対話は各1回。2024〜2026年度の大問4は、2案から選んだ理由を25語以上で書く問題でした。']
  ];
  const links=(url,label)=>'<a class="link" href="'+url+'"'+blank+'>'+label+icon('external')+'</a>';
  $('archiveBody').innerHTML=sectionTitle('出題傾向と公式過去問','2009〜2026年度に和歌山県教育委員会が公表した資料を整理しました。',
    '<a class="primary" href="pdf/trends.pdf"'+blank+'>'+icon('pdf')+'出題傾向の分析 PDF（10ページ）</a>')+
    '<div class="panel year-panel"><div class="year-head"><h2>年度別の公式資料</h2><label><span class="sr">入試年度</span><select id="year">'+
    years.map(y=>'<option value="'+y+'">'+y+'年度（'+data[y].label+'）</option>').join('')+'</select></label></div>'+
    '<div id="refs"></div><p class="help">リンク先は県教委のサイトです。国語の問題本文は全年度で非掲載です。国語の採点表と解答用紙は2022年度以降、検査結果の概要は2020年度以降の資料を収録しています。</p></div>'+
    '<div class="section-top"><h2>教科ごとの出題傾向</h2></div>'+
    '<div class="panel trends">'+subjects.map((s,i)=>'<article>'+subjectIcon(s)+'<div><h3>'+s.name+'　'+trends[i][0]+'</h3><p>'+trends[i][1]+'</p>'+
    links('pdf/trends.pdf#page='+(i+2),s.name+'の分析を読む')+'</div></article>').join('')+'</div>'+
    '<p class="help">社会・数学・理科・英語は18年分の問題72冊を分析しました。国語は7年分の結果概要と5年分の採点表・解答用紙に基づきます。分析と予想問題は自主学習用に独自に作成しました。</p>';
  const change=()=>{
    const t=data[$('year').value];
    $('refs').innerHTML=subjects.map(s=>'<div class="ref-row">'+subjectIcon(s)+'<b>'+s.name+'</b><div class="ref-links">'+
      (t.data[s.name]?Object.entries(t.data[s.name]).map(([label,url])=>links(url,label)).join(''):'<small>この年度の国語の資料はありません。</small>')+'</div></div>').join('')+
      '<div class="ref-footer">'+links(t.url,'県教委の掲載ページ')+(t.report?links(t.report,'学力検査結果の概要'):'')+'</div>';
  };
  $('year').onchange=change;
  change();
}
function fail(){
  $('error').hidden=false;
  $('error').innerHTML='教材を読み込めませんでした。通信状況を確認して再読み込みしてください。<div class="action-row"><a href="pdf/all-questions.pdf">問題 PDF</a><a href="pdf/all-sheets.pdf">解答用紙 PDF</a><a href="pdf/all-answers.pdf">解答・解説 PDF</a></div>';
}
async function navigate(startEnglish){
  const id=++serial;
  const hash=location.hash.slice(1);
  if(hash==='main'){$('main').focus();if($('subjects').childElementCount&&$('nav').querySelector('[aria-current]'))return;}
  const to=Object.prototype.hasOwnProperty.call(headings,hash)?hash:'home';
  if(current==='listening'&&to!==current) leaveListening();
  current=to;
  document.querySelectorAll('dialog[open]').forEach(d=>d.close());
  document.querySelectorAll('.route').forEach(el=>el.hidden=el.id!=='page-'+to);
  document.querySelectorAll('#nav a').forEach(a=>{
    if(a.dataset.path===to) a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
  });
  $('error').hidden=true;
  updateTitle();
  window.scrollTo(0,0);
  try{
    if(to==='listening'&&!$('listenBody').hasChildNodes()){
      const pack=await loadFile('listening');
      if(id===serial) initListening(pack,startEnglish);
    }
    if(to==='score'){
      const rubric=await loadFile('solutions');
      if(id===serial) initScore(subjects,rubric);
    }
    if(to==='archive'&&!$('refs')){
      const data=await loadFile('archive');
      if(id===serial) archive(data);
    }
    if(hash==='print') document.querySelector('button[data-print="all"]').click();
  }catch(e){if(id===serial){console.error(e);fail();}}
}

async function init(){
  document.querySelectorAll('[data-icon]').forEach(n=>n.innerHTML=icon(n.dataset.icon));
  document.addEventListener('click',e=>{
    const close=e.target.closest('[data-close]');
    if(close) close.closest('dialog').close();
    if(e.target.matches('dialog')){
      const r=e.target.getBoundingClientRect();
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom){
        if(e.target.requestClose) e.target.requestClose();else e.target.close();
      }
    }
    const nav=e.target.closest('a[href^="#"]');
    if(nav?.hash==='#main'){e.preventDefault();$('main').focus();return;}
    if(nav&&nav.hash===location.hash&&nav.hash!=='#main'){e.preventDefault();window.scrollTo(0,0);}
  });
  $('privacy').onclick=()=>message('学習記録について','リスニングの解答、自己採点とタイマーの状態は、このブラウザー内に保存されます。サイトからこれらをサーバーに送信することはありません。共有端末では、利用後に各画面で記録を消してください。音声の読み上げは端末やブラウザーの機能を利用します。');
  try{
    subjects=await loadFile('subjects');
    initBooks(subjects);
    const startEnglish=initTimer();
    window.addEventListener('hashchange',()=>navigate(startEnglish));
    await navigate(startEnglish);
  } catch(e){console.error(e);fail();}
}
init();
