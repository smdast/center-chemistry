// Short-lived Google access tokens stay in this tab's session, outside study records.
const driveSync=(()=>{
 const clientId='236295150837-70f1hpujq5ohcas6b4ua57d5flhv32hd.apps.googleusercontent.com'
 const scope='https://www.googleapis.com/auth/drive.appdata'
 const base='https://www.googleapis.com/drive/v3/'
 const upload='https://www.googleapis.com/upload/drive/v3/files'
 const button=$('#cloud'),active=key+'.active'
 let auth=null,connecting=false,running=false,again=false,timer,loadPromise,lastSync='',status='',epoch=0
 const cache=new Map()
 const sessionKey=key+'.googleSession'
 function forget(){
  auth=null
  try{sessionStorage.removeItem(sessionKey)}catch{}
 }
 function remember(a,k){
  try{sessionStorage.setItem(sessionKey,JSON.stringify({k,token:a.token,until:a.until}))}catch{}
 }
 function resume(){
  if(storageKey!==key&&location.origin==='https://smdast.github.io'){
   try{
    const saved=JSON.parse(sessionStorage.getItem(sessionKey))
    if(saved?.k===storageKey&&saved.token&&Number.isFinite(saved.until)&&saved.until>Date.now()){
     auth={token:saved.token,until:saved.until,epoch,verify:true}
     sync()
     return
    }
   }catch{}
  }
  forget()
  announce(storageKey===key?'Google同期':'同期を再開')
  if(storageKey!==key&&navigator.onLine)loadGoogle().catch(()=>{})
 }
 function expire(){
  forget()
  announce('同期を再開')
  if(dialog.open&&$('#syncDetail'))panel()
  else if(navigator.onLine)loadGoogle().catch(()=>{})
 }
 function loadGoogle(){
  if(typeof google!=='undefined'&&google.accounts?.oauth2)return Promise.resolve()
  return loadPromise??=new Promise((resolve,reject)=>{
   const s=document.createElement('script')
   s.src='https://accounts.google.com/gsi/client'
   s.onload=resolve;s.onerror=reject;document.head.append(s)
  }).catch(e=>{loadPromise=null;throw e})
 }
 function announce(s){
  status=s
  button.textContent=s
  const detail=dialog.open?$('#syncDetail'):null
  if(detail)detail.textContent=s+(lastSync?'　最終成功 '+lastSync:'')
 }
 function reset(){
  forget();epoch++;connecting=false;lastSync='';cache.clear();clearTimeout(timer)
 }
 function profile(){
  try{return localStorage.getItem(active)||''}catch{return ''}
 }
 function switchTo(k){
  const value=readRecords(k)
  storageKey=k;db=value
  if(dialog.open)dialog.close()
  home(0)
 }
 function logout(){
  reset()
  localStorage.removeItem(active)
  switchTo(key);announce('Google同期')
 }
 function panel(){
  const linked=storageKey!==key
  popup('<h2>Google同期</h2><p id="syncDetail" role="status"></p><p id="account"></p>'+
   (location.origin!=='https://smdast.github.io'?'<p>同期は<a href="https://smdast.github.io/center-chemistry/">公開サイト</a>で利用できます。ローカルの記録は「記録の管理」から移せます。</p>':
   '<p>同じGoogleアカウントで接続すると、解答履歴・復習対象・保存した問題をGoogleドライブのアプリ専用領域で共有できます。</p>'+
   '<p>接続中は解答・保存のたびに同期します。同じタブでの再読み込み時は有効な接続を復元します。期限切れやアプリの終了後は「同期を再開」を押してください。未送信の記録もまとめて同期します。</p>'+
   (auth?'<button class="primary" id="pull">今すぐ同期</button>':'<button class="primary" id="login">Googleアカウントで接続</button>')+
   (linked?' <button id="logout">ログアウト</button><p>ログアウトすると端末のみの記録に戻ります。未送信の記録は同じアカウントへの再接続時に同期されます。</p>':''))+
   '<p><a href="privacy.html" target="_blank" rel="noopener">プライバシーポリシー</a></p>')
  $('#account').textContent=linked?'同期用の記録　'+(localStorage.getItem(storageKey+'.label')||'Googleアカウント'):'現在はこのブラウザだけに保存しています。'
  announce(status)
  if($('#logout'))$('#logout').onclick=logout
  if($('#pull'))$('#pull').onclick=()=>sync()
  if($('#login')){
   const login=$('#login')
   login.disabled=true
   login.textContent='Google認証を読み込み中…'
   loadGoogle().then(()=>{
    login.textContent=linked?'同期を再開':'Googleアカウントで接続';login.disabled=false;login.onclick=connect
   }).catch(()=>{loadPromise=null;announce('認証の読込失敗');login.textContent='閉じて再度お試しください'})
  }
 }
 async function api(a,url,opts={}){
  if(a.epoch!==epoch)throw Error('cancel')
  const response=await fetch(url,{...opts,headers:{Authorization:'Bearer '+a.token,...opts.headers},cache:'no-store',signal:AbortSignal.timeout(30000)})
  if(!response.ok)throw Error(String(response.status))
  return response.json()
 }
 function connect(){
  if(connecting||auth)return
  const previous=profile()
  const email=previous&&localStorage.getItem(previous+'.label')
  const hint=email&&email.includes('@')?{login_hint:email}:{}
  connecting=true
  const generation=++epoch
  announce('接続中…')
  const failed=()=>{if(generation===epoch){connecting=false;announce('接続できませんでした')}}
  try{
   google.accounts.oauth2.initTokenClient({
    client_id:clientId,scope,...hint,include_granted_scopes:false,error_callback:failed,
    callback:async res=>{
     if(generation!==epoch)return
     if(!res.access_token||res.error)return failed()
     const a={epoch:generation,token:res.access_token,until:Date.now()+Number(res.expires_in)*1000-30000}
     try{
      const {user}=await api(a,base+'about?fields=user(permissionId,emailAddress,displayName)')
      if(generation!==epoch)return
      if(!user?.permissionId)throw Error('user')
      const k=key+'.drive.'+user.permissionId,label=user.emailAddress||user.displayName||'選択したGoogleアカウント'
      if(previous&&previous!==k){
       connecting=false;announce('アカウントを確認')
       panel()
       $('#syncDetail').textContent='前回と異なるアカウントです。切り替える場合はログアウトしてください。'
       return
      }
      const guest=readRecords(key)
      let value=readRecords(k)
      if(Object.keys(guest).length&&!localStorage.getItem(k+'.imported')){
       if(confirm(label+' にこの端末の未ログイン時の学習記録もコピーしますか？ キャンセルすると、アカウントの記録だけで続けます。')){
        value=combine(value,guest)
       }
       localStorage.setItem(k,JSON.stringify(value))
       localStorage.setItem(k+'.imported','1')
      }
      localStorage.setItem(k+'.label',label)
      localStorage.setItem(active,k)
      if(previous===k){
       if(dialog.open&&$('#syncDetail'))dialog.close()
      }else switchTo(k)
      auth=a;remember(a,k);connecting=false;sync()
     }catch{failed()}
    }
   }).requestAccessToken({prompt:previous?'':'select_account'})
  }catch{failed()}
 }
 function updateUI(){
  if(!q)dashboard()
  else{
   head()
   const m=$('.mark')
   if(m){m.innerHTML=icon('save',star(q))+(star(q)?'保存済み':'保存');m.setAttribute('aria-pressed',star(q))}
  }
 }
 async function files(a){
  let pageToken='',all=[]
  do{
   const params=new URLSearchParams({spaces:'appDataFolder',q:"trashed = false and name contains 'chem-v1-'",fields:'nextPageToken,files(id,name,version)',pageSize:'100'})
   if(pageToken)params.set('pageToken',pageToken)
   const data=await api(a,base+'files?'+params)
   all.push(...data.files);pageToken=data.nextPageToken
  }while(pageToken)
  return all
 }
 async function write(a,own,name,json){
  if(own)return api(a,upload+'/'+encodeURIComponent(own.id)+'?uploadType=media',{method:'PATCH',headers:{'Content-Type':'application/json'},body:json})
  const boundary='chem_'+uid()
  const body=['--'+boundary,'Content-Type: application/json; charset=UTF-8','',JSON.stringify({name,parents:['appDataFolder']}),'--'+boundary,'Content-Type: application/json','',json,'--'+boundary+'--',''].join('\r\n')
  return api(a,upload+'?uploadType=multipart',{method:'POST',headers:{'Content-Type':'multipart/related; boundary='+boundary},body})
 }
 // Each browser owns one file. Devices never replace one another's snapshots.
 async function cycle(a,k){
  const valid=()=>a===auth&&storageKey===k&&profile()===k
  if(!valid())return
  if(a.verify){
   const {user}=await api(a,base+'about?fields=user(permissionId)')
   if(!valid())return
   if(!user?.permissionId||key+'.drive.'+user.permissionId!==k)throw Error('401')
   a.verify=false
  }
  const device=localStorage.getItem(k+'.device')||uid()
  localStorage.setItem(k+'.device',device)
  const name='chem-v1-'+device+'.json',list=await files(a)
  const snapshots=[]
  for(const file of list){
   if(!valid())return
   let cached=cache.get(file.id)
   if(!cached||!file.version||cached.version!==file.version){
    const value=unpack(await api(a,base+'files/'+encodeURIComponent(file.id)+'?alt=media'))
    if(!valid())return
    cached={version:file.version,value};cache.set(file.id,cached)
   }
   snapshots.push(cached.value)
  }
  if(!valid())return
  const before=JSON.stringify(combine(db)),remote=combine(...snapshots)
  const merged=combine(db,readRecords(k),remote)
  const json=JSON.stringify(merged)
  localStorage.setItem(k,json)
  db=merged
  if(before!==json)updateUI()
  const own=list.find(f=>f.name===name)
  if(!own||json!==JSON.stringify(remote)){
   const saved=await write(a,own,name,JSON.stringify({v:1,db:merged}))
   if(!valid())return
   const verified=unpack(await api(a,base+'files/'+encodeURIComponent(saved.id)+'?alt=media'))
   if(JSON.stringify(verified)!==json)throw Error('readback')
  }
  if(!valid())return
  lastSync=new Date().toLocaleTimeString('ja-JP')
  if(json!==JSON.stringify(combine(db))){again=true;return}
  announce('同期済み')
 }
 async function sync(){
  if(!auth)return
  if(running){again=true;return}
  if(Date.now()>=auth.until){expire();return}
  if(!navigator.onLine){announce('オフライン');return}
  const a=auth,k=storageKey
  running=true;announce('同期中…')
  try{
   if(navigator.locks)await navigator.locks.request(k,()=>cycle(a,k))
   else await cycle(a,k)
  }catch(e){
   if(auth===a){
    if(e.message==='401')expire()
    else announce(e.message==='403'?'権限を確認':'同期待ち・再試行')
   }
  }finally{running=false;if(again){again=false;sync()}}
 }
 function changed(){
  if(!auth)return
  announce('同期待ち');clearTimeout(timer);timer=setTimeout(sync,450)
 }
 button.onclick=()=>{
  if(!auth&&status==='同期を再開'&&navigator.onLine&&typeof google!=='undefined'&&google.accounts?.oauth2)connect()
  else panel()
 }
 addEventListener('online',sync)
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync()})
 addEventListener('storage',e=>{
  if(e.key===active||e.key===null){
   reset()
   const k=profile()
   switchTo(k||key);resume()
  }else if(e.key===storageKey){
   db=combine(db,readRecords(storageKey));updateUI()
  }
 })
 setInterval(()=>{if(!document.hidden)sync()},60000)
 resume()
 return {changed,panel}
})()
