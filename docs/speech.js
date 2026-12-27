import {$, icon, gotoTop} from './common.js';

// 各発話と無音の長さは印刷用の台本と共通。再生中の得点や解答は読み上げない。
export function initPlayer(timeline,onPart,onCue){
  const tts=('speechSynthesis' in window&&'SpeechSynthesisUtterance' in window)?window.speechSynthesis:null;
  let mode='idle',runID=0,list=[],index=0,deadline=0,remaining=0;
  let timeout,countdown,guard,active,voices=[],role={},currentPart=0,available=false;
  const running=()=>['playing','paused','trial'].includes(mode);
  function status(text){
    if($('ann').textContent!==text) $('ann').textContent=text;
  }
  function setMode(state,text){
    mode=state;
    $('ann').dataset.mode=mode;
    $('deck').classList.toggle('busy',running());
    const btn=$('play');
    btn.disabled=!available||state==='trial';
    btn.innerHTML=state==='playing'?icon('pause')+'一時停止':state==='paused'?icon('play')+'再開':icon('play')+'再生';
    $('stop').disabled=!running();
    for(const name of ['pace','roleA','roleB','trial','englishStart','scope']){
      $(name).disabled=running()||(!available&&name!=='scope');
    }
    $('voiceRefresh').disabled=running();
    document.querySelectorAll('[data-listen],[data-review]').forEach(b=>b.disabled=running()||!available);
    status(text);
    if(!running()) onCue(null);
  }

  function findVoices(){
    if(running()) return;
    if(!tts){
      $('vinfo').textContent='このブラウザーは英語の読み上げに対応していません。';
      setMode('error','下の「音声の設定・放送台本」から台本を利用できます。');
      return;
    }
    let all=[];
    try{all=tts.getVoices().filter(v=>/^en(?:[-_]|$)/i.test(v.lang));}catch{}
    const local=all.filter(v=>v.localService);
    voices=local.length?local:all;
    for(const [name,match] of [['roleA',/Zira|Samantha|Victoria|Karen|Susan|Aria|Jenny|Serena|Female/i],['roleB',/David|Daniel|Mark|Alex|Tom|Guy|Aaron/i]]){
      const s=$(name),old=s.value;
      s.replaceChildren(...voices.map(v=>new Option(v.name+' ('+v.lang+')',v.voiceURI)));
      if(!voices.length) s.append(new Option('標準音声（英語）',''));
      else{
        const others=voices.filter(v=>name==='roleA'||v.voiceURI!==$('roleA').value);
        const pick=voices.find(v=>v.voiceURI===old)||others.find(v=>match.test(v.name))||others.find(v=>/^en-US/i.test(v.lang))||others[0]||voices[0];
        s.value=pick.voiceURI;
      }
    }
    available=true;
    $('vinfo').textContent=local.length?'端末内の英語音声を'+voices.length+'件確認しました。':all.length?'ブラウザー提供の英語音声を使います。音声の合成に通信を使う場合があります。':'ブラウザーの標準英語音声を試します。聞こえない場合は端末の英語音声を確認してください。';
    if(mode==='idle'||mode==='error') setMode('idle','絵や選択肢を確認してから再生してください。');
  }
  function stopTimers(){
    runID++;
    clearTimeout(timeout);
    clearTimeout(guard);
    clearInterval(countdown);
    deadline=0;
    remaining=0;
    if(active&&tts){
      active.onend=active.onerror=active.onstart=null;
      active=null;
      tts.cancel();
    }
    $('countdown').textContent='';
  }
  function stop(){
    if(!running()) return;
    stopTimers();
    $('meter').value=0;
    setMode('idle','停止しました。次の再生は選択範囲の先頭からです。');
  }
  function fail(){
    stopTimers();
    setMode('error','英語音声を再生できません。下の「音声の設定・放送台本」を確認してください。');
    $('voiceBox').open=true;
  }
  function speak(text,speaker,id,after){
    if(id!==runID) return;
    const u=active=new SpeechSynthesisUtterance(text);
    const v=role[speaker];
    if(v) u.voice=v;
    u.lang=v?.lang||'en-US';
    const pace=Number($('pace').value);
    const windows=/Microsoft (David|Mark|Zira)\b/i.test(v?.name||'');
    const normal=windows?(speaker==='guide'?.80:/Mark/.test(v.name)?.43:.53):.78;
    u.rate=Math.round(normal*pace*100)/100;
    u.pitch=role.A===role.B?(speaker==='A'?1.08:speaker==='B'?.90:1):1;
    u.onend=()=>{
      if(id!==runID||u!==active) return;
      clearTimeout(guard);
      active=null;
      after();
    };
    u.onerror=()=>{if(id===runID&&u===active) fail();};
    guard=setTimeout(()=>{if(id===runID&&u===active) fail();},Math.max(23000,12000+text.length*250));
    try{tts.speak(u);}catch{fail();}
  }
  function wait(ms,id,after){
    if(id!==runID) return;
    if(ms<=0) return after();
    deadline=Date.now()+ms;
    if(ms>=2000){
      const tick=()=>$('countdown').textContent='あと '+Math.max(0,Math.ceil((deadline-Date.now())/1000))+' 秒';
      tick();
      countdown=setInterval(tick,210);
    }
    timeout=setTimeout(()=>{
      if(id!==runID) return;
      deadline=0;
      clearInterval(countdown);
      $('countdown').textContent='';
      after();
    },ms);
  }
  function run(id,rest=0){
    if(id!==runID) return;
    $('meter').value=index;
    if(index===list.length){
      setMode(mode==='trial'?'idle':'done',mode==='trial'?'テスト終了。準備ができたら再生してください。':'再生が終わりました。解答を確認しましょう。');
      return;
    }
    const item=list[index];
    if(item.part&&currentPart!==item.part){
      currentPart=item.part;
      onPart(currentPart);
    }
    status(item.title);
    if(item.part) onCue(item);
    const next=()=>{if(id===runID){index++;run(id);}};
    const gap=()=>wait(1000*item.pause,id,next);
    if(rest>0) wait(rest,id,next);
    else if(item.text) speak(item.text,item.role,id,gap);
    else gap();
  }
  function start(trial=false,review=null){
    const selection=$('scope').value;
    if(!available||running()) return;
    stopTimers();
    const pick=name=>voices.find(v=>v.voiceURI===$(name).value)||voices[0];
    const A=pick('roleA'),B=pick('roleB');
    role={A,B,guide:voices.find(v=>v!==A&&v!==B&&/^en-US/i.test(v.lang))||B};
    list=review || (trial?[
      {role:'A',text:'Hello. Can you hear me clearly?',pause:.45,title:'音声テスト中'},
      {role:'B',text:'Yes, I can. Thank you.',pause:0,title:'音声テスト中'}
    ]:timeline.filter(cue=>selection==='0'||String(cue.part)===selection));
    // ネットワーク音声やモバイルでは長い発話を文末で区切る。
    if(!trial) list=list.flatMap(cue=>{
      const v=role[cue.role];
      if(cue.text.length<142||v?.localService&&/Microsoft (David|Mark|Zira)\b/i.test(v.name)) return [cue];
      const lines=cue.text.replace(/([.!?])\s+/g,'$1\n').split('\n');
      return lines.map((text,i)=>({...cue,text,pause:i===lines.length-1?cue.pause:.18}));
    });
    currentPart=0;
    index=0;
    $('meter').max=list.length;
    $('meter').value=0;
    setMode(trial?'trial':'playing','再生準備中');
    // 冒頭の確認時間がある場合にも、再生ボタンを押した時点で端末に音声操作を伝える。
    if(!list[0].text && (!A||!A.localService||/iPhone|iPad|Android/i.test(navigator.userAgent))){
      try{const init=new SpeechSynthesisUtterance(' ');init.lang='en-US';init.volume=0;tts.speak(init);}catch{}
    }
    run(runID);
  }
  $('play').onclick=()=>{
    if(mode==='playing'){
      const rest=deadline?Math.max(1,deadline-Date.now()):0;
      stopTimers();
      remaining=rest;
      setMode('paused','一時停止中'+(rest?'':'（再開時は今の発話の先頭から）'));
    }else if(mode==='paused'){
      const rest=remaining;
      remaining=0;
      setMode('playing','再開');
      run(runID,rest);
    }else start();
  };
  $('stop').onclick=stop;
  $('trial').onclick=()=>start(true);
  $('voiceRefresh').onclick=findVoices;
  $('scope').onchange=()=>{
    if($('scope').value!=='0') onPart(Number($('scope').value),false);
    $('meter').value=0;
    if(available) setMode('idle','再生範囲を選びました。');
  };
  if(tts) tts.addEventListener?.('voiceschanged',findVoices);
  findVoices();
  setTimeout(()=>{if(!voices.length) findVoices();},1500);
  window.addEventListener('pagehide',stop);
  return {stop,available:()=>available&&!running(),playReview(rows){
    if(rows.length) start(false,rows);
  },playPart(part){
    if(running()||!available) return;
    $('scope').value=String(part);
    gotoTop($('deck'));
    start();
  }};
}
