'use strict';
// The two text areas and the question never enter the search request.
window.Proof=(()=>{
  const engines={public:'公开搜索',dashscope:'通义联网搜索',deepseek:'DeepSeek 联网搜索'};
  const button=(op,label,cls='text',extra='')=>B('proof:'+op,label,cls,extra);
  const node=id=>document.getElementById('pf-'+id);
  const draw=()=>{if(view==='proof')render()};
  const field=(s,max=600)=>String(s??'').slice(0,max);
  const unique=list=>Array.from(new Set(list));
  let channels=['public'], checking=false, request=null, state;
  const risky=/https?:|www\.|@|(?:\d[ ._-]*){7,}|(?:sk|ak|pk)[_-][\w-]{5,}|(?:密码|密钥|姓名|学号|手机号|电话|身份证|微信号|邮箱|住址|我叫|api[ _-]?key|bearer)/i;
  function suggest(question){
    // A suggestion, not a guarantee of anonymity. Never derive this from an attachment.
    const parts=question.slice(0,1400).replace(/https?:\/\/\S+|www\.\S+|\S+@\S+|[\w-]{20,}/gi,' ')
      .split(/[。！？?!,，；;、\n]+/).filter(p=>!risky.test(p)&&!/^\s*(?:我是|本人|我的名字)/.test(p));
    return parts.join(' ').replace(/(?:请问|请帮我|帮我|想了解|我想知道|能不能帮忙|能否帮忙|帮忙|查一查|查一下|一下子|谢谢|是否属实|是真的吗|有哪些|在哪里|在哪儿)/g,' ')
      .replace(/[“”‘’《》：:（）()]/g,' ').trim().replace(/\s+/g,' ').slice(0,72).trim();
  }
  function blank(q='',material='',second=''){
    return {q,initial:material,keywords:suggest(q),engine:'public',left:material,right:second,initial2:second,
      leftSource:null,rightSource:null,compared:!!material.trim(),busy:false,error:'',result:null};
  }
  state=blank();
  function stop(){
    if(request)request.abort();
    request=null;
    state.busy=false;
  }
  function open(q='',material='',second=''){
    q=String(q??'');material=String(material??'');
    if(state.q!==q||state.initial!==material||state.initial2!==second){stop();state=blank(q,material,second)}
    loadChannels();
  }
  // This object is intended for the app's in-memory navigation only.
  function snapshot(){return {...state,busy:false}}
  function restore(s){
    stop();
    state=s&&typeof s.q==='string'?{...blank(),...s,busy:false}:blank();
    loadChannels();
  }
  async function loadChannels(){
    if(!hosted||checking)return;
    checking=true;
    try{
      const r=await fetch('/api/status',{cache:'no-store'});
      if(!r.ok)return;
      const options=(await r.json()).evidenceEngines;
      channels=['public',...['dashscope','deepseek'].filter(k=>Array.isArray(options)&&options.includes(k))];
      if(!state.busy&&!channels.includes(state.engine))state.engine='public';
      // Leave drafts, keyboard focus and any open details intact.
      if(view==='proof'&&node('channels')&&!state.busy){
        node('channels').innerHTML=channelChoice();
        updateNotice();
      }
    }catch{/* Local comparison remains available. */}
    finally{checking=false}
  }
  function channelChoice(){
    if(!hosted)return '<span>离线使用</span>';
    if(channels.length===1)return '<span>公开搜索</span>';
    return '<select aria-label="搜索渠道" id="pf-engine" '+(state.busy?'disabled':'')+'>'+
      channels.map(k=>'<option value="'+k+'" '+(state.engine===k?'selected':'')+'>'+engines[k]+'</option>').join('')+'</select>';
  }
  function notice(){
    if(!hosted)return '当前页面没有连接本机检索服务。下方可以直接对照材料。';
    if(risky.test(state.keywords))return '关键词里可能含有个人信息或网址，请删掉后再查。';
    if(state.engine!=='public')return '将关键词发给所选云服务，可能消耗额度。未取得来源时可手动切换公开搜索。';
    return '360 搜索接收上框关键词，必应接收主题词或关键词。不传附件，请先删去个人信息。';
  }
  function updateNotice(){
    if(node('notice'))node('notice').textContent=notice();
  }
  function searchBox(){
    return `<section class="pf-paper pf-search">
      <div class="pf-row"><label for="pf-keywords">查公开资料</label><div id="pf-channels">${channelChoice()}</div></div>
      <div class="pf-query"><input type="text" id="pf-keywords" aria-label="将要联网发送的关键词" aria-describedby="pf-notice"
        value="${esc(state.keywords)}" maxlength="160" placeholder="学校全称、学年、具体事项" autocomplete="off" spellcheck="false" ${state.busy?'readonly':''}>
        ${hosted?(state.busy?button('cancel','停止等待','secondary'):button('search','确认并联网查 '+icon('next',17),'primary')):'<span class="pf-reminder">本地服务版可联网</span>'}</div>
      <div class="pf-hint">${icon('lock',15)}<span id="pf-notice">${notice()}</span></div>
      ${!hosted?'<p class="pf-reminder">当前为离线体验：下方「两份材料对照」可直接粘贴使用；联网检索与读取网页原文请在 Mac 本地服务版运行，或查看演示视频中的对应演示。</p>':''}
      ${state.error?`<p class="pf-warn" role="alert">${esc(state.error)}</p>`:''}
      ${state.busy?'<div class="pf-progress" role="status"><progress aria-label="检索中"></progress>正在查找公开资料，收集可打开的原文…</div>':''}
    </section>`;
  }
  async function search(){
    if(state.busy||!hosted)return;
    const q=(node('keywords')?.value??state.keywords).trim();
    if(q.length<2||q.length>160||risky.test(q)){
      node('keywords')?.focus();
      return tip(risky.test(q)?'请先删去个人信息、长串数字或网址。':'请填写 2 至 160 字的公开关键词。');
    }
    const engine=channels.includes(state.engine)?state.engine:'public';
    const current=new AbortController();
    request=current;
    state.keywords=q;state.error='';state.result=null;state.busy=true;draw();
    const timer=setTimeout(()=>current.abort(),72000);
    try{
      const r=await fetch('/api/evidence',{method:'POST',headers:{'Content-Type':'application/json','X-Youju':'local'},
        signal:current.signal,body:JSON.stringify({q,engine})});
      const data=await r.json();
      if(request!==current)return;
      if(!r.ok){state.error=field(data?.error)||'检索服务暂不可用。请稍后重试。';return}
      if(!Array.isArray(data?.sources))throw new Error();
      state.result={q,engine:field(data.engine,120)||engines[engine],status:field(data.status),sources:data.sources};
    }catch{
      if(request===current)state.error=current.signal.aborted?'等待超时，未收到完整结果。请稍后重试。':'没有收到有效检索结果。请检查本机服务或稍后重试。';
    }finally{
      clearTimeout(timer);
      if(request===current){request=null;state.busy=false;draw()}
    }
  }
  function link(raw){
    try{
      const u=new URL(raw);
      if(!/^https?:$/.test(u.protocol)||u.username||u.password)return null;
      return u;
    }catch{return null}
  }
  // Keep every returned candidate in the audit list, including unread and repeated pages.
  function classify(sources,query=''){
    const urls=new Set(),texts=new Set(),chosen=[];
    const grade=/高中|高考|高[一二三]/.test(query)?'high':/初中|初[一二三]|七年级|八年级|九年级/.test(query)?'middle':/小学|[一二三四五六]年级/.test(query)?'primary':'';
    const topicWords=query.replace(/高中|初中|小学|大学|高等数学|高数|同济|高[一二三]|初[一二三]|[一二三四五六]年级|高考|数学|教材|目录|知识点|网课|课程|教辅|练习|版本|查找|公开资料|第?[一二三四五六七八九十0-9]+版|上册|下册|必修|选修/g,' ').split(/\s+/).filter(x=>x.length>=2);
    const all=sources.map((s,i)=>{
      const url=link(s?.url),snippet=String(s?.snippet??'').trim();
      const item={i,url,snippet,title:field(s?.title,280).trim()||url?.hostname||'缺少标题',
        reason:field(s?.reason),channel:field(s?.channel,90),date:field(s?.date,60),read:s?.read===true,entry:s?.kind==='entry'};
      const text=(item.title+' '+snippet).toLowerCase(),key=url?.href.split('#')[0],excerpt=snippet.replace(/\s+/g,'');
      const gradeMatch=!grade||(grade==='high'?/高中|高考|高[一二三]|必修|选修/.test(text):grade==='middle'?/初中|七年级|八年级|九年级|初[一二三]/.test(text):/小学|[一二三四五六]年级/.test(text));
      const topicMatch=!topicWords.length||topicWords.some(word=>text.includes(word.toLowerCase()));
      if(!url)item.note='地址无效';
      else if(item.entry)item.note='导航入口，未作为原文';
      else if(grade&&!gradeMatch)item.note='学段未核实，不列为匹配原文';
      else if(topicWords.length&&!topicMatch)item.note='主题未命中，不列为匹配原文';
      else if(!item.read)item.note='未读到原文';
      else if(!snippet)item.note='没有可展示的原句';
      else if(urls.has(key)||texts.has(excerpt))item.note='与前面材料重复';
      else if(chosen.length>=6)item.note='已列出前 6 篇原文';
      else{
        item.note='列入原文';chosen.push(item);urls.add(key);texts.add(excerpt);
      }
      return item;
    });
    return {all,chosen};
  }
  function highlight(text,terms){
    const clean=unique(terms.filter(Boolean)).sort((a,b)=>b.length-a.length).slice(0,40);
    if(!clean.length)return esc(text);
    const re=new RegExp('('+clean.map(t=>t.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|')+')','gi');
    return text.split(re).map((part,i)=>i%2?'<mark>'+esc(part)+'</mark>':esc(part)).join('');
  }
  function meta(item){
    return [item.url?.hostname,item.date?'发布于 '+item.date:'',item.channel].filter(Boolean).map(esc).join(' · ');
  }
  function sourceRow(item,q){
    const terms=q.split(/\s+/g).filter(s=>s.length>=2).concat(q.match(/20\d{2}|奖学金|助学金|申请|补贴|申报|报名|复试|保研|竞赛|截止|缴费|学费|学分|条件|通知|推免|报名表|综测|转专业|选课|考试|高数|校园网/g)||[]);
    const host=item.url.hostname,sector=/\.edu(?:\.cn)?$/.test(host)?'教育机构域名':/\.gov(?:\.cn)?$/.test(host)?'政府域名':'公开网页';
    const match=unique(terms.filter(t=>item.snippet.includes(t))).slice(0,3).join('、');
    const anchor=item.snippet.split(/[。\n…]/).map(t=>t.trim()).find(t=>t.length>=10);
    const url=anchor&&!item.url.hash?item.url.href+'#:~:text='+encodeURIComponent(anchor.slice(0,34)):item.url.href;
    return `<article class="pf-source">
      <div class="pf-row"><small>${meta(item)}</small>${go(url,'打开原文 '+icon('open',16),'text')}</div>
      <h3>${esc(item.title)}</h3>
      <blockquote>${highlight(item.snippet,terms.concat(pickTokens(item.snippet)))}</blockquote>
      <div class="pf-row"><small>${sector} · ${esc(item.reason)}${match?' · 原文含“'+esc(match)+'”':''}</small>${button('quote-'+item.i,icon('plus',15)+'加入对照')}</div>
    </article>`;
  }
  function results(data){
    const {all,chosen}=classify(data.sources,data.q);
    return `<section class="pf-paper pf-results">
      <div class="pf-row"><h2>${chosen.length?'读到 '+chosen.length+' 篇原文':'暂时没有可引用的原文'}</h2><small>${esc(data.engine)}</small></div>
      <p>检索词「${esc(data.q)}」${data.status?' · '+esc(data.status):''}</p>
      <p class="pf-reminder">${chosen.length?'已读不代表已证实。请对照发布单位、适用年份和对象，再判断是否适合自己。':'可以改用学校全称或文件题名，或把手头的两份通知贴到下方核对。'}</p>
      ${chosen.map(s=>sourceRow(s,data.q)).join('')}
      ${all.length?`<details class="pf-audit" ${chosen.length?'':'open'}><summary>全部候选与筛选原因（${all.length}）</summary>
        ${all.map(s=>`<div class="pf-candidate"><b>${s.url?go(s.url.href,esc(s.title)+icon('open',14)):esc(s.title)}</b>
          <small>${meta(s)}</small>
          <p><strong>${s.note}</strong>${s.reason?' · '+esc(s.reason):''}</p>
          ${!s.read&&s.snippet?`<p>搜索摘要 · ${esc(s.snippet)}</p>`:''}</div>`).join('')}</details>`:''}
    </section>`;
  }
  const rules=[
    ['日期与时间',/(?:20\d{2}\s*年\s*)?\d{1,2}\s*月\s*\d{1,2}\s*[日号]?|20\d{2}\s*[-./]\s*\d{1,2}\s*[-./]\s*\d{1,2}|20\d{2}(?:年(?:度)?|级|届)|(?:本|下|这)?(?:周|星期)[一二三四五六日天]|今日|明日|今天|明天|\d{1,2}\s*(?:[:：]\s*\d{2}|[点时](?:\s*\d{1,2}\s*分?|半)?)/g],
    ['金额与费用',/[￥¥]\s*\d[\d,]*(?:\.\d+)?(?:万?元)?|(?:\d[\d,]*(?:\.\d+)?|[零一二三四五六七八九十百千两]+)\s*(?:万?元|块钱)(?:\s*[/／]\s*[人月天次年])?|免费|免收|免缴|不收费|全额减免/g],
    ['适用条件',/仅限|限于|不适用|适用于?|不得|不含|不包括|不超过|不高于|不低于|不少于|至少|至多|必须|应当|须|无需|需提供|符合|方可|除外|除.+?外|所有|全体|在校生|本科生?|研究生|专科生?|硕士|博士|全日制|非全日制|新生|毕业生|队长|负责人|\d+(?:\.\d+)?\s*(?:%|％|学分|人|名|岁|分以上|分以下|MB|GB)/gi]
  ];
  function pickTokens(text){return rules.flatMap(([,re])=>text.match(re)||[])}
  function extract(text,re){
    const rows=[];
    text.split(/\r?\n/).forEach((line,index)=>{
      for(const part of line.match(/[^。！？；!?;]+[。！？；!?;]?/g)||[]){
        const matches=part.match(re);
        if(matches)rows.push({line:index+1,text:part.trim(),tokens:unique(matches)});
      }
    });
    return rows;
  }
  const same=(a,b)=>a.length===b.length&&a.every(v=>b.includes(v));
  function excerpts(rows,id){
    if(!rows.length)return '<p class="pf-empty">未识别到相应表述</p>';
    const row=r=>`<p><small>${id} · 第 ${r.line} 行</small>${highlight(r.text,r.tokens)}</p>`;
    return rows.slice(0,3).map(row).join('')+(rows.length>3?`<details><summary>其余 ${rows.length-3} 句</summary>${rows.slice(3).map(row).join('')}</details>`:'');
  }
  function comparison(){
    const both=state.left.trim()&&state.right.trim();
    const sections=rules.map(([label,re],k)=>{
      const left=extract(state.left,re),right=extract(state.right,re);
      if(!left.length&&!right.length)return '';
      const values=rows=>unique(rows.flatMap(r=>k===2?[r.text]:r.tokens.map(t=>t.replace(/\s+/g,''))));
      const a=values(left),b=values(right);
      const different=both&&!same(a,b);
      const badge=!both?'单份摘录':!a.length?'仅 B 识别到':!b.length?'仅 A 识别到':different?(k===2?'条件原句不同':'识别到的值不同'):(k===2?'条件原句相同':'识别到的值相同');
      return `<section class="pf-category"><div class="pf-row"><h3>${label}</h3><span class="${different?'pf-different':''}">${badge}</span></div>
        <div class="${both?'pf-pair':''}">${both||state.left.trim()?'<div>'+excerpts(left,'A')+'</div>':''}${both||state.right.trim()?'<div>'+excerpts(right,'B')+'</div>':''}</div></section>`;
    }).join('');
    return `<div id="pf-comparison" role="status">${sections?'<p class="pf-reminder">按原文用词提取，可能漏掉特殊写法。差异可能来自不同批次或对象，请回看上下文。</p>'+sections:'<p class="pf-reminder">暂未识别到日期、金额或适用条件。请补充包含具体要求的原段落。</p>'}</div>`;
  }
  function editor(key,id){
    const src=state[key+'Source'],url=src&&link(src.url);
    return `<div><div class="pf-row"><label for="pf-${key}">材料 ${id}</label>
      <span id="pf-${key}-src">${url?go(url.href,'摘自 '+esc(url.hostname)+icon('open',14),'text'):''}</span></div>
      <textarea spellcheck="false" autocomplete="off" id="pf-${key}" rows="4" placeholder="${id==='A'?'粘贴第一份通知或一条说法':'粘贴另一份通知或相关原文'}">${esc(state[key])}</textarea></div>`;
  }
  function localBox(){
    return `<section class="pf-paper pf-local">
      <div class="pf-row"><h2>对照两份材料</h2><small>${icon('lock',14)} 仅在本机</small></div>
      <p>把两段话并排核对，找出日期、金额和适用条件的差异。只有一份也能摘出关键句。</p>
      <div class="pf-pair">${editor('left','A')}${editor('right','B')}</div>
      <div class="pf-actions">${button('compare',icon('layer',16)+'提取并对照','secondary')}</div>
      <div id="pf-local-output">${state.compared?comparison():''}</div></section>`;
  }
  function page(){
    return `<div class="pf-wrap">${searchBox()}${state.result?results(state.result):''}${localBox()}</div>`;
  }
  function showComparison(){
    const output=node('local-output');
    if(!output)return;
    state.compared=true;
    output.innerHTML=comparison();
    output.scrollIntoView({block:'nearest'});
  }
  function act(action){
    if(action==='search')return search();
    if(action==='cancel'){stop();state.error='已停止等待。已经发出的检索无法撤回。';draw();return}
    if(action==='compare'){
      for(const key of ['left','right'])state[key]=node(key)?.value??state[key];
      if(!state.left.trim()&&!state.right.trim()){node('left')?.focus();return tip('先粘贴一段原文。')}
      return showComparison();
    }
    if(action.startsWith('quote-')){
      const item=state.result?.sources[Number(action.slice(6))];
      if(!item?.read||!item.snippet)return;
      const key=!state.left.trim()?'left':!state.right.trim()?'right':'';
      if(!key)return tip('两栏已有内容，请先清空想替换的一栏。');
      if([state.left.trim(),state.right.trim()].includes(item.snippet.trim()))return tip('这段原句已在对照栏里。');
      state[key]=item.snippet;state[key+'Source']={url:item.url,title:item.title};
      state.compared=true;draw();node(key)?.scrollIntoView({block:'center'});
    }
  }
  document.addEventListener('input',e=>{
    if(view!=='proof')return;
    const id=e.target.id;
    if(id==='pf-keywords'){state.keywords=e.target.value;updateNotice()}
    if(id==='pf-left'||id==='pf-right'){
      const key=id.slice(3);
      state[key]=e.target.value;state[key+'Source']=null;state.compared=false;
      node(key+'-src').textContent='';node('local-output').replaceChildren();
    }
  });
  document.addEventListener('change',e=>{
    if(view==='proof'&&e.target.id==='pf-engine'&&channels.includes(e.target.value)){
      state.engine=e.target.value;updateNotice();
    }
  });
  return {open,page,act,snapshot,restore,classify};
})();
