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
    put('cue','Too little runner history. Ask the bench for a read.');
    put('chance',(a.n0+a.n1)+'/30');
    put('chanceLabel','prior starts toward the minimum');
    put('base','No forecast issued');
    put('jump','No call · Back to card ↑');
    return;
  }
  const signal=current.p>=cut/100;
  put('call',signal?'Check the runner.':'Usual routine.');
  put('cue',signal?'Confirm who covers second before the first pitch.':'Stay with the pitch plan. Keep normal coverage.');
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
  put('matrixKey',current?'✓ Check at '+cut+'% or above. A dot means usual coverage. The outline marks this play.':'Fewer than 30 runner starts. No calls for this matchup.');
  el('history').replaceChildren();
  for(const [h,role] of [[a,'Runner'],[p,'Pitcher'],[b,'Compare'],[c,'Catcher']]){
    const tr=el('history').insertRow();
    for(const value of [h.name+' · '+role,historyText(h,0),historyText(h,1)]) tr.insertCell().textContent=value;
  }
  const note=current?'With league-average pitcher and catcher histories, this card reads '+pct(current.neutral)+'. ':'';
  put('explain',note+'Only earlier days count. Small samples lean toward the league rate. A dash means no prior chances.');
}
function showEvidence(){
  const cut=+radio('cut'),x=r.alarms[cut],extra=r.added[cut];
  put('preview','2026 test · At '+cut+'%, '+fmt(x.hits)+' of '+fmt(x.n)+' checks flagged an attempt in situations both cards could score.');
  put('finding','+'+fmt(x.hits-x.same));
  put('headlineEvidence','more attempts flagged than the preseason card at the same '+fmt(x.n)+' checks. '+fmt(x.n-x.hits)+' alerts came without a recorded attempt.');
  put('gain',fmt(x.hits-x.same)+' more attempts flagged at the same workload');
  put('proof','On '+fmt(r.n)+' starts both cards could score, the full matchup flagged '+fmt(x.hits)+' of '+fmt(r.attempts)+' attempts. The preseason card flagged about '+fmt(x.same)+' with the same '+fmt(x.n)+' checks.');
  for (const [id,name,n] of [['full','Full matchup',x.hits],['mid','Runner update',x.runnerUpdate],['prior','Preseason',x.same]])
    bar(id,name,n/r.attempts,fmt(n));
  put('offline','Scale: 0 to '+fmt(r.attempts)+' attempts. Earlier models ranked after the season, with ties averaged and totals rounded. '+(cut===15?'Extra attempts flagged: '+r.extraCI.map(fmt).join('–')+' (95% game bootstrap).':''));
  put('line','At '+cut+'% · common starts');
  el('counts').replaceChildren();
  for(const [title,count] of [['Checks called',x.n],['Checks without an attempt',x.n-x.hits],['Attempts missed',r.attempts-x.hits],['Attempts per 100 checks',100*x.hits/x.n]]){
    const dt=document.createElement('dt'),dd=document.createElement('dd');
    dt.textContent=title;dd.textContent=fmt(count);el('counts').append(dt,dd);
  }
  put('added','Beyond that comparison, '+fmt(r.new)+' more starts became scorable as runners reached 30 chances. The card flagged '+fmt(extra[1])+' of '+fmt(r.newY)+' attempts there with '+fmt(extra[0])+' extra checks.');
  put('fair','Using the same '+cut+'% probability line instead of the same check count, the preseason card issued '+fmt(x.runnerN)+' alerts and flagged '+fmt(x.runnerHits)+' attempts on common starts. The equal-workload ranking above only uses season totals for evaluation.');
}
function notes(){
  put('auditLine','Trained on 2024–25. On the same 2026 starts, probability error (Brier score) fell from '+fixed(r.brier[1])+' to '+fixed(r.brier[2])+'. These data measure detection. A field trial would be needed to measure prevention.');
  for(const [lo,hi,n,p,k] of r.allBands){
    const tr=el('calibration').insertRow();
    for(const v of [lo+'–<'+hi+'%',fmt(n),pct(p),pct(k/n)]) tr.insertCell().textContent=v;
  }
  put('coverage','Fit on 2024–25 records, then tested on '+fmt(r.supported)+' of '+fmt(r.total)+' starts in 2026 ('+pct(r.supported/r.total)+'). The '+fmt(r.total-r.supported)+' passes included '+fmt(r.allAttempts-r.supportedY)+' attempts.');
  put('score','Brier score measures average squared probability error. Lower is better. On common starts: preseason '+fixed(r.brier[1])+', runner update '+fixed(r.midBrier)+', full matchup '+fixed(r.brier[2])+'.');
  put('ci','Full minus preseason: '+fixed(r.delta)+' (95% interval '+r.gameCI.map(fixed).join(' to ')+'). We resampled '+fmt(r.games)+' whole games 2,000 times. The interval describes the average difference, not a player’s individual risk.');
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
