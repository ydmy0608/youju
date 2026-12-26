'use strict';
// These are scoped replays. Each conclusion is recalculated from the active edition and evidence.
const Lessons=(()=>{
 const refs={
   talk:['湖南科技大学 · 2017 年讲座报道','https://xg.hnust.edu.cn/xwgg/xgdt/458b6dfb140e452eb6894734e5a20698.htm'],
   psy:['北大心理与认知科学学院 · 第一节及文末','https://psy.pku.edu.cn/xwzx/tzgg/31221ca2d105493bbbe68c36eb105e57.htm'],
   ele:['北大电子学院 · 第三、四节','https://ele.pku.edu.cn/info/1232/5195.htm'],
   old:['9 月原通知 · 参赛对象、作品类别与时间安排','https://eng.nbu.edu.cn/info/1381/59023.htm'],
   add:['11 月补充通知 · 第一、二、四、五节','https://eng.nbu.edu.cn/info/1381/61673.htm'],
   rule:['中南民族大学 · 2026 校赛通知','https://www.scuec.edu.cn/cxcy/info/1022/2920.htm'],
   jd:['重庆交通大学 · 京东杯校园赛通知','https://news.cqjtu.edu.cn/info/1024/69200.htm'],
   ai:['ChatGPT 深度研究说明','https://help.openai.com/en/articles/10500283-deep-research-in-chatgpt'],
   race:['赛链竞赛管理介绍','https://www.racelink.cn/competition']
 };
 const ref=id=>go(refs[id][1],refs[id][0]+' '+icon('open',14),'ls-ref');
 const btn=(v,s,cl='',extra='')=>B('lesson:'+v,s,cl,extra);
 const choices=(title,k,options,cur)=>`<div class="ls-set" role="group" aria-label="${title}"><strong>${title}</strong><div>${options.map((s,i)=>btn(k+':'+i,s,'ls-opt','aria-pressed="'+(i===cur)+'"')).join('')}</div></div>`;
 const row=(head,text,tone='')=>`<div class="ls-row ${tone}">${icon(tone==='ls-warn'?'info':tone==='ls-ok'?'check':'file',18)}<div><b>${head}</b><p>${text}</p></div></div>`;
 let tab='exam',college=0,year=0,proof=0,extra=false,ppt=false,submitted=false;
 function exam(){
   const psy=college===0;
   return `<div class="ls-grid"><section class="ls-problem">
     <p class="ls-tag">张雪峰公开建议核验　/　复试信息</p>
     <h2>3 月 18 日下午四点寄出，来得及吗？</h2>
     <p>假设你在校外，参加北京大学硕士统考复试。把目标学院换一下，看看同一张快递单能证明什么。</p>
     ${choices('复试年份','year',['2026 年','2027 年'],year)}
     ${choices('目标学院','college',['心理与认知科学学院','电子学院'],college)}
     ${choices('模拟物流记录','proof',['3 月 18 日 16:00 寄出','3 月 19 日 10:00 签收'],proof)}
    </section><section class="ls-sheet" aria-live="polite">
    ${year?`<h2>先停一下，这里只有上一届的规则</h2><p>切换年份后，已撤回上一届的时间和材料要求。当前案例没有收录该院 2027 年细则，无法判断这份快递是否按时送达。</p>${btn('year:0','回看 2026 年的依据','secondary')}`:
     `<h2>${proof?(psy?'到件晚了，寄出时间不能代替签收时间':'按时到件了，还有缴费要核对'):'仅凭寄出记录，无法确认按时送达'}</h2>
     ${row(psy?'3 月 18 日 17:00 前送达':'3 月 23 日中午 12:00 前寄达',
       proof?(psy?'模拟签收比截止时间晚了 17 小时。请联系学院核实处理办法。':'模拟签收早于该院规定的寄达期限。还要核实是否使用指定快递及材料是否齐全。'):
       (psy?'离截止只有 1 小时。校外同学须使用顺丰寄送，需核对实际到件时间。':'学院要求顺丰寄达。运单只能证明已经寄出，需再看签收时间。'),proof&&!psy?'ls-ok':'ls-warn')}
     ${row(psy?'同一时限还要发邮件':'3 月 20 日上午 11:00 前还要缴费',
       psy?'《诚信复试承诺书》和《知情同意承诺书》要打印、亲笔签字，扫描或拍照后按要求发邮件。':'复试费需在线缴纳。纸质材料按时寄到，也不能证明已经缴费。')}
     ${ref(psy?'psy':'ele')}<p class="ls-note">这里只练习寄达时间和一个容易漏掉的环节，完整要求请读学院原文。</p>`}
    </section></div>
    <section class="ls-source"><h3>这条建议从哪里来？</h3><p>湖南科技大学的讲座报道记录了张雪峰的建议，进入复试后要重点看报考专业所在学院的通知。我们用两所学院的细则做了这道练习。题目和判断由《有据》独立制作，讲者未参与或推荐本产品。</p>${ref('talk')}</section>`
 }
 function nbu(){
   return `<div class="ls-grid"><section class="ls-problem">
     <p class="ls-tag">宁波大学力学与工程科学学院　/　2026 年历史案例</p>
     <h2>已经准备了三份文件，还会漏交吗？</h2>
     <p>你按原通知准备了申报书、项目作品和作品汇总表。现在收到一份补充通知，还得改什么？</p>
     ${choices('正在对照的通知','notice',['9 月 12 日原通知','加入 11 月 7 日补充通知'],Number(extra))}
     ${choices('院赛邮件附件','ppt',['原来的三份','另附答辩 PPT'],Number(ppt))}
     ${choices('校赛系统模拟状态','submitted',['已上传，仍显示还未提交','已正式提交，待学院审核'],Number(submitted))}
   </section><section class="ls-sheet" aria-live="polite">
     <h2>${!extra?'原通知只写到月份':!ppt?'院赛邮件还缺一份答辩 PPT':!submitted?'材料齐了，系统仍要正式提交':'两处提醒已处理，仍需确认送达和审核'}</h2>
     ${!extra?`${row('院赛在 11 月中旬交件','原通知列出申报书、项目作品和作品汇总表。三项在模拟清单里都有，还不能确认最新要求。')}
     ${row('校赛在 11 月下旬提交','这份通知没有明确学生最后的操作时刻。加入补充通知后再看。')}
     ${btn('notice:1','加入补充通知，重新核对','primary')}`:
     `${row('院赛邮件 · 11 月 22 日前',ppt?'申报书、答辩 PPT、作品汇总表都在模拟附件中。请确认发送记录。':'邮件清单改为申报书、答辩 PPT、作品汇总表。项目作品不能代替 PPT，校赛仍要使用作品文档。',ppt?'ls-ok':'ls-warn')}
     ${row('学生正式提交 · 11 月 24 日 24:00 前',submitted?'模拟状态已更新。学院审核和推荐结果需另外确认。':'保存、上传和导出都不等于正式提交。还显示“还未提交”时，请回到系统预览并提交。',submitted?'ls-ok':'ls-warn')}
     ${row('学院推荐 · 11 月 25 日 24:00 前','这一天由学院审核推荐，学生不能把它当成自己的提交期限。')}
     ${ref('add')}`}
     ${row(extra?'沿用原规则 · 参赛资格':'原通知 · 参赛资格',extra?'自然科学类学术论文仍限本科生。补充通知更新了申报方式和时间，其余资格要求继续查原通知。':'自然科学类学术论文限本科生。')}
     ${ref('old')}
   </section></div><p class="ls-note">只回放本次竞赛的部分易错点，不检查其他资格及附件，也未连接校赛后台。</p>`
 }
 function page(){
    return `<div class="ls-root v2-page v2-learn"><div class="v2-head"><div class="v2-headtxt"><div class="v2-kicker"><i></i><span>经验验证 · 情境回放</span></div><h1>经验验证室</h1><p>这里是两组可改变条件的情境回放，观察往届建议何时失效；想验证自己的问题，可直接拿新通知对照或检查自己的材料。</p></div><div class="v2-headside">${B('library','更多往届案例 '+icon('next',16),'secondary')}</div></div>
     <div class="flow v2-learnactions">${B('pair','拿新通知亲手对照 '+icon('next',15),'secondary')}${B('tools','检查我的材料 '+icon('next',15),'text')}</div>
         <div class="ls-tabs">${['exam','nbu'].map((id,i)=>btn(id,['复试材料寄达','竞赛补充通知'][i],'ls-tab','aria-pressed="'+(tab===id)+'"')).join('')}</div>
    ${tab==='nbu'?nbu():exam()}</div>`
 }
 function about(){
   return `<div class="ls-root ls-about v2-aboutcompare">
    <h2 class="v2-sec-h2">两个“报名成功”，为什么还要再查？</h2>
    <p>学校可能要求跨平台信息一致，或要求匿名评审稿隐去身份。上传两份回执或一份稿件，《有据》会定位可疑的行和页。你可以回看原文，再换一版材料复查。</p>
    <div class="ls-products">
    <section><h2>赛链</h2><p>学校如何组织比赛？</p><ul><li>按赛事配置报名模板</li><li>报名、审核、评审和认定</li><li>设置奖励学分规则</li></ul>${ref('race')}</section>
    <section><h2>通用 AI 深度研究</h2><p>多份资料讲了什么？</p><ul><li>上传文件并指定网站</li><li>对照多个来源</li><li>生成带引用的研究报告</li></ul>${ref('ai')}</section>
    <section class="ls-focus"><h2>有据</h2><p>我这份材料哪里需要改？</p><ul><li>同屏标出回执差异与状态冲突</li><li>在本机定位匿名稿的可疑页</li><li>更换材料后显示变化</li></ul>${B('desk','试一次回执比对 '+icon('next',16),'text')}${B('blind','检查一份匿名稿 '+icon('next',16),'text')}</section></div>
    <p class="ls-note">这里对照的是各产品公开说明和本版可操作的功能。暂未完成同条件真人对测，无法判断谁更快或更准确。</p>
    <section class="ls-source"><h3>这份检查真的帮你少漏一项吗？</h3><p>四组模拟回执，自己看两组，用有据看两组。看完再对答案，记录漏看、误报和耗时。无需填写身份，数据只在本机生成。</p>${go('trial.html','参加一次独立试用 '+icon('next',16),'primary')}</section>
    <div class="ls-grid"><section class="ls-source"><h3>可以回查的校规</h3><p>两所学校、两种交件要求。仅用于对应学校与届次，请先确认是否适用。</p>${ref('rule')}${ref('jd')}</section>
    <section class="ls-source"><h3>体验与费用</h3><p>开发者提供的体验环境免费，调用费用由开发者承担。独立安装包不含授权。两项材料检查无需模型，智能问答可发送问题与经确认的摘录。联网查证单独确认关键词。</p>${B('privacy','查看隐私说明','text')}</section></div>
   </div>`
 }
 function act(v,j){
   if(v==='exam'||v==='nbu'){tab=v;view='learn';render();window.scrollTo(0,0);return}
   if(v==='year')year=Number(j);
   if(v==='college')college=Number(j);
   if(v==='proof')proof=Number(j);
   if(v==='notice')extra=j==='1';
   if(v==='ppt')ppt=j==='1';
   if(v==='submitted')submitted=j==='1';
   render();document.querySelector('[data-act="lesson:'+v+':'+j+'"]')?.focus({preventScroll:true});
 }
 return {page,act,about,snapshot:()=>[tab,college,year,proof,extra,ppt,submitted],restore:s=>{[tab,college,year,proof,extra,ppt,submitted]=s}};
})();
