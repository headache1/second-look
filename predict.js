// The selected day is exclusive. Do not use any result from that day, even game one.
const dayNumber = iso => Math.floor((Date.parse(iso+'T00:00:00Z') - Date.UTC(2026,2,25))/86400000);
function historyAt(role,id,day){
  const record = DATA.profiles[role][id];
  if (!record) return {name:'League prior',n0:0,k0:0,n1:0,k1:0,arm:''};
  const [name,n0,k0,packed,arm]=record;
  const raw=atob(packed);
  let n1=0,k1=0;
  for(let j=0;j<raw.length;j+=3){
    if(raw.charCodeAt(j)>=day) break;
    n1+=raw.charCodeAt(j+1);
    k1+=raw.charCodeAt(j+2);
  }
  return {name,n0,k0,n1,k1,arm};
}
const logit=x=>Math.log(x/(1-x));
function rate(h,weight,prior){
  const chance=(weight*h.k0+h.k1+prior*DATA.league)/(weight*h.n0+h.n1+prior);
  return logit(chance)-logit(DATA.league);
}
function predict(h,hand,outs,inning,margin){
  const [r,p,c]=h;
  if (r.n0+r.n1<DATA.minimum) return null;
  const late=inning>=7;
  const score=Math.max(-3,Math.min(6,margin));
  const game=[hand==='L',outs===1,outs===2,late];
  for(const m of [-3,-2,-1,1,2,3,4,5,6]) game.push(score===m,late && score===m);
  const rolling=[1,rate(r,.45,10),Math.log1p(r.n0+r.n1),...game];
  const frozen=[1,logit((r.k0+20*DATA.league)/(r.n0+20)),Math.log1p(r.n0),...game];
  const staff=[rate(p,.65,45),rate(c,.65,90)];
  function logistic(key,values){
    const z=DATA.weights[key].reduce((sum,w,i)=>sum+w*values[i],0);
    return 1/(1+Math.exp(-z));
  }
  return {base:r.n0>=DATA.minimum?logistic('frozen',frozen):null,
    mid:logistic('runner_update',rolling),p:logistic('battery',[...rolling,...staff]),
    neutral:logistic('battery',[...rolling,0,0])};
}
