'use strict';
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const ink={
 board:'M4 4h7v7H4z M15 4h5v7h-5z M4 15h7v5H4z M15 15h5v5h-5z',
 folder:'M3 7V5h7l2 2h9v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z M3 10h18',
 book:'M12 6Q8 3 2 5v14q5-2 10 1 5-3 10-1V5q-6-2-10 1v14',
 shield:'M12 2q4 3 9 3v6q0 7-9 11-9-4-9-11V5q5 0 9-3z M8 12l3 3 5-6',
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M9 9a3 3 0 1 1 4.2 2.7Q12 12 12 14 M12 17h.01',
 down:'m6 9 6 6 6-6',right:'m9 6 6 6-6 6',arrow:'M4 12h16m-6-6 6 6-6 6',
 back:'M20 12H4m6-6-6 6 6 6',plus:'M12 4v16M4 12h16',
 upload:'M12 16V3m-5 5 5-5 5 5M4 14v6h16v-6',
 download:'M12 3v13m-5-5 5 5 5-5M4 15v5h16v-5',
 time:'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 1 1 19 0 M12 6v6l4 2',
 check:'m4 12 5 5L20 6',x:'M6 6l12 12M18 6 6 18',dot:'M12 5v8M12 17v.1',
 award:'M12 2a7 7 0 1 0 0 14 7 7 0 1 0 0-14 M8 15l-1 7 5-3 5 3-1-7 M10 9l1.5 1.5L14 8',
 doc:'M5 2h9l5 5v15H5zM14 2v6h5 M9 12h6M9 16h4',
 calc:'M5 2h14v20H5z M9 7h6 M9 12h.5 M14 12h.5 M9 16h.5 M14 16h.5',
 link:'M9 5H4v15h15v-6 M13 4h7v7 M20 4l-10 10',
 copy:'M9 9h12v12H9z M5 15H3V3h12v2',
 reload:'M3 10a9 9 0 1 1 1 7M3 4v6h6',
 search:'M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0 M16 16l6 6',
 list:'M10 5h11M10 12h11M10 19h11M3 5l1 1 2-2M3 12l1 1 2-2M3 19l1 1 2-2',
 school:'M2 9l10-6 10 6z M5 12v6m5-6v6m4-6v6m5-6v6M2 21h20',
 edit:'M4 15L16 3l5 5L9 20l-6 1z M13 6l5 5',
 alert:'M12 2 1 21h22z M12 9v5 M12 17h.01', note:'M4 3h16v13l-5 5H4z M14 21v-6h6M8 8h7M8 12h4',
 info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M12 11v6 M12 7v.1',
 bell:'M4 17h16l-2-4V9a6 6 0 0 0-12 0v4z M10 20q2 3 4 0',
 trash:'M3 6h18M6 6l1 15h10l1-15M9 6V3h6v3 M10 10v7M14 10v7',
 switch:'M3 7h17l-4-4M21 17H4l4 4',
 print:'M6 8V3h12v5M6 17H3V8h18v9h-3M6 13h12v8H6z',
 chat:'M3 4h18v14H9l-6 4z M8 9h8 M8 13h4'
};
const icon=(n,s=18)=>`<svg width="${s}" height="${s}" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${ink[n]}"/></svg>`;
const btn=(a,t,c='',i='',attr='')=>`<button type="button" data-do="${a}" class="btn ${c}" ${attr}>${i?icon(i):''}${t}</button>`;
const brand=`<svg width="37" height="39" viewBox="0 0 38 40" aria-hidden="true"><path fill="#4fc395" d="M4 7 25 1c4-1 6 1 6 5v26H4z"/><rect x="2" y="6" width="34" height="32" rx="8" fill="#107355"/><path d="M10 15h9m-9 6h4m0 6 3 3 10-13" stroke="white" stroke-width="3.1" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const SJ='https://me.sjtu.edu.cn/xsgz/bksjz/4622.html';
const PDF='https://me.sjtu.edu.cn/xsgz/upload/ueditor/file/20260822/机械与动力工程学院本科生综合评价细则（2026年版）.pdf#page=';
const rules={
 time:['什么时候必须重交？','9 月 11 日中午是首次填报截止时间。9 月 8 日预计 13 日 18:00 重交截止，11 日晚的正式通知改为 12 日 23:59。逾期由审核员直接修改成绩。','9 月 8 日、11 日 · 退回修改通知',SJ],
 proof:['怎么确认已经交上？','暂存只保存草稿。重新提交后，在「我发起的 → 流程中」确认表单显示「班级互审」。审核意见不清时先联系班级负责人协调。','9 月 8 日 · 班级互审流程',SJ],
 list:['名单里没有我，还能报吗？','先分清缺的是谁。赛事在目录或补充分级表、个人未公示时，可自备有效证书。赛事确认两表都没有则不认。部分项目可能已匹配，先查个人表。','9 月 2 日、5 日、8 日 · 名单与分级',SJ],
 date:['哪一天算在本学年内？','成果有效日须在 2025 年 9 月 1 日至 2026 年 8 月 31 日，含首末两天。打印日和申报日不能代替成果有效日。','正式细则 · 第 1 页',PDF+'1'],
 pair:['同一项目能算两次吗？','同一项目跨赛、同一赛事不同级别，都只取最高项。独立项目在不同赛事获奖至多计两项，其中 B、C 类合计最多一项。名字相似不能证明同一项目。','正式细则 · 第 11 页，注 3、5',PDF+'11'],
 score:['7301 奖励分怎么算？','按一、二、三等奖排列，S 类 3 / 2.7 / 2.4；A 类 2 / 1.8 / 1.6；B 类 1.5 / 1.2 / 0.9；C 类 0.6 / 0.4 / 0.2。特等同一等。普通队员不按顺序打折。这里只算获奖项。','正式细则 · 第 6、11 页',PDF+'6'],
 prior:['往年报了选拔赛怎么办？','若往年已填报对应选拔赛奖项，后续不能再填对应高等级赛事的参与或获奖。只有退回草稿时先核实正式记录，缺回执无法直接放行。','正式细则 · 第 11 页，注 6',PDF+'11'],
 math:['参加数学建模能加分吗？','全国大学生数学建模竞赛纯参与不认。美国大学生数学建模比赛（美赛）按参与 90 分认定，获奖不另加。一般赛事仅参与需团委出具认证，参与项交学院核定。','9 月 11 日 · 共性问题与细则第 11 页',SJ],
 minzu:['赛链登记由谁申请？','证书有顺序时由首位学生统一录入。获奖网页截图不合格，未拿到证书时可提交组委会盖章证明。证书须在 2026 年落款，上传 PDF 或 JPG。','中南民族大学 · 2026 年竞赛登记','https://www.scuec.edu.cn/cxcy/info/1023/2967.htm'],
 yunnan:['省赛和国赛都要登记吗？','云南大学目录内竞赛统计按参加的阶段分别填报。2026 年 6 月 14 日是针对 2025 年竞赛的节点。其他年度请先核对当年目录和开放时间。','云南大学 · 2026 年 6 月 10 日','https://xkjs.ynu.edu.cn/XKJS/YNU/NoticeBulletin/Detail/ea060a12-0831-4fe4-8faa-df9aadc45e0e']
};
const schools={sj:'上海交通大学 · 机械与动力工程学院',mz:'中南民族大学',yn:'云南大学',other:'其他学校或事项'};
const tracks={sj:'本科综评 · 7301 科创竞赛',mz:'赛链获奖登记 · 2026 省部级及以上',yn:'目录内竞赛 · 分阶段统计',other:'暂未收录'};
const {fmt,key,evaluate,timing}=Youju;
const sampleDate='2026-09-12T16:00';
const initial=(school='sj')=>({school,rows:[],relations:{},files:[],mode:'real',stage:'return',date:'',checks:{},mz:{},stages:{},notes:[],manual:false});
function sample(){
 const d=initial();
 d.mode='demo';d.simulated=true;d.date=sampleDate;
 d.rows=[
 ['G17','桥洞听雨','S','2','2026-06-02',true],
 ['H26','青屿','A','2','2026-08-31',true],
 ['J52','光栅','A','1','2026-09-01',true],
 ['K13','低温传感盒','B','1','2025-12-20',false]
 ].map(([code,name,level,grade,date,entered],i)=>({uid:i+1,code,name,level,grade,date,entered,event:code,proof:true,catalog:'yes',history:'no',kind:'normal',origin:'案例 · 成果摘录 / 第 '+(i===3?2:1)+' 页'}));
 d.relations={'1:3':'diff','1:4':'diff','2:3':'diff','2:4':'diff','3:4':'diff'};
 d.files=[{name:'成果摘录 · 两页',pages:[d.rows.slice(0,3).map(x=>[x.code,x.name,x.level+' 类',Youju.grade[x.grade-1],x.date].join('  ')).join('\n'), 'K13  低温传感盒  B 类一等奖  2025-12-20\n独立项目，尚未填入原表。']},{name:'学院回函 · 14:20',pages:['G17 和 H26 现有记录无法判断是否为独立项目。请补原始申报书。']},{name:'申请状态 · 15:38',pages:['待完善 / 申请人完善中\n草稿已于 15:36 暂存。']}];
 return d;
}
const launchSchool=location.search.match(/[?&]school=(sj|mz|yn|cc|dual|other)(?:&|$)/)?.[1]||'sj';
let undoImport=null;
let d=/[?&](demo|trial)=1(?:&|$)/.test(location.search)||document.body.hasAttribute('data-trial')?sample():initial(launchSchool),page='board',ocr='offline',report='',preview=null,toastTimer,sessionId=0;
const dlg=$('#dialog');
function pop(title,html,w=545){dlg.style.setProperty('--width',w+'px');dlg.innerHTML=`<div class="cap"><h2>${esc(title)}</h2>${btn('close','','square','x','aria-label="关闭"')}</div><div class="inner">${html}</div>`;if(!dlg.open)dlg.showModal();dlg.scrollTop=0;}
function say(t){
 if(dlg.open){
  let b=$('#noteMsg');if(!b){b=document.createElement('div');b.id='noteMsg';b.setAttribute('role','status');dlg.querySelector('.inner').append(b)}
  b.textContent=t;b.scrollIntoView({block:'nearest'});clearTimeout(toastTimer);toastTimer=setTimeout(()=>b.remove(),3700);return
 }
 $('#toast').textContent=t;$('#toast').classList.add('on');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').classList.remove('on'),3600)}
const source=k=>`<a class="source" href="${rules[k][3]}" rel="noreferrer" target="_blank">${rules[k][2]} ${icon('link',15)}</a>`;
const ref=k=>`<section class="ref"><h3>${rules[k][0]}</h3><p>${rules[k][1]}</p>${source(k)}</section>`;
const tip=(k,t)=>btn('rule:'+k,t+' '+icon('right',14),'link');
const uid=()=>Math.max(0,...d.rows.map(x=>x.uid))+1;
const stamp=()=>new Date(Date.now()+8*3600000).toISOString().slice(0,16);
const now=()=>d.mode==='real'?stamp():d.date;
const field=(name,label,v='',type='text',extra='')=>`<label class="field"><span>${label}</span><input name="${name}" type="${type}" value="${esc(v)}" ${extra}></label>`;
const select=(name,label,opts,v)=>`<label class="field"><span>${label}</span><select name="${name}">${Object.entries(opts).map(([k,t])=>`<option value="${esc(k)}" ${String(v??'')===k?'selected':''}>${esc(t)}</option>`).join('')}</select></label>`;
const tick=(name,label,on)=>`<label class="check"><input type="checkbox" name="${name}" ${on?'checked':''}><span>${label}</span></label>`;
const save=(t='确认保存')=>`<button class="btn primary" type="submit">${t}</button>`;
function campus(){
 const repeat=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
 const side=`<g stroke="#268f66" stroke-width="1" fill="#d6f2e4">
 <path d="M0 94h144l18 26H-15z" fill="#8ed5b4"/><path d="M-10 119h160v68H-10z"/><path d="M-12 119h164v5H-12zm0 28h164v3H-12z" fill="#f4fcf7"/>
 ${repeat(10,i=>`<path d="M${i*15-6} 129h7v13h-7z m0 41v-11a3.5 3.5 0 0 1 7 0v11z" fill="#66bf96"/><path d="M${i*15-2.5} 129v13m0 15v13" stroke="#d4f0e2"/>`)}
 ${repeat(18,i=>`<path d="M${i*8} 96l-8 20" stroke="#63bc94" opacity=".7"/>`)}</g>`;
 return `<svg class="vista" aria-hidden="true" viewBox="0 0 580 180" preserveAspectRatio="xMaxYMax meet">
 <defs><linearGradient id="sun" x2="0" y2="1"><stop stop-color="#ffbf61"/><stop offset="1" stop-color="#ffe8ac"/></linearGradient>
 <g id="tree"><path d="M-6 0q-18-3-11-20-6-11 5-20-2-17 12-19 13 0 12 20 12 6 6 20Q25 3-6 0" fill="currentColor"/><path d="M0 12v-56m0 27-9-11m9 20 10-14" stroke="#effaf4" opacity=".77" fill="none" stroke-width="1.3"/></g></defs>
 <g fill="#fff" opacity=".72"><path d="M25 88h231q-4-9-36-8-7-19-30-11-19-37-55-10-10 9-12 16-21-13-42 4-47 0-56 9"/><path d="M351 75h220q-9-10-34-9-7-21-39-13-25-43-62 4-14-5-29 8-41 0-56 10"/></g>
 <circle cx="415" cy="78" r="60" fill="url(#sun)"/><path d="M5 175q61-40 115-45 126-59 263-20 91 9 198-49v130H5" fill="#b3e7cd" opacity=".52"/>
 <g fill="none" stroke="#186f4f" stroke-linecap="round" stroke-width="1.75"><path d="M192 35q6-1 10 4 1-6 10-9m17 23q4-1 7 3 1-5 8-7m13-26q5-1 8 3 1-6 8-7M461 33q5-1 7 4 4-6 8-6"/></g>
 <g transform="translate(173 0)">${side}</g><g transform="translate(523 0) scale(-1 1)">${side}</g>
 <g transform="translate(348 0)" stroke="#146648" stroke-width="1.3" fill="#f8fdfa" stroke-linejoin="round">
 <path d="M0 4v23M-22 48v-4q3-15 18-22v-6h8v6q15 7 18 22v4" fill="#44ad82"/>
 <path d="M-14 45q1-13 12-22m5 0q8 11 9 22" fill="none" stroke="#b2e6cc"/>
 <path d="M-25 45h50v5h-50z M-21 50h42v39h-42z"/><path d="M-18 50v31M18 50v31"/>
 <circle cy="65" r="12" fill="#fff5de"/><path d="M0 57v8l6 3" fill="none" stroke-width="2"/>
 <path d="M-28 78h56v38h-56z M-31 78h62v4h-62z"/>
 <path d="M-61 117 0 83l61 34z" fill="#a4dfc4"/><path d="M-48 113 0 88l48 25z" fill="#e6f7ee"/>
 <circle cy="102" r="5" fill="#58b88e"/>
 <path d="M-60 117h120v6h-120z M-54 123h108v59H-54z" fill="#5bb68d"/>
 ${repeat(6,i=>`<g transform="translate(${i*20-50} 123)"><path d="M-4 3h8v49h-8zM-6 0H6v4H-6zM-6 49H6v5H-6z" fill="#f2fbf6"/></g>`)}
 <path d="M-61 177H61v6H-61z"/></g>
 ${[60,100,135,182,207,231,511,536,572,463,481,269,156,26].map((x,i)=>`<use href="#tree" transform="translate(${x} ${175+i%3*6}) scale(${[.64,1.04,1.47,.92,.62][i%5]})" color="${['#59b98f','#8ad2b1','#ade3c9','#39a37a'][i%4]}"/>`).join('')}
 <path d="M0 180q90-47 170-15 68-18 128 18m93 1q100-33 190-12v13" fill="#238a63" opacity=".7"/></svg>`;
}
Object.assign(schools,{cc:'华中师范大学'});
tracks.cc='创新大赛 · 2026 校赛双平台报名';
rules.cc=['赛链显示成功，就算报完了吗？','2026 校赛要求赛链和全国大学生创业服务网均报名成功。赛链校级报名至 6 月 15 日，6 月 16 日中午是单位汇总节点。报名要求第 4 项还规定，创业组中已注册公司的团队须附组织机构代码证、营业执照及其他支撑材料。','华中师大 · 校赛报名要求','https://jwc.ccnu.edu.cn/info/1103/28551.htm'];
rules.dept=['学部有更早的要求吗？','人工智能教育学部的初赛报名截至 6 月 9 日 24:00，另需将参赛材料、项目申请表与汇总表打包发到指定邮箱。其他院系请查本单位通知。','人工智能教育学部 · 补充通知','https://foaie.ccnu.edu.cn/info/1008/13583.htm'];
function banner(title,sub,action='',tag=''){
 return `<div class="banner"><div class="message">${tag?`<div class="overline">${icon('time',16)}${tag}</div>`:''}<h2>${title}</h2><div class="intro">${sub}</div>${action}</div>${campus()}</div>`;
}
function deadline(){
 const t=timing(d.stage,now()),isFirst=d.stage==='first';
 if(t.late)return {title:'本轮'+(isFirst?'首报':'重交')+'已截止',sub:isFirst?'首报在 9 月 11 日 12:00 结束。未首报者不能借用重交窗口。':'9 月 12 日 23:59 后由审核员直接修改。请向班级负责人核实进度。',label:'2026 年秋季 · 历史规则',plain:'窗口已关闭，请联系班级负责人核实情况。'};
 if(!t.valid||t.before)return {title:'请先核实当前办理阶段',sub:'当前时间早于这份通知，暂不能使用这里的办理期限。',label:'时间待核实',plain:'按当时已发布的通知重新核实。'};
 const time=(isFirst?'9 月 11 日 12:00':'9 月 12 日 23:59'),cur=now().slice(0,10)===t.end.slice(0,10);
 return {label:isFirst?'首次申报':('截止时间有变'+(cur?' · 还剩 '+Math.floor(t.mins/60)+' 小时 '+(t.mins%60)+' 分':'')),title:isFirst?'9 月 11 日中午前完成首报':(cur?'今晚 23:59':'9 月 12 日 23:59')+' 前需要重新提交',sub:isFirst?'暂存只保留草稿，记得点击提交。':'比原计划 <s>9 月 13 日 18:00</s> 提前了 <strong>18 小时 1 分</strong>。暂存不会提交。',plain:time+' 前'+(isFirst?'完成首报':'重交')+'，暂存不算完成。'};
}
function render(){
 const sj=d.school==='sj',dd=deadline(),demo=d.mode!=='real';
 $('#head').innerHTML=`<div class="wrap bar"><a class="brand" href="../index.html" title="返回有据首页">${brand}<span>返回有据</span></a>
 <nav>${[['board','核验台','board'],['files','材料夹','folder'],['rules','规则库','book']].map(([k,t,i])=>btn('nav:'+k,t,(page===k?'here':'')+' nav',i)).join('')}</nav>
 <div class="tools">${btn('privacy','本机处理','safe','shield')}${btn('help','','square','help','aria-label="使用帮助"')}</div></div>`;
 const title=page==='board'?(sj?'竞赛成果核验':d.school==='cc'?'双平台报名核验':d.school==='mz'?'获奖登记预检':d.school==='yn'?'竞赛阶段登记':'核对办理范围'):page==='files'?'材料夹':'规则库';
 $('#main').innerHTML=`<div class="wrap"><div class="titleblock"><div><div class="title"><h1>${title}</h1>${sj&&page==='board'&&demo?btn('clock',d.simulated?'虚构演练':'时间回放','chip') :''}</div>
 ${page==='rules'?'<p>按事项查找适用条件，点击来源核对学校原文。</p>':`<button class="context" data-do="new">${schools[d.school]} <b>/</b> ${tracks[d.school]} ${icon('down',15)}</button>`}</div>
 <div class="actions">${btn('new','新建核验','light','plus')}${sj?btn('import','导入材料','primary','upload'):btn('nav:rules','核对规则','primary','book')}</div></div>
 ${undoImport?`<div class="undo"><span>上一次导入前有 ${undoImport.rows.length} 项成果</span>${btn('undo','撤销导入','link','reload')}</div>`:''}
 ${page==='rules'?library():page==='files'?filesPage():sj?banner(dd.title,dd.sub,tip('time','查看通知变更'),dd.label)+workspace():other()}</div>`;
 $('#footer').innerHTML=`<div class="wrap foot"><span>${icon('shield',15)} ${sj&&demo?(d.simulated?'仅供演练 · ':'')+'模拟时间 '+d.date.replace('T',' ')+'（北京时间）':'资料仅保留在当前页面'} · 以校方审核为准</span><div>${sj?btn('clock','办理阶段','link') :''}${btn('reset','重置示例','link','reload')}${btn('clear','清空','link')}</div></div>`;
}
function rowView(x){
 return `<div class="row">
 <button class="item" data-do="edit:${x.uid}"><span class="medal level${x.level}">${icon('award',22)}</span><span><b>${esc(x.name)}</b><small>${esc(x.code)} · ${x.level||'待定'} 类${Youju.grade[x.grade-1]||(x.grade==='P'?'参与':'待核')}</small></span></button>
 <span class="date">${esc(x.date)||'待确认'}</span>
 <button class="pill ${x.color}" data-do="why:${x.uid}"><i></i>${x.status}</button>
 <span class="pt ${x.bad==='stop'?'strike':''}">${fmt(x.val)}</span>
 <button class="chev" data-do="why:${x.uid}" aria-label="${esc(x.name)}的核验理由">${icon('right',17)}</button></div>`
}
function relation(a){
 const found=a.unknown[0]||Object.values(a.classified).find(p=>p.k===d.lastPair)||Object.values(a.classified).find(p=>p.mode!=='event'&&!p.low);
 if(!found||a.conflicts.length)return '';
 const {x,y,k,mode}=found;
 if(found.missingEvent)return `<section class="relate"><div class="pairhead">请补齐同届赛事标识，确认两项是否属于不同赛事</div><div class="buttons">${[x,y].map(r=>btn('edit:'+r.uid,'核对 '+esc(r.code),'light')).join('')}</div><p>同届的省赛、国赛应填同一标识。不同作品也不能直接叠加。</p></section>`;
 return `<section class="relate"><div class="pairhead">${icon('switch',17)}<b>「${esc(x.name)}」和「${esc(y.name)}」是同一项目吗？</b></div>
 <div class="line"><div class="seg">${[['unknown','待核实'],['same','同一项目'],['diff','独立项目']].map(([m,t])=>btn('rel:'+k.replace(':','-')+':'+m,t,mode===m?'chosen':'','',`aria-pressed="${m===mode}"`)).join('')}</div>
 ${btn('pairs','全部关系','link')}</div></section>`;
}
function workspace(){
 const a=evaluate(d.rows,d.relations);
 const cnt=d.rows.length;
 if(!cnt)return `<div class="box empty">${icon('folder',40)}<h2>从第一份成果开始</h2><p>拖入材料包，或手动添加一项竞赛成果。<br>有效证据不足时，会先标出需要核实的项目。</p><div class="actions">${btn('edit:0','手动添加','light','plus')}${btn('import','选择材料','primary','upload')}</div>${btn('reset','体验退回案例','link')}</div>`;
 const cand=a.candidate;
 const pending=a.rows.filter(x=>x.bad==='hold').length;
 return `<div class="grid"><section class="box table">
 <div class="panelhead"><h2>成果明细 <span class="count">${cnt}</span></h2><div>${btn('pairs','项目关系','link')}${btn('edit:0','添加成果','link','plus')}</div></div>
 <div class="row labels"><span>项目 / 奖项</span><span>有效日期</span><span>核验结果</span><span class="pt">单项分</span><span></span></div>
 ${a.rows.map(rowView).join('')}
 ${a.conflicts.length?`<div class="issue">项目或赛事归属有冲突，请核实取高口径。${btn('pairs','核对关系','link')}</div>`:relation(a)}
 </section><div class="aside"><section class="box receipt">
 <div class="panelhead"><h2>核验建议</h2>${btn('rule:score','7301 项','mini','info')}</div>
 <div class="summary" aria-live="polite"><div class="score"><strong>${fmt(a.sum)}</strong><span>分</span></div>
 <div class="sumhint">${a.sum==null?'暂不计分，请补齐信息':`按已核实条件，建议计入 ${a.pick.length} 项`}</div>
 <div class="receiptRows">${a.pick.map(x=>`<div><span>${icon('check',15)}${esc(x.name)}</span><b>+${fmt(x.val)}</b></div>`).join('')}</div></div>
 <div class="tear"></div>
 <div class="suggest">
 ${a.conflicts.length?'请先修正矛盾的项目关系。':pending?`<b>${pending} 项待补证</b><p>待核实的成果暂不计入试算。点击对应成果，补全缺失信息。</p>`:cand?.missingEvent?'请补全同届赛事标识，先不叠加计算。':cand?`<b>${icon('info',16)} 还有 ${fmt(cand.x.val+cand.y.val-a.sum)} 分待核实</b><p>若「${esc(cand.x.name)}」与「${esc(cand.y.name)}」确为独立项目，组合可达 <strong>${fmt(cand.x.val+cand.y.val)} 分</strong>。请核实原始申报书。</p>${btn('contact','生成询问消息','link','chat')}`:a.sum==null?'当前没有可计入的已核实成果。':`<b>${icon('check',17)} 已比较可用组合</b><p>最多计入两项，B、C 类合计最多一项。同一项目只取最高。</p>${tip('pair','查看计分依据')}`}
 </div>
 <div class="end">${btn('report','查看更正清单 '+icon('arrow',17),'primary wide')}</div>
 </section>
 ${d.notes.length?`<button data-do="nav:files" class="notice">${icon('alert')} 材料中还有 ${d.notes.length} 条提示 ${icon('right')}</button>`:''}</div></div>`;
}
function library(){
 return `<section class="box library"><label class="search">${icon('search')}<input id="query" placeholder="搜索规则，例如「公示」「重交」「选拔赛」" aria-label="搜索规则"></label><div id="results">${Object.keys(rules).map(ref).join('')}</div><p id="nothing" hidden>没有对应条款。请确认学校、具体事项和年份，向负责人核实。</p></section>`;
}
function filesPage(){
 return `<section class="box pad"><h2>本次材料 · ${d.files.length} 份</h2>
 <p>${d.simulated?'当前材料为模拟记录。导入文件后可查看逐页识别内容。':'只保留本页读取结果，不保存原件。请核对识别文字后再作判断。'}</p>
 ${d.notes.map(n=>`<p class="issue">${esc(n)}</p>`).join('')}
 ${d.files.map((f,i)=>`<button class="fileitem" data-do="file:${i}">${icon('doc')}<span>${esc(f.name)}</span><small>${f.error?'读取异常':f.pages.length+' 页'}</small>${icon('right')}</button>`).join('')||'<p>还没有导入材料。</p>'}${btn('nav:board','回到核验台','light','back')}</section>`
}
const dlMsg='本页为本机自查，不能替代校内申报或审核。';
function start(){
 pop('你要办理哪件事？',`<p>先选学校和用途。切换任务会移除清单和撤销历史。需要保留结果时，请先导出。</p><div class="optionlist">${['sj','cc','dual','mz','yn','other'].map(k=>`<button class="fileitem" data-do="choose:${k}">${icon(k==='other'?'help':'school',22)}<span><b>${schools[k]}</b><small>${tracks[k]}</small></span>${icon('right')}</button>`).join('')}</div>${btn('reset','重新体验示例','link','reload')}`);
}
function change(newD,preserve=false){if(!preserve)undoImport=null;sessionId++;report='';d=newD;preview=null;page='board';dlg.close();render();window.scrollTo(0,0)}
function clock(){
 pop('办理阶段和时间',`<form id="clock"><p>指定办理日可以复盘历史规则。回放时间只用于演练，不代表当前仍能提交。</p>${select('stage','表单阶段',{first:'从未提交 · 首次填报',return:'已被退回 · 首轮修改'},d.stage)}
 ${field('date','回放时间（北京时间）',now(),'datetime-local','required min="2026-01-01T00:00" max="2027-12-31T23:59"')}
 <div class="buttons">${d.simulated?'':btn('today','用当前时间','light')}${save('按此时间回放')}</div></form>`);
}
function edit(id){
 const x=d.rows.find(r=>r.uid===id)||{};
 pop(id?'核对成果':'添加竞赛成果',`<form id="edit" data-id="${id}">
 ${x.origin?`<p class="caption">${esc(x.origin)}</p>`:''}
 <div class="fields">${field('name','作品名称',x.name,'text','required maxlength="60"')+field('code','成果代号',x.code,'text','maxlength="32" placeholder="可留空"')+
 field('event','同届赛事标识',x.event,'text','maxlength="60" placeholder="同赛各级用同一标识"')+field('date','有效日期',x.date,'date')+
 select('level','竞赛分级',{'':'尚未核实',S:'S 类',A:'A 类',B:'B 类',C:'C 类'},x.level)+select('grade','奖项等次',{'':'待核实','1':'一等 / 特等','2':'二等奖','3':'三等奖',P:'仅参与'},x.grade)}
 </div>${select('kind','赛事类型',{normal:'常规竞赛',china:'全国大学生数学建模竞赛',us:'美国大学生数学建模比赛'},x.kind)}
 <div class="fields">${select('catalog','赛事是否已分级？',{'?':'还没查全',yes:'目录或补充分级表中有',no:'两处确认均无'},x.catalog)+select('history','往年报过对应选拔赛奖？',{'?':'尚未核实',yes:'报过',no:'未报过或不涉及'},x.history)}</div>
 ${tick('entered','原表已经填了这项',x.entered)+tick('proof','已核对本人有效证明与上方字段',x.proof)}
 <div class="buttons">${id?btn('delete:'+id,'移出清单','danger','trash'):''}${save('保存并核验')}</div></form>`,590);
}
function pairs(){
 let a=evaluate(d.rows,d.relations);
 let lines=[];
 d.rows.forEach((x,i)=>d.rows.slice(i+1).forEach(y=>{
   const k=key(x,y),direct=d.relations[k],same=x.event&&x.event===y.event;
   const implied=a.classified[k]?.mode;
   lines.push(select('p'+k,esc(x.name)+' × '+esc(y.name)+(same?' · 同赛事，强制取高':(!direct&&implied==='same'?' · 关联为同项目':'')),{unknown:'不确定，暂不叠加',same:'同一项目',diff:'独立项目'},direct));
 }));
 pop('核对项目关系',`<form id="pairs"><p>仅对不同赛事的独立项目选择「独立项目」。同赛各级请填同一赛事标识。关系不明时暂不叠加，同项目关系会传递。</p>${lines.join('')||'先添加两条成果。'}<div class="buttons">${save('更新组合')}</div></form>`)
}
function question(){
 const a=evaluate(d.rows,d.relations),p=a.candidate||a.unknown[0];
 return p?`老师您好，我正在核对本院 2026 年秋季综评 7301。请问「${p.x.name}」和「${p.y.name}」在本次认定中属于同一项目吗？我可以补交两份原始申报书。请问还需提供哪一处证明，才能确认能否分别计入？谢谢！`:`老师您好，我正在核对本院 2026 年秋季综评 7301。${a.rows.filter(x=>x.bad).map(x=>x.name+'（'+x.why+'）').join('、')||'想确认表单当前状态'}，请问需要怎样核实或补证？谢谢！`;
}
function contact(){
 report=question();
 pop('向班级负责人核实',`<p>请班级负责人协助联系审核员。可以先改写再复制，不会自动发送。</p><textarea id="letter" rows="6">${esc(report)}</textarea><div class="buttons">${btn('copy','复制消息','primary','copy')}</div>`);
}
function changeLines(){
 const a=evaluate(d.rows,d.relations),p=a.candidate,t=timing(d.stage,now());
 let out=[deadline().plain];
 for(const x of a.rows){
  const action=x.selected?(x.entered?'保留':'补入'):x.bad==='hold'||a.conflicts.length?'待核':x.entered?'暂不计入':'不选';
  out.push(`${action}「${x.name}」${x.selected?fmt(x.val)+' 分':'　'+x.why}`);
 }
 if(a.pick.length)out.push('当前有依据的组合为 '+a.pick.map(x=>x.name).join(' + ')+'，共 '+fmt(a.sum)+' 分。');
 if(p?.missingEvent)out.push('请先在成果中核对并填写同届赛事标识，再判断能否叠加。');
 else if(p)out.push(`请班级负责人协调核实「${p.x.name}」与「${p.y.name}」的原始申报书。若确认独立，可计 ${fmt(p.x.val+p.y.val)} 分。未确认前按已有依据组合，不要等到逾期。`);
 if(a.conflicts.length)out.push('项目或赛事关系存在矛盾，暂停合并计分，请班级负责人协助核实。');
 if(a.rows.some(x=>x.bad==='hold'))out.push('尚有未核实的记录，分数未包含这些项目。联系班级负责人确认所需证明。');
 if(a.conflicts.length||!a.pick.length)out.push('现有材料无法给出有效组合，请尽快核实。');
 else if(!t.valid||t.late||t.before)out.push('当前无法确认有提交窗口，请先联系班级负责人。');
 else out.push('核对附件，圈出本人姓名。'+(d.stage==='return'?'从「我发起的 → 待完善」修改并重新提交。':'完成首次提交。')+'暂存不算完成。','回到「我发起的 → 流程中」，确认当前流程状态为「班级互审」。');
 return out;
}
function checklist(){
 const items=changeLines();
 report=['有据 · '+schools.sj,tracks.sj+' / '+now().replace('T',' ')+(d.simulated?'（虚构演练）':d.mode==='real'?'':'（模拟回放）'),...items.map((s,i)=>(i+1)+'. '+s),dlMsg,SJ,PDF+'11'].join('\n');
 pop('更正清单',`<div class="helptext">${d.mode==='real'?'北京时间':'历史回放'} · ${now().replace('T',' ')} · 勾选仅供本人记录</div><div class="steps">${items.map((s,i)=>tick('step'+i,esc(s),d.checks[i])).join('')}</div><div class="progress" id="progress"></div>
 <p>${dlMsg} ${source('proof')}</p>${exportBtns()}`,580);
 updateProgress();
}
function updateProgress(){
 const all=[...dlg.querySelectorAll('.steps input')],n=all.filter(t=>t.checked).length;
 if($('#progress'))$('#progress').textContent=n===all.length?'自查已勾完 · 学校实际状态仍需本人核实':`已自查 ${n} / ${all.length} 步`;
}
const exportBtns=()=>`<div class="buttons">${btn('copy','复制清单','light','copy')}${btn('export','导出清单','primary','download')}</div>`;
function fileDetails(f){
 pop(f.name,`${f.error?`<p class="issue">${esc(f.error)}</p>`:''}${f.pages.map((t,i)=>`<h3>第 ${i+1} 页</h3><pre>${esc(t)}</pre>`).join('')}`,680)
}
const template='项目名称,项目编号,赛事,分级,等次,有效日期,已填\n示例作品,EX1,示例竞赛,A,二,2026-08-31,否';
function download(data,name){
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff',data],{type:'text/plain;charset=utf-8'}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
}
function importForm(){
 if(d.school!=='sj')return say('当前事项请逐项核对回执。');
 const local=ocr!=='offline';
 pop('导入核验材料',`<p>上海交通大学机动学院 · 2026 秋 · 7301 竞赛成果</p>
 <label class="zone">${icon('upload',28)}<strong>选择文件或拖到这里</strong><small>${local?'ZIP、PDF、图片、CSV、TXT · 合计最多 24 MB':'CSV、TXT、MD · 也可以粘贴材料'}</small><input type="file" id="upload" multiple></label>
 <div class="tiny">${local?(ocr==='ready'?'本机文字识别已就绪':ocr==='starting'?'本机识别正在准备，首次导入稍等片刻':'图像识别暂不可用，请改用文字'):'要识别扫描件或 ZIP，请双击文件夹中的「启动有据.command」。'} 请先隐去无关个人信息。</div>
 <label class="field"><span>或粘贴成果表、证书摘录</span><textarea id="paste" rows="4" placeholder="${template}"></textarea></label>
 <div class="buttons">${btn('template','下载 CSV 模板','link','download')}${btn('paste','读取文字','primary')}</div>`)
}
async function scan(list,text,transferred){
 if(d.school!=='sj')return say('请在上海交大综评核验台导入材料');
 const call=++sessionId;preview=null;
 pop('正在核对材料',`<div class="empty"><span class="spinner"></span><p>仅在这台设备上读取，请稍候。</p></div>`);
 try{
  let files;
  if(transferred)files=transferred;
  else if(text)files=[{name:'粘贴的文字',pages:[text.slice(0,800000)]}];
  else{
   if(list.length>32||list.reduce((s,f)=>s+f.size,0)>24*1024*1024)throw Error('一次最多 32 个文件、合计 24 MB。');
   if(ocr!=='offline'){
    const body=new FormData();for(const f of list)body.append('files',f);
    const res=await fetch('/api/scan',{method:'POST',headers:{'X-Youju':'local'},body});
    const data=await res.json();if(!res.ok||data.error)throw Error(data.error||'读取失败');files=data.files;
   }else{
    if(list.some(f=>!/\.(txt|md|csv)$/i.test(f.name)))throw Error('此入口只读取 CSV、TXT 和 MD。请双击「启动有据.command」以使用本机 OCR 和 ZIP 解析。');
    files=await Promise.all(list.map(async f=>({name:f.name,pages:[await f.text()]})));
   }
  }
  if(call!==sessionId||!dlg.open)return;
  const parsed=readMaterials(files);
  const canMerge=(d.rows.length||d.files.length)&&(!parsed.demo||d.simulated);
  const merged=canMerge?readMaterials(files,d):null;
  preview={...parsed,files,merged};
  const isNew=!d.rows.length&&!d.files.length;
  const lines=parsed.rows.map(x=>`<div class="fileitem"><span>${esc(x.name)}<small>${esc(x.origin)}</small></span><b>${esc(x.level)} ${Youju.grade[x.grade-1]||'待核'}</b><span>${esc(x.date)||'缺日期'}</span></div>`);
  pop('确认识别结果',`<p>${files.length} 份材料 · ${files.reduce((s,f)=>s+f.pages.length,0)} 页 · ${lines.length} 条成果</p>${lines.join('')}
  ${parsed.claims.map(c=>`<p class="issue">${esc(c.a)} × ${esc(c.b)}　${{same:'同一项目',unknown:'归属待核',diff:'独立作品'}[c.answer]} · ${esc(c.origin)}<br>答复原文片段　${esc(c.line||'未读到明确答复')}</p>`).join('')}
  ${(merged||parsed).notes.map(n=>`<p class="issue">${esc(n)}</p>`).join('')}
  <p>${parsed.demo?'含虚构资料，仅供回放。':d.simulated?'当前为演练。合入后只用于演练，实际材料请另建清单。':'请确认本人证明、目录、往年记录和项目关系。'} 识别内容不代表学校认定。</p>
  ${canMerge?`<p>合入会保留现有 ${d.rows.length} 项。字段有冲突时暂停该项计分。最近一次导入可以撤销。</p>`:''}
  ${parsed.claims.length&&!parsed.demo?tick('claimsVerified','已按原件核对上方关系结论。未勾选时，相关项目暂不叠加。',false):''}
  <details><summary>查看材料文字</summary>${files.map(f=>`<h3>${esc(f.name)}</h3><pre>${esc(f.pages.join('\n').slice(0,10000))}</pre>`).join('')}</details>
  <div class="buttons">${btn('close','取消','light')}${lines.length||isNew?btn('accept',isNew?(lines.length?'确认并核验':'保留原文'):'替换整份清单',isNew?'primary':'light'):''}${canMerge?btn('merge','合入当前清单','primary'):''}</div>`,630);
 }catch(e){if(call===sessionId&&dlg.open)pop('未能读取材料',`<p>${esc(e.message)}</p>${btn('import','重新选择','primary')}`)}
}
schools.dual='中南民族大学';
tracks.dual='创新大赛 · 2026 校赛信息比对';
rules.dual=['两份成功回执就够了吗？','两平台都要报名成功，而且参赛信息必须一致。核对项目名称、负责人和赛道，并逐栏检查其他信息。','中南民族大学 · 2026 校赛报名与优化材料','https://www.scuec.edu.cn/cxcy/info/1022/2920.htm'];
function other(){
 const f=d.mz,k=d.school,dept=f.dept==='ai';
 let title='',sub='',rule='',form='',need=[],confirmed=[];
 if(k==='other')return banner('先核对本校的规则','未覆盖这个学校和事项，不能套用其他学校的计分表。',btn('new','选择已支持的学校','link'))+'<section class="box pad"><h2>建议问清这三件事</h2><p>① 是登记参赛记录、申请奖励，还是认定综评加分？</p><p>② 对应哪个院系、年级和学年？哪些表单要分别提交？</p><p>③ 最晚什么时候办理，最后在哪个页面看到什么状态？</p></section>';
 if(k==='mz'){
   title='提交之前，先对照证书';sub='2026 年省部级及以上学科竞赛 · 按证书落款核对';rule='minzu';
   form=select('who','你在证书上的位置',{'':'请选择',first:'团队首位',later:'其他团队成员',solo:'个人赛',unsorted:'证书未列顺序'},f.who)+select('rank','已在学校当年赛事榜单中？',{'':'还没查',yes:'已查到',no:'不在榜单'},f.rank)+field('date','证书落款日期',f.date,'date')+select('doc','目前持有的证明',{'':'暂无',shot:'获奖网页截图',cert:'高清完整证书',stamp:'组委会盖章证明'},f.doc)+tick('matches','系统与证书的人员顺序、奖级和信息均已核对',f.matches);
   need=Youju.minzu(f);
   if(new Date().getTime()>=Date.parse('2027-01-15T16:00+08:00'))need.push('当期公布的登记时间已过，请向学院核实。');
   confirmed=['系统截止至 2027 年 1 月 15 日 16:00。请核对提交状态及院校审核结果。'];
 }else if(k==='yn'){
   title='省赛、国赛分开登记';sub='2026 年 6 月通知回顾 · 这是参赛统计，不计算综评分。';rule='yunnan';
   form=select('year','参赛年度',{'':'请选择',2025:'2025',2026:'2026'},f.year)+tick('listed','已确认在当年学校认定目录内',f.listed);
   if(!f.year||!f.listed)need.push('核实年度和对应目录。');
   let n=0;
   ['校赛','省赛','区域赛','国赛'].forEach((s,i)=>{
    form+=select('s'+i,s,{'':'未参加',wait:'参加过，待登记',done:'已登记录入，待核实审核',ok:'已核对审核记录'},f['s'+i]);
    if(f['s'+i])n++;
    if(f['s'+i]==='wait')need.push(s+'请单独填报参赛与获奖信息。');
    if(f['s'+i]==='done')need.push(s+'请向竞赛负责教师确认审核。');
   });
   if(!n)need.push('选出实际参加的阶段。');
   confirmed=[f.year==='2025'?'当年集中补报节点已过，需单独核实。':'以当年目录和系统开通状态为准。'];
 }else{
   const cc=k==='cc';rule=k;
   title=cc?'一次校赛，两份报名回执':'两处都成功，还要核对信息';
   sub='中国国际大学生创新大赛（2026）· 校赛历史回放';
   if(cc){
     form=select('dept','所在单位',{'':'尚未确认',ai:'人工智能教育学部',other:'其他院系'},f.dept);
     if(!f.dept)need.push('先确认所在学部，院内可能提前截止。');
     if(f.dept==='other')need.push('请另查本院更早的内部截止和材料要求。');
     confirmed=[dept?'学部要求 6 月 9 日 24:00 前完成赛链报名。学部 6 月 15 日中午上报学校。':'校级赛链截止 6 月 15 日 24:00。6 月 16 日中午是单位汇总时间。','国赛平台具体安排另看教育部正式通知。'];
   }
   for(const [key,s] of [['race','赛链'],['web','全国大学生创业服务网']]){
    const receipt=d.receipts?.[key],state=receiptStatus(receipt?.Status);
    if(receipt){
     const current=receipt.Status||'未识别';
     form+=`<div class="evidence"><b>${s}回执</b>　${esc(current)} ${btn('discard:'+key,'移除此回执','link')}</div>`;
     if(state==='blocked'||state==='uncertain')need.push(s+'原回执显示“'+current+'”，还不能确认报名成功。请回平台核对最新状态，再读取更新后的回执。');
     if(state==='empty')need.push(s+'回执缺少状态，请重新核对有效回执。');
     if(['Name','Track','Group'].some(a=>receipt[a]&&receipt[a]!==f[key+a]))need.push(s+'所填字段已与原回执不同，请回平台核对更正后的记录。');
    }
    if(!receipt||state==='positive'){
      form+=tick(key,s+'已有成功报名记录',f[key]);
      if(!f[key])need.push('缺少「'+s+'」报名成功记录。');
    }
    form+='<div class="receiptForm">'+btn('receipt:'+key,'读取'+s+'回执','link','doc')+field(key+'Name','项目名称',f[key+'Name'],'text','maxlength="100" autocomplete="off"')+'<div class="fields">'+field(key+'Track','赛道',f[key+'Track'],'text','maxlength="90"')+field(key+'Group','组别',f[key+'Group'],'text','maxlength="90"')+'</div></div>';
   }
   const compare=compareReceipts(f);
   if(compare.diff.length)need.push('两份回执的'+compare.diff.join('、')+'不一致。请回原平台核实，必要时联系院方修正。');
   if(compare.missing.length)need.push('请补齐两边的'+compare.missing.join('、')+'后再比对。');
   if(cc){
     const hasCompanyGroup=[f.raceGroup,f.webGroup].some(s=>/创业组/.test(s||''));
     if(hasCompanyGroup){
       form+=select('registered','创业组是否已注册成立公司？',{'':'待确认',yes:'已注册成立公司',no:'未注册成立公司'},f.registered);
       if(!f.registered)need.push('创业组请核实公司是否已经注册成立。');
       if(f.registered==='yes'){
         form+=tick('licenses','已附组织机构代码证、营业执照及其他支撑材料',f.licenses);
         if(!f.licenses)need.push('校赛报名要求第 4 项规定，创业组中已注册公司须另附组织机构代码证、营业执照及其他支撑材料。');
       }
     }
     if(dept){
       form+=tick('email','已按学部要求核对邮件及压缩包',f.email);
       if(!f.email)need.push('另核学部邮件。准备参赛材料、申请表和汇总表，按赛道 + 项目名称 + 负责人姓名命名。');
     }
   }else{
     if(!compare.missing.length&&!compare.diff.length)confirmed.push('项目名、赛道和组别逐字相符。负责人等其他字段仍需本人核实。');
     form+=tick('same','负责人、参赛成员、赛道等其他信息均一致',f.same);
     if(!f.same)need.push('请逐项核对其他参赛信息。');
   }
 }
 const summary=need.length?need:['已完成本页自查。请本人核实系统记录和实际审核结果。'];
 report=[schools[k],tracks[k],...summary,...confirmed,dlMsg,rules[rule][3],dept?rules.dept[3]:''].join('\n');
 return banner(title,sub,tip(rule,'核对原文'))+`<div class="grid alt"><section class="box pad"><h2>我的办理情况</h2><form id="other">${form}<div class="buttons">${save('重新核验')}</div></form></section><div><div class="box pad"><h2>${need.length?'还需处理 '+need.length+' 项':'已自查'}</h2>${summary.map(t=>`<p class="task">${esc(t)}</p>`).join('')}${confirmed.map(t=>`<p>${t}</p>`).join('')}${source(rule)} ${dept?source('dept'):''}${exportBtns()}</div></div></div>`
}
function refresh(){d.checks={};dlg.close();render()}
function act(cmd){
 const [a,v,z]=cmd.split(':');
 switch(a){
 case 'close':sessionId++;dlg.close();break;
 case 'receipt':receiptForm(v);break;
 case 'discard':{
  if(d.receipts)delete d.receipts[v];
  for(const suffix of ['','Name','Track','Group'])delete d.mz[v+suffix];
  delete d.mz.same;delete d.mz.registered;delete d.mz.licenses;
  render();say('已移除该侧回执，请重新核对');break;
 }
 case 'sampleReceipt':$('#receipt-text').value='项目名称：'+(v==='race'?'雨巷回声':'雨巷回声 2.0')+'\n赛道：高教主赛道\n组别：本科生创意组\n报名状态：示例 · 报名成功';break;
 case 'extract':receiptPreview(v);break;
 case 'nav':page=v;render();window.scrollTo(0,0);break;
 case 'reset':case 'clear':pop(a==='reset'?'恢复示例？':'清空本页记录？',`<p>这会清除本次录入和核对记录，原始文件不受影响。</p><div class="buttons">${btn('close','取消','light')}${btn(a==='reset'?'demo':'choose:sj','确认','primary')}</div>`);break;
 case 'demo':change(sample());break;
 case 'choose':change(initial(v));break;
 case 'new':start();break;
 case 'clock':clock();break;
 case 'today':if(d.simulated)return say('请先新建核验，演练资料不能切换为实际办理。');d.mode='real';d.date='';d.stage=$('#clock select').value;refresh();break;
 case 'edit':edit(+v);break;
 case 'rule':pop('适用依据',ref(v)+(v==='time'?ref('proof')+btn('clock','调整办理阶段或回放时间','link','time'):v==='score'?ref('pair'):' '));break;
 case 'why':{
  const x=evaluate(d.rows,d.relations).rows.find(t=>t.uid===+v);
  pop(x.name,`<p class="issue">${esc(x.why)}</p>${x.issues.filter(t=>t.why!==x.why).map(t=>'<p>'+esc(t.why)+'</p>').join('')}<p>${esc(x.origin||'手动录入')} ${esc(x.date)}</p>${ref(x.rule)}${x.selected?ref('pair'):''}<div class="buttons">${btn('edit:'+v,'修改字段','primary','edit')}</div>`);break}
 case 'delete':pop('从清单移出这项成果？',`<p>原始文件仍然保留，关联判断会一起清除。</p><div class="buttons">${btn('close','取消','light')}${btn('remove:'+v,'确认移出','danger')}</div>`);break;
 case 'remove':d.rows=d.rows.filter(x=>x.uid!==+v);forget(v);refresh();break;
 case 'pairs':pairs();break;
 case 'rel':{
  let k=v.replace('-',':');d.lastPair=k;d.relations[k]=z;refresh();
  const ans=evaluate(d.rows,d.relations);say(ans.conflicts.length?'关系冲突，请查看全部关系':'组合已更新'+(ans.sum?' · '+fmt(ans.sum)+' 分':''));break;}
 case 'contact':contact();break;
 case 'report':checklist();break;
 case 'export':download(report,'有据-自查清单.txt');break;
 case 'copy':{
  const val=$('#letter')?.value||report;
  const fallback=()=>{pop('选中后复制',`<textarea rows="10" id="textToCopy" readonly>${esc(val)}</textarea>`);$('#textToCopy').select()};
  if(navigator.clipboard?.writeText)navigator.clipboard.writeText(val).then(()=>say('已复制到剪贴板'),fallback);else fallback();break}
 case 'file':fileDetails(d.files[+v]);break;
 case 'template':download(template,'有据-成果表.csv');break;
 case 'import':importForm();break;
 case 'paste':if($('#paste').value.trim())scan([],$('#paste').value);else say('请先粘贴文字');break;
 case 'undo':if(undoImport)pop('撤销最近一次导入？',`<p>恢复导入前的 ${undoImport.rows.length} 项成果。导入后的编辑也会撤销，原件不变。</p><div class="buttons">${btn('close','取消','light')}${btn('restore','确认撤销','primary')}</div>`);break;
 case 'restore':if(undoImport){change(undoImport);say('已恢复导入前的清单')}break;
 case 'merge':
 case 'accept':{
  if(!preview)return;
  const merging=a==='merge',p=merging?preview.merged:preview;
  if(!p)return;
  if(merging&&d.files.length+preview.files.length>64)return say('已达到单次清单的 64 份材料上限。请另建核验。');
  const next=merging?{...d,checks:{}}:initial();
  Object.assign(next,{rows:p.rows,files:[...(merging?d.files:[]),...preview.files],relations:p.relations,notes:[...new Set([...(merging?d.notes:[]),...p.notes])]});
  if(!p.demo&&!$('[name="claimsVerified"]')?.checked){
   for(const c of p.claims){
    const x=next.rows.find(r=>r.code===c.a),y=next.rows.find(r=>r.code===c.b);
    if(x&&y)next.relations[key(x,y)]='unknown';
   }
  }
  if(p.demo){next.mode='demo';next.simulated=true;next.date=sampleDate}
  else if(!merging&&!d.simulated){next.mode=d.mode;next.stage=d.stage;next.date=d.date}
  undoImport=d;
  change(next,true);if(!d.rows.length){page='files';render()}say(merging?'材料已合入 · 可撤销':'已载入 '+d.files.length+' 份材料');break;}
 case 'help':pop('第一次用有据',`<h3>先试一次回函改变的效果</h3><p>在示例中，切换「同一项目」和「独立项目」，观察青屿是否计入。点每行的结果查原因，点项目名改字段。</p><h3>换成自己的任务</h3><p>点「新建核验」选择学校和事项。导入时可只看原文、合入或替换清单，最近一次导入可撤销。上海交大场景可手动建档，或导入 CSV、扫描件与 ZIP。系统只提取候选信息，无法验证证书真伪。其他事项按通知逐项自查。</p><h3>最后核对状态</h3><p>更正清单可复制或下载。仅本人能够在校内系统提交、确认审核状态。历史回放不会更改实际截止时间。</p>${btn('privacy','隐私与本地识别','link','shield')}`);break;
 case 'privacy':pop('本机处理',`<p>不需要账号。文件在浏览器和本机服务之间处理，未接入校内后台或云端模型。OCR 使用 macOS 的文字识别。字段匹配、分数和冲突判断使用可查看的规则。</p><p>请先遮去姓名、学号等个人信息。不要导入含敏感数据的真实材料。清空、刷新或关闭页面会丢弃当前清单。你主动导出的文件需自行保管。</p><p>只有点击来源链接时才会打开对应学校网页。</p>${btn('clear','清空当前资料','danger','trash')}`);break;
 }
}
function forget(id){for(const k of Object.keys(d.relations))if(k.split(':').includes(String(id)))delete d.relations[k]}
document.addEventListener('click',e=>{const b=e.target.closest('[data-do]');if(b){e.preventDefault();act(b.dataset.do)}});
dlg.addEventListener('click',e=>{if(e.target===dlg&&e.clientX!==0){const r=dlg.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dlg.close()}});
dlg.addEventListener('close',()=>{if(!dlg.open){dlg.replaceChildren();preview=null;sessionId++}});
document.addEventListener('submit',e=>{
 e.preventDefault();const form=e.target,fd=new FormData(form),v=Object.fromEntries(fd);
 if(form.id==='verifyReceipt')return confirmReceipt(form,v);
 if(form.id==='clock'){d.mode=d.simulated?'demo':'replay';d.date=v.date;d.stage=v.stage;refresh()}
 if(form.id==='pairs'){d.relations={};for(const [k,s] of fd)if(s!=='unknown')d.relations[k.slice(1)]=s;refresh()}
 if(form.id==='other'){d.mz=v;render();say('核验完成');if(innerWidth<790)$('.alt>div').scrollIntoView({behavior:'smooth'});return}
 if(form.id!=='edit')return;
 const id=+form.dataset.id||uid(),index=d.rows.findIndex(r=>r.uid===id);
 const x={uid:id,...v,entered:!!v.entered,proof:!!v.proof,review:false,code:v.code.trim()||('录入'+id),name:v.name.trim(),event:v.event.trim()};
 if(/美国大学生数学建模|美赛|MCM|ICM/i.test(x.name+x.event))x.kind='us';
 else if(/全国大学生数学建模|国赛数模/.test(x.name+x.event))x.kind='china';
 if(!x.name)return say('请填写作品名称');
 if(d.rows.some(r=>r.uid!==id&&r.code===x.code))return say('成果代号已存在，请修改已有记录或使用不同代号');
 if(index<0)d.rows.push(x);else{const old=d.rows[index];x.origin=old.origin;if(x.name!==old.name||x.code!==old.code||x.event!==(old.event||''))forget(id);d.rows[index]=x}
 refresh();say('已按最新字段核验');
});
document.addEventListener('change',e=>{
 const el=e.target;
 if(el.id==='upload'&&el.files.length)scan([...el.files]);
 if(el.closest('.steps')){d.checks[el.name.slice(4)]=el.checked;updateProgress()}
 if(el.closest('#other')&&el.type!=='text'){d.mz=Object.fromEntries(new FormData($('#other')));render()}
});
document.addEventListener('input',e=>{
 if(e.target.id==='query'){
  let n=0;
  const aliases={'国赛网':'全国大学生创业服务网','国赛平台':'全国大学生创业服务网','美赛':'美国大学生数学建模','全国数模':'全国大学生数学建模','国赛数模':'全国大学生数学建模','申报截止':'截止','重复申报':'同一项目','重复计分':'同一项目','第一次':'首次','竞赛等级':'类','选拔赛':'选拔赛','退回':'退回','错过':'逾期','材料清单':'材料','综测':'7301'};
  const q=e.target.value.trim().toLowerCase();
  for(let el of document.querySelectorAll('#results section')){el.hidden=!el.textContent.toLowerCase().includes(aliases[q]||q);if(!el.hidden)n++}$('#nothing').hidden=!!n
 }
 if(e.target.closest('#other')&&e.target.type==='text'){
  d.mz=Object.fromEntries(new FormData($('#other')));
  if(e.target.name.endsWith('Group')&&d.school==='cc'){
   delete d.mz.registered;delete d.mz.licenses;
   const fieldName=e.target.name,start=e.target.selectionStart;
   render();const newField=$('#other [name="'+fieldName+'"]');
   newField.focus({preventScroll:true});newField.setSelectionRange(start,start);return;
  }
  const tmp=document.createElement('div');tmp.innerHTML=other();$('.alt>div').replaceWith(tmp.querySelector('.alt>div'))
 }
});
window.addEventListener('dragover',e=>{e.preventDefault();if(d.school==='sj'&&!dlg.open)$('#drop').classList.add('show')});
window.addEventListener('dragleave',e=>{if(!e.relatedTarget)$('#drop').classList.remove('show')});
window.addEventListener('drop',e=>{
 e.preventDefault();$('#drop').classList.remove('show');if(d.school==='sj'&&e.dataTransfer.files.length&&(!dlg.open||$('#upload')))scan([...e.dataTransfer.files])
});
const isTrial=document.body.hasAttribute('data-trial')||location.search==='?trial=1';
if(!isTrial)render();
async function status(){
 if(!['localhost','127.0.0.1'].includes(location.hostname)&&!location.hostname.endsWith('.traesite.cn'))return;
 try{let r=await fetch('/api/status');let j=await r.json();ocr=j.state||'offline';if(ocr==='starting')setTimeout(status,2000)}catch{ocr='offline'}
}
if(!isTrial)status();
setInterval(()=>{if(d.mode==='real'&&page==='board'&&!dlg.open&&d.school==='sj')render()},60000);

function receiptForm(k){
 const t=k==='race'?'赛链':'全国大学生创业服务网';
 pop('读取'+t+'回执',`<p>请先遮挡姓名、手机号和学号，只保留项目字段。请勿上传含个人信息的原件。</p>
 <label class="zone">${icon('doc',28)}<strong>读取一份脱敏回执</strong><small>${ocr==='offline'?'TXT / MD':'PDF、图片或 TXT'+(location.hostname.endsWith('.traesite.cn')?' · 云端识别':' · 仅本机处理')}</small><input id="receipt-file" type="file" accept=".pdf,.jpg,.jpeg,.png,.heic,.txt,.md"></label>
 <p class="tiny" id="readState">按行寻找项目名称、赛道、组别和报名状态。是否成功须本人核对。</p>
 <textarea id="receipt-text" maxlength="80001" rows="6" placeholder="项目名称：示例作品&#10;赛道：高教主赛道&#10;组别：本科生创意组&#10;报名状态：已提交"></textarea>
 <div class="buttons">${btn('sampleReceipt:'+k,'填入冲突示例','link')}${btn('extract:'+k,'提取字段','primary')}</div>`);
 $('#receipt-file').addEventListener('change',async e=>{
  const file=e.target.files[0], state=$('#readState'),txt=$('#receipt-text');if(!file)return;
  state.textContent='正在读取，请稍候…';
  try{
   if(file.size>24*1024*1024)throw Error('请选择小于 24 MB 的回执。');
   if(/\.(txt|md)$/i.test(file.name))txt.value=await file.text();
   else{
    if(ocr==='offline')throw Error('识别图像请运行「启动有据.command」，或直接粘贴文字。');
    if(!/\.(pdf|jpg|jpeg|png|heic)$/i.test(file.name))throw Error('请选择单份 PDF、图片或文字。');
    const body=new FormData();body.append('files',file);
    const res=await fetch('/api/scan',{method:'POST',headers:{'X-Youju':'local'},body});
    const data=await res.json(),src=data.files?.[0];
    if(!src||data.error||src.error)throw Error(data.error||src?.error||'未读到内容');
    txt.value=src.pages.join('\n');
   }
   if(txt.value.length>80000)throw Error('回执文字超过 8 万字，请先截取完整的相关记录。');
   state.textContent='文字已读出。请核对，修正识别偏差后再提取。';
  }catch(e){txt.value='';state.textContent=e.message}
 });
}
function receiptPreview(k){
 const st=receiptFields($('#receipt-text').value);
 if(!Object.values(st).some(Boolean)){say('没读到可用字段，请在每行开头标注「项目名称」「赛道」或「组别」。');return}
 preview={receipt:st};
 pop('核对提取结果',`<form id="verifyReceipt" data-side="${k}"><p>${k==='race'?'赛链':'全国大学生创业服务网'} · 确认后替换这一侧的字段。未读到的内容请补录。</p>${field('Name','项目名称',st.Name,'text','maxlength="100"')}<div class="fields">${field('Track','赛道',st.Track)+field('Group','组别',st.Group)}</div><p>状态原文　<strong>${esc(st.Status)||'未读到，请回平台查看'}</strong></p>
 ${receiptStatus(st.Status)==='positive'?tick('confirmed','我已在对应平台核实报名成功，非暂存或待提交',false):'<p class="issue">此状态不能自动认定为成功。可先保留信息，更新后再读取新回执。</p>'}<div class="buttons">${save('确认并比对')}</div></form>`);
}
function confirmReceipt(form,v){
 const k=form.dataset.side;
 const original=preview?.receipt||{};
 d.receipts={...d.receipts,[k]:original};
 delete d.mz.registered;delete d.mz.licenses;
 for(const a of ['Name','Group','Track'])d.mz[k+a]=v[a]||'';
 d.mz[k]=receiptStatus(original.Status)==='positive'&&v.confirmed||'';
 delete d.mz.same;
 dlg.close();render();say('已更新这份回执，请核对另一平台。');
}


// One-time, same-tab handoff. Preview first, never autoaccept another tool's candidates.
if(!isTrial&&/[?&]transfer=1(?:&|$)/.test(location.search)){
 try{
   window.addEventListener('pagehide',()=>{
    sessionId++;preview=null;undoImport=null;report='';d=initial(launchSchool);
    dlg.close();dlg.replaceChildren();page='board';render();
   });
   const raw=sessionStorage.getItem('youju-transfer');
   sessionStorage.removeItem('youju-transfer');
   const files=JSON.parse(raw||'null');
   if(d.school!=='sj'||!Array.isArray(files)||!files.length||files.length>64||
      !files.every(f=>f&&typeof f.name==='string'&&Array.isArray(f.pages)&&f.pages.every(p=>typeof p==='string'))){
     say('没有可预览的材料，或已读取过。可重新导入。');
   }else scan([],null,files);
 }catch{say('未能读取本次材料，请手动导入。')}
}
