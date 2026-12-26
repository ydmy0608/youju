'use strict';
const Advisor=(()=>{
const examples={
 cc:['竞赛报名','赛链显示成功，就报完了吗？','华中师范大学','2026 校赛','我是华中师范大学人工智能教育学部的创业组学生。2026 年校赛我在赛链报名成功，组员说 15 号前都来得及，还要交什么？'],
 csu:['推免加分','学长的经验，今年还能用吗？','中南大学邓迪国际学院','2027 届','我是中南大学邓迪国际学院 2027 届学生。学长说 9 月 12 日交材料、加分最多 2.5 分。我 9 月 10 日才拿到证书，能赶上推免加分吗？'],
 shmtu:['专科考研','毕业满两年，就能跨考吗？','上海海事大学','2027 研招','我专科毕业了，打算以同等学力报考上海海事大学 2027 年硕士。听说满两年就能跨考，除了统考报名还要单独交材料吗？'],
 neuq:['奖学金','两份奖学金，可以一起申报吗？','东北大学秦皇岛分校','2025 通知','东北大学秦皇岛分校资源与材料学院 2025 年 11 月的比亚迪奖学金和文浩奖学金可以一起评吗？帮我理一下两边需要的材料。'],
 whu:['团队计分','同样是省二，我排第二算多少？','武汉大学新闻与传播学院','2025 修订','我在武汉大学新闻与传播学院，想按 2025 修订细则试算学科竞赛省级二等奖，三人团队，我排名第二。'],
 net:['校园网','流量用到多少，换套餐划算？','北京工业大学','2026 年 12 月起','北京工业大学学生个人账号，每月用 120GB，选哪个校园网套餐？']
};
const textOf=s=>[s.q,...s.files.flatMap(f=>f.pages)].join('\n');
function route(t){
 const a=t.replace(/\s/g,'');
 if(/华中师范大学|华中师大|华师大人工智能教育学部/.test(a)&&/赛链|创新大赛|创业组|双平台/.test(a))return 'cc';
 if(/中南大学.{0,7}邓迪|邓迪国际学院/.test(a)&&/推免|保研|专项评价/.test(a))return 'csu';
 if(/上海海事|上海大研招/.test(a)&&/专科|同等学力|跨考|研究生|硕士|考研/.test(a))return 'shmtu';
 if(/武汉大学|武大/.test(a)&&/新传|新闻与传播/.test(a)&&/赛|省二|团队|加分/.test(a))return 'whu';
 if(/东北大学秦皇岛|东秦/.test(a)&&/比亚迪|文浩/.test(a))return 'neuq';
 if(/北京工业大学|北工大/.test(a)&&/网费|校园网|流量|套餐/.test(a))return 'net';
 return '';
}
const unknown=v=>!v||/^(?:还没查|未确认|不了解|不清楚|不确定|不太清楚|不知道|未核实|还不|暂不|说不准|待确认|待核|没找到|待补|跳过|不详|尚不|都不确定|还没确定|不记得|尚未确定|无法确认)/.test(v.trim());
function net(t,a){
 const source={id:'n',title:'北京工业大学网络与信息技术中心',where:'2026 年 12 月 1 日起 · 第一至三部分',quote:'单个网关账号当月网费累计达到150元后，当月不再额外收取费用。',url:'https://xxh.bjut.edu.cn/info/1047/2467.htm'};
 const role=a.role||(/科研办公/.test(t)?'科研办公账号':/学生个人|我是学生/.test(t)?'学生个人账号':'');
 const use=a.gb||t.match(/(\d+(\.\d+)?)\s*(?:gb|g\b)/i)?.[0]||'';
 const gb=/^\s*\d+(\.\d+)?\s*(?:GB|G)?\s*$/i.test(use)?parseFloat(use):NaN;
 const isStudent=/学生|事业编|聘用制/.test(role),other=/科研|其他人员/.test(role);
 const fields=[{key:'role',label:'账号类型',ask:'你用的是哪类校园网账号？',options:['学生个人账号','科研办公账号','其他人员个人账号'],value:isStudent||other?role:'',why:'学生个人账号有 40 GB 免费流量，科研办公账号没有。'},{key:'gb',label:'每月流量',ask:'一个自然月大概用多少 GB？',options:['40 GB','120 GB','300 GB'],value:gb>=0&&gb<100000?gb+' GB':'',hint:'输入数字，例如 82',why:'按一个自然月比较所有套餐，仅计收费流量。'}];
 const actions=[]; let table=[];
 if(fields.every(f=>f.value)){
  table=[[0,isStudent?40:0],[10,80],[20,160],[30,240],[60,550],[150,Infinity]].map(([price,g])=>({name:price===150?'不限量':price===0?(isStudent?'默认 40 GB':'纯流量计费'):price+' 元 / '+g+' GB',cost:Math.min(150,price+Math.max(gb-g,0)/3)})).sort((x,y)=>x.cost-y.cost);
  const best=table.filter(x=>x.cost-table[0].cost<.000001);
  actions.push({level:'info',title:best.length===table.length?'各档都达到封顶金额':best.map(x=>x.name).join('、')+(best.length>1?' 并列最低':' 更省'),detail:`按 ${gb} GB 试算，最低约 ${best[0].cost.toFixed(2)} 元。月租加超额流量每 3 GB 1 元，按比例估算。结算取整、优惠和变更生效时间请查自助系统。`,ref:'n'});
 }else actions.push({level:'warn',title:'先核对账号类型和流量',detail:'缺少任一项，无法比较哪一档更省。',ref:'n'});
 return {title:'校园网套餐比较',scope:'北京工业大学 · 2026 年 12 月起的公开计费方案',fields,actions,sources:[source],table,message:'老师好，请问我的账号适用哪种免费额度，超额费用怎样取整？如果变更套餐，从哪个月生效？'};
}
function classify(t){
 return [['推免申请',/保研|推免/],['奖学金申请',/国奖|奖学金|奖助学/],['成果认定',/综测|综合评价|综评|认定|加分|获奖登记/],['竞赛报名',/比赛|竞赛|赛链|校赛|创业组|大赛|创新项目报名|发明赛|创意赛|技能赛/],['升学报考',/考研|专升本|硕士|跨考/],['网络资费',/流量|校园网/],['选课与学分',/选课|退课|学分/],['实习申请',/实习/],['课程考试',/缓考|补考|考试/],['科研与论文',/论文|盲审|科研/],['入学办理',/迎新|入学|新生/],['宿舍办理',/宿舍|住宿/],['活动报名',/活动报名|项目报名/]].find(x=>x[1].test(t))?.[0]||'';
}
function generic(s,raw,x,a){
 const manual=(k,guess='')=>Object.hasOwn(a,k)?a[k]:guess;
 const topic=manual('topic',classify(s.q)||x.topics[0]||classify(raw));
 const fresh=/新生|大一|刚上大学|不知道该干|大学规划/.test(s.q);
 const school=manual('school',x.schools.length===1?x.schools[0]:'');
 const years=[...new Set(raw.match(/20\d{2}\s*(?:届|学年|年)/g)||[])];
 const year=manual('year',years.length===1?years[0]:'');
 const stalled=x.statuses.find(e=>e.source==='回执'&&/草稿|暂存|未提交|待提交|驳回|退回|失败/.test(e.value));
 const asserted=s.q.split(/[。！？?，,\n]/).filter(v=>!/(是否|有没有|是[不是]+|吗|没|未|不确定|假如|如果|可能|以为)/.test(v)).join('，');
 const stage=manual('stage',stalled?'':/被退回了|被驳回|退回重交/.test(asserted)?'被退回，需要修改':/我.{0,6}(已提交|已经提交|报名成功|交过了)/.test(asserted)?'已提交，想核实':'');
 const fields=[],actions=[],sources=[];
 function add(key,label,ask,options,value,why,hint){fields.push({key,label,ask,options,value:unknown(value)?'':value,why,hint})}
 const act=(title,detail,level='todo',ref)=>actions.push({title,detail,level,ref});
 const source=e=>{let i=sources.findIndex(d=>d.quote===e.quote&&d.title===e.file);
 if(i<0){i=sources.length;sources.push({id:'e'+i,title:e.file,where:`${e.source||'导入材料'} · 第 ${e.page} 页，第 ${e.line} 行`,quote:e.quote})}return 'e'+i};
 const picks=(xs,other)=>[...new Set([...xs,...other])].filter(Boolean).slice(0,3);
 add('topic','具体事项',fresh?'你最想先弄清大学里的哪件事？':'你想解决什么问题？',picks(x.topics,fresh?['奖学金准备','入学与校园网','找竞赛机会']:['竞赛报名','奖学金申请','升学报考']),topic,'同一张证书用来报名、登记或加分，核对的条件会变。','比如转专业、缓考、宿舍申请');
 add('school','学校院系','这件事由哪所学校或学院办理？',picks(x.schools,['校级通知，学校待确认','院级通知，院系待确认','还不清楚']),school,'先确认受理单位，跨校的经验只能当线索。','直接填学校或学院全名');
 if(/待确认|随便|不知道|^(学校|学院|本校|本院|无|没有|其他)$/.test(school))fields.at(-1).value='';
 add('year','办理批次','你想核对哪个学年或哪次通知？',picks(years,['2026 年','2027 年','不清楚']),year,'往届截止时间不能直接当成这次的期限。','比如 2026—2027 学年秋季');
 const branches=new Map();
 for(const e of x.materials){
   const quote=e.quote.replace(/\s/g,'');
   if(branches.has(quote)||branches.size>=4||(!e.conditional&&!/(?:的团队|的学生|的同学|的项目|申请者|获奖者|跨校组队|已注册公司|异地实习)(?:还|另)?(?:须|应|需)/.test(quote)))continue;
   const key='if'+Array.from(quote.slice(0,100)).map(c=>c.codePointAt(0).toString(36)).join('_');
   const opts=['符合这一条件','不符合这一条件','暂不确定'];
   const value=opts.slice(0,2).includes(a[key])?a[key]:/^(是|符合|适用)$/.test(a[key])?opts[0]:/^(否|不符合|不适用)$/.test(a[key])?opts[1]:'';
   branches.set(quote,value);
   add(key,'附加条件 '+branches.size,'关于「'+e.value+'」的这项要求，适用于你吗？',opts,value,e.file+' · '+e.quote.slice(0,220),'也可以填“符合”或“不符合”');
 }
 add('stage','当前进度','你已经提交了吗，还是在准备资料？',fresh?['先了解有哪些机会','已找到目标通知','已经着手准备']:['还没提交','已提交，想核实','被退回，需要修改'],stage,'了解、报名、补件和退回修改要查不同的要求。');
 const hasNotice=s.files.some(f=>f.pages.some(p=>/(通知|须|要求|需|截止|提交|上传|申请)/.test(p)))||/(通知|要求|须|需于|截止)/.test(s.q)&&s.q.length>38;
 const proof=manual('policy','');
 add('policy','适用依据','你目前了解的信息来自哪里？',['本校正式通知','学长或群聊经验','还没找到通知'],proof,'有原文就可以逐条对照。只听到过经验时，先找本校当期要求。','粘贴原文请用「补充材料」');
 x.alerts.slice(0,8).forEach(e=>act(e.value,'两条记录请分别核实适用对象和版本，暂不据此判断完成。','warn',source(e)));
 if(x.schools.length>1)act('材料里有多个单位','请核实哪些属于同一学校和办理事项。以下按来源列出，不合并为统一要求。','warn');
 if(years.length>1&&!year)act('先分清多个年份或届别',years.slice(0,6).join('、')+' 同时出现，注意区分办理年份与毕业届别。','warn');
 if(!hasNotice||proof&&/经验|没找到/.test(proof))act('先补本校当期的要求',`找到${school&&!/待确认/.test(school)?school:'学校或学院'}官网的${topic||'办事'}通知，再看补充通知、附件和系统操作说明。可以粘贴正文或拖入文件。`,'warn');
 if(/奖学金|国奖|保研|推免/.test(topic)){
  act('先查资格，再安排这学期的投入','把学习成绩排名、综测排名、参评群体和学年分开记。查本校是否规定硬门槛或例外证明，再决定要补哪类成果。不能从别人的获奖结果倒推统一门槛。');
  act('查清能否同时参评','在校院两份细则中分别查「兼评」「兼得」「同一成果」。申请资格、最终获得和重复加分是三个问题。');
 }else if(/比赛|竞赛|赛链|创新项目/.test(topic)){
  act('把校赛、院赛和主办方的要求分开','先查校内选拔和指导教师要求，再看平台报名。核对负责人、成员、赛道、各端项目名，有无单独发邮件或交纸质件的要求。');
 }else if(/科研|论文/.test(topic)){
  act('先确认送审版本','核对学院模板和匿名要求。检查正文、封面、页眉页脚、文件名及文档属性。本机只读部分文字，无法替代完整的匿名检查。');
 }else if(/考研|报考|升学|专升本/.test(topic)){
  act('一起看当年章程和专业目录','先核对报考身份、年限计算节点、能否跨专业和前置条件。再查是否另交证明、额外考试及各自的截止时间。');
 }
 if(stalled){
  act('回执未显示办理完成','记录为“'+stalled.value+'”。请回到对应项目，按提示处理并重新查看最终状态。单凭附件已添加或有保存时间不能确认已提交。','warn',source(stalled));
  if(stage==='已提交，想核实')fields.find(f=>f.key==='stage').value='';
 }
 const dates=x.dates.filter(e=>!['经验提及','提问提及'].includes(e.kind));
 dates.sort((a,b)=>Number(/截止/.test(b.kind))-Number(/截止/.test(a.kind)));
 for(const e of dates.slice(0,12))act(e.kind+' · '+e.value,e.quote,/截止|待核/.test(e.kind)?'todo':'info',source(e));
 if(!dates.some(e=>/截止/.test(e.kind)))act('还没确认你本人的截止时间','区分学生提交、单位汇总和系统关闭。不要用发布时间或往年日期替代。','warn');
 const branch=e=>branches.get(e.quote.replace(/\s/g,''));
 for(const e of x.materials.slice(0,22)){
  const state=branch(e);
  if(state==='不符合这一条件')act('按答复暂不适用 · '+e.value,'保留原文供复核。条件变化时可修改该项回答。','info',source(e));
  else if(state===''||state===undefined&&e.conditional)act('条件待核 · '+e.value,e.quote,'warn',source(e));
  else act((e.match?'核对':'待查')+' · '+e.value,e.match?'有同名线索「'+e.match+'」，请核对内容、版本和签章，文件名不能证明齐全。':e.quote,'todo',source(e));
 }
 for(const e of x.steps.slice(0,8))if(!branches.has(e.quote.replace(/\s/g,''))&&!/的通知[（(]?|以.+安排为准/.test(e.quote)&&!actions.some(z=>z.detail===e.quote))act(e.value,e.quote,e.conditional?'warn':'todo',source(e));
  for(const e of x.statuses.filter(e=>e!==stalled).slice(0,6))act('记录状态 · '+e.value,e.quote,/暂存|退回|待提交|驳回|未通过|草稿|失败/.test(e.value)?'warn':'info',source(e));
 if(/校园网|资费/.test(topic))act('比较计费口径','确认账号类别、免费流量、超额单价和月封顶。只有北京工业大学的指定版本已内置试算。');
 else if(/退回/.test(stage))act('先保存退回意见，逐条改完再重交','重交后重新进入系统确认状态，保留回执。单点“保存”不能证明已经重新提交。');
 else if(/申报|登记|提交|评|申请|竞赛|报名|认定|报考|选课/.test(topic+stage))act('最后核对办理记录','逐一查看通知要求的平台、纸质签收或邮件记录。记录的状态和审核是否通过要分开看。');
 if(!x.materials.length&&/奖|报名|认定|竞赛|申请/.test(topic))act('核对是否另有附件','没有提取到明确清单。查看附件区是否另有模板、盖章或纸质交件要求。','warn');
 
 const activeDocs=x.materials.filter(e=>branch(e)!=='不符合这一条件');
 const message=`老师好，我在办理${year||'本次'}${topic||'相关事项'}${stage?'，目前'+stage:''}。${dates.length?'材料中提到'+dates.slice(0,3).map(e=>e.value).join('、')+'，想核实哪个时间适用于我。':'请问学生本人最晚什么时候办理？'}${activeDocs.length?'我已查到'+activeDocs.slice(0,4).map(e=>e.value).join('、')+'，还需要其他证明或纸质件吗？':'能否指一下当期通知和材料清单？'}提交后以什么状态或回执为准？谢谢老师。`;
 return {title:topic||'梳理这件事',scope:[school,year,'根据提供的资料初筛'].filter(Boolean).join(' · '),fields,actions,sources,message};
}
function analyze(s){
 const raw=textOf(s), a=s.answers;
 // A pasted circular and a short question share the composer. Do not discard directives.
 const hasDirective=/(?:通知|申请人|参赛者|各学院|请于|须于|务必|截止|上报|受理|提交至|需提供|上传附件|申请材料)/.test(s.q)&&/(?:[0-9０-９]{1,2}月|须|应当|必须|提交|上报|材料|上传|报送|附件|截止)/.test(s.q);
 const docs=[{name:'提问.txt',pages:[s.q],source:hasDirective?'正文':'提问'},...s.files];
 const x=Extract.read(docs);
 const suggested=route(raw+' '+[a.school,a.topic].filter(Boolean).join(' '));
 const id=s.guide||'';
 const model=id==='net'?net(raw,a):id?Guides.run(id,raw,a):generic(s,raw,x,a);
 if(id){
   const more=s.files.length?[...x.alerts,...x.statuses,...x.dates.filter(e=>/截止/.test(e.kind)),...x.materials].filter(e=>e.file!=='提问.txt'):[];
   for(const e of more.slice(0,24)){
    const ref='doc'+model.sources.length;
    model.sources.push({id:ref,title:e.file,where:`第 ${e.page} 页，第 ${e.line} 行`,quote:e.quote});
    const warn=x.alerts.includes(e)||/暂存|草稿|待提交|驳回|退回|未通过/.test(e.value);
    model.actions[warn?'unshift':'push']({title:'材料核对 · '+e.value,detail:e.quote,level:warn?'warn':'info',ref});
   }
 }
 s.files.filter(f=>f.error).forEach(f=>model.actions.unshift({title:'有材料未能读取',detail:f.name+' · '+f.error,level:'warn'}));
 if(id==='cc'){
   const comp=model.actions.find(z=>z.title==='核验公司证照附件');
   if(comp) {
    comp.ref='license';
    model.sources.push({id:'license',title:'华中师大本科生院 · 证照',where:'校赛通知 · 报名要求第 4 项',url:'https://jwc.ccnu.edu.cn/info/1103/28551.htm',quote:'创业组中已注册成立公司的参赛团队须提交组织机构代码证、营业执照及其他支撑材料'});
    const found=s.files.filter(f=>!f.error&&!/通知|说明|要求/.test(f.name)&&f.pages.some(p=>/^(?:企业法人)?营业执照\s*(?:\n|$)|统一社会信用代码/.test(p.trim())&&!/需提交|须提交|未提交|还没有/.test(p)));
    if(found.length)model.actions.push({level:'todo',title:'已发现营业执照候选件',detail:'请打开「'+found[0].name+'」检查主体和有效期。其他证照及支撑材料仍需分别核对。',ref:'2'});
    else model.actions.push({level:'warn',title:'尚未识别到单独的营业执照',detail:'请查找带有主体信息的附件。未识别不代表没有提交。',ref:'2'});
   }
 }
 for(const x of model.actions)if(id==='cc'&&/营业执照/.test(x.title))x.ref='license';
 if(id==='cc'){
   for(const r of x.statuses.filter(r=>/暂存|草稿|待提交|未提交|未通过|驳回|退回|失败/.test(r.value))){
    const doc=docs[r.index],context=r.file+' '+(doc?.pages||[]).join(' ');
    const names=[['race','赛链',/赛链/],['web','官方平台',/创业服务网|国赛平台|官方平台/]];
    const linked=names.filter(d=>d[2].test(context));
    for(const [key,name] of linked.length?linked:names){
     const success=model.actions.find(z=>z.title===name+'已有成功记录');
     if(!success)continue;
     Object.assign(success,{title:name+'状态存在冲突',level:'warn',detail:'成功说法与「'+r.file+'」中的“'+r.value+'”需要核对。先查是否同一项目和最新一次提交。'});
     const f=model.fields.find(f=>f.key===key); if(f)f.value='';
    }
   }
 }
 const fields=model.fields.map(f=>({...f,ok:!!f.value&&!unknown(f.value)&&(!Object.hasOwn(a,f.key)||!unknown(a[f.key]))}));
 for(const f of fields){
   if(f.key==='policy'&&/没找到|还没|不清楚|待核/.test(f.value))f.ok=false;
   if(f.key==='year'&&!/(?:20[0-9]{2}|本学期|本学年|本年度|今年|春季|秋季|第.{1,5}批)/.test(f.value))f.ok=false;
   if(f.value==='暂不确定'||/^(?:未知|未核实|不详|待确认|无法确定|说不准|跳过)$/.test(a[f.key]||''))f.ok=false;
   if(id==='cc'&&model.actions.some(r=>r.title===(f.key==='race'?'赛链':f.key==='web'?'官方平台':'--')+'有两种状态')){f.ok=false;f.value=''}
 }
 const count=fields.filter(f=>f.ok).length;
 const progress=fields.length?Math.round(100*count/fields.length):0;
 const todo=fields.filter(f=>!f.ok&&!Object.hasOwn(a,f.key));
 return {...model,fields,count,progress,todo,suggested,x};
}
return {examples,analyze,route};
})();
globalThis.Advisor=Advisor;
