'use strict';
const $=s=>document.querySelector(s), box=$('#popup'), main=$('#app'), E=Advisor.examples;
const esc=t=>String(t??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const B=(op,t,cl='',add='')=>`<button type="button" data-act="${esc(op)}" class="${cl}" ${add}>${t}</button>`;
const go=(url,t,cl='')=>`<a class="${cl}" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${t}</a>`;
const cloudHost=document.querySelector('meta[name="youju-cloud"]')?.content==='1',hosted=cloudHost||/^(localhost|127\.0\.0\.1)$/.test(location.hostname);
let view=({home:'home',desk:'desk',study:'study',proof:'proof',letters:'letters',library:'library',ask:'home',blind:'blind',learn:'learn',about:'about',tools:'tools'})[new URLSearchParams(location.search).get('view')]||'home',task=null,model=null,draft='',pending=[],editing='',undo=[],trail=[],change='',busy=false,timer;
function tip(t){const n=$('#toast');n.hidden=false;n.textContent=t;clearTimeout(timer);timer=setTimeout(()=>n.hidden=true,3800)}
function modal(title,html){box.innerHTML=`<div class="dialogtitle"><h2 id="ptitle">${esc(title)}</h2>${B('dismiss',icon('close',22),'round','aria-label="关闭"')}</div>${html}`;if(!box.open)box.showModal();box.scrollTop=0}
function saveText(name,data,type='text/plain;charset=utf-8'){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500)}
function start(q,files,guide='',demo=false){
 task={q,files,guide,demo,answers:{},checked:{},mode:'ask',id:Date.now()};pending=[];draft='';editing='';change='';undo=[];trail=[];
 view='task';render();window.scrollTo(0,0)
}
function actionId(x){return [x.title,x.detail].join('|')}
function snapshot(){undo.push({...task,files:task.files.slice(),checked:{...task.checked},answers:{...task.answers}});if(undo.length>12)undo.shift()}
function update(mut,why){
 const old=model;snapshot();mut();editing='';model=Advisor.analyze(task);
 const prev=new Set(old.actions.map(actionId)),now=new Set(model.actions.map(actionId));
 for(const k of Object.keys(task.checked))if(!now.has(k))delete task.checked[k];
 const add=[...now].filter(k=>!prev.has(k)),gone=[...prev].filter(k=>!now.has(k));
 change=why+' · '+old.progress+'% → '+model.progress+'%'+(add.length||gone.length?` · 新增 ${add.length} 项，移除 ${gone.length} 项`:'');
 trail.unshift({msg:change,add,gone});render();
}
function answer(key,v){
 if(!v?.trim())return tip('请选择一个答案，或写下自己的情况。');
 const label=model.fields.find(f=>f.key===key)?.label||'信息';
 update(()=>{task.answers[key]=v.trim().slice(0,380)},'已更新'+label);
 if(!model.fields.find(f=>f.key===key)?.ok&&v!=='跳过')tip('这条回答仍需核实，可点对应条件补充。');else if(!model.todo.length)tip('已问完，随时可修改答案或查看结果。');
}
function render(){
 if(document.body.dataset.page!==view)$('#toast').hidden=true;
 box.close();const working=view==='task',home=view==='home',lib=view==='library';
 if(working)model=Advisor.analyze(task);
 const navs=[['home','校园问答'],['study','学习中心'],['tools','材料工具'],['library','经验库'],['learn','经验验证室']];
 const section=working||['chat','proof'].includes(view)?'home':['desk','blind','letters'].includes(view)?'tools':view==='learn'?'learn':view;
 document.title='有据 · '+(working?model.title:({letters:'申请书检查',proof:'查证',desk:'回执比对',blind:'匿名检查',learn:'经验验证室'})[view]||navs.find(x=>x[0]===section)?.[1]||'作品说明');
 const nav=navs.map(([k,l])=>B(k,l,section===k?'active':'',section===k?'aria-current="page"':'')).join('');
 $('header').innerHTML=`<div class="head">${B('home',mark+'有据','brand')}<nav>${nav}</nav><div class="headright">${B('about','作品说明',view==='about'?'active':'')}${B('history',icon('layer',18),'round','aria-label="我的事项" title="我的事项"')}${B('privacy',icon('lock',16),'round','aria-label="问答与隐私" title="问答与隐私"')}</div></div>`;
 const page=view==='study'?Study.page():view==='letters'?Letters.page():view==='proof'?Studio.proofPage():view==='desk'?Desk.page():view==='blind'?Blind.page():view==='learn'?Lessons.page():view==='about'?Studio.about()+Lessons.about():view==='chat'?Cloud.page():home?Studio.home():lib?library():view==='tools'?toolsPage():workPage();
 main.innerHTML=(home?'':Studio.bar())+page;
 $('footer').innerHTML=`<div>${icon('lock',14)} 检查材料只在本机进行，云端问答单独开启</div>${B('privacy','使用范围与隐私 '+icon('info',15),'muted')}`;
 document.body.dataset.page=view; Studio.remember();
}
function fileChips(files,origin){
 return files.map((f,i)=>`<span class="chip ${f.error?'error':''}">${B('file:'+origin+':'+i,icon('file',15)+esc(f.name)+(f.error?' · 读取异常':''),'file')}${B('remove:'+origin+':'+i,icon('close',16),'x','aria-label="移除材料"')}</span>`).join('')
}
function library(){
 const leads={
 cc:'校级与学部截止不同。我们先核对报名渠道，再看一条容易漏掉的创业组要求。',
 csu:'一篇学生经验帖提到了 2.5 分。把它与连续两届细则对照，看看哪些话还能照做。',
 shmtu:'从 2011 年简章查到 2027 年章程。跨考与单独交件，例外范围并不相同。',
 neuq:'同一天发布的两份通知，截止时间一样，提交清单却不同。先核能否兼评。',
 whu:'目录类别、团队排名和等贡献说明，都会改变同一张奖状的试算结果。',
 net:'对比免费额度、超额单价与月封顶。改变账号和用量，试算每档费用。'
 };
 return `<section class="v2-page v2-library">
 <div class="v2-head"><div class="v2-headtxt"><div class="v2-kicker"><i></i><span>有据 · 往届经验库</span></div><h1>往届的经验，还能照做吗？</h1><p>先看当时的说法，再对照这一次的文件。每份案例都能改条件、查出处。</p></div></div>
 <div class="v2-libfilter">${B('learn','复试材料寄达 '+icon('next',14),'secondary')}${B('lesson:nbu','竞赛补充通知 '+icon('next',14),'secondary')}${B('letters','入党、入团申请书格式检查')}</div>
 <div class="library v2-libgrid">${Object.entries(E).map(([id,[title,q,school,year]],idx)=>B('example:'+id,`<div class="v2-libmeta"><span class="v2-num">案例 0${idx+1}</span><small>${esc(school)} · ${esc(year)}</small>${icon('open',15)}</div><h2>${q}</h2><p>${leads[id]}</p><strong>${title}　进入案例 ${icon('next',16)}</strong>`,'libitem v2-libcard '+id)).join('')}</div>
 <section class="origin v2-origin"><h2>哪些经验值得信？</h2><p>经验用来发现问题，具体判断回到当年的校方文件。${go('https://xgb.jxnhu.edu.cn/info/1127/5479.htm','嘉兴南湖学院讲座报道')}记录了张雪峰对照院校资料与招生简章的做法。这里把这种方法用在升学案例中，结论由我们独立核对。</p><p>${go('https://diicsu.site/d/47-gei-xue-di-xue-mei-de-yi-dian-jian-yi','邓迪国际学院学生经验帖 · 第 6 节')}里，作者自己也提醒各届规定可能不同。经验只作线索，不代替正式通知。</p></section></section>`
}
const checkPath='check/index.html';
function toolsPage(){
 const items=[['sj','竞赛成果计分与退回重交','上海交大机动学院 · 2026 秋本科综评'],['cc','两份报名回执比对','华中师范大学 · 2026 创新大赛'],['dual','参赛信息一致性检查','中南民族大学 · 2026 创新大赛'],['mz','获奖登记预检','中南民族大学 · 2026 省部级及以上竞赛'],['yn','分阶段登记','云南大学 · 2026 年 6 月通知']];
 return `<section class="v2-page v2-tools">
 <div class="v2-head"><div class="v2-headtxt"><div class="v2-kicker"><i></i><span>材料工具 · 本机处理</span></div><h1>拿着材料，逐项核对</h1><p>文件在本机读取，修改后可以再查一遍。适用学校、年份和事项一致时，可选用下方对应模板。</p></div><div class="v2-headside"><span class="v2-localpill">${icon('lock',14)} 文件留在本机</span></div></div>
 <div class="v2-sechead"><h2>常用核对工具</h2><span>粘贴文字或导入文件即可使用</span></div>
 ${Studio.tools()}
 <div class="v2-sechead"><h2>按学校模板核验</h2><span>其他学校可回「校园问答」导入通知</span></div>
 <div class="v2-checkgrid">${items.map(([id,title,sub],i)=>go(checkPath+'?school='+id,`<div class="v2-cktop"><span>模板 0${i+1}</span>${icon('open',14)}</div><b>${title}</b><small>${sub}</small>`)).join('')}${go(checkPath+'?demo=1',`<div class="v2-cktop"><span>互动演示</span>${icon('spark',14)}</div><b>体验一次退回重交</b><small>虚构材料 · 看一封回函如何改变建议</small>`)}</div>
 <p class="caption">在独立窗口打开。核验结果不会回传你的办理记录。</p></section>`
}
function questionCard(){
 const m=model, field=m.fields.find(z=>z.key===editing)||m.todo[0];
 const edit=!!editing;
 const opts=field?.options||[];
 return `<div class="panel qa"><div class="row spread"><div class="qa-title">${icon('spark',19)} ${edit?'修改条件':field?'先确认一件事':'本轮追问已结束'}</div>${undo.length?B('undo',icon('undo',16)+'撤销','muted'):''}</div>
 ${field?`<h2>${esc(field.ask)}</h2><p>${esc(field.why)}</p>
 <form id="answer" data-key="${esc(field.key)}">
 ${opts.slice(0,3).map((o,i)=>B('option:'+field.key+':'+i,`<span>${'ABC'[i]}</span>${esc(o)}${icon(field.value===o?'check':'arrow',16)}`,'option '+(field.value===o?'selected':''))).join('')}
 <div class="custom"><label for="custom">D</label><input id="custom" type="text" maxlength="380" placeholder="${esc(field.hint||'其他情况，自己填写…')}" value="${esc(task.answers[field.key]&&!opts.includes(task.answers[field.key])?task.answers[field.key]:'')}"><button class="send" aria-label="提交自填答案">${icon('up')}</button></div></form>
 <div class="flow">${B('result','直接看结果 '+icon('next',17),m.progress>=80?'primary':'secondary')}${edit?B('cancel','取消修改','text'):B('skip:'+field.key,'这题先跳过','muted')}</div>`:
 `<h2>${m.count===m.fields.length?'关键信息已明确':'先看看目前能确定的部分'}</h2><p>${m.count===m.fields.length?'仍需核对材料、原文及实际提交状态。':'没有回答或暂时无法判断的条件会保留为待核。'}</p><div class="flow">${B('result','查看办理结果 '+icon('next',17),'primary')}${m.count<m.fields.length?B('review','再核对一次','text'):''}</div>`}
 </div>`
}
function contextCard(){
 const m=model;
 return `<section class="panel facts">
 ${B('explain',`<div class="dial" style="--p:${m.progress}%"><span>${m.progress}<small>%</small></span></div><div><b>关键信息确认度 ${icon('info',15)}</b><p>已明确 ${m.count} / ${m.fields.length} 项</p></div>`,'ratio')}
 <div class="factlist">${m.fields.map(f=>B('edit:'+f.key,`<i class="${f.ok?'ok':''}">${f.ok?icon('check',13):'?'}</i><span>${esc(f.label)}</span><b>${esc(f.ok?f.value:(task.answers[f.key]&&task.answers[f.key]!=='跳过'?'待核 · '+task.answers[f.key]:'待确认'))}</b>${icon('edit',14)}`,'fact')).join('')}</div>
 ${m.progress>=80&&m.progress<100?'<p class="encourage">现在可以先看结果，剩余条件仍会标出。</p>':''}
 </section>`;
}
function materials(){
 return `<section class="panel materials"><div class="row spread"><h3>我的材料 <small>${task.files.length}</small></h3>${B('append',icon('plus',16)+'补充材料','text')}</div>
 ${task.files.length?`<div class="chips">${fileChips(task.files,'t')}</div>`:'<p>随时补入新通知、表格或回执，保留之前的判断。</p>'}
 ${B('original',icon('file',16)+'查看问题和原文','muted')}
 ${task.files.length&&(/7301|上海交大|上海交通大学|桥洞听雨|退回重交|河湾微站/.test(task.q+task.files.flatMap(f=>f.pages).join('')))?B('transfer','带入上海交大竞赛核验 '+icon('next',14),'text transfer'):''}
 </section>`
}
function sources(){
 return `<div class="panel sources"><h3>判断依据 <small>${model.sources.length}</small></h3>${model.sources.map((r,i)=>B('source:'+i,`<span>${i+1}</span><div>${esc(r.title)}<small>${esc(r.where)}</small></div>${icon('arrow',14)}`,'src')).join('')||'<p>暂时没有可引用的条文。补入当期通知后再判断。</p>'}</div>`;
}

function output(){
 const m=model, wait=m.fields.filter(f=>!f.ok),alerts=m.actions.filter(x=>x.level==='warn');
 const done=m.actions.filter(x=>x.level==='todo'&&task.checked[actionId(x)]).length;
 const count=m.actions.filter(x=>x.level==='todo').length;
 return `<section class="panel output"><div class="row spread"><h2>我的行动单</h2>${B('continue','继续核对 '+icon('next',16),'text')}</div>
 <p>${wait.length?'仍需确认 '+esc(wait.map(f=>f.label).join('、'))+'。以下仅按已知条件整理。':'条件已填写。请逐项核实原件与办理记录。'}</p>
 ${alerts.length?`<div class="bar alert">${icon('info')} ${alerts.length} 项需特别核查，暂不能认定已办妥</div>`:''}
 ${m.table?.length?`<table><thead><tr><th>可选套餐</th><th>预计月费</th></tr></thead><tbody>${m.table.map(r=>`<tr><td>${esc(r.name)}</td><td>${r.cost.toFixed(2)} 元</td></tr>`).join('')}</tbody></table>`:''}
 ${count?`<div class="todohead">已手动核对 ${done} / ${count} 项 · 勾选仅为个人记录</div>`:''}
 ${m.actions.map((x,i)=>{
 const src=m.sources.findIndex(r=>String(r.id)===String(x.ref)),checked=task.checked[actionId(x)];
 return `<div class="action ${x.level} ${checked?'checked':''}">${x.level==='todo'?B('check:'+i,checked?icon('check',15):'','checkbtn',`aria-label="核对 ${esc(x.title)}" aria-pressed="${!!checked}"`):icon(x.level==='done'?'check':'info',19)}
 <div><b>${esc(x.title)}</b><p>${esc(x.detail)}</p>${src<0?'':B('source:'+src,`依据 ${src+1} · ${esc(m.sources[src].title)} ${icon('arrow',13)}`,'ref')}</div></div>`}).join('')}
 <div class="row exports">${B('export',icon('save',17)+'下载行动单','primary')}${B('copy',icon('copy',16)+'复制结果','secondary')}</div></section>
 <section class="panel message"><h3>可以这样问老师</h3><p>${esc(m.message)}</p>${B('message',icon('copy',15)+'复制询问内容','text')}</section>`;
}
function workPage(){
 const m=model,out=task.mode==='result',suggest=m.suggested&&!task.guide;
 return `<div class="v2w v2w-task"><div class="v2-head"><div class="v2-headtxt"><div class="v2-kicker"><i></i><span>本机核验 · 条件与行动单</span></div>
 <h1>${esc(m.title)}</h1><div class="scope">${task.demo?'<span>案例回放</span>':task.guide?'<span>指定版本</span>':''}${esc(m.scope)}</div></div><div class="v2-headside">${B('snapshot',icon('save',16)+'保存进度')}${B('new',icon('plus',16)+'新事项','secondary')}</div></div>
 <div class="workspace"><div class="primarycol">
 <div class="myq">${B('original',esc(task.q||'按我的材料整理'),'')}${B('editq',icon('edit',16),'round','aria-label="修改问题"')}</div>
 ${suggest?`<div class="suggest">可能适用${esc(E[suggest][2])}的${esc(E[suggest][3])}。${B('guide:'+suggest,'核对适用范围 '+icon('arrow',15),'text')}</div>`:''}
 ${task.guide?B('generic','不符合我的情况，改用通用梳理','text'):''}
 ${change?B('changes',esc(change)+' '+icon('arrow',14),'changes'):''}
 ${out?output():questionCard()}
 ${!out?`<div class="pre"><h3>已读到的线索</h3><p>${m.x.dates.length} 个时间　${m.x.materials.length} 项材料　${m.x.statuses.length} 条状态</p>${m.x.alerts.length?`<p class="caution">${esc(m.x.alerts[0].value)}</p>`:''}${B('original','查看原文 '+icon('arrow',14),'text')}</div>`:''}
 </div><aside>${contextCard()}${materials()}${out?sources():''}${task.guide==='cc'?go(checkPath+'?school=cc','打开双平台回执比对 '+icon('open',16),'secondary deep'):''}${out&&undo.length?B('undo',icon('undo',16)+'撤销上一步','muted'):''}</aside></div></div>`
}
function summary(){
 const m=model;
 return [m.title,task.demo?'历史示例 · 仅供回放':'本人自查',m.scope,'关键信息已明确 '+m.count+'/'+m.fields.length+' 项。仅表示信息进度。','',...m.fields.map(f=>f.label+'　'+(f.ok?f.value:'待核实')),'',...m.actions.map(x=>(x.level==='warn'?'[待核] ':x.level==='todo'?(task.checked[actionId(x)]?'[自行核对] ':'[ ] '):'')+x.title+'　'+x.detail+(x.ref?' [依据 '+(1+m.sources.findIndex(y=>String(y.id)===String(x.ref)))+']':'')) ,...(m.table||[]).map(r=>r.name+'　'+r.cost.toFixed(2)+' 元'),'','可向老师核实',m.message,'',...m.sources.map((r,i)=>[i+1,r.title,r.where,r.quote,r.url].filter(Boolean).join('　')),'','请对照本校最新通知及实际办理记录。'].join('\n')
}
async function copy(s){try{await navigator.clipboard.writeText(s);tip('已复制')}catch{modal('选中文字复制',`<textarea id="manual" rows="9" readonly>${esc(s)}</textarea>`);$('#manual').select()}}
function appendModal(){
 modal('补充材料',`<p>新内容会加到当前事项中。若与先前记录矛盾，请核对原文并修改相应答案。</p>
 <textarea aria-label="补充内容" placeholder="粘贴新通知、老师的回复或回执…" rows="6" id="more"></textarea><div class="flow">${B('upload',icon('attach')+'添加文件','secondary')}${B('note','追加文字 '+icon('next'),'primary')}</div>`)
}
function append(files){
 if(view==='study')return Study.attach(files);
 const before=view==='task'?task.files:pending, fresh=[];
 for(const f of files){
 if([...before,...fresh].some(k=>k.name===f.name&&k.pages.join('\n')===f.pages.join('\n')))continue;
 let name=f.name,n=1;
 while([...before,...fresh].some(k=>k.name===name))name=f.name+' ('+(++n)+')';
 fresh.push({...f,name});
 }
 if(!fresh.length)return tip('相同材料已经在这里了。');
 const all=[...before,...fresh];
 if(all.length>60||all.reduce((n,f)=>n+f.pages.join('').length,0)>800000)return tip('当前事项材料过多，请控制在 60 份、80 万字内。');
 if(view==='task'){update(()=>{task.files=all;task.checked={}},'追加 '+fresh.length+' 份，需重新核对');}
 else{pending=all;render()}
 if(fresh.some(f=>f.error))tip('有文件没读完整，点击材料名查看原因。')
}
async function upload(list){
 if(busy||!list.length)return;
 if(list.some(f=>/硅基流动API|[.]env$|API[ _-]?key/i.test(f.name)))return tip('请勿上传凭证文件。');
 if(view==='chat')return tip('请用下方输入框补充已隐去隐私的文字。');
 if(list.length>32||list.reduce((n,f)=>n+f.size,0)>24*1024*1024)return tip('每批最多 32 份、合计 24 MB。');
 const textOnly=list.every(f=>/\.(?:csv|txt|md|json)$/i.test(f.name));
 if(!hosted&&!textOnly)return modal('需要本机识别服务','<p>双击体验包中的「启动有据.command」再导入 ZIP、Word、Excel、PDF 或图片。当前可直接粘贴文本。</p>');
 busy=true;modal('正在本机读取','<p>正在读取材料。首次启动文字识别需要稍等。关闭窗口可取消加入。</p><progress></progress>');
 const wait=box.querySelector('progress');
 try{
 let files;
 if(!hosted)files=await Promise.all(list.map(async f=>({name:f.name,pages:[await f.text()]})));
 else{
 const body=new FormData();list.forEach(f=>body.append('files',f));
 const res=await fetch('/api/scan',{method:'POST',headers:{'X-Youju':'local'},body});
 const d=await res.json();if(!res.ok||!d.files)throw Error(d.error||'本机识别服务没有返回文件。');files=d.files
 }
 if(wait.isConnected&&box.open){box.close();append(files)}
 }catch(e){if(wait.isConnected&&box.open)modal('没有读完材料',`<p>${esc(e.message)}。原有记录未替换，可以改为粘贴文字。</p>`)}
 finally{busy=false;$('#pick').value=''}
}
function saveSession(){
 modal('保存办理进度',`<p>下载一份仅供自己留存的 JSON 文件，包括问题、答复、勾选和材料中的文字。请妥善保管，不要发给他人。稍后可从「我的事项」继续。</p><div class="flow">${B('download','下载进度文件','primary')}${B('dismiss','取消','muted')}</div>`)
}
function restore(raw){
 const t=JSON.parse(raw);
 const isMap=v=>v&&typeof v==='object'&&!Array.isArray(v);
 if(t.version!=='youju2'||typeof t.q!=='string'||t.q.length>26000||!Array.isArray(t.files)||t.files.length>60||
 !t.files.every(f=>typeof f?.name==='string'&&Array.isArray(f.pages)&&f.pages.every(p=>typeof p==='string')&&(!f.error||typeof f.error==='string'))||
 !isMap(t.answers)||!isMap(t.checked)||!Object.values(t.answers).every(x=>typeof x==='string'&&x.length<=380)||
 !Object.values(t.checked).every(x=>typeof x==='boolean')||typeof t.guide!=='string'||t.guide&&!Object.hasOwn(E,t.guide))throw Error();
 const next={q:t.q,files:t.files,guide:t.guide,answers:t.answers,checked:t.checked,demo:!!t.demo,mode:t.mode==='result'?'result':'ask'};
 Advisor.analyze(next);task=next;view='task';undo=[];trail=[];change='';editing='';render();tip('已在本机恢复进度')
}
function replace(fn){
 if(!task)return fn();
 resumeAction=fn;modal('要切换事项吗？',`<p>当前事项仅保留在本页，继续会替换现有进度。可先下载保存。</p><div class="flow">${B('snapshot','先保存进度','secondary')}${B('replace','切换事项','primary')}</div>`)
}
let resumeAction=null;
function viewFile(f){
 modal(f.name,`${f.error?'<p>'+esc(f.error)+'</p>':''}${f.pages.map((p,i)=>`<h3>第 ${i+1} 页</h3><pre>${esc(p)}</pre>`).join('')}`)
}
function showSource(i){const r=model.sources[i];modal('依据 '+(i+1),`<h3>${esc(r.title)}</h3><p>${esc(r.where)}</p><blockquote>${esc(r.quote)}</blockquote>${r.url?go(r.url,'查看官方或公开来源 '+icon('open',16),'secondary'):B('sourcefile:'+i,'查看完整原文','secondary')}`)}
const sampleText='青溪学院关于 2026 年冬季创新项目报名的通知（虚构）\n学生须于 2026 年 12 月 22 日 17:00 前将报名表、项目计划书提交至教务系统。\n跨校组队的团队另须将盖章纸质申请表交至学院办公室。\n各学院于 12 月 24 日 12:00 前汇总上报。';

const acts=async(cmd)=>{
 const [k,v,j]=cmd.split(':'),idx=Number(v);
 if(Studio.dispatch(k,v,j))return;
 if(k==='receipt')return Desk.act(v,j);
 if(k==='lesson')return Lessons.act(v,j);
 if(k==='blind'&&v)return Blind.act(v,j);
 if(k==='cloud')return Cloud.act(v,j);
 if(['home','library','tools','resume','desk','blind','learn','about'].includes(k)){
 view=k==='resume'?'task':k;render();window.scrollTo(0,0);return
 }
 const setResult=()=>{task.mode='result';editing='';render();window.scrollTo(0,0)};
 switch(k){
 case 'dismiss':box.close();break;
 case 'example':replace(()=>start(E[v][4],[],v,true));break;
 case 'demo':replace(()=>start('报名后还需要给学院交东西吗？',[{name:'青溪学院通知.txt',pages:[sampleText]}],'',true));break;
 case 'start':if(Studio.submit())return; if(Cloud.enabled())return Cloud.begin();
 if(!draft.trim()&&!pending.length)return $('#question').focus(),tip('写下一句话，或先添加一份材料。');
 replace(()=>start(draft.trim(),pending));break;
 case 'new':Studio.fresh();view='home';draft='';pending=[];render();window.scrollTo(0,0);$('#question').focus();break;
 case 'replace':{const fn=resumeAction;resumeAction=null;fn?.();break}
 case 'upload':$('#pick').value='';$('#pick').click();break;
 case 'append':appendModal();break;
 case 'note':if($('#more').value.trim())append([{name:'补充材料'+(task.files.length+1)+'.txt',pages:[$('#more').value.trim()]}]);else $('#more').focus();break;
 case 'file':viewFile((v==='p'?pending:task.files)[+j]);break;
 case 'remove':if(v==='p'){pending.splice(+j,1);render()}else update(()=>{task.files.splice(+j,1);task.checked={}},'已移除一份材料');break;
 case 'guide':modal('确认后再套用规则',`<h3>${esc(E[v][2])} · ${esc(E[v][3])}</h3><p>${esc(E[v][0])}有专门的核对步骤。仅在学校、院系、年份及事项相符时使用。切换后会以原问题和材料重新追问，可撤销。</p><div class="flow">${B('apply:'+v,'符合，按该版本核对','primary')}${B('dismiss','不适用','muted')}</div>`);break;
 case 'generic':case 'apply':update(()=>{task.guide=v||'';task.answers={};task.checked={};task.mode='ask'},'重新匹配适用条件');break;
 case 'option':answer(v,model.fields.find(f=>f.key===v).options[+j]);break;
 case 'skip':answer(v,'跳过');break;
 case 'result':{
 const custom=$('#custom');
 if(custom&&custom.value.trim()&&custom.value.trim()!==task.answers[$('#answer').dataset.key]){
  answer($('#answer').dataset.key,custom.value);
 }
 setResult();break}
 case 'review':case 'continue':task.mode='ask';editing=(model.todo[0]||model.fields.find(f=>!f.ok)||model.fields[0])?.key||'';render();window.scrollTo(0,0);break;
 case 'edit':task.mode='ask';editing=v;render();window.scrollTo(0,0);break;
 case 'editq':modal('修改求助内容',`<textarea id="qedit" maxlength="26000" rows="6">${esc(task.q)}</textarea><p>会重新识别事项并清空之前的答复，材料保留，可撤销。</p>${B('setq','按新问题核对','primary')}`);break;
 case 'setq':{const q=$('#qedit').value.trim();if(!q&&!task.files.length)return tip('写下你的问题。');update(()=>{task.q=q;task.answers={};task.checked={};task.guide='';task.mode='ask'},'修改问题');break}
 case 'cancel':editing='';render();break;
 case 'undo':if(!undo.length)return;task=undo.pop();trail.shift();change=trail[0]?.msg||'';editing='';render();tip('已恢复上一步');break;
 case 'changes':modal('这次改动了什么？',trail.map(t=>`<h3>${esc(t.msg)}</h3>${t.add.map(i=>`<p>＋ ${esc(i.split('|')[0])}</p>`).join('')}${t.gone.map(i=>`<p>－ ${esc(i.split('|')[0])}</p>`).join('')}`).join(''));break;
 case 'check':{const id=actionId(model.actions[idx]);task.checked[id]=!task.checked[id];const y=scrollY;render();window.scrollTo(0,y);break}
 case 'explain':modal('这个数字怎么算？',`<h2>${model.count} 项已确认 ÷ ${model.fields.length} 项适用条件 ≈ ${model.progress}%</h2><p>只计算当前明确的关键信息，每项同等计入，取整后展示。更改答案可能增加新的条件。跳过、无法识别或明确不确定的答复不计入分子。你可以随时看结果。</p><p>它表示已掌握的条件比例，无法代表答案正确率、录取概率、审批进度或材料真实性。</p>${model.fields.map(f=>`<div class="deco"><b>${esc(f.label)} · ${f.ok?'已明确':'待核'}</b><p>${esc(f.why)}</p><small>${esc(Object.hasOwn(task.answers,f.key)?'你的回答 · '+task.answers[f.key]:f.ok?'从问题或材料识别 · '+f.value:'未找到明确回答')}</small>${B('edit:'+f.key,'修改','text')}</div>`).join('')}`);break;
 case 'original':modal('问题和原文',`<blockquote>${esc(task.q||'仅提供了材料')}</blockquote>${task.files.map((f,i)=>B('file:t:'+i,icon('file')+esc(f.name)+' '+icon('open',14),'fileline')).join('')}<div class="flow">${B('editq','修改问题','secondary')}${B('append','补充材料','primary')}</div>`);break;
 case 'source':showSource(idx);break;
 case 'sourcefile':{const f=task.files.find(f=>f.name===model.sources[idx].title);viewFile(f||{name:'提问.txt',pages:[task.q]});break}
 case 'snapshot':saveSession();break;
 case 'download':saveText('有据-办理进度.json',JSON.stringify({...task,version:'youju2'}),'application/json');box.close();break;
 case 'restore':$('#restore').click();break;
 case 'history':modal('我的事项',`${Study.resume(true)}<p>回执和匿名检查的材料只保留在当前标签页。回到对应页面可以继续，刷新会清空。</p><div class="flow">${B('desk','回执比对','text')}${B('blind','匿名检查','text')}${B('forget','清除两项检查记录','muted')}</div>${Cloud.record()}${task?`<div class="deco"><b>${esc(task.q||'按材料整理')}</b><div class="flow">${B('resume','继续办理','primary')}${B('snapshot','保存进度','text')}${B('clear','清除','muted')}</div></div>`:'<p>本页暂时没有进行中的事项。</p>'}<p>本机不自动保存。关闭页面前下载进度文件，下次可以继续。</p>${B('restore','打开进度文件','secondary')}`);break;
 case 'forget':modal('清除本页的核验材料？','<p>清除回执和匿名检查的材料与复查记录，不影响问答和已下载的文件。</p>'+B('forgot','清除记录','primary'));break;
 case 'forgot':Desk.clear();Blind.clear();box.close();render();tip('核验材料已清除');break;
 case 'clear':modal('清除当前事项？','<p>清除本页的答复、材料文字及撤销记录，已下载的文件不受影响。</p>'+B('cleared','确认清除','primary'));break;
 case 'cleared':task=null;model=null;pending=[];draft='';undo=[];trail=[];change='';editing='';resumeAction=null;view='home';render();box.replaceChildren();$('#pick').value='';$('#restore').value='';break;
 case 'message':copy(model.message);break;
 case 'copy':copy(summary());break;
 case 'export':saveText('有据-行动单.txt',summary());break;
 case 'transfer':try{sessionStorage.setItem('youju-transfer',JSON.stringify(task.files));location.href=checkPath+'?school=sj&transfer=1'}catch{tip('当前浏览器无法传递这么多文字。请在核验工具里直接导入。')}break;
 case 'privacy':modal('使用范围与隐私',`<h3>体验期免费</h3><p>在开发者提供的体验环境中，模型调用费用由开发者承担。无需填写密钥。独立下载包不含账户授权。使用自己的云服务时，按服务商规则从你自己的账户扣费。</p><h3>只在本机核验</h3><p>回执、匿名检查和练习不会调用云端模型。文档和图片在本机识别，文字可能有误，请对照原件。保存或下载的文件由你保管。外部原文链接会打开对应网站。</p><h3>云端问答</h3><p>智能问答会把问题、相关上下文和确认分享的文字发给已配置的硅基流动或百炼。联网查证仅在你确认后发送搜索词，公开搜索会连接 360 搜索、必应与候选网站。云搜索失败后，需手动改选公开搜索。请先删除个人信息。只查校网模式会连接公开网站，不会调用模型。无法读取需登录的内容，无法替你提交申请。</p>${B('dismiss','知道了','primary')}`);break;
 }
};
document.addEventListener('click',e=>{const el=e.target.closest('[data-act]');if(el){Studio.before(el.dataset.act);acts(el.dataset.act)}});
document.addEventListener('input',e=>{if(e.target.id==='question')draft=e.target.value});
document.addEventListener('submit',e=>{e.preventDefault();if(e.target.id==='cloudForm')return Cloud.act('send');if(e.target.id==='answer')answer(e.target.dataset.key,$('#custom').value)});
document.addEventListener('keydown',e=>{if((e.metaKey||e.ctrlKey)&&e.key==='Enter'&&e.target.id==='question')acts('start')});
$('#pick').onchange=e=>upload([...e.target.files]);
$('#restore').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{if(f.size>8*1024*1024)throw Error();const s=await f.text();replace(()=>{try{restore(s)}catch{tip('进度文件无法识别，原事项保留。')}})}catch{tip('文件过大或无法读取。')}};
document.addEventListener('dragover',e=>{if(!e.dataTransfer.types.includes('Files'))return;e.preventDefault();if(!box.open&&['home','task','study'].includes(view))$('#drop').hidden=false});
document.addEventListener('dragleave',e=>{if(!e.relatedTarget)$('#drop').hidden=true});
document.addEventListener('drop',e=>{e.preventDefault();if(!['home','task','study'].includes(view))return;$('#drop').hidden=true;if(!box.open&&['home','task','study'].includes(view))upload([...e.dataTransfer.files])});
Studio.init();
render();
Cloud.init();
