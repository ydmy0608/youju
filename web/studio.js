'use strict';
const Studio=(()=>{
 let mode='ask',index=0,last='',restoring=false,origin='',savedQuestion='',savedMaterial='';
 const book=new Map();
 const modes=[['ask','校园问答','spark'],['proof','查证','layer'],['study','找课','book']];
 const prompts={ask:'比如，导数的定义听不懂，复习时应该从哪一节开始？',proof:'粘贴一句想核实的说法，或添加两份通知，看看要求有什么变化。',study:'粘贴期末复习范围，或写下卡住的地方，比如“复合函数求导总漏一项”。'};
 const hotwords=['奖学金评定','保研与推免','转专业政策','四六级报名'];
 const shinyEpoch=Date.now();
 function shinyOffset(){const sec=(((Date.now()-shinyEpoch)%12000)+12000)%12000/1000;return '-'+sec.toFixed(3)+'s'}
 const attachText=files=>files.flatMap(f=>f.pages).join('\n\n');
 let explicitAnswer=false;
 function init(){
   history.scrollRestoration='manual';
   if(view==='proof')Proof.open('');
   window.addEventListener('popstate',e=>{
     const item=book.get(e.state?.yj);
     restoring=true;
     if(item){
       index=e.state.yj;view=item.view;mode=item.mode;
       if(item.view==='home'){draft=item.draft;pending=item.pending.slice()}
       if(item.view==='study')Study.restore(item.study);
       if(item.view==='proof'){
         Proof.restore(item.proof);origin=item.origin;savedQuestion=item.savedQuestion;savedMaterial=item.savedMaterial;
       }
       if(item.view==='chat')Cloud.restore(item.cloud);
       if(item.view==='learn')Lessons.restore(item.lesson);
       if(item.view==='task'){
         task=structuredClone(item.task);editing=item.editing;undo=item.undo.slice();trail=item.trail.slice();change=item.change
       }
     }else{view='home';index=e.state?.yj??0;draft='';pending=[];mode='ask'}
     render();restoring=false;
     if(item?.input&&$('#custom'))$('#custom').value=item.input;
     window.scrollTo(0,item?.scroll||0)
   });
   window.addEventListener('scroll',()=>{const o=book.get(index);if(o)o.scroll=scrollY},{passive:true});
   document.addEventListener('input',e=>{
     const o=book.get(index);
     if(!o)return;
     if(e.target.id==='question')o.draft=e.target.value;
     if(e.target.id==='custom')o.input=e.target.value;
     if(view==='proof')o.proof=Proof.snapshot();
     if(view==='study')o.study=Study.snapshot()
   });
 }
 function key(){
   return view+(view==='study'?Study.key():view==='task'?':'+task?.id+':'+task?.mode:view==='learn'?Lessons.snapshot()[0]:view==='chat'?Cloud.question():'')
 }
 function save(){
   const o={view,mode,scroll:scrollY};
   if(view==='home')Object.assign(o,{draft,pending:pending.slice()});
   if(view==='study')o.study=Study.snapshot();
   if(view==='proof')Object.assign(o,{proof:Proof.snapshot(),origin,savedQuestion,savedMaterial});
   if(view==='chat')o.cloud=Cloud.snapshot();
   if(view==='task')Object.assign(o,{task:{...task,answers:{...task.answers},checked:{...task.checked}},editing,trail:trail.slice(),undo:undo.slice(),change});
   if(view==='learn')o.lesson=Lessons.snapshot();
   if(view==='task'||view==='chat')o.input=$('#custom')?.value||'';
   book.set(index,o);
   if(book.size>60)book.delete(book.keys().next().value)
 }
 function remember(){
   const k=key();
   if(!restoring&&last&&last!==k){
     for(const i of book.keys())if(i>index)book.delete(i);
     history.pushState({yj:++index},'');
   }else if(!last)history.replaceState({yj:index},'');
   last=k;if(!restoring)save()
 }
 function before(cmd){
   save();
   if(['cleared','cloud:clear','wipe'].includes(cmd)){
     book.clear();savedQuestion=savedMaterial=origin='';last='';
   }
 }
 function to(next){view=next;render();window.scrollTo(0,0)}
 function home(){
   const aux=mode==='ask'?Cloud.controls():B('start',(mode==='study'?'找对这一课':'开始查证')+icon('next',17),'primary');
   const note=mode==='ask'?Cloud.notice():mode==='study'?'在本机对照复习范围和公开课目录。':'材料在本机对照。确认检索词后才会联网。';
   const tabs=modes.map(([k,t,i])=>B('mode:'+k,icon(i,17)+t,'','aria-pressed="'+(mode===k)+'"')).join('');
   return `<section class="landing v3home v3-stage1">
    <div class="hero v3-hero"><div class="heroText">
      <div class="v3-eyebrow"><i></i><span>校园政策核验 · 出处查证 · 选课参考</span></div>
      <h1><em class="shiny-text" style="--shiny-offset:${shinyOffset()}">今天，想弄懂</em><span>什么？</span></h1>
      <p>问校园里的事，查一句话的出处，找到适合你的课。</p>
      <div class="v3-hotbar" aria-label="大家在问"><span class="v3-hotlabel">大家在问</span><div class="v3-hotrack"><button type="button" class="v3-flapboard" data-act="flapword" title="点击把当前热词填入问题框" aria-label="当前热词，点击填入问题框" data-splitflap-slot="campus-hotwords">${[...(window.Effects?.current?.()||hotwords[0])].map(ch=>`<span class="sf-tile"><span class="sf-ch">${esc(ch)}</span><i class="sf-seam" aria-hidden="true"></i></span>`).join('')}</button><button type="button" class="v3-flapnext" data-act="flapnext" aria-label="换一个热词" title="换一个热词"><svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8a5 5 0 1 0 1.5-3.5M2.8 2.5v3h3"/></svg></button><span class="v3-flaphint">点击热词可填入提问</span></div></div>
    </div>${campus()}</div>
    <div class="composer v3-composer"><div class="sj-modes" role="group" aria-label="选择用途">${tabs}</div>
    <textarea id="question" aria-label="说说你的问题或粘贴通知" rows="3" maxlength="26000" placeholder="${prompts[mode]}">${esc(draft)}</textarea>
    <div class="chips">${fileChips(pending,'p')}</div><div class="composerbar">${B('upload',icon('attach')+'添加材料','upload')}${aux}</div></div>
    <div class="under v3-under"><span>${icon('lock',15)}<span id="handling">${note}</span></span>${mode==='proof'?B('demo','试读一份通知 '+icon('arrow',15),'text'):B('study:challenge','1 分钟选课挑战 '+icon('arrow',15),'text')}</div>
    ${!hosted?(typeof window.Byok!=='undefined'?`<div class="suggest"><b>自带 Key 自由版</b>　点右侧「服务设置」填入你自己的 API Key 和接口地址即可直连模型问答（Key 只留在你的浏览器，不经过我们的服务器）；本机核验、两份通知对照、申请书检查等离线工具直接可用。PDF/图片识别与网页检索请用云端完整版或 Mac 本机服务版。</div>`:`<div class="suggest"><b>离线体验版说明</b>　复习找课、本机核验、两份通知对照、申请书粘贴检查和情境回放都可直接操作；云端 AI 问答、网页检索与 PDF/图片识别需在 Mac 本地服务版运行（见演示视频）。</div>`):''}
    <div class="sj-continue">${Study.resume()}${Cloud.resume()}${task?B('resume','继续本机核验','text'):''}${Proof.snapshot().q?B('resumeProof','继续查证','text'):''}</div>
    <div class="sj-picks v3-picks">
    ${B('sampleCourse',`<div><span class="v3-cardtag"><span>精选课程对照</span></span><small>大一高数　·　期末复习</small><h2>同样是 2.2.1，为什么讲的不一样？</h2><p>把两所大学的网课目录放在一起，找到讲导数定义的那一节。</p><strong>对照课表　${icon('next',17)}</strong></div>${Study.figure()}`,'sj-feature v3-feature')}
    <div class="sj-shorts v3-shorts">${[['letters','edit','入团、入党申请书','检查称谓、落款和日期'],['desk','layer','两份回执比对','定位错字与报名状态冲突'],['blind','file','匿名稿自查','提交前检查姓名和学校']].map(([k,i,t,d])=>B(k,`<span class="v3-toolico">${icon(i,20)}</span><span class="v3-tooltxt"><b>${t}</b><small>${d}</small></span>`+icon('arrow',16),'v3-tool')).join('')}</div></div>
    <div class="sectionhead v3-sechead"><div class="v3-sectitle"><h2>往届经验，今天还适用吗？</h2><p>来自学长学姐的真实经历与当期政策核对</p></div>${B('library','浏览经验库 '+icon('next',16),'text')}</div>
    <div class="examples v3-examples">${['cc','csu','shmtu','neuq'].map((id,ei)=>B('example:'+id,`<div class="v3-exmeta"><span>往届经验 0${ei+1}</span></div><div class="sampletop">${sketch(id)}${icon('open',18)}</div><b>${E[id][0]}</b><p>${E[id][1]}</p>`,'example v3-excard '+id)).join('')}</div>
    <p class="caption v3-caption">历史案例只适用于所列学校和届次。实际办理请看本校当期通知。</p></section>`
 }
 function openProof(q,material='',from=view,second=''){
    origin=from;savedQuestion=q;savedMaterial=[material,second].filter(Boolean).join('\n\n');
    Proof.open(q,material,second);to('proof')
 }
 function proofPage(){
   return `<section class="v2w v2w-proof"><div class="v2-head"><div class="v2-headtxt"><div class="v2-kicker"><i></i><span>公开查证 · 来源核验</span></div><h1>查证</h1><p>把一句拿不准的说法，对照学校公开文件与网页原文找出处。</p></div><div class="v2-headside">${B('library','看看往届案例 '+icon('arrow',16),'secondary')}</div></div>${Study.evidence(savedQuestion)}${Proof.page()}</section>`
 }
 function submit(){
   const q=draft.trim(),m=attachText(pending);
   if(mode==='proof'){
     if(pending.length===2)openProof(q,attachText([pending[0]]),view,attachText([pending[1]]));
     else openProof(q,m);
     return true
   }
   if(!q&&!m&&mode==='ask')return false;
   if(explicitAnswer&&mode==='ask'){explicitAnswer=false;return false}
   const subjectMatch=Cloud.mode()!=='school'&&Study.relevant(q||m);
   const explicitCourse=/(?:不考|只考|重点为|复习范围|考试范围)/.test(q||m)||/(?:找课|选课|帮我找.*课|推荐.*(?:网课|课程|视频)|哪一节课|哪一节讲|哪节课|哪门课|在哪个视频|视频第几集)/.test(q)||/^\s*(?:高数|高等数学)?\s*\d\.\d(?:\.\d)?\s*$/.test(q);
   const isNaturalQuestion=/(?:是谁|谁发明|谁创造|为什么|为何|是什么|什么叫|怎么|哪些|吗|？|\?)/.test(q);
   const askWantsCourse=explicitCourse||(Cloud.mode()==='local'&&!isNaturalQuestion);
   if(mode==='study'||(subjectMatch&&askWantsCourse)){
     Study.open(q,m);to('study');return true
   }
   if(/入[团党]申请书/.test(q)&&/格式|检查|核对/.test(q)&&!m){to('letters');if(q.includes('入团申请书'))Letters.act('type','league');return true}
   if(mode==='ask'&&Cloud.mode()==='local'&&q&&!m&&/查证|查一下|查资料|查出处|来源|官网|联网搜/.test(q)){
     openProof(q);return true
   }
   return false
 }
 function bar(){
   const back=B('back',icon('back',16)+'返回','muted');
   let group='';
   if(view==='proof')group=B('asAnswer',icon('spark',16)+'同题问答','text')+B('asStudy',icon('book',16)+'找课','text');
   if(view==='chat'||view==='task'||(view==='study'&&Study.active()))group=B('verify',icon('layer',16)+'查证这道题','text')+(view==='study'?B('askThis',icon('spark',16)+'继续问答','text'):B('studyThis',icon('book',16)+'找课','text'));
    return group?`<div class="v2-topactions">${group}</div>`:'';
 }
function askTopic(text){
  const q=String(text||'').trim();if(!q)return;
  const byokHost=typeof Byok!=='undefined';
  if(Cloud.mode()!=='smart'&&Cloud.mode()!=='byok'){
    if(!Cloud.setMode(byokHost?'byok':'smart')){
      draft=q;pending=[];mode='ask';to('home');$('#question')?.focus({preventScroll:true});
      tip('当前文件为离线/本机模式，不含云端问答：问题已填入首页，可复制去任意 AI 提问，或联网打开公网链接体验模型讲解。');
      return;
    }
  }
  draft=q;pending=[];mode='ask';
  if(!Cloud.enabled()){
    draft=q;mode='ask';to('home');
    tip('云端问答尚未连接完成：问题已填入首页输入框，稍候点「问有据」即可发送。');
    return;
  }
  Cloud.begin();
}
 function tools(){
    return `<div class="v2-toolgrid">${[['desk','layer','回执比对','比对名称、赛道、组别和最新状态'],['blind','file','匿名检查','在文件名和正文里定位身份线索'],['letters','edit','申请书检查','核对入团、入党申请书的书写格式'],['pair','list','通知对照','逐句比对新旧通知的时间、金额和条件']].map(([k,i,t,d],ti)=>B(k,`<div class="v2-tctop"><span class="v2-tico">${icon(i,21)}</span><span class="v2-tnum">0${ti+1}</span></div><b>${t}</b><small>${d}</small><span class="v2-tgo">进入工具 ${icon('arrow',14)}</span>`,'v2-toolcard')).join('')}</div>`
 }
  function about(){
    const byokOn=typeof window.Byok!=='undefined';
    return `<section class="v2-page v2-about">
      <div class="v2-head"><div class="v2-headtxt"><div class="v2-kicker"><i></i><span>作品说明 · 理念与三种体验入口</span></div><h1>把选择权交给用户：三种体验入口，自由选择。</h1>
      <p>我们相信的核心是「<b>用户自己能够掌握的自由</b>」。AI 不该只有一个黑盒入口：你可以打开链接立刻体验完整云端版，也可以自带 Key、自定义 API 接口地址与模型，把数据和计费完全握在自己手里；还可以连 Key 都不配，只用本机规则离线核验。</p></div></div>
      <div class="v2-entrygrid">
        <div class="v2-entry"><span class="v2-etag">方式一 · 云端完整版</span><h3>打开链接即用，适合快速体验</h3>
          <p>无需注册、无需准备 Key，即可使用智能问答（多轮追问与选项卡）、只查校网、本机核验、联网搜索公开网页并摘录原文、上传 PDF / Word / 图片提取文字，以及全部离线工具。</p>
          <p class="v2-entry-link">公网地址：<a href="https://37rxvrjr76uqe80n0ix.traesite.cn" target="_blank" rel="noopener">https://37rxvrjr76uqe80n0ix.traesite.cn</a></p>
          <p class="v2-entry-note">所有人可见；模型与检索托管在云端，设有日常防刷与额度保护。</p></div>
        <div class="v2-entry hl"><span class="v2-etag">方式二 · 自带 Key 自由版（核心）</span><h3>自己的 Key、接口与模型自己定</h3>
          <p>单文件离线 <b>有据V3.1-自带Key自由版.html</b>，双击即可打开，在「服务设置」里填自己的 <b>API Key</b> 和 <b>API 接口地址（Base URL）</b>，随时换模型：</p>
          <ul><li>预设一键填入：<b>硅基流动、DeepSeek 官方、阿里云百炼、OpenAI、OpenRouter、本机 Ollama（免 Key）</b>，或任意 OpenAI 兼容接口。</li>
          <li>浏览器<b>直连你填的接口</b>，不经过我们的服务器；文件本身 0 打包 Key。</li>
          <li>Key 默认<b>仅当前标签页记住</b>（关标签页即清），也可选存在本机浏览器；支持测试连接、拉取模型和一键清除。</li>
          <li>保留追问确认卡 A/B/C/D、多轮上下文、引文核对、TXT/MD/CSV 授权提问与全部离线工具。</li></ul>
          ${byokOn?`<div class="flow">${B('byok:settings','现在配置我的 Key / 接口地址','primary')}</div>`:'<p class="v2-entry-note">获取方式：下载帖子附件中的「有据V3.1-自带Key自由版.html」，双击用浏览器打开。网页实时检索原文与 PDF/图片 OCR 建议用云端完整版。</p>'}
        </div>
        <div class="v2-entry"><span class="v2-etag">方式三 · 纯本机离线 / 服务版</span><h3>不联网、不配 Key 也能用</h3>
          <p>Mac 下载体验包双击「启动有据.command」，用系统自带的文字识别读取 PDF 与图片，配合本机规则核验与公开校站查找；也可运行「自选服务.command」临时输入 Key 供单次进程使用，进程退出即失效。</p>
          <p>普通电脑也可直接双击离线体验 HTML，直接使用本机核验、申请书检查、匿名稿自查与通知对照，无需任何 Key。</p></div>
      </div></section>
      <section class="v2-page v2-aboutscope">
        <div class="v2-aboutscope-in">
          <span class="v2-etag">学科与学段支持范围 · 诚实边界</span>
          <h2>全学科问答与检索已覆盖小学至大学；本地逐节精讲聚焦高数。</h2>
          <p><b>支持全学科、覆盖小学至大学学段：</b>学习中心的学科方向提问、「校园问答 / 查证」的模型讲解、确认度追问（A/B/C/D 选项卡）与公开资料检索，均支持语文、数学、英语、物理、化学、生物、历史、政治、地理、计算机等学科及小学、初中、高中、大学学段。</p>
          <p><b>本地内置精讲边界：</b>结构化逐节课本卡片与原创练习题目前收录大学《高等数学》（同济八版）上册 ${Curriculum.lessons.length} 个核心知识点；初中、高中数学另附教材版本 3.2 章节对照示例。学习中心里各学科「常见学习方向」卡片为「点击直接问模型」的引导入口（页内已标明），并非冒充本地已收录课本章节；在纯离线 HTML 无模型配置时，学科提问会将问题填入首页供复制到外部 AI 使用。</p>
          <div class="flow">${B('study','去学习中心切换学科看看 '+icon('next',15),'primary')}</div>
        </div>
      </section>
      <section class="v2-page v2-aboutstory"><h2>同一个课号，指向两堂不同的课。</h2><p>华东理工大学的 2.2.1 讲导数定义，对外经济贸易大学的 2.2.1 讲四则求导。有据按知识点对照教材、课程与教辅，让你做一道新题，看看哪一步还没弄懂。</p><div class="flow">${B('sampleCourse','亲自试一次 '+icon('next',16),'primary')}${B('study','浏览学习中心','secondary')}</div><details><summary>资料覆盖和验证方式</summary><p>大一高数覆盖同济第八版上册的 ${Curriculum.lessons.length} 个知识点，每点有两道原创小题。章节来自公开目录，选课理由和练习由有据整理。未核实的播放权限和版次会单独标注。其他学段可用版本示例和联网查找。</p><div class="v2-srclinks">${Object.values(Curriculum.sources).map(s=>go(s.url,esc(s.title)+icon('open',15),'text')).join('')}</div></details></section>`;
  }
 function dispatch(k,v,j){
   if(k==='letters'&&v){Letters.act(v,j);return true}
   if(k==='proof'&&v){Proof.act(v);save();return true}
   if(k==='study'&&v){if(v==='focus'||v==='choose')view='study';Study.act(v,j);return true}
   switch(k){
   case 'letters':to('letters');break;
   case 'study':Study.act('catalog');view='study';render();window.scrollTo(0,0);break;
   case 'sampleCourse':Study.open('高数 2.2.1 是导数的定义吗？我不懂差商为什么不能直接代 0。','');to('study');break;
   case 'mode':explicitAnswer=false;mode=v;render();$('#question').focus({preventScroll:true});break;
    case 'hotword':{const w=hotwords[+v];if(w){draft=w;mode='ask';render();$('#question')?.focus({preventScroll:true})}break}
    case 'flapword':{const w=window.Effects?.current?.()||hotwords[0];draft=w;mode='ask';render();$('#question')?.focus({preventScroll:true});break}
    case 'flapnext':window.Effects?.next?.();break
   case 'pair':{
     openProof('','');
     setTimeout(()=>{
       const card=document.querySelector('.pf-local');
       if(!card)return;
       const rm=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
       card.scrollIntoView({behavior:rm?'auto':'smooth',block:'center'});
       card.classList.remove('fx-pair-hi');void card.offsetWidth;card.classList.add('fx-pair-hi');
       setTimeout(()=>card.classList.remove('fx-pair-hi'),2600);
     },90);
     break}
   
   case 'resumeProof':to('proof');break;
   case 'back':if(index>0&&book.has(index-1))history.back();else to('home');break;
   case 'verify':case 'studyThis':{
     const q=view==='chat'?Cloud.question():view==='task'?task.q:Study.question();
     const m=view==='task'?attachText(task.files):view==='chat'?Cloud.snapshot().state?.material||'':'';
     if(k==='verify')openProof(q,m);
     else{Study.open(q,m);to('study')}
     break
   }
   case 'asStudy':if(origin!=='study'||Study.question()!==savedQuestion)Study.open(savedQuestion,savedMaterial);to('study');break;
   case 'asAnswer':
     if(origin==='chat'&&savedQuestion===Cloud.question()&&savedQuestion){to('chat');break}
     if(origin==='task'&&task?.q===savedQuestion){to('task');break}
     if(Study.relevant(savedQuestion)){if(Study.question()!==savedQuestion)Study.open(savedQuestion,'');to('study');break}
     draft=savedQuestion;mode='ask';to('home');$('#question').focus({preventScroll:true});break;
   case 'askThis':explicitAnswer=true;draft=Study.question();mode='ask';to('home');$('#question').focus({preventScroll:true});break;
   default:return false
   }
   return true
 }
 return {purgeStudy:()=>{for(const [i,item] of book)if(item.study)book.delete(i)},init,bar,home,tools,proofPage,about,dispatch,submit,remember,before,openProof,askTopic,fresh:()=>{mode='ask'}}
})();
