'use strict';

// 敏感词与正文仅保留在本页内存。匿名检查不使用问答模块的附件、历史或网络检索。
const Blind=(()=>{
 const source='https://news.cqjtu.edu.cn/info/1024/69200.htm';
 const limit=24*1024*1024;
 const clean=s=>String(s).normalize('NFKC').replace(/[\s\u200b-\u200d\ufeff]/g,'').toLowerCase();
 const custom=s=>[...new Set(s.split(/[，,、;；\n]/).map(clean).filter(Boolean))];
 const sample=fixed=>({
   kind:'sample',fixed,name:'青溪学院－山径回声－林小禾－联系代号A.pdf',size:3680000,pdf:true,
   pages:[
     '山径回声\n山地步道导航计划\n'+(fixed?'项目组作品':'青溪学院'),
     '服务设计\n为徒步者提供离线地图与岔路提醒。',
     '团队分工\n'+(fixed?'路线勘测小组':'负责人：林小禾')+'\n完成 6 条试验路线的踏勘。',
     '致谢\n'+(fixed?'感谢参与测试的志愿者。':'感谢指导教师：方老师')
   ]
 });
 const patterns=[
   ['院校名称',/[\u4e00-\u9fff]{2,18}(?:学院|大学(?!生)|研究所)|(?:所在院校|所属学院|所在学校)[:：]/],
   ['姓名或署名',/(?:姓名|负责人|撰写人|作者|主创|成员名单|参赛者|参赛成员|队长|申报人|汇报人)[:：]|^(?:负责人|作者|姓名)[\u4e00-\u9fff]{2,4}$/],
   ['指导教师',/指导(?:老?师|教师|导师)|(?:导师|教练)[:：]|[\u4e00-\u9fff]{1,3}老师/],
   ['联系方式',/1[3-9]\d{9}|[\w.+-]{1,64}@[\w.-]{1,80}\.[a-z]{2,}|(?:手机|微信|电话|联系方式)[:：]/],
   ['个人编号',/(?:学号|身份证号|工号)[:：]?[a-z\d]{4,}/]
 ];
 function inspect(doc,mode,words=''){
   const jd=mode==='jd', pdf=!!doc.pdf&&/\.pdf$/i.test(doc.name);
   const parts=doc.name.replace(/\.pdf$/i,'').normalize('NFKC').split(/[-‐‑–—−]/).map(s=>s.trim());
   const four=parts.length===4&&parts.every(Boolean);
   const terms=custom(words).map(t=>[t,'自填关键词']);
   if(jd&&four){
     for(const [i,label] of [[0,'院校名称'],[2,'姓名或署名'],[3,'联系方式']]){
       const term=clean(parts[i]);
       if(term.length>1)terms.push([term,label]);
     }
   }
   const pages=[],empty=[];
   doc.pages.forEach((page,index)=>{
     if(!clean(page)){empty.push(index+1);return}
     const flags=new Map();
     const lines=page.split(/\r\n?|\n/);
     const flag=(label,i)=>{
       if(!flags.has(label))flags.set(label,{label,line:i+1});
     };
     for(let i=0;i<lines.length;i++){
       const s=clean(lines[i]);
       for(const [label,re] of patterns)if(re.test(s))flag(label,i);
       for(const [term,label] of terms)if(s.includes(term))flag(label,i);
     }
     // 导出 PDF 时姓名有时被拆成两行。跨行命中只显示页号。
     if(lines.length>1){
       const joined=clean(page);
       for(const [term,label] of terms)if(joined.includes(term))flag(label,-1);
     }
     if(flags.size)pages.push({page:index+1,flags:[...flags.values()]});
   });
   const size=doc.size==null?'':doc.size>40*1024*1024?'large':doc.size>40000000?'edge':'small';
   return {pages,empty,four,pdf,size,complete:!!doc.pages.length&&!doc.error&&!empty.length};
 }
 const pasted=(name,body)=>({
   kind:'text',name:name.trim(),pages:body.split(/\f|(?:^|\r?\n)[ \t]*---[ \t]*(?:\r?\n|$)/)
 });
 function delta(last,now){
   if(!last||!now.complete||!last.complete)return '';
   const old=last.pages.length,n=now.pages.length;
   const labels=r=>new Set(r.pages.flatMap(p=>p.flags.map(f=>f.label)));
   const before=labels(last),after=labels(now);
   const gone=[...before].filter(k=>!after.has(k)),added=[...after].filter(k=>!before.has(k));
   const details=[gone.length?'这次没再发现'+gone.join('、')+'。':'',added.length?'新增'+added.join('、')+'。':''].join('');
   return '上次 '+old+' 页，本次 '+n+' 页有线索。'+(details||'请对照本次页码检查。');
 }
 // 不保留旧稿内容。只有同类输入、同一套规则的完整检查才比较页数。
 let doc=sample(false),mode='jd',words='',draft='',previous=null,job=null;
 function clear(){
   job?.abort();job=null;doc=null;previous=null;words=draft='';mode='jd';
 }
 const button=(v,t,cl='blind-link',more='')=>B('blind:'+v,t,cl,more);
 const busy=()=>job?'disabled':'';
 function renderIfHere(){if(view==='blind')render()}
 function install(next){
   previous=doc?.kind===next.kind&&words===draft?inspect(doc,mode,words):null;
   words=draft;doc=next;renderIfHere();
 }
 function meta(r){
   const text=doc.kind==='text', demo=doc.kind==='sample', jd=mode==='jd';
   const row=(title,value,warning=false)=>'<div'+(warning?' class="blind-warn"':'')+'><dt>'+title+'</dt><dd>'+value+'</dd></div>';
   let out=row('文件格式',text?'粘贴文本，无法检查原文件':demo?'PDF（模拟）':r.pdf?'PDF 文件头和后缀相符':'需转换为 PDF',!text&&!r.pdf);
   if(jd){
     out+=row('文件名',doc.name?r.four?'四段齐全，请核对各段内容':'未识别四个完整字段，请核对分隔符和内容':'未提供，暂无法核对',!r.four);
     if(!text){
       const size=(doc.size/1000000).toFixed(2)+' MB';
       out+=row('文件大小',size+(r.size==='large'?'，单份已超 40 MB':r.size==='edge'?'，请确认平台的 MB 换算':'，单份未超 40 MB'),r.size!=='small');
     }
   }
   return '<dl class="blind-meta">'+out+'</dl>';
 }
 function result(){
   if(job)return '<div class="blind-loading" role="status"><h2>正在本机逐页提取文字…</h2><progress></progress>'+button('cancel','停止等待')+'</div>';
   if(!doc)return '<h2>选一份需要匿名评审的稿件</h2><p>导入 PDF 或粘贴正文后，这里会列出值得复核的页码和原因。</p>';
   const r=inspect(doc,mode,words),n=r.pages.length,demo=doc.kind==='sample';
   const header=demo?(doc.fixed?'模拟修订稿':'模拟原稿'):(doc.kind==='text'?'粘贴文本':'本机文件');
   const title=n?'有 '+n+' 页可能暴露身份':!r.complete?'有内容未能检查':'已读文字里暂未发现身份线索';
   const text=delta(previous,r);
   let out='<div class="blind-legend">'+icon('file',16)+header+' · '+doc.pages.length+' 页'+(demo?' · 虚构材料':'')+'</div>'+
     '<div class="blind-heading"><h2 class="'+(n||!r.complete?'blind-warn':'')+'">'+title+'</h2>'+
     (demo?(doc.fixed?button('sample','回看原稿'):button('fix','模拟修正后复查','primary')):button('pick','换一版 PDF 复查'))+'</div>';
   if(text)out+='<p class="blind-delta">'+text+'</p>';
   if(doc.error||r.empty.length)out+='<p class="blind-warn" role="alert">'+esc(doc.error||'')+(r.empty.length?' 第 '+r.empty.join('、')+' 页没有读到文字，请对照原件。':'')+'</p>';
   if(demo)out+='<p class="blind-filename">'+esc(doc.name)+'</p>';
   out+=meta(r);
   if(n){
     out+='<div class="blind-pages">'+r.pages.map(({page,flags})=>{
       const tags=flags.map(f=>f.label+(f.line?' · 第 '+f.line+' 行':'')).join('，');
       let excerpt='';
       if(demo){
         excerpt='<p>'+doc.pages[page-1].split('\n').map((l,i)=>flags.some(f=>f.line===i+1)?'<mark>'+esc(l)+'</mark>':esc(l)).join('<br>')+'</p>';
       }
       return '<section><b>第 '+page+' 页</b><div><strong>'+tags+'</strong>'+excerpt+'</div>'+
         (!demo?button('read:'+page,'看摘录','blind-link','aria-label="查看第 '+page+' 页摘录"'):'')+'</section>';
     }).join('')+'</div><p>请在原稿里处理不应出现的署名，再导出并复查。行号对应提取的文字。每页每类只展示首处，请在原稿中继续查找。</p>';
   }else if(r.complete){
     out+='<div class="blind-remind"><strong>最后，请翻一遍原稿</strong><p>核对封面校徽、插图水印、页眉页脚、致谢和文档属性。系统不会修改原件，也无法确认评审结果。</p></div>';
   }
   return out+'<p class="blind-note">按院校、署名、导师、联系方式、个人编号和自填词查找。可能漏掉独立人名、图片、批注及元数据，也可能标记引用内容。'+(mode==='jd'?'识别出四段文件名时，还会查找其中的学院、负责人和联系方式。':'')+'</p>';
 }
 function page(){
   const jd=mode==='jd', demo=doc?.kind==='sample';
   return '<div class="blind-root v2w v2w-blind">'+
      '<div class="v2-head"><div class="v2-headtxt"><div class="v2-kicker"><i></i><span>材料检查 · 隐私自查</span></div><h1>匿名文件自查</h1><p>'+(jd?'文件名要写负责人，计划书正文却要匿名。把两处放在一起查。':'检查正文中可能暴露身份的文字。文件命名和大小请对照自己的通知。')+'</p></div><div class="v2-headside">'+button('clear','清空本页材料')+'<div class="blind-switch" role="group" aria-label="选择检查范围">'+
      button('jd','京东杯历史规则','','aria-pressed="'+jd+'"')+button('general','通用自查','','aria-pressed="'+(!jd)+'"')+'</div></div></div>'+
      '<div class="blind-columns"><div class="blind-left">'+
     '<div class="blind-load">'+button('pick',icon('attach',20)+(jd?'选择计划书 PDF':'选择匿名稿 PDF'),'primary',busy())+
     '<input hidden type="file" accept="application/pdf,.pdf" id="blind-upload"><p>也可以拖入一份 PDF</p><div class="blind-actions">'+
     button('paste',doc?.kind==='text'?'修改粘贴稿':'粘贴正文','blind-link',busy())+
     (!demo?button('sample','看模拟稿','blind-link',busy()):'')+'</div></div>'+
     '<p class="blind-note">'+icon('lock',14)+' 文件只在本机读取，不发给模型。一次最多 24 页、24 MiB。刷新页面会清空材料。</p>'+
     '<label class="blind-label" for="blind-words">还有哪些词需要隐去？</label>'+
     '<textarea rows="2" id="blind-words" maxlength="500" spellcheck="false" autocomplete="off" placeholder="比如校名、成员姓名，用逗号分开" '+busy()+'>'+esc(draft)+'</textarea>'+
     button('apply','按这些词重新检查','blind-link',busy())+
     (jd?'<section class="blind-rule"><h3>重庆交通大学 · 2026 年京东杯</h3><p>历史案例，12 月 17 日已截止。学院、项目名称、负责人、联系方式用短横线连接。报名表另交，本页只查匿名评审的商业计划书。</p><p>原文写明不超过 40 MB，未明确单份或合计，请再核对报名表和平台限制。</p>'+go(source,'查看校方通知「材料提交」'+icon('open',14),'blind-link')+'</section>':'')+
     '</div><section class="blind-sheet" aria-live="polite">'+result()+'</section></div></div>';
 }
 async function openPdf(files){
   if(job||view!=='blind'||!files?.length)return;
   if(files.length!==1)return tip('每次只检查一份匿名稿。');
   const f=files[0];
   if(!/\.pdf$/i.test(f.name))return tip('请选择 PDF 文件，原有材料已保留。');
   const controller=job=new AbortController();
   renderIfHere();
   const next={kind:'file',name:f.name,size:f.size,pdf:false,pages:[]};
   const timer=setTimeout(()=>controller.abort(),75000);
   try{
     const head=await f.slice(0,1024).text();
     next.pdf=head.includes('%PDF-');
     if(!next.pdf)next.error='没有读到 PDF 文件头，请导出为 PDF 后重试。';
     else if(f.size>limit)next.error='文件超过本机识别的 24 MiB 上限，只检查了文件信息。请分段导出后再查正文。';
     else if(!hosted)next.error='请用「启动有据.command」打开本机服务，或粘贴文字检查正文。';
     else{
       const data=new FormData();
       data.append('files',f,'anonymous.pdf');
       const response=await fetch('/api/scan',{method:'POST',headers:{'X-Youju':'local'},redirect:'error',body:data,signal:controller.signal});
       const packet=await response.json();
       const file=packet?.files?.[0];
       if(!response.ok||!Array.isArray(file?.pages)||!file.pages.every(p=>typeof p==='string')){
         next.error=packet?.error||'本机没能读出文字，请改用粘贴正文。';
       }else{
         next.pages=file.pages;
         next.error=file.error||(!next.pages.length?'没有可供检查的页面。':'');
       }
     }
   }catch{next.error=controller.signal.aborted?'本机读取超时，请分段导出后再试。':'没有连上本机识别服务，请重新启动或粘贴正文。'}
   finally{
     clearTimeout(timer);
     if(controller===job){job=null;install(next)}
   }
 }
 function act(v,j){
   if(v==='clear'){clear();renderIfHere();return}
   if(v==='cancel'){job?.abort();job=null;renderIfHere();return}
   if(v==='jd'||v==='general'){if(mode!==v){mode=v;previous=null;renderIfHere()}return}
   if(job)return;
   if(v==='pick')return document.querySelector('#blind-upload').click();
   if(v==='apply'){previous=null;words=draft;renderIfHere();return tip('排查词已更新。')}
   if(v==='sample'){previous=null;doc=sample(false);words=draft='';renderIfHere();return}
   if(v==='fix'&&doc?.kind==='sample')return install(sample(true));
   if(v==='paste'){
     const old=doc?.kind==='text'?doc:null;
     modal('粘贴匿名稿','<label for="blind-name">文件名（选填）</label><input id="blind-name" maxlength="300" autocomplete="off" value="'+esc(old?.name)+'"><label for="blind-text">正文，单独一行写 --- 可分页</label><textarea id="blind-text" rows="9" spellcheck="false" autocomplete="off" maxlength="160000">'+esc(old?.pages.join('\n---\n'))+'</textarea>'+button('confirm',old?'复查这一版':'检查正文','primary'));
     return;
   }
   if(v==='confirm'){
     const input=document.querySelector('#blind-text'),body=input.value;
     const next=pasted(document.querySelector('#blind-name').value,body);
     input.setCustomValidity(!body.trim()?'先粘贴要检查的文字。':next.pages.length>64?'粘贴内容每次最多 64 页。':'');
     if(!input.reportValidity())return;
     box.close();install(next);return;
   }
   if(v==='read'){
     const p=Number(j),s=doc?.pages[p-1];
     if(!s)return;
     const hits=inspect(doc,mode,words).pages.find(x=>x.page===p)?.flags||[];
     const lines=s.split(/\r\n?|\n/);
     modal('第 '+p+' 页 · 本机摘录','<div id="blind-snippet">'+hits.map(f=>'<p>'+f.label+(f.line?' · 第 '+f.line+' 行':' · 跨行匹配')+'</p><pre>'+esc(f.line?lines[f.line-1]:s)+'</pre>').join('')+'</div>');
   }
 }
 if(typeof document!=='undefined'){
   document.addEventListener('change',e=>{if(e.target.id==='blind-upload')openPdf(e.target.files)});
   document.addEventListener('input',e=>{if(e.target.id==='blind-words')draft=e.target.value});
   document.addEventListener('dragover',e=>{if(view==='blind'&&e.dataTransfer?.types.includes('Files'))e.preventDefault()});
   document.addEventListener('drop',e=>{
     if(view!=='blind'||box.open||!e.dataTransfer?.files?.length)return;
     e.preventDefault();openPdf(e.dataTransfer.files);
   });
   document.addEventListener('close',e=>{
     if(e.target===box&&!box.open&&box.querySelector('#blind-snippet,#blind-text'))box.replaceChildren();
   },true);
 }
 if(typeof module!=='undefined')module.exports={inspect,sample,pasted,delta};
 return {page,act,clear};
})();
