// 目录坐标按来源分别记录。视频课号、教材小目和题型编号不能互相套用。
const Curriculum = {
  sources: {
    book: {
      title: '同济《高等数学》第八版上册',
      url: 'https://xuanshu.hep.com.cn/front/book/findBookDetails?bookId=62cdab46938b7cc2960eedb1',
      note: '高教社目录 · ISBN 978-7-04-058981-8。章节按这本书标注，其他版次请核对小节名。'
    },
    video: {
      title: '对外经济贸易大学《高等数学（一）》',
      url: 'https://higher.smartedu.cn/course/690526435345b68214575560',
      note: '国家高等教育智慧教育平台 · 智慧树课程。按课号在目录中找，预览需登录。仅核对公开大纲，未核验播放。'
    },
    extra: {
      title: '同济第八版上册《穿透辅导与习题全解》',
      url: 'https://xuanshu.hep.com.cn/front/book/findBookDetails?bookId=6532b36274ce561611bd975f',
      note: '高教社目录 · ISBN 978-7-04-061289-9。按章找“常考题型”，样章未必包含该题型。'
    },
    ecust: {
      title: '华东理工大学《高等数学（上）》',
      url: 'https://mooc.s.ecust.edu.cn/course/441650000012658.html?articleId=104916&edit=false',
      note: '校方课程资料目录 · 课号独立编排。已核对资源名称，未核验播放权限。'
    },
    tsu: {
      title: '泰山学院 · 同济七版上册微课',
      url: 'https://math.tsu.edu.cn/tjqbsc/list.htm',
      note: '第七版同主题参考 · 在校方目录中找课名。部分微课使用 FLV 格式，浏览器可能无法播放。习题号请以手中版本为准。'
    }
  },
  lessons: [
    {
      id: 'limit', title: '函数极限',
      match: ['函数极限', '函数的极限', '左右极限', '左极限', '右极限', '单侧极限', '极限的定义', '求极限', '极限'],
      chapter: '第一章第三节 · 一', book: '函数极限的定义',
      video: '1.3.2 自变量趋向于常数时函数的极限', extra: '第一章 · 题型2',
      alt: {key: 'ecust', label: '2.2.3 函数极限的定义'},
      why: '这里讨论 x 靠近某个数时的情况。若 x 趋向无穷，应看上一讲 1.3.1。',
      prereq: '',
      explain: '算 x→a 的双侧极限，先比较两边靠近的值。两边都趋于同一个数，极限就等于它。比如 x≠2 时，(x²−4)/(x−2) 可以约成 x+2，所以 x→2 时极限是 4，即使原式在 2 处无定义。',
      quiz: [
        {q: 'x→3 时，(x²−9)/(x−3) 的极限是多少？', options: ['0', '6', '不存在'], correct: 1, why: '在 3 附近且 x≠3 时约去 x−3，留下 x+3，趋于 6。'},
        {q: 'x→0 时，|x|/x 的双侧极限是多少？', options: ['1', '0', '不存在'], correct: 2, why: '负数一侧恒为 −1，正数一侧恒为 1，两侧不同。'}
      ]
    },
    {
      id: 'equivalent', title: '等价无穷小替换',
      match: ['等价无穷小', '等价替换', '无穷小的比较', '无穷小比较', '等价代换', 'sinx/x'],
      chapter: '第一章第七节', book: '无穷小的比较',
      video: '1.7.3 等价无穷小在极限运算中的应用', extra: '第一章 · 题型5',
      alt: {key: 'ecust', label: '2.2.6 无穷小的比较'},
      why: '会认等价关系却常算错极限，直接练这讲的替换。想先弄懂等价的含义可看 1.7.1。',
      prereq: 'limit',
      explain: '两个无穷小之比趋于 1，求极限时就可在乘除中替换对应因子。用弧度时，u→0 有 sin u ∼ u、tan u ∼ u。比如 sin(2x)/x 趋于 2。遇到 x−sin x 这种相减抵消的式子，要保留更高阶项。',
      quiz: [
        {q: 'x→0 时，sin(5x)/(2x) 的极限是多少？', options: ['5/2', '1', '2/5'], correct: 0, why: '把整个 sin(5x) 换成 5x，约去 x 得 5/2。'},
        {q: 'x→0 时，tan(3x)/sin(4x) 的极限是多少？', options: ['4/3', '3/4', '1'], correct: 1, why: '分子等价于 3x，分母等价于 4x，系数不能丢。'}
      ]
    },
    {
      id: 'continuity', title: '函数连续性',
      match: ['函数的连续性', '函数连续性', '连续性', '分段函数连续', '连续条件', '可去间断点', '补定义', '连续'],
      chapter: '第一章第八节 · 一', book: '函数的连续性',
      video: '1.8.1 函数的连续性', extra: '第一章 · 题型6',
      alt: {key: 'ecust', label: '2.2.7 函数的连续性'},
      why: '先判断在一点能否接上。想给间断点分类，再看 1.8.3。',
      prereq: 'limit',
      explain: '要在内点 a 连续，左极限、右极限和 f(a) 必须三个相等。例如 x≠1 时 f(x)=x+2，两侧都趋于 3，只有把 f(1) 设为 3 才连续。',
      quiz: [
        {q: 'x≠2 时 f(x)=3x−1。要在 2 处连续，f(2) 应填多少？', options: ['2', '6', '5'], correct: 2, why: '两侧都趋于 3×2−1=5，点值要与它相等。'},
        {q: '某点左极限为 1，右极限为 2。只改该点的函数值，可以变连续吗？', options: ['不可以', '可以，改成 1.5', '可以，改成 2'], correct: 0, why: '改变一个点不会改变两边的极限。两个极限已经不同。'}
      ]
    },
    {
      id: 'derivative', title: '导数的定义',
      match: ['导数的定义', '导数定义', '导数的概念', '导数概念', '什么是导数', '导数是什么', '导数入门', '导数基础', '定义法求导', '差商', '瞬时变化率', '变化率', '导数'],
      chapter: '第二章第一节 · 二', book: '导数的定义',
      video: '2.1.1 导数的概念', extra: '第二章 · 题型1',
      alt: {key: 'ecust', label: '2.2.1 导数的定义'},
      why: '教材第二小目讲定义。贸大 2.1.2 已经开始算初等函数的导数，理解差商应从 2.1.1 开始。',
      prereq: 'limit',
      explain: '让 x 从 a 走到 a+h。函数值的变化量除以步长 h，得到平均变化率 [f(a+h)−f(a)]/h。当 h 趋于 0，若这个比值趋于一个有限数，它就是 f′(a)。例如 f(x)=x²，差商化简为 2a+h，所以 f′(a)=2a。',
      quiz: [
        {q: 'h→0 时，[f(3+h)−f(3)]/h 的极限若存在，表示什么？', options: ['f(3)', 'f′(3)', 'f′(0)'], correct: 1, why: '起点是 3，步长是 h。趋于 0 的是步长，求导的位置仍是 3。'},
        {q: '已知 f′(2)=4。h→0 时，[f(2+3h)−f(2)]/h 趋于多少？', options: ['4', '4/3', '12'], correct: 2, why: '实际步长是 3h。分母改为 3h，整个分式需再乘 3，得到 3f′(2)=12。'}
      ]
    },
    {
      id: 'tangent', title: '导数的几何意义',
      match: ['导数的几何意义', '导数的几何含义', '几何意义', '几何含义', '切线斜率', '切线方程', '切线', '斜率'],
      chapter: '第二章第一节 · 三', book: '导数的几何意义',
      video: '2.1.1 导数的概念', extra: '第二章 · 题型2',
      alt: {key: 'tsu', label: '第二章 · 导数的几何意义'},
      why: '贸大 2.1 大纲把切线斜率放在导数概念里。想单看几何意义，可按七版微课的同名标题找。',
      prereq: 'derivative',
      explain: '在可导点 a，切线过点 (a,f(a))，斜率是 f′(a)。用点斜式 y−f(a)=f′(a)(x−a)。例如 y=x² 在 x=2 处过 (2,4)，斜率为 4，切线为 y=4x−4。',
      quiz: [
        {q: '已知 f(1)=5，f′(1)=−2。曲线在 x=1 处的切线斜率是多少？', options: ['−2', '5', '1'], correct: 0, why: 'f(1) 给出高度 5，f′(1) 给出斜率 −2。'},
        {q: 'y=x² 在 x=3 处的切线是哪条？', options: ['y=3x', 'y=6x−9', 'y=6x+9'], correct: 1, why: '切点是 (3,9)，斜率为 2×3=6。代入 y−9=6(x−3)。'}
      ]
    },
    {
      id: 'differentiability', title: '可导与连续',
      match: ['可导与连续', '可导性与连续性', '连续和可导', '可导和连续', '连续一定可导', '可导一定连续', '连续不可导', '左右导数', '单侧导数', '可导性', '可导'],
      chapter: '第二章第一节 · 四', book: '函数可导性与连续性的关系',
      video: '2.1.4 函数可导性与连续性的关系', extra: '第二章 · 题型1',
      alt: {key: 'tsu', label: '第二章 · 可导与连续的关系'},
      why: '想判断尖点能否求导，直接看左右导数和连续性的关系。只算左右极限还不够。',
      prereq: 'derivative',
      explain: '可导一定连续，连续却可能有尖点。比如 |x| 在 0 连续，但左侧斜率为 −1，右侧为 1。两侧导数要相等且有限，内点才可导。',
      quiz: [
        {q: '已知 f 在 2 处可导，哪项一定成立？', options: ['f(2)=0', 'f′(2)=0', 'f 在 2 处连续'], correct: 2, why: '可导保证连续，函数值和导数值都可以不为零。'},
        {q: 'f(x)=|x−3| 在 3 处怎样？', options: ['连续但不可导', '可导且连续', '不连续'], correct: 0, why: '两边函数值都趋于 0，点值也是 0。但左右导数分别为 −1 和 1。'}
      ]
    },
    {
      id: 'formula', title: '基本求导公式',
      match: ['基本求导公式', '求导公式', '基本初等函数的导数', '导数公式', '幂函数求导', '幂函数的导数', '幂法则', '三角函数求导', '基本求导', '求导'],
      chapter: '第二章第二节 · 四', book: '基本求导法则与导数公式',
      video: '2.1.2 基本初等函数的导数', extra: '第二章 · 题型4',
      why: '先把幂函数和三角函数的导数认熟。贸大将这些公式放在 2.1.2，比教材的公式汇总更早。',
      prereq: 'derivative',
      explain: '正整数幂求导，把指数乘到前面，再把指数减 1。例如 (x⁴)′=4x³。常数的导数是 0。弧度制下 (sin x)′=cos x，(cos x)′=−sin x。',
      quiz: [
        {q: 'x⁵ 的导数是什么？', options: ['x⁴', '5x⁴', '5x⁵'], correct: 1, why: '指数 5 变成系数，剩下的幂次是 4。'},
        {q: 'cos x + 7 的导数是什么？', options: ['sin x', '−sin x + 7', '−sin x'], correct: 2, why: '余弦求导带负号，常数 7 求导为 0。'}
      ]
    },
    {
      id: 'product', title: '四则运算求导',
      match: ['四则运算求导', '求导的四则运算', '四则求导', '和差积商', '乘积求导', '乘积法则', '乘法求导', '积的导数', '商的导数', '商法则', '除法求导', '求导法则'],
      chapter: '第二章第二节 · 一', book: '函数的和、差、积、商的求导法则',
      video: '2.2.1 函数的和、差、积、商的求导法则', extra: '第二章 · 题型4',
      why: '两个函数相乘或相除先看 2.2.1。若一个函数套在另一个里面，就换到 2.2.3。',
      prereq: 'formula',
      explain: '和差逐项求导，乘积要轮流求导，(uv)′=u′v+uv′。例如 (x sin x)′=sin x+x cos x。商法则是 (u/v)′=(u′v−uv′)/v²，要求 v≠0。',
      quiz: [
        {q: 'x cos x 的导数是什么？', options: ['cos x−x sin x', '−sin x', 'cos x+x sin x'], correct: 0, why: 'x 的导数是 1，cos x 的导数是 −sin x。按乘积法则得 1·cos x+x·(−sin x)=cos x−x sin x。'},
        {q: '当 x≠−1，x/(x+1) 的导数是什么？', options: ['1/(x+1)', '−1/(x+1)²', '1/(x+1)²'], correct: 2, why: '分子为 (x+1)−x=1，分母为 (x+1)²。'}
      ]
    },
    {
      id: 'chain', title: '复合函数求导',
      match: ['复合函数的求导法则', '复合函数求导', '复合求导', '复合函数的导数', '复合函数', '链式法则', '链式求导', '内层求导', '多层求导'],
      chapter: '第二章第二节 · 三', book: '复合函数的求导法则',
      video: '2.2.3 复合函数的求导法则', extra: '第二章 · 题型4',
      alt: {key: 'tsu', label: '第二章 · 复合函数的求导法则'},
      why: '一个表达式嵌在另一个函数里，重点是补乘内层导数。2.2.1 讲的是和差积商。',
      prereq: 'formula',
      explain: '把内层暂记成 u。先对外层求导，保留 u 的原式，再乘 u′。例如 sin(3x) 的外层导数为 cos(3x)，内层导数为 3，所以结果是 3cos(3x)。',
      quiz: [
        {q: '(2x+1)³ 的导数是什么？', options: ['3(2x+1)²', '6(2x+1)²', '6x²'], correct: 1, why: '外层求导得 3(2x+1)²，再乘 2。'},
        {q: 'cos(x²) 的导数是什么？', options: ['−2x sin(x²)', '−sin(x²)', '2x cos(x²)'], correct: 0, why: '外层余弦求导得到负正弦，内层 x² 求导再乘 2x。'}
      ]
    },
    {
      id: 'higher', title: '高阶导数',
      match: ['高阶导数', '二阶导数', '二阶导', '二次求导', '三阶导', '求二阶', '求三阶', '二阶求导'],
      chapter: '第二章第三节', book: '高阶导数',
      video: '2.3.1 高阶导数概念', extra: '第二章 · 题型6',
      alt: {key: 'ecust', label: '2.2.12 高阶导数'},
      why: '二阶导数用连续两次求导得到。若已懂定义，下一讲 2.3.2 整理常用公式。',
      prereq: 'formula',
      explain: '先求 f′，再对这个结果求导得到 f″。例如 f(x)=x³，依次得到 3x²、6x。题目若问 f″(2)，两次求导后再代入 2。',
      quiz: [
        {q: 'f(x)=x⁴，f″(x) 是多少？', options: ['4x³', '16x²', '12x²'], correct: 2, why: '先求得 4x³，再求得 4×3x²。'},
        {q: 'f(x)=x³+5x，f″(−1) 是多少？', options: ['8', '−6', '6'], correct: 1, why: '一阶为 3x²+5，二阶为 6x，代入 −1 得 −6。'}
      ]
    },
    {
      id: 'implicit', title: '隐函数求导',
      match: ['隐函数求导', '隐函数的导数', '隐函数', '隐式求导', '方程两边求导'],
      chapter: '第二章第四节 · 一', book: '隐函数的导数',
      video: '2.4.1 隐函数的导数', extra: '第二章 · 题型7',
      alt: {key: 'tsu', label: '第二章 · 隐函数求导'},
      why: '方程里同时有 x、y，可以直接对两边求导。先解出一阶导数，再考虑 2.4.2 的高阶问题。',
      prereq: 'chain',
      explain: '把 y 看成 x 的函数。对 x²+y²=25 两边求导，得到 2x+2yy′=0。这里 y² 要乘内层的 y′。当 y≠0 时，解得 y′=−x/y。',
      quiz: [
        {q: '若 y 随 x 变化，对 x 求导时 y³ 变成什么？', options: ['3y²y′', '3y²', '3x²'], correct: 0, why: '对外层立方求导，继续乘内层 y 的导数。'},
        {q: '圆 x²+y²=25 在 (3,4) 处的切线斜率是多少？', options: ['3/4', '−4/3', '−3/4'], correct: 2, why: '代入 2x+2yy′=0，得到 6+8y′=0。'}
      ]
    },
    {
      id: 'differential', title: '微分的定义',
      match: ['微分的定义', '微分概念', '微分的概念', '微分与增量', '全增量', '求微分', '微分计算', '微分'],
      chapter: '第二章第五节 · 一', book: '微分的定义',
      video: '2.5.1 微分的概念及可微条件', extra: '第二章 · 题型8',
      alt: {key: 'ecust', label: '3.2.1 微分'},
      why: '先区分导数、微分和真实增量。想用微分估算数值，可继续看 2.5.3。',
      prereq: 'derivative',
      explain: '微分 dy=f′(x)dx 表示沿切线走出的纵向变化。若 y=x²，x 从 2 增到 2.1，dy=4×0.1=0.4，而真实增量是 2.1²−2²=0.41。',
      quiz: [
        {q: 'y=x³ 的微分是什么？', options: ['3x²', '3x² dx', 'x³ dx'], correct: 1, why: '先求导得 3x²，再乘 dx 才是微分。'},
        {q: 'y=x²，在 x=3 处取 dx=0.2，dy 是多少？', options: ['1.2', '1.24', '6'], correct: 0, why: 'dy=2×3×0.2=1.2。1.24 是真实增量。'}
      ]
    },
    {
      id: 'rolle', title: '罗尔定理',
      match: ['罗尔中值定理', '罗尔定理', '罗尔', '两端函数值相等', '端点值相等', '水平切线'],
      chapter: '第三章第一节 · 一', book: '罗尔定理',
      video: '3.1.1 罗尔中值定理', extra: '第三章 · 题型2',
      alt: {key: 'tsu', label: '第三章 · 罗尔定理'},
      why: '如果两个端点等高，要找区间内的一条水平切线，从罗尔定理开始。',
      prereq: 'differentiability',
      explain: '函数在 [a,b] 连续、在 (a,b) 可导且 f(a)=f(b)，就存在内部点 c 使 f′(c)=0。例如 x² 在 [−1,1] 两端等高，内部点 c=0 满足条件。别漏查区间里的尖点。',
      quiz: [
        {q: '以下哪个函数在 [−1,1] 上满足罗尔定理的全部条件？', options: ['f(x)=|x|', 'f(x)=x', 'f(x)=x²'], correct: 2, why: 'x² 在区间上连续、内部可导，端点值都为 1。绝对值函数在 0 处不可导，x 在两端取值不同。'},
        {q: 'f(x)=x²−4x 在 [0,4] 上满足罗尔定理，哪个 c 使 f′(c)=0？', options: ['2', '0', '4'], correct: 0, why: 'f′(x)=2x−4，令其为 0 得 c=2，落在开区间内。'}
      ]
    },
    {
      id: 'mean', title: '拉格朗日中值定理',
      match: ['拉格朗日中值定理', '微分中值定理', '拉格朗日', '中值定理', '平均变化率', '割线斜率', '平行于割线'],
      chapter: '第三章第一节 · 二', book: '拉格朗日中值定理',
      video: '3.1.4 拉格朗日中值定理', extra: '第三章 · 题型3',
      alt: {key: 'ecust', label: '3.2.2 中值定理'},
      why: '要让某点切线与两端的割线平行，选这一讲。即使两端不等高也可以用。',
      prereq: 'tangent',
      explain: '若函数在 [a,b] 连续且在 (a,b) 可导，就有内部点 c 使 f′(c)=[f(b)−f(a)]/(b−a)。比如 x² 在 [1,3] 的平均斜率是 4，解 2c=4 得 c=2。',
      quiz: [
        {q: 'f(x)=x² 在 [2,4] 上的平均变化率是多少？', options: ['12', '6', '4'], correct: 1, why: '变化量为 16−4=12，再除以区间长度 2。'},
        {q: 'f(x)=x³ 在 [0,3] 上，哪个内部点的导数等于平均变化率？', options: ['1', '3', '√3'], correct: 2, why: '平均变化率为 27/3=9。由 3c²=9 得 c=±√3，区间内只有正根。'}
      ]
    },
    {
      id: 'lhopital', title: '洛必达法则',
      match: ['洛必达法则', '洛必达', '洛比达', '罗必达', '罗比达', '未定式', '不定式', '0/0', '零比零', '无穷比无穷'],
      chapter: '第三章第二节', book: '洛必达法则',
      video: '3.2.1 洛必达法则（1）', extra: '第三章 · 题型5',
      alt: {key: 'ecust', label: '3.2.3 洛必达法则'},
      why: '分子、分母同趋零或绝对值同趋无穷，先检查使用条件。遇到其他未定式可再看 3.2.3。',
      prereq: 'formula',
      explain: '以 0/0 型为例。若在目标点附近（除该点外）分子分母都可导、分母导数不为零，且导数之比的极限存在，就可分别求导再取极限。例如 x→0 时，(eˣ−1)/x 的极限等于 eˣ 的极限 1。',
      quiz: [
        {q: 'x→0 时，哪一项是可以直接用洛必达法则的 0/0 型？', options: ['(eˣ−1)/x', '(1+x)/x', 'sin x/(1+x)'], correct: 0, why: '只有第一项分子、分母都趋于 0，且求导后比值趋于 1。'},
        {q: 'x→0 时，ln(1+4x)/x 的极限是多少？', options: ['1/4', '4', '1'], correct: 1, why: '分子分母同趋于 0。分别求导后是 [4/(1+4x)]/1，趋于 4。'}
      ]
    },
    {
      id: 'taylor', title: '泰勒公式',
      match: ['泰勒展开', '泰勒公式', '泰勒多项式', '麦克劳林', '泰勒', '展开到二阶'],
      chapter: '第三章第三节', book: '泰勒公式',
      video: '3.3.1 泰勒中值定理', extra: '第三章 · 题型6',
      alt: {key: 'ecust', label: '3.2.4 泰勒公式'},
      why: '先弄清展开点、导数和系数的关系。专练在 0 处展开，可接着看 3.3.2。',
      prereq: 'higher',
      explain: '对足够光滑的函数，在 0 附近用二次多项式近似时，取 f(0)+f′(0)x+f″(0)x²/2。二次项要除以 2，因为 x² 求两次导数会产生系数 2。例如 eˣ 的二次近似是 1+x+x²/2。',
      quiz: [
        {q: '若 f″(0)=8，在 0 处展开的 x² 系数是多少？', options: ['8', '4', '16'], correct: 1, why: '二次项系数是 f″(0)/2，等于 4。'},
        {q: 'cos x 在 0 处的二阶泰勒多项式是什么？', options: ['1+x²/2', '1−x', '1−x²/2'], correct: 2, why: '在 0 处函数值是 1，一阶导数为 0，二阶导数为 −1。'}
      ]
    },
    {
      id: 'extrema', title: '函数极值',
      match: ['函数极值', '极大值', '极小值', '局部最大', '局部最小', '驻点', '极值点', '求极值', '导数变号', '极值'],
      chapter: '第三章第五节 · 一', book: '函数的极值及其求法',
      video: '3.5.1 函数极值（1）', extra: '第三章 · 题型8',
      alt: {key: 'tsu', label: '第三章 · 函数极值的求法'},
      why: '判断局部高低先看极值。若要求闭区间最大、最小值，还要比较端点，可接着看 3.5.3。',
      prereq: 'formula',
      explain: '在连续函数的内部候选点两侧看导数符号。左正右负，先升后降，有极大值。左负右正，有极小值。例如 x³ 在 0 处导数为 0，左右两边导数都为正，所以没有极值。',
      quiz: [
        {q: '函数在 a 处连续，导数在左邻域为负、右邻域为正。a 是什么点？', options: ['极大值点', '无法判断', '极小值点'], correct: 2, why: '先递减再递增，函数值在 a 附近先降低后升高。'},
        {q: 'f(x)=x²−6x 在哪里取极小值？', options: ['x=3', 'x=−3', 'x=6'], correct: 0, why: '导数是 2x−6。在 3 左边为负，右边为正。'}
      ]
    },
    {
      id: 'integral', title: '不定积分与原函数',
      match: ['不定积分与原函数', '原函数与不定积分', '不定积分', '原函数', '积分常数', '求原函数', '基本积分', '积分入门', '积分'],
      chapter: '第四章第一节 · 一', book: '原函数与不定积分的概念',
      video: '4.1.1 原函数与不定积分概念', extra: '第四章 · 题型1',
      alt: {key: 'ecust', label: '6.2.1 §6.1 不定积分的基本积分法（1）'},
      why: '没有上下限、要找一族原函数时，从这讲开始。拿到基本积分表后再看 4.1.2。',
      prereq: 'formula',
      explain: '在一个区间上，若 F′(x)=f(x)，F 就是 f 的一个原函数。不定积分要写出全部原函数 F(x)+C。比如 ∫2x dx=x²+C，因为常数 C 的导数始终为 0。',
      quiz: [
        {q: '∫3x² dx 应写成哪一项？', options: ['6x+C', 'x³+C', 'x³/3+C'], correct: 1, why: '对 x³+C 求导恰好得到 3x²。'},
        {q: '已知 F′(x)=2x，且 F(1)=5。F(x) 是什么？', options: ['x²+5', 'x²−4', 'x²+4'], correct: 2, why: '先写 F(x)=x²+C，再代入 1+C=5 得 C=4。'}
      ]
    },
    {
      id: 'substitution', title: '换元积分法',
      match: ['第一类换元法', '第一换元法', '换元积分法', '换元积分', '凑微分', '换元法', '线性换元', '换元'],
      chapter: '第四章第二节 · 一', book: '第一类换元法',
      video: '4.2.1 凑线性函数的微分', extra: '第四章 · 题型4',
      alt: {key: 'tsu', label: '第四章 · 第一换元法及其应用'},
      why: '先练内层为 ax+b 的线性换元。这里的关键是把 dx 一起换掉，避免漏掉常数倍。',
      prereq: 'integral',
      explain: '算 ∫cos(3x) dx 时，令 u=3x，得 du=3 dx，故 dx=du/3。原式变成 ∫cos u du / 3，结果是 sin(3x)/3+C。对结果求导就能查出系数是否正确。',
      quiz: [
        {q: '令 u=5x−1，dx 应该换成什么？', options: ['du/5', '5 du', 'du'], correct: 0, why: '两边取微分得 du=5 dx，故 dx=du/5。'},
        {q: '∫sin(2x+1) dx 的结果是？', options: ['−cos(2x+1)+C', '−cos(2x+1)/2+C', 'cos(2x+1)/2+C'], correct: 1, why: '令 u=2x+1，dx=du/2。sin u 的原函数可取 −cos u。'}
      ]
    },
    {
      id: 'parts', title: '分部积分法',
      match: ['分部积分法', '分部积分', '乘积积分', '分部法'],
      chapter: '第四章第三节', book: '分部积分法',
      video: '4.3.1 分部积分法公式（1）', extra: '第四章 · 题型6',
      alt: {key: 'tsu', label: '第四章 · 分部积分法及其应用'},
      why: '两个因子相乘，其中一个求导能变简单、另一个容易积分时，先试分部积分。',
      prereq: 'integral',
      explain: '记住 ∫u dv=uv−∫v du。算 ∫x eˣ dx，取 u=x、dv=eˣ dx，那么 du=dx、v=eˣ。原式变成 x eˣ−∫eˣ dx，得到 (x−1)eˣ+C。',
      quiz: [
        {q: '算 ∫x sin x dx，取 u=x，dv=sin x dx。v 可取哪一个？', options: ['cos x', 'sin x', '−cos x'], correct: 2, why: 'v 求导要还原 sin x，−cos x 正好满足。'},
        {q: '∫x cos x dx 等于什么？', options: ['x sin x+cos x+C', 'x sin x−cos x+C', 'x cos x+sin x+C'], correct: 0, why: '令 u=x、dv=cos x dx 得 x sin x−∫sin x dx，即 x sin x+cos x+C。'}
      ]
    }
  ]
};

// 宋浩老师官方《高等数学》2.0。第 2 个分集是图书介绍，故链接参数 p 与讲号不同。
// played 仅表示在未登录的桌面 Chrome 中观察到播放进度前进，不保证完整播放。
Curriculum.clips = {
  limit: {url: 'https://www.bilibili.com/video/BV1CAxaeHEeH/?p=7', title: '6 函数极限定义', played: false},
  equivalent: {url: 'https://www.bilibili.com/video/BV1CAxaeHEeH/?p=12', title: '11 无穷小的比较 等价无穷小替换', played: false},
  continuity: {url: 'https://www.bilibili.com/video/BV1CAxaeHEeH/?p=13', title: '12 连续', played: false},
  derivative: {url: 'https://www.bilibili.com/video/BV1CAxaeHEeH/?p=17', title: '16 导数的定义', played: true},
  tangent: {url: 'https://www.bilibili.com/video/BV1CAxaeHEeH/?p=18', title: '17 导数几何含义', played: true},
  differentiability: {url: 'https://www.bilibili.com/video/BV1CAxaeHEeH/?p=19', title: '18 可导与连续关系', played: false},
  formula: {url: 'https://www.bilibili.com/video/BV1CAxaeHEeH/?p=20', title: '19 求导公式', played: false},
  product: {url: 'https://www.bilibili.com/video/BV1CAxaeHEeH/?p=23', title: '22 基本求导法则与公式', played: true},
  chain: {url: 'https://www.bilibili.com/video/BV1CAxaeHEeH/?p=22', title: '21 复合函数求导', played: true},
  higher: {url: 'https://www.bilibili.com/video/BV1CAxaeHEeH/?p=24', title: '23高阶导数', played: false},
  implicit: {url: 'https://www.bilibili.com/video/BV1CAxaeHEeH/?p=25', title: '24 隐函数求导对数求导', played: false},
  differential: {url: 'https://www.bilibili.com/video/BV1CAxaeHEeH/?p=27', title: '26 微分', played: false},
  rolle: {url: 'https://www.bilibili.com/video/BV1CAxaeHEeH/?p=29', title: '28 微分中值定理', played: true},
  mean: {url: 'https://www.bilibili.com/video/BV1CAxaeHEeH/?p=29', title: '28 微分中值定理', played: true},
  lhopital: {url: 'https://www.bilibili.com/video/BV1CAxaeHEeH/?p=30', title: '29 洛必达法则', played: false},
  taylor: {url: 'https://www.bilibili.com/video/BV1CAxaeHEeH/?p=31', title: '30 泰勒公式', played: false},
  extrema: {url: 'https://www.bilibili.com/video/BV1CAxaeHEeH/?p=34', title: '33 极值', played: false},
  integral: {url: 'https://www.bilibili.com/video/BV1CAxaeHEeH/?p=38', title: '37 不定积分的定义', played: false},
  substitution: {url: 'https://www.bilibili.com/video/BV1CAxaeHEeH/?p=40', title: '39 第一换元积分法', played: false},
  parts: {url: 'https://www.bilibili.com/video/BV1CAxaeHEeH/?p=42', title: '41 分部积分法', played: false}
};
