const colors=['#dfeae3','#fee3ce','#dbe9fa','#f2e2ef','#e8e4fc'],ink=['#27715b','#bd5423','#3267ab','#a33973','#6850aa']
const icons={book:'M12 6Q7 3 2 5V19Q7 17 12 20Q17 17 22 19V5Q17 3 12 6V20',back:'M3 10A9 9 0 1 1 5 18M3 4V10H9M12 7V12L15 14',chart:'M4 20V13M12 20V4M20 20V9',arrow:'M4 12H20M13 5L20 12 13 19',save:'M6 3H18V21L12 17 6 21Z',gear:'M3 7H8M12 7H21M3 17H14M18 17H21M12 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0M18 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0',expand:'M4 10V4H10M14 4H20V10M4 14V20H10M14 20H20V14'}
function icon(i,f=false){return `<svg width="19" height="19" viewBox="0 0 24 24" aria-hidden="true" fill="${f?'currentColor':'none'}" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[i]}"/></svg>`}
function ball(x,y,r,c='currentColor'){return `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/><circle cx="${x-r*.32}" cy="${y-r*.34}" r="${r*.28}" fill="white" stroke="none" opacity=".8"/>`}
const range=n=>Array.from({length:n},(_,i)=>i)
function art(i){
const lattice=range(8).map(j=>[54+50*(j%2)+28*(j>>2),33+46*((j>>1)%2)-16*(j>>2)])
return `<svg class="art" viewBox="0 -9 184 128" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" style="color:${ink[i]}">${[
range(3).map(j=>`<ellipse cx="92" cy="55" rx="58" ry="20" transform="rotate(${60*j-20} 92 55)"/>`).join('')+ball(92,55,11)+ball(39,72,5,'white')+ball(87,9,5,'white')+ball(128,85,5,'white'),
'<path fill="#fff8" d="M76 15H108V22H104V43L135 86Q140 95 128 95H56Q44 95 50 86L80 43V22H76Z"/><path fill="currentColor" d="M70 63Q82 56 94 62T114 63L132 89H53Z"/><path d="M79 21H105M80 34H91M80 41H88M75 51H86"/>'+ball(85,77,4,'white')+ball(100,70,3,'white')+ball(107,81,4,'white')+ball(126,41,4)+ball(136,26,6,'white'),
lattice.map(([x,y],j)=>[1,2,4].map(k=>`<path d="M${x} ${y}L${lattice[j^k].join(' ')}"/>`).join('')).join('')+lattice.map(([x,y],j)=>ball(x,y,8,j%3?'white':'currentColor')).join(''),
'<path d="M53 39L83 22 113 39V73L83 90 53 73Z M59 42L83 29M107 43V69M59 70L83 83M113 39L139 24M53 73L31 85M113 73L139 88" stroke-width="3"/>'+ball(139,24,9)+ball(31,85,6,'white')+ball(139,88,7,'white'),
range(13).map(j=>{let x=26+11*j,y=30*Math.sin(j*Math.PI/6-.7);return `<path d="M${x} ${55+y}V${55-y}" opacity=".6"/>`+ball(x,55+y,5)+ball(x,55-y,5,'white')}).join('')
][i]}</svg>`}
function diagram(q){
let svg='',id=q.id,t=q.t
const line=(d,c='#245f51')=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="2.4" stroke-linejoin="round"/>`
const label=(x,y,s)=>`<text x="${x}" y="${y}" font-size="14" text-anchor="middle" fill="#183b35">${s}</text>`
if(id==='12-4-25'){
 svg=label(160,20,'光を当てると環の二重結合に付加')+line('M120 50L150 32 180 50V86L150 104 120 86Z M120 50L96 37M120 86L96 99M150 32V25M150 104V113M180 50L204 37M180 86L204 99')+label(83,40,'Cl')+label(83,106,'Cl')+label(150,126,'Cl')+label(215,40,'Cl')+label(215,106,'Cl')
 svg=svg.replace('光を当てると環の二重結合に付加','Cl').replace('x="160"','x="150"')
}else if(t==='芳香族'||['12-4-26','13-4-26','15-4-3'].includes(id)){
let subs={'11-4-4':['OH'],'12-4-25':['Cl'],'12-4-26':['OH'],'13-4-26':['NH₂'],'14-4-29':['OH','COOCH₃'],'15-4-3':['OH','','Cl'],'15-4-6':['OH'],'16-4-2':['OH','NO₂'],'17-4-3':['N＝N–Ph','','OH'],'17-4-7':['Cl'],'18-4-5':['OCOCH₃','COOH'],'18-4-6':['OH','COOH'],'19-4-1':['Cl'],'19-4-3':['NH₂'],'20-4-3':['COOH']}[id]||['OH']
svg=line('M112 47L145 28 178 47V85L145 104 112 85Z M118 51L145 36 M171 51V81 M118 81L145 96 M178 47L202 34')+label(212+subs[0].length*4,37,subs[0])
if(subs[1])svg+=line('M178 85L203 98')+label(227,104,subs[1])
if(subs[2])svg+=line('M112 85L86 98')+label(74,105,subs[2])
}else if(t==='異性体'&&['20-4-4','12-4-23','15-4-1','11-4-2'].includes(id)){
let groups={'20-4-4':['CH₃','Cl','H','Br'],'12-4-23':['CH₃','OH','H','CH₃'],'15-4-1':['CH₃','OH','H','C₂H₅'],'11-4-2':['C₂H₅','CH₃','H','i-Bu']}[id]
svg=line('M152 58L120 32 M168 58L200 32 M152 72L120 98 M168 72L200 98')+label(160,70,'C')+groups.map((s,i)=>label(i%2?219:101,i>1?108:30,s)).join('')
}else if(id==='16-7-2'){
 svg=label(86,20,'③ グアニン')+label(233,20,'シトシン')+['O','N–H','N–H'].map((a,i)=>label(110,49+i*32,a)+label(210,49+i*32,['H–N','N','O'][i])+label(160,49+i*32,'⋯⋯⋯')).join('')
}else if(['12-2-8','15-2-1','16-2-1','17-2-1','19-2-1','16-2-2','20-2-2'].includes(id)){
 svg=line('M33 22V114H300 M33 53H96Q124 53 145 21Q160 3 176 25T231 94H295')+label(75,43,'反応物')+label(262,84,'生成物')+label(157,128,'発熱反応のエネルギー変化')+line('M92 53H242M227 58V90L222 83M227 90L232 83','#ce622d')+label(192,78,'放出熱')
}else if(t==='エステル'||t==='けん化'){
 svg=label(160,23,'エステル結合の位置')+label(86,86,'R')+label(136,86,'C')+label(136,46,'O')+label(186,86,'O')+label(238,86,'R′')+line('M96 81H126 M133 71V50M139 71V50 M146 81H176 M196 81H226')+'<rect x="119" y="30" width="85" height="69" rx="9" stroke="#c46034" fill="none"/>'+label(160,121,'酸由来の部分とアルコール由来の部分')
}else if(t==='滴定'&&['12-2-11','14-2-10','14-2-11','20-2-7'].includes(id)){
 svg=line('M46 14V109H295 M49 98Q143 94 148 74T154 45Q155 26 281 18')+label(22,28,'pH')+label(246,126,'滴下量')+label(222,65,'急変する範囲')+line('M135 40H171M135 78H171','#d06438')
 if(id==='12-2-11')svg=svg.replace('M49 98Q143 94 148 74T154 45Q155 26 281 18','M49 24Q143 37 148 54T154 80Q155 98 281 101')
}else if(t==='周期表'){
svg=range(18).map(i=>range(4).map(j=>(j===0&&i>0&&i<17||j<3&&i>1&&i<12)?'':`<rect x="${17+i*16}" y="${30+j*17}" width="14" height="15" rx="2" fill="${i>=2&&i<11?'#df7951':'#4b8978'}"/>`).join('')).join('')+label(160,117,'緑　典型元素　／　橙　遷移元素（第4周期まで）')
}else if(t==='結晶'&&['16-1-2','15-1-3','17-1-3'].includes(id)){
svg=line('M109 15H209V115H109Z M109 15L209 115')+ball(109,15,10)+ball(209,115,10)+ball(159,65,14)+label(236,67,'a')+label(75,67,'対角線 4r')
}else if(t==='状態変化'&&['17-1-5','17-1-6','20-1-2'].includes(id)){
svg=line('M45 15V108H286 M46 104Q96 100 133 70Q194 61 244 16 M133 70L'+(id.startsWith('20')?'119':'142')+' 10')+label(26,20,'圧力')+label(283,125,'温度')+label(86,52,'固体')+label(178,35,'液体')+label(212,90,'気体')+ball(133,70,4)
}else if(t==='電気分解'||t==='電池'){
let b=t==='電池'
svg=line('M45 50V103H275V50M88 77V29H232V77')+label(88,20,b?'負極':'陽極')+label(232,20,b?'正極':'陰極')+label(160,46,'電子 →')+label(88,93,'酸化')+label(232,93,'還元')+label(160,121,b?'放電時':'電源を介して移動')
}else if(t==='アルコール'||t==='ケトン'||t==='アルデヒド'){
svg=label(160,25,'第一級アルコールの酸化')+label(160,49,'R–CH₂OH → R–CHO → R–COOH')+label(160,84,'第二級アルコールの酸化')+label(160,108,'R–CH(OH)–R′ → R–CO–R′')
}else if(t==='糖類'&&['15-6-3','17-7-2','18-7-2','19-7-1','20-7-2'].includes(id)){
let cyclic=id==='15-6-3'
svg=cyclic?line('M110 35L160 12 210 35V95L160 118 110 95Z')+[[110,35],[160,12],[210,35],[210,95],[160,118],[110,95]].map(p=>ball(...p,9)).join('')+label(160,70,'6結合'):ball(90,54,19)+ball(142,54,19)+line('M109 54H123')+label(198,58,'＋ 水 →')+ball(250,54,15)+ball(290,54,15)+label(160,105,'二糖 1 分子 → 単糖 2 分子')
}
return svg?`<svg class="diagram" viewBox="0 0 320 132" color="#24795e">${svg}</svg>`:''
}

export {range,art,diagram,colors,ink,icons}
