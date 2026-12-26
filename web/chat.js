'use strict';
// Model requests are stateless. Only the current tab keeps the editable conversation.
const Cloud=(()=>{
 let state=null, versions=[], current=null, config={models:[],search:'school'}, selected='', ready=false;
 const local='local', school='school', smart='smart', byok='byok';
 const byokHost = document.querySelector('meta[name="youju-byok"]')?.content === '1';
 const modeName=m=>m===byok?'自带 Key 问答':m===school?'只查校网':m===local?'本机核验':'智能问答';
 const on=()=>byokHost?selected===byok:(selected!==local && hosted);
 const action=(name,label,cl='text',extra='')=>B('cloud:'+name,label,cl,extra);
 const modes=()=>byokHost?[byok,local]:(hosted?[...(config.models.length?[smart]:[]),school,local]:[local]);
 const configSelect=value=>`<select id="which" aria-label="处理方式">${modes().map(m=>`<option value="${m}" ${m===value?'selected':''}>${modeName(m)}</option>`).join('')}</select>`;
 function controls(){return `<div class="chooser" id="chooser">${ready?configSelect(selected):'正在连接…'}</div>${byokHost&&window.Byok?Byok.controlsExtra(selected):''}${B('start',label(),'primary',ready?'':'disabled')}`}
 const label=()=> (byokHost&&selected===byok?'问我的模型':selected===school?'查校网':'问有据')+' '+icon('next',17);
 function notice(){if(byokHost)return selected===byok&&window.Byok?Byok.noticeText():'材料只在本机读取，不会发送到任何服务器。';return !ready?'正在连接…':!on()?'材料只在本机读取，不会发送到云端。':selected===school?'只查公开校站，不调用模型，不读取附件。':(config.personal?'用自己的云账户计费。':'体验期免费。')+'问题和相关上下文发至'+(config.models[0]==='qwen3.8-flash'?'百炼':'硅基流动')+'，附件文字另行确认。'}
 async function init(){
   if(byokHost){ready=true;selected=modes().includes(selected)?selected:byok;render();return}
   if(hosted)try{
     const r=await fetch('/api/status',{cache:'no-store'});
     if(r.ok){const j=await r.json(); if(Array.isArray(j.models))config=j}
   }catch{}
   ready=true;selected=modes().includes(smart)?smart:local;
   if($('#chooser')){$('#chooser').innerHTML=configSelect(selected);refresh()}
 }
 function refresh(){const btn=$('[data-act=start]'); if(btn){btn.innerHTML=label();btn.disabled=false;if($('#handling'))$('#handling').textContent=notice()}}
 document.addEventListener('change',e=>{if(e.target.id==='which'){selected=e.target.value;refresh()}});
 document.addEventListener('DOMContentLoaded',()=>$('#popup').addEventListener('close',()=>{
    if(view==='chat'&&!state?.busy&&$('.waiting progress')&&!box.open)draw()
 }));
 const resume=()=>state&&view!=='chat'?action('back','继续对话','resume'):'';
 const record=()=>state?`<div class="deco"><b>${sensitive()?'个人对话':esc(state.q)}</b><div class="flow">${action('back','继续对话','primary')}${action('clear','清除问答','muted')}</div></div>`:'';
 function draw(){if(view==='chat'){render();window.scrollTo(0,0)}}
 function begin(){
    if(!ready)return tip('请等待服务就绪。');
    if(!draft.trim()&&!pending.length)return $('#question').focus(),tip('先说说你想了解什么。');
    if(selected===school){if(!draft.trim())return tip('请输入学校和你要找的资料。');return launch('')}
    if(byokHost&&selected===byok&&(!window.Byok||!Byok.isConfigured())){
       if(window.Byok)Byok.openSettings('先填入你的 API Key、接口地址和模型名，点「测试连接」确认可用后再保存。');return
    }
    if(pending.length){
       const all=pending.flatMap(f=>f.pages).join('\n\n');
       modal('哪些文字可以发给模型？',`<p>请先删除姓名、学号等隐私。只把下方文字和你的问题发给${byokHost&&selected===byok?'你自己配置的模型接口（不经过我们的服务器）':'云端问答服务'}。文件原件留在本机。${all.length>18000?'材料较长，目前只显示前 18000 字，请选取有关段落。':''}</p><textarea rows="9" id="reviewText" maxlength="18000">${esc(all.slice(0,18000))}</textarea><div class="flow">${action('share','同意并发送文字','primary')}${draft.trim()?action('alone','只发问题'):''}${B('dismiss','取消','muted')}</div>`);return
    }
    launch('')
 }
 function launch(material){
   if(!draft.trim()&&!material)return tip('请输入一个问题。');
   if(state?.busy){state.busy=false;state.error='已停止等待。'} current?.abort(); current=null; versions=[];
   state={q:draft.trim()||'帮我读一下这份材料',material,history:[],model:selected,direct:false,result:null};
   draft='';pending=[];view='chat';ask()
 }
 async function ask(){
    current?.abort();
    const signal=new AbortController(), active=state;
    current=signal; active.error='';active.busy=true;draw();
    const limit=setTimeout(()=>signal.abort(),76000);
    try{
      const {q,history,model,material,direct,contextSchool,previousAnswer}=active;
      let value;
      if(byokHost&&model===byok&&window.Byok){
        value=await Byok.complete({q,history,material,share:!!material,direct,contextSchool,previousAnswer},signal.signal);
      }else{
        // The server chooses its default model. No model list or API key in the form.
        const body={q,history,material,share:!!material,direct,contextSchool,previousAnswer,
           model:model===school?school:'',search:config.search||'school'};
        const r=await fetch('/api/ai',{method:'POST',signal:signal.signal,headers:{'Content-Type':'application/json','X-Youju':'local'},body:JSON.stringify(body)});
        value=await r.json();
        if(!r.ok)throw new Error((value.error||'服务暂时不可用。').replace(/或切换模型/g,'或只查校网'));
      }
      if(signal===current)active.result=value
    }catch(e){
      if(signal===current)active.error=signal.signal.aborted?'这次等得有点久，稍后可以再试一次。':e instanceof TypeError?'本机服务已断开，请重新启动有据。':e.message
    }finally{
      clearTimeout(limit);
      if(signal===current){active.busy=false;current=null;if(state===active&&view==='chat'&&!box.open)draw()}
    }
 }
 // Route before sending: a new subject must not resend a previous document.
 // Unrecognised standalone questions start fresh, references keep their context.
 const subjects=[
   /复习|期末|题库|样题|试卷|复习课件/,/补考|缓考|重修/,/元旦晚会|晚会|联欢|迎新演出|音乐会|演唱会/,
   /校园网|宽带|流量|网费/,/宿舍|住宿|寝室/,/奖学金|国奖|助学金/,/推免|保研/,/考研|研究生|复试/,
   /竞赛|创新大赛|挑战杯|赛链|比赛|参赛/,/综测|综合测评/,/选课|课表/,/开学|校历|寒假|暑假/,
   /图书馆|借书|还书/,/食堂|饭卡|餐厅/,/转专业|转学/,/四级|六级|四六级/,/毕业论文|盲审/,
   /校车|公交|地铁/,/实习|就业|求职/,/学费|住宿费/,/运动会|校庆|讲座|社团/,/招生简章|录取分|招生计划/
 ];
 const personal=/失恋|心情|心里难受|焦虑|孤独|难过|睡不着|陪我聊|自杀|想死|不想活|伤害自己|自残/;
 const sensitive=()=>[state.q,...state.history.map(h=>h.answer)].some(t=>personal.test(t));
 const campusName=/(?:大学(?!生)|学院|学校|校区|北大|清华|武大|东秦|北师大|交大|浙大|复旦|中山大|中科大|南大|华科|华师|人大)/;
 function nextTurn(prev,text,explicit){
    if(!text||explicit||text==='跳过')return 'same';
    const before=[prev.q,...prev.history.map(h=>h.answer)].join('\n');
    if(/^(?:换个问题|换个话题|另外问|另一个问题|新问题|不聊这个)/.test(text))return 'new';
    if(personal.test(text))return personal.test(before)?'same':'new';
    const topic=subjects.find(p=>p.test(text));
    const correcting=/说错|写错|填错|更正|纠正|改为|改成|不对[，,]|不是.{0,28}是/.test(text);
    if(topic&&!topic.test(before)&&(!correcting||subjects.some(p=>p.test(before))))return 'new';
    if(correcting)return 'correct';
    if(prev.result?.ask&&!/[?？]|什么时候|怎么|在哪|帮我查/.test(text))return 'same';
    if(topic)return 'same';
    if(campusName.test(text)&&text.length<30&&/(?:大学|学院|校区|学校|北大|武大|清华|复旦)(?:的|那边)?(?:呢|吗)?[？?。]?$/.test(text))return 'correct';
    if(/这[份件项条个些]|刚才|上[一面个]|前面|第.{1,4}[点条项步个]|具体点|再说|继续|详细|为什么|它|该校|同样|也要/.test(text))return 'same';
    if(/^(那[么]?|还有|那它的|请问|那具体|那这个|那它)?(时间|地点|场地|地址|位置|在哪|哪里|哪儿|费用|价格|有多[少久]|日期|几点|怎么去|怎么报名|什么时候|链接|来源|原文|材料|条件|截止|哪天|要钱|联系方式|高数|英语|数学|语文|物理|计算机|数据结构|大[一二三四]|去年|今年|明年|20\d\d)/.test(text))return 'same';
    if(/帮我|我想问|怎么|在哪|如何|有没|什么|为啥|[?？]|呢$|吗$/.test(text)||(!prev.result?.ask&&text.length>=9))return 'new';
    return 'same'
 }
 function advance(value='',direct=false,question=''){
    if(!state||state.busy)return;
    const prev=state;
    versions.push(prev);
    const turn=nextTurn(prev,value,question);
    if(turn==='new'){
      const inherit=!campusName.test(value.replace(/(?:我们|我|咱们|咱|这个|该)学校/g,''))&&!personal.test(value)&&!personal.test(prev.q)
        &&(subjects.some(p=>p.test(value))||/校内|本校|学校里|我们学校/.test(value));
      state={q:value,material:'',history:[],contextSchool:inherit?prev.result?.school||'':'',
        model:prev.model,direct,result:null,switched:true};
    }else{
      const correction=turn==='correct'||question==='更正信息';
      const label=correction?'更正信息':question||prev.result?.ask||'继续提问';
      const history=value?[...prev.history,{question:label,answer:value}]:prev.history;
      const previousAnswer=correction?'':(prev.result?.answer||prev.previousAnswer||'').slice(0,3200);
      state={...prev,direct,history,previousAnswer,result:null};
    }
    ask()
 }
 function info(r){
   if(!r||!Array.isArray(r.fields)||!r.fields.length)return '';
   const n=r.fields.filter(f=>f.ok).length, total=r.fields.length;
   const ring=`<div class="dial" style="--p:${r.progress}%"><span>${r.progress}<small>%</small></span></div><div><b>关键信息确认度 ${icon('info',15)}</b><p>${total?'已明确 '+n+' / '+total+' 项':'还没有可核实的信息'}</p></div>`;
   return `<section class="panel facts">${action('basis',ring,'ratio')}<div class="factlist">${r.fields.map((f,i)=>action('field:'+i,`<i class="${f.ok?'ok':''}">${f.ok?icon('check',13):'?'}</i><span>${esc(f.label)}</span><b>${esc(f.value||'还不清楚')}</b>${icon('edit',13)}`,'fact')).join('')}</div><small class="factnote">点开查看依据。这个比例只表示信息完整度。</small></section>`
 }
 function input(follow){
    return `<div class="custom"><label for="custom">${follow?icon('edit',16):'D'}</label><input id="custom" maxlength="1200" aria-label="${follow?'补充或更正':'自填回答'}" placeholder="${follow?'继续问，或纠正刚才的信息…':'都不合适？直接写在这里…'}" autocomplete="off"><button class="send" aria-label="发送">${icon('up')}</button></div>`
 }
 function linked(t,r){
   return textBlock(t).replace(/\[(\d{1,4})\]/g,(_,n)=>{
     const item=r.sources[+n-1];
     return item?go(item.url,'['+n+']','cite'):''
   })
 }
 const textBlock=t=>esc(t).split(/\n+/).map(l=>l.trim()?`<p>${l.replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>')}</p>`:'').join('');
 function sources(r){
    if(!r.status&&!r.sources.length)return '';
    return `<section class="panel find"><h3>${icon('open',17)} 学校公开来源</h3><p>${esc(r.status)}</p>
     ${r.sources.map((s,i)=>`<a class="official" rel="noopener noreferrer" target="_blank" href="${esc(s.url)}"><div><small>[${i+1}]　${s.kind==='entry'?'学校入口':s.read?'正文摘录':'相关标题'}　·　${esc(new URL(s.url).hostname)}</small><b>${esc(s.title)}</b><p>${esc(s.snippet)}</p></div>${icon('arrow',17)}</a>`).join('')}
     ${r.keywords?`<small>查找范围　${esc(r.keywords)}</small>`:''}</section>`
 }
 function panel(r){
   const undo=versions.length?action('undo',icon('undo',16)+'撤销','muted'):'';
   if(state.busy)return `<section class="panel waiting" role="status"><div class="qa-title">${icon('spark')}${state.model===school?'正在查看学校公开页面':'正在读你的问题，必要时会查校网…'}</div><progress></progress>${action('stop','停止等待','muted')}</section>`;
   if(state.error)return `<section class="panel waiting" role="alert"><h2>这次没能拿到回答</h2><p>${esc(state.error)}</p><div class="flow">${action('retry','重试','primary')}${!byokHost&&state.model!==school?action('school','只查校网'):''}${!byokHost?action('local','本机核验（免模型）'):''}${byokHost?`<button type="button" class="text" data-act="byok:settings">检查服务设置</button>`:''}${undo}</div></section>`;
   const head=`<div class="row spread"><div class="qa-title">${icon('spark',19)} ${r.ask?'我想确认一下':'有据的回答'}</div>${undo}</div>`;
   if(r.ask)return `<section class="panel qa">${head}<h2>${esc(r.ask)}</h2><p>${esc(r.why)}</p>
     <form id="cloudForm">${r.options.map((o,i)=>action('pick:'+i,`<span>${'ABC'[i]}</span>${esc(o)}${icon('arrow',16)}`,'option')).join('')}${input(false)}</form>
     <div class="flow">${action('direct','直接看结果 '+icon('next',16),r.progress>=80?'primary':'secondary')}${action('skip','这题先跳过','muted')}</div></section>`;
   return `<section class="panel qa">${head}<div class="prose">${linked(r.answer,r)}</div>
     ${sensitive()?'':`<div class="flow">${action('copy',icon('copy',16)+'复制回答和来源')}${action('save',icon('save',16)+'下载','muted')}</div>`}
     <form id="cloudForm" class="further">${input(true)}</form></section>
     ${sources(r)}${r.message?`<section class="panel message"><h3>可以这样问老师</h3><p>${esc(r.message)}</p>${action('message',icon('copy',16)+'复制这句话')}</section>`:''}`;
 }
 function page(){
   const r=state.result;
   return `<div class="workhead v2w v2w-chat"><div class="v2-head"><div class="v2-headtxt"><div class="v2-kicker"><i></i><span>校园问答 · 对话与确认</span></div>
    <h1>${sensitive()?'我在听':esc(r?.title||'校园问答')}</h1><div class="scope chatScope">${r?.school?action('change',esc(r.school)+' '+icon('edit',14),'text'):''}${esc(r?.schoolNote||'')}<span class="mode-caption">${modeName(state.model)}</span>${r?.seconds?esc(r.seconds)+' 秒':''}</div></div><div class="v2-headside">${action('new',icon('plus',17)+'新问题','secondary')}</div></div>
    <div class="workspace conversation"><div class="primarycol">${state.switched?`<div class="newtopic">已切换话题${state.contextSchool?' · 沿用'+esc(state.contextSchool):''}，上个问题的材料不会带过来。</div>`:''}<div class="myq">${action('edit',esc(state.q),'')}${action('edit',icon('edit',17),'round','aria-label="修改问题"')}</div>
    ${state.history.length?`<details class="turns"><summary>本题对话 · ${state.history.length} 条　·　${esc(state.history.at(-1).answer.slice(0,40))}</summary>${state.history.map(t=>`<p>${esc(t.question)}</p><b>${esc(t.answer)}</b>`).join('')}</details>`:''}
    ${panel(r)}</div>${r&&!sensitive()?`<aside>${info(r)}${state.material?action('material',icon('file',16)+'查看已分享的摘录'):''}</aside>`:''}</div></div>`
 }
 function summaryText(){
    const r=state.result;
    return [state.q,...state.history.map(h=>h.question+' '+h.answer),r.answer,r.status,...r.sources.map((s,i)=>'['+(i+1)+'] '+s.title+' '+s.url),r.message,'来自有据 · '+modeName(state.model)].filter(Boolean).join('\n\n')
 }
 function reset(){
    current?.abort();current=null;state=null;versions=[];view='home';draft='';pending=[];render();window.scrollTo(0,0)
 }
 function act(v,i){
   if(v==='share')return $('#reviewText').value.trim()?launch($('#reviewText').value.trim()):tip('没有可分享的文字。');
   if(v==='alone')return launch('');
   if(!state)return;
   if(state.busy&&!['new','clear','stop','back'].includes(v))return;
   const r=state.result, val=$('#custom')?.value.trim()||'';
   switch(v){
    case 'new': case 'clear':reset();break;
    case 'back':view='chat';draw();break;
    case 'pick':{
      const choice=r.options[Number(i)];
      if(/我来填|我只记得简称|我自己填|输入学校|我直接说|只找一门课?$|^一门具体课程$|我说具体/.test(choice)){
        $('#custom').placeholder=/学校|简称/.test(choice)?'学校名称或简称…':'请输入课程名称…';$('#custom').focus();break
      }
      advance(choice,false,r.ask);break
    }
    case 'send':if(val)advance(val);else $('#custom')?.focus();break;
    case 'direct':advance(val,true);break;
    case 'skip':advance('跳过');break;
    case 'stop':current?.abort();current=null;state.busy=false;state.error='已停止等待。之前的内容还在。';draw();break;
    case 'undo':if(versions.length){state=versions.pop();draw()}break;
    case 'retry':ask();break;
    case 'school':state={...state,result:null,model:school,previousAnswer:'',material:''};ask();break;
    case 'local':{const q=state.q;current?.abort();current=null;state=null;draft=q;selected=local;view='home';render();const b=document.querySelector('main [data-act="start"]');if(b)b.click();break}
    case 'edit':if(state.busy)return;modal('修改原问题',`<textarea id="newQ" maxlength="26000" rows="4">${esc(state.q)}</textarea><p>从新问题开始，清空这次追问和已分享的摘录。</p>${action('restart','重新提问','primary')}`);break;
    case 'restart':{const q=$('#newQ').value.trim();if(q){draft=q;selected=state.model;launch('')}break}
    case 'material':modal('本次分享的文字',`<pre>${esc(state.material)}</pre>`);break;
    case 'change':case 'field':{
      const f=v==='change'?{label:'学校',value:r.school}:r.fields[Number(i)];
      if(f.label==='原问题')return act('edit');
      modal('更正'+f.label,`<input id="editFact" maxlength="160" value="${esc(f.value)}"><div class="flow">${action('confirm:'+ (v==='change'?'school':i),'按新信息回答','primary')}</div>`);break}
    case 'confirm':{const x=$('#editFact').value.trim();if(x)advance('更正'+(i==='school'?'学校':r.fields[+i].label)+'为'+x,false,'更正信息');break}
    case 'basis':modal('哪些信息已经明确？',`<p>根据这次问题需要的信息计算。明确项数除以相关项数，四舍五入。改问题时项目也可能变化。即使达到 100%，也不能保证找到了文件或通过了审核。</p>${r.fields.map((f,j)=>`<div class="deco"><b>${esc(f.label)}</b><p>${f.ok?'你提到过「'+esc(f.evidence)+'」':'尚未明确'}</p>${action('field:'+j,'修改')}</div>`).join('')}`);break;
    case 'copy':copy(summaryText());break;
    case 'save':saveText('有据-问答和来源.txt',summaryText());break;
    case 'message':copy(r.message);break
   }
 }
 function snapshot(){return {state,versions:versions.slice(),selected}}
 function restore(s){
   state=s.state;versions=s.versions.slice();selected=modes().includes(s.selected)?s.selected:modes()[0];
   if(state?.busy&&!current)state={...state,busy:false,error:'上次的请求已中止，可重新提问。'}
 }
 return {init,controls,notice,begin,enabled:on,resume,record,act,page,snapshot,restore,mode:()=>selected,setMode:m=>{if(modes().includes(m)){selected=m;refresh();return true}return false},question:()=>state?.q||''}
})();
