'use strict';

// 原文只在本页的编辑框内。检查结果只含规则说明和行号，不进入问答、历史或本地存储。
window.Letters = (() => {
  const rules = {
    party: {
      title:'入党申请书', org:'党组织', heading:/^(?:入党|加入中国共产党|入中国共产党)申请书$/,
      sources:[
        ['中国药科大学党委组织部 · 入党申请书撰写说明','https://zzb.cpu.edu.cn/30/11/c12126a208913/page.htm'],
        ['共产党员网 · 入党申请书应有哪些内容？','https://fuwu.12371.cn/2016/05/16/ARTI1463360779131417.shtml']
      ]
    },
    league: {
      title:'入团申请书', org:'团组织', heading:/^(?:入团|加入中国共产主义青年团|加入共青团)申请书$/,
      sources:[
        ['浙江越秀外国语学院 · 入团申请书常见问题解读','https://cafl.zyufl.edu.cn/2024/0322/c2021a64130/pagem.htm'],
        ['上海师范大学天华学院 · 入团申请书书写流程','https://jyx.sthu.edu.cn/3d/40/c224a81216/page.psp']
      ]
    }
  };
  const formats = [
    ['标题','第一行单独写申请书名称。'],
    ['称谓','在标题下另起一行称呼组织，末尾加冒号。'],
    ['正文','称谓后另起一行，写下你自己的内容。'],
    ['结尾','对照本校要求核对结束语和致敬语。'],
    ['署名','在文末署上申请人姓名。'],
    ['日期','在署名下方写明年、月、日。']
  ];
  const limit = 100000;
  const clean = s => s.normalize('NFKC').replace(/[\s\u200b-\u200d\ufeff]/g,'');
  const field = () => document.getElementById('letter-text');
  const root = () => document.getElementById('letter-box');
  const requests = new WeakMap();

  function validDate(s) {
    const date = s.replace(/^(?:申请|落款)?日期:?/,'')
      .replace(/[零〇一二三四五六七八九]/g,c=>String('〇一二三四五六七八九'.indexOf(c==='零'?'〇':c)))
      .replace(/(\d?)十(\d?)/g,(_,a,b)=>(a||'1')+(b||'0'));
    const m = date.match(/^(\d{4})年(\d{1,2})月(\d{1,2})[日号]$/) ||
              date.match(/^(\d{4})[./-](\d{1,2})[./-](\d{1,2})$/);
    if (!m) return false;
    const [y,month,day]=m.slice(1).map(Number);
    const d = new Date(y,month-1,day);
    return d.getFullYear()===y && d.getMonth()===month-1 && d.getDate()===day;
  }

  function inspect(text,kind) {
    const config=rules[kind];
    const lines=text.split('\n').map((s,i)=>({s:clean(s),n:i+1})).filter(r=>r.s);
    if (!lines.length) return [];
    const first=lines[0], last=lines[lines.length-1];
    const title=/^.{0,30}(?:申请书|志愿书)[:。]?$/.test(first.s);
    const candidate=lines[Number(title)];
    const greeting=candidate?.s.match(/^[^:。!?]{0,50}?(党组织|党支部|党总支|党委|党支部委员会|团组织|团支部|团总支|团委|团支部委员会|共青团组织|中国共产主义青年团)([:!。]?)$/);
    const afterHeading=Number(title)+Number(!!greeting);
    const bodyLines=lines.slice(afterHeading);
    const tail=bodyLines.slice(-4);
    const signPattern=/^(?:申请人(?:姓名|签名)?|签名|署名|申请者):?/;
    const bottom=tail.slice().reverse();
    const sign=bottom.find(r=>signPattern.test(r.s));
    const name=sign?.s.replace(signPattern,'')||'';
    const date=bottom.find(r=>/^(?:(?:申请|落款)?日期:?|[\d零〇一二三四五六七八九]{4}(?:年|[-./]))[\d零〇一二三四五六七八九十年月日号./-]{0,18}$/.test(r.s));
    const closing=tail.filter(r=>/^(?:此致[!。,:—-]*|敬礼[!。]*|此致[!。,:—-]*敬礼[!。]*)$/.test(r.s));
    const end=closing[0];
    const boundary=Math.min(...[end,sign,date].map(r=>r?.n??Infinity));
    const body=bodyLines.find(r=>r.n<boundary && /[\p{L}\p{N}]/u.test(r.s) && !/^(?:正文|此处填写正文|略|正文略)$/.test(r.s));
    const rows=[];
    const item=(state,line,msg,where='')=>rows.push({label:formats[rows.length][0],state,line:line.n,msg,where});
    const ok=(line,msg)=>item('found',line,msg);
    const warn=(line,msg,where)=>item('review',line,msg,where);
    const opening=lines[afterHeading-1]||first;
    if (config.heading.test(first.s)) ok(first,'标题与所选类型一致。');
    else if (title) warn(first,'标题与所选类型不一致，请核对是否为“'+config.title+'”。');
    else warn(first,'未找到独立标题，请在开头核对“'+config.title+'”。','前');
    if (!greeting) warn(opening,'未找到单独一行的'+config.org+'称谓。',title?'后':'前');
    else if (!greeting[1].includes(config.org[0])) warn(candidate,'称谓与申请类型可能不符，请核对收件组织。');
    else if (greeting[2]!==':') warn(candidate,'称谓末尾通常用冒号。');
    else ok(candidate,'已找到称谓和冒号。');
    if (body) ok(body,'已找到正文段落，仅检查有无文字。');
    else warn(opening,'称谓和落款之间未找到正文，请检查换行和识别结果。','后');
    if (!end) item('manual',sign||date||last,'请核对结束语。是否需要“此致”“敬礼”，以本校要求为准。',sign||date?'前':'后');
    else if (end.s==='此致' && /^敬礼[!。]*$/.test(closing[1]?.s||'') && closing[1].n<Math.min(sign?.n??Infinity,date?.n??Infinity)) ok(end,'已找到分行的致敬语。');
    else warn(end,'请核对致敬语。若使用“此致”和“敬礼”，通常分两行放在署名前。');
    if (!sign) warn(date||last,'未识别到“申请人”署名行。已单独签名的，请对照原稿确认。',date?'前':'后');
    else if (!name || /^(?:姓名|签名|本人姓名|[xX×某_…]+|[（(【\[].+[）)】\]])$/.test(name) || !/[\p{L}]/u.test(name)) warn(sign,'署名可能为空或仍是占位符，请在原稿签名。');
    else if (/(?:\d{4}年|\d{4}[-./])/.test(name)) warn(sign,'署名和日期可能挤在同一行，请核对换行。');
    else ok(sign,'已找到署名行，请在原稿核对签名。');
    if (!date) warn(last,'未找到完整落款日期，请在署名下方核对年月日。','后');
    else if (!validDate(date.s)) warn(date,'日期不完整或无法识别，请核对年月日是否有效。');
    else if (date!==last) warn(date,'日期后还有文字，请核对日期是否在署名下方。');
    else ok(date,'已识别有效的年月日。');
    return rows;
  }

  function sources(kind) {
    return rules[kind].sources.map(([title,url])=>go(url,esc(title)+icon('open',14),'letter-source')).join('');
  }
  function preview(changed=false) {
    return `<h2>${changed?'文字已修改，请复查':'检查清单'}</h2>
      <p>${changed?'复查后会更新行号和待核对项。':'检查后，点行号可以回到对应位置。'}</p>
      <ol>${formats.map(([k,t],i)=>`<li><span class="letter-mark">${i+1}</span><div><b>${k}</b><p>${t}</p></div></li>`).join('')}</ol>`;
  }
  function page(kind='party') {
    return `<section id="letter-box" class="v2w v2w-letters" data-kind="${kind}">
      <div class="v2-head"><div class="v2-headtxt"><div class="v2-kicker"><i></i><span>材料检查 · 书信规范</span></div><h1>申请书格式检查</h1><p>只核对书信结构，不评价观点，不代写正文。</p></div><div class="v2-headside">
        <div class="letter-switch" role="group" aria-label="申请书类型">${Object.keys(rules).map(k=>B('letters:type:'+k,rules[k].title,'','aria-pressed="'+(kind===k)+'"')).join('')}</div></div>
      </div>
      <div class="letter-grid">
        <div class="letter-left">
          <div class="letter-paper">
            <div class="letter-tools"><label for="letter-text">我的原稿</label>
              ${B('letters:import',icon('attach',16)+'导入文件','text')}${B('letters:clear','清空','muted')}</div>
            <input type="file" id="letter-file" hidden accept=".txt,.md${hosted?',.docx,.pdf,.png,.jpg,.jpeg,.heic':''}">
            <textarea id="letter-text" rows="10" autocomplete="off" autocorrect="off" spellcheck="false" aria-describedby="letter-hint" placeholder="在这里粘贴你本人写的申请书，请保留原稿换行。&#10;&#10;可先隐去姓名等个人信息，保留署名行。"></textarea>
            <div class="letter-tools"><small id="letter-count">0 字</small>${B('letters:check','检查格式'+icon('next',17),'primary')}</div>
            <p id="letter-hint">${hosted?'单个 TXT、MD、DOCX、PDF 或图片，最大 24 MB。':'可导入 TXT、MD。启动本机服务后可读 DOCX、PDF 和图片。'}</p>
            <p id="letter-note" role="status"></p>
          </div>
          <p class="letter-local">${icon('lock',15)}<span>只在本机处理，离开本页即清空。改动不会写回原文件。</span></p>
        </div>
        <div class="letter-right"><div id="letter-result" tabindex="-1" aria-live="polite">${preview()}</div>
          <div class="letter-references"><h3>格式依据</h3><div id="letter-links">${sources(kind)}</div>
          <p>各校规定可能不同。居中、顶格、手写和纸张要求请按本校最新通知核对。</p></div>
        </div>
      </div>
    </section>`;
  }

  function edited() {
    const el=field(), box=root();
    const chars=el.value.replace(/\s/g,'').length;
    $('#letter-count').textContent=chars+' 字'+(chars?' · '+el.value.split('\n').length+' 行':'');
    if (box.hasAttribute('data-checked')) {
      box.removeAttribute('data-checked');
      $('#letter-result').innerHTML=preview(true);
      $('#letter-box [data-act="letters:check"]').textContent='重新检查';
    }
  }
  function check() {
    const box=root(), el=field();
    if (el.readOnly) return;
    if (el.value.length>limit) return tip('文字超过 10 万字符，请只保留一份申请书。');
    const rows=inspect(el.value,box.dataset.kind);
    if (!rows.length) {el.focus();return tip('请先粘贴或导入你本人的申请书。')}
    const count=rows.filter(r=>r.state==='review').length;
    const previous=box.dataset.previous;
    const status=count?count+' 项待核对':'未发现明显结构缺漏';
    const report=$('#letter-result');
    report.innerHTML=`<h2>${status}</h2><p>${previous!==undefined?'上次 '+previous+' 项待核对。':''}点行号回到原稿，修改后可重新检查。</p>
      <ol>${rows.map(r=>`<li class="letter-${r.state}"><span class="letter-mark">${r.state==='found'?icon('check',14):r.state==='manual'?'?':'!'}</span>
        <div><b>${r.label}</b><small>${r.state==='found'?'已识别':r.state==='manual'?'手动确认':'待核对'}</small>
          ${B('letters:line:'+r.line,'第 '+r.line+' 行'+r.where+icon('arrow',12),'text','aria-label="定位'+r.label+'到第'+r.line+'行"')}
          <p>${esc(r.msg)}</p></div></li>`).join('')}</ol>`;
    box.dataset.previous=String(count);
    box.dataset.checked='1';
    $('#letter-box [data-act="letters:check"]').textContent='重新检查';
    report.focus({preventScroll:true});
    if (report.getBoundingClientRect().top<0 || report.getBoundingClientRect().top>innerHeight*0.55) report.scrollIntoView({block:'start'});
  }

  async function read(file) {
    const el=field(), box=root();
    if (!el || !file || el.readOnly) return;
    if (el.value.trim()) return tip('为保留当前原稿，请先清空再导入。');
    const ext=file.name.split('.').pop().toLowerCase();
    const plain=/^(txt|md)$/.test(ext);
    if (!plain && (!hosted || !/^(docx|pdf|png|jpe?g|heic)$/.test(ext))) return tip('暂不支持这种格式，请改为粘贴文字。');
    if (file.size>24*1024*1024) return tip('请导入不超过 24 MB 的文件。');
    const controller=new AbortController();
    requests.set(box,controller);
    const timeout=setTimeout(()=>controller.abort(),60000);
    const note=$('#letter-note');
    el.readOnly=true;
    note.textContent='正在本机读取，点清空可取消。';
    try {
      let text;
      if (plain) text=await file.text();
      else {
        const body=new FormData();
        body.append('files',file,'letter.'+ext);
        const res=await fetch('/api/scan',{method:'POST',mode:'same-origin',redirect:'error',cache:'no-store',signal:controller.signal,headers:{'X-Youju':'local'},body});
        if (!res.ok) throw Error();
        const doc=(await res.json()).files?.[0];
        if (!doc?.pages?.length || doc.error) throw Error();
        text=doc.pages.join('\n');
      }
      if (!box.isConnected || controller.signal.aborted) return;
      if (text.length>limit) {note.textContent='超过 10 万字符，请只粘贴一份申请书。';return}
      if (!text.trim() || /[\x00\ufffd]/.test(text)) throw Error();
      el.value=text;
      note.textContent='已读入本页。请对照原稿确认文字、换行和页数，再点检查。';
      edited();
    } catch {
      note.textContent='没有读到完整文字，请检查文件，或直接粘贴原稿。';
    } finally {
      clearTimeout(timeout);
      requests.delete(box);
      if (controller.signal.aborted) note.textContent='读取已取消，请重试或粘贴原稿。';
      el.readOnly=false;
    }
  }

  function clear() {
    const box=root();
    if (!box) return;
    requests.get(box)?.abort();
    field().value='';
    box.outerHTML=page(box.dataset.kind);
  }
  function act(v,j) {
    const box=root(), el=field();
    if (!box) return;
    if (v==='check') return check();
    if (v==='clear') {clear();tip('已清空本页原稿和检查结果。');return}
    if (v==='import') {
      if (el.readOnly) return;
      if (el.value.trim()) return tip('为保留当前原稿，请先清空再导入。');
      return $('#letter-file').click();
    }
    if (v==='type' && ['party','league'].includes(j) && box.dataset.kind!==j) {
      const checked=box.hasAttribute('data-checked');
      box.dataset.kind=j;
      delete box.dataset.previous;
      box.querySelectorAll('.letter-switch button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.act==='letters:type:'+j)));
      $('#letter-links').innerHTML=sources(j);
      if (checked) check();
    }
    if (v==='line' && box.hasAttribute('data-checked')) {
      const lines=el.value.split('\n'), index=Number(j)-1;
      if (!lines[index]) return;
      const start=lines.slice(0,index).reduce((n,s)=>n+s.length+1,0);
      el.focus({preventScroll:true});
      el.setSelectionRange(start,start+lines[index].length);
      el.scrollIntoView({block:'center'});
    }
  }
  document.addEventListener('input',e=>{if(e.target.id==='letter-text') edited()});
  document.addEventListener('change',e=>{
    if (e.target.id!=='letter-file') return;
    const file=e.target.files[0];
    e.target.value='';
    if (file) read(file);
  });
  window.addEventListener('pagehide',clear);
  return {page,act};
})();
