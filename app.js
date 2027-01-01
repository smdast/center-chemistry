const $=s=>document.querySelector(s),main=$('main'),dialog=$('dialog'),cats=['物質の構造・状態','反応・平衡','無機化学','有機化学','高分子化合物'],tabs=['分野別演習','復習ノート','学習記録'],modes=['すべて','未回答','要復習','保存済み','過去の誤答','正解済み'],key='chem.study.v1'
questions.sort((a,b)=>b.id.slice(0,2)-a.id.slice(0,2)||a.id.split('-')[1]-b.id.split('-')[1]||a.id.split('-')[2]-b.id.split('-')[2])
let db={},tab=0,cat=-1,year='',mode=0,topic='',queue=[],idx=0,q,picks=[],graded=false
const warn=()=>$('#warn').textContent='記録を保存できません。ブラウザの保存設定を確認し、記録をダウンロードしてください。'
let storageKey=key
try{storageKey=localStorage.getItem(key+'.active')||key;db=readRecords(storageKey)}catch{warn()}
function save(){try{db=combine(db,readRecords(storageKey));localStorage.setItem(storageKey,JSON.stringify(db));driveSync.changed()}catch{warn()}}
const rec=x=>db[x.id]??={log:[],star:false},log=x=>rec(x).log,last=x=>log(x).at(-1),wrong=x=>last(x)?.ok===false,star=x=>rec(x).star,correct=x=>last(x)?.ok===true
const info=x=>{let [y,g,n]=x.id.split('-');return '20'+y+'年　第'+g+'問　解答 '+n+(x.a.length>1?'–'+(+n+x.a.length-1):'')}
const pct=(a,b)=>b?Math.round(a/b*1000)/10:0
const progress=arr=>`<div class="track"><i style="width:${pct(arr.filter(correct).length,arr.length)}%"></i></div>`
const fmt=t=>new Date(t).toLocaleDateString('ja-JP',{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'})
const opts=(items,active)=>items.map(([value,text])=>`<option value="${value}" ${value==active?'selected':''}>${text}</option>`).join('')
$('.gear').innerHTML=icon('gear')
function head(){
 $('nav').innerHTML=tabs.map((s,i)=>`<button class="${tab==i?'active':''}" onclick="home(${i})">${icon(['book','back','chart'][i])}${s}${i===1&&questions.some(wrong)?'<b>'+questions.filter(wrong).length+'</b>':''}</button>`).join('')
}
function home(i=tab){tab=i;cat=-1;year=topic='';mode=i===1?2:0;dashboard();scrollTo(0,0)}
function dashboard(){
 head();q=null
 const done=questions.filter(last).length,good=questions.filter(correct).length,miss=done-good,all=questions.length
 main.innerHTML=`<section class="hero"><div><div class="eyebrow">センター試験　／　化学Ⅰ・化学　 2011 – 2020</div><h1>${tabs[tab]}</h1><p>${['分野を選んで、過去問を一問ずつ解いてみましょう。','正解すると「要復習」から外れます。過去の誤答はいつでも解き直せます。','同じ問題に何度挑戦しても、すべての解答が記録されます。'][tab]}</p></div><div class="summary"><div class="ring" style="--p:${100*done/all}%"><strong>${pct(done,all)}%</strong></div><div>回答済み<strong>${done}<small> / ${all}</small></strong></div><div>正解済み<strong>${good}</strong></div><button onclick="home(1)">要復習<strong>${miss}</strong></button></div></section>`
 if(tab===2){stats();return}
 if(tab===0)main.innerHTML+=`<div class="quick">${done<all?`<button class="primary" onclick="freshPractice()">未回答から始める ${icon('arrow')}</button>`:''}<div class="bar"><h2>分野を選ぶ</h2><button onclick="home(0);$('#list').scrollIntoView()">全問題を見る ${icon('arrow')}</button></div></div>`
 if(tab===0)main.innerHTML+='<section class="cards">'+cats.map((s,i)=>{
 let a=questions.filter(x=>x.c===i)
 return `<button onclick="setCat(${i})" style="--bg:${colors[i]};--ink:${ink[i]}" aria-pressed="${cat===i}"><div class="drawing"><span>0${i+1}</span>${art(i)}</div><div class="pad"><h3>${s}${icon('arrow')}</h3><small>正解済み　${a.filter(correct).length} / ${a.length} 問</small>${progress(a)}</div></button>`
 }).join('')+'</section>'
 main.innerHTML+='<section id="list"></section>';listing()
}
function setCat(i){cat=cat===i?-1:i;topic='';dashboard();if(innerWidth<850)$("#list").scrollIntoView()}
function listing(){
 const eligible=questions.filter(x=>cat<0||x.c===cat)
 const test=[()=>true,x=>!last(x),wrong,star,x=>log(x).some(z=>!z.ok),correct][mode]
 queue=eligible.filter(x=>(!year||x.id.startsWith(year))&&(!topic||topic===x.t)&&test(x))
 const choices=tab===1?[2,3,4]:[0,1,2,3,4,5]
 $('#list').innerHTML=`
 ${tab===1?'<div class="chips">'+choices.map(i=>`<button class="${mode===i?'selected':''}" onclick="mode=${i};listing()">${modes[i]}　${questions.filter([null,null,wrong,star,x=>log(x).some(z=>!z.ok)][i]).length}</button>`).join('')+'</div>':''}
 <div class="bar"><h2>${cats[cat]||'すべての分野'} <small>${queue.length} 問</small></h2><div class="actions"><button onclick="start(0,true)" ${queue.length?'':'disabled'}>ランダム</button><button class="primary" onclick="start()" ${queue.length?'':'disabled'}>演習を始める ${icon('arrow')}</button></div></div>
 <div class="filters">
 <select aria-label="分野" onchange="cat=+this.value;topic='';dashboard()">${opts([[-1,'全分野'],...cats.map((c,i)=>[i,c])],cat)}</select>
 <select aria-label="単元" onchange="topic=this.value;listing()">${opts([['','全単元'],...[...new Set(eligible.map(x=>x.t))].sort((a,b)=>a.localeCompare(b,'ja')).map(t=>[t,t])],topic)}</select>
 <select aria-label="年度" onchange="year=this.value;listing()">${opts([['','全年度'],...range(10).map(i=>[20-i,(2020-i)+'年'])],year)}</select>
 ${tab===0?`<select aria-label="解答状況" onchange="mode=+this.value;listing()">${opts(choices.map(i=>[i,i?modes[i]:'全解答状況']),mode)}</select>`:''}
 </div><div class="sheet">${queue.map((x,i)=>`<div class="row"><button class="open" onclick="start(${i})"><span class="tag" style="background:${colors[x.c]}">${cats[x.c]}</span><strong>${x.t}</strong><span class="meta">${info(x)}</span><span class="status ${wrong(x)?'bad':correct(x)?'good':''}">${wrong(x)?'要復習':correct(x)?'正解済み':'未回答'}</span></button><button class="mark" aria-label="保存" aria-pressed="${star(x)}" onclick="mark(${i})">${icon('save',star(x))}</button></div>`).join('')||`<div class="empty">${tab===1&&mode===2?'要復習の問題はありません。間違えた問題はここに追加されます。':'条件に合う問題がありません。'}<br><button onclick="home(0)">分野別演習へ</button></div>`}</div>`
}
function mark(i){let x=queue[i];rec(x).star=!star(x);rec(x).starAt=Math.max(Date.now(),(rec(x).starAt||0)+1);save();if(q){let b=$('.mark');b.innerHTML=icon('save',star(q))+(star(q)?'保存済み':'保存');b.setAttribute('aria-pressed',star(q))}else listing()}
function freshPractice(){
 cat=-1;topic=year='';mode=1;listing()
 if(queue.length)start()
}
function jumpLabel(){
 const rect=$('#answers').getBoundingClientRect()
 if(scrollY<5&&rect.bottom<$('.study .actions').getBoundingClientRect().top)return '問題を拡大'
 return scrollY>4&&rect.top<innerHeight-100?'↑ 問題へ':'↓ 解答へ'
}
function jumpTo(){
 if(graded)return show()
 const label=jumpLabel()
 if(label==='問題を拡大')zoom(q.id)
 else if(label==='↑ 問題へ')scrollTo(0,0)
 else $('#answers').scrollIntoView()
}
function updateJump(){
 if(!q||graded||innerWidth>680)return
 const button=$('.jump'),label=jumpLabel()
 if(button&&button.textContent!==label)button.textContent=label
}
addEventListener('scroll',updateJump,{passive:true})
addEventListener('resize',updateJump)
function start(i=0,random=false){
 if(random){for(let j=queue.length-1;j>0;j--){let k=Math.floor(Math.random()*(j+1));[queue[j],queue[k]]=[queue[k],queue[j]]}}
 idx=i;show()
}
function show(){
 q=queue[idx];graded=false;picks=[];scrollTo(0,0)
 main.innerHTML=`<div class="bar exercise"><button onclick="leave()">← 一覧へ</button><b>${idx+1} / ${queue.length} 問</b><button class="mark" aria-pressed="${star(q)}" onclick="mark(idx)">${icon('save',star(q))}${star(q)?'保存済み':'保存'}</button></div>
 <div class="study"><section class="paper"><div class="bar"><div><small>${info(q)}</small><h2>${q.t}</h2></div><button onclick="zoom('t'+q.id.slice(0,2))">原子量表</button><button aria-label="問題を拡大" onclick="zoom(q.id)">${icon('expand')}</button></div><img onclick="zoom(q.id)" src="img/${q.id}.webp" alt="${info(q)} ${q.t}の問題"></section>
 <aside><div id="answers"></div><div id="result" aria-live="polite"></div><div class="actions"><button onclick="idx--;show()" ${idx?'':'disabled'}>前の問題</button><button class="jump" onclick="jumpTo()">↓ 解答へ</button><button class="primary" onclick="next()">${idx+1===queue.length?'一覧に戻る':'次の問題'} ${icon('arrow')}</button></div></aside></div>`
 controls()
 if(typeof window!=='undefined'){
  $('.paper img').addEventListener('load',updateJump)
  updateJump()
 }
}
function leave(){let id=q.id;dashboard();let i=queue.findIndex(x=>x.id===id);document.querySelectorAll('.row')[i]?.scrollIntoView({block:'center'});if(i<0)scrollTo(0,0)}
function next(){if(idx+1===queue.length)leave();else{idx++;show()}}
function controls(){
 let m=q.a.length,num=+q.id.split('-')[2]
 $('#answers').innerHTML=`<h3>${q.u?m+'つ選択（順不同）':m>1?'解答欄ごとに選択':'解答を選択'}</h3>`+range(q.u?1:m).map(i=>
 (m>1&&!q.u?`<small>解答 ${num+i}</small>`:'')+`<div class="grid">${range(q.n).map(j=>{
 let v=String(j+1),on=q.u?picks.includes(v):picks[i]===v,yes=q.u?q.a.includes(v):q.a[i]===v
 return `<button aria-pressed="${on}" class="${graded?(yes?'right':on?'error':''):on?'chosen':''}" onclick="choose(${i},'${v}')" ${graded?'disabled':''}>${v}</button>`
 }).join('')}</div>`).join('')
}
function choose(i,v){
 if(graded)return
 if(q.u){if(picks.includes(v))picks.splice(picks.indexOf(v),1);else picks.push(v)}
 else picks[i]=v
 if(picks.filter(Boolean).length===q.a.length){
 graded=true
 let answer=picks.join(''),ok=(q.u?[...answer].sort().join(''):answer)===(q.u?[...q.a].sort().join(''):q.a)
 log(q).push({id:uid(),time:Date.now(),ok,answer});save();head()
 $('#result').innerHTML=`<div class="feedback ${ok?'good':'bad'}">${ok?'正解！':'不正解'}　正答　${[...q.a].join(' ・ ')}</div><small>あなたの解答　${picks.join(' ・ ')}　／　${log(q).length} 回目</small><h3>考え方</h3><p>${q.e[0]}</p>${diagram(q)}${q.e.slice(1).map(s=>'<div class="formula">'+s+'</div>').join('')}<button onclick="show()">もう一度解く</button>`
 }
 controls()
 if(graded){
  $('.jump').textContent='解き直す'
  $('#result').scrollIntoView({block:typeof window!=='undefined'&&innerWidth<=680?'start':'nearest'})
 }
}
function stats(){
 let events=questions.flatMap(x=>log(x).map(z=>({...z,x}))).sort((a,b)=>b.time-a.time),ok=events.filter(e=>e.ok).length
 main.innerHTML+=`<section class="sheet summaryStats"><div class="bar"><h2>累計 ${events.length} 回　正答率 ${events.length?pct(ok,events.length)+'%':'—'}</h2><button onclick="settings()">記録の管理</button></div>${cats.map((s,i)=>{let a=questions.filter(x=>x.c===i);return `<div style="--ink:${ink[i]}">${s}　${a.filter(correct).length} / ${a.length} 問 正解済み${progress(a)}</div>`}).join('')}</section><h2>解答履歴</h2><div class="sheet">${events.map(({x,time,answer,ok})=>`<button class="history" onclick="queue=[questions.find(x=>x.id==='${x.id}')];start()"><b class="${ok?'good':'bad'}">${ok?'正解':'誤答'}</b><strong>${x.t}</strong><small>${info(x)}</small><small>選択 ${[...answer].join('・')} ／ 正答 ${[...x.a].join('・')}</small><small>${fmt(time)}</small></button>`).join('')||'<div class="empty">まだ解答がありません。</div>'}</div>`
}
function popup(html){$('dialog section').innerHTML=html;dialog.showModal();dialog.scrollTop=0}
function zoom(id){popup(`<img class="zoom" onclick="this.classList.toggle('full')" src="img/${id}.webp" alt="資料の拡大表示">`)}
function settings(){
 popup(`<h2>設定</h2>
 <button onclick="driveSync.panel()">Google同期の設定</button>
 ${matchMedia('(display-mode: standalone)').matches||navigator.standalone?'':`<h3>ホーム画面に追加</h3>
 <button id="installApp" class="primary" onclick="installApp()" ${installEvent?'':'hidden'}>アプリをインストール</button>
 <p>iPhoneではSafariの共有メニュー、AndroidではChromeの「︙」から「ホーム画面に追加」を選べます。</p>`}
 <h3>オフライン演習</h3>
 <p>この端末に問題画像と原子量表を保存します。アプリで使う場合はホーム画面から起動して保存してください。</p>
 <button id="offlineSave" class="primary" onclick="downloadAll()">全問を保存（約16 MB）</button>
 <p role="status" id="offlineStatus"></p>
 <h3>記録の管理</h3><button onclick="backup()">記録をダウンロード</button><p>記録ファイルを読み込むと現在の記録と統合します。同期中はGoogleドライブにも反映されます。</p><input aria-label="記録を読み込む" type="file" accept=".json" onchange="restore(this.files[0])">`)
 checkOffline()
}
function backup(){let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({v:1,db})],{type:'application/json'}));a.download='chem-'+Date.now()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)}
async function restore(file){
 if(!file)return
 const k=storageKey
 try{
  const restored=unpack(JSON.parse(await file.text()))
  if(k===storageKey&&confirm('現在の記録に追加しますか？ 同じ解答履歴は重複しません。')){db=combine(db,restored);save();dialog.close();home(2)}
 }catch{alert('この記録ファイルは読み込めません。')}
}
home(0)
