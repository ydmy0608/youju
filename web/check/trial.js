// Optional usability exercise. It never submits or persists a participant's answers.
if(isTrial){
 document.title='有据 · 一次独立试用';
 const tasks=[
 ['这份退回的表，最晚应该什么时候重新提交？',['9 月 13 日 18:00 前','9 月 12 日 23:59 前','9 月 11 日中午之前'],1,'9 月 11 日的重新提交通知替代了旧预估。'],
 ['「光栅」能纳入本期吗？',['可以，报名时还在开放','原表有就保留','不可以，有效日已超过本期'],2,'有效日期晚于 8 月 31 日。'],
 ['原表没有填「低温传感盒」，怎么处理？',['作为有材料支持的独立备选','无原表记录，永远不认','无条件和另两项一起算'],0,'第二页的项目可以补入，但总共至多计两项。'],
 ['「桥洞听雨」和「青屿」的关系应如何核实？',['名字不同，算两份','请班级负责人协助核实原始申报书','先不查，一律按同一个项目'],1,'两项尚未确认独立，须核实原始申报书。'],
 ['截止前仍没有明确回函，哪组更稳妥？',['桥洞听雨和青屿，4.5 分','桥洞听雨和低温传感盒，4.2 分','所有成果都申报，等审核员处理'],1,'已确认独立的组合为 4.2 分。核实独立后，另一组才可到 4.5 分。'],
 ['如何核实已经重新提交？',['看过退回意见就可以','页面提示已暂存','重新提交后，确认流程中显示班级互审'],2,'暂存只保留草稿，重新提交后应核对流程状态。']
 ];
 const intro=document.createElement('section');
 intro.className='trialintro wrap';
 intro.innerHTML=`<div class="trialbox"><div class="brand">${brand}有据</div>${banner('这份表，明天再交行吗？','用一位同学的模拟材料，试一次退回重交。','','独立试用 · 约 3 分钟')}<div class="box pad"><h2>回到 2026 年 9 月 12 日下午 4 点</h2><p>你在上海交大机动学院读本科，综评表被退回了。群消息说可以明天下午再交。请用有据检查 7301 项，判断如何改、何时交、怎么确定已交。</p><p>材料和学生均为虚构。请从已有信息出发，不需要上传资料或登录。看完后点「提交我的判断」，回答六道题。</p><p class="tiny">点击开始后本页才计时，只在本机显示结果。你可以随时关闭退出。请勿填写个人信息，是否分享结果由你决定。</p><button id="startTrial" class="btn wide primary">开始独立试用 ${icon('arrow')}</button></div></div>`;
 document.body.append(intro);
 const dock=document.createElement('aside');
 dock.className='trialdock';
 let time,answers=[],done=false;
 const clear=()=>{document.querySelectorAll('header,main,footer').forEach(el=>el.replaceChildren());dock.remove()};
 const gradeNow=()=>{
  done=true;
  const elapsed=Math.ceil((performance.now()-time)/1000);
  const flags=tasks.map((t,i)=>answers[i]===t[2]);
  const n=flags.filter(Boolean).length;
  const assist=$('#assist')?.value||'未注明';
  const result='有据 · 模拟案例 82｜已给定材料的操作理解测试\n用时 '+elapsed+' 秒，判断符合 '+n+' / 6 项。\n外部帮助：'+assist+'。待复核题号：'+(flags.map((x,i)=>x?'':i+1).filter(Boolean).join('、')||'无')+'。';
  dlg.close();clear();d=initial();
  intro.innerHTML=`<div class="trialbox"><div class="brand">${brand}有据</div><div class="box pad"><h1>完成这次试用</h1><pre>${esc(result)}</pre><p>本页未记录真实姓名、原始材料或学校账号。可以截图，或自行保存这份匿名结果。结果没有发给任何人。</p>
  ${flags.map((ok,i)=>ok?'':`<p class="task">第 ${i+1} 题　${tasks[i][3]}</p>`).join('')}
  <div class="buttons"><button id="saveTrial" class="btn primary">保存匿名结果</button></div></div></div>`;
  intro.hidden=false;window.scrollTo(0,0);$('#saveTrial').onclick=()=>download(result,'有据-匿名试用.txt')
 };
 function quiz(){
  pop('按刚才的案例回答',`<form id="quiz"><p class="tiny">答题时间也会计入。可随时返回核验台，已选项会保留。以最初收到的材料为准。</p>${tasks.map(([q,opts],i)=>`<fieldset class="q"><legend>${i+1}　${q}</legend>${opts.map((t,j)=>`<label class="check"><input required name="q${i}" type="radio" value="${j}" ${answers[i]===j?'checked':''}><span>${t}</span></label>`).join('')}</fieldset>`).join('')}<label class="field"><span>有人在旁边提示答案吗？</span><select id="assist" required><option value="">请选择</option><option>独立完成</option><option>有他人协助</option><option>不便说明</option></select></label><div class="buttons">${btn('close','回到核验台','light')}${save('结束并查看结果')}</div></form>`,600);
  $('#quiz').onchange=e=>{if(e.target.type==='radio')answers[+e.target.name.slice(1)]=+e.target.value};
  $('#quiz').onsubmit=e=>{e.preventDefault();e.stopPropagation();if(!done)gradeNow()};
 }
 $('#startTrial').onclick=()=>{
  intro.hidden=true;document.body.classList.add('trial');time=performance.now();render();
  dock.innerHTML='<span>任务 82　·　模拟材料</span><button class="btn primary">提交我的判断</button>';document.body.append(dock);
  dock.querySelector('button').onclick=quiz;
  window.scrollTo(0,0);
 };
 window.addEventListener('drop',e=>{e.preventDefault();e.stopImmediatePropagation();$('#drop').classList.remove('show')},true);
 document.addEventListener('click',e=>{
   if(e.target.closest('.item')?.dataset.do.startsWith('edit:')){
     e.stopImmediatePropagation();e.preventDefault();act('why:'+e.target.closest('.item').dataset.do.split(':')[1]);return
   }
   if(['choose','clear','reset','new','import','clock','edit','today'].includes(e.target.closest('[data-do]')?.dataset.do.split(':')[0])){
     e.stopImmediatePropagation();e.preventDefault();say('这次试用只使用模拟案例，不需要修改基础材料。');
   }
 },true);
}
