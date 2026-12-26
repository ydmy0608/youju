'use strict';
// Both conditions use the same source format. Answer keys are independent of the app's extractor.
const esc=t=>String(t??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
(()=>{
 const root=document.querySelector('#test'),labels=['项目名称','参赛赛道','参赛组别','报名状态','四项都没问题'];
 const raw=(title,group='本科生创意组',tail='')=>'项目名称：'+title+'\n参赛赛道：高教主赛道\n参赛组别：'+group+'\n报名状态：报名成功'+tail;
 const cases=[
   ['A',raw('白鹭计划·城市湿地巡查系统'),raw('白露计划·城市湿地巡查系统'),[0],'项目名中，“鹭”和“露”不同。'],
   ['B',raw('风铃·无障碍出行地图','本科生创业组'),raw('风铃·无障碍出行地图'),[2],'第一份是创业组，第二份是创意组。'],
   ['C',raw('田野来信·作物观测助手'),raw('田野来信·作物观测助手',undefined,'\n申请状态：已退回'),[3],'第二张回执的最后一行出现退回记录，需核实最新状态。'],
   ['D',raw('暮光·老年人用药提醒器'),raw('暮光·老年人用药提醒器'),[4],'三项字段相同，两份都写明报名成功，没有相反记录。']
 ];
 const pairs=cases.map(([id,left,right,expected,why])=>({id,pair:['平台：赛链\n'+left,'平台：全国大学生创业服务网\n'+right],expected,why}));
 const title=t=>'<div class="lab-brand">'+mark+'<b>有据</b><small>'+t+'</small></div>';
 const mode=x=>x?'有据辅助':'自己核对';
 const describe=ids=>ids.map(i=>labels[i]).join('、');
 const raws=arr=>'<div class="lab-raw">'+arr.map(t=>'<pre>'+esc(t)+'</pre>').join('')+'</div>';
 const intro=()=>{root.innerHTML=title('独立试用　/　模拟材料')+
   '<section class="lab-cover"><span class="du-label">四组回执，一次对照</span><h1>看完这两份回执，<br>你会提醒队友检查哪里？</h1>'+
   '<p>假设你在帮队友核对报名记录。请检查项目名、赛道、组别是否相同，两边是否都明确报名成功。出现相反记录时，标记报名状态。</p>'+
   '<p>两组自己看，两组可以借助有据，顺序随机。先按自己的判断作答，最后一起看答案。</p>'+
   '<button class="primary" id="begin">开始计时 '+icon('next')+'</button><small>不收集姓名、学校和联系方式。只在当前页面计时，记录选择和切出页面的情况，不会自动发送。刷新即清空。</small></section>'};
 let plan=[],answers=[],start=0,away=false;
 function two(a,b){return Math.random()<.5?[a,b]:[b,a]}
 function begin(){
   const f=two(...pairs.slice(0,2)),s=two(...pairs.slice(2));
   const order=Math.random()<.5?[f[0],s[0],f[1],s[1]]:[s[0],f[0],s[1],f[1]];
   const modes=Math.random()<.5?[0,1,1,0]:[1,0,0,1];
   plan=order.map((q,i)=>({...q,tool:modes[i]}));answers=[];next();
 }
 function next(){
   const q=plan[answers.length];
   if(!q)return done();
   const body=q.tool?Desk.assisted(q.pair)+'<details><summary>查看两份原始回执</summary>'+raws(q.pair)+'</details>':raws(q.pair);
   root.innerHTML=title('第 '+(answers.length+1)+' / 4 组　·　'+mode(q.tool))+
     '<h1>哪几项需要提醒队友再查？</h1><p>三项信息要相同。两边都要明确报名成功，且没有相反记录。</p>'+body+
     '<form><fieldset><legend>选出所有需要复核的项</legend>'+labels.map((l,i)=>'<label><input type="checkbox" value="'+i+'">'+l+'</label>').join('')+
     '</fieldset><button class="primary" disabled>'+(answers.length===3?'查看对照结果':'确认，下一组')+icon('next')+'</button></form>';
   window.scrollTo(0,0);away=document.hidden;start=performance.now()
 }
 function report(){
   return {版本:'3.0-四组对照-1',类型:'模拟任务',记录:answers.map((a,i)=>{
    const q=plan[i],miss=q.expected.filter(k=>k<4&&!a.checks.includes(k)),err=a.checks.filter(k=>k<4&&!q.expected.includes(k));
    return {题号:q.id,方式:mode(q.tool),选择:describe(a.checks),参考:describe(q.expected),漏看:miss.length,误报:err.length,全对:!miss.length&&!err.length,秒:a.sec,曾切出:a.away}
   })}
 }
 function done(){
   const rows=report().记录;
   root.innerHTML=title('已完成　/　模拟材料')+'<h1>这一次，哪些地方容易漏看？</h1><div class="lab-stats">'+[0,1].map(i=>{
     const arr=rows.filter(a=>a.方式===mode(i)),sum=k=>arr.reduce((s,a)=>s+Number(a[k]),0);
     return '<article><b>'+mode(i)+'</b><strong>'+sum('全对')+' / 2 组全对</strong><p>漏看 '+sum('漏看')+' 项 · 误报 '+sum('误报')+' 项<br>合计 '+sum('秒').toFixed(1)+' 秒</p></article>'
   }).join('')+'</div><p>两种方式的题目不同，耗时包含阅读和停留。仅反映这一次的表现，不能推断整体提升幅度。</p>'+
   '<div class="flow"><button class="primary" id="export">下载匿名记录 '+icon('download')+'</button><small>只在你选择分享时把文件交给试用发起人。</small></div>'+
   rows.map((r,i)=>'<section class="lab-review"><b class="'+(r.全对?'ok':'')+'">第 '+(i+1)+' 组　'+r.方式+' · '+(r.全对?'正确':'再看一眼')+' · '+r.秒+' 秒'+(r.曾切出?'（曾切出）':'')+'</b><p>你的判断　'+r.选择+'<br>参考判断　'+r.参考+'</p><p>'+plan[i].why+'</p><details><summary>对照两份原文</summary>'+raws(plan[i].pair)+'</details></section>').join('');window.scrollTo(0,0)
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)away=true});
 root.addEventListener('change',e=>{
   const c=e.target;if(!c.matches('input[type=checkbox]'))return;
   if(c.checked)root.querySelectorAll('input').forEach(x=>{if((x.value==='4')!==(c.value==='4'))x.checked=false});
   root.querySelector('form button').disabled=!root.querySelector('input:checked');
 });
 root.addEventListener('submit',e=>{
   e.preventDefault();const checks=[...root.querySelectorAll('input:checked')].map(x=>+x.value);
   if(!checks.length||answers.length>=plan.length)return;
   answers.push({checks,sec:Math.round((performance.now()-start)/100)/10,away});next()
 });
 root.addEventListener('click',e=>{
   if(e.target.closest('#begin'))begin();
   if(e.target.closest('#export')){
     const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(report(),null,2)],{type:'application/json'}));
     a.download='有据-四组匿名记录.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
   }
 });intro()
})();
