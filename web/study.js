'use strict';
const Study=(()=>{
 const {lessons,sources}=Curriculum;
 const all=Object.fromEntries(lessons.map(l=>[l.id,l]));
 const btn=(k,t,c='text',attrs='')=>B('study:'+k,t,c,attrs);
 const groups=['小学','初中','高中','大学'],tabs={book:'教材与知识点',video:'网课',extra:'教辅与练习'};
 const SUBJECT_NAMES=['语文','数学','英语','物理','化学','生物','历史','政治','地理','计算机'];
 const SUBJ_META={
  '数学':{key:'shuxue',mark:'∫',dot:'#14865f'},'语文':{key:'yuwen',mark:'文',dot:'#b6433a'},'英语':{key:'yingyu',mark:'Aa',dot:'#3a67b1'},
  '物理':{key:'wuli',mark:'Ω',dot:'#2f5fa8'},'化学':{key:'huaxue',mark:'Δ',dot:'#0d857d'},'生物':{key:'shengwu',mark:'叶',dot:'#3d9438'},
  '历史':{key:'lishi',mark:'史',dot:'#a16b2c'},'政治':{key:'zhengzhi',mark:'法',dot:'#b03d3d'},'地理':{key:'dili',mark:'◒',dot:'#2d8266'},
  '计算机':{key:'code',mark:'</>',dot:'#2b6a5e'},'其他':{key:'other',mark:'✦',dot:'#6a7c76'}
 };
 const DIRECTIONS={
  '语文':{
   '小学':[['多音字与易错读音','结合课本常用词语归纳辨析'],['成语典故与正确用法','弄懂出处避免望文生义'],['概括文章主要内容','学抓六要素与中心句'],['记叙文六要素与看图写话','把一件事写清楚写具体']],
   '初中':[['文言文实词一词多义','以《岳阳楼记》《醉翁亭记》为例辨析'],['古诗词意象与思想感情','常见意象怎么读出诗人情感'],['记叙文阅读理解答题思路','赏析句子、作用题怎么规范作答'],['作文审题立意与选材','拿到作文题如何不偏题、有亮点']],
   '高中':[['文言文虚词与特殊句式','之乎者也及倒装句型系统梳理'],['诗歌鉴赏表现手法','借景抒情、用典、对比怎么答'],['论述类文本论证思路','论点、论据与论证方法怎么分析'],['议论文结构与论据运用','分论点怎么搭、论据怎么写不堆砌']],
   '大学':[['现代汉语语法与修辞辨析','句法成分划分与常见辞格作用'],['古代文学经典文本细读','如何带着问题读原典写札记'],['文学理论入门概念串讲','意象、叙事视角、典型人物通俗理解'],['学术写作摘要与引用规范','课程论文摘要怎么写、参考文献怎么标']]
  },
  '数学':{
   '小学':[['分数应用题找单位“1”','画线段图分清对应分率'],['鸡兔同笼与假设法','用画图和假设把道理讲明白'],['周长与面积易错混淆','公式推导过程与单位区分'],['简易方程找等量关系','从文字条件列出方程']],
   '初中':[['一元二次方程根的判别式','什么时候有两个不相等实根'],['全等三角形辅助线思路','常见截长补短与中点模型'],['函数图像与性质综合','一次、二次函数图像平移规律'],['圆的切线判定与性质','证明切线常用的两条路']],
   '高中':[['圆锥曲线离心率求法','椭圆双曲线几何关系怎么用'],['导数求单调性与恒成立','参数讨论的标准步骤'],['数列通项与求和方法','错位相减与裂项相消怎么算'],['立体几何线面垂直证明','从线线垂直到面面垂直的定理链']],
   '大学':[['极限 ε-δ 定义的直观理解','为什么用无限接近定义极限'],['中值定理辅助函数构造','罗尔与拉格朗日中值定理怎么用'],['定积分求面积与旋转体体积','微元法列式思路'],['线性代数秩与方程组解','秩怎么决定解的个数']]
  },
  '英语':{
   '小学':[['一般现在时与第三人称单数','什么时候加 s/es 一讲就懂'],['自然拼读常见字母组合','常见元音组合发音规律'],['课本核心问答句型','日常情景对话开口练'],['英语看图说话组织句子','用简单句把图片内容说清楚']],
   '初中':[['现在完成时与一般过去时','have done 和 did 的本质区别'],['宾语从句语序与时态','从句为什么用陈述语序'],['阅读理解细节题定位法','带着题干关键词回原文找依据'],['英语书面表达句型升级','把简单句写出高级感']],
   '高中':[['定语从句关系词怎么选','that/which/where 一看成分就明白'],['非谓语动词 doing/done/to do','逻辑主语与主动被动判断法'],['读后续写情节与衔接','怎样续写不跑题、语言有亮点'],['长难句主干拆分三步法','先找谓语再拆修饰成分']],
   '大学':[['四六级听力信号词与精听','转折与因果处怎么抓答案'],['英语长难句深度拆解','学术文章里的嵌套从句怎么看'],['学术英语改写（Paraphrase）','换词换句式但保留原意'],['词根词缀高效扩词法','用构词逻辑串起一串高频词']]
  },
  '物理':{
   '小学':[['生活中的杠杆与省力原理','支点、动力臂与阻力臂直观理解'],['水的三态变化与吸放热','熔化凝固汽化液化对照记'],['简单电路的通断与连接','电池、开关与小灯泡怎么接'],['光沿直线传播与影子形成','小孔成像和影子的科学道理']],
   '初中':[['受力分析与二力平衡','怎么画对物体的受力示意图'],['压强公式的适用条件','固体液体压强不要混用'],['欧姆定律与动态电路','滑片移动时电流电压怎么变'],['凸透镜成像规律','物距变化时像怎么移动放大缩小']],
   '高中':[['牛顿第二定律连接体模型','整体法与隔离法什么时候用'],['动能定理与机械能守恒取舍','看受力做功条件快速选规律'],['带电粒子在电场中的偏转','类平抛运动分解思路'],['楞次定律判断感应电流方向','增反减同四步口诀准确用']],
   '大学':[['质点运动学的微积分表达','位矢、速度与加速度的微分积分关系'],['刚体定轴转动与转动惯量','转动定律和角动量怎么理解'],['热力学第一定律等值过程','等温等压绝热过程做功内能对比'],['高斯定理求电场强度','对称性条件不满足时为什么不能乱用']]
  },
  '化学':{
   '小学':[['溶解现象与分离方法','过滤蒸发把混合物分开'],['酸碱指示剂变色现象','紫甘蓝汁和小苏打的趣味反应'],['铁生锈的条件与防锈','水和氧气缺一不可'],['空气的成分与氧气性质','氧气为什么能支持燃烧']],
   '初中':[['化学方程式配平与书写','箭头、条件、气体沉淀符号规范'],['质量守恒定律微观解释','原子种类数目质量三不变'],['金属活动性顺序应用','置换反应能不能发生怎么判断'],['酸碱盐与复分解反应条件','生成水气体或沉淀才发生']],
   '高中':[['氧化还原反应电子转移','双线桥与化合价升降快速标'],['化学平衡移动原理','浓度压强温度改变怎么影响平衡'],['弱电解质电离与溶液 pH','强酸弱酸稀释后 pH 变化辨析'],['有机同分异构体书写','碳链异构与官能团位置异构']],
   '大学':[['杂化轨道理论与分子构型','sp/sp2/sp3 如何判断空间形状'],['吉布斯自由能与反应方向','焓变熵变怎么共同决定自发性'],['有机反应亲核取代机理','SN1 与 SN2 的条件和立体化学'],['滴定分析误差来源判断','标准液浓度与读数误差方向分析']]
  },
  '生物':{
   '小学':[['动植物细胞基本结构','细胞膜细胞核叶绿体作用'],['食物链与食物网关系','生产者消费者分解者分工'],['种子萌发需要哪些条件','适量水空气和适宜温度'],['人体消化器官与营养吸收','食物在身体里的旅行路线']],
   '初中':[['光合作用与呼吸作用对比','场所、原料产物与能量转化'],['人体血液循环路线','体循环和肺循环串联图'],['反射弧的结构与反射类型','感受器到效应器缺一不可'],['相对性状与遗传基本概念','显性隐性性状怎么判断']],
   '高中':[['有丝分裂与减数分裂图像','染色体行为变化一眼辨时期'],['基因分离与自由组合定律','9:3:3:1 变式比例推导'],['神经兴奋的传导与传递','电信号和化学信号转换过程'],['生态系统能量流动计算','传递效率怎么算不踩坑']],
   '大学':[['细胞信号转导基本通路','受体、第二信使与级联放大'],['中心法则与基因表达调控','转录翻译与表观遗传调节'],['哈代-温伯格平衡的应用','基因频率计算前提条件'],['生态位与群落演替类型','初生演替和次生演替区别']]
  },
  '历史':{
   '小学':[['中国古代朝代顺序脉络','用朝代歌建立时间轴框架'],['四大发明及其世界影响','造纸印刷指南针火药怎么改变世界'],['传统节日背后的历史故事','春节端午中秋习俗由来'],['如何评价一个历史人物','放到当时背景下看功过']],
   '初中':[['商鞅变法的内容与影响','为什么秦国能因变法而强'],['辛亥革命的意义与局限','推翻帝制为什么还不算完全成功'],['鸦片战争与近代史开端','社会性质发生了什么变化'],['两次世界大战因果梳理','对比背景性质与战后格局']],
   '高中':[['分封制与郡县制对比','血缘政治到官僚政治的转变'],['明清君主专制强化表现','内阁与军机处的设立逻辑'],['工业革命与世界市场形成','两次工业革命如何改变世界联系'],['新民主主义革命阶段划分','关键事件的时间线与转折点']],
   '大学':[['一手史料与二手史料鉴别','史料实证素养怎么落地'],['中国古代赋役制度演变','从租庸调制到两税法一条鞭法'],['全球史视野下的近代化比较','中西方近代转型路径差异'],['历史解释与历史事实区别','为什么同一史实有不同叙述']]
  },
  '政治':{
   '小学':[['规则意识与公共生活秩序','为什么公共场所要守规则'],['家风传承与家庭责任感','好家风在小事里怎么体现'],['尊重国旗国歌的礼仪规范','升旗仪式与国歌法小常识'],['劳动价值与节约粮食','一粥一饭当思来处不易']],
   '初中':[['宪法地位与公民基本权利','宪法为什么是国家根本法'],['权利与义务相统一原则','不能只享受权利不尽义务'],['网络生活中的规则与责任','自由有边界、守法讲公德'],['公平正义的法治意义','制度怎样保障公平']],
   '高中':[['唯物辩证法的联系与发展观','用联系观点看整体与部分'],['矛盾的普遍性与特殊性','矛盾分析法怎么用于实际问题'],['实践与认识的辩证关系','实践是检验真理的唯一标准'],['人民代表大会制度优势','我国的根本政治制度怎么运转']],
   '大学':[['马克思主义实践观深读','实践在认识形成中的决定作用'],['社会主义核心价值观内涵','三个层面价值要求怎么统一'],['全面依法治国的基本原则','科学立法严格执法公正司法'],['辩证否定观与创新思维','扬弃是什么意思']]
  },
  '地理':{
   '小学':[['地图方向与比例尺判读','指向标与线段比例尺怎么看'],['地球自转与昼夜交替','自西向东自转带来时差'],['七大洲四大洋位置轮廓','轮廓联想记忆大洲大洋'],['家乡气候与衣食住行关系','气候怎样影响日常生活']],
   '初中':[['等高线地形图判读','山顶山谷山脊陡崖一眼分清'],['世界气温与降水分布规律','纬度海陆地形怎样影响气候'],['季风气候对我国农业的影响','雨热同期的好处与旱涝灾害'],['长江与黄河水文特征比较','上中下游各有什么特点']],
   '高中':[['锋面系统与天气变化','冷锋暖锋过境时气温气压变化'],['洋流分布规律与渔场成因','寒暖流交汇为什么形成渔场'],['城市化对地理环境的影响','城市热岛效应与内涝成因'],['农业区位因素分析方法','自然条件与社会经济条件怎么拆']],
   '大学':[['板块构造与地貌演化','大陆漂移与板块碰撞边界类型'],['大气环流与行星风系原理','三圈环流怎样形成全球气候带'],['遥感（RS）与 GIS 基本原理','地理信息技术怎样获取与分析空间数据'],['区域可持续发展评价指标','资源环境经济如何协调发展']]
  },
  '计算机':{
   '小学':[['计算机硬件与软件组成','主机、外设和程序是什么关系'],['二进制与十进制互换','为什么计算机只认识 0 和 1'],['顺序分支循环三种结构','用生活例子看懂程序逻辑'],['小学生网络安全小常识','保护密码与个人信息']],
   '初中':[['算法流程图常用符号','起止框处理框判断框怎么画'],['Python 变量与条件判断','if-elif-else 条件写法'],['列表数据的存储与遍历','用循环批量处理一组数据'],['IP 地址与域名是什么关系','DNS 怎样把网址变成地址']],
   '高中':[['栈与队列的区别','先进后出与先进先出直观演示'],['冒泡排序与二分查找思想','一步步看懂算法怎么排快慢'],['Python 函数与参数传递','形参实参和返回值理解'],['字符编码与数据单位','bit、Byte、KB 与 ASCII/UTF-8']],
   '大学':[['链表与数组的取舍','插入删除和随机访问谁更快'],['操作系统进程与线程区别','资源分配与并发调度单位'],['数据库主键外键与关系模型','表和表之间怎样建立联系'],['TCP 三次握手与四次挥手','为什么建立连接要三次']]
  },
  '其他':{
   '小学':[['适合小学生的预习三步法','带着问题进课堂效率更高'],['错题本怎么整理不流于形式','分类记录错因与订正思路'],['课堂笔记速记小技巧','抓关键词而不是抄满板书'],['期末复习计划怎么安排','把大任务拆成每天的小目标']],
   '初中':[['偏科补弱的时间分配','弱科每天怎么挤时间坚持'],['费曼学习法实操步骤','把知识点讲给别人听检验掌握'],['史地政背诵记忆规律','利用遗忘曲线间隔复习'],['考前紧张情绪怎么调节','呼吸放松与合理预期']],
   '高中':[['新高考选科与专业方向关联','兴趣、优势与专业要求一起算'],['高考真题复盘五步法','不只对答案而是复盘思维断点'],['晚自习高效专注方法','减少内耗的任务切块法'],['不同学科的错题归因框架','知识漏洞还是审题粗心要分清']],
   '大学':[['零基础跨学科入门路径','先搭知识地图再深入细节'],['文献检索关键词设计','怎么用布尔逻辑组合检索词'],['课程论文大纲快速搭建','问题提出—分析—结论的逻辑链'],['实习竞赛与学习平衡','时间管理四象限取舍']]
  }
 };
 const curSubj=()=>s.subjects[0]||'数学';
 const isCollegeMath=()=>s.grade==='大学'&&curSubj()==='数学';
 const subjMeta=()=>SUBJ_META[curSubj()]||SUBJ_META['其他'];
 const dirList=()=>(DIRECTIONS[curSubj()]||DIRECTIONS['其他'])[s.grade]||DIRECTIONS['其他']['大学'];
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
 function placeholderFor(){
  if(curSubj()==='数学')return s.grade==='大学'?'比如，期末考洛必达和复合函数求导，不考泰勒公式。':`比如，输入${s.grade}数学的某道难题或课本章节（附教材版本更准）……`;
  const sample=(dirList()[0]||['课本知识'])[0];
  if(s.tab==='video')return `比如，想找${s.grade}${curSubj()}讲「${sample}」的网课视频……`;
  if(s.tab==='extra')return `比如，想找${s.grade}${curSubj()}关于「${sample}」的练习题型……`;
  return `比如，${s.grade}${curSubj()}里${sample}，帮我讲明白（或粘贴课本目录）……`;
 }
 function findBtnLabel(){
  if(curSubj()!=='数学'||s.grade==='小学')return (s.tab==='book'?'问'+s.grade+curSubj():'查找'+tabs[s.tab])+icon('spark',15);
  return '查找'+tabs[s.tab]+next();
 }
 function scopePanel(){
  const sub=curSubj(),m=subjMeta();
  const subBtns=SUBJECT_NAMES.map(name=>{
    const on=name===sub, sm=SUBJ_META[name];
    return btn('subject:'+name,`<i class="sj-subdot" style="background:${sm.dot}"></i><span>${name}</span>`,'sj-subjbtn'+(on?' on':''),`aria-pressed="${on}" data-subjbtn="${name}" style="--subdot:${sm.dot}"`);
  }).join('');
  const note=isCollegeMath()?'高数按同济八版上册对照，其他版本需核对标题。'
   :sub==='数学'?(s.grade==='小学'?'小学数学暂未内置逐节课本卡片，可直接问模型或粘贴课本目录。':'教材版本与册次请以版权页为准；下方附同课号版本对照示例。')
   :`模型讲解、确认度追问与公开资料检索支持全学科全学段；本地逐节精讲目前收录大学高数 ${lessons.length} 点。`;
  return `<div class="sj-scope-panel">
   <div class="sj-stage-row"><span class="sj-rowlabel">学段</span><div class="sj-stagebtns" role="group" aria-label="选择学段">${groups.map(g=>btn('grade:'+g,g,'sj-stagebtn'+(g===s.grade?' on':''),'aria-pressed="'+(g===s.grade)+'"')).join('')}</div><div class="sj-verwrap">${btn('filter',icon('list',14)+'教材版本与地区','sj-verbtn')}</div></div>
   <div class="sj-subj-strip" role="group" aria-label="选择学科">${subBtns}</div>
   <div class="sj-meta"><b style="color:${m.dot}">● ${s.grade} · ${esc(sub)}</b>${s.edition?'　'+esc(s.edition):''}${s.area?'　'+esc(s.area):''}　${esc(note)}</div>
  </div>`;
 }
 function catalog(){
   return `<section class="sj-lookup"><div class="v2-head"><div class="v2-headtxt"><div class="v2-kicker"><i></i><span>学习中心 · 全学科与学段</span></div><h1>学习中心</h1><p>小学、初中、高中、大学全学段，语数英与文理各科都能问：选好学段学科直接提问，本地高数另有逐节精讲。</p></div><div class="v2-headside">${s.seen.length?btn('review',icon('clock',16)+'本次学习记录'):''}${curSubj()==='数学'?btn('challenge','试试 1 分钟选课挑战 '+next(),'secondary'):''}</div></div>${tabsUI()}
   <div class="sj-input"><textarea rows="3" id="studyQ" maxlength="26000" aria-label="知识点或复习范围" placeholder="${esc(placeholderFor())}">${esc(s.text)}</textarea>
   ${s.material?`<div class="sj-note">已读入 ${s.material.length} 字复习材料　${btn('detach','移除')}</div>`:''}
   <div class="row spread">${btn('file',icon('attach',16)+'导入复习范围','upload')}${btn('find',findBtnLabel(),'primary')}</div></div>
   ${scopePanel()}</section>`
 }
 function filter(){
   modal('教材版本与地区',`<p>当前选择：<b>${esc(s.grade)} · ${esc(curSubj())}</b>（切换学科请直接在页面学科栏点选）。教材版次和册别以你手里的课本版权页为准。</p>
    <label>教材版本与册次（选填）<input id="studyEdition" maxlength="50" placeholder="例如，人教版、部编版、北师大版、必修第一册" value="${esc(s.edition)}"></label>
    <label>地区或学校（选填）<input id="studyArea" maxlength="35" placeholder="例如，浙江杭州 / 北京大学" value="${esc(s.area)}"></label>
    ${btn('saveFilter','保存教材信息','primary')}`)
 }
 function directory(){
   if(curSubj()==='数学'){
     if(s.grade==='大学')return collegeMathDir();
     if(s.grade==='初中'||s.grade==='高中')return editions()+mathExtraPanel();
     return disciplinePanel();
   }
   return disciplinePanel();
 }
function collegeMathDir(){
  if(s.tried&&!s.ids.length)return noResult();
  const ls=s.ids.length?rows():lessons;
  return `<section class="sj-dir"><div class="sj-heading"><h2>${s.ids.length?'这次复习涉及的知识点':'同济高数 · 上册选讲'}</h2><small>${ls.length} 项</small></div>
  ${notes()}${s.tried?cross(s.idHint):''}
  <div class="sj-grid">${ls.map(l=>btn('focus:'+l.id,`<span><small>${esc(s.tab==='book'?l.chapter:s.tab==='video'?l.video.split(' ')[0]:l.extra)}</small><b>${esc(l.title)}</b></span>${icon('arrow',16)}`,'')).join('')}</div>
  <div class="flow">${s.tried?btn('all','查看全部选讲'):''}${btn('remote','查其他版本与学科 '+icon('open',16))}</div></section>`
}
 function subjectBg(){
  const k=subjMeta().key,syms=dirList().map(d=>d[0].slice(0,4));
  const wmMap={
   yuwen:'<svg viewBox="0 0 400 160" class="bg-art" preserveAspectRatio="none"><path d="M0 130 Q70 55 150 110 T300 80 T400 105 V160 H0Z" fill="currentColor" opacity=".16"/><path d="M0 145 Q110 95 210 130 T400 120 V160 H0Z" fill="currentColor" opacity=".12"/></svg><span class="ink-blot b1"></span><span class="ink-blot b2"></span><span class="ink-seal">文</span>',
   yingyu:'<div class="lines-bg"></div><span class="ring-stamp">ABC · STUDY</span>',
   wuli:'<svg viewBox="0 0 300 220" class="bg-art atom"><ellipse cx="150" cy="110" rx="125" ry="44" fill="none" stroke="currentColor"/><ellipse cx="150" cy="110" rx="125" ry="44" transform="rotate(60 150 110)" fill="none" stroke="currentColor"/><ellipse cx="150" cy="110" rx="125" ry="44" transform="rotate(120 150 110)" fill="none" stroke="currentColor"/><circle cx="150" cy="110" r="7" fill="currentColor"/></svg>',
   huaxue:'<svg viewBox="0 0 300 220" class="bg-art mol"><polygon points="150,35 205,67 205,132 150,164 95,132 95,67" fill="none" stroke="currentColor"/><circle cx="65" cy="45" r="22" fill="none" stroke="currentColor"/><line x1="84" y1="58" x2="105" y2="72" stroke="currentColor"/><circle cx="235" cy="165" r="26" fill="none" stroke="currentColor"/><line x1="204" y1="140" x2="218" y2="150" stroke="currentColor"/></svg>',
   shengwu:'<svg viewBox="0 0 220 260" class="bg-art dna"><path d="M50 10 Q170 65 50 130 T50 250" fill="none" stroke="currentColor"/><path d="M170 10 Q50 65 170 130 T170 250" fill="none" stroke="currentColor"/><g stroke="currentColor" stroke-dasharray="3 4"><line x1="62" y1="42" x2="158" y2="42"/><line x1="52" y1="96" x2="168" y2="96"/><line x1="62" y1="150" x2="158" y2="150"/><line x1="52" y1="205" x2="168" y2="205"/></g></svg>',
   lishi:'<div class="bamboo-bg"></div>',
   zhengzhi:'<div class="book-lines"></div><div class="seal-frame">法治</div>',
   dili:'<svg viewBox="0 0 420 220" class="bg-art contour" fill="none" stroke="currentColor"><path d="M20 120 C40 40 170 20 250 55 S390 95 380 150 230 205 110 185 0 175 20 120Z"/><path d="M65 120 C80 65 170 55 230 78 S335 105 325 140 215 170 125 158 50 155 65 120Z"/><path d="M112 120 C122 88 180 82 215 96 S270 115 262 130 195 145 145 140 104 138 112 120Z"/></svg>',
   code:'<div class="code-grid"></div>',
   other:'<div class="code-grid soft"></div>',
   shuxue:''
  };
  const GLYPHS={shuxue:['π','x²','÷','∞'],yuwen:['氵','木','言','心'],yingyu:['Aa','ing','ed','Th'],wuli:['F=ma','λ','Ω','Δ'],huaxue:['H₂O','CO₂','Na⁺','pH'],shengwu:['DNA','酶','ATP','O₂'],lishi:['甲','子','丙','寅'],zhengzhi:['法','理','德','治'],dili:['°N','°E','等高','季风'],code:['{ }','</>','01','fn'],other:['学','思','问','行']};
  const icons=(GLYPHS[k]||syms).slice(0,4);
  return `<div class="sj-subjbg k-${k}" aria-hidden="true">${wmMap[k]||''}${icons.map((t,i)=>`<span class="bg-sym s${i+1}">${esc(t)}</span>`).join('')}</div>`;
 }
 function disciplinePanel(){
  const sub=curSubj(),m=subjMeta(),dirs=dirList();
  const raw=(s.text.trim()||s.material.trim());
  const cards=dirs.map((d,i)=>btn('askTopic:'+i,`<span class="t-top"><small>${esc(s.grade)}${esc(sub)} · 方向 0${i+1}</small><i class="t-mark">${esc(m.mark)}</i></span><b>${esc(d[0])}</b><p>${esc(d[1])}</p><span class="t-go">让模型讲解 ${icon('spark',14)}</span>`,'sj-topiccard fx-spot')).join('');
  return `<section class="sj-dir sj-discipline k-${m.key}">
   ${subjectBg()}
   <div class="sj-disc-body">
    <div class="sj-disc-head"><div><small>当前学科学习空间</small><h2>${esc(s.grade)} · ${esc(sub)}</h2></div><span class="sj-disc-badge">全学段模型讲解已接通</span></div>
    <p class="sj-disc-lead">本学科暂未内置逐节课本卡片，但你可以<strong>直接选下面的方向问模型</strong>（带确认度追问、不编造原文），或粘贴课本目录核对范围。</p>
    ${raw?`<div class="sj-askbar"><div><small>你上面输入的内容</small><b>${esc(raw.slice(0,60))}${raw.length>60?'…':''}</b></div>${btn('askCurrent','直接带着这个问题问 '+esc(sub)+' '+icon('spark',14),'primary')}</div>`:''}
    <div class="sj-disc-sub"><b>常见学习方向</b><small>点击卡片直接进入模型问答 · 非本地内置课本章节</small></div>
    <div class="sj-topics">${cards}</div>
    <div class="sj-disc-foot"><div class="flow">${btn('fillDir',icon('attach',15)+'粘贴我的课本目录/提纲','secondary')}${btn('remote','查公开教材目录与资料 '+icon('open',14))}</div><small>诚实边界：本地内置的逐节精讲与原创练习目前为大学高数上册 ${lessons.length} 点；${esc(s.grade)}${esc(sub)} 由模型讲解与公开资料核对实时支持。</small></div>
   </div>
  </section>`;
 }
 function mathExtraPanel(){
  const dirs=dirList().slice(0,4);
  return `<section class="sj-askmore"><div class="sj-disc-sub"><b>还想直接问${esc(s.grade)}数学？</b><small>点击卡片由模型讲解，带确认度追问</small></div><div class="sj-topics slim">${dirs.map((d,i)=>btn('askTopic:'+i,`<span class="t-top"><small>${esc(d[0])}</small></span><p>${esc(d[1])}</p><span class="t-go">问模型 ${icon('spark',13)}</span>`,'sj-topiccard slim fx-spot')).join('')}</div></section>`;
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
   const scope=school?`${s.grade}${s.subjects.includes('数学')?'数学':''}`:(curSubj()==='数学'?'同济高数上册':`${s.grade}${curSubj()}`);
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
   return `<div class="sj-study v2-page v2-study" data-subj="${esc(pick()?'数学':curSubj())}">${pick()?detail():catalog()+directory()}</div>`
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
    case 'grade':s.grade=j;s.edition='';s.focus='';s.tried=false;s.ids=[];s.idHint='';s.wrong=[];s.other=[];s.mentioned=[];s.clash=[];s.restricted=false;s.otherEdition=false;render();return;
     case 'subject':s.subjects=[j];s.focus='';s.tried=false;s.ids=[];s.idHint='';s.wrong=[];s.other=[];s.mentioned=[];s.clash=[];s.restricted=false;s.otherEdition=false;render();return;
     case 'filter':return filter();
     case 'saveFilter':{
       s.edition=$('#studyEdition').value.trim();s.area=$('#studyArea').value.trim();s.focus='';s.tried=false;s.ids=[];s.idHint='';s.wrong=[];s.other=[];if(box.open)box.close();render();return
     }
     case 'find':
       if(curSubj()!=='数学'||s.grade==='小学')return askCurrentInput();
       search();display();return;
     case 'askTopic':{
       const d=dirList()[Number(j)];if(!d)return;
       return launchModelQ(`${s.grade}${curSubj()}学习问题：「${d[0]}」——${d[1]}。请按${s.grade}阶段的要求讲明白；若涉及具体教材版本、册次或课文篇名，请先给出选项跟我确认，不要编造课本原文。`);
     }
     case 'askCurrent':return askCurrentInput();
     case 'fillDir':{
       const el=$('#studyQ');if(el){el.scrollIntoView({block:'center',behavior:'smooth'});el.focus({preventScroll:true});}
       tip(`可以把${s.grade}${curSubj()}的课本目录或复习提纲粘贴进上方输入框，点「问${s.grade}${curSubj()}」让模型按范围梳理。`);return;
     }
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
 function askCurrentInput(){
   const raw=(s.text.trim()||s.material.trim());
   if(!raw){const el=$('#studyQ');el&&el.focus({preventScroll:true});return tip('先输入你想问的'+curSubj()+'问题，或直接点击下方任意学习方向卡片。');}
   const prefix=raw.includes(curSubj())?`${s.grade}${curSubj()}`:`【${s.grade}${curSubj()}】（${s.edition?s.edition+' · ':''}）`;
   return launchModelQ(`${prefix} 学习问题：${raw}${curSubj()!=='数学'?'\n请按本学段要求讲解；若涉及具体教材版本或篇名，请先给出选项跟我确认。':''}`);
 }
 function launchModelQ(prompt){
   if(typeof Studio!=='undefined'&&Studio.askTopic)return Studio.askTopic(prompt);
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
