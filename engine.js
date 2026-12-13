(function(root){
'use strict';
const VERSION=1, CONTENT='0.16.1';
const linear=['P01','P02','P03–P04','P05','C101','C102','C103','C104–C105','C106','C201–C203','C204','C205','C206','C207','C301','C302','C303','C304','C305','C306–C307'];
const locations=['bio_room','bio_room','hall3','hall3','jeongyo_room','entrance','stairs2','hall2','hall2','closet','security','security','archive','archive','dance','dance','hall2','hall2','broadcast','hall2'];
const WORLD=typeof module!=='undefined'?require('./content.json').map:root.SNContent.map;
const routes={};linear.forEach((id,i)=>routes[id]={next:linear[i+1],location:locations[i]});
[['C4A01–02','C4A03–04','practice3'],['C4A03–04','C4A05','practice3'],['C4A05','C4A06','practice3'],['C4A06','C501–02','practice3'],['C4B01–03','C4B04–05','practice3'],['C4B04–05','C4B06–07','practice3'],['C4B06–07','C501–02','practice3'],['C501–02','C503–04','waiting'],['C503–04','C505','recital'],['C505','C506','recital'],['C506','C507','recital'],['C507','C508','recital'],['C508',null,'recital']].forEach(([id,next,location])=>routes[id]={next,location});
Object.assign(routes,{C106H:{next:'C201–C203',location:'classroom'},C202_EXIT:{next:'C204',location:'hall2'},C303P:{next:'C304',location:'hall2'},C303F:{next:'C306–C307',location:'faculty'},C4A_QUIET:{next:'C4A05',location:'practice3'},C4A_PLAN:{next:'C4A05',location:'practice3'},C507_SOLO:{next:'C508',location:'recital'},C507_EMPTY:{next:'C508',location:'recital'},C508_SIDE:{next:null,location:'rear_exit'},C508_OUTSIDE:{next:null,location:'rear_exit'},C508_HOLD:{next:null,location:'recital'},C4A_PROMISE:{next:'C4A05',location:'practice3'}});routes.C509={next:null,location:'rear_exit'};routes['C201–C203'].next='C202_EXIT';
Object.assign(routes,{"C1X_HALL": {"next": "C1X_RETURN", "location": "hall2"}, "C1X_STORE": {"next": "C1X_RETURN", "location": "instrument_store"}, "C1X_CASE": {"next": "C1X_RETURN", "location": "instrument_store"}, "C1X_LISTEN": {"next": "C1X_RETURN", "location": "instrument_store"}, "C1X_ROOM": {"next": "C1X_RETURN", "location": "ensemble_room"}, "C1X_ECHO": {"next": "C1X_RETURN", "location": "ensemble_room"}, "C1X_PHONE": {"next": "C1X_RETURN", "location": "faculty"}, "C1X_CALL": {"next": "C1X_RETURN", "location": "faculty"}, "C1X_LOCKED": {"next": "C1X_RETURN", "location": "hall2"}, "C1X_RETURN": {"next": "C1X_HALL", "location": "hall2"}, "C1X_WINDOW": {"next": "C104–C105", "location": "hall2"}});routes.C103.next='C1X_HALL';routes.C207.next='C2X_CHASE';routes.C2X_CHASE={next:'C301',location:'hall2'};
const clone=x=>JSON.parse(JSON.stringify(x)), has=(r,id)=>r.clues.includes(id), add=(a,x)=>{if(!a.includes(x))a.push(x)};
function newRun(seed=Date.now()){return {schemaVersion:VERSION,contentVersion:CONTENT,runId:'night-'+seed+'-'+Math.random().toString(36).slice(2,8),seed,realSide:seed%2?'left':'right',scene:'P01',page:0,location:'bio_room',visited:['bio_room'],clues:[],items:['phone'],inspected:[],effects:[],log:[],choices:[],flags:{},phase:0,trust:1,threat:0,evidence:0,bio:{alive:true,injury:0,status:'free',escaped:false},jeongyo:{alive:true,injury:0,status:'free',escaped:false},companion:'real',fakeEscaped:false,broadcastReady:false,understoodRitual:false,ritualStopped:false,duetCompleted:false,relationshipRestored:false,survivalStep:0,performanceStep:0,ending:null,seconds:0,travel:null};}
function profile(){return {schemaVersion:VERSION,completedEndings:[],committedRuns:[],runCount:0,lastCompletedRun:null,settings:{volume:.4,ambient:.6,music:.5,effects:.65,reducedMotion:false,highContrast:false,timers:false,subtitles:true,flash:false,fontSize:15}};}
function canPromise(r){return r.relationshipRestored||!!(r.flags.rescued&&r.flags.rescueTalk)}
function signalReady(r){return r.broadcastReady&&r.flags.consoleArmed&&r.flags.signalTriggered&&['D02','D07','D08'].every(x=>has(r,x))}
function ending(r){const b=r.bio.alive&&r.bio.escaped,j=r.jeongyo.alive&&r.jeongyo.escaped;if(b&&j&&r.companion==='real'&&r.ritualStopped&&r.duetCompleted&&r.broadcastReady&&r.understoodRitual)return 'END_01';if(b&&r.fakeEscaped&&!j)return 'END_07';if(b&&j&&r.relationshipRestored)return 'END_02';if(b&&j)return 'END_03';if(b)return 'END_04';if(j)return 'END_05';return 'END_06';}
function commit(p,r){p=clone(p);if(!r.ending||p.committedRuns.includes(r.runId))return p;add(p.completedEndings,r.ending);add(p.committedRuns,r.runId);p.runCount++;p.lastCompletedRun={ending:r.ending,hideLocation:r.flags.hideLocation||'closet',selectedChoices:r.choices,itemFlags:r.items};return p;}
function pageRoom(r){const id=r.scene,p=r.page;if(id==='C202_EXIT')return p===0?'closet':p>=3?'stairs2':'hall2';if(id==='C101')return p<3?'hall3':'stairs3';if(id==='C204'&&p===0)return 'stairs1';if(id==='C301')return p<2?'hall2':'dance';if(id==='C302')return p===1?'classroom':'hall2';if(id==='C4A01–02')return p<4?'hall2':'practice3';return routes[id]?.location||r.location;}
function companionPresent(r){if(r.scene==='C104–C105'&&r.page>=6)return false;if(r.ending||r.travel||['P01','P02','C106','C507','C302','C303','C303P','C303F','C304','C305','C306–C307','C508_OUTSIDE'].includes(r.scene))return false;if(r.scene==='P03–P04'&&r.page<2)return false;return r.companion!=='none';}
function companionOptions(r){if(!companionPresent(r))return [];if(r.location==='closet')return[{id:'state',label:'작게 입을 움직인다. “다친 데 없어?”'},{id:'listen',label:'정요의 손을 가만히 누르고 귀를 기울인다'}];const opts=[{id:'state',label:'“괜찮아?”'},{id:'route',label:'“어디부터 확인할까?”'},{id:'listen',label:'“잠깐. 소리 들어 봐.”'}];if(!r.flags.separated&&!r.flags.gripKnown)opts.push({id:'grip',label:'말없이 손을 내민다'});if(r.items.includes('archive_key')&&!r.flags.keyEntrusted&&!r.flags.separated)opts.push({id:'key',label:'자료실 열쇠를 맡긴다'});return opts;}
function companionReply(r,id){const fake=r.companion==='fake';if(id==='state')return fake?'“괜찮아. 지금은 앞으로 가자.”\n정요는 비오의 손이 아니라 문 쪽을 보고 있었다.':r.flags.wristMark?'“손목? 움직이는 데는 괜찮아.”\n정요가 비오에게 손을 펴 보였다. 소매 끝으로 아까 잡았던 자국이 보였다.':r.flags.tornSleeve?'“소매만 걸렸어.”\n정요가 찢어진 천을 안쪽으로 접어 넣었다.':'“넌?”\n정요가 되묻고, 비오가 고개를 끄덕일 때까지 기다렸다.';if(id==='grip')return '정요가 손을 잡았다. 엄지가 비오의 손등을 한 번 눌렀다.\n“있어. 여기.”';if(id==='key')return '비오가 열쇠 고리의 종이 명찰을 글씨가 안쪽으로 가도록 접었다. 정요가 열쇠를 받아 주머니에 넣었다.\n“필요하면 말해.”';if(id==='listen')return r.location==='closet'?'정요가 비오의 손을 가볍게 눌렀다.\n둘의 숨 사이로, 문에 가까운 쪽에서 한 번 더 숨소리가 났다.':r.location==='archive'?'정요가 서류를 넘기던 손을 멈췄다.\n“스피커. 아까부터 같은 데서 끊겨.”':r.location==='recital'?'정요가 건반에서 손을 뗐다. 객석의 의자가 뒤늦게 한 번 삐걱거렸다.\n“우리 소리가 아닌 게 있어.”':'정요가 잠시 걸음을 멈췄다. 비오의 발소리도 멎었다.\n“……이제 걸어 봐.”\n두 사람이 한 걸음 내디딘 뒤에야 다른 발소리가 따라왔다.';
 const routesByRoom={bio_room:'“일단 가방. 돌아올 수 있을지 모르잖아.”',entrance:'“경비실 모니터는 켜져 있었어. 문이 열리는지 다시 보자.”',stairs2:'“잠깐만. 우리 방금 여기 지나지 않았어?”',security:'“컴퓨터하고 모니터. 난 여기 있을게. 어디부터 볼래?”',archive:'“이름부터 보자. 날짜만 보고 넘기지 말고.”',dance:'“내 쪽을 봐. 거울 말고.”',practice3:'“어디로 가든 서로 보이는 데로 가자.”',waiting:'“문이 닫히기 전에 안쪽을 먼저 확인할까?”',recital:'“네가 첫 음 누르면 들을게. 내 소리가 들리는지도 확인해.”'};return fake?'“갈 데는 정해져 있잖아.”\n정요가 문손잡이에 손을 올렸다.':routesByRoom[r.location]||'“먼저 문 안을 보고, 그다음에 움직이자. 같이.”';}
function enter(r,id,instant=false){if(!routes[id])throw Error('Unknown scene');const from=r.location,to=pageRoom({...r,scene:id,page:0});if(from!==to){const path=walkingPath(from,to);for(const location of path)add(r.visited,location);r.lastTransition={from,to,path,page:0};}else r.lastTransition=null;delete r.flags.inlineDialogue;delete r.flags.talkingSide;delete r.flags.identityExchange;delete r.flags.identityReplyPending;r.flags.sceneVisits=r.flags.sceneVisits||{};r.flags.sceneVisits[id]=(r.flags.sceneVisits[id]||0)+1;r.travel=null;r.scene=id;r.page=0;r.location=to;add(r.visited,to);r.survivalStep=0;if(id==='C207')r.phase=2;if(id==='C302'){r.companion='none';r.jeongyo.status='isolated';r.flags.separated=true;}if(id==='C501–02')r.phase=3;if(id==='P05')r.phase=1;if(['C1X_STORE','C1X_ROOM','C1X_PHONE'].includes(id)){r.flags.wanderRooms=r.flags.wanderRooms||[];add(r.flags.wanderRooms,id);}if(id==='C1X_RETURN')r.flags.wanderReturns=(r.flags.wanderReturns||0)+1;}
function walkingPath(from,to){if(from===to)return[];const queue=[[from]],seen=new Set([from]);while(queue.length){const path=queue.shift(),last=path[path.length-1];for(const [a,b]of WORLD.edges){const next=a===last?b:b===last?a:null;if(!next||seen.has(next))continue;const p=path.concat(next);if(next===to)return p.slice(1);seen.add(next);queue.push(p);}}throw Error('No physical route: '+from+' → '+to);}
function travelChoice(r,id){const t=r.travel;if(id==='walk'){delete r.flags.lastTravelObservation;r.location=t.steps[t.index++];add(r.visited,r.location);if(t.index>=t.steps.length){const target=t.target;r.travel=null;enter(r,target,true);}return {run:r,cue:'step'};}if(['look-back','listen','check-phone'].includes(id)){const key='travel:'+t.target+':'+t.index+':'+id;if(!r.effects.includes(key)){add(r.effects,key);r.flags.lastTravelObservation=id;}return {run:r,message:id==='listen'?'발소리가 멎을 때까지 귀를 기울였다.':id==='look-back'?'지나온 문이 아직 그 자리에 있다.':'23:47. 시간은 움직이지 않는다.',cue:id==='listen'?'breath':'click'};}return {run:r,message:'현재 이동 경로에서 행동을 선택하세요.'};}

function requirements(r){if(r.scene==='P02'&&!r.items.includes('pencil'))return '가방에서 소지품을 챙기세요.';if(r.scene==='C102'&&!r.flags.exitChecked)return '현관문을 확인해 주세요.';if(r.scene==='C505'&&!has(r,'D10'))return '바닥의 보고서를 먼저 확인한다.';return null;}
function wanderReady(r){return !!r.flags.wanderRouteKnown||(r.flags.wanderRooms||[]).length>=2;}
function wanderDefault(r){const seen=r.flags.wanderRooms||[];return wanderReady(r)?'C1X_WINDOW':!seen.includes('C1X_STORE')?'C1X_STORE':!seen.includes('C1X_ROOM')?'C1X_ROOM':'C1X_PHONE';}
function storyChoices(r){const c=(id,label)=>({id,label});if(r.ending)return[];if(r.travel)return[c('walk',WORLD.rooms.find(v=>v.id===r.travel.steps[r.travel.index]).name+' 쪽으로 간다'),c('listen','잠시 멈춰 소리를 듣는다'),c('look-back','지나온 문을 돌아본다')];if(r.scene==='C2X_CHASE')return[c('advance','정요와 가까운 문 안으로 몸을 피한다'),c('chase-turn','모퉁이를 돌아 불빛을 끈다'),c('chase-run','정요의 손을 잡고 복도 끝까지 달린다')];if(r.scene==='C1X_HALL'){
 const primary=wanderDefault(r);
 const doors=[
  ['C1X_STORE','wander-store',(r.flags.wanderRooms||[]).includes('C1X_STORE')?'악기보관실로 돌아간다':'악기 케이스가 보이는 문을 연다'],
  ['C1X_ROOM','wander-room','피아노 소리가 났던 방을 확인한다'],
  ['C1X_PHONE','wander-phone','불이 켜진 교무실로 간다']
 ];
 const label=primary==='C1X_WINDOW'?'창가로 이어진 복도를 따라간다':doors.find(([target])=>target===primary)[2];
 return [c('advance',label),...doors.filter(([target])=>target!==primary).map(([,id,label])=>c(id,label)),...(!r.flags.wanderDoorChecked?[c('wander-door','바람이 들어오는 방화문을 당긴다')]:[])];
}if(r.scene==='C1X_STORE')return[...(!r.flags.wanderKnock?[c('wander-knock','닫힌 케이스를 두드려 본다')]:[]),c('wander-listen','안쪽 소리에 귀를 기울인다'),c('advance','정요와 문밖으로 나온다')];
if(r.scene==='C1X_ROOM')return[c('wander-play','피아노에서 짧게 소리를 내 본다'),c('advance','아무것도 건드리지 않고 나간다')];
if(r.scene==='C1X_ECHO')return[c('advance','건반에서 손을 떼고 정요에게 간다')];
if(r.scene==='C1X_PHONE')return[c('wander-call','수화기를 들어 본다'),c('advance','벨이 울리게 두고 교무실을 나온다')];
if(r.scene==='C1X_RETURN')return[c('advance','복도의 문들을 다시 살핀다')];
if(r.scene==='C103')return[...((r.flags.stairLoops||0)<2?[c('descend','반대편 계단으로 내려가 본다')]:[]),c('advance','계단을 벗어나 복도의 문들을 살핀다')];if(r.scene==='C301'&&r.page===2&&!r.flags.mirrorChecked)return[c('avoid-mirror','정요를 불러 문 쪽으로 물러난다')];if(r.scene==='C204')return[c('advance','경비실 컴퓨터를 켠다'),c('archive','열쇠를 챙겨 자료실로 간다'),c('follow','정요와 경비실을 나선다')];
 if(r.scene==='C205')return[c('advance','열쇠를 챙겨 자료실을 찾는다'),c('follow','컴퓨터를 끄고 정요와 나간다')];
 if(r.scene==='C303P')return[c('faculty','벨소리가 난 교무실로 간다'),c('broadcast','천장 스피커의 전선을 따라간다')];
 if(r.scene==='C303F')return[c('advance','정요를 부르며 복도로 돌아간다'),c('side-exit','안내도에 표시된 후문을 확인한다')];
 if(r.scene==='C4A_QUIET')return[c('advance','잡은 손을 놓지 않는다'),c('plan','우리가 본 것을 이야기한다')];
 if(r.scene==='C4A_PLAN')return[c('advance','휴대전화를 내리고 정요를 본다'),...(r.flags.sideExitKnown?[c('side-exit','교무실에서 본 후문으로 간다')]:[]),c('recover-signal','방송실을 먼저 확인한다')];
 if(r.scene==='C507_SOLO')return[c('finish-solo','빈 옆자리를 두고 끝까지 친다'),c('stop','손을 떼고 피아노에서 물러난다'),c('duet','옆자리에 와 달라고 부른다')];
 if(r.scene==='C507_EMPTY')return[c('stop','건반에서 손을 떼고 일어난다'),...(!r.jeongyo.escaped&&r.companion!=='real'?[c('rescue','문밖에서 들리는 목소리를 찾는다')]:[]),c('finish-solo','혼자서라도 곡을 끝낸다')];
 if(r.scene==='C508_SIDE')return[...(r.companion==='real'?[c('together','정요와 나란히 후문을 빠져나간다')]:[]),c('alone','혼자 문밖으로 나간다'),c('return',r.companion==='real'?'나가지 않고 함께 안으로 돌아간다':'문을 놓고 정요를 찾으러 돌아간다')];
 if(r.scene==='C304')return[...(has(r,'CAM')?[c('help','CCTV에서 본 우회로를 따른다')]:[]),c('hide','불빛이 새는 문 안으로 들어가 닫는다'),c('run','방송실 문까지 곧장 달린다')];if(['C106','C201–C203'].includes(r.scene))return r.scene==='C201–C203'?[c('wait','숨을 고르고 기다린다'),c('peek','문틈을 확인한다'),c('check','정요의 상태를 확인한다')]:[c('help','정요에게 돌아간다'),c('hide','교실 문을 열어 정요를 안으로 끌어당긴다'),c('run','정요를 부르며 달린다')];
 if(r.scene==='C206'&&r.flags.recoveryReturn)return[c('advance','무대로 돌아간다'),c('recover-signal','방송실의 연결을 확인한다')];if(r.scene==='C303')return[c('call','문자에 적힌 번호로 전화한다'),c('faculty','교무실 쪽을 확인한다'),c('broadcast','방송실 쪽으로 발소리를 따라간다')];if(r.scene==='C306–C307')return[c('left','왼쪽 정요와 이동'),c('right','오른쪽 정요와 이동')];
 if(r.scene==='C4A03–04')return[c('reconcile','“나도 네가 피아노를 계속 치면 좋겠어.”'),c('quiet','말을 고르다 정요 곁에 머문다'),c('plan','“지금은 같이 나가는 것부터 생각하자.”')];
 if(r.scene==='C4B04–05')return[c('answer','걸려 온 전화를 받는다'),c('ignore','전화를 거절하고 남겨진 문자를 확인한다')];
 if(r.scene==='C4B06–07')return[c('rescue','전화를 건 정요를 찾으러 무대 뒤로 간다'),c('believe','곁에 있는 정요와 이동'),c('alone','혼자 빠져나간다')];
 if(r.scene==='C501–02'&&r.companion!=='real')return[c('rescue','무대 뒤에서 정요를 다시 찾는다'),c('advance','무대로 이동')];
 if(r.scene==='C506')return[...(r.companion==='real'?[c('hold-exit','정요에게 먼저 나가서 길을 봐 달라고 한다')]:[]),c('duet','옆자리를 비워 두고 첫 마디를 짚는다'),c('exit','예정에 없는 음을 먼저 누른다'),c('door','비상구 손잡이를 눌러 본다'),c('solo','첫 번째 악보를 펼쳐 건반에 손을 올린다'),...(!r.jeongyo.escaped&&r.companion!=='real'?[c('rescue','대기실 쪽에서 들린 소리를 확인한다')]:[]),...((has(r,'D02')||has(r,'D07'))?[c('recover','확보한 기록을 휴대전화에서 다시 펼친다')]:[])];
 if(r.scene==='C507')return[c('continue','정요의 연주를 듣고 계속한다'),c('look','관객을 확인하면서 연주를 유지한다'),c('stop','연주를 멈추고 비상구로 간다')];
 if(r.scene==='C508_HOLD')return[c('finish-solo','정요 대신 내가 마지막 마디를 친다'),c('join','“올라오지 마. 내가 갈게.” 계단을 내려간다'),c('back-to-stage','정요의 순서를 지우러 무대로 돌아간다')];if(r.scene==='C508'&&r.flags.jeongyoOutside)return[c('join','정요가 기다리는 계단으로 내려간다'),c('stay','악보를 들고 무대 쪽을 다시 확인한다')];if(r.scene==='C508_OUTSIDE')return[c('reopen','유리창을 두드려 안쪽에 신호를 보낸다'),c('wait-snow','계단 아래에서 정요에게 답장을 보낸다'),c('follow-steps','문자를 믿고 정문으로 달려간다')];
 if(r.scene==='C508')return[...(r.companion!=='none'?[c('together','“셋에 뛰자.” 정요와 박자를 맞춘다')]:[]),c('alone','“내가 먼저 나가 볼게.” 눈 위의 발자국을 살핀다'),...(r.companion==='real'?[c('first','정요에게 밖에서 길을 확인해 달라고 한다')]:[]),c('stay','피아노 위에 남은 다음 순서를 확인한다')];
 return[c('advance',r.scene==='P01'?'연습실을 살펴본다':'다음 장소로 이동')];}
function sceneConversation(r){if(!companionPresent(r)||['C4A03–04','C4A05','C4A_QUIET','C4A_PLAN','C507','C508','C508_HOLD'].includes(r.scene))return null;let q=null;
 if(['C204','C205','C206'].includes(r.scene)&&r.items.includes('archive_key')&&!r.flags.keyEntrusted&&!r.flags.separated)q={kind:'key',label:'“열쇠는 네가 갖고 있어 줄래?”'};
 else if(r.scene==='C204'&&!r.flags.gripKnown)q={kind:'grip',label:'“정요야, 잠깐 손 좀 줘.”'};
 else if(r.scene==='C103')q={kind:'route',label:(r.flags.stairLoops||0)>0?'“……우리 아직도 2층이지?”':'“반대편 계단은 어디로 이어져?”',reply:(r.flags.stairLoops||0)>0?'정요가 벽의 층수를 손전등으로 비췄다.\n“……응. 아직도 2층이야.”':'“여기도 1층으로 내려가는 계단이야.”\n정요가 난간 너머를 내려다보았다.'};
 else if(r.scene==='C204'||r.scene==='C205')q={kind:'route',label:'“넌 어느 쪽을 볼래?”'};
 else if(r.scene==='C206')q={kind:'listen',label:'“방금 종이 넘기는 소리, 네가 낸 거야?”'};
 else if(r.scene==='C501–02'&&r.flags.rescued)q={kind:'state',label:'“아까 네 전화, 바로 믿지 못해서 미안해.”',reply:'“나도 네 목소리를 두 번이나 들었어. 어느 쪽에 대답해야 할지 모르겠더라.”\n정요가 잠깐 웃었다. “그래도 나 찾으러 왔잖아.”'};
 else if(r.location==='closet')q={kind:'listen',label:'정요의 손을 누르고 함께 귀를 기울인다'};
 if(q&&r.effects.includes('talk:'+r.scene+':'+q.kind))return null;return q;
}
function identityQuestions(r){return [{id:'memory',label:'“복도에서 내가 어떻게 했지?”'},{id:'grip',label:'정요의 손을 잠깐 잡아 본다'},...(r.flags.keyEntrusted?[{id:'key',label:'“아까 맡긴 열쇠, 보여 줄래?”'}]:[]),...(r.flags.signalReviewed?[{id:'knowledge',label:'“방송실에서 무슨 얘기 들었어?”'}]:[])];}
function choices(r){if(r.ending)return [];if(r.scene==='C509')return [{id:'rest',label:'“내일은 쉬자. 오늘은 그냥 집에 가고 싶어.”'},{id:'practice',label:canPromise(r)?'“같이 할래? 내일 3번 방에서.”':'“응. 난 평소처럼 아침에 갈 거야.”'}];if(r.scene==='C306–C307'&&r.flags.identityReplyPending)return [{id:'identity-next',label:'표정을 살피고 다시 묻는다'}];if(r.scene==='C306–C307'){const side=r.flags.talkingSide;if(!side)return [{id:'face-left',label:'왼쪽 정요에게 다가가 묻는다'},{id:'face-right',label:'오른쪽 정요에게 다가가 묻는다'}];return [...identityQuestions(r).map(q=>({id:'ask-'+q.id,label:q.label})),{id:side,label:(side==='left'?'왼쪽':'오른쪽')+' 정요와 함께 간다'},{id:'compare-other',label:'반대편 정요에게도 물어본다'}];}const main=storyChoices(r),q=sceneConversation(r);return q?[...main,{id:'talk-'+q.kind,label:q.label}]:main;}
function transition(input,action,map){const r=clone(input);let message='',cue='click';if(r.ending)return {run:r,message:'엔딩이 기록되었습니다.',cue};if(r.travel&&action.type==='choice')return travelChoice(r,action.id);if(r.travel&&!['page'].includes(action.type))return {run:input,message:'먼저 이동 중인 문을 확인하세요.',cue};
 const once=(key,fn)=>{if(r.effects.includes(key))return false;add(r.effects,key);fn();return true};
 if(action.type==='page'){if(r.scene==='C505'&&action.page>0&&!has(r,'D10'))return {run:r,message:'바닥의 보고서를 먼저 확인한다.'};delete r.flags.inlineDialogue;const from=r.location;r.lastTransition=null;r.page=Math.max(0,action.page|0);r.location=pageRoom(r);add(r.visited,r.location);if(from!==r.location)r.lastTransition={from,to:r.location,path:walkingPath(from,r.location),page:r.page};if(r.scene==='C4A_PLAN'&&r.page>=3)r.flags.planningPhotoSeen=true;if(r.scene==='C4A06'&&r.page>=1)r.flags.oldPhoneFound=true;return {run:r,message,cue};}
 if(action.type==='inspect'){delete r.flags.inlineDialogue;
  const key=r.location+':'+action.id;add(r.inspected,key);
  switch(action.id){
   case 'wander-key':r.flags.wanderEchoHeard=true;r.flags.inlineDialogue={scene:r.scene,text:'비오는 건반에서 손을 뗐다. 잠깐 뒤 같은 음이 복도에서 돌아왔다.\n정요는 피아노에 손을 대고 있지 않았다.'};break;case 'bag':add(r.items,'pencil');add(r.items,'score');break;
   case 'exit':r.flags.exitChecked=true;break;
   case 'map':r.flags.map=true;break;
   case 'stairs':r.flags.stairPasses=(r.flags.stairPasses||r.flags.stairLoops||0)+1;r.flags.stairLoops=Math.min(2,(r.flags.stairLoops||0)+1);message='계단을 내려왔지만 다시 2F다. '+r.flags.stairLoops+' / 2';cue='step';break;
   case 'cup':break;
   case 'key':add(r.items,'archive_key');break;
   case 'entrust':if(r.items.includes('archive_key'))once('entrust',()=>{r.trust++;r.flags.keyEntrusted=true});break;
   case 'poster':r.flags.posterRead=true;break;case 'programme':r.flags.programmeRead=true;r.flags.map=true;break;case 'ids':add(r.items,'old_ids');break;
   case 'mirror':r.flags.mirrorChecked=true;cue='mirror';break;
   case 'signal':r.flags.signalReviewed=true;break;
   case 'register':if(r.flags.signalReviewed&&r.location==='broadcast'){r.broadcastReady=true;add(r.clues,'D07');}break;
   case 'disarm':r.flags.consoleArmed=false;r.flags.signalTriggered=false;break;case 'arm':if(r.broadcastReady)r.flags.consoleArmed=true;break;case 'trigger':if(r.broadcastReady&&r.flags.consoleArmed&&r.scene==='C507'&&r.performanceStep===1)r.flags.signalTriggered=true;break;case 'CAM':add(r.clues,'CAM');break;case 'D01':case 'D02':case 'D03':case 'D04':case 'D05':case 'D06':case 'D07':case 'D08':case 'D09':case 'D10':add(r.clues,action.id);break;
   default:break;
  }
 }else if(action.type==='companion'){if(!companionOptions(r).some(x=>x.id===action.id))return {run:input,message:'지금은 정요와 말을 나눌 수 없다.'};const line=companionReply(r,action.id);if(action.id==='grip'){r.flags.gripKnown=true;r.trust=Math.min(4,r.trust+1);}if(action.id==='key'){r.flags.keyEntrusted=true;r.trust=Math.min(4,r.trust+1);}if(action.id==='listen')r.flags.sharedListening=true;add(r.effects,'companion:'+r.scene+':'+action.id);r.flags.lastCompanionReply={id:action.id,scene:r.scene,text:line};return {run:r,dialogue:line,cue:'click'};
 }else if(action.type==='move'){return {run:input,message:'이동할 곳은 현재 장면의 행동에서 선택할 수 있다.'};
 }else if(action.type==='evidence'){
  if(r.scene!=='C306–C307'||!['left','right'].includes(action.side)||!['knowledge','stop','key','memory','grip'].includes(action.question))return {run:input,message:'지금은 비교할 수 없습니다.'};
  const real=action.side===r.realSide;
  const responses={memory:real?((r.flags.fallChoice==='hide'||r.flags.lastSurvivalChoice==='C106:hide')?'“네가 문 열었어. 나 끌어당기고…… 소매가 걸린 건 그다음이었나.”':r.flags.wristMark?'“네가 돌아왔잖아. 손목 잡았을 때, 그제야 숨이 좀 쉬어졌어.”':'“네가 이름 불렀어. 돌아보지는 않았고…… 나는 계속 뒤따라갔어.”'):((r.flags.fallChoice==='hide'||r.flags.lastSurvivalChoice==='C106:hide')?'“문이 닫힐까 봐 네가 붙잡고 있었잖아. 내가 먼저 들어갔고. 소매는 그때 걸렸어.”':'“내 이름 불렀잖아. 뒤에서 또 대답해서…… 네가 돌아봤고. 그때 손 잡았어.”'),grip:real?'정요가 손을 맞잡았다. 엄지가 손등을 한 번 눌렀다.\n“손 차갑다. 아까부터 이랬어?”':'정요가 손을 맞잡고 비오의 얼굴을 살폈다. 잠깐 뒤 엄지가 손등을 눌렀다.\n“계속 떨고 있었잖아. 괜찮아?”',knowledge:real?'“네가 문 열고 나올 때 소리 끊기는 건 들었어. 안에서는 무슨 얘기였는데?”':'“끝나기 전에…… 그 말 아니었어? 문밖에서 조금 들렸어. 내가 잘못 들었나.”',stop:real?'“바꿔서 쳐 보자는 거지? 해 보자. 네가 시작하면 맞출게.”':'“바꿔서 쳐 보자. 네가 시작해. 끝나는 데까지 내가 맞출게.”',key:r.flags.keyEntrusted?(real?'정요가 주머니에서 열쇠를 꺼냈다. 접힌 명찰의 겉면에는 글씨가 없었다.\n“잃어버린 줄 알고 아까도 만져 봤어.”':'정요가 열쇠를 내밀었다. 두 겹으로 접힌 명찰 위에 자료실이라는 글씨가 보였다.\n“여기 있어. 계속 갖고 있었어.”'):'비오는 자신의 주머니 속 열쇠를 만졌다.'};
  if(!r.flags[action.side+'_'+action.question])r.evidence++;
  r.flags[action.side+'_'+action.question]=responses[action.question];r.flags.identityReplyPending=true;r.flags.identityExchange={side:action.side,question:action.question,answer:responses[action.question]};r.flags.inlineDialogue={scene:r.scene,text:responses[action.question]};r.log.push({id:'answer:'+action.side+':'+action.question+':'+r.log.length,text:responses[action.question]});

 }else if(action.type==='solve'){
  if(r.scene!=='C506')return {run:input,message:'무대에서 기록을 대조하세요.'};
  if(!['D02','D07','D08'].every(x=>has(r,x)))return {run:input,message:'VHS·종료 신호·프로그램을 확인하세요. 대기실에서 복구할 수 있습니다.'};
  if(JSON.stringify(action.answers)!==JSON.stringify(['exchange','merge','during']))return {run:input,message:'기록과 일치하지 않습니다. VHS 전사와 제어기 지침을 다시 비교하세요.'};
  r.understoodRitual=true;message='두 독주의 일대일 대응을 깨고, 연주가 이어지는 동안 종료 선언을 완료해야 합니다.';
 }else if(action.type==='choice'){
  if(r.scene==='C1X_HALL'&&action.id==='wander-room'&&wanderDefault(r)==='C1X_ROOM')action={...action,id:'advance'};
  if(!choices(r).some(c=>c.id===action.id)&&!(r.scene==='C306–C307'&&['left','right'].includes(action.id)))return {run:input,message:'현재 선택할 수 없는 행동입니다.'};
  const id=action.id;add(r.choices,r.scene+':'+id);
  if(r.scene==='C509'){r.flags.gateReply=id;r.relationshipRestored=canPromise(r)&&id==='practice';r.ending=ending(r);return {run:r,cue:'step'}}if(id==='identity-next'){r.flags.identityReplyPending=false;return {run:r,cue:'click'};}else if(['chase-door','chase-turn','chase-run'].includes(id)){r.flags.archiveEscape=id;enter(r,'C301');return {run:r,cue:'step'};}else if(id.startsWith('talk-')){const q=sceneConversation(r);if(!q||id!=='talk-'+q.kind)return {run:input};const result=transition(r,{type:'companion',id:q.kind},map),next=result.run;const reply=q.reply||result.dialogue||'';add(next.effects,'talk:'+r.scene+':'+q.kind);if(r.scene==='C501–02'&&r.flags.rescued)next.flags.rescueTalk=true;next.flags.inlineDialogue={scene:r.scene,text:q.label+'\n\n'+reply};next.log.push({id:'dialogue:'+r.scene+':'+q.kind,text:next.flags.inlineDialogue.text});return {run:next,cue:'click'};
  }else if(id==='face-left'||id==='face-right'||id==='compare-other'){delete r.flags.identityExchange;r.flags.talkingSide=id==='compare-other'?(r.flags.talkingSide==='left'?'right':'left'):id.slice(5);r.flags.inlineDialogue={scene:r.scene,text:r.flags.talkingSide==='left'?'비오는 왼쪽 정요를 보았다. 정요도 비오를 바라보았다.':'비오는 오른쪽 정요에게로 시선을 옮겼다. 같은 얼굴이 비오를 기다리고 있었다.'};
  }else if(id.startsWith('ask-')){const question=id.slice(4),q=identityQuestions(r).find(x=>x.id===question);if(!q)return {run:input};const result=transition(r,{type:'evidence',side:r.flags.talkingSide,question},map),next=result.run;next.flags.inlineDialogue={scene:r.scene,text:q.label+'\n\n'+next.flags[r.flags.talkingSide+'_'+question]};return {run:next,cue:'click'};
  }else if(id.startsWith('wander-')){const target={'wander-store':'C1X_STORE','wander-room':'C1X_ROOM','wander-phone':'C1X_PHONE','wander-door':'C1X_LOCKED','wander-knock':'C1X_CASE','wander-listen':'C1X_LISTEN','wander-play':'C1X_ECHO','wander-call':'C1X_CALL'}[id];if(id==='wander-door')r.flags.wanderDoorChecked=true;if(id==='wander-knock')r.flags.wanderKnock=true;if(id==='wander-call')r.flags.wanderRouteKnown=true;if(target)enter(r,target);
}else if(id==='advance'){
   const req=requirements(r);if(req)return {run:input,message:req};if(r.scene==='C1X_HALL'){enter(r,wanderDefault(r));return {run:r,cue:'step'};}if(r.scene==='C2X_CHASE')r.flags.archiveEscape='chase-door';if(r.scene==='C205')add(r.items,'archive_key');if(r.scene==='C303F')r.flags.sideExitKnown=true;if(r.scene==='C4A_QUIET'){r.flags.silentCare=true;}if(r.scene==='C4A_PLAN')r.flags.sharedPlan=true;
   if(r.scene==='C501–02'&&r.flags.rescueReturn){const target=r.flags.rescueReturn;delete r.flags.rescueReturn;enter(r,target);}else if(r.scene==='C206'&&r.flags.recoveryReturn){const target=r.flags.recoveryReturn;delete r.flags.recoveryReturn;enter(r,target);}else if(r.scene==='C305'&&r.flags.signalRecovery){delete r.flags.signalRecovery;const target=r.flags.recoveryReturn;delete r.flags.recoveryReturn;enter(r,target||'C506');}else if(routes[r.scene].next)enter(r,routes[r.scene].next);
  }else if(id==='descend'){r.flags.stairPasses=(r.flags.stairPasses||r.flags.stairLoops||0)+1;r.flags.stairLoops=Math.min(2,(r.flags.stairLoops||0)+1);r.page=0;r.lastTransition={from:'stairs2',to:'stairs2',path:['stairs1','stairs2'],page:0};cue='step';
  }else if(id==='avoid-mirror'){r.flags.mirrorAvoided=true;enter(r,'C302');
  }else if(id==='join'){r.bio.escaped=true;r.jeongyo.escaped=true;r.bio.status='free';r.jeongyo.status='free';enter(r,'C509');
  }else if(id==='back-to-stage'){r.flags.jeongyoOutside=true;r.companion='none';enter(r,'C506');
  }else if(id==='reopen'){r.flags.outsideReturn=true;enter(r,'C508');
  }else if(id==='wait-snow'){
   r.flags.snowReply=true;r.companion='fake';r.jeongyo.escaped=false;r.jeongyo.status='captured';r.bio.escaped=true;r.fakeEscaped=true;r.ending=ending(r);
  }else if(id==='follow-steps'){r.bio.escaped=true;r.ending=ending(r);
  }else if(id==='side-exit'){r.flags.sideExitKnown=true;r.flags.sideExitReturn=r.scene;enter(r,'C508_SIDE');
  }else if(id==='return'){enter(r,r.flags.sideExitReturn||'C303F');
  }else if(id==='archive'){add(r.items,'archive_key');enter(r,'C206');
  }else if(id==='follow'){r.flags.recordsSkipped=true;enter(r,'C301');
  }else if(id==='finish-solo'){r.flags.solo=true;r.bio.status='captured';if(!r.jeongyo.escaped)r.jeongyo.status='captured';r.ending=ending(r);
  }else if(['C106','C201–C203','C304'].includes(r.scene)){
   const scene=r.scene;once(scene+':resolved',()=>{
    if(scene==='C106'){r.flags.fallChoice=id;
     if(id==='help'){r.trust=Math.min(4,r.trust+1);r.flags.wristMark=true;}
     else {r.threat=Math.min(4,r.threat+1);if(id==='hide')r.flags.tornSleeve=true;}
    }else if(scene==='C201–C203'){
     if(id==='peek')r.threat=Math.min(4,r.threat+1);
     else if(id==='check'){r.evidence++;r.flags.handWound=true;}
     else r.threat=Math.max(0,r.threat-1);
    }else r.threat=Math.max(0,Math.min(4,r.threat+(id==='run'?1:-1)));
    if(r.threat>=4){r.bio.injury=Math.min(2,r.bio.injury+1);r.threat=2;if(r.bio.injury===2)r.jeongyo.status='captured';}
   });
   r.flags.hideLocation=r.location;r.flags.lastSurvivalChoice=scene+':'+id;
   cue=id==='peek'?'mirror':'step';
   enter(r,routes[scene].next);
  }else if(['C303','C303P'].includes(r.scene)&&['call','faculty','broadcast'].includes(id)){r.flags.speakerConflict=true;enter(r,id==='call'?'C303P':id==='faculty'?'C303F':'C304');
  }else if(['left','right'].includes(id)){
   r.companion=id===r.realSide?'real':'fake';r.jeongyo.status=r.companion==='real'?'free':'captured';enter(r,r.companion==='real'?'C4A01–02':'C4B01–03');
  }else if(id==='reconcile'||id==='quiet'||id==='plan'){if(id==='reconcile'){r.relationshipRestored=true;r.trust=Math.min(4,r.trust+1);}r.flags.conversationChoice=id;enter(r,id==='reconcile'?'C4A_PROMISE':id==='quiet'?'C4A_QUIET':'C4A_PLAN');
  }else if(id==='answer'||id==='ignore'){r.flags.rescueKnown=id==='answer';enter(r,'C4B06–07');
  }else if(id==='rescue'){if(r.threat>=3)r.bio.injury=Math.min(2,r.bio.injury+1);r.companion='real';r.jeongyo.status='free';r.jeongyo.alive=true;r.flags.rescued=true;message='';if(r.scene==='C4B06–07')enter(r,'C501–02');if(['C506','C507_EMPTY'].includes(r.scene)){r.flags.rescueReturn='C506';enter(r,'C501–02');}
  }else if(id==='believe'){r.companion='fake';enter(r,'C501–02');
  }else if(id==='alone'&&r.scene==='C4B06–07'){r.companion='none';enter(r,'C501–02');
  }else if(id==='recover-signal'){r.flags.signalRecovery=true;if(!r.flags.recoveryReturn)r.flags.recoveryReturn=r.scene==='C4A_PLAN'?'C4A_PLAN':'C501–02';enter(r,'C305');}else if(id==='recover'){r.flags.inlineDialogue={scene:r.scene,text:'비오는 주머니에서 휴대전화를 꺼냈다. 확인해 둔 기록은 그대로 남아 있었다.'};return {run:r,panel:'records',cue:'click'};
  }else if(id==='stop'&&r.scene==='C507'&&r.performanceStep===2&&action.lastBar==='solo'){
   r.flags.lastBarSolo=true;enter(r,'C507_SOLO');
  }else if(id==='hold-exit'||(id==='stop'&&r.scene==='C507'&&r.performanceStep===2&&action.lastBar==='send')){r.flags.exitOpen=true;r.flags.jeongyoOutside=true;r.jeongyo.escaped=true;r.jeongyo.status='free';enter(r,'C508_HOLD');}else if(id==='duet'){
   if(r.companion!=='real'||r.jeongyo.status!=='free'){enter(r,'C507_EMPTY');return {run:r,cue:'breath'};}
   r.understoodRitual=['D02','D07','D08'].every(id=>has(r,id));
   enter(r,'C507');r.flags.signalTriggered=false;r.performanceStep=0;cue='duet';
  }else if(id==='continue'||id==='look'){
   if(action.cueBroadcast&&r.performanceStep===1&&r.flags.consoleArmed&&r.broadcastReady)r.flags.signalTriggered=true;r.performanceStep++;r.page=0;cue='duet';if(r.performanceStep>=3){r.duetCompleted=true;r.ritualStopped=!!signalReady(r);if(r.ritualStopped){r.understoodRitual=true;r.bio.escaped=true;r.jeongyo.escaped=true;r.relationshipRestored=true;enter(r,'C508');r.ending=ending(r);}else{r.flags.exitOpen=true;enter(r,'C508');}}
  }else if(id==='door'){message=r.flags.exitOpen?'문틈으로 찬 공기가 들어온다.':'손잡이는 내려가지만 문이 움직이지 않는다.';
  }else if(['exit','stop'].includes(id)){r.flags.exitOpen=true;enter(r,'C508');
  }else if(id==='solo'){delete r.flags.lastBarSolo;enter(r,'C507_SOLO');
  }else if(['C508','C508_SIDE'].includes(r.scene)){
   if(id==='together'){r.bio.escaped=true;if(r.companion==='real'){enter(r,'C509');r.jeongyo.escaped=true;r.bio.status='free';r.jeongyo.status='free';}else if(r.companion==='fake')r.fakeEscaped=true;}
   if(id==='alone'){if(r.scene==='C508'){r.flags.outsideCompanion=r.companion;enter(r,'C508_OUTSIDE');return {run:r,cue:'step'};}r.bio.escaped=true;}
   if(id==='first'&&r.companion==='real'){r.jeongyo.escaped=true;enter(r,'C508_HOLD');return {run:r,cue:'step'};}
   if(id==='stay'){r.flags.scoreRecovered=true;enter(r,'C506');return {run:r,cue:'click'};}
   if(r.scene!=='C509')r.ending=ending(r);
  }
 }else if(action.type==='reconcile'&&r.flags.rescued){r.relationshipRestored=true;message='대화가 기록되었습니다.';}
 r.trust=Math.max(0,Math.min(4,r.trust));r.bio.escaped=r.bio.alive&&r.bio.escaped;r.jeongyo.escaped=r.jeongyo.alive&&r.jeongyo.escaped;
 return {run:r,message,cue};
}
 function validTravel(x){if(x.travel==null)return true;const t=x.travel;return !!routes[t.target]&&Array.isArray(t.steps)&&t.steps.length>0&&Number.isInteger(t.index)&&t.index>=0&&t.index<t.steps.length&&t.steps.every((v,i)=>WORLD.rooms.some(q=>q.id===v)&&(!i||WORLD.edges.some(([a,b])=>a===t.steps[i-1]&&b===v||b===t.steps[i-1]&&a===v)))&&WORLD.edges.some(([a,b])=>a===x.location&&b===t.steps[t.index]||b===x.location&&a===t.steps[t.index])&&t.steps.at(-1)===routes[t.target].location;}
function validRun(x){const roomIds=Object.values(routes).map(v=>v.location).concat(['hall1','stairs1','stairs3','classroom','faculty','rear_exit']);return !!x&&validTravel(x)&&x.schemaVersion===VERSION&&x.contentVersion===CONTENT&&typeof x.runId==='string'&&Number.isFinite(x.seed)&&['left','right'].includes(x.realSide)&&Object.hasOwn(routes,x.scene)&&roomIds.includes(x.location)&&['clues','items','visited','effects','inspected','choices'].every(k=>Array.isArray(x[k])&&x[k].every(v=>typeof v==='string'))&&Array.isArray(x.log)&&x.log.every(v=>v&&typeof v.id==='string'&&typeof v.text==='string')&&x.flags&&typeof x.flags==='object'&&!Array.isArray(x.flags)&&['real','fake','none'].includes(x.companion)&&['bio','jeongyo'].every(k=>x[k]&&typeof x[k].alive==='boolean'&&Number.isInteger(x[k].injury)&&x[k].injury>=0&&x[k].injury<=2&&['free','isolated','captured','dead'].includes(x[k].status)&&typeof x[k].escaped==='boolean'&&(!x[k].escaped||x[k].alive))&&['trust','threat'].every(k=>Number.isInteger(x[k])&&x[k]>=0&&x[k]<=4)&&Number.isInteger(x.phase)&&x.phase>=0&&x.phase<=3&&Number.isInteger(x.page)&&x.page>=0&&Number.isInteger(x.survivalStep)&&x.survivalStep>=0&&x.survivalStep<=3&&Number.isInteger(x.performanceStep)&&x.performanceStep>=0&&x.performanceStep<=3&&Number.isFinite(x.seconds)&&x.seconds>=0&&['fakeEscaped','broadcastReady','understoodRitual','ritualStopped','duetCompleted','relationshipRestored'].every(k=>typeof x[k]==='boolean')&&(!x.ending||/^END_0[1-7]$/.test(x.ending));}
function loadSlot(text){try{const x=JSON.parse(text);if(x.schemaVersion!==VERSION)throw Error();const migrated=['0.4.0','0.5.0','0.7.0','0.8.0','0.9.0','0.9.1','0.10.0','0.10.1','0.11.0','0.12.0','0.13.0','0.14.0','0.14.1','0.15.0','0.16.0'].includes(x.contentVersion);if(migrated&&x.run){x.contentVersion=CONTENT;x.run.contentVersion=CONTENT;x.run.flags.sceneVisits=x.run.flags.sceneVisits||Object.fromEntries(Object.keys(routes).filter(id=>x.run.choices.some(v=>v.startsWith(id+':'))||x.run.log.some(v=>v.id.startsWith(id+':'))).map(id=>[id,1]));x.run.page=0;x.run.survivalStep=0;delete x.run.flags.inlineDialogue;delete x.run.flags.identityExchange;delete x.run.flags.identityReplyPending;if(x.run.travel){const target=x.run.travel.target;enter(x.run,target,true);}x.run.travel=null;x.run.location=pageRoom(x.run);delete x.run.flags.lastTravelObservation;for(const key of ['cupMarked','cupCompared','cupPhoto','cupMarkedAtPass'])delete x.run.flags[key];if(x.run.flags.photoArchive)x.run.flags.photoArchive=x.run.flags.photoArchive.filter(v=>v.key!=='cup');}if(x.contentVersion!==CONTENT||!validRun(x.run))throw Error();return {run:x.run,migrated};}catch{return {error:'저장 형식이 손상되었거나 다른 버전입니다. 원본은 유지됩니다.'};}}
function slot(r){return {schemaVersion:VERSION,contentVersion:CONTENT,savedAt:new Date().toISOString(),run:clone(r)};}
const api={canPromise,signalReady,VERSION,CONTENT,routes,walkingPath,newRun,profile,ending,commit,transition,requirements,choices,validRun,loadSlot,slot,pageRoom,companionPresent,companionOptions,companionReply};if(typeof module!=='undefined')module.exports=api;else root.SNEngine=api;
})(typeof window==='undefined'?globalThis:window);
