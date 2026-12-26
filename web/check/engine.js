'use strict';
// Scores are computed in hundredths. Never compare rounded display numbers.
const Youju = (() => {
 const points={S:[300,270,240],A:[200,180,160],B:[150,120,90],C:[60,40,20]};
 const grade=['一等奖','二等奖','三等奖'];
 function fmt(n){return n==null?'—':(n/100).toFixed(1)}
 const key=(a,b)=>[a.uid,b.uid].sort().join(':');
 function validDate(s){return /^\d{4}-\d\d-\d\d$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s}
 function inspect(x){
  const issues=[], hold=(why,rule)=>issues.push({why,rule,type:'hold'}), stop=(why,rule)=>issues.push({why,rule,type:'stop'});
  const val=points[x.level]?.[x.grade-1];
  if(!validDate(x.date)) hold('请核实成果有效日期，不能用打印日代替','date');
  else if(x.date<'2025-09-01'||x.date>'2026-08-31')stop('成果有效日超出本学年','date');
  if(x.catalog==='no')stop('赛事未进入目录或补充分级表','list');
  else if(x.catalog!=='yes')hold('先核对赛事目录和补充分级表','list');
  if(x.history==='yes')stop('已在往年填报对应选拔赛奖项','prior');
  else if(x.history!=='no')hold(x.qualifier?'请核对 '+x.code+' 的往年选拔赛终审记录，仅退回不能证明未填报':'核实往年对应选拔赛填报记录','prior');
  if(x.kind==='china'&&x.grade==='P')stop('全国大学生数学建模竞赛纯参与不认定','math');
  else if(x.kind==='us')stop('美赛按参与认定，不另计获奖加分','math');
  else if(x.grade==='P')hold('仅参与需核实团委认证与例外，暂不参与组合','math');
  else if(!Number.isFinite(val))hold('核实赛事分级和奖项等次','score');
  if(!x.proof)hold('核对本人有效证明后再试算','list');
  if(x.review)hold('识别内容待本人确认','proof');
  const first=issues.find(t=>t.type==='stop')||(x.qualifier&&issues.find(t=>t.rule==='prior'))||issues[0];
  return {...x,val:val??null,issues,bad:first?.type||'',why:first?.why||'',rule:first?.rule||'score'};
 }
 function evaluate(input,relations={}){
  const rows=input.map(inspect);
  const pool=rows.filter(r=>!r.bad).sort((a,b)=>b.val-a.val||Number(b.entered)-Number(a.entered));
  const pairs=[], unknown=[], classified={};
  // "Same project" is transitive. Inconsistent pair assertions must never permit stacking.
  const sets=new Map(rows.map(x=>[x.uid,x.uid]));
  const root=i=>{while(sets.get(i)!==i)i=sets.get(i);return i};
  const each=(xs,fn)=>xs.forEach((x,i)=>xs.slice(i+1).forEach(y=>fn(x,y,key(x,y))));
  each(rows,(x,y,k)=>{if(relations[k]==='same')sets.set(root(x.uid),root(y.uid))});
  const separated=new Set(),conflicts=[];
  const groupKey=(x,y)=>[root(x.uid),root(y.uid)].sort().join(':');
  each(rows,(x,y,k)=>{
   if(relations[k]==='diff'){
    if(root(x.uid)===root(y.uid))conflicts.push(k);
    else separated.add(groupKey(x,y));
   }
  });
  // Keep the highest score within each project and each edition before pairing.
  // A lower item cannot be substituted merely to make a second award fit.
  const projects=new Map(), editions=new Map(), excluded=new Map();
  const eventId=x=>String(x.event??'').normalize('NFKC').replace(/[\s·—-]/g,'').replace(/(?:省赛|国赛|全国赛|市赛|选拔赛|区域赛|校赛)$/,'');
  function add(groups,id,x,mode){
   if(!groups.has(id))groups.set(id,[]);
   const group=groups.get(id);
   if(group.length&&group[0].val>x.val)excluded.set(x,mode);
   group.push(x);
  }
  for(const x of pool){
   add(projects,root(x.uid),x,'same');
   if(eventId(x))add(editions,eventId(x),x,'event');
  }
  // For intersecting groups, only automatic resolution with a shared top is safe.
  for(const x of pool){
   const project=projects.get(root(x.uid)),edition=editions.get(eventId(x));
   if(project.length<2||!edition||edition.length<2)continue;
   const differentEvent=project.find(r=>eventId(r)!==eventId(x));
   const differentProject=edition.find(r=>root(r.uid)!==root(x.uid));
   if(!differentEvent||!differentProject)continue;
   const sharedTop=project.find(r=>eventId(r)===eventId(x));
   if(sharedTop.val<=Math.max(differentEvent.val,differentProject.val)){
    const k=key(x,differentEvent);
    if(!conflicts.includes(k))conflicts.push(k);
   }
  }
  each(pool,(x,y,k)=>{
   const low=[x,y].every(t=>['B','C'].includes(t.level));
   const event=eventId(x)&&eventId(x)===eventId(y);
   const mode=event?'event':root(x.uid)===root(y.uid)?'same':separated.has(groupKey(x,y))?'diff':'unknown';
   const missingEvent=!eventId(x)||!eventId(y);
   const p={x,y,k,mode:missingEvent&&mode==='diff'?'unknown':mode,low,missingEvent};
   classified[k]=p;
   if(conflicts.length||excluded.has(x)||excluded.has(y))return;
   if(p.mode==='unknown'&&!low)unknown.push(p);
   if(!low&&p.mode==='diff')pairs.push([x,y]);
  });
  const total=arr=>arr.reduce((s,v)=>s+v.val,0);
  const singles=pool.filter(x=>!excluded.has(x)).map(x=>[x]);
  const choices=[[],...singles,...pairs].sort((a,b)=>total(b)-total(a)||b.filter(x=>x.entered).length-a.filter(x=>x.entered).length);
  const pick=conflicts.length?[]:choices[0],sum=pick.length?total(pick):null;
  unknown.sort((a,b)=>(b.x.val+b.y.val)-(a.x.val+a.y.val));
  const candidate=unknown.find(p=>(p.x.val+p.y.val)>(sum??0));
  for(const x of rows){
   x.selected=pick.includes(x);
   if(x.bad){x.status=x.bad==='hold'?'待补证':x.rule==='date'?'已超期':'不计入';x.color=x.bad==='hold'?'amber':'red';continue}
   if(conflicts.length){x.status='有矛盾';x.why='项目归属或赛事分组存在冲突，请核实关系和取高口径';x.rule='pair';x.color='red';continue}
   if(x.selected){x.status=x.entered?'保留':'建议补入';x.color=x.entered?'green':'blue';x.why=x.entered?'符合所选组合，核对系统中的分值':'原表未填，可补入本次组合';continue}
   const withPick=pick.map(t=>classified[key(x,t)]).filter(Boolean);
   const same=excluded.has(x)?{mode:excluded.get(x)}:withPick.find(p=>['same','event'].includes(p.mode));
   const pending=withPick.some(p=>p.mode==='unknown'&&!p.low);
   x.status=same?'不叠加':pending?'待核实':'备选';
   x.color=pending&&!same?'amber':'gray';
   x.rule='pair';
   x.why=same?(same.mode==='event'?'同一赛事只取最高项':'同一项目只取最高项'):pending?(withPick.some(p=>p.missingEvent)?'请补齐同届赛事标识，再核对是否独立':'需确认两份成果是否独立'):withPick.some(p=>p.low)?'B、C 类合计最多选一项':'已选两项更合适的成果';
  }
  return {rows,pick,sum,unknown,candidate,conflicts,choices,classified};
 }
 function timing(stage,date){
  const end=stage==='first'?'2026-09-11T12:00':'2026-09-12T23:59';
  if(!['first','return'].includes(stage)||typeof date!=='string'||!validDate(date.slice(0,10))||
      !/^\d{4}-\d\d-\d\dT(?:[01]\d|2[0-3]):[0-5]\d$/.test(date)){
   return {end,mins:null,late:false,valid:false,before:false};
  }
  const dt=Date.parse(date+'+08:00'),mins=Math.floor((Date.parse(end+'+08:00')-dt)/60000);
  return {end,mins,late:mins<=0,valid:Number.isFinite(dt),before:stage==='first'?date<'2026-09-08T10:00':date<'2026-09-11T22:00'};
 }
 function minzu(obj){
   const todo=[], issued=obj.who==='later';
   if(!['first','later','solo','unsorted'].includes(obj.who))todo.push('请先确认填报身份及证书上的成员排序。');
   if(issued)return ['由证书首位同学统一登记，请核对成员与排序，避免重复申报。'];
   if(obj.rank==='no')return [...todo,'先找学院学科竞赛分管教师走待认定流程，不能自行套用榜单级别。'];
   if(obj.rank!=='yes')todo.push('确认是 2026 年省部级及以上赛事，并核对当年校级目录。');
   if(obj.who==='unsorted')todo.push('证书未排序，请团队按实际贡献商定顺序和首位申报人。');
   if(!obj.date?.startsWith('2026-')||!validDate(obj.date))todo.push('核对证书落款，须为 2026 年 1 至 12 月。');
   if(!['cert','stamp'].includes(obj.doc))todo.push('不能只交网页截图。请备齐高清证书或组委会盖章证明，使用 PDF / JPG。');
   if(!obj.matches)todo.push('核对系统与证书的姓名顺序、奖级、人数和指导教师。');
   return todo;
 }
 return {fmt,points,grade,key,evaluate,inspect,timing,minzu,validDate}
})();
if(typeof module!=='undefined')module.exports=Youju;
