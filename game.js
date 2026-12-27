// Display and reveal layer only. Scores are computed without any BOOK fields.
const club={KCA:'Kansas City',ATL:'Atlanta',BAL:'Baltimore',MIN:'Minnesota',NYA:'NY Yankees',SFN:'San Francisco',CHA:'White Sox',TOR:'Toronto',CLE:'Cleveland',SEA:'Seattle'};
const code={KCA:'KC',ATL:'ATL',BAL:'BAL',MIN:'MIN',NYA:'NYY',SFN:'SF',CHA:'CWS',TOR:'TOR',CLE:'CLE',SEA:'SEA'};
const outcomes={
  'K+SB2':['Stole second.','Witt struck out swinging as Garcia took second. A throw to first earlier in the sequence had not stopped him.','safe'],
  '9/F89S':['No recorded attempt.','Cowser flied out to right to end the inning.','end'],
  'SB2':['Stole second.','Chisholm stole second with New York up seven. The big lead lowered the forecast. Webb’s and Bailey’s histories lowered it further.','safe'],
  'K+CS2(26)/DP':['Caught stealing second.','Peters struck out and Kirk threw Hill out at second to end the inning. The preseason card lacked enough history to make a call.','out'],
  'DI.1-2':['Defensive indifference.','Naylor advanced to second. The scorer recorded defensive indifference, so this advance does not count as a steal attempt.','advance']
};
const pitchCodes={B:'Ball',C:'Called strike',F:'Foul',S:'Swinging strike',X:'In play',1:'Throw to first'};
let replay=0,blind=false,chosen=null;

function activePlay(){
  const e=DATA.replays[replay],date=iso(e.date);
  const h=['runner','pitcher','f2'].map(role=>historyAt(role,e[role],dayNumber(date)));
  const score=predict(h,e.hand,e.outs,e.inning,e.margin);
  return {e,date,h,score,book:BOOK[e.gid+'/'+e.pn]};
}
function drawForecast(){
  const {score,h}=activePlay(),cut=+radio('cut');
  const hidden=blind&&chosen===null;
  el('forecast').hidden=hidden;
  el('blindPrompt').hidden=!hidden;
  el('blind').setAttribute('aria-pressed',String(blind));
  put('blind',blind?'Show forecast':'Hide forecast');
  const signal=score.p>=cut/100;
  const [runner,pitcher]=h;
  const reason=score.base===null?
    'Two more chances this season brought '+short(runner)+' to the 30 needed for a call.':
    replay===4?'Cleveland trails by four in the ninth. The model puts little weight on a steal here.':
    'Runners tried for second in '+pitcher.k0+' of '+pitcher.n0+' chances against '+short(pitcher)+' in 2025.';
  put('verdict',signal?'Check coverage.':'Usual routine.');
  put('reason',reason);
  bar('today','Game day',score.p,pct(score.p));
  bar('winter','Preseason',score.base??0,score.base===null?'Pass':pct(score.base));
  el('winter').classList.toggle('noForecast',score.base===null);
  document.querySelector('.gauge').style.setProperty('--cut',cut+'%');
  put('mark','0–100% scale · Dashed line at the '+cut+'% check threshold');
}
function choose(i){
  replay=i;chosen=null;
  const {e,h,book,date}=activePlay();
  const [a,p,c]=h;
  const away=e.top_bot?e.pitteam:e.batteam,home=e.top_bot?e.batteam:e.pitteam;
  [...el('steps').children].forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
  put('away',club[away]+'  '+book.away);
  put('home',club[home]+'  '+book.home);
  put('half',(e.top_bot?'▼ ':'▲ ')+e.inning+'  ·  '+e.outs+' out'+(e.outs===1?'':'s'));
  put('armName',p.name+' · '+e.hand);put('gloveName',c.name);put('batName',book.batter);
  put('diamondTag',short(a)+' · 1B');
  put('fieldLabel',a.name+' on first, second base open');
  put('play',a.name+' on first');
  const displayDate=new Date(date+'T12:00:00Z').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'});
  put('situation',displayDate+'  ·  '+(e.top_bot?'Bottom':'Top')+' of '+e.inning+'  ·  '+club[e.batteam]+(e.margin===0?' tied':(e.margin>0?' up ':' down ')+Math.abs(e.margin)));
  put('source','Retrosheet  /  '+e.gid+'  /  Play '+e.pn);
  el('stadium').dataset.state='start';
  el('result').hidden=true;
  el('replay').classList.remove('revealed');
  put('reveal','');put('outcome','');put('rail','');
  put('ask','Make your call to see what happened');
  setChoice(null);drawForecast();
}
function setChoice(check){
  el('yes').setAttribute('aria-pressed',String(check===true));
  el('no').setAttribute('aria-pressed',String(check===false));
}
function reveal(check){
  chosen=check;setChoice(check);drawForecast();
  const {e,book,h,score}=activePlay(),cut=+radio('cut');
  const [title,desc,state]=outcomes[book.event];
  const prediction=score.p>=cut/100;
  const label=prediction?(e.y?'Attempt flagged':'Alert without an attempt'):(e.y?'Missed attempt':'No alert, no attempt');
  put('ask','Your call · '+(check?'Extra check':'Usual routine'));
  put('outcome',title);
  put('reveal',desc+' '+label+' at '+cut+'%.');
  put('factor','With league-average pitcher and catcher histories, the same model reads '+pct(score.neutral)+' instead of '+pct(score.p)+'.');
  el('result').hidden=false;
  el('replay').classList.add('revealed');
  el('stadium').dataset.state=state;
  put('diamondTag',state==='end'?'End of inning':state==='out'?'Out at 2B':short(h[0])+' · 2B');
  put('fieldLabel',title+' '+desc);
  put('source','Retrosheet  /  '+e.gid+'  /  Play '+e.pn+'  /  '+book.event);
  put('play',h[0].name+' started on first');
  put('railTitle','Recorded sequence');
  el('rail').replaceChildren();
  let going=false,blocked=false;
  for(const ch of book.pitches){
    if(ch==='>'){going=true;continue}
    if(ch==='*'){blocked=true;continue}
    if(!pitchCodes[ch]) continue;
    const item=document.createElement('li');
    item.textContent=pitchCodes[ch]+(blocked?' · blocked':'')+(going?' · runner goes':'');
    el('rail').append(item);going=false;blocked=false;
  }
  put('next',replay===4?'First play ↺':'Next play →');
  const rect=el('result').getBoundingClientRect();
  if(rect.bottom>innerHeight) el('result').scrollIntoView({block:'nearest'});
}
function setupGame(){
  for(const [i,e] of DATA.replays.entries()){
    const b=document.createElement('button');
    const away=e.top_bot?e.pitteam:e.batteam,home=e.top_bot?e.batteam:e.pitteam;
    b.setAttribute('aria-label','Play '+(i+1)+', '+club[away]+' at '+club[home]);
    const num=document.createElement('span');num.textContent=i+1;
    b.append(num,document.createTextNode(code[away]+' @ '+code[home]));
    b.onclick=()=>choose(i);
    el('steps').append(b);
  }
  el('blind').onclick=()=>{blind=!blind;choose(replay)};
  el('printPlay').onclick=()=>{
    document.body.classList.add('playPrint');
    window.print();
  };
  window.addEventListener('afterprint',()=>document.body.classList.remove('playPrint'));
  el('yes').onclick=()=>reveal(true);
  el('no').onclick=()=>reveal(false);
  el('next').onclick=()=>{
    choose((replay+1)%DATA.replays.length);
    el('steps').children[replay].focus({preventScroll:true});
    el('steps').scrollIntoView({block:'start'});
  };
  el('load').onclick=()=>{
    setCard(DATA.replays[replay]);
    el('runner').focus({preventScroll:true});el('card').scrollIntoView();
  };
}
