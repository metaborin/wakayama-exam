import {$, icon, inputTag, closeButton, read, save, message, sectionTitle, subjectIcon, toast, pdfLink, pdf} from './common.js';
import {printScore} from './books.js';

const sum=values=>values.reduce((acc,n)=>acc+(n??0),0);
const valid=(v,m)=>Number.isInteger(v)&&v>=0&&v<=m;
const pack=()=>{
  const stored=read('score');
  return stored&&typeof stored==='object'&&!Array.isArray(stored)?stored:{};
};
export async function transferListening(scores){
  const saved=pack();
  if(saved['4-0']&&!await message('英語の大問1の点数を更新しますか？','自己採点の聞き取りの記録を今回の'+sum(scores)+'点に置き換えます。','反映する','キャンセル')) return false;
  saved['4-0']={points:sum(scores),parts:scores};
  save('score',saved);
  toast('英語の大問1に'+sum(scores)+'点を反映しました。');
  return true;
}
export function initScore(subjects,rubric){

  build(subjects,rubric);
}

function build(subjects,rubric){
  const store=pack();
  const totalCount=subjects.reduce((n,s)=>n+s.items.length,0);
  const all=[];
  const text=(key)=>store[key]?.points;
  const keyAt=(i,j)=>i+'-'+j;
  const rows=subjects.map((s,i)=>{
    const fields=s.items.map(([topic,max,tip],j)=>{
      const key=keyAt(i,j);
      const points=text(key);
      if(!valid(points,max)) delete store[key];
      all.push({i,j,key,max,topic,tip});
      return '<div class="score-row"><div class="score-name"><b>大問'+(j+1)+'</b><span>'+topic+'</span></div>'+
        '<button class="link" data-rubric="'+key+'" aria-label="'+s.name+' 大問'+(j+1)+'の解答と小問別採点">'+icon('checklist')+'<span>解答<span class="wide">・小問採点</span></span></button>'+
        '<label class="entry">'+inputTag(text(key),max,'id="pt'+key+'" data-score="'+key+'" aria-label="'+s.name+' 大問'+(j+1)+'の得点"')+'<span>/ '+max+'</span></label></div>';
    }).join('');
    return '<section class="panel score-sub '+s.slug+'"><div class="subject-top">'+subjectIcon(s)+'<h2>'+s.name+'</h2><span id="done'+i+'"></span><strong id="pts'+i+'"></strong></div>'+
      '<progress max="100" id="bar'+i+'" aria-label="'+s.name+'の得点"></progress>'+fields+
      '<div class="score-tools"><button class="link" data-view="'+s.slug+'" data-key="a">'+icon('open')+'解答・解説を見る</button>'+
      pdfLink(pdf(s.slug,'a'),'解説 PDF')+(i===4?'<a class="link" href="#listening">'+icon('headphones')+'聞き取りへ</a>':'')+'</div></section>';
  }).join('');
  $('scoreBody').innerHTML=sectionTitle('5教科の自己採点','大問の得点を入力するか、「解答」から小問ごとに採点してください。',
    '<button class="outline" id="printScore">'+icon('printer')+'結果を印刷</button><button class="link" id="resetScore">'+icon('repeat')+'得点を消す</button>')+
    '<div class="total-block"><div><small>5教科の合計</small><div class="total-num"><strong id="sumAll"></strong> / 500点</div></div>'+
    '<div class="total-details"><b id="summaryCount"></b><p id="advice" aria-live="polite"></p></div></div>'+
    '<p class="help">入力した得点はこのブラウザーに保存されます。未入力の欄は空欄のままにし、無解答は0点と入力してください。</p>'+
    '<div class="score-grid">'+rows+'</div>';

  function update(){
    const nums=all.map(({key})=>text(key));
    const n=nums.filter(v=>v!==undefined).length;
    const invalid=!!$('scoreBody').querySelector('[aria-invalid=true]');
    const complete=n===totalCount&&!invalid;
    $('sumAll').textContent=n?sum(nums):'—';
    $('summaryCount').textContent=complete?'全大問の採点が完了しました':n+' / '+totalCount+' 大問を入力済み'+(n?'　合計は入力分のみ':'');
    $('printScore').disabled=invalid||!n;
    $('resetScore').disabled=!invalid&&!n;
    const review=all.filter(({key,max})=>text(key)<max).sort((a,b)=>text(a.key)/a.max-text(b.key)/b.max)[0];
    $('advice').textContent=invalid?'赤枠に0から満点までの整数を入力してください。':
      review?subjects[review.i].name+' 大問'+(review.j+1)+' の復習　'+review.tip:
      complete?'満点です。記述の根拠を自分で説明できるか、もう一度確かめましょう。':
      'リスニングの採点結果も英語の大問1に反映できます。';
    $('advice').classList.toggle('attention',invalid);
    subjects.forEach((s,i)=>{
      const values=s.items.map((_,j)=>text(keyAt(i,j))).filter(v=>v!==undefined);
      $('pts'+i).textContent=(values.length?sum(values):'—')+' / 100点';
      $('done'+i).textContent=values.length+'/'+s.items.length+' 大問';
      $('bar'+i).value=sum(values);
    });
  }
  function showMarking(i,j){
    const box=$('marking');
    const s=subjects[i], [topic,max]=s.items[j];
    const [absolute,items]=rubric[i][j];
    const key=keyAt(i,j);
    const values=items.map(([,cap],k)=>{
      const v=store[key]?.parts?.[k];
      return valid(v,cap)?v:null;
    });
    const initial=JSON.stringify(values);
    const rows=items.map(([label,cap,ans,why],k)=>
      '<section class="rubric-row"><div class="rubric-title"><b>'+label+'</b>'+
        '<div class="mark-controls"><button data-award="'+k+'" data-value="'+cap+'">満点</button><button data-award="'+k+'" data-value="0">0点</button>'+
        '<label class="entry">'+inputTag(values[k],cap,'aria-label="'+label+'の得点" data-small="'+k+'" id="small'+k+'"')+'<span>/ '+cap+'</span></label></div></div>'+
        '<div class="correct-text">'+ans+'</div><details><summary>解説・採点の目安</summary><div class="solution-text">'+why+'</div></details></section>').join('');
    box.innerHTML='<div class="modal-heading"><h2>'+s.name+'　大問'+(j+1)+'　'+topic+'</h2>'+closeButton+'</div>'+
      '<div class="rubric-list"><div class="mark-intro"><p>解答例と比べて得点を入れます。記述の部分点も入力できます。</p>'+
      '<div class="action-row">'+pdfLink(pdf(s.slug,'a')+'#page='+(absolute-s.pages.a[0]+1),'解説の該当ページ')+
      '<button class="link" id="reveal">解説をすべて開く</button><button class="link" id="awardAll">すべて満点にする</button></div></div>'+
      rows+'</div><div class="mark-footer"><div><strong id="markNow"></strong><small id="markInfo" role="status"></small></div>'+
      '<button class="primary" id="applyMarks">得点を反映</button></div>';
    function refresh(){
      const n=values.filter(v=>v!==null).length;
      const invalid=!!box.querySelector('[aria-invalid=true]');
      $('markNow').textContent=sum(values)+' / '+max+'点';
      $('markInfo').textContent=invalid?'赤枠には0〜満点の整数を入力':n+' / '+items.length+' 採点済み';
      $('markInfo').classList.toggle('attention',invalid);
      $('applyMarks').disabled=invalid||!n;
      box.querySelectorAll('[data-award]').forEach(b=>{
        const k=Number(b.dataset.award);
        b.setAttribute('aria-pressed',values[k]===Number(b.dataset.value));
      });
    }
    function put(k,v){
      const node=$('small'+k);
      node.value=v;
      values[k]=v;
      node.removeAttribute('aria-invalid');
    }
    box.oninput=e=>{
      if(!e.target.matches('[data-small]')) return;
      const n=e.target;
      const k=Number(n.dataset.small);
      const ok=n.validity.valid;
      n.setAttribute('aria-invalid',!ok);
      values[k]=ok&&n.value!==''?n.valueAsNumber:null;
      refresh();
    };
    box.querySelector('.rubric-list').onclick=e=>{
      const b=e.target.closest('[data-award]');
      if(b){put(Number(b.dataset.award),Number(b.dataset.value));refresh();}
    };
    $('reveal').onclick=()=>{
      const list=box.querySelectorAll('details');
      const open=!!box.querySelector('details:not([open])');
      list.forEach(el=>el.open=open);
      $('reveal').textContent=open?'解説をすべて閉じる':'解説をすべて開く';
    };
    $('awardAll').onclick=async()=>{
      if(values.some(v=>v!==null)&&!await message('すべて満点にしますか？','この大問で入力した小問の得点をすべて満点に戻します。','満点にする','キャンセル')) return;
      items.forEach(([,cap],k)=>put(k,cap));refresh();
    };
    $('applyMarks').onclick=async()=>{
      if(values.includes(null)&&!await message('未採点の小問があります','この大問の未入力欄を0点にして反映しますか？','反映する','戻る')) return;
      const points=sum(values);
      if(text(key)!==undefined&&text(key)!==points&&!await message('大問の得点を更新しますか？',text(key)+'点から'+points+'点に変更します。','変更する','キャンセル')) return;
      store[key]={points,parts:values.map(n=>n??0)};
      $('pt'+key).value=points;
      $('pt'+key).removeAttribute('aria-invalid');
      save('score',store);
      update();
      box.close();
      toast(s.name+'の大問'+(j+1)+'に'+points+'点を反映しました。');
    };
    box.oncancel=async e=>{
      if(JSON.stringify(values)===initial||!box.open) return;
      e.preventDefault();
      if(await message('小問の採点を中止しますか？','「得点を反映」を押す前の入力は消えます。','中止する','続ける')) box.close();
    };
    box.querySelector('[data-close]').onclick=e=>{e.stopPropagation();box.requestClose?box.requestClose():box.close();};
    refresh();
    box.showModal();
    box.querySelector('.rubric-list').scrollTop=0;
  }
  $('scoreBody').onclick=e=>{
    const b=e.target.closest('[data-rubric]');
    if(b) showMarking(...b.dataset.rubric.split('-').map(Number));
  };
  $('scoreBody').oninput=e=>{
    const input=e.target;
    if(!input.matches('[data-score]')) return;
    const key=input.dataset.score;
    input.setAttribute('aria-invalid',!input.validity.valid);
    if(input.value===''||!input.validity.valid) delete store[key];
    else if(text(key)!==input.valueAsNumber) store[key]={points:input.valueAsNumber};
    save('score',store);
    update();
  };
  $('resetScore').onclick=async()=>{
    if(!await message('5教科の得点を消しますか？','自己採点に記録した大問と小問の得点をすべて消します。リスニング画面の解答は残ります。','消す','キャンセル')) return;
    save('score',null);
    build(subjects,rubric);
    toast('自己採点の記録を消しました。');
  };
  $('printScore').onclick=()=>{
    const body=subjects.map((s,i)=>{
      const entries=s.items.map((v,j)=>text(keyAt(i,j)));
      const fields=s.items.map(([title,max],j)=>'<td><small>'+title+'</small>'+(entries[j]??'—')+' / '+max+'</td>').join('');
      return '<tr><th>'+s.name+'</th>'+fields+'<td>　</td>'.repeat(6-entries.length)+'<td><b>'+(entries.some(v=>v!==undefined)?sum(entries):'—')+' / 100</b></td></tr>';
    }).join('');
    printScore('<article class="score-print"><p>令和9年度　和歌山県立高校入試　オリジナル予想問題</p>'+
      '<h1>5教科の自己採点</h1><p>実施日　　　月　　　日　　　　氏名　　　　　　　　　　　　　　　　　</p>'+
      '<table><thead><tr><th>教科</th>'+Array.from({length:6},(_,i)=>'<th>大問'+(i+1)+'</th>').join('')+'<th>計</th></tr></thead><tbody>'+body+'</tbody></table>'+
      '<h2>合計　'+$('sumAll').textContent+' / 500点</h2><p>'+$('summaryCount').textContent+'　　― は未入力です。</p>'+
      '<h3>復習のヒント</h3><p>'+$('advice').textContent+'</p><h3>もう一度解く問題と、気をつけること</h3>'+('<div class="writing-line"></div>'.repeat(7))+'</article>');
  };
  update();
}
