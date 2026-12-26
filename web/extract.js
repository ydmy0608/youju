'use strict';
/* 本机逐句提取。只标出可回查的线索，不推断官网真伪、办理资格或提交结果。
   同一条原文在不同文件出现时保留各自出处。引用永远使用未经规范化的原句。 */
(function (root) {
  const toText = v => String(v ?? '').normalize('NFKC').trim();
  const compact = v => toText(v).replace(/\s+/g,'');
  const lineText = v => compact(toText(v).replace(/(\d{1,2}[-./]\d{1,2})\s+(?=\d{1,2}[:时点])/g,'$1T'));
  const old = /学长|学姐|听说|据说|群聊|聊天|口头|转述|往年经验|个人经验|我记得|去年我们|上一届|上届说/;
  const correction = /修正|更正|纠正|更新为|变更为|延长至|延期至|调整为|改为|提前至|作废|勘误|以此为准|以本次为准/;
  const uncertain = /是否|能否|是不是|可不可以|可以吗|怎么办|[?？]/;
  const negative = /免交|不交|不要求|无需|无须|不必|不需|禁止|不得提交|不接受|不予接收|不再需要|不用交|不需要|免于提交/;
  const actionRE = /报名|提交|上交|交(?=申请|表格|成绩|材料|纸质|证明|电子|证书)|报送|上传|发送|发至|发给|递交|交至|交到|交给|寄送|填报|填写|申报|补交|补充|补发|补齐|补报|补传|提供|携带|附上|发往|邮寄|查验|核对|下载|签字|盖章|打印|登记|确认|注册|打包|命名|登录|缴费|选课|办理|发送|反馈/;
  const docsRE = /组织[机结]构代码证|统一社会信用代码证|营业执照|获奖证明(?:材料)?|获奖证书(?:原件|复印件|扫描件)?|资格证书|指导教师意见表?|推荐信|承诺书|个人(?:陈述|简历|事迹(?:材料)?)|事迹材料|支撑材料|证明材料|佐证材料|在读证明|在校证明|学籍证明|盖章证明|检索证明|立项证明|等级证书|证书(?:原件|复印件|扫描件)?|申请书|商业计划书|项目计划书|计划书|项目书|任务书|报告书|策划书|推荐表|承诺表|自评表|登记表|统计表|认定表|汇总表|申请表|报名表|审批表|信息表|考核表|加分表|名单表|明细表|签字页|盖章页|签到表|成绩单|学籍表|答辩稿|简历|路演视频|演示视频|项目视频|介绍视频|视频材料|审核表|展示文档|答辩材料|个人总结|结题报告|中期报告|项目报告|实践报告|调研报告|研究报告|实习报告|身份证复印件|证件照|免冠照片|缴费凭证|回执单|作品源文件|作品说明|参赛作品|PPTX?|作品集|论文全文|论文原文/gi;
  const categories = [
    ['推免',/推免|保研|免试攻读/], ['奖学金',/奖学金|国奖|奖助学金/],
    ['综测',/综测|综合测评|综合素质测评|综评/], ['竞赛报名',/竞赛报名|创新大赛|赛链|校赛|参赛|(?:大赛|比赛|竞赛).{0,16}(?:报名|组队|赛道)/],
    ['竞赛认定',/获奖(?:登记|认定|申报|计分)|赛事目录|竞赛(?:成果|认定|加分|获奖)|学分认定/],
    ['校园网',/校园网|校园宽带/], ['选课',/选课|退课|补选/], ['转专业',/转专业/],
    ['资助',/助学金|助学贷款|困难认定|困难学生|勤工助学/],
    ['论文送审',/论文.{0,12}(?:盲审|送审|外审)/], ['实习',/实习/], ['住宿',/宿舍申请|住宿|退宿|换宿/],
    ['考试报名',/报考|考试报名|四六级报名/], ['创新项目',/大创项目|项目结题|创新创业训练/]
  ];
  // 不把学年、分值、电话号码或报名编号猜成日期。未写年份时不补本年。
  const calendar = /(?:^|[^\d])((?:(?:19|20)\d{2}(?:年|[-./]))?(?:\d{1,2}月\d{1,2}(?:日|号)|\d{1,2}[-/]\d{1,2}(?!\d))|(?:19|20)\d{2}\.\d{1,2}\.\d{1,2}(?!\d))(?:\((?:周|星期)[一二三四五六日天]\))?T?((?:凌晨|上午|下午|晚上|晚|中午|午间)?(?:\d{1,2}(?::\d{2}(?::\d{2})?|[时点](?:半|\d{1,2}分?)?)|正午|中午|午夜))?/g;
  function dateParts(m) {
    const n = m[1].match(/\d+/g).map(Number);
    const year = n.length === 3 ? n.shift() : 0, [month,day] = n, time=m[2] || '';
    let [hour,minute=0,second=0] = (time.match(/\d+/g)||[]).map(Number);
    if (/半/.test(time)) minute = 30;
    if (/晚|下午|中午/.test(time) && hour<12) hour+=12;
    const leap = !year || year%4===0 && (year%100!==0 || year%400===0);
    if (month<1 || month>12 || day<1 || day>[31,leap?29:28,31,30,31,30,31,31,30,31,30,31][month-1] ||
        hour>24 || minute>59 || second>59 || hour===24&&(minute||second)) return null;
    return {value:m[1]+(time&&/\d$/.test(m[1])?' ':'')+time, year, month, day, time, hour, minute, second};
  }
  function classifyTime(before, after, source, date) {
    if (source==='经验'||source==='提问') return source+'提及';
    if (source==='回执') return '回执时间';
    const left=before.split(/[,;。]/).pop();
    // 「9 月 9 日前，学生提交…」中的逗号不能截掉动作。下一分句含新日期时分开处理。
    const [head,tail='']=after.split(/[,;。]/);
    const right=head+(/^(?:之前|以前|前|前须|前需)?$/.test(head)&&!/(?:\d+月|\d{4}[-./])/.test(tail)?tail:'');
    const s=left+'#'+right;
    if (/(?:发布(?:时间|日期)?|发文日期|发布时间|更新时间|发布日期|通知日期|公示日期|印发日期|发布时间)[: ]?$/.test(left) ||
        /^发布|^印发/.test(right)) return '发布';
    if (/^(?:起|开始|至\d|到\d|[-~—]+\d)/.test(right)||/开始时间:?$/.test(left)) return '开始';
    if (/^(?:及|以)?(?:之前|以前|前)?(?:取得|通过审核的|获得|认可|认定|获奖|公布的|颁发)|(?:有效成绩|成绩审核|发证日期|成绩认定|获奖时间|获奖日期|有效期|成果认定时间)/.test(right) ||
        /成绩审核|成绩认定|获奖日期|有效成绩|证书落款|奖项有效|认定日期|成绩公布/.test(left)) return '成绩认定';
    if (/(?:各单位|各学院|各院系|学部于|学部须|学部统一|学院统一|学院汇总|单位汇总|学院须|院系汇总|学院报送|学院上报|单位上报|由学院|各班|班长|学院于|单位于).{0,24}(?:汇总|报送|上报|提交|交至|推荐|报至)/.test(s) ||
        /^(?:前)?(?:由)?(?:各学院|学院|各单位|单位|学部)(?:汇总|上报|报送|推荐)/.test(right)) return '单位汇总';
    if (/资格审核|比赛时间|答辩|公示时间|评审时间|笔试|面试|评选时间|考试时间/.test(s) && !/提交|上传|报送/.test(s)) return '活动时间';
    if (/报名(?!表)|参赛注册/.test(s) || /报名时间.{0,28}$/.test(before) && !/交|发|上传/.test(right)) return '报名截止';
    if (/交|报送|上传|发至|发送|发给|受理|申报|填报|材料|报名表|截止|前完成|不晚于|至邮箱|补报|递交/.test(s)) return '材料截止';
    if (/截止|上交|提交|报送|上传|填写|材料/.test(before.slice(-28)) && /^前/.test(right)) return '材料截止';
    return '时间待核';
  }
  function fileType(name, body, supplied) {
    if (['提问','经验','正文','回执','材料'].includes(supplied)) return supplied;
    if (/^(?:我的)?(?:提问|问题描述|用户问题|问题|提问内容)(?:\.|$)/.test(name)) return '提问';
    if (old.test(name)||/群消息|群记录|微信|经验帖|论坛|聊天/.test(name)) return '经验';
    if (/回执|报名结果|提交记录|审核记录|系统状态|办理结果|报名截图/.test(name)) return '回执';
    if (/通知|细则|公告|办法|要求|指引|指南|章程|规则|政策|工作方案|更正|补充说明/.test(name+body.slice(0,100))) return '正文';
    if (/报名状态|提交状态|当前状态|审核状态|办理状态/.test(body)) return '回执';
    return /证书|成绩单|申请表|执照|回单|证明|汇总表|计划书|登记表|PPTX?|材料原件|报名表/i.test(name) ?
      '材料' : '正文';
  }
  function schoolList(t) {
    const found=[];
    for (const m of t.matchAll(/[\u3400-\u9fff]{2,20}?(?:大学(?!生|英语|城)|高等专科学校|职业技术学院|职业学院|学院|学部)/g)) {
      const school = m[0].split(/就读于|我来自|我们是|我是|转发|在读于|根据|本通知适用于|适用于|针对|本人就读|来自|就读|所属学校|所在学校|关于举办|关于开展|关于|报考|我在|现为|致各|报名参加|报送至|请问|今年|去年|我想申请|我想去|我准备去|拟申请|申请|前往|联系|以|转入|交至|提交到|工作单位|通知|面向/).pop();
      if (/(?:到|至|送至|交给|交|提交|给|报送|本|各|由|至各|发送至|向|由各|我)(?:学院|学部)$/.test(school))continue;
      if (/^.{0,2}各学院$|^[到交]学院$|^请.{0,6}学院$|^学院$|^学校$|^各学院$|^本学院$|到学院$|至学院$|由学院$|报学院$|各单位$/.test(school)) continue;
      if (school.length<4 || /^(?:各|所属|本|所有|院系|所在|各个|提交|所在单位|其他|全校|交到|发到|招生|各二级|请向|请各|二级|就读|转入|由各|相关|送至|转出|登录|学生所在|报送|各个二级)(?:大学|学院|学部)$/.test(school)) continue;
      found.push(school);
    }
    return found;
  }
  function route(t) {
    const who=t.match(/学生工作处|年级辅导员|辅导员|班主任|年级负责人|班长|学习委员|教学秘书|项目负责人|团队负责人|指导老师|指导教师|导师|[\u4e00-\u9fff]老师|教务处|学院办公室|年级办公室|学生事务中心|团委|学工办|学院教务办公室|教务办公室|教务办|学院业务办公室|学生工作办公室|研究生院|就业中心/);
    const method=t.match(/全国大学生创业服务网|赛链|教务系统|教务管理系统|报名系统|申报系统|网上办事大厅|办事大厅|一网通办|邮箱|电子邮件|邮件|电子信箱|收集表|问卷星|小程序|公众号|现场|线下|纸质版|纸质材料|纸质|线上平台|线上|邮寄|系统|平台|网站|官网|APP/i);
    return {recipient:who?.[0]||'', channel:method?.[0]||(/@/.test(t)?'指定邮箱':'')};
  }
  function statusItems(t,src) {
    if (uncertain.test(t)||src==='经验'||src==='正文'&&/需|须|请|未提交者|不予|务必|方可|算作|未报名者|完成后|若|一旦/.test(t)||/必须|方可|方视|视为|须在|务必|请确认|应为|若|如未|如已|确保|必须|以.+为准|否则|才算|才能|如显示/.test(t)) return [];
    const matches = t.match(/(?:并未|尚未|未能|没有|并非|不是|还没|未|不)(?:报名|提交|上传|审核|申报|登记|通过|完成|成功|确认|发送)(?:成功|通过|完成)?|报名失败|提交失败|审核失败|审核不通过|已退回|已驳回|已撤回|已取消|退回修改|待补充|待提交|待审核|待确认|审核中|暂存|草稿|已提交|已报名|已上传|已发送|报名成功|提交成功|申报成功|上传成功|审核通过|已通过|已受理/g)||[];
    return matches.filter(v=>!new RegExp('(?:非|不是|不再是|并非)'+v).test(t));
  }
  function facts(files){
    const out={schools:[],topics:[],dates:[],materials:[],steps:[],alerts:[],statuses:[],fields:[],years:[],units:[]};
    const schools=new Set(), units=new Set(), seen=new Map(), topicSet=new Set();
    const add=(list,src,value,extra={})=>{
      if(!value) return;
      const k=JSON.stringify([list,src.index,src.page,src.source,compact(value),extra.kind||'',compact(src.quote)]);
      if(!seen.has(k)){
        const {file,page,line,quote,source,index}=src;
        const x={file,page,line,quote,source,index,value,...extra};
        out[list].push(x);seen.set(k,x);
      }
      return seen.get(k);
    };
    const warn=(s,v,extra)=>add('alerts',s,v,extra);
    const docs=files.map((f,i)=>{
      const name = f?.name || '文本'+(i+1), pages = Array.isArray(f?.pages)?f.pages:[];
      const text = pages.map(x=>String(x||'')).join('\n');
      return {index:i,name,pages,body:compact(text),source:fileType(name,text,f?.source)};
    });
    for (const doc of docs){
      const {index,name,pages,source}=doc;
      const schoolsHere=new Set(), unitsHere=new Set();
      let header='', lastRemark=null;
      const collectOrgs=t=>{
        for (const value of schoolList(t)){
          if (/学部$/.test(value)||/学院$/.test(value)&&(schoolsHere.size||/数学|计算机|人工智能|信息工程|机电|文理|机械|医药|能源|经管|教育|管理|经济|文学|外语|理工|马克思/.test(value))){
            unitsHere.add(value);units.add(value);
          } else {schoolsHere.add(value);schools.add(value);}
        }
      };
      collectOrgs(compact(name).replace(/\.[a-z]+$/i,''));
      pages.forEach((page,p)=>{
        String(page??'').split(/\r\n|\r|\n/).forEach((line,l)=>{
          for(const raw of line.match(/[^。！？!?；;]+[。！？!?；;]?/g)||[]){
            const quote=raw.trim(), t=lineText(quote);
            if(!t) continue;
            const role=old.test(t)?'经验':source;
            const s={file:name,page:p+1,line:l+1,quote,source:role,index};
            collectOrgs(t);
            for(const [key,m] of categories) if(m.test(t)) topicSet.add(key);
            for(const x of t.matchAll(/(?:19|20)\d{2}(?:[-—至](?:19|20)\d{2})?(?:届|级|学年|年度|年)/g))add('years',s,x[0]);
            if(role==='经验'){
              if(!lastRemark){warn(s,'口述或往年经验只能作为线索，请用本校本届通知复核。');lastRemark=s;}
            }
            if (correction.test(t)) warn(s,'发现更正或调整说明，请核实适用对象与更新范围，保留原通知供对照。');
            if (/另行通知|另行发布|以.{0,12}最新通知为准|待通知|尚未开放|时间另定|待定/.test(t)) warn(s,'该环节仍需另查通知，暂时无法确定完整时间或要求。');
            if (/不兼得|不兼评|不得兼|不可兼|不能兼|不得同时申请|不得重复|不重复|只取最高|不可重复|不能重复|不予补交|不再受理|逾期不/.test(t)&&role==='正文') warn(s,'有互斥、重复计算或逾期限制，请单独核对。');
            const clean=t.replace(/[。!?;]$/,'');
            const context=header && clean.length<60 ? header : '';
            if (/(?:申请材料|所需材料|材料要求|提交清单|材料清单|须提交以下材料):$/.test(clean) || /^(?:[一二三四五六七八九十、.（）()\d]*)(?:报名时间|报名方式|发布时间|所需材料|提交材料|材料要求|报送时间|提交方式|申报材料|注意事项|申请材料|材料清单|资格条件|申请时间|材料提交截止时间|截止时间|报名截止时间|申报时间|受理时间):?$/.test(clean)) header=clean;
            else if (/^[一二三四五六七八九十]+[、.]/.test(clean)&&!/清单|材料/.test(header)) header='';
            for(const m of t.matchAll(calendar)){
              const date=dateParts(m);
              if(!date){warn(s,'日期或时刻格式存疑，请逐字核对原件。');continue;}
              const pos=m.index+(m[0].startsWith(m[1])?0:1), start=t.slice(0,pos), after=t.slice(m.index+m[0].length);
              const left=start.split(',').pop(),right=after.split(',')[0];
              const carry=start.length===0&&/^(?:之前|以前|前)?,/.test(after)?after.split(',')[1]:'';
              const segment=left+date.value+right+(carry||'');
              const kind=classifyTime(start || context,after,role,date);
              const disputed=/原定|原为|调整前|旧版|往年|去年/.test(left)||/改为|更正为|延期至|调整为/.test(right);
              add('dates',s,date.value,{...date,kind,...route(segment),disputed,segment});
            }
            for(const v of statusItems(t,role)) add('statuses',s,v);
            const keyRE=/(项目名称|项目名|作品名称|课题名称|作品名|报名赛道|参赛赛道|赛道|报名组别|参赛组别|组别|竞赛名称|赛事名称|奖项等级|奖级|获奖等级)\s*[:：=]\s*([^;,，；。\n]{1,90})/g;
            for(const f of toText(quote).replace(/(项目名称|项目名|作品名称|课题名称|作品名|报名赛道|参赛赛道|赛道|报名组别|参赛组别|组别|竞赛名称|赛事名称|奖项等级|奖级|获奖等级|姓名|负责人|报名状态|状态)\s*:/g,',$1:').matchAll(keyRE)){
              const key=f[1].replace(/^(报名|参赛)/,'').replace(/^(?:项目名|作品名|作品名称)$/,'项目名称').replace(/^竞赛名称$/,'赛事名称').replace(/^奖级$/,'奖项等级');
              const value=f[2].trim().replace(/^[《「“]|[》」”]$/g,'');
              if(value&&!/^(?:无|未填|待补|不详|示例|请填|暂无|未知|[-_ ]+|[xX某]+)$/.test(value)) add('fields',s,value,{kind:key});
            }
            if(role!=='正文'||uncertain.test(t)) continue;
            const isSection=/材料|清单|申请|报送|提交|证明/.test(context);
            const conditional=/若|仅限|如有|如果|如已|如需|创业组|已经注册|已注册|适用|符合|团队项目|未取得|未领取|未获得|跨校组队|(?:的团队|的学生|的项目|申请者|获奖者|异地实习)(?:还|另)?(?:须|需)/.test(t);
            if(negative.test(t)) warn(s,'原文有免交或不接受的说明，核对材料与适用条件。');
            for(const part of clean.split(/[,。]/)){
              if(!part)continue;
              const exempt=negative.test(part);
              if(exempt)continue;
              const {recipient,channel}=route(part);
              const verb=part.replace(/已注册成立|已注册|报名表|项目申请表/g,'').match(actionRE)?.[0];
              if (verb && !/未同时|否则|不得|不能参与|过期|不再|严禁|不应|免于|另行通知|另行发布|退回时|不予/.test(part) && !/^(?:报名时间|报名日期|报名截止|报名状态|提交时间|报名表|提交截止时间|报名通知|报名成功|报名须知|申报截止|申报时间|登录时间|提交日期):?/.test(part) && !/不允许|不再受理|逾期/.test(part)){
                const desc=[verb, recipient,channel].filter(Boolean).join(' · ');
                add('steps',s,desc,{action:verb,recipient,channel,conditional});
              }
              if (!isSection&&!verb&&!/^(?:[（(]?[0-9一二三四五六七八九]+[.、)）]|[-•])/.test(part)&&!/要求|材料|提供|附件|需要|需附|准备|须附|另附|还需|缺少|包含|包括|清单|务必|携带|提交|打印|必备|原件|复印件|必须|盖章|签字|资料/.test(t))continue;
              const titles=[];
              for(const book of part.matchAll(/《([^《》]{2,55})》/g)) {
                if (!/(?:表|单|函|证明|书|清单|明细|报告|文档|简历|证|承诺|名单|材料)$/.test(book[1]))continue;
                titles.push(book[1]);add('materials',s,book[1],{conditional,match:''});
              }
              for(const docName of part.matchAll(docsRE)){
                const value=docName[0];
                if(titles.some(x=>x.includes(value)))continue;
                if(/PPT/i.test(value)&&/\.pptx?/i.test(part)&&docName.index>0&&part[docName.index-1]==='.')continue;
                add('materials',s,value,{conditional,match:''});
              }
            }
          }
        });
      });
      doc.schools=[...schoolsHere];doc.units=[...unitsHere];
    }
    out.schools=[...schools];out.units=[...units];out.topics=[...topicSet];
    const base=x=>({...x,schools:docs[x.index].schools,units:docs[x.index].units});
    out.dates=out.dates.map(base);
    check(out,docs,warn);
    return out;
  }
  function check(out,docs,warn){
    // 只搜索同批另附的候选材料。模板、提问和对规则的复述不能替代本人证明。
    for(const row of out.materials){
      const item=compact(row.value).toLowerCase();
      const candidates=docs.filter(d=>{
        if(d.index===row.index || /提问|经验|回执/.test(d.source) || /模板|样例|清单|空表|填表说明|示例|通知|公告|指南|细则|要求|办法|参考/.test(d.name)) return false;
        const stem=compact(d.name.split('/').pop()).toLowerCase();
        if (stem.includes(item)) return true;
        const head=d.body.slice(0,240);
        return !/模板|样例|清单|空表|示例|通知|须提交|材料要求|应提交|指南|细则|须知|实施办法/.test(head) &&
          (d.source==='材料'||/姓名|班级|填报人|申请人|填表日期|签章|编号|负责人/.test(head)) &&
          head.toLowerCase().includes(item);
      });
      row.matches=candidates.map(d=>d.name);
      if(row.matches.length===1) row.match=row.matches[0];
      if(row.matches.length>1)warn(row,'「'+row.value+'」有多份同名候选，请核实本次要用的版本。');
    }
    const conflicting=(first,now,reason)=>{
      warn(now,reason+'（'+first.file+' 第'+first.page+'页 '+first.value+'，'+now.file+' 第'+now.page+'页 '+now.value+'）',
        {other:{file:first.file,page:first.page,line:first.line,quote:first.quote,value:first.value}});
    };
    const fields=new Map();
    for(const f of out.fields){
      if(/经验|提问/.test(f.source))continue;
      const prev=fields.get(f.kind);
      if(!prev) fields.set(f.kind,f);
      else if(compact(prev.value)!==compact(f.value))
        conflicting(prev,f,'「'+f.kind+'」有不同写法，请先确认是同一件事再修改。');
    }
    const pending=out.statuses.find(s=>/暂存|草稿|待提交|退回|驳回|撤回|取消|失败|未交|未提交|未报名|未成功|未通过|不通过|尚未|没有|还没/.test(s.value));
    const done=out.statuses.find(s=>/^(?:报名成功|提交成功|申报成功|已报名|已提交|审核通过|已通过|已受理)$/.test(s.value));
    if(pending&&done)conflicting(pending,done,'同时有未办结和已提交的记录，请对照各平台、时间和回执。');
    const batches=[...new Set(out.years.filter(v=>/届$|学年$/.test(v.value)).map(y=>y.value))];
    if(batches.length>1)warn(out.years.find(x=>x.value===batches[1]),'出现不同届别或学年，先确认当前批次，勿沿用往年时点。');
    const dates=new Map(), posted=new Map();
    for(const d of out.dates) if(d.kind==='发布')posted.set(d.index,d);
    for(const d of out.dates){
      if(!d.kind.endsWith('截止'))continue;
      const publish=posted.get(d.index);
      if(publish){
        const sameYear=!d.year||!publish.year||publish.year===d.year;
        if((sameYear&&publish.month*100+publish.day>d.month*100+d.day)||(!sameYear&&publish.year>d.year))
          conflicting(publish,d,(d.year&&publish.year?'':'若为同年，')+'发布日期晚于受理时点，请查更早的原通知或核实补交通道。');
      }
      if(d.disputed)warn(d,'有原定日期或调整前表述，不能直接沿用 '+d.value+'。');
      const scope=d.schools.join('|')+'#'+d.units.join('|');
      const action=d.segment.match(/报名表|成绩单|申请表|登记表|汇总表|证明材料/)?.[0]||d.segment.match(/报名|申报|报送|补交|补报|上报|材料|注册/)?.[0]||d.kind;
      const k=[scope,d.kind,action,d.channel,d.recipient].join(':');
      const dateMark=x=>[x.month,x.day,x.hour,x.minute,x.second,x.hour===undefined?x.time:''].join(':');
      const prev=dates.get(k);
      if(!prev)dates.set(k,d);
      else if(dateMark(prev)!==dateMark(d)||prev.year&&d.year&&prev.year!==d.year)
        conflicting(prev,d,'相似办理动作有不同日期，请比对版本、阶段和对象，勿合并成一个截止时间。');
    }
  }
  const api={read:files=>facts(Array.isArray(files)?files:[])};
  root.Extract=api;
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(globalThis);
