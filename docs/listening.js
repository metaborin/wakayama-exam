import {$, icon, blank, sectionTitle, pdfLink, gotoTop, save, read, message, toast} from './common.js';
import {initPlayer} from './speech.js';
import {transferListening} from './score.js';

let player;
export function leaveListening(){ player?.stop(); }

const titles=['','対話と絵','話の内容','スピーチ'];
const instructions=[
  '',
  '対話はそれぞれ1回です。内容に合う絵をA〜Dから一つ選びましょう。',
  '二つの話をそれぞれ2回聞きます。内容に合う英文を一つずつ選びましょう。',
  'スピーチと五つの質問を通して2回聞きます。質問への答えが完成するように空欄に入る語句を選びましょう。'
];
const alternatives=[
  ['8時15分','8時30分','8時45分','9時ちょうど'],
  ['バッグは机の下、帽子は椅子の上','どちらも机の上','帽子は机の下、バッグは椅子の上','どちらも机の下'],
  ['二つ目の角を左折、建物は右側','二つ目の角を右折、建物は右側','一つ目の角を左折、建物は右側','二つ目の角を左折、建物は左側']
];
export function initListening({items,speech,timeline},startEnglish){
  const section=$('listenBody');
  const saved=read('listening');
  const answers=items.map((_,i)=>['A','B','C','D'].includes(saved?.answers?.[i])?saved.answers[i]:'');
  let graded=saved?.graded===true&&answers.some(Boolean), part=1;
  const count=()=>answers.filter(Boolean).length;
  const correct=i=>answers[i]===items[i].answer;
  const points=()=>items.map((it,i)=>correct(i)?it.points:0);
  const total=()=>points().reduce((a,b)=>a+b,0);
  const record=()=>save('listening',{answers,graded});
  const allParts=[1,2,3];
  section.innerHTML=sectionTitle('英語リスニング','英語 大問1　全10問・25点　紙でも画面でも解けます。',
    '<button class="outline" data-pages="q23,q24">'+icon('printer')+'問題を印刷</button>'+pdfLink('pdf/listening.pdf','問題 PDF'))+
    '<div id="deck" class="deck"><div class="player-line">'+
      '<button class="primary" id="play">'+icon('play')+'再生</button>'+
      '<button class="icon-btn" id="stop" aria-label="停止" title="停止">'+icon('stop')+'</button>'+
      '<select id="scope" aria-label="再生範囲"><option value="0">すべて再生</option><option value="1">問1 のみ</option><option value="2">問2 のみ</option><option value="3">問3 のみ</option></select>'+
      '<select id="pace" aria-label="読み上げ速度"><option value=".8">0.8倍</option><option value="1" selected>標準</option><option value="1.2">1.2倍</option><option value="1.4">1.4倍</option></select>'+
      '<button class="link" id="trial">'+icon('sound')+'音声テスト</button>'+
    '</div><div class="ann-line"><span id="ann" role="status"></span><span id="countdown"></span></div>'+
    '<progress id="meter" max="1" value="0" aria-label="音声の進行"></progress></div>'+
    '<div class="voice-tools"><details id="voiceBox"><summary>音声の設定・放送台本</summary>'+
      '<div class="voice-info"><p class="help" id="vinfo"></p>'+
      '<div class="voices"><label>音声 A<select id="roleA"></select></label><label>音声 B<select id="roleB"></select></label></div>'+
      '<button class="link" id="voiceRefresh">'+icon('repeat')+'音声を再確認</button>'+
      '<p class="help">端末の英語読み上げ機能を使います。音量と英語音声の設定を確かめ、音声テストをしてください。再生中はこの画面を開いたままにします。端末によって声や再生時間が変わります。</p>'+
      '<p class="help">音声が使えない場合は、別の方に台本を読んでもらうこともできます。台本には解答の手がかりが含まれます。</p>'+
      '<div class="action-row">'+pdfLink('pdf/script.pdf','放送台本 PDF')+'<button class="link" data-pages="a29,a30">'+icon('printer')+'台本を印刷</button></div></div></details>'+
      '<label class="follow"><input type="checkbox" id="follow" '+(matchMedia('(max-width:760px)').matches?'checked':'')+'>放送中の小問に自動スクロール</label>'+
      '<button class="link" id="englishStart">'+icon('timer')+'英語50分の計測と同時に再生</button></div>'+
    '<div id="outcome" hidden></div>'+
    '<div class="quiz-header"><div class="segments" id="parts">'+allParts.map(p=>'<button data-part="'+p+'"><b>問'+p+'</b><span>'+titles[p]+'</span><small id="tally'+p+'"></small></button>').join('')+
    '</div><span id="answered" aria-live="polite"></span></div>'+
    '<div id="exercise"></div>'+
    '<div class="quiz-foot"><button class="link" id="retry">'+icon('repeat')+'解答を消す</button>'+
    '<div class="action-row"><button class="outline" id="backPart">'+icon('prev')+'前の問</button><button class="outline" id="forwardPart">次の問'+icon('next')+'</button>'+
    '<button class="primary" id="submitQuiz">'+icon('checklist')+'採点する</button></div></div>'+
    '<p class="help">解答はこのブラウザーに保存されます。採点すると、答え・解説・聞き取りの英文を確認できます。</p>';

  function tally(){
    $('answered').textContent=graded?'正解 '+points().filter(Boolean).length+' / 10問':'解答済み '+count()+' / 10問';
    allParts.forEach(p=>{
      const group=items.map((it,i)=>it.part===p?i:-1).filter(i=>i>=0);
      const n=group.filter(i=>graded?correct(i):answers[i]).length;
      $('tally'+p).textContent=n+'/'+group.length;
    });
    $('submitQuiz').disabled=!count();
    $('retry').disabled=!count();
  }
  function transcript(item){
    if(item.part===1) return item.script.map(([who,text])=>'<p lang="en"><b>'+who+'</b>　'+text+'</p>').join('');
    return '<p lang="en">'+item.script+'</p>';
  }
  function card(item,i){
    const picture=item.part===1;
    const mark=graded?'<span class="mark '+(correct(i)?'right':'wrong')+'">'+(correct(i)?'正解':answers[i]?'不正解':'未解答')+'</span>':'';
    const opts=item.choices.map((value,j)=>{
      const v='ABCD'[j];
      const selected=answers[i]===v;
      const indicator=graded?(item.answer===v?' solution':selected?' mistake':''):'';
      return '<label class="choice'+indicator+'"><input type="radio" name="answer'+i+'" data-index="'+i+'" value="'+v+'" '+(selected?'checked':'')+(graded?' disabled':'')+'>'+
        '<span class="letter">'+v+'</span>'+(picture?'<span class="sr">'+alternatives[i][j]+'</span><span aria-hidden="true" class="picture">'+value+'</span>':'<span lang="en">'+value+'</span>')+'</label>';
    }).join('');
    return '<fieldset class="quiz-card" id="task'+i+'"><legend class="sr">問'+part+' No. '+item.num+'　'+item.prompt+'</legend>'+
      '<div class="question"><b>No. '+item.num+'</b><span '+(part===3?'lang="en"':'')+'>'+item.prompt+'</span>'+mark+'</div>'+
      '<div class="choices '+(picture?'pictures':'words')+'">'+opts+'</div>'+
      (graded?'<div class="reason"><b>正答 '+item.answer+'　</b>あなたの解答 '+(answers[i]||'なし')+'　'+points()[i]+' / '+item.points+'点<p>'+item.why+'</p>'+
        '<button class="link replay" data-review="'+i+'" '+(player?.available()?'':'disabled')+'>'+icon('sound')+(item.part===3?'この質問':'この小問')+'を聞き直す</button>'+
        '<details><summary>'+(item.part===3?'質問の英文':'放送された英文')+'</summary>'+transcript(item)+'</details></div>':'')+'</fieldset>';
  }
  function setPart(p,scroll=false){
    part=p;
    $('parts').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',Number(b.dataset.part)===part));
    $('backPart').hidden=part===1;
    $('forwardPart').hidden=part===3;
    const intro='<div class="quiz-intro"><p>'+instructions[p]+'</p><button class="link" data-listen="'+p+'" '+(player?.available()?'':'disabled')+'>'+icon('play')+'問'+p+'だけ再生</button></div>';
    const text=graded&&part===3?'<details class="talk"><summary>スピーチの全文を読む</summary><button class="link replay" data-review="talk" '+(player?.available()?'':'disabled')+'>'+icon('sound')+'スピーチだけ聞き直す</button>'+speech.map(t=>'<p lang="en">'+t+'</p>').join('')+'</details>':'';
    $('exercise').innerHTML=intro+text+items.map((it,i)=>it.part===part?card(it,i):'').join('');
    tally();
    if(scroll){
      document.querySelector('.quiz-header').style.scrollMarginTop=($('deck').offsetHeight+12)+'px';
      gotoTop(document.querySelector('.quiz-header'));
    }
  }
  function paintResult(scroll=false){
    $('outcome').hidden=!graded;
    $('retry').innerHTML=icon('repeat')+(graded?'もう一度解く':'解答を消す');
    $('submitQuiz').hidden=graded;
    if(graded){
      $('outcome').innerHTML='<div><h2>採点結果　<strong>'+total()+'</strong> / 25点</h2><p>'+
        allParts.map(p=>'問'+p+'　'+items.reduce((v,item,i)=>v+(item.part===p&&correct(i)?item.points:0),0)+' / '+[0,6,4,15][p]+'点').join('　　')+'</p></div>'+
        '<div class="action-row"><button class="primary" id="transfer">自己採点に反映'+icon('arrow')+'</button>'+
        '<button class="outline" id="again">もう一度解く</button></div>';
      $('again').onclick=reset;
      $('transfer').onclick=async()=>{if(await transferListening(points())) location.hash='score';};
    }else $('outcome').replaceChildren();
    setPart(1);
    if(scroll) gotoTop(graded?$('outcome'):$('deck'));
  }
  async function reset(){
    if(!count()) return;
    if(!await message('リスニングの解答を消しますか？','この画面の10問の解答と結果を消します。自己採点に反映済みの点数は残ります。','消す','キャンセル')) return;
    player.stop();answers.fill('');graded=false;save('listening',null);paintResult(true);
    $('scope').value='0';
    toast('解答を消しました。');
  }
  $('exercise').onchange=e=>{
    if(graded||!e.target.matches('input[type=radio]')) return;
    answers[Number(e.target.dataset.index)]=e.target.value;
    record();tally();
  };
  function review(which){
    if(!graded||!player.available()) return;
    if(which==='talk'){
      player.playReview(speech.map((text,j)=>({role:'A',text,pause:j<speech.length-1?.65:0,title:'復習　問3　スピーチ'})));
      return;
    }
    const item=items[Number(which)];
    const title='復習　問'+item.part+'　No. '+item.num;
    if(item.part===1){
      player.playReview(item.script.map(([role,text],j)=>({role,text,title,pause:j<item.script.length-1?.42:0})));
    }else{
      const cue=timeline.find(c=>c.part===item.part&&c.text.includes(item.script));
      if(cue) player.playReview([{role:cue.role,text:item.script,title,pause:0}]);
    }
  }
  $('exercise').onclick=e=>{
    if(e.target.closest('[data-listen]')) player.playPart(part);
    const replay=e.target.closest('[data-review]');
    if(replay) review(replay.dataset.review);
  };
  $('submitQuiz').onclick=async()=>{
    if(!count()||graded) return;
    if(count()<10&&!await message('未解答が'+(10-count())+'問あります','未解答を0点として採点します。続けますか？','採点する','解答に戻る')) return;
    player.stop();graded=true;record();paintResult(true);
  };
  $('parts').onclick=e=>{const b=e.target.closest('button');if(b) setPart(Number(b.dataset.part));};
  $('backPart').onclick=()=>setPart(Math.max(1,part-1),true);
  $('forwardPart').onclick=()=>setPart(Math.min(3,part+1),true);
  $('retry').onclick=reset;
  function markPlaying(cue){
    const old=document.querySelector('.playing-now');
    const num=cue?.title.match(/No\.\s*(\d+)/)?.[1]||(cue?.title.includes('確認')?1:null);
    const idx=cue&&num?items.findIndex(it=>it.part===cue.part&&it.num===Number(num)):-1;
    const next=idx<0?null:$('task'+idx);
    if(old===next) return;
    old?.classList.remove('playing-now');
    if(next){
      next.classList.add('playing-now');
      if($('follow').checked&&!graded){
        next.style.scrollMarginTop=($('deck').offsetHeight+14)+'px';
        gotoTop(next);
      }
    }
  }
  player=initPlayer(timeline,(p,follow=true)=>{
    const old=part;
    if(p!==old) setPart(p,follow&&$('deck').getBoundingClientRect().top<=10);
  },markPlaying);
  $('englishStart').onclick=async()=>{
    if(!player.available()||!await startEnglish()) return;
    $('scope').value='0';
    $('play').click();
  };
  paintResult();
}
