/* Offline UI. Narrative strings come from the unmodified manuscript via content.js. */
(()=>{'use strict';
const E=SNEngine,C=SNContent,$=id=>document.getElementById(id),audio=new SNAudio();
const REVIEW=false;const PK=REVIEW?'silent-night/review/profile/v1':'silent-night/profile/v1',SK=REVIEW?'silent-night/review/slots/v1':'silent-night/slots/v1';let p=E.profile(),slots={},r=null,titleMode=true,flash=false,toastTimer,mediaTimer,activePanel='',returnFocus=null,elapsed=Date.now(),lastArt='',autoCheckpoint=null;
const safeJSON=(v,f)=>{try{return JSON.parse(v)||f}catch{return f}};
try{const v=safeJSON(localStorage.getItem(PK),null);if(v?.schemaVersion===1&&Array.isArray(v.completedEndings)&&Array.isArray(v.committedRuns)){p={...p,...v,settings:{...p.settings,...v.settings}};}slots=safeJSON(localStorage.getItem(SK),{});}catch{toast('저장을 사용할 수 없습니다. 이번 플레이는 계속할 수 있고 저장 파일을 내보낼 수 있습니다.');}
if(!p.settings.uiVersion){if(p.settings.fontSize===18)p.settings.fontSize=15;p.settings.uiVersion=5;}p.settings.timers=false;
let reviewHistory=[];if(REVIEW){try{reviewHistory=safeJSON(localStorage.getItem('silent-night/review/history'),[]).filter(x=>!E.loadSlot(JSON.stringify(x)).error).slice(-40);}catch{}}
function saveReviewHistory(){try{localStorage.setItem('silent-night/review/history',JSON.stringify(reviewHistory));}catch{}}
function reviewTools(){if(!REVIEW)return;document.body.classList.add('review-mode');let bar=document.getElementById('reviewBar');if(!bar){document.body.classList.add('review-mode');bar=document.createElement('aside');bar.id='reviewBar';bar.setAttribute('aria-label','검수 도구');const text=document.createElement('b');text.id='reviewLabel';bar.append(text);const undo=document.createElement('button');undo.id='reviewUndo';undo.textContent='선택 되돌리기';undo.onclick=()=>{const saved=reviewHistory.pop();if(!saved)return;const loaded=E.loadSlot(JSON.stringify(saved));if(loaded.error){toast(loaded.error);return;}closeEncounter();if($('dialog').open)$('dialog').close();r=loaded.run;titleMode=false;autoCheckpoint=E.slot(r);saveReviewHistory();autosave();render();};bar.append(undo);const reset=document.createElement('button');reset.textContent='시작점 다시';reset.onclick=()=>{try{const loaded=E.loadSlot(localStorage.getItem('silent-night/review/start'));if(loaded.error)throw Error(loaded.error);closeEncounter();if($('dialog').open)$('dialog').close();r=loaded.run;titleMode=false;reviewHistory=[];saveReviewHistory();autoCheckpoint=E.slot(r);autosave();render();}catch{toast('검수실에서 시작점을 다시 골라 주세요.');}};bar.append(reset);const skip=document.createElement('button');skip.id='reviewSkip';skip.textContent='선택지까지';skip.onclick=()=>{if(!r||r.ending)return;skipReading=true;const page=Math.max(0,(block()?.pages?.length||1)-1);applyResult(E.transition(r,{type:'page',page},C.map),{type:'page',page});};bar.append(skip);const home=document.createElement('a');home.href='review.html';home.textContent='검수실';bar.append(home);const details=document.createElement('details');details.innerHTML='<summary>진행 안내</summary><p id="reviewHint"></p>';bar.append(details);document.body.append(bar);}document.body.style.setProperty('--review-bar-height',Math.max(54,bar.getBoundingClientRect().height)+'px');let context={};try{context=safeJSON(localStorage.getItem('silent-night/review/context'),{});}catch{}document.getElementById('reviewLabel').textContent='검수 중 · '+(C.endings.find(e=>e.id===r?.ending)?.name||C.blocks[r?.scene]?.title||context.label||'장면 선택');document.getElementById('reviewUndo').disabled=!reviewHistory.length;document.getElementById('reviewHint').textContent=(context.hint||'선택 되돌리기로 직전 갈림길을 비교하세요.')+(r?' 현재 '+(room(E.pageRoom(r))?.name||''):'');}
function write(){try{localStorage.setItem(PK,JSON.stringify(p));localStorage.setItem(SK,JSON.stringify(slots));return true}catch{toast('자동 저장을 사용할 수 없습니다. 저장 창에서 JSON 파일을 내보내세요.');return false}}

function pageKey(){return r.scene+':'+r.performanceStep+':'+r.page+':'+(r.flags.inlineDialogue?.text||'')}
function bookmark(){
 const data=E.slot(r);
 data.reader={part:readingKey===pageKey()?readingPart:0,flash:!!flash};
 return data;
}
function restoreReader(data){
 readingKey=pageKey();skipReading=false;
 const part=data?.reader?.part;
 readingPart=Number.isSafeInteger(part)&&part>=0?part:0;
 flash=data?.reader?.flash===true;
 heardPages.clear();
}
function saveTime(raw){
 const date=new Date(raw);
 if(!Number.isFinite(date.getTime()))return '';
 return new Intl.DateTimeFormat('ko-KR',{timeZone:'Asia/Seoul',month:'short',day:'numeric',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(date);
}
function autosave(){if(!r||titleMode)return;if(!danger())autoCheckpoint=bookmark();slots.auto=autoCheckpoint||E.slot(r);write();}
function danger(){return r&&!r.travel&&['C106','C201–C203','C304','C507'].includes(r.scene)&&!r.ending;}
function cleanObsoleteLine(text){return String(text??'').split('\n').filter(line=>!/^\s*[“”"']?손[.。]?[“”"']?\s*$/.test(line)).join('\n');}
function escape(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function toast(s){let el=$('toast');if(!el){el=document.createElement('div');el.id='toast';el.setAttribute('role','status');document.body.append(el);}el.textContent=s;el.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.hidden=true,6500);}
function button(text,fn,parent,cls=''){const b=document.createElement('button');b.textContent=text;b.type='button';b.className=cls;b.onclick=e=>{if(e.detail>1)return;fn();};(parent||$('choices')).append(b);return b;}
const artFor={instrument_store:'instrumentStore',ensemble_room:'ensembleRoom',bio_room:'piano',jeongyo_room:'practice',practice3:'practice',closet:'closet',hall3:'hall',hall2:'hall',hall1:'hall',stairs3:'stairs',stairs2:'stairs',stairs1:'stairs',dance:'mirror',archive:'archive',broadcast:'broadcast',classroom:'classroom',faculty:'faculty',entrance:'entrance',security:'guard',recital:'audience_full',waiting:'waiting',rear_exit:'entrance'};
const itemNames={phone:'휴대전화',pencil:'연필',score:'개인 독주 악보',archive_key:'자료보관실 열쇠',old_ids:'1996년 학생증 두 개'};
const room=id=>C.map.rooms.find(x=>x.id===id),block=()=>{const b=C.blocks[r?.scene];if(r?.scene==='C1X_HALL'&&(r.flags.wanderReturns||0)>0)return {...b,pages:[(r.flags.wanderReturns||0)===1?'아까 열어 둔 문이 닫혀 있었다. 닫혀 있던 문 하나는 조금 열려 있었다.\n정요가 비오 옆에서 걸음을 멈췄다.':'불빛은 줄었는데 복도는 더 길어 보였다.\n비오는 확인한 문을 휴대전화 메모에서 하나씩 짚었다.']};if(r?.scene==='C1X_RETURN'&&(r.flags.wanderReturns||0)>2)return {...b,pages:['같은 복도였다. 이번에는 정요가 먼저 문턱에서 비오를 기다렸다.\n둘은 이미 확인한 문을 지나 창가 쪽을 보았다.']};if(r?.scene==='C201–C203'&&r.flags.fallChoice){const start={help:'정요가 성한 손으로 비오를 끌어당겼다. “여기.” 두 사람은 가까스로 청소도구실에 몸을 구겨 넣었다.',run:'청소도구실 문을 잠갔다. 손잡이 너머에서 비오의 목소리가 속삭였다. “최정요.” 이번에는 정요도 대답하지 않았다.',hide:'교실 앞문을 빠져나와 바로 옆 청소도구실로 숨어들었다. 문 아래로 가느다란 실밥이 나와 있었다. 정요가 남은 소매를 몸 안쪽으로 감췄다.'};return {...b,pages:[start[r.flags.fallChoice],...b.pages.slice(1)]}}if(r?.scene==='C505'&&!r.clues.includes('D10'))return {...b,pages:[b.pages[0]]};if(r?.scene==='C304')return {...b,pages:C.presentation.hallApproach};if(r?.flags.inlineDialogue?.scene===r.scene)return {...b,pages:[r.flags.inlineDialogue.text]};if(r?.scene==='C306–C307'&&r.flags.identityExchange)return {...b,pages:[r.flags.identityExchange.answer]};if(r?.scene==='C204'&&!r.clues.includes('CAM'))return {...b,pages:[b.pages[0],b.pages[1].replace('“저거 우리 아니야?”','정요가 모니터 앞에서 걸음을 멈췄다.')]};if(r?.scene==='C507'&&r.performanceStep===2&&!(E.signalReady(r)))return {...b,pages:['스피커에서 짧은 잡음이 났다. 무대 옆 표시등은 꺼져 있었다.','“방송이 안 나와.”\n정요가 고개를 저었다. “아직 한 마디 남았어.”']};if(r?.scene==='C507_EMPTY'&&r.jeongyo.escaped)return {...b,pages:['옆자리는 비어 있었다. 정요는 문 바깥에서 기다리고 있었다.\n비오는 혼자서 건반에 손을 올렸다.','프로그램에는 아직 정요의 이름이 남아 있었다. 문밖에서 비오를 부르는 목소리가 들렸다.']};if(r?.scene==='C506'&&r.flags.scoreRecovered)return {...b,pages:['비오는 떨어진 악보를 주워 피아노 위에 펼쳤다.\n아직 문은 완전히 닫히지 않았다. 다시 연주할지, 나갈지 결정할 수 있었다.']};if(r?.scene==='C103'){const loops=r.flags.stairLoops||0;return {...b,pages:[loops===0?b.pages[0]:loops===1?'계단 한 층을 내려왔다.\n벽에는 다시 2F라고 쓰여 있었다. 계단참 벽의 금 간 타일까지 같은 자리에 있었다.':'반대편 계단까지 내려왔지만 다시 2층이었다.\n비오는 걸음을 멈췄다. “잠깐만. 저 창문에서 운동장이 보였잖아.”']};}if(r?.scene==='C501–02'&&r.companion==='fake')return {...b,pages:['정요가 거울 앞에서 교복 소매를 내려 주었다. 거울 속 비오의 소매는 저절로 움직이고 있었다.','“저기서 누가 두드리는데.”\n“들어갈 필요 없어.”\n정요가 복도로 통하는 문을 등으로 막았다.']};if(r?.scene==='C501–02'&&r.companion==='none')return {...b,pages:['비오는 혼자 대기실 문에 등을 기댔다. 복도에서 쫓아오던 실내화 소리가 멎었다.','벽 너머에서 의자를 끄는 소리가 났다.\n“강비오. 나 여기 갇혔어.”\n무대로 통하는 커튼이 천천히 벌어졌다.']};if(r?.scene==='C501–02'&&r.flags.rescued&&!r.flags.rescueReturn)return {...b,pages:['“누가 가둔 거야?”\n“네가 부르길래 들어갔어. 돌아보니까 문이 잠겨 있더라.”','둘은 대기실 문을 피해 무대 쪽으로 걸었다. 뒤에서 다시 정요의 목소리가 들렸다.\n“비오야, 여기야.”\n이번엔 둘 다 돌아보지 않았다.']};if(r?.scene==='C501–02'&&r.flags.rescueReturn)return {...b,pages:['“네 목소리를 따라갔더니 저 안에 갇혔어.”\n정요가 무대 쪽을 가리켰다. “가자. 저쪽으로.”']};if(r?.flags.recoveryReturn&&(r.flags.sceneVisits?.[r.scene]||0)>1&&C.recoveryPages[r?.scene])return {...b,pages:C.recoveryPages[r.scene]};if(r?.scene==='C501–02'&&r.companion==='real')return {...b,pages:['정요가 대기실 커튼을 손가락 하나만큼 벌렸다. 무대 위 빈 의자에만 조명이 켜져 있었다. 스피커가 울렸다.\n출연 학생 여러분께서는 무대로 입장해 주시기 바랍니다.']};if(r?.scene==='C507_SOLO'&&r.flags.lastBarSolo&&!r.ending)return {...b,pages:['정요가 자리에서 일어났다. 비오는 왼손을 뻗어 정요가 치던 낮은 음을 짚었다.\n“최정요, 문 열리면 바로 뛰어.”','마지막 마디가 눈앞에 있었다. 문은 아직 닫혀 있었다.\n“비오야, 잠깐만. 나 아직 여기 있어.”']};if(r?.scene==='C509'&&!r.ending)return {...b,pages:[b.pages[0],r.relationshipRestored?'“아까 계속 쳤으면 좋겠다고 했잖아.”\n정요가 가방에서 구겨진 악보를 꺼냈다.\n“그럼 내일도 나와?”':r.flags.silentCare?'정요가 주머니에서 손수건을 꺼냈다.\n“이거 빨아서 줄게. 내일 연습실 나와?”':r.flags.rescueTalk?'“아까 네가 두드린 거, 첫 마디였지?”\n비오가 고개를 끄덕였다.\n“내일도 연습실 나와?”':b.pages[1]]};if(r?.scene==='C508'&&!r.ending)return {...b,pages:r.flags.outsideReturn?b.returnPages:b.doorPages};if(r?.scene==='C301'&&r.flags.recordsSkipped)return {...b,pages:['경비실을 나와 정요와 함께 계단을 올랐다. 복도의 바닥이 오래된 나무로 바뀌어 있었다.\n벽에 붙은 가정통신문의 날짜는 1996년이었다.',...b.pages.slice(1)]};if(r?.scene==='C4A05'&&C.presentation.conversationEcho[r.flags.conversationChoice])return {...b,pages:C.presentation.conversationEcho[r.flags.conversationChoice]};if(r?.scene==='C306–C307'&&!r.choices.includes('C303:broadcast')&&!r.choices.includes('C303P:broadcast'))return {...b,pages:b.withoutBroadcastPages};if(r?.scene==='C4B06–07')return {...b,pages:r.flags.rescueKnown?b.answeredPages:b.unansweredPages};if(['C4A03–04','C4A05'].includes(r?.scene)&&b?.withoutWristPages)return {...b,pages:r.flags.wristMark?b.withWristPages:b.withoutWristPages};if(r?.scene==='C306–C307'&&p.runCount===0&&b){const pages=[...(b.pages||[])];pages[pages.length-1]='비오는 두 사람 사이에 멈춰 섰다.\n아까 함께 있었던 일부터 물어볼 수 있었다.';return {...b,pages};}return r?.scene==='C507'&&b?.beats?{...b,pages:b.beats[Math.min(r.performanceStep,2)]}:b;};
function visualRoom(page=r.page){return r.scene==='C302'&&page>=2?'dark':E.pageRoom({...r,page});}
function setArt(key){if(lastArt===key)return;lastArt=key;$('sceneArt').src=C.art[key]||C.art.hall;$('sceneArt').alt=titleMode?'어두운 소강당의 빈 객석과 피아노':room(r.location)?.name||'학교';$('stage').classList.remove('transition');void $('stage').offsetWidth;$('stage').classList.add('transition');}
function settings(){const s=p.settings;document.body.classList.toggle('reduce-motion',s.reducedMotion);document.body.classList.toggle('high-contrast',s.highContrast);document.body.style.setProperty('--reading-size',s.fontSize+'px');audio.apply(s);}
function showTitle(){clearEndingProgress();$('stage').classList.remove('lit-school','arrival-frame','blackout-hall');titleMode=true;sceneMotion?.stop();sceneMotion=null;motionKey='';document.getElementById('sceneMotion')?.remove();document.getElementById('naturalMotion')?.remove();document.getElementById('planningPhoto')?.remove();$('stage').classList.remove('natural-actors','unlit-corridor','door-window','corridor-glass','planning-photo','creature-visible','escape-running','power-cut');document.getElementById('companionDock')?.remove();document.getElementById('routeRibbon')?.remove();clearInterval(mediaTimer);if($('dialog').open)$('dialog').close();audio.stopScore();$('title').hidden=false;$('play').hidden=true;document.body.className='at-title';settings();$('spots').replaceChildren();$('survivalHUD').replaceChildren();$('soundCaption').textContent='';const warm=p.completedEndings.includes('END_01');setArt(warm?'dawn':p.completedEndings.length?'audience_full':'audience');$('stage').classList.toggle('safe',warm);$('stage').classList.remove('danger');$('titleDate').textContent=warm?'2016 · 12 · 25':'2016 · 12 · 24';$('titleHistory').textContent='NIGHT '+String(p.runCount+1).padStart(2,'0')+'　 /　 FINALE '+String(p.completedEndings.length).padStart(2,'0')+' OF 07';$('clock').textContent=warm?'2016.12.25 00:01':'2016.12.24 23:47';$('resume').disabled=!slots.auto;closeEncounter();}
function start(){r=E.newRun();restoreReader();autoCheckpoint=E.slot(r);flash=false;titleMode=false;autosave();render();audio.scene(r.location,false,false,scorePhase(),titleMode?null:r?.ending);beginSound();}
function beginSound(){if(typeof AudioContext!=='undefined'&&!audio.enabled&&!p.settings.muted)toggleSound();}
function resume(slot='auto',interactive=true){const data=slots[slot];if(!data){toast('저장된 기록이 없습니다.');return;}const loaded=E.loadSlot(JSON.stringify(data));if(loaded.error){toast(loaded.error);return;}r=loaded.run;restoreReader(data);autoCheckpoint=bookmark();titleMode=false;elapsed=Date.now();if($('dialog').open)$('dialog').close();render();audio.scene(r.location,danger(),r.ending==='END_01',scorePhase(),titleMode?null:r?.ending);if(interactive)beginSound();}
const heardPages=new Set();function scorePhase(){return !r||titleMode||r.scene==='C509'||['P01','P02','P03–P04'].includes(r.scene)||r.scene==='P05'&&r.page<2||r.scene==='C104–C105'&&r.page>=6?-1:Math.max(1,r.phase||1)}function pageSounds(){if(!audio.enabled||!r||r.ending||r.travel)return;for(const cue of C.blocks[r.scene]?.cues||[]){const key=r.runId+':'+cue.id;if(cue.page===r.page&&!heardPages.has(key)){heardPages.add(key);audio.playEffect(cue.effect,{level:.8});}}}
let readingKey='',readingPart=0,skipReading=false;
function readingParts(text,limit=115){const atoms=[];for(const line of cleanObsoleteLine(text).split('\n')){let tail=line;while(tail.length>limit){let cut=tail.lastIndexOf(' ',limit);if(cut<limit*.45)cut=limit;atoms.push(tail.slice(0,cut));tail=tail.slice(cut).trimStart();}if(tail)atoms.push(tail);}const result=[];let part=[];for(const atom of atoms){if(part.length&&(part.join('\n').length+atom.length>limit||part.length>=3)){result.push(part.join('\n'));part=[];}part.push(atom);}if(part.length)result.push(part.join('\n'));return result.length?result:[''];}
function beforeNarrative(){if(r.ending||r.travel||!encounter.hidden)return !encounter.hidden;if(r.flags.inlineDialogue?.scene===r.scene)return false;const id=r.scene+':'+r.page;const seen=r.flags.visualSeen||(r.flags.visualSeen={});if(seen[id])return false;let kind='',label='',prompt='';if(r.scene==='P03–P04'&&r.page===1||['C4A01–02','C4B01–03'].includes(r.scene)&&r.page===0){kind='partner';label='정요를 바라본다';prompt=r.scene==='P03–P04'?'문이 열렸다.':'문이 열렸다. 불빛을 등진 정요의 윤곽이 먼저 보였다.';}else if(r.scene==='C306–C307'&&r.page===0){kind='meeting';label='목소리가 들린 쪽을 본다';prompt='“비오야.”';}else if(r.scene==='C104–C105'&&r.page===2){kind='sighting';label='창문 너머를 확인한다';prompt='창문 너머, 복도 끝.';}else if(r.scene==='C301'&&r.page===2&&!r.flags.mirrorChecked){return false;}else if((r.scene==='C2X_CHASE'||r.scene==='C304')&&r.page===1){$('story').textContent='';showPursuit(()=>{seen[id]=true;autosave();render();});return true;}else if(r.scene==='C104–C105'&&r.page===10){$('story').textContent='';showPursuit(()=>{seen[id]=true;runAction({type:'choice',id:'advance'});});return true;}if(!kind)return false;$('story').textContent='';presentEncounter(kind,r.scene==='C301'?'무용실':'복도',prompt,[{label,fn:()=>{seen[id]=true;autosave();render();}}]);return true;}
function firstRush(done){
 const still=p.settings.reducedMotion||window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 const escape={label:'정요와 함께 모퉁이를 돈다',fn:done};
 presentEncounter('ambush','2층 복도','발소리가 끊겼다.',[]);
 const surface=encounter.querySelector('.encounter-visual');
 encounter.style.setProperty('--encounter-art','url("'+C.art.afterHall+'")');
 const cv=document.createElement('canvas'),ctx=cv.getContext('2d'),sheet=new Image();
 surface.append(cv);
 let raf,alive=true,origin,hit=false,ready=false,run=false;
 const finish=()=>{if(!ready&&alive){ready=true;setEncounterActions([escape])}};
 const fallback=setTimeout(finish,2650);
 encounterMotion={stop(){alive=false;cancelAnimationFrame(raf);clearTimeout(fallback);cv.remove()}};
 function paint(now){
 if(!alive)return;
 origin??=now;
 const t=still?1.27:(now-origin)/1000;
 const w=surface.clientWidth,h=surface.clientHeight,d=Math.min(1.5,window.devicePixelRatio||1);
 if(cv.width!==Math.round(w*d)||cv.height!==Math.round(h*d)){cv.width=Math.round(w*d);cv.height=Math.round(h*d)}
 ctx.setTransform(d,0,0,d,0,0);ctx.clearRect(0,0,w,h);
 if(t>.34&&!run){run=true;audio.playEffect(still?'running':'sprint',{level:still?.38:.87,pan:-.66,panTo:.28,rate:1.12})}
 if(t>.59){
 const close=t>=1.62;
 if(close&&!hit){hit=true;audio.playEffect('slam',{level:.53});audio.playEffect('pursuer',{level:.74,pan:.5,panTo:-.7});audio.playEffect('running',{level:.68,loop:true,rate:1.2});$('encounterPrompt').textContent='“뛰어!”';finish()}
 const z=Math.min(1,(t-.59)/.92),lunge=Math.min(1,Math.max(0,(t-1.62)/.215));
 const f=still?2:close?Math.min(3,Math.floor((t-1.62)*15)):Math.floor(9*z+4*z*z)%6;
 const scale=close?1.07+1.63*(1-(1-lunge)**2):.145/(1-.85*z);
 const size=h*scale;
 const x=w*(close?.52-.038*lunge:.48+.033*z)-size*([.443,.452,.456,.471,.454,.45][f]-.5);
 const floor=h*.575+size*.41;
 const y=close?h*(.014-.156*lunge):floor-size*.98;
 ctx.save();
 if(t>1.51&&!close){ctx.fillStyle='#010407';ctx.fillRect(0,0,w,h)}
 else{
 ctx.fillStyle='rgba(0,0,0,.67)';ctx.beginPath();ctx.ellipse(x,floor,size*.22,size*.028,0,0,Math.PI*2);ctx.fill();
 ctx.filter=close?'brightness(.88) contrast(1.12)':('brightness('+(.46+.34*z)+') saturate(.62)');
 ctx.drawImage(sheet,(f%3)*512,Math.floor(f/3)*512,512,512,x-size/2,y,size,size);
 }
 ctx.restore();
 if(close&&t<1.93)surface.style.transform='translate('+Math.sin(t*71)*4+'px,'+Math.cos(t*59)*3+'px) scale(1.04)';
 else surface.style.transform='';
 }
 if(still){finish();return}
 if(t<2.02)raf=requestAnimationFrame(paint);
 else{surface.style.transform='';audio.playEffect('breath',{pan:.75,level:.6})}
 }
 sheet.onload=()=>{if(alive)raf=requestAnimationFrame(paint)};
 sheet.onerror=()=>{encounter.style.setProperty('--encounter-art','url("'+C.art.pursuit+'")');finish()};
 sheet.src='assets/runner25.png';
}


function showPursuit(done){
 if(r.scene==='C104–C105')return firstRush(done);if(r.scene!=='C304'){
 const archive=r.scene==='C2X_CHASE';
 presentEncounter('chase',archive?'자료실 앞':'창가 복도',archive?'쾅. 쾅. 사물함 문이 연달아 닫혔다. 같은 교복을 입은 셋이 등을 보인 채 뒤로 달려왔다. 맨 앞놈의 뒤통수가 비오의 코끝에 닿았다.':'유리창 속에서 비오의 그림자만 먼저 달려갔다.',[{label:archive?'사물함을 걷어차고 옆 복도로 꺾는다':'창에서 떨어져 모퉁이를 돈다',fn:done}]);
 const face=document.createElement('img');face.src=archive?C.art.lockerChase:C.art.glassChase;face.style.objectPosition=archive?'center':'92% center';face.style.cssText=face.style.cssText+';'+'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:4';
 encounter.querySelector('.encounter-visual').append(face);
 
 if(archive){
   face.style.transformOrigin='47% 44%';
   for(const delay of [520,1160,1530])setTimeout(()=>{
     if(face.isConnected&&!encounter.hidden&&r.scene==='C2X_CHASE')audio.playEffect('slam',{level:delay===1530?.72:.45});
   },delay);
   if(!p.settings.reducedMotion)face.animate([
     [0,1,0,.44],[.25,1.04,-1,.58],[.26,1.33,2,.23],[.31,1.29,1,.84],
     [.56,1.34,0,.6],[.58,1.95,-3,.2],[.63,1.83,-2,.9],[.75,1.88,-1,.57],
     [.765,3.52,4,.28],[.81,3.25,1,1],[1,3.34,0,.68]
   ].map(([offset,z,a,v])=>({offset,transform:'scale('+z+') rotate('+a+'deg)',filter:'brightness('+v+')'})),{duration:2000,fill:'forwards'});
 }else if(!p.settings.reducedMotion)face.animate([{transform:'translateX(-3%) scale(1.12)'},{transform:'translateX(-9%) scale(1.2)'}],{duration:1800,fill:'forwards'});
 audio.playEffect('running',{loop:true,level:.6});return}
presentEncounter('rush','방송실 앞','복도의 불이 멀리서부터 하나씩 사라졌다. 마지막 불빛 안으로 검은 것이 밀려들었다. 그 안에서 방금 비오가 삼킨 기침 소리가 났다.',[{label:'방송실 불빛을 향해 뛴다',fn:done}]);mountPursuer()}
function sceneReady(){const pages=block()?.pages||[];return r.page>=pages.length-1;}
function advanceLabel(c){if(c.id!=='advance')return c.label;if(r.flags.recoveryReturn)return (room(E.routes[r.flags.recoveryReturn]?.location)?.name||'이전 장소')+' 돌아가기';return c.label==='다음 장소로 이동'?storyAdvanceLabel():c.label;}
function storyAdvanceLabel(){return {'P01':'연습실을 살펴본다','P02':'복도로 나간다','P03–P04':'정요를 바라본다','P05':'정요의 연습실을 확인한다','C101':'현관으로 내려간다','C102':'다른 출구를 찾아 계단으로 간다','C103':'계단을 벗어나 복도로 간다','C104–C105':'몸을 돌린다','C204':'경비실 컴퓨터로 간다','C205':'챙긴 열쇠로 자료실을 연다','C206':'서류철을 덮는다','C207':'서가에서 천천히 물러난다','C301':'정요와 함께 무용실을 나온다','C302':'휴대전화를 확인한다','C303':'복도로 나간다','C305':'복도로 돌아간다','C4A01–02':'곁에 앉는다','C4A03–04':'말을 꺼낸다','C4A06':'소강당으로 간다','C4B01–03':'휴대전화를 확인한다','C501–02':'무대로 들어간다','C503–04':'프로그램을 집어 든다','C505':'피아노 앞으로 간다','C202_EXIT':'난간 안쪽으로 몸을 낮춰 한 계단씩 내려간다'}[r.scene]||'계속';}
function guidedTask(){if(r.scene==='C505'&&!r.clues.includes('D10'))return ['바닥의 보고서를 집어 든다',()=>showArtifact('D10')];if(r.scene==='P02'&&!r.items.includes('pencil'))return ['소지품을 챙긴다',()=>inspect('bag','가방')];if(r.scene==='C102'&&!r.flags.exitChecked)return ['현관문을 확인한다',()=>inspect('exit','현관문')];return null;}
function render(){if(titleMode||!r)return;clearEndingProgress();reviewTools();document.body.classList.remove('exploring');$('spots').className='';settings();audio.story(r.travel?'TRAVEL':r.scene);$('title').hidden=true;$('play').hidden=false;document.body.classList.remove('at-title');document.body.classList.toggle('ending',!!r.ending);[0,1,2,3].forEach(x=>document.body.classList.toggle('phase-'+x,r.phase===x));document.body.classList.toggle('flashlight-off',!flash);$('stage').classList.toggle('danger',danger());$('stage').classList.toggle('safe',r.ending==='END_01');
 $('stage').classList.toggle('power-cut',r.scene==='P05'&&r.page===0);$('stage').classList.toggle('creature-visible',threatBeat());$('stage').classList.toggle('escape-running',r.scene==='C106');$('stage').classList.toggle('turn-away',r.scene==='C106'&&r.page===0);$('stage').classList.toggle('door-window',r.scene==='C101'&&r.page===2);$('stage').classList.toggle('corridor-glass',r.scene==='C104–C105'&&r.page<=4);$('stage').classList.toggle('planning-photo',r.scene==='C4A_PLAN'&&r.page>=3);const photoVisible=r.scene==='C4A_PLAN'&&r.page>=3;let photo=document.getElementById('planningPhoto');if(photoVisible&&!photo){photo=document.createElement('div');photo.id='planningPhoto';photo.innerHTML='<img alt="찍은 적 없는 트리 사진" src="'+C.art.entrance+'"><span>2016.12.25 · 23:47</span>';$('stage').append(photo);}if(!photoVisible)photo?.remove();const visibleRoom=visualRoom();let key=visibleRoom==='dark'?'dark':artFor[visibleRoom];if(['C104–C105','C106','C304'].includes(r.scene))key='hall';if(threatBeat())key=r.page>=7||r.page===4?'presenceA':'threat';if(r.scene==='C306–C307')key='doubles';if(r.location==='recital'&&!r.ending){key=flash?'crowd':'audience';if(flash)r.flags.audienceObserved=true;}if(r.scene==='C106')key='afterHall';if(r.scene==='C2X_CHASE')key=r.page===0?'afterHall':'lockerChase';if(r.scene==='C304'&&r.page>=1)key='blackTide';if(r.scene==='C104–C105'&&r.page<=4)key='windowCorridor';if(r.scene==='C104–C105'&&r.page===10)key='afterHall';$('stage').classList.toggle('window-view',r.scene==='C104–C105'&&r.page<=4);$('stage').classList.toggle('double-view',r.scene==='C306–C307');if(r.scene==='C101'&&r.page===2)key='practice';if(r.scene==='C301'&&r.page===2)key='mirrorNormal';if(r.scene==='C301'&&r.page>=3)key=C.art.reflection?'reflection':'mirror';if(r.scene==='C202_EXIT')key=r.page===0?'closet':r.page>=3?'stairs':'afterHall';if(r.scene==='C509')key='dawn';if(r.ending)key=r.ending;const early=['P01','P02','P03–P04'].includes(r.scene);
$('stage').classList.toggle('lit-school',early);
$('stage').classList.toggle('arrival-frame',r.scene==='P03–P04'&&r.page>=1);
if(r.scene==='P03–P04')key=r.page===0?'litHall':'arrival';
else if(r.scene==='P05'||key==='hall'&&!early)key='afterHall';
else if(key==='hall'&&early)key='litHall';
if(['C4A01–02','C4B01–03'].includes(r.scene)&&r.page===0)key='outline';
$('stage').classList.toggle('blackout-hall',key==='afterHall');

setArt(key);$('stage').classList.toggle('unlit-corridor',visibleRoom==='dark');
 $('clock').textContent=r.ending==='END_01'?'2016.12.25 00:01':'2016.12.24 23:47';$('locOverlay').textContent=visibleRoom==='dark'?'문 너머 / 암전':(room(visibleRoom)?.floor||1)+'F / '+(room(visibleRoom)?.name||'소강당');$('sceneArt').alt=visibleRoom==='dark'?'빛이 닿지 않는 문 너머':room(visibleRoom)?.name||'학교';$('play').dataset.scene=r.scene;document.body.classList.toggle('identity-answer',r.scene==='C306–C307'&&!!r.flags.identityReplyPending);document.getElementById('routeMarker')?.remove();$('chapter').textContent=({'C4A03–04':'멈춘 대화','C4B06–07':'닫힌 문','C506':'피아노 앞','C507':'마지막 연주','C508':'닫히는 문'})[r.scene]||block()?.title||'그 밤의 기록';$('objective').textContent='';$('flashBtn').textContent=flash?'손전등 ON':'손전등 OFF';for(const id of ['choices','spots','inspectList','pageControls','survivalHUD'])$(id).replaceChildren();$('choices').classList.remove('choice-grid','identity-grid');$('soundCaption').textContent='';document.getElementById('spatialActions')?.remove();document.getElementById('performanceKeys')?.remove();
 updateSceneMotion();renderRouteRibbon();if(r.travel){renderTravel();return;}$('play').dataset.mode='story';if(r.ending){renderEnding();return;}
 const pages=block()?.pages||[],page=Math.min(r.page,Math.max(0,pages.length-1));const bridge=!r.flags.inlineDialogue&&r.lastTransition&&(r.lastTransition.page||0)===page&&r.lastTransition.from!==r.location&&!r.flags.recoveryReturn?arrivalLine():'';const fragmentKey=r.scene+':'+r.performanceStep+':'+page+':'+(r.flags.inlineDialogue?.text||'');if(readingKey!==fragmentKey){readingKey=fragmentKey;readingPart=0;}const parts=readingParts((bridge?bridge+'\n\n':'')+(pages[page]||''),95);if(skipReading){readingPart=parts.length-1;skipReading=false;}readingPart=Math.min(readingPart,parts.length-1);if(beforeNarrative())return;if(audio.enabled&&r.scene==='P05'&&page>=2&&!audio.carolSource)audio.playCarol(false,false,page===2?.75:0);if(r.scene==='C104–C105'&&page>=6&&audio.carolSource){audio.carolSource.stop();audio.carolSource=null}audio.beat(r.scene,r.page);$('story').textContent=parts[readingPart];$('story').setAttribute('aria-live',r.scene==='C306–C307'&&r.flags.identityReplyPending?'polite':'off');$('story').scrollTop=0;pageSounds();if(pages.length){const n=document.createElement('small');n.textContent=(page+1)+' / '+pages.length+(parts.length>1?' · '+(readingPart+1)+' / '+parts.length:'');$('pageControls').append(n);addLog(r.scene+':'+(r.scene==='C507'?r.performanceStep+':':'')+page+':'+readingPart,parts[readingPart]);}
 if(readingPart<parts.length-1){button('계속',()=>{readingPart++;render();if(!danger())autosave();});return;}if(r.scene==='C301'&&page===2&&!r.flags.mirrorChecked){button('거울에 휴대전화 불빛을 비춘다',()=>mirrorSequence());button('정요를 불러 문 쪽으로 물러난다',()=>runAction({type:'choice',id:'avoid-mirror'}));return;}renderWanderKeys();if(r.scene==='C507'){renderPerformanceKeys();drawFinalPoints();}if(page<pages.length-1){button('계속',()=>runAction({type:'page',page:page+1}));return;}
 const task=guidedTask();if(renderExploration(task))return;if(task){button(task[0],task[1]);return;}

 if(r.scene==='C506'){finalStageActions();return;}
 const opts=E.choices(r),identifying=r.scene==='C306–C307'&&!!r.flags.talkingSide&&!r.flags.identityReplyPending;const questions=opts.filter(x=>x.id.startsWith('ask-'));$('choices').classList.toggle('choice-grid',opts.length>=4);$('choices').classList.toggle('identity-grid',identifying);for(const c of opts){const b=button(advanceLabel(c),()=>runAction({type:'choice',id:c.id}));b.dataset.action=c.id;if(identifying){if(['left','right'].includes(c.id)){b.classList.add('identity-commit');b.style.gridColumn='2';b.style.gridRow=String(Math.ceil(questions.length/2)+1);}else if(c.id==='compare-other'){b.classList.add('identity-compare');b.style.gridColumn='1';b.style.gridRow=String(Math.ceil(questions.length/2)+1);}else if(questions.length%2&&c.id===questions[questions.length-1]?.id)b.style.gridColumn='1 / -1';}}
 if(r.scene==='C507'){$('survivalHUD').innerHTML=r.scene==='C507'?'<span>연주 '+(r.performanceStep+1)+' / 3</span><div class="breath"></div>':'<span>'+ (r.scene==='C201–C203'?'문 밖에서 발소리가 멎었다':'뒤에서 발소리가 가까워진다')+'</span>';$('stage').classList.add('encounter-ready');}
}
function explorationTargets(){const spec={
 'P02':[['bag','가방',78,78],['score','악보',58,45],['window','창문',22,35]],
 'C102':[['exit','현관문',51,46],['tree','트리',15,52],['ids','학생증',28,88],['poster','음악회 공지',82,42]],

 'C204':[['cctv','CCTV',47,39],['key','열쇠',21,84]],
 'C205':[['board','컴퓨터',75,45],['cctv','CCTV',47,39]],
 'C206':[['vhs','VHS',87,66],['D01','취소 공문',17,73],['D05','실종 보고서',32,44],['D04','일기',43,55]],
 'C301':[['mirror','거울',65,46]],
 'C305':[['D07','보존 녹음',13,65],...((r.flags.tape33||r.broadcastReady)?[['signal','선택한 녹음',72,60]]:[])],
 'C503–04':[['D08','공연 프로그램',49,66],['seats','객석',28,75],['signal','무대 제어기',79,52]],'C505':[['D10','바닥의 보고서',48,73],['seats','객석',28,64],['signal','무대 제어기',79,50]],
 'C501–02':[],
 };return spec[r.scene]||null;}
function investigationDone(id){if(id==='bag')return r.items.includes('pencil');if(id==='key')return r.items.includes('archive_key');if(id==='cctv')return r.clues.includes('CAM');if(id==='board')return r.clues.includes('D06');if(id==='vhs')return r.clues.includes('D02');if(id==='exit')return !!r.flags.exitChecked;if(id==='cup-route')return !!r.flags.cupCompared;if(id==='mirror')return !!r.flags.mirrorChecked;if(id==='signal')return !!r.flags.signalReviewed;if(id==='register')return r.broadcastReady;if(id==='jeongyo')return r.relationshipRestored;return r.clues.includes(id)||r.inspected.includes(r.location+':'+id);}
function investigateTarget(id,label){if(id==='mirror'){mirrorSequence();return;}if(id==='jeongyo')return;inspect(id,label);}
function primaryTarget(){const ids={P02:'bag',C102:'exit',C204:!r.clues.includes('CAM')?'cctv':'key',C205:'board',C206:'vhs',C301:'mirror',C305:'D07','C503–04':'D08',C505:'D10'};return ids[r.scene];}
function drawExploration(targets,task){$('spots').className='scene-explore';$('spots').setAttribute('aria-label','장면 조사');document.body.classList.add('exploring');const rect=$('stage').getBoundingClientRect(),art=$('sceneArt'),ratio=art.naturalWidth&&art.naturalHeight?art.naturalWidth/art.naturalHeight:16/9,iw=Math.max(rect.width,rect.height*ratio),ih=iw/ratio;for(const [id,label,x,y]of targets){const done=investigationDone(id);const b=button('',()=>investigateTarget(id,label),$('spots'),'scene-point '+(done?'visited ':'')+(task&&id===primaryTarget()?'primary-point ':'')+(y>=70?'above-label ':'')+(x>=80?'near-right ':'')+(x<=20?'near-left':''));b.dataset.target=id;b.title=label;b.setAttribute('aria-label',label+(done?' · 조사함':''));b.style.left=Math.max(9,Math.min(91,(x/100*iw-(iw-rect.width)/2)/rect.width*100))+'%';b.style.top=Math.max(12,Math.min(84,(y/100*ih-(ih-rect.height)/2)/rect.height*100))+'%';b.innerHTML='<span class="point-ring" aria-hidden="true"></span><span class="point-name">'+escape(label)+(done?' <i>확인</i>':'')+'</span>';}
 if(task){const hint=document.createElement('span');hint.className='scene-hint';hint.textContent='빛나는 물건을 눌러 살펴보세요';$('spots').append(hint);const b=button('조사한 뒤 계속',()=>{});b.disabled=true;b.className='awaiting-investigation';b.setAttribute('aria-label','필요한 물건을 조사하면 진행할 수 있습니다');}else for(const choice of E.choices(r))button(advanceLabel(choice),()=>runAction({type:'choice',id:choice.id}));
 if(!$('story').textContent)$('story').textContent='가방과 악보가 남아 있다. 창밖에는 눈이 내린다.';
}
function renderExploration(task){const targets=explorationTargets();if(!targets)return false;if(r.scene==='C501–02'&&r.companion!=='real')return false;drawExploration(targets,task);return true;}
function redrawScenePoints(){if(titleMode||!r||r.ending||!sceneReady()||!encounter.hidden)return;const targets=explorationTargets();if(!targets||r.scene==='C501–02'&&r.companion!=='real')return;$('spots').replaceChildren();$('choices').replaceChildren();drawExploration(targets,guidedTask());}

let sceneMotion=null,encounterMotion=null;
function attachMotion(parent,mode,reduced=p.settings.reducedMotion){const canvas=document.createElement('canvas');canvas.className='motion-canvas';canvas.setAttribute('aria-hidden','true');parent.append(canvas);return new SNMotion(canvas,{mode,reduced});}
let motionKey='';
function threatBeat(){return r?.scene==='C104–C105'&&([2,3,4,6,7,8,9,10].includes(r.page));}
function updateSceneMotion(){const key=titleMode||r.ending||r.travel?'':r.scene==='C104–C105'&&r.page>=7&&r.page<10?'presence':'';if(key&&key===motionKey&&sceneMotion?.alive&&sceneMotion.canvas.isConnected&&sceneMotion.reduced===p.settings.reducedMotion)return;sceneMotion?.stop();sceneMotion=null;document.getElementById('naturalMotion')?.remove();motionKey=key;if(!key)return;const canvas=document.createElement('canvas');canvas.id='naturalMotion';canvas.className='natural-motion-canvas';canvas.setAttribute('aria-hidden','true');$('stage').append(canvas);if(window.SNActors?.Presence)sceneMotion=new window.SNActors.Presence(canvas,{normal:C.art.presenceA,turned:C.art.presenceB,reduced:p.settings.reducedMotion});}
function arrivalLine(){if(['C202_EXIT','C204','C207','C2X_CHASE'].includes(r.scene))return '';if(r.scene==='C509')return '';if(['C501–02','C4B01–03','C4A01–02'].includes(r.scene))return '';const t=r.lastTransition;if(!t)return '';if(r.page===0&&C.sceneBridges[r.scene]&&(r.scene!=='C501–02'||t.from==='practice3')&&!r.flags.signalRecovery)return C.sceneBridges[r.scene];const floors=[room(t.from)?.floor,room(r.location)?.floor];if(floors[0]!==floors[1])return (r.companion==='real'?'정요와 함께 ':'')+floors[0]+'층에서 '+floors[1]+'층으로 '+(floors[0]>floors[1]?'내려왔다. ':'올라왔다. ')+room(r.location).name+' 문 앞에서 걸음을 멈췄다.';return '';}
function renderRouteRibbon(){document.getElementById('routeRibbon')?.remove();if(titleMode||r.ending)return;const bar=document.createElement('div');bar.id='routeRibbon';const loc=room(E.pageRoom(r));const current=document.createElement('b');current.textContent=(loc?.floor||'')+'F · '+(loc?.name||'문 너머');bar.append(current);const path=r.lastTransition?.path||[];if(path.length>1){const line=document.createElement('span');line.textContent=[r.lastTransition.from,...path].map(id=>room(id)?.name).filter(Boolean).join(' → ');bar.append(line);}$('chapter').before(bar);}
function renderTravel(){const target=r.travel.target;r=E.transition(r,{type:'choice',id:'walk'},C.map).run;while(r.travel)r=E.transition(r,{type:'choice',id:'walk'},C.map).run;render();}
function showArtifact(id){if(id==='D07')id='signal';else if(id==='signal'&&r.location==='broadcast'&&(r.flags.tape33||r.broadcastReady))id='savedTape';$('dialog').classList.remove('phone-mode');$('dialog').classList.add('artifact-mode');returnFocus=document.activeElement;activePanel='artifact';clearInterval(mediaTimer);if(!$('dialog').open)$('dialog').showModal();SNArtifacts.show($('panel'),id,{playNote:(freq,delay)=>playInstrument(freq,delay),getRun:()=>r,getFlash:()=>flash,setFlash:value=>{flash=value;},camera:()=>openPanel('phone',{tab:'camera'}),art:C.art,audio,reduced:p.settings.reducedMotion,dialog:$('dialog'),inspect:key=>{if(r.scene==='C305'&&['signal','D07'].includes(key))skipReading=true;const first=key==='D10'&&r.scene==='C505'&&!r.clues.includes(key);runAction({type:'inspect',id:key});if(first){runAction({type:'page',page:1});autosave()}},refresh:()=>{if(r.scene==='C305')skipReading=true;autosave();render();}});if(!$('dialog').open)$('dialog').showModal();}
function finalStageActions(){
 drawFinalPoints();
 const list=E.choices(r);
 function group(second){
 $('choices').replaceChildren();
 for(const c of list.filter(c=>second?['hold-exit','rescue','exit'].includes(c.id):['duet','solo'].includes(c.id))){
 if(second&&c.id==='door'&&list.some(x=>x.id==='hold-exit'))continue;
 if(c.id==='rescue'&&r.companion==='real')continue;
 button(c.label,()=>runAction({type:'choice',id:c.id}))}
 button(second?'건반으로 돌아간다':'연주 순서를 깨거나 출구를 살핀다',()=>group(!second))
 }
 group(false)
}
function drawFinalPoints(){const targets=r.scene==='C507'?[['signal','무대 제어기',80,60]]:[['signal','무대 제어기',80,54],['seats','객석',27,74],['stage-door','비상구',89,33]];$('spots').className='scene-explore';for(const [id,label,x,y]of targets){const b=button('',()=>id==='stage-door'?runAction({type:'choice',id:'door'}):showArtifact(id),$('spots'),'scene-point '+(y>=70?'above-label':''));b.style.left=x+'%';b.style.top=y+'%';b.setAttribute('aria-label',label);b.innerHTML='<span class="point-ring"></span><span class="point-name">'+escape(label)+'</span>';}}
function evidenceDialogue(side){openPanel('detail',{title:side==='left'?'왼쪽 복도':'오른쪽 복도',text:''});const portrait=document.createElement('div');portrait.className='identity-portrait';portrait.dataset.side=side;portrait.style.backgroundImage='url("'+C.art.doubles+'")';$('panel').prepend(portrait);const prompts={memory:'“복도에서 내가 어떻게 했지?”',grip:'정요의 손을 잠깐 잡아 본다',knowledge:'“방송실에서 무슨 얘기 들었어?”',key:'“아까 열쇠, 네가 갖고 있지?”'};for(const [qid,question]of Object.entries(prompts)){if(qid==='key'&&!r.flags.keyEntrusted||qid==='knowledge'&&!r.flags.signalReviewed)continue;const answer=r.flags[side+'_'+qid];if(answer){const exchange=document.createElement('div');exchange.className='evidence-dialogue';exchange.innerHTML='<small>비오</small><p>'+escape(question)+'</p><small>'+ (qid==='key'?'비오가 본 것':'정요')+'</small><p class="'+(qid==='key'?'evidence-observation':'')+'">'+escape(answer)+'</p>';$('panel').append(exchange);}else button(question,()=>{applyResult(E.transition(r,{type:'evidence',side,question:qid},C.map),{type:'evidence'});evidenceDialogue(side);},$('panel'),'panel-button');}button('이 정요와 함께 간다',()=>{$('dialog').close();runAction({type:'choice',id:side});},$('panel'),'panel-button primary');}

function renderSurvivalOverlay(){/* Actions have one location: the bottom choice area. */}
function renderInspect(){redrawScenePoints();}
let instrumentWake=null;async function playInstrument(freq,delay=0,reply=false){if(!audio.enabled){if(!instrumentWake)instrumentWake=toggleSound();await instrumentWake;instrumentWake=null;}audio.note(freq,1.7,-.25,delay);if(reply&&r?.companion==='real')audio.note(freq*1.5,1.5,.48,delay+.14);if(r){r.flags.pianoPlayed=true;}}
function renderWanderKeys(){if(r.scene!=='C1X_ECHO')return;const keys=document.createElement('div');keys.id='performanceKeys';keys.setAttribute('aria-label','합주실 피아노');SNMusic.mount(keys,{reference:false,label:'짧게 소리를 내 보는 피아노',onNote:async(freq,delay)=>{const runId=r.runId;await playInstrument(freq,delay,false);if(r.scene!=='C1X_ECHO'||r.runId!==runId)return;audio.note(freq,.9,-.8,.95);runAction({type:'inspect',id:'wander-key'});}});$('stage').append(keys);}
function renderPerformanceKeys(){const keys=document.createElement('div');keys.id='performanceKeys';keys.setAttribute('aria-label','비오의 피아노 건반');SNMusic.mount(keys,{reference:false,onNote:(freq,delay)=>playInstrument(freq,delay,true),label:'정요와 함께 치는 피아노'});$('stage').append(keys);}
function renderDoubles(){setArt('doubles');}
function cupMark(parent){const mark=document.createElement('div');mark.className='cup-mark';mark.innerHTML='<svg viewBox="0 0 1000 563" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><path d="M476 308 L525 357 M526 309 L477 358"/></svg>';parent.append(mark);return mark;}
function mirrorSequence(){presentEncounter('mirror','무용실 / 거울','휴대전화 불빛이 거울 한가운데 닿아 있다.',[{label:'불빛을 옆으로 옮긴다',hold:true,fn:()=>{encounter.classList.add('reflection-lag');if(encounterMotion?.turn&&!encounter.querySelector('canvas')?.dataset.fallback)encounterMotion.turn();else encounter.style.setProperty('--encounter-art','url("'+C.art.reflection+'")');$('encounterPrompt').textContent='거울 속에서 눈이 마주쳤다.';audio.playEffect('glass',{level:.65});setEncounterActions([{label:'실제 정요를 돌아본다',fn:()=>runAction({type:'inspect',id:'mirror'})},{label:'거울을 휴대전화로 찍는다',fn:()=>openPanel('phone',{tab:'camera'})}]);}},{label:'정요를 불러 문 쪽으로 물러난다',fn:()=>runAction({type:'choice',id:'avoid-mirror'})}]);const surface=encounter.querySelector('.encounter-visual');const canvas=document.createElement('canvas');canvas.className='mirror-flow-canvas';surface.append(canvas);if(window.SNActors)encounterMotion=new window.SNActors.Mirror(canvas,{normal:C.art.mirrorNormal,turned:C.art.reflection,reduced:p.settings.reducedMotion});}
function currentPhotoKey(){if(r.ending)return r.ending;if(r.scene==='C103')return 'stairs';if(!encounter.hidden&&encounter.classList.contains('mirror')||r.scene==='C301'&&r.page>=3)return 'reflection';if(r.location==='recital')return flash?'crowd':'audience';return Object.keys(C.art).find(k=>C.art[k]&&$('sceneArt').getAttribute('src')===C.art[k])||artFor[r.location];}
function captureEvidence(){const key=currentPhotoKey();const archive=r.flags.photoArchive||(r.flags.photoArchive=[]);const signature=key+':'+r.location+':'+(key==='cup'&&r.flags.cupMarked?'marked':'plain');if(!archive.some(x=>x.signature===signature))archive.push({signature,key,location:r.location,marked:!!(key==='cup'&&r.flags.cupMarked)});r.flags['photo_'+r.location]=true;r.flags['photoArt_'+r.location]=key;if(key==='cup'&&r.flags.cupMarked)r.flags.cupPhoto=true;if(key==='reflection'){r.flags.mirrorPhoto=true;runAction({type:'inspect',id:'mirror'});}if(key==='crowd'){r.flags.crowdPhoto=true;r.flags.audienceObserved=true;}autosave();return key==='reflection'?'거울 속 모습이 사진에 남았다.':key==='crowd'?'관객으로 가득 찬 객석을 저장했다. 불을 꺼도 사진은 남는다.':'앨범에 저장했습니다';}
function phoneNotes(body,control){const title=document.createElement('h3');title.textContent='확인한 것';body.append(title);const notes=[];const task=guidedTask();if(task)notes.push('지금 확인할 것: '+task[0]);else{const next=E.routes[r.scene]?.next;if(next&&E.routes[next].location!==r.location&&E.choices(r).filter(x=>!x.id.startsWith('talk-')).length===1)notes.push('다음 목적지: '+room(E.routes[next].location).name);}if((r.flags.wanderRooms||[]).length)notes.push('2층에서 확인한 문: '+r.flags.wanderRooms.map(id=>C.blocks[id]?.title||id).join(' · '));if(r.flags.wanderRouteKnown)notes.push('교무실 옆문에서 창가로 이어지는 복도를 확인했다.');if(r.flags.wanderEchoHeard)notes.push('합주실: 손을 뗀 뒤 같은 음이 복도에서 돌아왔다.');if(r.flags.programmeRead)notes.push('공연 안내: 3층 개인 연습실 / 2층 제3연습실·방송실·자료실·무용실 / 1층 소강당·경비실. 한 대의 피아노로 두 번의 독주.');if(r.flags.mirrorPhoto)notes.push('거울 사진: 실제 정요와 반응이 달랐다.');if(r.clues.includes('CAM'))notes.push('경비실 CCTV: 날짜와 사람 수가 일치하지 않았다.');if(r.clues.includes('D07'))notes.push('방송실 쪽지: “연주가 끝나기 전에.”');if(r.flags.tape33||r.broadcastReady)notes.push('방송실에서 남겨 둔 녹음 · '+(r.flags.tape33||'03'));if(r.flags.crowdPhoto)notes.push('객석 사진: 불빛이 닿았을 때 관객이 가득했다.');if(!notes.length)notes.push('확인한 단서와 촬영한 흔적이 여기에 남는다.');for(const text of notes){const p=document.createElement('p');p.className='phone-note';p.textContent=text;body.append(p);}}

let pendingResult=null;
const encounter=document.createElement('section');encounter.id='encounter';encounter.hidden=true;encounter.setAttribute('role','dialog');encounter.setAttribute('aria-modal','true');encounter.tabIndex=-1;document.body.append(encounter);
function closeEncounter(){encounterMotion?.stop();encounterMotion=null;audio.stopEffects();encounter.hidden=true;document.querySelector('main').removeAttribute('inert');elapsed=Date.now();}
function setEncounterActions(actions){$('encounterActions').replaceChildren();for(const action of actions)button(action.label,()=>{if(!action.hold)closeEncounter();action.fn();},$('encounterActions'));}
function presentEncounter(kind,title,prompt,actions){document.querySelector('main').setAttribute('inert','');encounter.hidden=false;encounter.className=kind+(p.settings.reducedMotion?' still':'');const art=kind==='mirror'?C.art.mirrorNormal:kind==='eye'?C.art.closet:kind==='cup'?C.art.cup:kind==='hand'?C.art.handEmpty:kind==='rush'?C.art.pursuit:kind==='wrist'?C.art.wrist:kind==='partner'?(r.scene==='P03–P04'?C.art.arrival:C.art.outline):kind==='sighting'?C.art.windowCorridor:kind==='meeting'?C.art.doubles:kind==='chase'?(r.scene==='C104–C105'?C.art.presenceFar:r.scene==='C106'?C.art.presenceB:C.art.hall):C.art[artFor[r.location]];encounter.style.setProperty('--encounter-art','url("'+art+'")');encounter.style.setProperty('--eye-art','url("'+C.art.eye+'")');encounter.innerHTML='<div class="encounter-visual" aria-hidden="true"><div class="door-slit"><div class="eye"><i class="iris"><i></i></i></div></div><div class="encounter-person"></div><div class="reflection-light"></div><div class="cup-prop"><i>×</i></div><div class="hand-prop"></div></div><div class="encounter-copy"><small>'+escape(title)+'</small><p id="encounterPrompt"></p><div id="encounterActions"></div></div>';$('encounterPrompt').textContent=prompt;setEncounterActions(actions);encounter.focus();audio.encounter(kind);if(kind==='chase')audio.playEffect('breath',{level:.32,pan:.45});const surface=encounter.querySelector('.encounter-visual');if(kind==='eye'){const blink=document.createElement('img');blink.className='eye-blink-layer';blink.alt='';blink.src=C.art.eyeClosed;surface.append(blink);}if(kind==='hand'){const occlusion=document.createElement('div');occlusion.className='hand-occlusion';const hand=document.createElement('img');hand.className='hand-foreground';hand.alt='';hand.src=C.art.handLayer;occlusion.append(hand);surface.append(occlusion);}if(kind==='chase'&&r.scene==='C106'){surface.classList.add('escape-view');surface.classList.add('camera-turn');encounter.style.setProperty('--encounter-art','url(\"'+C.art.hall+'\")');}}
function mountPursuer(){encounter.style.setProperty('--encounter-art','url('+C.art.blackTide+')');audio.playEffect('sprint',{loop:true,level:.84,pan:-.55,panTo:.45});audio.playEffect('scrape',{level:.57})}
function selectedOutcome(source,id){if(source.scene==='C106'&&id==='hide')return '좁은 문이 닫혔다. 정요의 소매가 문틈에 걸렸다.';const mapping=source.scene==='C106'?{help:'A',run:'B',hide:'C'}:source.scene==='C201–C203'?{wait:'A',peek:'B',check:'C'}:{};const token=mapping[id];const note=C.blocks[source.scene]?.notes.find(n=>token&&n.startsWith('[선택 '+token+':'));if(note)return note.replace(/^\[[^\]]+\]\s*/,'').replace(/\s*(위험 증가\.|물리적 흔적 기록\.)$/,'');if(source.scene==='C304')return id==='run'?'발소리가 더 가까워졌다.':id==='hide'?'문 너머로 발소리가 지나갔다.':'화면에서 본 길을 따라 모퉁이를 돌았다.';return '';}
function applyResult(result,a){if(REVIEW&&a.type==='choice'&&r&&!r.ending){reviewHistory.push(E.slot(r));if(reviewHistory.length>40)reviewHistory.shift();saveReviewHistory();}const before=r.scene,oldEnd=r.ending,fromVisual=visualRoom();r=result.run;if(r.scene!==before&&r.lastTransition)r.lastTransition.visualFrom=fromVisual;if(result.message&&result.run===r&&a.type!=='evidence')toast(result.message);if(r.ending&&!oldEnd){p=E.commit(p,r);write();}if(r.scene!==before||r.ending){elapsed=Date.now();audio.scene(r.location,danger(),r.ending==='END_01',scorePhase(),titleMode?null:r?.ending);}if(a.type!=='page'||!danger())autosave();if(result.cue==='breath')audio.playEffect('breath',{level:.7});if(a.type==='choice'&&a.id==='walk')audio.playEffect('steps',{level:.6});render();if(a.type==='choice'&&['duet','continue','look'].includes(a.id)&&!r.ending)audio.duet(r.performanceStep);if(result.panel)openPanel(result.panel);}
function commitPending(){const next=pendingResult;pendingResult=null;if(next)applyResult(next.result,next.action);}

// Interactive transitions. Keep the source run unchanged until the last action.
function interlude(a,next){
 const id=a.id,s=r.scene;
 if(s==='C2X_CHASE'&&['advance','chase-turn','chase-run'].includes(id)){
  const [art,place,line,action]={
   advance:['classroom','빈 교실','비오가 문을 닫자 정요가 손바닥으로 문고리를 눌렀다. 문밖에서 구두 굽 끄는 소리가 뚝 멎었다.\n문 아래로 가느다란 그림자 셋이 드리웠다.','문을 조금 열어 밖을 살핀다'],
   'chase-turn':['dark','복도 모퉁이','손전등을 끄자마자 찬 바람이 뺨을 스쳤다. 셋은 모퉁이를 지나쳐 몇 걸음 더 가더니 멈춰 섰다.\n비오는 손으로 입을 틀어막았다.','벽에 붙어 모퉁이 너머를 살핀다'],
   'chase-run':['stairs','복도 끝 계단참','계단을 반 층 내려가서야 정요가 비오의 손을 꽉 쥐었다. 둘은 난간 아래로 몸을 낮췄다.\n바로 위까지 따라온 구두 세 켤레가 계단 끝에 나란히 멈췄다.','난간 틈으로 위를 올려다본다']
  }[id];
  return cut(art,place,line,[[action,()=>{
   cut(art,place,'구두 굽 소리가 차츰 멀어졌다. 한참 동안 아무 소리도 들리지 않았다.\n\n“……아까 그 방송.”\n“어?”\n“우리 이름 불렀잖아.”\n\n비오가 고개를 끄덕였다. 정요가 목소리를 더 낮췄다.\n“학교에 우리 말고 또 누가 있는 거 아니야?”',[['복도로 조심스럽게 나간다',()=>{
    cut('afterHall','복도','정전이 된 학교에서 누군가 방송을 하고 있었다. 그것도 두 사람의 이름을 정확히 아는 누군가가.\n\n“방송실 가 볼까.”\n“……거길 가자고?”\n“적어도 누가 방송했는지는 알 수 있을 거 아니야.”\n\n정요는 한동안 대답하지 않았다.\n“……같이 가.”\n\n복도 저편에서 다시 캐롤이 흘러나오기 시작했다.',[['정요와 함께 방송실 쪽으로 향한다']]);
   }]]);
  }]]);
 }

 function cut(art,title,copy,options,phrase){
  const box=document.createElement('dialog');
  box.className='night-cut';
  box.style.setProperty('--still','url("'+C.art[art]+'")');
  box.innerHTML='<article><small></small><p></p><section></section><footer></footer></article>';
  box.querySelector('small').textContent=title;
  box.querySelector('p').textContent=copy;
  box.oncancel=e=>e.preventDefault();
  document.body.append(box);box.showModal();
  const actions=()=>options.forEach(([label,fn=next])=>{
   const btn=document.createElement('button');btn.textContent=label;
   btn.onclick=()=>{box.close();box.remove();elapsed=Date.now();fn()};box.querySelector('footer').append(btn);
  });
  if(!phrase){actions();audio.playEffect('breath',{level:.28});return true}
  const panel=box.querySelector('section'),hint=document.createElement('strong');
  panel.append(hint);let n=0;
  function update(){hint.textContent=Array.from(phrase,(v,i)=>i<n?'✓':v).join('   ·   ')}
  update();
  SNMusic.mount(panel,{reference:false,onNote:(f,t,i)=>{
   playInstrument(f,t,s==='C507');
   if(n===phrase.length)return;
   if('도레미파솔라시'[i]!==phrase[n]){hint.textContent='객석이 한 박자 먼저 따라 친다.  '+phrase.slice(n).split('').join(' · ');return}
   n++;update();if(n===phrase.length)actions()
  }});return true
 }
 if(id==='broadcast')return cut('windowCorridor','방송실로 가는 길','스피커 선을 따라가던 비오가 고개를 들었다. 선이 천장에서 늘어져 있었다. 잘린 끝에서 누가 숨을 들이마셨다.',[['선에 닿지 않게 몸을 낮춘다']]);
 if(id==='recover-signal')return cut('windowCorridor','방송실로 가는 복도','비오가 한 발 디딜 때마다 천장 스피커에서 구두 소리가 났다. 걸음을 멈췄다.\n두 걸음. 세 걸음. 소리가 비오를 지나쳤다.',[['스피커 아래를 지나간다',()=>cut('presenceFar','방송실 앞','유리 너머 누군가 마이크에 입을 댔다.\n“들어오겠습니다.”\n비오가 입 안에서만 굴린 말이었다. 문고리가 안쪽에서 돌아갔다.',[['문이 벌어지는 순간 안으로 들어간다']])]]);
const passages={

 C101:['stairs','현관 계단','계단을 내려갈수록 아래층 불이 하나씩 꺼졌다. 마지막 불빛에 난간을 쥔 손만 잠깐 남았다.','난간에서 손을 떼고 달린다'],
 C103:['fireDoor','계단 방화문','불투명한 유리 위로 긴 손가락 다섯 개가 미끄러졌다. 여섯 번째가 지나갔다.','유리 아래로 몸을 숙이고 문을 민다'],
 C205:['hall','자료실로 가는 길','열쇠가 주머니에서 짤랑거렸다. 복도 끝에서도 똑같이 울렸다. 주먹 안에 열쇠를 꼭 쥐자 저쪽 소리만 점점 가까워졌다.','열쇠를 움켜쥔 채 벽을 따라간다'],
 C207:['archive','자료보관실','정요가 소리 없이 입 모양으로 말했다. 나가자.\n비오는 손잡이를 돌렸다. 등 뒤에서 서류철 하나가 바닥에 떨어졌다. 이어서 하나 더. 소리가 서가 사이를 따라 가까워졌다.','정요와 함께 복도로 빠져나간다'],
 C4A05:['practice','제3연습실 문 앞','비오는 정요의 입을 손바닥으로 가렸다. 문밖에서 같은 말이 한 번 더 들렸다. 이번에는 발밑에서였다.','소리가 나는 쪽으로 몸을 낮춘다']
};
if(id==='advance'&&passages[s]){const [art,title,copy,label]=passages[s];return cut(art,title,copy,[[label]])}
if(id==='faculty')return cut('faculty','교무실 복도','전화벨이 멎었다. 문 안에서 누군가 수화기를 들었다. 비오의 주머니 속 전화에서 같은 숨소리가 났다.',[['휴대전화를 끄고 문을 연다']])
if(id==='side-exit')return cut('stairs','후문으로 가는 길','초록색 유도등 아래로 젖은 발자국이 이어졌다. 맨발이었다. 마지막 발자국에서 물이 배어 나와 비오의 구두 밑으로 번졌다.',[['발자국을 건너 문을 민다']])
if(s==='C4A06'&&id==='advance'){
 const line={reconcile:'“나 아까 한 말 진심이야.”\n정요가 문고리를 쥔 비오의 손 위에 제 손을 얹었다. “그럼 나가서도 한 번 더 해 줘.”',quiet:'비오가 손을 내밀었다. 정요가 손가락 두 개를 조심스럽게 걸었다. 바깥에서 둘의 목소리가 동시에 물었다. “갈까?”',plan:'“사진에 우리 둘 다 있었지. 소강당에 가면 이 폰 주인이 뭘 하려던 건지 알 수 있을 거야.”\n“무대 옆 대기실부터 보자. 거기서 객석이 보여.”'};
 const wing=()=>cut('waiting','무대 옆 좁은 복도','소강당 정문에 안쪽에서 쇠사슬을 감는 소리가 났다.\n“이쪽. 대기실을 통하면 무대로 갈 수 있어.”\n정요가 낮은 쪽문을 받쳤다.',[['정요와 함께 쪽문을 통과한다']])
 const stairs=()=>cut('stairs','소강당 계단','아래층에서 방금 나눈 대화가 한 음절씩 거꾸로 들렸다. 계단 아래 비상등에 두 사람의 그림자가 비쳤다. 세 번째 그림자가 그 사이로 파고들었다.',[['두 계단씩 뛰어 내려간다',wing]])
 return cut('practice','불을 끈 연습실',line[r.flags.conversationChoice]||line.plan,[['문을 조금 열어 복도를 확인한다',stairs]])
}
if(s==='C508_OUTSIDE'&&id==='wait-snow')return cut('entrance','운동장','비상문 앞이야. 여기서 기다릴게.\n\n전송 버튼을 누르자 등 뒤에서 짧은 진동이 울렸다.\n“여기 있었네.”\n정요가 주머니에 휴대전화를 넣었다. 어깨에 눈이 소복이 쌓여 있었다.\n\n닫힌 문 안쪽에서 유리를 두드리는 소리가 났다.',[
 ['정요와 나란히 교문으로 걸어간다'],
 ['잠깐, 문 안쪽을 확인한다',()=>runAction({type:'choice',id:'reopen'})]
 ]);
if(s==='C509'&&id==='practice'&&!E.canPromise(r))return cut('dawn','교문 앞','“아, 그래? 그럼 난 오후에 가야겠다.”\n비오는 정요가 왜 굳이 시간을 바꾸는지 알았다. 연습실 벽 너머로 서로의 소리를 듣지 않아도 되게, 둘은 한동안 그렇게 시간을 피해 왔다.',[['정요에게 잘 들어가라고 인사한다']]);if(id==='duet'&&r.companion!=='real')return cut('piano','빈 의자',r.companion==='fake'?'옆에 있던 정요가 웃었다. 의자를 밀자 등받이가 정요의 무릎을 그대로 통과했다. 피아노 뚜껑에 비친 의자에는 아무도 없었다.':'비오가 손바닥으로 의자 옆자리를 쓸었다. 먼지 위로 손가락 자국이 남았다. 대기실에서 나무를 두드리는 소리가 났다.',[['대답을 기다린다']])
if(s==='C507'&&r.performanceStep===2&&['continue','look'].includes(id)){
 const signal=E.signalReady(r);
 const end=()=>cut(signal?'dark':'audience',signal?'종료 방송':'꺼진 표시등',signal?'“모두 마치겠습니다.”\n등에 닿아 있던 손이 사라졌다. 암전 속에서 비오가 옆자리를 향해 고개를 돌렸다.\n“……정요야.”\n“응.”':'마지막 화음이 사라져도 방송은 이어지지 않았다. 객석의 수십 명이 한꺼번에 숨을 들이마셨다. 무대 옆에서 문이 열렸다.',[[signal?'옆자리의 대답을 듣는다':'정요와 함께 문으로 달린다']])
 const rest=()=>cut('piano','쉼표','건반 위에서 비오의 손이 떨렸다. 소리가 사라지기 직전, 낮은 도가 그 밑을 받쳤다.\n“이번엔 맞았네.”\n비오는 웃음이 나올 것 같았다.',[['마지막 화음의 울림을 듣는다',end]],'솔미도')
 const split=()=>cut('piano','왼손의 자리','비오가 정요의 반주를 받아 쳤다. 페달을 밟을 때마다 무대 옆 문이 조금씩 벌어졌다.\n“이거 봐. 밟고 있으면 열려.”\n정요가 문 쪽을 한 번 보고 비오를 돌아봤다.',[
 ['페달을 누른 채 정요를 먼저 내보낸다',()=>runAction({type:'choice',id:'stop',lastBar:'send'},true)],
 ['양손으로 남은 마디를 혼자 이어 친다',()=>runAction({type:'choice',id:'stop',lastBar:'solo'},true)],
 ['정요에게 다시 반주를 맡긴다',rest]
 ]);
 return cut(id==='look'?'crowd':'piano','마지막 두 마디',(id==='look'?'맨 앞줄에 앉은 두 사람이 일어났다. 비오와 정요였다.\n':'')+'정요가 손을 뗐다. 비오 혼자서도 곡을 끝낼 수 있는 자리였다.\n“먼저 가. 내가 끝낼게.”\n“……너 또 혼자 치려고?”',[['정요가 들어올 한 박자를 비워 둔다',rest],['정요의 반주까지 왼손으로 받아 친다',split],['손을 떼고 먼저 일어난다',()=>runAction({type:'choice',id:'stop'})]],'라솔미')
}
 if(id==='rescue'){
  const back=()=>s==='C506'?render():runAction({type:'choice',id:s==='C4B06–07'?'alone':s==='C501–02'?'advance':'stop'},true);
  const open=()=>cut('waiting','의상실 앞','문 바깥에 빗장이 걸려 있었다. 비오가 빗장을 옆으로 밀었다. 문이 열리자 정요가 눈을 찡그렸다.\n“야, 불 좀 내려 봐. 눈부셔.”\n그제야 비오는 손전등을 내렸다.',[['정요와 함께 무대 쪽으로 간다']]);
  const verify=()=>cut('waiting','의상실 문에 난 작은 창','“정요야. 내 말 들리면 휴대폰 불빛 좀 비춰 봐.”\n유리 너머로 불이 켜졌다. 정요가 한 손에 휴대전화를 들고 다른 손으로 눈을 가렸다.\n복도 건너편, 대기실 문 밑에는 아직도 손이 나와 있었다.',[['의상실 문을 열어 준다',open]]);
  const call=()=>{audio.playEffect('ring',{level:.42,pan:.72});return cut('waiting','무대 뒤 복도','비오는 휴대전화에서 최정요의 번호를 눌렀다.\n벨소리가 난 곳은 맞은편 의상실이었다.\n“강비오, 너 지금 밖이야? 문 좀 열어 줘. 안에서는 안 열려.”',[['통화한 채 의상실로 건너간다',verify]])};
  const knock=()=>cut('handEmpty','대기실 앞','“정요야?”\n“정요야?”\n문 안에서 비오의 목소리가 그대로 돌아왔다. 그때 맞은편 의상실에서 다급하게 문을 두드리는 소리가 났다.',[['정요에게 직접 전화한다',call],['무대 쪽으로 달아난다',back]]);
  const hand=()=>cut('hand','대기실 앞','문 밑으로 손 하나가 미끄러져 나왔다.\n“비오야, 여기야.”\n정요의 목소리였다.',[['한 걸음 물러서서 정요에게 전화한다',call],['문 안에 있는 사람을 불러 본다',knock]]);
  return cut('hall','무대 뒤 통로',s==='C4B06–07'?'비오는 옆에 있던 정요를 연습실에 남겨 두고 계단을 뛰어 내려갔다. 소강당 무대 뒤, 대기실과 의상실이 복도를 사이에 두고 마주 보고 있었다.':r.companion==='fake'?'비오가 커튼을 젖히자 옆에 있던 정요가 보이지 않았다. 대기실을 나와 보니 복도 맞은편에 의상실이 있었다.':'무대 뒤 좁은 복도에 문이 두 개 있었다. 왼쪽은 대기실, 맞은편은 의상실이었다.',[['목소리가 들리는 대기실 쪽을 본다',hand]])
 }


 if(id==='first'&&s==='C508')return cut('entrance','무대 옆 계단','“여기서 운동장 보여?”\n정요가 고개를 저었다. “내가 좀 내려가 볼게. 너 거기서 문 좀 보고 있어.”',[['의자가 밀리지 않게 발로 받친다']]);if(id==='together'&&s==='C508')return cut('entrance','세 박자',r.companion==='fake'?'“하나.”\n비오가 입을 다물었다. 옆에서 벌써 “셋”이라는 말이 들렸다.':'“하나.”\n“둘.”\n세 번째 박자에는 둘 다 아무 말도 하지 않았다. 등 뒤에서 의자 다리가 접혔다.',[['눈이 쌓인 계단을 달려 내려간다']]);if(id==='exit')return cut('piano','악보에 없는 음','마지막 쉼표 위에 연필로 작은 점이 찍혀 있었다. 비오는 그 자리에 한 음을 끼워 넣기로 했다.',[['페달을 밟은 채 잔향을 듣는다',()=>cut('audience','엇박자','객석이 한 박자 늦게 같은 음을 냈다. 그 틈에 비상문의 자석 잠금쇠가 툭 떨어졌다.\n페달에서 발을 떼자 문이 천천히 되돌아왔다.',[['닫히기 전에 무대 계단을 뛰어내려 간다',()=>cut('hall','무대 오른편','건반에서 손을 떼자 피아노가 혼자 다음 음을 찾기 시작했다. 한 음씩, 틀린 자리를 고쳐 가고 있었다. 맞는 음이 울릴 때마다 문이 조금씩 되닫혔다.',[['마지막 음이 울리기 전에 손잡이를 낚아챈다']])],['피아노 앞에 남는다',render]])]],'파');
 if(id==='solo')return cut('piano','첫 번째 독주','악보의 왼손 파트가 칼로 도려내져 있었다. 비오는 오른손만 올렸다.',[['울림이 끝날 때까지 기다린다']],'미솔라');
 if(s==='C508_HOLD'&&id==='finish-solo')return cut('piano','남은 한 줄','“최정요 학생, 무대로 올라와 주세요.”\n비오는 무대로 달려가 정요의 악보를 펼쳤다. 끝마디만 치면 정요를 부르는 방송도 멎을 거라고 생각했다.',[['마지막 음을 끝까지 누른다']],'솔미도');if(id==='finish-solo')return cut('audience','마지막 마디','빈 의자 쪽에서 낮은 음이 깔렸다. 비오가 손을 멈추자 반주도 멈췄다. 객석이 일제히 숨을 들이켰다.',[['마지막 음에서 손을 뗀다']],'솔미도');
 if(s==='C507'&&['continue','look'].includes(id)){
 const i=r.performanceStep;
 return cut(id==='look'?'crowd':'piano','포핸즈  /  '+(i+1)+'악구',(id==='look'?'관객들의 턱이 박자에 맞춰 벌어졌다.\n':'')+['“내가 빨라지면 잡아 줘.” 비오가 고개를 끄덕였다. 정요의 왼손이 첫 박을 비워 주었다.','뒤에서 누가 비오의 손목을 들었다. 한 마디만 쉬면 편해질 것 같았다. 옆에서 정요가 왼손으로 같은 두 음을 되풀이하며 기다렸다.','“너 먼저 나가.”\n정요는 대답 대신 손가락을 한 칸 옮겼다. 마지막 화음 한가운데 비오의 손이 들어갈 자리가 났다.'][i],i===1&&r.broadcastReady&&r.flags.consoleArmed&&!r.flags.signalTriggered?[[ '정요의 반주에 맞춰 바로 이어 친다'],['정요가 반주하는 동안 재생 버튼을 누른다',()=>{a.cueBroadcast=true;audio.playEffect('switch');next()}]]:[['정요에게 다음 마디를 넘긴다']],['솔라솔','미파솔미','레미도'][i])
 }
 if(s==='C507'&&r.performanceStep===2&&id==='stop')return cut('piano','남은 한 음','정요가 끝음을 기다렸다. 비오는 두 손을 무릎 위에 내려놓았다. 긴 침묵 끝에 비상문이 열렸다.',[['자리에서 일어난다']]);if(id==='stop'||id==='hold-exit')return cut('audience','무대 가장자리',id==='stop'?'손을 뗐는데도 건반이 내려갔다. 빈 피아노가 혼자 곡을 잇는 동안 객석은 꼼짝하지 않았다. 비오는 비상문을 어깨로 밀었다.':'비오가 페달을 밟자 문 안쪽에서 잠금쇠 풀리는 소리가 났다.\n“내가 밟고 있을게. 밖에 뭐가 보이는지 봐 줘.”',[[id==='stop'?'문이 열린 쪽으로 간다':'정요가 계단에 닿을 때까지 페달을 밟는다']]);
 if(id==='advance'&&s==='C501–02')return cut('audience','무대 날개','검은 막 너머에서 박수가 터졌다. 비오가 막을 손가락 하나만큼 젖혔다.\n사람들은 전부 두 손을 무릎 위에 올려놓고 있었다.',[['박수가 멎기를 기다렸다 무대로 나간다']]);
 return false
}

function runAction(a,confirmed=false){if(!r||pendingResult||document.querySelector('.night-cut'))return;if(!confirmed&&a.type==='choice'&&!r.travel&&E.choices(r).some(c=>c.id===a.id)&&interlude(a,()=>runAction(a,true)))return;const source=r,result=E.transition(r,a,C.map);if(a.type==='choice'&&!source.travel&&['C106','C201–C203','C304'].includes(source.scene)){
 pendingResult={result,action:a};const selected=selectedOutcome(source,a.id);const outcome=selected+(C.blocks[source.scene]?.outro?'\n\n'+C.blocks[source.scene].outro:'');
 if(source.scene==='C106'){
 const trail={
 help:[
 ['fall33','정요가 바닥에 한 손을 짚고 뒤를 돌아보고 있었다. 형광등이 한 번 깜빡이는 사이, 복도 끝에 있던 것이 벌써 두 칸을 지나왔다.\n비오가 정요의 손목을 잡았다. 차가운 손 하나가 그 위로 겹쳐 왔다.','정요의 손을 놓지 않고 몸을 비튼다','scrape'],
 ['afterHall','손목을 감은 손가락이 하나씩 풀렸다. 마지막 손가락이 손등을 긁었다.\n“비오야, 뒤에!”\n비오는 돌아보지 않고 정요를 일으켜 세웠다.','둘이 함께 모퉁이를 돈다','cloth']],
 run:[
 ['afterHall','“최정요!”\n“어, 가고 있어!”\n등 뒤에서 정요가 대답했다. 곧이어 더 먼 곳에서 똑같은 대답이 들렸다. 숨이 차서 말끝이 갈라지는 것까지 같았다.','이름을 부르지 않고 발소리에 귀를 기울인다','steps'],
 ['dark','“어, 가고 있어.”\n이번에는 바로 왼쪽 귀였다. 오른쪽에서 헐떡이며 따라붙은 정요가 비오의 고개를 앞쪽으로 돌렸다.\n“대답하지 마.”','둘이 보폭을 맞춰 뛴다','pursuer']],
 hide:[
 ['classroom','정요를 잡아끌며 문을 밀어 닫았다. 쾅. 소매가 문틈에 물렸다.\n반대편에서 천을 당기는 힘에 정요의 어깨가 문에 세게 부딪혔다.','소매의 솔기를 잡아 찢는다','slam'],
 ['classroom','천이 찢어졌다. 문 너머에서 누군가 남은 소매를 털었다. 맨 뒷줄 빈 의자가 바닥을 긁으며 일어섰다. 그 앞줄도. 한 줄씩 이쪽으로.','앞문이 막히기 전에 교탁을 넘어간다','scrape']]
 }[a.id]
 function beat(i){
 const [art,copy,label,fx]=trail[i]
 presentEncounter('flight',i?'남은 거리':'넘어진 정요',copy,[{label,fn:i?commitPending:()=>beat(1)}])
 encounter.style.setProperty('--encounter-art','url("'+C.art[art]+'")')
 audio.playEffect(fx,{pan:a.id==='run'?-.85:.5,level:.93})
 audio.playEffect(a.id==='hide'?'heartbeat':'sprint',{level:.76,loop:true,pan:.35,panTo:-.4})
 }
 beat(0);return
}
if(source.scene==='C201–C203'&&a.id==='check'){
 const detail=source.flags.tornSleeve?'찢어진 소매 사이로 가느다란 상처가 드러났다.':source.flags.wristMark?'비오가 잡았던 손목에 붉은 자국이 남았다. 그 위로 손톱 하나가 지나간 자리가 보였다.':'비오가 정요의 떨리는 손을 받쳤다. 손등에 긁힌 자국이 있었다.'
 presentEncounter('wrist','청소도구실 안쪽',detail+'\n“아파?”\n정요가 고개를 저었다. 두 사람 다 숨을 멈췄는데도 비오의 목덜미로 더운 바람이 닿았다.',[{label:'정요의 손을 감싸고 숨을 죽인다',fn:commitPending}])
 audio.playEffect('third',{level:.92,pan:.27,panTo:-.28});return
}

 if(a.id==='peek')presentEncounter('eye','문틈','문 밖이 지나치게 조용하다.',[{label:'문틈을 들여다본다',hold:true,fn:()=>{encounter.classList.add('eye-revealed');$('encounterPrompt').textContent=outcome||'문틈 너머에 눈동자가 있었다. 처음부터 이쪽을 들여다보고 있었다.';audio.foley('mirror',0);setEncounterActions([{label:'소리를 내지 않고 물러난다',fn:commitPending}]);}}]);
 else presentEncounter(source.scene==='C201–C203'?('hide'):'chase',source.scene==='C201–C203'?'문 안쪽':'복도',outcome,[{label:source.scene==='C201–C203'?'발소리가 멀어질 때까지 기다린다':'문 안으로 몸을 숨긴다',fn:commitPending}]);if(source.scene==='C304')mountPursuer();return;
 }
 if(a.type==='choice'&&!source.travel&&source.scene==='C4B04–05'){
 pendingResult={result,action:a};const text=a.id==='answer'?(C.blocks[source.scene].answerPages||[]).join('\n'):'읽지 않은 메시지 / 최정요\n\n비오야';presentEncounter('phone-call',a.id==='answer'?'수화기 너머':'휴대전화',text,[{label:a.id==='answer'?'두 목소리를 비교한다':'문자를 확인하고 고개를 든다',fn:commitPending}]);return;
 }

 applyResult(result,a);
}
encounter.addEventListener('pointermove',e=>{if(!encounter.classList.contains('eye-revealed'))return;const iris=encounter.querySelector('.iris');const rect=encounter.getBoundingClientRect();iris.style.transform='translate('+Math.max(-12,Math.min(12,(e.clientX/Math.max(1,rect.width)-.5)*24))+'px,0)';});
document.addEventListener('keydown',e=>{if(encounter.hidden)return;if(e.key==='Escape'){e.preventDefault();const buttons=$('encounterActions').querySelectorAll('button');buttons[buttons.length-1]?.click();}if(e.key==='Tab'){const bs=[...$('encounterActions').querySelectorAll('button')];if(bs.length===1){e.preventDefault();bs[0].focus();}}},true);

function addLog(id,text){if(!r.log.some(x=>x.id===id))r.log.push({id,text});}
const inspectConfig={
 bio_room:[['score','악보',58,48],['bag','가방',78,78],['phone','휴대전화',40,69],['window','창문',28,36]],
 jeongyo_room:[['piano','피아노',54,52],['window','창문',28,36],['bag','가방',73,76]],
 practice3:[['piano','피아노',54,52],['door','문',84,43]],
 entrance:[['poster','음악회 공지',82,42],['exit','현관문',51,45],['tree','트리',16,53],['ids','학생증',29,89],['map','안내도',91,30],['window','창밖',64,35]],
 security:[['cctv','CCTV',47,39],['key','책상',21,84],['board','컴퓨터',75,45]],
 archive:[['D01','취소 공문',15,72],['D03','실종 보고서',76,37],['vhs','VHS 재생기',87,70],['D05','낡은 일기',29,43]],
 broadcast:[['D07','보존 녹음',13,65]],
 dance:[['mirror','거울',54,42],['door','문',83,47],['D06','거울 아래 기록',51,80]],
 waiting:[['vhs','보존 VHS',22,54],['signal','제어기 보존 파일',94,31],['register','종료 신호 예약',94,38],['D08','프로그램 사본',15,71]],
 recital:[['D08','공연 프로그램',45,65],['signal','무대 옆 제어기',77,50],['seats','객석',30,78],['door','비상구',89,40]],
 closet:[['door','문틈',61,44],['buckets','양동이',16,79]],
 classroom:[['desk','책상',53,70],['window','창문',24,38],['door','문',84,46]],faculty:[['D01','보존 서류',43,64],['desk','책상',60,75],['door','문',85,45]],rear_exit:[['exit','후문',51,46],['window','창밖',24,40],['door','손잡이',58,60]]};
for(const id of ['hall1','hall2','hall3','stairs1','stairs2','stairs3'])inspectConfig[id]=[['stairs','계단',73,54],['window','창문',24,35]];
function noteText(id,label){const anchors=Object.entries(E.routes).filter(([,v])=>v.location===r.location).map(([key])=>key);for(const a of anchors){const notes=C.blocks[a]?.notes||[];const exact=notes.find(x=>x.startsWith('[조사: '+label+']')||x.startsWith('[문서 '+id+':'));if(exact)return exact.replace(/^\[[^\]]+\]\s*/,'');}return C.clues.find(x=>x.id===id)?.fact||'조사 내용이 기록되었습니다.';}
function inspect(id,label){if(id==='register'){showArtifact('signal');return;}if(['D07','D01','D03','D04','D05','D08','D10','ids','signal','seats','poster','score'].includes(id)){showArtifact(id);return;}if(['bag','key','ids','score'].includes(id))audio.playEffect('cloth',{level:.65});if(id==='exit')audio.playEffect('creak',{level:.7});if(id==='stairs')audio.playEffect('steps',{level:.8});if(['cctv','vhs','board','phone'].includes(id)){openPanel(id);return;}runAction({type:'inspect',id});if(id==='map'){openPanel('map');return;}let text=noteText(id,label);if(id==='key')text='자료보관실 열쇠를 챙겼습니다.';if(id==='bag')text='연필과 개인 독주 악보를 챙겼습니다.';if(id==='mirror')text='[거울 · 지연] 비친 움직임이 한 박자 늦습니다.';if(id==='stairs')text='계단을 내려왔는데 다시 2F다.';if(id==='tree')text='플러그가 바닥에 떨어져 있다. 전구는 켜져 있다.';if(id==='exit')text='잠금장치는 정상인데 문이 움직이지 않는다.';if(id==='seats')text=p.completedEndings.includes('END_05')?'발견된 기록: 객석 한 자리에 이전 밤의 흔적이 남아 있습니다.':'무대를 바라보는 객석. 사람이 아닌 윤곽이 빽빽합니다.';if(id==='window')text=['P01','P02','P03–P04'].includes(r.scene)||r.phase===0?'창밖으로 눈 내리는 운동장이 보인다.':'창 너머로 어두운 복도가 보인다.';
 openPanel('detail',{title:label,text});}

function openPanel(type,data={}){$('dialog').classList.remove('artifact-mode');$('dialog').classList.toggle('phone-mode',type==='phone');if(['cctv','vhs'].includes(type))audio.playEffect('static',{level:.5});if(type==='board')audio.playEffect('switch',{level:.45});clearInterval(mediaTimer);activePanel=type;returnFocus=document.activeElement;$('panel').replaceChildren();const panel=$('panel');const h=(title,kicker='ARCHIVE / SILENT NIGHT')=>{const n=document.createElement('div');n.innerHTML='<div class="instrument-label">'+escape(kicker)+'</div><h2>'+escape(title)+'</h2>';panel.append(n);};const reading=t=>{const el=document.createElement('div');el.className='reading';el.textContent=t;panel.append(el);return el;};
 if(type==='menu'){h('잠시 멈춤','SILENT NIGHT');for(const [id,label]of [['map','지도'],['bag','소지품'],['journal','지난 이야기'],['save','저장 / 불러오기'],['settings','설정']])button(label,()=>openPanel(id),panel,'panel-button');button('조사 목록',()=>openPanel('nearby'),panel,'panel-button');button('타이틀로 돌아간다',showTitle,panel,'panel-button');}
 if(type==='nearby'){h('조사 목록');for(const [id,label]of explorationTargets()||[])button(label,()=>{$('dialog').close();investigateTarget(id,label);},panel,'panel-button');}
 if(type==='detail'){h(data.title);reading(data.text);}
 if(type==='reunion'){h('정요');reading('정요가 문에 등을 기대고 숨을 골랐다.\n“네 목소리가 들렸어. 그래서 기다렸어.”\n비오는 말없이 정요의 손을 잡았다. 이번에는 따뜻했다.');button('“같이 가자.”',()=>{$('dialog').close();},panel,'panel-button');}
 if(type==='map'){const mapLocation=room(visualRoom())?visualRoom():r.location;h('교내 안내도','현재 진행 위치');reading('현재 위치: '+room(mapLocation).name+' · 이동은 이야기 속 행동으로 이어집니다.');for(const floor of [3,2,1]){const row=document.createElement('section');row.className='floorplan';row.innerHTML='<div class="floor-name">'+floor+'F</div><div class="plan"><div class="rooms"></div></div>';for(const v of C.map.rooms.filter(x=>x.floor===floor)){const near=C.map.edges.some(([a,b])=>(a===mapLocation&&b===v.id)||(b===mapLocation&&a===v.id));const b=button(v.name,()=>{},row.querySelector('.rooms'),'room '+(mapLocation===v.id?'here ':near?'accessible ':'')+(r.visited.includes(v.id)?'':'unvisited'));b.disabled=true;}panel.append(row);}}
 if(type==='bag'){h('소지품');for(const id of r.items)reading(itemNames[id]||id);reading('휴대전화의 조명은 소모되지 않습니다. 필수 정보는 기록에 보존됩니다.');}
 if(type==='journal'){h('읽기 기록');for(const log of r.log){const el=document.createElement('p');el.textContent=log.id+'\n'+log.text;panel.append(el);}}
 if(type==='records'){h('확보한 기록');if(!r.clues.length)reading('아직 확보한 문서가 없습니다.');for(const clue of C.clues.filter(x=>r.clues.includes(x.id))){const card=document.createElement('div');card.className='record-card';card.innerHTML='<small>'+clue.id+'</small><h3>'+escape(clue.name)+'</h3><p>'+escape(clue.fact)+'</p>';if(clue.id==='D02')button('VHS 전사 보기',()=>openPanel('vhs'),card);panel.append(card);}reading('확보한 기록은 화면이 변조되어도 보존됩니다.');}
 if(type==='identity'){h('두 사람 / 증거 대조','EVIDENCE / NO TIME LIMIT');reading('상처와 다정함은 단독 증거가 아닙니다. 방송실의 정보는 비오 혼자 확인했습니다.');const grid=document.createElement('div');grid.className='compare-grid';for(const side of ['left','right']){const card=document.createElement('section');card.className='compare-card';card.innerHTML='<h3>'+(side==='left'?'왼쪽':'오른쪽')+' 정요</h3>';for(const [q,label] of [['knowledge','방송실의 정보'],['stop','공연 중단 계획'],['key','열쇠 사용 이력']]){button(label,()=>{runAction({type:'evidence',side,question:q});openPanel('identity');},card);const v=r.flags[side+'_'+q];if(v){const n=document.createElement('p');n.textContent=v;card.append(n);}}grid.append(card);}panel.append(grid);}
 if(type==='cctv')renderCCTV(panel,h,reading);
 if(type==='vhs')renderVHS(panel,h,reading);
 if(type==='board')renderBoard(panel,h);
 if(type==='phone')renderPhone(panel,h,data.tab||'lock');
 if(type==='settings')renderSettings(panel,h,reading);
 if(type==='save')renderSave(panel,h,reading);
 if(type==='archive'){h('밤의 기록 보관소');reading('기록된 결말 '+p.completedEndings.length+' / 7 · 완료한 회차 '+p.runCount);for(const end of C.endings){const unlocked=p.completedEndings.includes(end.id);button(unlocked?end.type+' / '+end.name:'미발견 기록',()=>{if(unlocked)openPanel('endingRead',{id:end.id});},panel,'panel-button').disabled=!unlocked;}if(p.lastCompletedRun)reading('발견된 기록 · '+(p.lastCompletedRun.ending==='END_04'?'2006 게시판: 혼자 나왔습니다.':p.lastCompletedRun.ending==='END_07'?'연락처 목록에 같은 이름이 둘 남아 있다.':'이전 밤의 흔적이 남아 있습니다.'));}
 if(type==='endingRead'){const e=C.endings.find(x=>x.id===data.id);h(e.name,e.type);for(const text of C.blocks[e.id]?.pages||[]){const el=document.createElement('p');el.style.whiteSpace='pre-line';el.textContent=text;panel.append(el);}}
 if(!$('dialog').open)$('dialog').showModal();}
function renderVHS(panel,h,reading){h('보존 녹화 테이프','VHS / SP / 1996.12.24');let pos=0,playing=false;const captions=['공식 취소 이후 소강당에서는 공연이 시작된다.','독주가 끝난다. 객석의 학생과 무대 위 연주자의 자리가 교체된다.','연주 순서가 어긋나는 순간 비상구가 잠시 열린다.'];const player=document.createElement('div');player.innerHTML='<div class="vhs-screen"><img id="vhsimg" alt="보존 녹화 영상" src="'+C.art.audience+'"><div class="tape-noise"></div><span id="vhsmode">PAUSE</span><span id="tc">00:00</span><div id="vhs-caption"></div></div><input id="seek" aria-label="테이프 재생 위치" type="range" min="0" max="30" value="0"><div class="vhs-controls" id="vhsControls"></div>';panel.append(player);const result=reading(captions[0]);function update(){if(!$('tc'))return;const i=Math.min(2,Math.floor(pos/10));$('tc').textContent='00:'+String(pos).padStart(2,'0');$('seek').value=pos;$('vhsmode').textContent=playing?'PLAY ▶':'PAUSE Ⅱ';$('vhsimg').src=C.art[['audience','audience_full','audience'][i]];$('vhs-caption').textContent=captions[i];result.textContent=captions[i];if(pos>=10){runAction({type:'inspect',id:'D02'});}if(pos===30){playing=false;clearInterval(mediaTimer);}}const controls=$('vhsControls');button('◀◀ 되감기',()=>{pos=0;update();},controls);button('▶ 재생',()=>{playing=true;clearInterval(mediaTimer);mediaTimer=setInterval(()=>{pos=Math.min(30,pos+1);update();},1000);update();},controls);button('Ⅱ 일시정지',()=>{playing=false;clearInterval(mediaTimer);update();},controls);$('seek').oninput=e=>{playing=false;clearInterval(mediaTimer);pos=+e.target.value;update();};captions.forEach((text,i)=>button('장면 '+(i+1)+' · 전사',()=>{pos=i*10;playing=false;clearInterval(mediaTimer);update();runAction({type:'inspect',id:'D02'});},panel,'panel-button'));reading('텍스트 전사 · '+captions.join('\n'));update();}
function renderCCTV(panel,h,reading){
 h('폐쇄회로 모니터','SECURITY / DVR-04');const feeds=[['중앙현관','2016.12.24 23:47','cam01'],['복도','2016.12.24 23:51','cam02'],['소강당','1996.12.24 23:59','cam03'],['무용실','2006.12.24 23:51','cam04']].map((f,i)=>[...f,(C.blocks.C204.notes.find(n=>n.startsWith('[조사: CAM0'+(i+1)+']'))||'').replace(/^\[[^\]]+\]\s*/, '')]);
 const screen=document.createElement('div');screen.className='cctv-selected';const image=document.createElement('img');screen.append(image);panel.append(screen);const info=reading('');info.className='cctv-selected-caption';const grid=document.createElement('div');grid.className='cctv-strip';panel.append(grid);let selected=0,motion=null,paused=false;
 function select(i,record=true){selected=i;motion?.stop();screen.querySelector('canvas')?.remove();const [name,date,key,description]=feeds[i];image.src=C.art.camAtlas||C.art[key]||C.art.hall;image.alt=name+' 감시 화면';if(C.art.camAtlas){screen.style.backgroundImage='url(\"'+C.art.camAtlas+'\")';screen.style.backgroundSize='200% 200%';screen.style.backgroundPosition=(i%2?'100%':'0%')+' '+(i>=2?'100%':'0%');image.style.opacity='0';}info.textContent='CAM0'+(i+1)+' / '+description;screen.classList.toggle('paused',paused);screen.dataset.camera=String(i+1);grid.querySelectorAll('button').forEach((b,n)=>b.classList.toggle('selected',n===i));if(record){if(i===2)r.flags.camCrowdSeen=true;runAction({type:'inspect',id:'CAM'});}}
 feeds.forEach(([name,date,key],i)=>{const b=button('',()=>select(i),grid,'cam-feed');b.setAttribute('aria-label','CAM 0'+(i+1)+' '+name);b.innerHTML='<span class="cam-thumb"></span><span>CAM 0'+(i+1)+' · '+name+'</span>';const thumb=b.querySelector('.cam-thumb');thumb.style.backgroundImage='url(\"'+(C.art.camAtlas||C.art[key]||C.art.hall)+'\")';thumb.style.backgroundSize=C.art.camAtlas?'200% 200%':'cover';thumb.style.backgroundPosition=(i%2?'100%':'0%')+' '+(i>=2?'100%':'0%');});
 const clean=()=>{motion?.stop();$('dialog').removeEventListener('close',clean);};$('dialog').addEventListener('close',clean);button('영상 일시정지 / 재개',()=>{paused=!paused;select(selected,false);},panel,'panel-button');button('현재 화면 스냅샷 보관',()=>{r.flags['snapshot'+selected]=true;runAction({type:'inspect',id:'CAM'});toast('CAM 0'+(selected+1)+' 화면을 보관했습니다.');},panel,'panel-button');select(0,true);
}
function renderBoard(panel,h){h('보존 홈페이지','ARCHIVED / 2006');const wrap=document.createElement('div');wrap.className='board';wrap.innerHTML='<div class="xp-title">한국예술고등학교 - Microsoft Internet Explorer</div><div class="xp-address">←　→　주소: http://school.local/board/2006</div><div class="school-header"><h3>한국예술고등학교</h3><small>학교소개　|　공지사항　|　자유게시판　|　자료실</small></div><div class="board-head">번호 / 제목 / 작성일</div><div id="posts"></div><article id="post">게시물을 선택하세요.</article><div class="modal-actions" id="forumControls"></div>';panel.append(wrap);
 const posts=C.blocks.C205.mediaPosts||[];posts.forEach((text,i)=>{const [number,date,title,...body]=text.split(' / ');button(number+' / '+title+' / '+date,()=>{$('post').replaceChildren();const heading=document.createElement('h3');heading.textContent=title;const meta=document.createElement('small');meta.textContent=number+' · '+date;const paragraph=document.createElement('p');paragraph.textContent=body.join(' / ');$('post').append(heading,meta,paragraph);runAction({type:'inspect',id:'D06'});r.flags['post'+i]=true;if(posts.every((_,n)=>r.flags['post'+n]))fresh();},$('posts'));});let freshAdded=false;function fresh(){if(freshAdded)return;freshAdded=true;button('1048 / 아직 여기 있습니다 / 2016.12.24',()=>{$('post').textContent='작성자 강비오 / 이번에는 제발 혼자 나가지 마. / 마지막 수정: 방금 전.';},$('posts'));if(p.completedEndings.includes('END_04'))button('발견된 기록 / 혼자 나왔습니다',()=>{$('post').textContent='다시 들어갈 수 있는 방법 아시는 분 있나요.';},$('posts'));}if(r.phase>=2)fresh();button('목록',()=>{$('post').textContent='게시물을 선택하세요.';},$('forumControls'));button('새로고침',()=>{if(posts.every((_,n)=>r.flags['post'+n])||r.phase>=2)fresh();else toast('보존 게시물을 먼저 확인하세요.');},$('forumControls'));}

const phoneIcons={
 back:'<path d="m14 5-7 7 7 7"/>',home:'<path d="m3 11 9-8 9 8M5 10v11h5v-7h4v7h5V10"/>',
 messages:'<path d="M4 4h16v12H9l-5 4zM8 8h8M8 12h5"/>',
 call:'<path d="m6 3 4 4-2 3c2 3 3 4 6 6l3-2 4 4c-2 5-6 3-9 1C6 15 1 8 6 3z"/>',
 gallery:'<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8" cy="9" r="1.5"/><path d="m4 18 6-6 4 3 3-4 4 7"/>',
 camera:'<path d="M3 7h5l2-3h4l2 3h5v14H3z"/><circle cx="12" cy="13" r="4"/>',
 flash:'<path d="M9 3h6l3 5-3 4v9H9v-9L6 8zM6 8h12M9 12h6"/>',
 lock:'<rect x="6" y="10" width="12" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
 person:'<circle cx="12" cy="8" r="4"/><path d="M4 21c0-8 16-8 16 0"/>',
 signal:'<path d="M3 20v-3M8 20v-7M13 20V9M18 20V5M3 3l18 18"/>',
 battery:'<rect x="2" y="6" width="18" height="12" rx="1"/><path d="M22 10v4M5 9h6v6H5z"/>',
};
function phoneSVG(name){return '<svg viewBox="0 0 24 24" aria-hidden="true">'+phoneIcons[name]+'</svg>';}
function renderPhone(panel,h,initial){
 const device=document.createElement('div');device.className='handset';device.setAttribute('aria-label','2016년 휴대전화');device.innerHTML='<div class="hardware-top"><i class="lens"></i><i class="speaker"></i><i class="sensor"></i></div><section class="handset-screen" id="phoneDisplay"><div class="mobile-status"><span>서비스 없음</span><span class="mobile-time">23:47</span><span class="status-symbols">'+phoneSVG('signal')+'<b>42%</b>'+phoneSVG('battery')+'</span></div><div id="phoneApp" class="phone-app"></div></section><div class="hardware-bottom" id="phoneHardware"></div>';panel.append(device);
 device.style.setProperty('--phone-wallpaper','url("'+C.art.wallpaper+'")');let view=initial||'lock',history=[],callSource=null;
 const app=$('phoneApp'),display=$('phoneDisplay');
 const control=(label,fn,parent=app,cls='')=>button(label,fn,parent,cls);
 const go=next=>{history.push(view);show(next);};
 function stopRing(){if(callSource)try{callSource.stop();}catch{}callSource=null;}
 function back(){stopRing();show(history.pop()||'home');}
 const hardware=$('phoneHardware');control('뒤로',back,hardware,'hardware-key').innerHTML=phoneSVG('back');hardware.lastChild.setAttribute('aria-label','휴대전화 뒤로');control('홈',()=>{history=[];stopRing();show('home');},hardware,'physical-home').setAttribute('aria-label','휴대전화 홈');control('잠금',()=>{history=[];stopRing();show('lock');},hardware,'hardware-key').innerHTML=phoneSVG('lock');hardware.lastChild.setAttribute('aria-label','휴대전화 잠금');
 function header(title,returnTo='home',action){const top=document.createElement('header');top.className='phone-app-header';const backBtn=control('뒤로',()=>{stopRing();history=[];show(returnTo);},top,'phone-back');backBtn.innerHTML=phoneSVG('back');backBtn.setAttribute('aria-label',title+' 뒤로');const heading=document.createElement('h3');heading.textContent=title;top.append(heading);if(action)action(top);app.append(top);return top;}
 function content(className=''){const body=document.createElement('div');body.className='phone-app-content '+className;app.append(body);return body;}
 function show(next){if(next==='photo')next='gallery';view=next;display.dataset.view=view;app.className='phone-app view-'+view;app.replaceChildren();if(view!=='calling')stopRing();
  if(view==='lock'){
   app.innerHTML='<div class="lock-clock">23:47</div><div class="lock-date">12월 24일 토요일</div><div class="lock-notifications" id="lockNotifications"></div><div class="lock-foot">휴대전화의 시간은 멈춰 있다</div>';
   if(r.flags.separated){const note=control('',()=>go('thread'),$('lockNotifications'),'lock-notification');note.innerHTML='<span class="notification-icon">'+phoneSVG('messages')+'</span><span><small>메시지 · 지금</small><strong>최정요</strong><p>비오야</p></span><i>3</i>';note.setAttribute('aria-label','최정요의 새 메시지 3개 열기');}
   else{const text=document.createElement('p');text.className='lock-empty';text.textContent='새로운 알림 없음';$('lockNotifications').append(text);}
   control('화면 열기',()=>go('home'),app,'unlock-screen');
  }
  if(view==='home'){
   app.innerHTML='<div class="home-clock">23:47<small>2016. 12. 24. 토요일</small></div><div class="home-apps" id="phoneApps"></div><div class="phone-home-note">오프라인</div>';
   for(const [id,label,icon]of [['messages','메시지','messages'],['contacts','전화','call'],['gallery','갤러리','gallery'],['torch','손전등','flash'],['notes','메모','messages']]){const b=control('',()=>id==='torch'?toggleTorch():go(id),$('phoneApps'),'app-icon app-'+id);b.innerHTML='<span>'+phoneSVG(icon)+(id==='messages'&&r.flags.separated?'<i class="app-badge">3</i>':'')+'</span><small>'+label+'</small>';b.setAttribute('aria-label',label+(id==='torch'?(flash?' 켜짐':' 꺼짐'):''));b.setAttribute('aria-pressed',id==='torch'?String(flash):'false');}
  }
  if(view==='notes'){header('메모');phoneNotes(content('phone-notes'),control);}
  if(view==='messages'){
   header('메시지');const body=content('message-inbox');if(r.flags.separated){const row=control('',()=>go('thread'),body,'message-row');row.innerHTML='<span class="contact-avatar">'+phoneSVG('person')+'</span><span class="thread-summary"><strong>최정요</strong><span>비오야</span></span><span class="thread-time">23:47<i>3</i></span>';row.setAttribute('aria-label','최정요 메시지 열기');}else body.innerHTML='<div class="phone-empty-state">'+phoneSVG('messages')+'<p>수신된 메시지가 없습니다</p></div>';
  }
  if(view==='thread'){
   header('최정요','messages',top=>{const b=control('전화',()=>go('calling'),top,'phone-header-call');b.innerHTML=phoneSVG('call');b.setAttribute('aria-label','최정요에게 전화');});const body=content('conversation');const date=document.createElement('div');date.className='sms-date';date.textContent='2016년 12월 24일';body.append(date);
   if(r.flags.separated){['비오야','나 2층 교무실 앞이야','어디야?'].forEach((text,i)=>{const row=document.createElement('div');row.className='sms-row';row.innerHTML=(i===0?'<span class="sms-avatar">'+phoneSVG('person')+'</span>':'<span class="sms-avatar empty"></span>')+'<div class="sms-bubble"></div><small>23:47</small>';row.querySelector('.sms-bubble').textContent=text;body.append(row);});r.flags.phoneReviewed=true;autosave();}
   else body.innerHTML+='<div class="phone-empty-state"><p>아직 도착한 메시지가 없습니다</p></div>';
   if(r.flags.separated){const replies=document.createElement('div');replies.className='sms-replies';for(const text of ['어디 있는지 사진 보내 줘','전화해 볼게']){control(text,()=>{r.flags.sentMessages=r.flags.sentMessages||[];if(!r.flags.sentMessages.includes(text))r.flags.sentMessages.push(text);autosave();show('thread');},replies,'sms-reply');}for(const text of r.flags.sentMessages||[]){const own=document.createElement('div');own.className='sms-sent';own.textContent=text+' · 전송 확인 안 됨';body.append(own);}body.append(replies);}
   const footer=document.createElement('div');footer.className='sms-composer';footer.innerHTML='<span>메시지를 보낼 수 없습니다</span><i>서비스 없음</i>';app.append(footer);
  }
  if(view==='contacts'){
   header('전화');const body=content('contact-list');const label=document.createElement('small');label.className='contacts-label';label.textContent='연락처';body.append(label);for(const id of ['jeongyo',...(r.companion==='fake'||p.completedEndings.includes('END_07')?['fictionalContact']:[])]){const row=control('',()=>go('calling'),body,'contact-row');row.dataset.fictionalContact=id;row.innerHTML='<span class="contact-avatar">'+phoneSVG('person')+'</span><span><strong>최정요</strong><small>'+(id==='fictionalContact'?'1996.12.24':'휴대전화')+'</small></span><i>'+phoneSVG('call')+'</i>';row.setAttribute('aria-label','최정요 '+(id==='fictionalContact'?'발견된 연락처':'휴대전화'));}
  }
  if(view==='calling'){
   app.innerHTML='<div class="call-state">연결 중</div><div class="call-name">최정요</div><div class="call-avatar">'+phoneSVG('person')+'</div><p class="call-subtitle">서비스 없음</p>';
   callSource=audio.playEffect('ring',{level:.5,loop:true});control('통화 종료',()=>{stopRing();r.flags.rescueKnown=!!r.flags.separated;autosave();go('call-ended');},app,'end-call').innerHTML=phoneSVG('call');app.lastChild.setAttribute('aria-label','통화 종료');
  }
  if(view==='call-ended'){
   if(r.scene==='C303'){r.flags.phoneDoorRinging=true;autosave();}app.innerHTML='<div class="call-state">통화 종료</div><div class="call-name">최정요</div><div class="call-avatar">'+phoneSVG('person')+'</div><p class="call-subtitle">연결할 수 없습니다</p>';if(r.scene==='C303'){const detail=document.createElement('p');detail.className='phone-call-clue';detail.textContent='휴대전화의 연결음과 닫힌 문 너머 벨소리가 동시에 멎었다.';app.append(detail);}
   control('연락처로 돌아가기',()=>go('contacts'),app,'return-contacts');
  }
  if(view==='gallery'){
   header('갤러리','home',top=>{const b=control('촬영',()=>go('camera'),top,'phone-header-call');b.innerHTML=phoneSVG('camera');b.setAttribute('aria-label','게임 속 카메라 열기');});const body=content('gallery-content');const title=document.createElement('div');title.className='album-title';title.textContent='카메라';body.append(title);const grid=document.createElement('div');grid.className='gallery-grid';if(r.flags.planningPhotoSeen){const tree=control('',()=>showPhoto(C.art.entrance,'2016.12.25 · 23:47',true),grid,'gallery-tile future-tree');tree.innerHTML='<img alt="찍은 적 없는 크리스마스트리 사진" src="'+C.art.entrance+'"><span>12.25</span>';tree.setAttribute('aria-label','미래 날짜의 트리 사진');}if(r.flags.oldPhoneFound||r.clues.includes('D09')){const future=control('',()=>showPhoto(C.art.audience,'2016.12.25 · 00:01',true),grid,'gallery-tile future-tile');future.innerHTML='<img alt="찍은 적 없는 소강당 사진" src="'+C.art.audience+'"><span>12.25</span>';future.setAttribute('aria-label','미래 날짜의 소강당 사진');}const photos=(r.flags.photoArchive||[]).filter(x=>C.art[x.key]&&room(x.location));for(const location of C.map.rooms.filter(x=>r.flags['photo_'+x.id]&&!photos.some(v=>v.location===x.id)))photos.push({key:r.flags['photoArt_'+location.id]||artFor[location.id],location:location.id,marked:r.flags.cupPhoto});for(const photo of photos){const location=room(photo.location);const tile=control('',()=>showPhoto(C.art[photo.key],'2016.12.24 · '+location.name,false,photo.marked),grid,'gallery-tile');tile.dataset.snapshot=photo.key;tile.innerHTML='<img alt="'+escape(location.name)+' 촬영 사진" src="'+C.art[photo.key]+'">';tile.setAttribute('aria-label',location.name+' 사진');}body.append(grid);
  }
  if(view==='camera'){
   header('카메라','gallery');const body=content('camera-view');body.innerHTML='<img alt="현재 장면의 게임 속 카메라" src="'+C.art[currentPhotoKey()]+'"><div class="camera-bracket"></div><small>23:47 · '+escape(room(r.location).name)+'</small>';const controls=document.createElement('div');controls.className='camera-controls';control('사진 촬영',()=>{const result=captureEvidence();audio.playEffect('switch',{level:.7});body.classList.add('photo-taken');$('photoStatus').textContent=result;},controls,'shutter').setAttribute('aria-label','사진 촬영');const status=document.createElement('small');status.id='photoStatus';status.setAttribute('role','status');controls.append(status);app.append(controls);if(currentPhotoKey()==='cup'&&r.flags.cupMarked)cupMark(body);
  }
 }
 function toggleTorch(){flash=!flash;render();audio.playEffect('switch',{level:.5});show('home');}
 function showPhoto(src,date,anomaly=false,snapshotMarked){
 const futureHall=anomaly&&src===C.art.audience;
 const changed=futureHall&&r.flags.futureHallOpened;
 if(changed){src=C.art.futurePair;audio.playEffect('seat',{level:.32})}
 if(futureHall&&!changed){r.flags.futureHallOpened=true;autosave()}
 history.push('gallery');view='photo';display.dataset.view='photo';app.className='phone-app view-photo';app.replaceChildren();header('사진','gallery');const image=document.createElement('img');image.className='photo-detail';image.src=src;image.alt=anomaly?(src===C.art.entrance?'찍은 적 없는 트리 사진':'찍은 적 없는 소강당 사진'):'보관한 학교 사진';const mount=document.createElement('div');mount.className='photo-document';mount.append(image);if(src===C.art.cup&&(snapshotMarked??r.flags.cupPhoto))cupMark(mount);app.append(mount);const meta=document.createElement('div');meta.className='photo-meta';meta.textContent=date;app.append(meta);if(anomaly){const n=document.createElement('p');n.className='photo-anomaly';n.textContent=changed?'아까는 분명 피아노 앞에 아무도 없었다.':'찍은 적 없는 사진이다.';app.append(n);}}
 show(view);
 const cleanup=()=>{stopRing();$('dialog').removeEventListener('close',cleanup);};$('dialog').addEventListener('close',cleanup);
}

function renderSettings(panel,h,reading){h('환경 설정','SYSTEM / OPTIONS');reading('소리 단서는 자막으로도 표시됩니다. 읽는 동안 시간 제한은 없습니다.');for(const [id,label,min,max,step] of [['volume','전체 음량',0,1,.01],['ambient','공간 음향',0,1,.01],['music','피아노',0,1,.01],['effects','효과음',0,1,.01],['fontSize','본문 글자 크기',14,20,1]]){const labelEl=document.createElement('label');labelEl.textContent=label;const input=document.createElement('input');input.type='range';input.min=min;input.max=max;input.step=step;input.value=p.settings[id];input.setAttribute('aria-label',label);input.oninput=()=>{p.settings[id]=+input.value;settings();write();};labelEl.append(input);panel.append(labelEl);}for(const [id,label] of [['reducedMotion','동작·점멸 최소화'],['highContrast','고대비'],['subtitles','음향 대체 자막']]){const labelEl=document.createElement('label');labelEl.className='option';const input=document.createElement('input');input.type='checkbox';input.checked=p.settings[id];input.onchange=()=>{p.settings[id]=input.checked;settings();write();if(!titleMode)render();};labelEl.append(input,document.createTextNode(label));panel.append(labelEl);}button('모든 게임 기록 초기화',()=>{if(confirm('세 저장 슬롯, 자동 저장, 엔딩 기록과 설정을 모두 초기화할까요?')){p=E.profile();slots={};r=null;autoCheckpoint=null;write();showTitle();}},panel,'panel-button');}
function renderSave(panel,h,reading){h('저장 / 불러오기','SAVE  /  LOAD');for(const id of ['auto','1','2','3']){const s=slots[id];const box=document.createElement('section');box.className='save-row';box.innerHTML='<h3>'+(id==='auto'?'자동 저장':'슬롯 '+id)+'</h3><p>'+escape(s?room(s.run?.location)?.name+' / '+(C.blocks[s.run?.scene]?.title||'그 밤의 기록')+' / '+saveTime(s.savedAt):'비어 있음')+'</p>';if(id!=='auto'&&r&&!titleMode)button('여기에 저장',()=>{if(slots[id]&&!confirm('이 슬롯을 현재 진행으로 덮어쓸까요?'))return;slots[id]=danger()?(autoCheckpoint||bookmark()):bookmark();write();openPanel('save');},box,'panel-button');if(s)button('불러오기',()=>resume(id),box,'panel-button');panel.append(box);}if(r&&!titleMode)button('진행 내보내기 (JSON)',()=>{const blob=new Blob([JSON.stringify(danger()&&autoCheckpoint?autoCheckpoint:bookmark(),null,2)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='SILENT_NIGHT_SAVE.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);},panel,'panel-button');const input=document.createElement('input');input.type='file';input.accept='.json,application/json';input.setAttribute('aria-label','저장 파일 가져오기');input.onchange=async()=>{const file=input.files[0];if(!file||file.size>2000000){toast('2MB 이하의 저장 JSON 파일을 선택하세요.');return;}const raw=await file.text();const loaded=E.loadSlot(raw);if(loaded.error){toast(loaded.error);return;}r=loaded.run;restoreReader(JSON.parse(raw));titleMode=false;autoCheckpoint=bookmark();autosave();$('dialog').close();render();audio.scene(r.location,danger(),r.ending==='END_01',scorePhase(),r.ending);beginSound();};panel.append(input);}

function clearEndingProgress(){
 document.querySelectorAll('.ending-progress').forEach(el=>el.remove());
}
function renderEnding(){

 const index=Number(r.ending.slice(-2));
 $('stage').style.setProperty('--ending-focus',['','50% 23%','56% 26%','50% 43%','39% 22%','53% 40%','50% 42%','42% 24%'][index]);
 $('sceneArt').alt=['','눈길을 나란히 걷는 두 사람','교문에서 도착한 문자','나란히 닫힌 연습실 문','피아노 앞의 빈 옆자리','객석에 혼자 남아 빈 무대를 바라보는 비오','이름과 얼굴이 지워진 한국예고 학생증 두 장','휴대전화 너머 웃고 있는 정요'][index];
 $('locOverlay').textContent=index===6?'한국예술고등학교 · 자료보관실':'';
 const end=C.endings.find(x=>x.id===r.ending);$('chapter').textContent=end.type+' / '+end.name;const reader=document.createElement('article');reader.className='ending-reader';reader.innerHTML='<div class="ending-banner">'+end.type+'</div><h2>'+escape(end.name)+'</h2>';const raw=[...(C.blocks[r.ending]?.pages||[])];if(r.ending==='END_03'&&r.flags.gateReply==='practice')raw[0]='정요가 먼저 모퉁이를 돌았다. 비오는 그 뒷모습이 사라지고 나서야 가방을 고쳐 멨다.';for(const text of raw){for(const line of text.split('\n')){const el=document.createElement('p');el.textContent=line;if(!line)continue;if(line===text.split("\n")[0])el.classList.add("verse-start");if(index===2){if(line==="최정요 23:59")el.className="sms-from";if(line==="내일 아침 7시. 3번 방.")el.className="sms-in";if(line==="응. 늦어도 기다릴게.")el.className="sms-out";}reader.append(el);}}const complete=document.createElement('div');complete.className='ending-banner';complete.textContent='END / 기록 보존 완료 · '+p.completedEndings.length+' / 7';reader.append(complete);$('choices').append(reader);button('타이틀로 돌아간다',showTitle);button('다음 밤을 시작한다',start);$('soundCaption').textContent=r.ending==='END_01'&&p.settings.subtitles?'':'';const progress=document.createElement('div');progress.className='ending-progress';document.querySelector('.ending-progress')?.remove();document.body.append(progress);}
$('start').onclick=()=>{if(slots.auto){openPanel('detail',{title:'새로운 밤',text:'자동 저장은 새 게임으로 바뀝니다. 수동 슬롯과 이전 엔딩은 보존됩니다.'});button('새 게임 시작',()=>{$('dialog').close();start();},$('panel'),'panel-button');}else start();};$('resume').onclick=()=>resume();const loadButton=button('저장 슬롯　↗',()=>openPanel('save'),document.querySelector('.title-actions'));loadButton.id='loadSlots';$('back').onclick=showTitle;$('settings').onclick=()=>openPanel('settings');$('endingArchive').onclick=()=>openPanel('archive');$('save').onclick=()=>openPanel('save');$('journal').onclick=()=>openPanel('journal');document.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>openPanel(b.dataset.p));$('close').onclick=()=>$('dialog').close();$('dialog').addEventListener('close',()=>{clearInterval(mediaTimer);activePanel='';if($('dialog').classList.contains('phone-mode')&&!titleMode&&r)render();if(returnFocus?.isConnected)returnFocus.focus();});$('flashBtn').onclick=()=>{flash=!flash;render();audio.foley();if(!danger())autosave();};async function toggleSound(){try{const on=await audio.toggle(p.settings);p.settings.muted=!on;write();$('audio').textContent=on?'음향 ON':'음향 OFF';$('soundTop').textContent=on?'음향 ON':'음향 OFF';if(on){audio.scene(r?.location||'recital',danger(),!titleMode&&r?.ending==='END_01',scorePhase(),titleMode?null:r?.ending);if(r&&!titleMode){audio.story(r.scene,true);audio.beat(r.scene,r.page);pageSounds();}}}catch{toast('음향을 시작할 수 없습니다. 자막으로 계속 플레이할 수 있습니다.');}}$('audio').onclick=toggleSound;$('soundTop').onclick=toggleSound;
for(const b of document.querySelectorAll('nav button'))b.hidden=!['records','phone'].includes(b.dataset.p);button('메뉴',()=>openPanel('menu'),document.querySelector('nav')).id='gameMenu';
$('stage').addEventListener('pointermove',e=>{if(p.settings.reducedMotion)return;const b=$('stage').getBoundingClientRect();$('stage').style.setProperty('--fx',100*(e.clientX-b.left)/b.width+'%');$('stage').style.setProperty('--fy',100*(e.clientY-b.top)/b.height+'%');});
document.addEventListener('keydown',e=>{if(r?.ending||document.querySelector('.night-cut')||!encounter.hidden||$('dialog').open||titleMode||['INPUT','SELECT','TEXTAREA','BUTTON'].includes(e.target.tagName)||e.ctrlKey||e.altKey||e.metaKey)return;if(e.repeat&&(e.code==='Space'||/^[1-9]$/.test(e.key))){e.preventDefault();return;}if(e.code==='Space'){e.preventDefault();$('choices').querySelector('button')?.click();}if(/^[1-9]$/.test(e.key))$('choices').querySelectorAll(':scope > button')[+e.key-1]?.click();if(e.key.toLowerCase()==='m')openPanel('map');if(e.key.toLowerCase()==='f')$('flashBtn').click();if(e.key.toLowerCase()==='j')openPanel('journal');});
setInterval(()=>{if(titleMode||!r||r.ending||document.hidden||$('dialog').open||!encounter.hidden){elapsed=Date.now();return;}r.seconds+=1;const pages=block()?.pages||[];const readDone=r.page>=pages.length-1;if(!document.querySelector('.night-cut')&&danger()&&readDone&&p.settings.timers&&r.flags.timerArmed===r.scene+':'+(r.scene==='C507'?r.performanceStep:r.survivalStep)&&r.location===E.routes[r.scene].location){const seconds=10-Math.floor((Date.now()-elapsed)/1000);if($('timerLabel'))$('timerLabel').textContent=Math.max(0,seconds)+'초 · 안전 행동 대기';if(seconds<=0){elapsed=Date.now();runAction({type:'choice',id:r.scene==='C507'?'continue':r.scene==='C201–C203'?'wait':'hide'});}}else elapsed=Date.now();},1000);
window.addEventListener('pagehide',()=>{if(!titleMode&&r)autosave();});document.addEventListener('visibilitychange',()=>{elapsed=Date.now();if(document.hidden){audio.stopScore();autosave();}else if(!titleMode)audio.scene(r.location,danger(),r.ending==='END_01',scorePhase(),titleMode?null:r?.ending);});
window.addEventListener('resize',()=>{if(r&&!titleMode&&!r.ending)renderInspect();});$('sceneArt').onload=()=>{if(r&&!titleMode&&!r.ending)renderInspect();};
window.addEventListener('scroll',()=>{const el=document.querySelector('.ending-progress');if(el)el.style.width=Math.min(100,window.scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight)*100)+'%';},{passive:true});
// Restrained original dust, light shafts and snow; stops drawing in reduced motion.
const canvas=$('atmosphere'),ctx=canvas.getContext('2d');let tick=0;const motes=Array.from({length:55},(_,i)=>({x:(i*79.13)%100,y:(i*41.77)%100,r:.4+(i%4)*.4}));function draw(){requestAnimationFrame(draw);if(document.hidden)return;const bounds=canvas.getBoundingClientRect();if(canvas.width!==Math.round(bounds.width)||canvas.height!==Math.round(bounds.height)){canvas.width=Math.round(bounds.width);canvas.height=Math.round(bounds.height);}const w=canvas.width,h=canvas.height;ctx.clearRect(0,0,w,h);if(p.settings.reducedMotion)return;tick+=.08;const grad=ctx.createLinearGradient(w*.75,0,w*.35,h);grad.addColorStop(0,'rgba(152,187,178,.035)');grad.addColorStop(.5,'rgba(139,172,166,.015)');grad.addColorStop(1,'transparent');ctx.fillStyle=grad;ctx.beginPath();ctx.moveTo(w*.66,0);ctx.lineTo(w*.74,0);ctx.lineTo(w*.54,h);ctx.lineTo(w*.13,h);ctx.fill();for(const m of motes){ctx.fillStyle=titleMode?'rgba(202,222,218,.32)':'rgba(194,211,199,.19)';ctx.beginPath();ctx.arc(((m.x+Math.sin(tick*.02+m.y)*2)%100)/100*w,((m.y+tick*.13)%100)/100*h,m.r,0,Math.PI*2);ctx.fill();}}draw();showTitle();if(REVIEW){reviewTools();if(slots.auto)resume('auto',false);}
})();
