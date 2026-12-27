// Run with Node 24 after python build.py
const fs=require('node:fs'), path=require('node:path'), vm=require('node:vm');
const assert=require('node:assert/strict');
const read=name=>fs.readFileSync(path.resolve(__dirname,name),'utf8');
const api=vm.runInNewContext(read('data.js')+'\n'+read('predict.js')+'\n;({DATA,predict,dayNumber,historyAt})',{atob});
const folder=process.argv[2]||path.resolve(__dirname,'raw');
const [header,...rows]=fs.readFileSync(path.resolve(folder,'audit-2026.csv'),'utf8').trim().split(/\r?\n/);
const fields=header.split(',');
const thresholds=[10,15,20].map(cut=>({cut,n:0,hits:0,runnerN:0,runnerHits:0,all:0,positive:0}));
const checked=new Set();
const masked=[];
let max=0,supported=0,common=0;
for (const line of rows){
  const values=line.split(',');
  const get=k=>values[fields.indexOf(k)];
  const iso=get('date').replace(/(....)(..)(..)/,'$1-$2-$3');
  const h=['runner','pitcher','f2'].map((role,i)=>{
    const record=api.historyAt(role,get(role),api.dayNumber(iso));
    for (const s of ['0n','0k','1n','1k']) assert.equal(record[s[1]+s[0]],+get('rpc'[i]+s));
    return record;
  });
  assert.equal(h[1].arm,get('hand'));
  const prediction=api.predict(h,h[1].arm,+get('outs'),+get('inning'),+get('margin'));
  if(get('supported')==='False'){
    assert.equal(prediction,null);
    continue;
  }
  supported++;
  const p=prediction.p, base=prediction.base;
  max=Math.max(max,Math.abs(p-Number(get('battery'))),Math.abs(prediction.mid-Number(get('runner_update'))));
  if(+get('n')>=30){
    common++;
    assert.notEqual(base,null);
    max=Math.max(max,Math.abs(base-Number(get('frozen'))));
    // Post hoc sensitivity check only. Keep the fitted model and hide this year's counts.
    const old=h.map(record=>({...record,n1:0,k1:0}));
    const prior=api.predict(old,h[1].arm,+get('outs'),+get('inning'),+get('margin')).p;
    const y=+get('y'),loss=(prior-y)**2;
    masked.push({prior,y,loss,reduction:loss-(p-y)**2,month:+get('date').slice(4,6)});
  } else assert.equal(base,null);
  for(const t of thresholds){
    if(p>=t.cut/100){t.all++;t.positive+=+get('y')}
    if(base===null)continue;
    if(p>=t.cut/100){t.n++;t.hits+=+get('y')}
    if(base>=t.cut/100){t.runnerN++;t.runnerHits+=+get('y')}
  }
  for(const e of api.DATA.replays) if(get('gid')===e.gid && +get('pn')===e.pn){
    for(const key of Object.keys(e)) assert.equal(String(e[key]),get(key));
    console.log('Replay',e.gid,e.pn,(100*p).toFixed(1)+'%');
    checked.add(e.gid+'-'+e.pn);
  }
}
const r=api.DATA.results;
assert.equal(checked.size,5);
for(const t of thresholds){
  for(const k of ['n','hits','runnerN','runnerHits']) assert.equal(t[k],r.alarms[t.cut][k]);
  assert.equal(t.all,r.overall[t.cut][0]);assert.equal(t.positive,r.overall[t.cut][1]);
}
assert(max<1e-12);
assert.equal(rows.length,r.total);assert.equal(supported,r.supported);assert.equal(common,r.n);
console.log({common,supported,max,passes:rows.length-supported});

// Match the full card's workload and average over ties at the boundary.
const budget=r.alarms[15].n;
const cutoff=masked.map(row=>row.prior).sort((a,b)=>b-a)[budget-1];
const above=masked.filter(row=>row.prior>cutoff);
const tied=masked.filter(row=>row.prior===cutoff);
const sum=(items,key)=>items.reduce((s,row)=>s+row[key],0);
const hits=sum(above,'y')+(budget-above.length)*sum(tied,'y')/tied.length;
const average=(items,key)=>(sum(items,key)/items.length).toFixed(5);
const sensitivity={
  hits, brier:average(masked,'loss'),
  marAprReduction:average(masked.filter(row=>row.month<=4),'reduction'),
  julSepReduction:average(masked.filter(row=>row.month>=7),'reduction')
};
assert.deepEqual(sensitivity,{hits:1030,brier:'0.06508',marAprReduction:'0.00065',julSepReduction:'0.00141'});
console.log('Without current-season counts',sensitivity);
