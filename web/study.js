'use strict';
const Study=(()=>{
 const {lessons,sources}=Curriculum;
 const all=Object.fromEntries(lessons.map(l=>[l.id,l]));
 const btn=(k,t,c='text',attrs='')=>B('study:'+k,t,c,attrs);
 const groups=['大学','高中','初中','小学'],tabs={book:'教材与知识点',video:'网课',extra:'教辅与练习'};
 const next=()=>icon('next',16);
 let launch=0;
 const blank=()=>({challenge:null,returnPath:[],q:'',material:'',text:'',ids:[],focus:'',tab:'book',grade:'大学',edition:'',area:'',subjects:['数学'],tried:false,
   answers:{},started:0,found:0,origin:'',report:'',step:1,flag:false,clash:[],mentioned:[],restricted:false,wrong:[],other:[],idHint:'',section:'',otherEdition:false,version:'',seen:[],startAt:0});
 let s=blank();
 const rows=()=>s.ids.map(id=>all[id]).filter(Boolean);
 const pick=()=>all[s.focus];
 const gradeOf=Scope.grade,match=Scope.match;
 const looksSchool=x=>/初中|初[一二三]|七年级|七上|八年级|九年级|人教|小学|高中|高[一二三]|必修/.test(x);
 const relevant=q=>!!q&&(!/学校|本校|校历|考试时间|哪里下载|往年试卷|期末考试的复习资料/.test(q))&&(/高数|高等数学|微积分|错版|教材第|导数|求导|差商|洛[必比]达|不定积分|函数的基本性质|3\.2.*人教/.test(q)||looksSchool(q)&&/数学|教材|版本|第.{1,4}章|3\.2|网课|函数/.test(q)||/同济|华东理工|对外经贸|贸大/.test(q)&&/第.{1,4}章|\d\.\d\.\d/.test(q)||/二重积分|偏微分|定积分|微分方程|圆锥曲线|椭圆|双曲线|抛物线|立体几何|空间向量|^\s*\d\.\d{1,2}\.\d{1,2}\s*$/.test(q)||lessons.some(l=>l.match.some(k=>k.length>=4&&q.includes(k))));
 function open(q='',m=''){
   const start=Date.now(),t=(q+'\n'+m).trim();
   s={...blank(),q,material:m,text:q,grade:gradeOf(t),startAt:start,tab:/视频|网课|推荐课/.test(q)?'video':/教辅|习题|刷题/.test(q)?'extra':'book'};
   if(t)search()
 }
 function search(){
   const t=[s.text,s.material].join('\n').trim();
   if(!t)return tip('输入知识点或复习范围，也可以直接选择下面的章节。');
   s.challenge=null;s.returnPath=[];s.q=s.text.trim();Object.assign(s,{mentioned:[],clash:[],restricted:false,wrong:[],other:[],idHint:'',section:'',otherEdition:false});s.tried=true;s.focus='';s.ids=[];s.report='';
   s.started=Date.now();s.startAt=s.startAt||s.started;s.found=0;
   const useGrade=gradeOf(t);if(useGrade!=='大学'||/大学|大一|高数|高等数学/.test(t))s.grade=useGrade;
   const isMath=s.subjects.includes('数学');
   if(s.grade!=='大学'||!isMath||/线性代数|离散数学|高等代数/.test(s.edition))return;
   Object.assign(s,match([t,s.edition].join('\n')));
   if(s.ids.length===1)focus(s.ids[0]);
 }
 function focus(id){
   if(!all[id])return;
   s.focus=id;s.tried=true;s.step=1;s.report='';
   s.answers[id]??={picks:[],feedback:'',clock:Date.now(),checkTime:0,visited:[]};
   if(!s.returnPath.length&&!s.ids.includes(id))s.ids.push(id);
   if(!s.seen.includes(id))s.seen.push(id);
   if(!s.found)s.found=Date.now();
   if(!s.startAt)s.startAt=s.found
 }
 function tabsUI(){
   return `<div class="sj-tabs" role="group" aria-label="学习资源">${Object.entries(tabs).map(([k,t])=>btn('tab:'+k,t,'','aria-pressed="'+(k===s.tab)+'"')).join('')}</div>`
 }
 function catalog(){
    return `<section class="sj-lookup"><div class="v2-head"><div class="v2-headtxt"><div class="v2-kicker"><i></i><span>学习中心 · 找课与复习</span></div><h1>学习中心</h1><p>给我一段复习范围，或说说你卡在哪一步。按知识点对照教材章节、网课与教辅。</p></div><div class="v2-headside">${s.seen.length?btn('review',icon('clock',16)+'本次学习记录'):''}${btn('challenge','试试 1 分钟选课挑战 '+next(),'secondary')}</div></div>${tabsUI()}
    <div class="sj-input"><textarea rows="3" id="studyQ" maxlength="26000" aria-label="知识点或复习范围" placeholder="比如，期末考洛必达和复合函数求导，不考泰勒公式。">${esc(s.text)}</textarea>
    ${s.material?`<div class="sj-note">已读入 ${s.material.length} 字复习材料　${btn('detach','移除')}</div>`:''}
    <div class="row spread">${btn('file',icon('attach',16)+'导入复习范围','upload')}${btn('find','查找'+tabs[s.tab]+next(),'primary')}</div></div>
    <div class="sj-grades">${groups.map(g=>btn('grade:'+g,g,'','aria-pressed="'+(g===s.grade)+'"')).join('')}${btn('filter',icon('list',15)+'版本与学科','text')}</div>
    <div class="sj-meta">${esc([s.area,s.edition,...s.subjects].filter(Boolean).join('　'))}　${s.grade==='大学'?'高数按同济八版上册对照，其他版本需核对标题。':'请以课本版权页和目录为准。'}</div></section>`
 }
 function filter(){
    modal('范围与教材',`<p>地区用于缩小检索范围。具体版次和册别以你手里的书为准。</p>
     <label>教材版本与册次<input id="studyEdition" maxlength="50" placeholder="例如，人教 A 版必修第一册" value="${esc(s.edition)}"></label>
     <label>地区或学校（选填）<input id="studyArea" maxlength="35" value="${esc(s.area)}"></label>
     <div class="sj-subjects">${['数学','语文','英语','物理','化学','生物','历史','政治','地理','计算机','其他'].map(t=>`<label><input type="checkbox" value="${t}" ${s.subjects.includes(t)?'checked':''}>${t}</label>`).join('')}</div>
     ${btn('saveFilter','应用范围','primary')}`)
 }
 function directory(){
    if(s.grade!=='大学'||!s.subjects.includes('数学'))return editions();
    if(s.tried&&!s.ids.length)return noResult();
    const ls=s.ids.length?rows():lessons;
    return `<section class="sj-dir"><div class="sj-heading"><h2>${s.ids.length?'这次复习涉及的知识点':'同济高数 · 上册选讲'}</h2><small>${ls.length} 项</small></div>
    ${notes()}${s.tried?cross(s.idHint):''}
    <div class="sj-grid">${ls.map(l=>btn('focus:'+l.id,`<span><small>${esc(s.tab==='book'?l.chapter:s.tab==='video'?l.video.split(' ')[0]:l.extra)}</small><b>${esc(l.title)}</b></span>${icon('arrow',16)}`,'')).join('')}</div>
    <div class="flow">${s.tried?btn('all','查看全部选讲'):''}${btn('remote','查其他版本与学科 '+icon('open',16))}</div></section>`
 }
 function challenge(){
   launch=Date.now();
   modal('1 分钟选课挑战',`<p>你正在复习<strong>导数的定义</strong>。同学告诉你，华东理工的课号是 2.2.1。现在打开对外经贸的网课，你会先点哪一节？</p>
      ${['2.2.1','2.1.1','2.1.2','不确定，先查目录'].map((t,i)=>btn('choose:'+i,`<span>${'ABCD'[i]}</span>${t}`,'sj-choice')).join('')}
      <p>选完揭晓两校课表，再做一道变式。用时只供自己参考。</p>`)
 }
 function choose(i){
   const attempt={first:['2.2.1','2.1.1','2.1.2','不确定'][+i],seconds:roundTime(Date.now()-launch),start:launch,final:'',elapsed:null};
   s.focus='';s.ids=['derivative'];s.q=s.text='高数 2.2.1 · 导数的定义';s.material='';s.grade='大学';s.edition='';s.subjects=['数学'];s.tab='video';
   Object.assign(s,match(s.q));
   s.challenge=attempt;s.returnPath=[];s.startAt=launch;
   delete s.answers.derivative;
   focus('derivative');draw()
 }
 function verdict(){
   if(!s.challenge)return '';
   const c=s.challenge;
   return `<div class="sj-verdict"><b>${c.first==='2.1.1'?'你一开始就选对了':c.first==='不确定'?'查到了，应该点 2.1.1':'你选的 '+c.first+' 讲的是'+(c.first==='2.2.1'?'四则求导':'基本求导公式')}</b>
      <p>华东理工的 2.2.1 对应贸大的 2.1.1。换一门课，先核对标题。${c.final?'已选择 '+c.final+' · '+c.elapsed+' 秒':''}</p>
      ${!c.final?`<div class="flow"><strong>核对后你会选哪节？</strong>${btn('confirmCourse','2.1.1','secondary')}${btn('confirmCourse:1','2.1.2','secondary')}${btn('confirmCourse:2','2.2.1','secondary')}</div>`:c.final==='2.1.1'?'选对了。再看能否独立做出下面的题。':'这一节讲求导运算。请看下方的目录原文，再回到导数的定义。'}</div>`
 }
 function notes(){
   if(!s.tried)return '';
   const trace=s.mentioned.filter(v=>v.ids.length||v.outside.length);
   const details=(s.material||trace.length>1||s.wrong.length||s.restricted)&&trace.length?`<details class="sj-trace"><summary>核对识别依据 · ${trace.length} 处</summary>${trace.map(v=>`<p>第 ${v.line} 行　${esc(v.raw)}<br><b>${v.role==='exclude'?'排除':v.role==='only'?'只考':'提到'}　${esc([...v.ids.map(i=>all[i].title),...v.outside].join('、'))}</b></p>`).join('')}<small>只列前 32 处命中，长行截短显示。请对照完整材料确认范围。</small></details>`:'';
   return details+(s.restricted?'<p class="sj-note">已优先采用“只考”指定的范围，其他章节暂不推荐。</p>':'')+(s.clash.length?`<p class="sj-note">材料里也提到了排除项 ${s.clash.map(i=>esc(all[i].title)).join('、')}，请和老师确认。</p>`:'')+(s.wrong.length?`<p class="sj-note">按文字排除　${s.wrong.map(id=>esc(all[id].title)).join('、')}。请核对原范围。</p>`:'')+(s.other.length?`<p class="sj-note">待另查　${esc(s.other.join('、'))}，不在本地选讲内。 ${btn('remote','查公开资料')}</p>`:'')
 }
 function noResult(){
   const school=['高中','初中','小学'].includes(s.grade);
   const scope=school?`${s.grade}${s.subjects.includes('数学')?'数学':''}`:'同济高数上册';
   const prompt=school?'本地暂未核对这个学段的具体教材目录，不能把其他学段的搜索结果当作答案。补充教材版本、册次或目录标题后再查。':`本地收录了同济高数上册的 ${lessons.length} 个知识点。可以补充小节标题、选择已有内容，或查公开资料。`;
   return `<div class="sj-dir"><h2>${school?'本地尚未收录这项'+scope+'内容':'还不能确认对应章节'}</h2>${notes()}${s.otherEdition||/下册|七版|7版|第六版|6版|非同济|复旦/.test(s.text+s.material+s.edition)?'<p class="sj-note">教材版本或册次不同，暂不套用同济八版上册的章节编号。</p>':''}<p>${prompt}</p><div class="flow">${btn('remote','按'+scope+'范围查公开目录'+next(),'primary')}${school?btn('filter','补充教材版本'):btn('all','查看已有选讲')}</div></div>`
 }
 function editions(){
   if(!s.subjects.includes('数学')||!['初中','高中'].includes(s.grade))return noResult();
   const high=s.grade==='高中';
   const data=high?[
     ['人教 A 版 · 实验教材必修 1','1.3　函数的基本性质','3.2　函数模型及其应用','https://www.pep.com.cn/products/jc/gzjks/201510/t20151026_1250737.shtml'],
     ['人教 A 版 · 必修第一册','3.2　函数的基本性质','可查“单调性与最大（小）值”','https://www.pep.com.cn/xw/zt/xkzt/gsazy/gsabx1/']
   ]:[
     ['人教版七上 · 旧版','3.2　合并同类项与移项','一元一次方程在第三章','https://www.pep.com.cn/products/jc/czjks/201602/t20160228_1258405.shtml'],
     ['人教版七上 · 2024 版','3.2　代数式的值','5.2　解一元一次方程','https://www.jyeoo.com/resource/tb/2/99783']
   ];
   const t=s.text+s.material+s.edition;
   const related=high?/函数的基本性质|单调性|必修[一1]|必修第一册|3\.2/.test(t):/七上|七年级|初一|代数式|一元一次方程|3\.2/.test(t);
   if(s.tried&&!related)return noResult();
   const picked=/实验教材|旧版|201[0-9]/.test(t)?0:/2024|必修第一册|新版|代数式的值/.test(t)?1:-1;
   return `<div class="sj-dir"><h2>${related?'翻到 3.2，标题是哪一个？':'版本示例 · 同样的 3.2'}</h2><p>${high?'同一个知识点在两版教材里的位置不同。':'只按章节号找课，会把移项课和求代数式的值混在一起。'}</p>
    <div class="sj-grid twin">${data.map(([a,b,c,u],i)=>`<article class="sj-card"><small>${a}${picked===i&&related?' · 优先核对':''}</small><h3>${b}</h3><p>${c}</p>${go(u,'看目录 '+icon('open',14),'text')}${btn('version:'+i,'以这版找'+tabs[s.tab])}</article>`).join('')}</div>
    ${btn('remote','按自己的学段、版本和问题查找 '+next())}</div>`
 }
 function remote(v){
    const term=s.other.length?s.other.join(' '):pick()?.title||s.text.trim().slice(0,75);
    const tags=s.tab==='book'?'教材 目录 知识点':s.tab==='video'?'课程 视频 讲解':'教辅 题型 样章';
    const target=[s.area,s.grade,...s.subjects,v||s.edition,term,tags].filter(Boolean).join(' ');
    Studio.openProof(target)
 }
 function source(k,label){
    const src=sources[k];
    const anchor=k==='book'?label.split('　').at(-1):label.replace(/^[0-9.]+\s+/,'');
    const url=src.url+(k==='extra'?'':'#:~:text='+encodeURIComponent(anchor));
    return `<a target="_blank" rel="noopener noreferrer" href="${esc(url)}" data-source="${k}" class="sj-link"><span><small>${esc(src.title)}</small><b>${esc(label)}</b></span>${icon('open',18)}</a>`
 }
 function cross(number,topic=''){
   if(!number)return '';
   const a=lessons.find(l=>l.alt?.key==='ecust'&&l.alt.label.startsWith(number+' '));
   const b=lessons.find(l=>l.video.startsWith(number+' '));
   if(!a&&!b)return '';
   const two=a&&b&&a!==b;
   const extra=two&&number==='2.2.1'?'想知道导数是什么，在对外经贸的目录里请找 <mark>2.1.1</mark>。':two?'选择时请对照课程标题。':'';
   if(!two&&(!topic||a?.id===topic||b?.id===topic))return '';
   return `<div class="sj-compare"><strong>${two?'两门课的 '+esc(number)+' 讲的是两件事':'注意，'+esc(number)+' 在这门课里对应另一个主题'}</strong>
    ${a?source('ecust',a.alt.label):''}${b?source('video',b.video):''}
    <p>${extra}以上仅核对课表，播放可能需要登录。</p></div>`
 }
 function evidence(q){
    if(!q||!relevant(q))return '';
    const r=match(q),l=all[r.ids[0]];
    if(gradeOf(q)!=='大学')return '';
    if(r.ids.length>1)return cross(r.idHint)||`<div class="sj-evidence"><h2>已核对的公开目录</h2>${r.ids.map(id=>source('book',all[id].chapter+'　'+all[id].book)).join('')}</div>`;
    if(!l)return '';
    return `<div class="sj-evidence"><h2>已核对的公开目录</h2><p>${esc(l.why)}</p>${source('book',l.chapter+'　'+l.book)}${source('video',l.video)}${l.alt?source(l.alt.key,l.alt.label):''}<small>来源为预先核对的课程目录，点开可复核。下方另行联网检索。</small></div>`
 }
 function resource(l){
   const key=s.tab,src=sources[key],a=s.answers[l.id];
   const correct=a.picks[0]===l.quiz[0].correct;
   const info=key==='book'?l.chapter+'　'+l.book:key==='video'?l.video:l.extra;
   const guide=a.feedback==='跟不上'||a.picks.length&&!correct?'先遮住答案，照例题只写第一步。能说清为什么这么做，再接着做同类题。':a.feedback==='太简单'||correct?'直接试一道变式，做对后跳过重复的基础题。':'先用摸底题判断难度，再决定看例题还是练变式。建议先看样章或借阅。';
   const note=key==='video'?l.why:key==='book'?'按小节标题对照手里的书。不同版次的小目和习题编号可能变化。':guide;
   return `<section class="sj-res">${tabsUI()}${source(key,info)}<p>${esc(note)}</p><small>${esc(src.note)}</small>
    ${key==='video'&&l.alt?`<div class="sj-alt">${source(l.alt.key,l.alt.label)}<small>${esc(sources[l.alt.key].note)}</small></div>`:''}
    ${key==='extra'?btn('practice','用一道变式试试 '+next()):''}
    <div class="sj-other">${btn('remote','找其他'+tabs[key]+' '+icon('open',14))}</div></section>`
 }
 function figure(h=.9,small=true){
   const x=118+h*68,y=125-31*((1+h)**2-1),k=31*(2+h)/68;
   return `<svg class="sj-graph" viewBox="0 0 260 175" aria-label="函数 y 等于 x 的平方，固定一点，另一点沿抛物线移动" role="img">
   <path d="M15 156H249m-199 12V10" stroke="#85af9a" fill="none"/><path d="M44 17l6-7 6 7m187 133 6 6-6 6" stroke="#85af9a" fill="none"/>
   <path d="M50 156Q126 156 202 1" stroke="#086551" stroke-width="3.1" fill="none"/><path d="M76 163L243 11" stroke="#3b7666" stroke-dasharray="4 4" fill="none" stroke-width="1.7"/>
   <path d="M85 ${125+33*k}L${118+118/k} 7" stroke="#d78027" stroke-width="2" fill="none"/>
   <g fill="#066551" stroke="#fff" stroke-width="2"><circle cx="118" cy="125" r="5"/><circle cx="${x}" cy="${y}" r="5" fill="#e1842f"/></g>
   <g font-size="13" fill="#325d4d" font-family="Georgia,serif" font-style="italic"><text x="58" y="22">y = x²</text><text x="119" y="144">A</text><text x="${x+7}" y="${Math.max(15,y-5)}">B</text></g></svg>`
 }
 function graph(){
   return `<section class="sj-plot"><b>为什么 h 不能直接取 0？</b><div class="sj-plot-body"><div id="walk">${figure(s.step)}</div>
    <div><p>固定 A 在 x = 1，让 B 向 A 靠近。橙色割线会逼近虚线所示的切线。</p><label for="delta">两点水平距离 h</label><input type="range" id="delta" min="1" max="100" value="${s.step*100}"><output id="slope">${slope()}</output><small>当 h = 0，分母也为 0。我们求的是斜率逼近的值 2。</small></div></div></section>`
 }
 function slope(){return `h = ${s.step.toFixed(2)}，割线斜率 = ${(2+s.step).toFixed(2)}`}

 function quizCard(l){
    const a=s.answers[l.id],at=a.picks.length,done=at===2;
    const feedback=a.picks.map((p,i)=>{
      const quiz=l.quiz[i],ok=p===quiz.correct;
      return `<div class="sj-result ${ok?'yes':'no'}"><b>${i?'变式':'摸底'} · ${ok?'答对了':p===-1?'先看思路':'再想想'}　${esc(quiz.options[quiz.correct])}</b><p>${esc(quiz.why)}</p></div>`
    });
    const prev=all[l.prereq],first=a.picks[0]===l.quiz[0].correct;
    const quiz=l.quiz[at];
    const advice=at&&!first&&prev?`<div class="sj-pre">如果这一步没跟上，先补「${esc(prev.title)}」。${btn('prep:'+prev.id,'去补基础 '+next())}</div>`:'';
    const check=done?`${feedback[1]}<p>${a.picks[1]===l.quiz[1].correct?'这道新题做对了。隔一段时间再试，看看能否独立复现。':'本次还没独立答对。回看步骤，再换一种讲法试试。'}</p>
    <div class="flow">${s.returnPath.length?btn('rejoin','回到原题 '+next(),'primary'):btn('review','看本次学习记录','primary')}${btn('retry','重新练习')}</div>`:
      `<small>${at?'换一道题，独立试试':'先测一下 · 1 题'}</small><h3>${esc(quiz.q)}</h3>${quiz.options.map((o,i)=>btn('pick:'+i,`<span>${'ABC'[i]}</span>${esc(o)}`,'sj-choice')).join('')}${btn('pick:-1',at?'暂时不会，看解析':'还不会，先看讲解','muted')}`;
    return `<section class="sj-test" id="miniTest" aria-live="polite">${feedback[0]||''}${advice}${at?`<details class="sj-steps" ${at===1?'open':''}><summary>${first?'复习关键一步':'从这里看起'}</summary><p>${esc(l.explain)}</p></details>`:''}${check}</section>`
 }
 function clip(l){
   const c=Curriculum.clips?.[l.id];
   if(!c)return source('video',l.video);
   const a=s.answers[l.id],prep=all[l.prereq];
   const weak=a.feedback==='跟不上'||!a.feedback&&(a.picks.length?a.picks[0]!==l.quiz[0].correct:/听不懂|跟不上|零基础|完全不懂|基础差|没学过/.test(s.q));
   const advanced=a.feedback==='太简单'||a.picks[0]===l.quiz[0].correct;
   const reason=a.picks.length===2&&a.picks[1]===l.quiz[1].correct?'变式已答对。可以继续复习其他知识点。':weak&&prep?'如果这节听着吃力，先看「'+esc(prep.title)+'」，再回来试一次。':advanced?'可以直接做变式，卡住再回看这节。':weak?'从下面的例子开始，把每一步写下来，再跟着本讲看一遍。':'先按标题找课。做一道摸底题，再决定要不要补前置知识。';
   return `<div class="sj-clip"><small>宋浩老师 · 高等数学 2.0</small><h3>${esc(c.title)}</h3><p>${reason}</p>${weak&&prep&&a.feedback!=='跟不上'&&a.picks.length<2?`<div class="sj-prep">${btn('prep:'+prep.id,'先补 '+esc(prep.title)+' '+next())}</div>`:''}<a href="${esc(c.url)}" data-source="clip" target="_blank" rel="noopener noreferrer" class="primary">打开这一讲 ${icon('open',17)}</a>${btn('jump',a.picks.length===0?'先测一题':a.picks.length===1?'试一道变式':'看本题结果','text sj-jump')}
    <small>哔哩哔哩 · ${c.played?'未登录试播成功，实际播放以平台为准':'已核对选集标题，未逐节试播'}</small>
    <div class="sj-fb">${['适合我','跟不上','太简单','打不开'].map((t,i)=>btn('rate:'+i,t,'','aria-pressed="'+(t===a.feedback)+'"')).join('')}</div>
    ${a.feedback?`<div class="sj-action">${a.feedback==='跟不上'&&all[l.prereq]?btn('prep:'+l.prereq,'去补基础 '+next()):a.feedback==='打不开'?`<p>换到大学公开目录试试，部分课程需登录。</p>${source('video',l.video)}`:btn('practice',a.feedback==='太简单'?'直接试变式':'回到练习 '+next())}</div>`:''}</div>`
 }
 function detail(){
   const l=pick(),a=s.answers[l.id],at=a.picks.length;
   const show=s.q||'我想学'+l.title;
   const prior=all[s.returnPath.at(-1)];
   const others=prior?[]:s.ids.filter(id=>id!==l.id);
   return `<section class="sj-topic"><div class="v2-studyback">${btn('catalog',icon('back',14)+'<span>返回学习中心</span>','v2-backbtn')}</div><div class="sj-heading"><h1>${esc(l.title)}</h1>${btn('catalog','换个知识点 '+icon('list',17))}</div>
     <p class="sj-origin">${esc(show.slice(0,170))}${show.length>170?'…':''}</p>
     ${prior?`<div class="sj-verdict"><b>正在补基础 · ${esc(l.title)}</b><p>这一步帮助你理解「${esc(prior.title)}」，不改变原来的考试范围。</p>${btn('rejoin','返回「'+esc(prior.title)+'」继续做题 '+next(),'secondary')}</div>`:''}
     ${l.id==='derivative'&&!prior?verdict():''}${prior?'':notes()}${s.otherEdition||s.edition&&!/同济|第?[八8]版/.test(s.edition)||/第?[七7]版|非同济|其他版|第?[六6]版|下册|复旦|不是同济/.test(show+s.material)?'<p class="sj-note">此处只按同济八版上册对照。其他版本请核对标题，勿直接套用编号。</p>':''}
     ${others.length?`<div class="sj-rest">本次还可以看　${others.map(id=>btn('focus:'+id,esc(all[id].title))).join('')}</div>`:''}
     <div class="sj-columns"><div class="sj-main"><section class="sj-tip"><small>同济第八版上册　/　${esc(l.chapter)}</small>
     <h2>${l.id==='derivative'&&s.idHint==='2.2.1'?'华东理工看 2.2.1，贸大看 2.1.1':esc(l.book)}</h2><p>${esc(l.why)}</p>${l.id==='derivative'?'<p>差商的分母是步长。步长必须先不为零，再让它趋近于零。</p>':''}</section>
     ${clip(l)}${prior?'':cross(s.idHint||(l.id==='derivative'?'2.2.1':''),l.id)}
     ${['derivative','tangent'].includes(l.id)?graph():''}
     <section class="sj-explain"><h3>用一个例子想明白</h3><p>${esc(l.explain)}</p>${all[l.prereq]?btn('prep:'+l.prereq,'先补 '+esc(all[l.prereq].title)+next()):''}</section></div>
     <div class="sj-side">${quizCard(l)}${resource(l)}</div></div>
     <div class="sj-bottom">${btn('review',icon('clock',16)+'学习记录')}${btn('print','下载这份复习单 '+icon('save',16),'secondary')}</div></section>`
 }
 function logData(){
   return s.seen.map(id=>{
     const a=s.answers[id],l=all[id];
     const score=i=>a.picks[i]==null?'未做':a.picks[i]===-1?'跳过':a.picks[i]===l.quiz[i].correct?'答对':'答错';
     const c=id==='derivative'?s.challenge:null;
     return {...(c?{初选:c.first,初选秒:c.seconds,核对后确认:c.final||'未确认',确认用时秒:c.elapsed,首次变式:c.firstTransfer||'未做'}:{}),知识点:l.title,摸底:score(0),变式:score(1),点击资源:[...new Set(a.visited)],反馈:a.feedback||'未反馈',本轮用时秒:a.checkTime||null}
   })
 }
 function review(){
   const list=logData();
   modal('本次学习记录',`<p>只记录本页的最近一次练习。点击链接不能证明已观看。用时包含离开页面的时间。</p>
    ${s.challenge?`<p>选课挑战　初选 ${s.challenge.first} → 核对后${s.challenge.final||'未确认'}。首次变式${s.challenge.firstTransfer||'未做'}。</p>`:''}
    ${list.map((r,i)=>`<div class="deco"><b>${esc(r.知识点)}</b>${btn('focus:'+s.seen[i],'回去看')}<p>摸底${r.摸底} · 变式${r.变式} · ${r.反馈}${r.本轮用时秒?' · '+r.本轮用时秒+' 秒':''}</p></div>`).join('')}
    <div class="flow">${btn('export','下载匿名记录','primary')}${btn('purge','清除学习记录','muted')}</div><p>匿名记录不含问题、原文件、学校或姓名。你可以自行决定是否分享。</p>`)
 }
 function handout(){
   const lines=(rows().length?rows():[pick()]).map(l=>[l.title,'同济八版上册 '+l.chapter+' '+l.book,l.why,l.explain,'对外经贸 '+l.video,'配套教辅 '+l.extra,
      Curriculum.clips?.[l.id]?.url||'','练习　'+l.quiz[1].q,l.quiz[1].options.join('　'),'解析　'+l.quiz[1].why].join('\n'));
   saveText('有据-高数复习单.txt',[...lines,...Object.values(sources).map(v=>v.title+'\n'+v.url)].join('\n\n'))
 }
 function page(){
   return `<div class="sj-study v2-page v2-study">${pick()?detail():catalog()+directory()}</div>`
 }
 function draw(spot=''){
   render();
   if(spot){document.querySelector(spot)?.scrollIntoView({block:'nearest'})}
   else window.scrollTo(0,0)
 }
 function act(v,j){
   const l=pick(),a=s.answers[s.focus];
   switch(v){
    case 'challenge':return challenge();
    case 'choose':return choose(j);
    case 'confirmCourse':s.challenge.final=['2.1.1','2.1.2','2.2.1'][Number(j||0)];s.challenge.elapsed=roundTime(Date.now()-s.challenge.start);draw('#miniTest');return;
    case 'tab':s.tab=j;render();return;
    case 'grade':s.grade=j;s.edition='';s.tried=false;s.ids=[];s.idHint='';s.wrong=[];s.other=[];render();return;
    case 'filter':return filter();
    case 'saveFilter':{
      const checked=[...document.querySelectorAll('.sj-subjects input:checked')].map(n=>n.value);
      if(!checked.length)return tip('至少选一门学科。');
      s.subjects=checked;s.edition=$('#studyEdition').value.trim();s.area=$('#studyArea').value.trim();s.tried=false;s.ids=[];s.idHint='';s.wrong=[];s.other=[];render();return
    }
    case 'find':search();display();return;
    case 'focus':s.returnPath=[];focus(j);draw();return;
    case 'prep':if(l&&j===l.prereq){s.returnPath.push(l.id);focus(j);draw()}return;
    case 'rejoin':if(s.returnPath.length){focus(s.returnPath.pop());draw('#miniTest')}return;
    case 'file':$('#pick').value='';$('#pick').click();return;
    case 'detach':s.material='';s.ids=[];s.idHint='';s.tried=false;render();return;
    case 'remote':return remote();
    case 'version':return remote((s.grade==='高中'?['人教A版实验教材必修1','人教A版必修第一册']:['人教七上旧版','人教七上2024版'])[+j]);
    case 'catalog':s.returnPath=[];s.focus='';s.tried=false;s.ids=[];s.idHint='';s.other=[];s.wrong=[];s.mentioned=[];s.restricted=false;s.clash=[];draw();return;
    case 'all':s.ids=[];s.tried=false;s.other=[];s.wrong=[];s.idHint='';s.subjects=['数学'];s.grade='大学';s.edition='';draw('.sj-dir');return;
    case 'review':return review();
    case 'rate':a.feedback=['适合我','跟不上','太简单','打不开'][+j];render();return;
    case 'jump':$('#miniTest')?.scrollIntoView({block:'center'});return;
    case 'practice':if(!a.picks.length&&a.feedback==='太简单')a.picks.push(-1);draw('#miniTest');return;
    case 'print':return handout();
    case 'pick':if(a.picks.length<2){a.picks.push(+j);if(a.picks.length===2){
      a.checkTime=roundTime(Date.now()-a.clock);
      if(s.challenge&&l.id==='derivative')s.challenge.firstTransfer??=+j===-1?'跳过':+j===l.quiz[1].correct?'答对':'答错'
    }}draw('#miniTest');return;
    case 'retry':a.picks=[];a.clock=Date.now();a.checkTime=0;draw('#miniTest');return;
    case 'export':return saveText('有据-匿名学习记录.json',JSON.stringify({版本:'3.0',类型:'本机练习',记录:logData()},null,2),'application/json');
    case 'purge':s=blank();Studio.purgeStudy();draw();box.replaceChildren();return;
   }
 }
 function roundTime(ms){return Math.max(.1,Math.round(ms/100)/10)}
 function display(){if(pick())draw();else{render();document.querySelector('.sj-dir')?.scrollIntoView({block:'start'})}}
 function attach(files){
    const m=files.flatMap(f=>f.pages).join('\n');
    if(!m.trim())return tip('没能读取文字，请直接粘贴复习范围。');
    s.material=m;search();display();if(files.some(f=>f.error))tip('部分文件读取不完整，请核对原文。')
 }
 function resume(full=false){
    if(!s.seen.length)return '';
    return btn('focus:'+(s.focus||s.seen.at(-1)),icon('book',16)+'继续学 '+esc((pick()||all[s.seen.at(-1)]).title))+(full?btn('review','学习记录'):'')
 }
 document.addEventListener('input',e=>{
   if(e.target.id==='studyQ'){s.text=e.target.value;s.startAt||=Date.now()}
   if(e.target.id==='delta'){
     s.step=+e.target.value/100;
     $('#walk').innerHTML=figure(s.step);
     $('#slope').textContent=slope()
   }
 });
 document.addEventListener('keydown',e=>{if(e.target.id==='studyQ'&&(e.metaKey||e.ctrlKey)&&e.key==='Enter'){e.preventDefault();act('find')}});
 document.addEventListener('click',e=>{
   const el=e.target.closest('[data-source]');
   if(el&&view==='study'&&pick())s.answers[s.focus].visited.push(el.dataset.source)
 });
 return {open,page,act,attach,relevant,match,evidence,figure,resume,snapshot:()=>structuredClone(s),restore:t=>{
     const previous=s;
     s=structuredClone(t);
     if(s.startAt&&previous.startAt===s.startAt){
       s.answers=previous.answers;s.seen=previous.seen;s.challenge=previous.challenge
     }
   },
   active:()=>!!pick(),question:()=>s.q||pick()?.title||s.text,key:()=>':'+(s.focus||(s.tried?'found':'catalog'))}
})();
