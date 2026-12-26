'use strict';
// All decisions here are recomputed from the current two texts. No browser storage or model calls.
const Desk=(()=>{
 const source='https://www.scuec.edu.cn/cxcy/info/1022/2920.htm';
 const keys=['Name','Track','Group'], labels=['项目名称','参赛赛道','参赛组别'];
 const steps=['项目名不同','只改了名称','更新成功回执','发现撤销记录'];
 const text=(suffix='',state='报名成功')=>`项目名称：雨巷回声${suffix}\n参赛赛道：高教主赛道\n参赛组别：本科生创意组\n报名状态：${state}`;
 const sample=i=>['平台：赛链\n'+text(),'平台：全国大学生创业服务网\n'+[text(' 2.0'),text('','已提交'),text(),text('','报名成功\n当前状态：已撤销')][i]];
 const labelsRx=[/^(?:项目名称|项目名|参赛作品名称|作品名称)/,/^(?:参赛赛道|所属赛道|赛道)/,/^(?:参赛组别|所属组别|组别)/,/^(?:(?:当前|报名|提交|项目|审核|参赛|最新|处理)?状态|报名结果)/];
 const read=raw=>{
   const fields=receiptFields(raw);
   const lines=raw.split(/\r\n?|\n|\u2028|\u2029/).map((s,i)=>({s:s.trim(),line:i+1})).filter(x=>x.s);
   const refs=labelsRx.map(rx=>lines.filter(l=>rx.test(l.s)));
   const flags=keys.map((k,i)=>{
     const vals=refs[i].map(l=>receiptFields(l.s)[k]).filter(Boolean);
     return new Set(vals).size>1;
   });
   const extra=lines.filter(x=>receiptFields(x.s).Status);
   refs[3]=extra;
   const state=receiptStatus(fields.Status);
   return {fields,refs,flags,state};
 };
 function compare(pair){
   const sides=pair.map(read), [a,b]=sides;
   const issues=[];
   const normalized=pair.map(s=>s.normalize('NFKC').replace(/\s+/g,''));
   const platform=normalized.map(s=>s.match(/(?:报名|来源)?平台:(赛链|全国大学生创业服务网)/)?.[1]);
   if(normalized[0]&&normalized[0]===normalized[1])issues.push('两份文字内容相同，请确认来源为不同平台');
   else if(platform[0]&&platform[0]===platform[1])issues.push('两份回执标注了相同的平台，请检查来源');
   const rows=keys.map((k,i)=>{
     const left=a.fields[k],right=b.fields[k];
     const kind=a.flags[i]||b.flags[i]?'有多个值':!left||!right?'未读全':left!==right?'不一致':'一致';
     if(kind!=='一致')issues.push(labels[i]+kind);
     return {kind,cells:[left,right]};
   });
   sides.forEach((r,i)=>{
     if(r.state!=='positive')issues.push((i?'右侧':'左侧')+(r.refs[3].length>1?'状态需复核':r.state==='blocked'?'有未完成记录':'缺少明确的报名成功记录'));
   });
   return {sides,rows,issues};
 }
 let demo=true,step=0,own=['',''],names=['',''],prior=null,stage='edit',scope='general',elapsed=0,started=0,count=0,serial=0;
 const btn=(op,s,cl='text',extra='')=>B('receipt:'+op,s,cl,extra);
 function clear(){own=['',''];names=['',''];prior=null;stage='edit';step=0;demo=true;count=elapsed=started=0;scope='general';serial++}
 function basis(){
   return `<div class="du-law">${icon('book',18)}<div><b>中南民族大学 2026 年创新大赛校赛</b><p>两个平台都需要报名成功且参赛信息一致，表示参加比赛报名成功，否则无效。</p>${go(source,'查看学校原文　四（一）第 3 点 '+icon('open',13),'text')}</div></div>`
 }
 function split(a,b){
   if(!a||!b||a===b)return esc(a)||'—';
   let i=0,j=0;
   while(i<a.length&&i<b.length&&a[i]===b[i])i++;
   while(i+j<Math.min(a.length,b.length)&&a[a.length-j-1]===b[b.length-j-1])j++;
   return esc(a.slice(0,i))+'<mark>'+esc(a.slice(i,a.length-j))+'</mark>'+esc(a.slice(a.length-j));
 }
 function chart(r,example){
    const platform=example||scope==='scuec'?['赛链','全国大学生创业服务网']:['第一份回执','第二份回执'];
    return `<div class="du-compare" role="table" aria-label="回执逐行对照">
     <div class="du-row du-top" role="row"><span>核对项</span>${platform.map(s=>`<b role="columnheader">${s}</b>`).join('')}</div>
     ${r.rows.map(({kind,cells},i)=>`<div class="du-row ${kind==='一致'?'':'du-bad'}" role="row">
       <span role="rowheader">${labels[i]}<small>${kind}</small></span>
       ${cells.map((c,j)=>`<div role="cell">${[ '有多个值','未读全'].includes(kind)?esc(c)||'未识别':split(c,cells[1-j])}${example?'':lineButton(r,j,i)}</div>`).join('')}</div>`).join('')}
     <div class="du-row du-end" role="row"><span role="rowheader">报名状态</span>${r.sides.map((s,i)=>`<div role="cell"><b class="du-state ${s.state==='positive'?'':'du-caution'}">${s.state==='positive'?icon('check',15):icon('info',15)}${esc(s.fields.Status||'状态不明')}</b>${example?'':lineButton(r,i,3)}</div>`).join('')}</div>
     </div>`;
 }
 function lineButton(r,j,i){
   const lines=r.sides[j].refs[i];
   return lines.length?btn('line:'+j+i,'第 '+lines.slice(0,4).map(l=>l.line).join('、')+' 行'+(lines.length>4?'等':'')+' '+icon('open',11),'du-line'):'';
 }
 function verdict(r,isDemo){
   const advice=r.issues[0]?.includes('相同')?'请排除重复上传，检查项目负责人、成员和原平台最新状态。':r.rows.some(x=>x.kind!=='一致')?'请对照两边的项目详情，核实正确版本。修改后取回新回执再检查。':
    r.issues.length?'打开平台看最新的报名状态。提交过文件或通过某项审核，都不足以确认报名成功。':
    '还需核对负责人、团队成员等信息。这里没有访问平台后台，最终结果请以校方记录为准。';
   return `<div class="du-verdict ${r.issues.length?'':'du-fine'}" aria-live="polite">${icon(r.issues.length?'info':'check',21)}<div><b>${r.issues.map(esc).join('、')||'三项信息一致，两边都写着报名成功'}</b><p>${advice}</p></div></div>`
 }
 function home(){
   const r=compare(sample(step));
   const titles=['两边都报名成功，<br>就能参赛吗？','名字改对了，<br>这次算报上了吗？','两边对上了，<br>还要看什么？','后来又撤销了，<br>旧回执还有效吗？'];
   const notes=['把两张回执放在一起看。第二份项目名多了一个版本号，按这所学校的要求，参赛信息还没对齐。','两份项目名已经相同。但第二份回执只显示“已提交”，还需要确认报名结果。','现在能确认的是三个字段相符，且两份回执都有成功记录。负责人和团队成员仍需你本人核对。','同一份回执里同时出现了成功和撤销。先确认最新状态，再决定是否需要重新报名。'];
   return `<div class="v2w v2w-desk"><div class="v2-head"><div class="v2-headtxt"><div class="v2-kicker"><i></i><span>材料核对 · 双平台回执</span></div><h1>两份回执，对上了吗？</h1><p>把两张回执放在一起核对项目名称、赛道、组别和报名状态，全程在本机完成。</p></div></div>
   <section class="du-home">
   <div class="du-lead"><span class="du-label">中南民族大学 2026 校赛　模拟回执</span>
    <h2 class="du-q">${titles[step]}</h2><p>${notes[step]}</p>
    <div class="flow">${btn('own',icon('attach')+(own.some(Boolean)?'继续核对我的回执':'检查我的两份回执'),'primary')}${btn('rule','看校规依据 '+icon('book',16),'text')}</div>
    <small>${icon('lock',13)} 在本机比对，原件不会传给模型</small>
   </div>
   <div class="du-paper"><div class="du-binding"></div>
    <div class="row spread"><h2>报名回执对照</h2>${btn('raw','看模拟原件 '+icon('open',14))}</div>
    ${chart(r,true)}
    <div class="du-rail" role="group" aria-label="选择回执版本">${steps.map((s,i)=>btn('step:'+i,s,i===step?'selected':'',`aria-pressed="${i===step}"`)).join('')}</div>
    <div class="du-again" aria-live="polite"><strong>${['项目名称不一致','成功记录少一份','已核对的三项一致','回执内有冲突'][step]}</strong>
      ${btn('step:'+((step+1)%4),['换成改名后的回执','换成成功回执','再试一份撤销记录','重新演练'][step]+' '+icon(step===3?'undo':'next',15),'secondary')}</div>
   </div></section>
   <div class="du-tools"><h2>还想检查什么？</h2>
    ${[['blind','file','匿名稿里，哪一页还留着姓名？','查 PDF 的文件名和正文'],['lesson:nbu','clock','补充通知一来，哪些材料要重交？','试一试新旧通知对照'],['lesson:exam','book','学长的经验，这一届还能用吗？','用学院原文验证建议']].map(([k,ic,title,detail])=>B(k,`${icon(ic,22)}<span><b>${title}</b><small>${detail}</small></span>${icon('arrow',16)}`)).join('')}</div>
    <div class="du-ask">${icon('spark',18)} 还有其他校园问题？ ${B('home','直接问有据','text')}</div></div>`
 }
 function page(){
   if(demo)return home();
   const editing=stage==='edit';
   return `<div class="v2w v2w-desk"><div class="v2-head"><div class="v2-headtxt"><div class="v2-kicker"><i></i><span>材料核对 · 回执工作台</span></div><h1>${editing?'放入两份报名回执':'两份回执，逐行核对'}</h1><p>本机逐行比对项目名、赛道、组别与报名状态，文件不会传给模型。</p></div><div class="v2-headside">${btn('demo','回到演示','text')}${btn('clear','清空本次材料','secondary')}</div></div>
    <div class="du-pane">${editing?edit():result()}</div></div>`
 }
 function edit(){
   return `<p>适用于分行标注项目名称、赛道、组别和报名状态的回执。可先删去个人信息，核验全程在本机完成。</p>
   <div class="du-switch">${btn('scope:general','通用比对',scope==='general'?'selected':'')}${btn('scope:scuec','中南民族大学 2026 校赛',scope==='scuec'?'selected':'')}</div>
   <div class="du-edit">${own.map((o,i)=>`<section>
     <div class="row spread"><label for="du-text${i}">${scope==='general'?['第一份回执','第二份回执'][i]:['赛链','全国大学生创业服务网'][i]}</label>${btn('file:'+i,icon('attach',16)+'读取文件')}</div>
     <textarea id="du-text${i}" data-receipt="${i}" maxlength="80001" rows="7" placeholder="在这里粘贴回执文字，也可以选择文件。&#10;&#10;项目名称：…&#10;赛道：…&#10;组别：…&#10;报名状态：…">${esc(o)}</textarea><small>${esc(names[i]||'可读取图片、PDF 或 TXT 文件')}</small></section>`).join('')}</div>
   <div class="flow">${btn('run',(prior?'重新比对':'开始比对')+' '+icon('next',17),'primary')}${!own.some(Boolean)?btn('fill','填入一组模拟材料'):''}</div>
   <p class="caption">${scope==='general'?'通用模式只检查字面差异和明确的成功记录。是否要求两个平台报名，以本校通知为准。':'校赛演练仅适用于该校该届。请自行确认参赛资格和其他报名信息。'} 修改框内文字只会改变本次对照，不会改动平台记录。</p>`;
 }
 function result(){
   const r=compare(own);
   const added=prior?r.issues.filter(x=>!prior.includes(x)):[],gone=prior?prior.filter(x=>!r.issues.includes(x)):[];
   return `<p>${scope==='general'?'通用比对，未套用任何学校的规定':'中南民族大学 2026 年校赛历史规则'}。${names.some(n=>n.includes('模拟'))?'本次含模拟材料。':''}已检查 ${count} 次。</p>
   ${prior?`<div class="du-delta">${esc([gone.length?'本次不再出现「'+gone.join('、')+'」':'',added.length?'新增提醒「'+added.join('、')+'」':''].filter(Boolean).join('。')||'与上次相比，提醒项没有变化。')}</div>`:''}
   <div class="du-result">${chart(r,false)}${verdict(r)}</div>
   <div class="flow">${btn('edit','替换材料再查 '+icon('undo',16),'primary')}${btn('report','下载比对记录','secondary')}${btn('feedback','记录试用反馈')}</div>
   ${scope==='scuec'?basis():''}<p class="caption">点击行号核对提取文字。图片识别可能有误，务必对照原件。本页不比对姓名、学号和成员次序。</p>`;
 }
 const refresh=()=>{render();window.scrollTo(0,0)};
 function act(v,j){
   if(v==='step'){step=Number(j);render();$('.du-rail .selected')?.focus({preventScroll:true});return}
   if(v==='rule')return modal('为什么要看两份回执？',basis()+'<p>本例使用虚构项目和模拟回执。规则只用于这所学校当届校赛。</p>');
   if(v==='raw')return modal('模拟材料 · 不代表真实报名',sample(step).map((s,i)=>`<h3>${i?'全国大学生创业服务网':'赛链'}</h3><pre>${esc(s)}</pre>`).join(''));
   if(v==='line'){
     const i=Number(j[0]),k=Number(j[1]),lines=read(own[i]).refs[k];
     return modal((i?'第二':'第一')+'份回执 · '+(labels[k]||'状态'),lines.map(l=>`<pre>第 ${l.line} 行　${esc(l.s)}</pre>`).join('')+'<p>来自本机提取或你填入的文字，请对照平台原件。</p>');
   }
   if(v==='own'){demo=false;if(!started)started=Date.now()}
   if(v==='demo')demo=true;
   if(v==='scope'&&scope!==j){scope=j;prior=null;count=0}
   if(v==='fill'&&!own.some(Boolean)){own=sample(0);names=['模拟材料 A','模拟材料 B'];scope='scuec';prior=null;count=0}
   if(v==='clear')return modal('要清空这次比对吗？',`<p>两份回执和比对记录都会从当前页面清除。</p>${btn('cleared','清空','primary')}`);
   if(v==='cleared'){clear();demo=false;started=Date.now()}
   if(v==='edit'){prior=compare(own).issues;stage='edit'}
   if(v==='run'){
     if(!own.every(s=>s.trim()))return tip('两边都需要回执文字。');
     if(own.some(s=>s.length>80000))return tip('有回执超过 8 万字，请缩短至完整的相关记录后重试。');
     stage='result';count++;elapsed=Math.round((Date.now()-started)/1000)
   }
   if(v==='report'){
     const r=compare(own);
     return saveText('有据-回执比对.txt',['有据 · 回执比对记录',scope==='general'?'通用字面核对':source,names.some(n=>n.includes('模拟'))?'含模拟材料':'来源为用户提供的文字，未验证平台真实性',...r.rows.map((x,i)=>labels[i]+'　'+x.cells.join(' / ')+'　'+x.kind),...r.sides.map((s,i)=>['第一份','第二份'][i]+'状态　'+s.fields.Status),...r.issues,'仅供本人核对。请另查项目负责人、成员和平台最新状态。'].join('\n'))
   }
   if(v==='feedback')return modal('这次检查帮上忙了吗？',`<p>下载的试用记录只含选项、检查次数、耗时及提醒数量，不含回执文字。没有自动上传。</p><label>实际结果<select id="du-out"><option value="">请选择</option><option>发现原先没注意到的问题</option><option>与自行核对一致</option><option>漏掉了问题</option><option>把正确信息报成了错误</option><option>暂时无法判断</option></select></label><p>从进入比对到最后一次检查约 ${elapsed} 秒，包含停留时间。</p>${btn('export','下载匿名试用记录','primary')}`);
   if(v==='export'){
     const out=$('#du-out').value;if(!out)return tip('先选一项实际结果。');
     saveText('有据-试用反馈.json',JSON.stringify({版本:'2.2',场景:'双回执',材料:names.some(n=>n.includes('模拟'))?'含示例':'自行提供，未验证',检查次数:count,停留秒数:elapsed,提示数量:compare(own).issues.length,自评:out},null,2));box.close();return
   }
   if(v==='file'){
     const input=document.createElement('input');input.type='file';input.accept='.pdf,.png,.jpg,.jpeg,.txt,.heic';
     input.onchange=()=>{if(input.files[0])load(input.files[0],Number(j))};input.click();return
   }
   refresh()
 }
 async function load(f,i){
   if(/硅基流动API|[.]env$|API[ _-]?key/i.test(f.name)||f.size>24*1024*1024)return tip('请选择 24 MB 以内的回执，切勿加入凭证。');
   const id=++serial;
   modal('在本机读取回执','<p>关闭此窗口即可取消替换。</p><progress id="du-wait"></progress>');
   const wait=$('#du-wait');
   try{
     let txt;
     if(/\.txt$/i.test(f.name))txt=await f.text();
     else{
       if(!hosted)throw Error('请用启动程序打开后读取图片或 PDF。也可粘贴回执文字。');
       const body=new FormData();body.append('files',f);
       const r=await fetch('/api/scan',{method:'POST',headers:{'X-Youju':'local'},body});
       const data=await r.json(),row=data.files?.[0];
       if(!r.ok||!row||row.error||data.files.length!==1)throw Error('没能完整读取这份回执。可换一份清晰的原件或粘贴文字。');
       txt=row.pages.join('\n')
     }
     if(!wait.isConnected||!box.open||id!==serial)return;
     if(!txt.trim()||txt.length>80000)throw Error('未读到有效文字或篇幅过长，请粘贴相关段落。');
     own[i]=txt;names[i]=f.name;box.close();render();tip('已读取，请对照原件确认文字。')
   }catch(e){if(wait.isConnected&&box.open)modal('未能替换回执',`<p>${esc(e.message)}</p>`)}
 }
 if(typeof document!=='undefined')document.addEventListener('input',e=>{
   if(e.target.dataset.receipt==null)return;
   const i=+e.target.dataset.receipt;own[i]=e.target.value;
   names[i]=names[i].includes('模拟')?'模拟材料 · 已修改':'手动输入或修改'
   const fill=document.querySelector('[data-act="receipt:fill"]');
   if(fill)fill.hidden=own.some(Boolean);
   const info=e.target.nextElementSibling;
   if(info)info.textContent=names[i];
 });
 function assisted(pair){
   const result=compare(pair);
   return chart(result,true)+verdict(result);
 }
 return {page,act,clear,compare,sample,assisted};
})();
if(typeof module!=='undefined')module.exports=Desk;
