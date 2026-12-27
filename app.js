'use strict';
const el=id=>document.getElementById(id);
const put=(id,text)=>{el(id).textContent=text};
const radio=name=>document.querySelector('input[name="'+name+'"]:checked').value;
const setRadio=(name,v)=>{document.querySelector('input[name="'+name+'"][value="'+v+'"]').checked=true};
const fmt=n=>Math.round(n).toLocaleString('en-US');
const pct=p=>(p*100).toFixed(1)+'%';
const fixed=n=>n.toFixed(5);
const signed=n=>n>0?'+'+n:n===0?'Tie':String(n);
const scoreText=m=>m===0?'Tied':(m>0?'Up ':'Down ')+Math.abs(m)+((m===-3||m===6)?'+':'');
const r=DATA.results;
const def={runner:'delae003',pitcher:'willg004',other:'ceccs001',f2:'bailp001',date:20260701,margin:0,inning:7,outs:1};
const iso=date=>String(date).replace(/(....)(..)(..)/,'$1-$2-$3');
const nameOf=(role,id)=>DATA.profiles[role][id][0];
const short=h=>h.name.substring(h.name.indexOf(' ')+1);
const historyText=(h,t)=>h['n'+t]?h['k'+t]+' / '+h['n'+t]:'—';

function options(){
  const list=(target,role,quick)=>{
    const entries=DATA.profiles[role];
    const keys=Object.keys(entries).sort((a,b)=>entries[a][0].localeCompare(entries[b][0],'en'));
    const names=keys.map(i=>entries[i][0]);
    for(const [title,ids] of [['Quick picks',quick],['Player index',keys.filter(i=>!quick.includes(i))]]){
      const group=document.createElement('optgroup');
      group.label=title;
      for(const id of ids){
        const [name,,,,arm]=entries[id];
        const extra=names.indexOf(name)!==names.lastIndexOf(name)?' ('+id+')':'';
        group.append(new Option(name+extra+(arm?' · '+arm:''),id));
      }
      el(target).append(group);
    }
  };
  list('runner','runner',['delae003','ohtas001','wittb002','acosm002','carrc005']);
  for (const id of ['pitcher','other']) list(id,'pitcher',['willg004','ceccs001','webbl001','friem001','bibet001']);
  list('catcher','f2',['bailp001','wella002','kirka001']);
  for(let m=-3;m<=6;m++) el('margin').add(new Option(scoreText(m),String(m)));
}
function bar(id,label,ratio,value){
  const row=el(id);
  row.querySelector('span').textContent=label;
  row.querySelector('i').style.width=100*ratio+'%';
  row.querySelector('b').textContent=value;
}
function readCard(){
  const day=dayNumber(el('date').value);
  const get=(role,target=role)=>historyAt(role,el(target).value,day);
  const a=get('runner'), p=get('pitcher'), c=get('f2','catcher'), b=get('pitcher','other');
  const outs=+radio('outs'),inning=+el('inning').value,m=+el('margin').value,cut=+radio('cut');
  const calc=(pitch,score=m,o=outs)=>predict([a,pitch,c],pitch.arm,o,inning,score);
  return {a,p,c,b,calc,outs,inning,m,cut};
}
function showCard(){
  const valid=el('date').validity.valid;
  const conflicts=['pitcher','other'].some(id=>new Set([el('runner').value,el(id).value,el('catcher').value]).size!==3);
  const blocked=!valid||conflicts;
  document.querySelector('.answer').hidden=blocked;
  el('plan').hidden=blocked;
  el('problem').hidden=!blocked;
  if(blocked){
    const why=!valid?'Select a date from March 25 to September 27, 2026.':'Choose different players for the runner, pitcher and catcher.';
    put('problem',why);put('jump',why);return;
  }
  const state=readCard(),{a,p,c,b,calc,cut}=state;
  const current=calc(p),other=calc(b),same=el('pitcher').value===el('other').value;
  put('who',a.name+'  /  1B');
  put('duel',p.name+' ('+p.arm+') · '+c.name);
  el('bars').hidden=!current;
  el('pass').hidden=!!current;
  el('swap').hidden=!current||same;
  showPlan(state,current);
  if(!current){
    put('call','No call.');
    put('cue','Ask the bench for a read on this runner.');
    put('chance',(a.n0+a.n1)+'/30');
    put('chanceLabel','chances on record');
    put('base','No forecast issued');
    put('jump','No call · Back to card ↑');
    return;
  }
  const signal=current.p>=cut/100;
  put('call',signal?'Check coverage.':'Usual routine.');
  put('cue',signal?'Confirm who covers second before the first pitch.':'Stick to the pitch plan and your usual coverage.');
  if(Math.abs(current.p-cut/100)<.005) put('cue','Borderline. The unrounded estimate is '+(signal?'at or above ':'below ')+cut+'%. Use your scouting read.');
  put('chance',pct(current.p));
  put('chanceLabel','chance of an attempt on the next play');
  put('jump',el('call').textContent+' '+pct(current.p)+' ↑');
  el('bars').style.setProperty('--cut',cut+'%');
  put('edge',cut+'% check line');
  put('comparison',same?'Choose a different comparison pitcher':'Same runner, two pitchers');
  const names=short(p)===short(b)?[p.name,b.name]:[short(p),short(b)];
  bar('here',names[0]+' · now',current.p,pct(current.p));
  bar('there',names[1],other.p,pct(other.p));
  put('base','Preseason card: '+(current.base===null?'No call':pct(current.base)));
  put('swap','Swap pitchers ↔');
}
function showPlan(state,current){
  const {a,p,b,c,calc,inning,outs,m,cut}=state;
  put('planTitle',short(a)+' vs. '+short(p));
  put('brief',(inning===7?'7th inning or later':'Innings 1–6')+' · Batting team’s lead or deficit');
  el('matrix').replaceChildren();
  if(current){
    const table=document.createElement('table');
    table.setAttribute('aria-label','Check decisions by outs and batting margin');
    const head=table.createTHead().insertRow();
    function th(tr,text,scope){
      const cell=document.createElement('th');cell.scope=scope;cell.textContent=text;tr.append(cell);
    }
    const scores=[-3,-2,-1,0,1,2,3,4,5,6];
    th(head,'Outs','col');
    for(const n of scores) th(head,n===-3?'≤−3':n===6?'≥6':signed(n),'col');
    const body=table.createTBody();
    for(let o=0;o<=2;o++){
      const row=body.insertRow();th(row,o,'row');
      for(const n of scores){
        const chance=calc(p,n,o).p,check=chance>=cut/100,cell=row.insertCell();
        cell.className=(check?'check ':'')+(o===outs&&n===m?'selected':'');
        cell.textContent=check?'✓':'·';
        cell.setAttribute('aria-label',(check?'Check':'Usual')+', '+pct(chance));
      }
    }
    el('matrix').append(table);
  }
  put('matrixKey',current?'✓ Check at '+cut+'% or above. A dot means usual coverage. The outline marks this play.':'No forecast until the runner has 30 chances.');
  el('history').replaceChildren();
  for(const [h,role] of [[a,'Runner'],[p,'Pitcher'],[b,'Compare'],[c,'Catcher']]){
    const tr=el('history').insertRow();
    for(const value of [h.name+' · '+role,historyText(h,0),historyText(h,1)]) tr.insertCell().textContent=value;
  }
  const note=current?'With league averages for the pitcher and catcher, the estimate is '+pct(current.neutral)+'. ':'';
  put('explain',note+'Only earlier days count. With fewer chances, the league rate carries more weight. A dash means no chances.');
}
function showEvidence(){
  const cut=+radio('cut'),x=r.alarms[cut],extra=r.added[cut];
  put('preview','2026 test · At '+cut+'%, '+fmt(x.hits)+' of '+fmt(x.n)+' checks flagged an attempt in situations both cards could score.');
  put('finding','+'+fmt(x.hits-x.same));
  put('headlineEvidence','more attempts flagged than the preseason card with '+fmt(x.n)+' checks each. The game-day card also flagged '+fmt(x.n-x.hits)+' plays with no recorded attempt.');
  put('gain',fmt(x.hits-x.same)+' more attempts flagged at the same workload');
  put('proof','Both cards could score '+fmt(r.n)+' situations. With '+fmt(x.n)+' checks each, the game-day card flagged '+fmt(x.hits)+' of '+fmt(r.attempts)+' attempts. The preseason card flagged about '+fmt(x.same)+'.');
  for (const [id,name,n] of [['full','Full matchup',x.hits],['mid','Runner update',x.runnerUpdate],['prior','Preseason',x.same]])
    bar(id,name,n/r.attempts,fmt(n));
  put('offline','Scale: 0 to '+fmt(r.attempts)+' attempts. Earlier models ranked after the season, with ties averaged and totals rounded. '+(cut===15?'Extra attempts flagged: '+r.extraCI.map(fmt).join('–')+' (95% game bootstrap).':''));
  put('line','Game day at '+cut+'%');
  el('counts').replaceChildren();
  for(const [title,count] of [['Coverage checks',x.n],['Checks without an attempt',x.n-x.hits],['Attempts missed',r.attempts-x.hits],['Attempts per 100 checks',100*x.hits/x.n]]){
    const dt=document.createElement('dt'),dd=document.createElement('dd');
    dt.textContent=title;dd.textContent=fmt(count);el('counts').append(dt,dd);
  }
  put('added','As runners reached 30 chances, the card could score '+fmt(r.new)+' more situations outside this comparison. It flagged '+fmt(extra[1])+' of '+fmt(r.newY)+' attempts in those situations with '+fmt(extra[0])+' extra checks.');
  put('fair','What if both cards use '+cut+'%? The preseason card would flag '+fmt(x.runnerHits)+' attempts in '+fmt(x.runnerN)+' checks. The game-day card would flag '+fmt(x.hits)+' in '+fmt(x.n)+'. Only the equal-count comparison above ranks forecasts after the season.');
}
function notes(){
  put('auditLine','The models used 2024–25 records for training. On the same 2026 plays, forecast error (Brier score) fell from '+fixed(r.brier[1])+' to '+fixed(r.brier[2])+'. A field trial would tell us whether reminders help prevent steals.');
  for(const [lo,hi,n,p,k] of r.allBands){
    const tr=el('calibration').insertRow();
    for(const v of [lo+'–<'+hi+'%',fmt(n),pct(p),pct(k/n)]) tr.insertCell().textContent=v;
  }
  put('coverage','The game-day card could score '+fmt(r.supported)+' of '+fmt(r.total)+' situations in 2026 ('+pct(r.supported/r.total)+'). The other '+fmt(r.total-r.supported)+' had too little runner history. They included '+fmt(r.allAttempts-r.supportedY)+' attempts.');
  put('score','Brier score measures average squared probability error. Lower is better. On the same plays, the preseason card scored '+fixed(r.brier[1])+', the runner update '+fixed(r.midBrier)+' and the full matchup '+fixed(r.brier[2])+'.');
  put('ci','The change in Brier score from preseason to full matchup was '+fixed(r.delta)+' (95% interval '+r.gameCI.map(fixed).join(' to ')+'). We resampled '+fmt(r.games)+' whole games 2,000 times. The interval measures uncertainty in the average difference across plays.');
}
function setCard(e=def){
  for(const id of ['runner','pitcher']) el(id).value=e[id];
  el('other').value=e.other||(e.pitcher===def.pitcher?def.other:def.pitcher);
  el('catcher').value=e.f2;el('date').value=iso(e.date);
  setRadio('outs',e.outs);el('inning').value=e.inning>=7?'7':'6';
  el('margin').value=String(Math.min(6,Math.max(-3,e.margin)));showCard();
}
options();
setupGame();
el('print').onclick=()=>{document.body.classList.remove('playPrint');window.print()};
el('swap').onclick=()=>{const v=el('pitcher').value;el('pitcher').value=el('other').value;el('other').value=v;showCard()};
el('reset').onclick=()=>{setRadio('cut',15);setCard();showEvidence();blind=false;choose(0)};
el('date').oninput=showCard;
document.querySelector('.setup').onchange=e=>{
  showCard();
  if(e.target.name==='cut'){showEvidence();choose(replay)}
};
setCard();showEvidence();notes();choose(0);
