'use strict';
// Structured extraction. No model endpoint, filename-dependent answers, or per-sample score lookup.
function readMaterials(files,previous=null){
 const names=(previous?.rows||[]).map(x=>({...x})),notes=[],rels={...previous?.relations},pages=[],claims=[];
 const scope=new Set(),prior=new Map();
 const reviewHistory=(x,origin,kind)=>{
   x.origin=[x.origin,origin].filter(Boolean).join('、');
   x.history=kind;x.review=true;x.historySource=origin;
 };
 let demo=false, attached=false;
 const norm=x=>x.normalize('NFKC').replace(/溫/g,'温').replace(/暫/g,'暂').replace(/[柵]/g,'栅').replace(/虛/g,'虚').replace(/獎/g,'奖').trim();
 const compact=x=>norm(x).replace(/[\s•·、，,]/g,'');
 const link=(x,y)=>[x.uid,y.uid].sort().join(':');
 const gradeKey=x=>({'特':'1','一':'1','二':'2','三':'3','参':'P'}[x]||x);
 const canon=x=>compact(x).replace(/[《》「」]/g,'');
 function add(x,origin){
   let row=names.find(y=>y.code&&y.code===x.code);
   if(!row&&x.name){
    const alike=names.filter(y=>canon(y.name)===canon(x.name)&&(!y.code||!x.code));
    if(alike.length===1&&(!alike[0].date||x.entered))row=alike[0];
   }
   if(!row){
    if(names.length>=60){if(!notes.includes('超出 60 项，余下记录请分批核对。'))notes.push('超出 60 项，余下记录请分批核对。');return}
    row={uid:Math.max(0,...names.map(x=>x.uid))+1,event:'',code:'',name:'',date:'',level:'',grade:'',entered:false,proof:false,history:'?',catalog:'?',kind:'normal',review:true,origin:''};
    names.push(row);
   }
   for(let k of ['code','name','date','level','grade','event']){
    if(!x[k])continue;
    if(row[k]&&canon(row[k])!==canon(x[k])){row.review=row.mismatch=true;row.proof=false;notes.push((row.code||row.name)+' 的'+({date:'日期',code:'编号',level:'分级',name:'名称',grade:'奖项',event:'赛事'})[k]+'存在差异，请对照原件。')}
    else row[k]=x[k].slice(0,90);
   }
   if(x.entered)row.entered=true;
   if(x.value)row.value=x.value;
   if(/美国大学生数学建模|美赛|MCM|ICM/i.test(row.name+row.event))row.kind='us';
   else if(/全国大学生数学建模|国赛数模/.test(row.name+row.event))row.kind='china';
   row.origin=[row.origin,origin].filter(Boolean).join('、').slice(-340);
 }
 for(const file of files){
  if(file.error)notes.push(file.name+' · '+file.error);
  file.pages.forEach((raw,i)=>{
   let txt=norm(raw),origin=file.name+' / 第 '+(i+1)+' 页';
   if(/纸面测试|虚构演练|虚构资料|模拟练习|合成练习|虚构练习|模拟[|｜]|学生情境虚构/.test(txt))demo=true;
   if(/本人各项获奖及对应竞赛类别、奖级、有效日期已经核实,均有齐全的有效证明。各代号是不同赛事。未涉及跨年选拔赛/.test(txt)){
      for(const id of txt.match(/[A-Z]{1,8}\d+/g)||[])scope.add(id);
    }
   const lines=txt.split(/\r?\n/).filter(Boolean).map(norm);
   const split=l=>l.split(/[,，\t]/).map(t=>t.trim().replace(/^"|"$/g,''));
   const header=lines.findIndex(l=>split(l).some(v=>/^(项目名称|名称|成果名称|作品名称|作品|条目)$/.test(v))&&split(l).length>1);
   const head=split(lines[header]||'');
   if(head.includes('年份')&&head.includes('状态')){pages.push({origin,txt,lines});return}
   if(head.length>1&&head.some(v=>/^(项目名称|名称|成果名称|作品名称|作品|条目)$/.test(v))){
    for(let l of lines.slice(header+1,header+101)){
     let vals=split(l);
     if(vals.length!==head.length){notes.push('表格列数不一致，检查 '+origin);continue}
     let get=(...labels)=>vals[head.findIndex(t=>labels.includes(t))]||'';
     if(get('栏目')&&get('栏目')!=='7301')continue;
     let name=get('项目名称','作品名称','名称','成果名称','条目','作品');
     if(name)add({name,code:get('活动代号','编号','代号','项目编号'),event:get('赛事','比赛','赛事名称'),date:get('有效日期','有效日','日期'),level:(get('类别','分级','级别','赛事类别','等级').toUpperCase().match(/[SABC]/)||[])[0],grade:gradeKey((get('奖项','等次','奖级').match(/[特一二三123参]/)||[])[0]),entered:!!get('我给自己算的加分')||['已填','是','1'].includes(get('状态','已填')),value:get('填入分值','原表分数','我给自己算的加分')},origin);
    }
    return;
   }
   pages.push({origin,txt,lines});
  })
 }
 for(const {origin,txt,lines} of pages){
   for(const l of lines){
    const award=l.match(/参赛作品《([^》]+)》。([^,，。]+)[,，]([特一二三])等奖[,，]学院目录\s*([SABC])。赛事登记号\s*([A-Z]+-\d+)/);
    if(award){
      add({name:award[1],event:award[2],grade:gradeKey(award[3]),level:award[4],code:award[5]},origin);
      const found=names.find(r=>r.code===award[5]);if(found)found.qualifier=true;
    }
    if(/全国大学生数学建模竞赛参与证明[,，]只有参加[,，]无奖/.test(l))add({name:'全国大学生数学建模竞赛',grade:'P'},origin);
    const entry=l.match(/栏目\s*7301\s+([A-Z]+-\d+)\s+.*选拔赛/);
    if(entry&&/状态记录[:：]\s*退回\s*→\s*补齐\s*→\s*终审已计入\s*2025\s*年度/.test(txt))prior.set(entry[1],origin);
    if(award)notes.push(award[5]+' 请对照往年选拔赛最终记录。仅退回不能证明没有填报。');
    if(/退回待完善/.test(l))notes.push('往年草稿仍待完善，请查终审记录 · '+origin);
    const m=compact(l).match(/^([A-Za-z]{1,5}\d{1,7})?(.{1,45}?)([SABC])类([特一二三])等奖(\d{4}[-./年]\d{1,2}[-./月]\d{1,2})/i);
    if(!m)continue;
    const date=m[5].split(/[-./年月]/).map(t=>t.padStart(2,'0')).join('-');
    add({code:m[1]?.toUpperCase(),name:m[2].replace(/[:：-]/g,''),level:m[3].toUpperCase(),grade:gradeKey(m[4]),date},origin);
   }
   const pick=re=>{const i=lines.findIndex(l=>re.test(l));if(i<0)return '';return lines[i].replace(re,'').replace(/^[\s：:]+/,'').trim()||lines[i+1]||''};
   let name=pick(/^(?:作品名称|项目名称|成果名称|作品名)/);
   if(name){
    const item=compact(txt).match(/([SABC])类([特一二三])等奖/);
    const id=compact(pick(/^(?:活动代号|项目编号|竞赛编号)/)).match(/^[A-Za-z0-9-]+/);
    let date=pick(/^有效(?:日期|日)/).match(/\d{4}[-.年/]\d{1,2}[-.月/]\d{1,2}/)?.[0];
    add({code:id?.[0],name,level:item?.[1],grade:gradeKey(item?.[2]),date:date?.split(/[-./年月]/).map(t=>t.padStart(2,'0')).join('-'),event:pick(/^赛事名称/)},origin);
   }
   let pair=txt.match(/(?:赛事代号|项目代号|活动代号)\s*[:：]?\s*([a-z]+\d+)\s*[/、与和]\s*([a-z]+\d+)/i);
   if(pair){
    const line=compact(pick(/^(?:答复|结论)/));
    // A relationship needs an affirmative decision. Novel wording stays pending.
    const decision=line.replace(/[。.！!]+$/,'');
    const head='^(?:(?:经|已)(?:核查|复核|核定|确认|审核))?(?:两项|二者|双方|两者|两个项目)?(?:认定|确认|判定|核定|确认为)?(?:为|系|属于|是|属|确属|仍为|为两项|是两项)?';
    const same=new RegExp(head+'(?:同一项目(?:[A-Za-z]+[0-9]+更名沿用原成果)?|沿用原成果)$').test(decision)||/^(?:更名后仍为|更名后系)同一项目$/.test(decision);
    const diff=new RegExp(head+'(?:独立作品|不同项目|独立项目)(?:无共用成果)?$').test(decision);
    const answer=diff?'diff':same?'same':'unknown';
    claims.push({a:pair[1],b:pair[2],answer,origin,line});
   }
 }
 for(const r of names){
  if(prior.has(r.code)){
    reviewHistory(r,prior.get(r.code),'yes');
    notes.push(r.code+' 同编号选拔赛已见 2025 年终审计入记录，请对照原件。');
   }
   if(!previous&&demo&&scope.has(r.code)&&r.date&&r.level&&r.grade&&!r.mismatch&&!r.historySource){
    attached=true;r.review=false;r.event=r.event||r.code;r.simulated=true;
   r.catalog='yes';r.proof=true;r.history='no';
  }
  if(!r.code)r.code='录入'+r.uid;
  if(!r.name)r.name='未命名成果';
  if(r.value&&r.level&&r.grade&&Number(r.value)!==(Youju.points[r.level]?.[r.grade-1]??-100)/100)notes.push(r.code+' 的原分值和奖级不匹配，检查原表。');
 }
 // Only explicit statements about independence can confirm more than one project.
 for(const {txt} of pages){
  for(const m of compact(txt).matchAll(/((?:[A-Za-z]{1,8}\d+){1,12})(?:与|和)(?:其[他它]|其余)项目(?:及相互间|及彼此)?(?:均|都)?独立/g)){
    const ids=m[1].match(/[a-z]+\d+/gi);
    if(previous)continue;
    // Only a complete standalone statement or the scoped simulation summary may apply to a group.
    if(!demo&&compact(txt).replace(/[。.]$/,'')!==m[0])continue;
    for(const a of names.filter(x=>ids.includes(x.code)&&(!demo||x.simulated)))for(const b of names)if(a!==b&&(!demo||b.simulated)){
     rels[link(a,b)]='diff';
     if(!demo)claims.push({a:a.code,b:b.code,answer:'diff',line:m[0],origin:pages.find(p=>p.txt===txt)?.origin});
    }
  }
 }
 const seen=new Set();
 for(const c of claims){
  const a=names.find(x=>x.code===c.a),b=names.find(x=>x.code===c.b);
  if(!a||!b||a===b){notes.push('回函中的编号未能对应到两项成果，请手动核对。');continue}
  const k=link(a,b);
  if(seen.has(k)||rels[k]&&rels[k]!=='unknown'&&rels[k]!==c.answer){rels[k]='unknown';notes.push('多份项目关系材料，请核实最新口径。')}
  else rels[k]=c.answer;
  seen.add(k);
 }
 if(names.length && !demo && claims.length)notes.push('请打开「项目关系」逐项确认回函，识别结果不代表院方确认。');
 if(!names.length)notes.push('没有识别出可用的成果行。可查看读出的文字，按原件手动添加。');
 if(previous&&demo&&!previous.simulated)notes.push('新文件含演练内容，不能合入实际办理。');
 return {rows:names,notes,relations:rels,demo,claims,attached};
}
if(typeof module!=='undefined')module.exports=readMaterials;

// Text candidates only. A student must verify both source records independently.
function receiptFields(raw){
 const data=String(raw);
 if(data.length>80000)return {Name:'',Track:'',Group:'',Status:'文字超限，未完整核对'};
 const rows=data.normalize('NFKC').split(/\r\n?|\n|\u2028|\u2029/);
 const states=new Set();
 const read=keys=>{
  const label=new RegExp('^(?:'+keys+')');
  const values=new Set();
  for(const row of rows){
   const line=row.trim(),m=line.match(label);
   if(!m)continue;
   const value=line.slice(m[0].length).replace(/^[\s:]+/,'').trim();
   if(!value||value.length>96||/^(?:[-—–_/….\s]+|暂无|待填(?:写)?|未填(?:写)?|未提供|未知|无|null|n\/a|请选择|请输入.*)$/i.test(value))continue;
   values.add(value);
  }
  if(values.size>1){states.add('同一字段有多个值，待核对');return ''}
  return [...values][0]||'';
 };
 for(const row of rows){
  const line=row.replace(/[\s\u200B-\u200D\uFEFF]/g,'');
  const m=line.match(/^((?:当前|最新|最终|本次|报名|申请|资格|提交|项目|审核|参赛|评审|处理|系统|复核|初审|终审|审批|作品|材料|平台){0,4}(?:状态|结果|意见|进度)):?(.*)$/);
  if(m){
    const v=m[2];
    states.add(!v?'状态未填写':/报名状态$/.test(m[1])&&/^成功[。.!！]?$/.test(v)?'报名状态：'+v:v);
  }else if(!/^(项目名称|项目名|参赛作品名称|作品名称|参赛赛道|所属赛道|赛道|参赛组别|所属组别|组别)/.test(line)&&
    /退回|撤回|撤销|取消|驳回|失败|作废|未提交|未通过|未报名|未完成|未成功|不通过|不成功|失效|草稿|暂存|待提交|待审核|无效|过期|退赛|退审|拒绝|不予受理/.test(line)){
    states.add(line);
  }
 }
 const Name=read('项目名称|项目名|参赛作品名称|作品名称');
 const Track=read('参赛赛道|所属赛道|赛道');
 const Group=read('参赛组别|所属组别|组别');
 return {Name,Track,Group,Status:[...states].join('；')};
}
function receiptStatus(status){
 const value=String(status||'').replace(/\s/g,'').replace(/[。.!！]$/,'');
 if(!value)return 'empty';
 if(/暂存|未|待|失败|取消|退回|撤销|撤回|草稿|驳回|无效|不通过|作废|失效|过期/.test(value))return 'blocked';
 // Submission and review can have their own success markers.
 if(/^(?:(?:已)?(?:报名成功|成功报名)|报名状态[:：]成功)$/.test(value))return 'positive';
 return 'uncertain';
}
function compareReceipts(f){
 const diff=[],missing=[];
 for(const [k,t] of [['Name','项目名'],['Track','赛道'],['Group','组别']]){
  const a=String(f['race'+k]||'').trim(),b=String(f['web'+k]||'').trim();
  if(a&&b&&a!==b)diff.push(t);
  else if(!a||!b)missing.push(t);
 }
 return {diff,missing};
}
if(typeof module!=='undefined')Object.assign(module.exports,{receiptFields,compareReceipts,receiptStatus});
