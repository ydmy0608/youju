// 各指南独立保存引文和适用边界。每次调用只用当前材料与答复重算。
(() => {
  'use strict'
  const missing = '暂不确定'
  const undecided = /^(?:不确定|暂不确定|不知道|未知|说不准|不清楚|待确认|还没查)/
  const one = (yes, no) => yes && no ? 2 : yes ? 0 : no ? 1 : -1
  const number = s => Number(s) || '零一二三四五六七八九十'.indexOf(s)
  const asText = t => String(t || '').trim()
  function run(id,text='',answers={}) {
    const fields=[], actions=[], sources=[]
    let title, scope, message
    const input = asText(text).normalize('NFKC').replace(/[ \t]+/g,'')
    const add = (level, title, detail, ref=1) => actions.push({title,detail,level,ref:String(ref)})
    const cite = (title,url,where,quote) => sources.push({id:String(sources.length+1),title,url,where,quote})
    // 预填只采用明确状态。自填覆盖旧答案，无法映射的内容不能触发肯定判断。
    function ask(key,label,question,why,options,read,hint='') {
      const manual=asText(answers?.[key])
      const raw=manual ? manual.normalize('NFKC').replace(/\s+/g,'') : input
      const idx=options.indexOf(manual)
      const selected=idx>=0?idx:manual && undecided.test(manual)?-1:read(raw,!!manual)
      const matched=typeof selected==='string'?selected:options[selected]
      const value=matched ? (manual || matched) : ''
      fields.push({key,label,ask:question,why,options,value,hint})
      return selected
    }
    const check = (key,label,question,why,options,read) => ask(key,label,question,why,[...options,missing],read)
    const wrongYear = (year,scopeName) => {
      if (new RegExp('(?:我(?:要|报|申请|参加|是)?|本次|目标|办理|改成|换成|^)(?!'+year+')20[12]\\d(?:年|届)').test(input)) {
        add('warn','先换成要办理的那一版','下面仅对照'+scopeName+'。请补上对应年度的正式通知和补充通知，不能沿用旧时间或判定资格。')
      }
    }
    if (id==='cc') {
      title='核对双平台报名和院内要求'
      scope='华中师范大学 · 2026 创新大赛校赛 · 历史复盘，6 月节点已过'
      cite('华中师大本科生院 · 校赛通知','https://jwc.ccnu.edu.cn/info/1103/28551.htm','2026-05-27 · 三，第 2、4、7 点','未同时在两个平台成功报名的项目不能参与校赛、省赛和国赛。')
      cite('人工智能教育学部 · 初赛通知','https://foaie.ccnu.edu.cn/info/1008/13583.htm','2026-06-02 · 二及报名和材料提交（一）','学部初赛报名截止时间：6月9日24：00前')
      wrongYear(2026,'2026 年校赛')
      const dept=check('dept','所在院系','项目从人工智能教育学部参加初赛吗？','学部有更早的报名要求，不能套给其他学院。',['人工智能教育学部','其他院系'],(t,m)=>{
        if (/其他院系|不是(?:人工智能教育|AI)学部|不在(?:人工智能教育|AI)学部/.test(t)) return 1
        return /(?:^|我(?:是|在|来自)?|华中师(?:范大学|大)?|所在院系:|院系:|[，,。\s·])(?:人工智能教育|AI)学部(?!.*(?:关于举办|的通知))/.test(t) && !/是否|是不是/.test(t) ? 0 : m && /学院$/.test(t)?1:-1
      })
      const segments=input.split(/(?=赛链|全国大学生创业服务网|(?:国赛|全国|官方|大赛官方)(?:报名)?(?:平台|系统|网站|网))|[，,。！!；;？?\n]/)
      function receipt(key,name,re) {
        // A platform heading can cover several fields and more than one status.
        const lines=[]
        let inReceipt=false
        for(const s of segments){
          if(!s)continue
          if(re.test(s)){inReceipt=true;lines.push(s);continue}
          if(!inReceipt)continue
          if(/^(?:当前|项目|报名|提交|审核)?状态[:：]/.test(s))lines.push(s)
          else if(!/^(?:项目名(?:称)?|作品名称|赛道|组别|负责人|时间|项目编号)[:：]/.test(s))inReceipt=false
        }
        const status = (s) => {
          if (/尚不清楚|不确定|不知道|没查|不能确认|不知是否/.test(s)) return -1
          if (/未成功|未(?:完成)?(?:提交|报名|注册)|未报|待提交|草稿|暂存|没(?:有)?(?:交|报|提交|注册)|退回|失败|撤销|撤回|取消|作废|驳回|无效|尚未|只(?:有|是)?注册|仅注册|未通过|没有成功|没有报名成功/.test(s)) return 1
          if (/是否|了吗|须|需|应当|才算|必须|怎么|如何|要求|方视为|如果|一旦|假如/.test(s)) return -1
          if (/报名成功|成功报名|报名状态[:：]成功|已报上|报上了|已有成功记录/.test(s))return 0
          return /已(?:经)?(?:报名|提交)|提交成功|已报$|报完了|提交了|审核通过|^成功$/.test(s)?2:-1
        }
        const state=ask(key,name+'状态',name+'的项目详情页现在显示什么？','账号注册、草稿和交过材料都不能替代最终成功记录。',['已有成功记录','未提交或被退回','待确认最终状态'],(t,m)=>{
          const data=m?[t]:lines
          const found=data.map(status)
          const res=one(found.includes(0),found.includes(1))
          return res===-1&&found.includes(2)?2:res
        })
        const contradiction=(state===0||lines.some(s=>status(s)===0)) && (state===1||lines.some(s=>status(s)===1))
        if(contradiction) fields.at(-1).value=''
        if (contradiction) add('warn',name+'有两种状态','同一平台出现已交和未完成记录。核对项目编号、时间和最后一份回执，不能直接判成功。')
        else if (state===0) add('done',name+'已有成功记录','按提供的状态记录，保留含项目名称和时间的回执。未连接平台核验。')
        else if (state===1) add('warn',name+'尚未完成','请核查退回原因或草稿状态，联系学院确认处理记录。另一平台的成功回执不能替代。')
        else add('todo','核对'+name+'的最终状态','查看对应项目详情和提交时间。只注册账号、只点保存或仅显示已提交时，仍要查报名是否成功。')
        return contradiction?-1:state
      }
      const race=receipt('race','赛链',/赛链/)
      const web=receipt('web','官方平台',/全国大学生创业服务网|(?:国赛|全国|官方|大赛官方)(?:报名)?(?:平台|系统|网站|网)/)
      if (race!==0 || web!==0) add('warn','还不能确认双平台报名成功','赛链和全国大学生创业服务网必须分别成功。校级赛链截止为 6 月 15 日 24:00，官方平台开放及截止另核正式安排。')
      const same=check('same','项目一致性','两份回执的项目名、赛道、组别和负责人一致吗？','同一平台的两个项目也可能各有成功回执。',['已核对一致','有不一致'],(t,m)=>{
        if (/不一致|对不上|不相同|不同名|名称不同|不一样/.test(t)) return 1
        for(const key of ['项目名称','项目名','赛道','组别','负责人']) {
          const vals=segments.map(s=>s.match(new RegExp(key+':([^|、：: ]{1,40})'))?.[1]).filter(Boolean)
          if(new Set(vals).size>1) return 1
        }
        return /已核对一致|回执(?:完全)?一致|信息一致|两边一致/.test(t) || m&&/^一致$/.test(t)?0:-1
      })
      if(same===1) add('warn','两份记录可能对应不同项目','逐项比对项目名、负责人、赛道、组别，向院内负责老师核实是否串项。此处为自查建议。')
      const team=check('group','所在组别','参加的是创业组吗？','已成立公司时，创业组有额外附件要求。',['创业组','其他组别'],(t,m)=>{
        const first=t.split('\n')[0]
        if(/非创业组|不是创业组|创意组|其他组别/.test(first)) return 1
        return /(?:^|参加|我是|学部的?|学院的?|组别:|报名?的?是?|[，,。·])创业组(?!中|和)|创业组[，,。]|创业组学生/.test(first)||m&&/^创业$/.test(first)?0:-1
      })
      if(team===0) {
        const company=check('company','公司注册','参赛团队是否已注册成立公司？','只看公司登记，和平台注册是两件事。',['公司已注册','公司未注册'],(t,m)=>{
          const s=m?t:t.split(/[，,。；;\n]/).filter(x=>/公司|创业组/.test(x)&&!/须|需|如果|服务网|平台注册|账号|系统/.test(x)).join('，')
          if(/不确定|不知道|是否|未确认/.test(s))return -1
          if (/尚未|没(?:有)?(?:注册|成立|公司)|未注册|未成立|无公司|还没/.test(s)) return 1
          return /已(?:经)?(?:注册|成立)|注册了|成立了|有营业执照/.test(s)?0:-1
        })
        if(company===0) add('todo','核验公司证照附件','按校级通知核对组织机构代码证、营业执照及其他支撑材料。证照合一的替代形式请问院方，不能自行免交。')
        else if(company===1) add('info','未触发已注册公司的附件要求','仍需按当年赛道规则确认组别资格。未注册不等于一定能参加创业组。')
        else add('todo','先查公司登记状态','未明确公司状态，暂不能判断证照附件是否适用。')
      }
      if(dept===0){
        const mail=check('mail','学部邮件','学部初赛指定邮箱已有完整材料的发送记录吗？','平台提交和院内邮件分别核对。',['已发送并核对附件','没有发送'],(t,m)=>/未发|没有发|没发|未寄|还没发|漏发/.test(t)?1:/(?:邮件|邮箱).{0,5}已发|已发(?:送)?(?:了)?邮件|已发并核对/.test(t)||m&&/已发/.test(t)?0:-1)
        add(mail===1?'warn':mail===0?'info':'todo',mail===1?'漏了学部初赛邮件':mail===0?'复核邮件附件和送达状态':'另查学部初赛邮件','核对参赛材料、项目申请表和附件 2 汇总表。压缩包按「赛道+项目名称+负责人姓名」命名，确认收件地址及有无退信。',2)
        add('info','院内比校级早 6 天','学部赛链截止 6 月 9 日 24:00。6 月 15 日 12:00 是学部上报节点，不能当个人补交窗口。',2)
      } else add('todo','查本院内部通知','学校只规定了校级节点，请核对本院是否另有报名截止和邮箱要求。',1)
      message='老师您好，想核实 2026 创新大赛项目的双平台记录。'+(dept===0?'能否帮我确认学部初赛邮件是否收齐、项目是否进入上报名单？':'本院当时的收件要求和项目上报记录在哪里查询？')+(team===0?'创业组证照附件还需怎样核对？':'')
    }
    if(id==='csu'){
      title='推免加分，证书来得及吗？'
      scope='中南大学邓迪国际学院 · 2026 与 2027 届历史复盘'
      cite('邓迪国际学院 · 2027 届细则','https://dii.csu.edu.cn/info/1036/3206.htm','二（三）（四）、四第 2 点 · 网页发布 2026-09-12 11:51','材料受理截止时间为9月9日12点，过期不再补充。')
      cite('邓迪国际学院 · 2026 届细则','https://dii.csu.edu.cn/info/1036/2962.htm','二（三）（四）、四第 2 点 · 2025 年 9 月','同一类别已获学校专项加分者，在学院评价中不再重复加分。')
      cite('学生经验 · 给学弟学妹的一点建议','https://diicsu.site/d/47-gei-xue-di-xue-mei-de-yi-dian-jian-yi','第 6 节 · 个人回忆，仅用来提出问题','好像每一届都不一样。')
      const year=ask('year','毕业届别','申请的是哪一届推免？','毕业届别比材料提交年份晚一年。',['2027 届','2026 届','其他届别'],(s,m)=>one(/2027届/.test(s)||m&&s==='2027',/2026届/.test(s)||m&&s==='2026'))
      if(year===0||year===1){
        const later=year===0
        const submitted=check('evidence','加分交件',later?'2026 年 9 月 9 日中午 12 点前，加分申请和证明交到年级辅导员处了吗？':'2025 年 9 月 12 日提交过加分申请和支撑材料吗？','只交基本登记表，不代表已交专项材料。',['按时交了全套材料','没有按时交齐'],(s,m)=>{
          if(/没交|未交|没有按时|未提交|还没交|没提交|没赶上|只交了|未交齐|未按时|没来得及/.test(s))return 1
          return /按时(?:提交|交)|截止前(?:已)?(?:交齐|提交)|已交齐/.test(s)||m&&/已交|交过|已提交/.test(s)?0:-1
        })
        const recognized=check('approval','认定日期','相关部门是否在'+(later?'2026':'2025')+' 年 9 月 10 日或之前认可了成绩？','拿证日期、认定日期和学校收件日期要分开。',['9 月 10 日或之前认可','9 月 10 日后认可'],(s,m)=>{
          const day=s.match(/9月(\d{1,2})[日号](?:才|已|正式)?(?:认定|认可|获认可)/) || m&&s.match(/9月(\d{1,2})[日号]?$/)
          return day&&+day[1]>=1&&+day[1]<=30?(+day[1]<=10?0:1):-1
        })
        if(later){
          const lateCard=/9月(?:9日(?:下午|晚上)|(?:1\d|2\d|30)[日号])(?:才)?(?:拿|领|收到|获得|发证)/.test(input)
          add(submitted===1||recognized===1||lateCard&&submitted!==0?'warn':'todo',
            submitted===1?'已错过专项材料受理时间':lateCard?'拿到证书时，专项交件已截止':'加分材料先于成绩认定截止',
            '2026 年 9 月 9 日 12:00 前，附件 5 和相关证明交年级辅导员，需文件及证书原件。过期不补。'+(submitted===0?'保留已交凭据，复核原件及受理记录。':'不能等到 9 月 10 日拿证再首次交件。'))
          add('info','9 月 10 日还有两个不同节点','15:00 前交附件 4 和电子成绩单。17:00 以教务系统为准核对加权平均分和专业排名。两项都不延长专项材料受理时间。')
          add('warn','网页发布晚于交件节点','页面标注 2026 年 9 月 12 日发布，晚于正文列出的受理时间。向辅导员核实当时的预通知和实际收件记录，不据此推断延期。')
          add('info','9 月 12 日来自上一届','2026 届在 2025 年 9 月 12 日提交。2027 届的 9 月 12 日已是学院综合评定。',2)
        } else {
          add(submitted===1?'warn':'todo','2026 届在 2025 年交件','9 月 12 日交附件 4、附件 5、相关支撑材料和电子成绩单。核验原件和收件记录，不能套用下一届的 9 月 9 日。',2)
        }
        add(recognized===1?'warn':recognized===0?'info':'todo',recognized===1?'成绩认定已超过规定日期':'查成绩正式认定时间','该届要求 9 月 10 日及之前认可的成绩。'+(recognized===0?'仅满足时间条件，另查是否及时受理。':'核对正式文件中的认定时间，不能用发证日代替。'),year+1)
        const dup=check('bonus','同类加分','同类别成果已有学校专项加分吗？','同一类别不重复按校院两级相加。',['有学校专项加分','没有学校专项加分'],(t,m)=>/没有校级|没有学校|未获校级|无校级/.test(t)?1:/已获学校|已有校级|已拿校级/.test(t)||m&&/^有/.test(t)?0:-1)
        add(dup===0?'warn':'info',dup===0?'同类成果不能再加院分':'2.5 分是学院部分的上限','同类取最高分，校级已加分的同类不再加院分。专项评价累计不超过 10 分，其中学院加分不超过 2.5 分，实际分值以审核结果为准。',year+1)
      } else add('todo','等本届细则确认日期','两届提交日不同，需补充实际毕业届别的细则、预通知或年级收件要求。')
      message='老师您好，想核对'+(year===0?'2027 届':year===1?'2026 届':'本届')+'推免专项材料。请问当时采用哪份预通知，如何查询证书原件是否按时受理、成绩认定日期及校院同类加分审核结果？'
    }
    if(id==='shmtu'){
      title='专科跨考，先核报考身份和专业'
      scope='上海海事大学 · 2027 硕士招生历史复盘 · 2026 年 10 月网报已结束'
      cite('上海海事大学 · 2027 招生章程','https://info.shmtu.edu.cn/2026/1019/c10192a332853/page.htm','第九、十、十二、三十一条','以同等学力身份报考我校的考生，不得跨学科专业报考')
      cite('上海海事大学 · 研招常见问题','https://yz.shmtu.edu.cn/8924/list.htm','2026 年 9 月更新 · 第 5 问','报考工商管理、工程管理、法律（非法学）专业除外')
      cite('上海海事大学 · 2011 简章','https://info.shmtu.edu.cn/2010/0905/c9560a154867/page.htm','历史对照 · 报考条件第 3 项','从高职高专毕业到2011年9月1日')
      cite('嘉兴南湖学院 · 张雪峰讲座报道','https://xgb.jxnhu.edu.cn/info/1127/5479.htm','2022 年 · 仅参考对照方法，非资格依据','招生简章、录取情况、毕业生就业等信息进行讲解比对')
      cite('上海海事大学 · 全日制招生目录','https://yz.shmtu.edu.cn/_upload/article/files/29/65/96cf32d2414882eb1a610105ebf6/8b98b821-57dc-473b-a0cf-5e2f73dddfbf.pdf#page=22','2027 年 · 第 22 页 035101 同等学力加试','1.法理学 2.民法')
      wrongYear(2027,'2027 硕士招生章程')
      const identity=check('identity','报考身份','报考时凭什么学历？','专升本后以本科学历报考的条件不同。',['专科同等学力','本科毕业学历'],(s,m)=>/本科已毕业|本科毕业证已取得|已取得本科毕业证|以本科毕业/.test(s)?1:/(?:以|按)同等学力|我(?:是)?专科毕业|我(?:是)?大专毕业/.test(s)||m&&/专科|大专/.test(s)?0:-1)
      if(identity===0){
        const program=ask('program','目标专业','目标专业是哪一类？','跨考与额外交材料的例外范围不同。',['普通专业','法律（非法学）','工商管理或工程管理硕士'],(s,m)=>{
          if (/法律\(非法学\)|法硕非法学|035101/.test(s))return 1
          if (/工商管理硕士|工程管理硕士|\b(?:MBA|MEM)\b/i.test(s))return 2
          return /信息工程学院|软件工程|计算机技术|08540[1-5]|国际法学/.test(s)?0:-1
        },'例如 035101，或信息工程学院软件工程')
        if(program===0){
          const cross=check('cross','跨考判定','研招办已确认你属于跨学科专业吗？','专业名称不同不一定等于跨学科专业。',['确认跨学科专业','确认不跨'],(s,m)=>/确认不跨|确认同专业/.test(s)?1:/确认跨学科/.test(s)?0:-1)
          add(cross===0?'warn':cross===1?'info':'todo',cross===0?'该路径受跨考限制':'先核实专业是否跨学科','普通专业的同等学力考生不得跨学科专业。向研招办提供前置专业与目标专业代码核实，不要仅凭专业名称判断。')
        } else if(program===1||program===2){
          add('warn','跨考例外不等于免交件',program===1?'常见问题把法律（非法学）列为跨考例外。章程第十条另要求前置专业为非法学且符合第九条，需向研招办核实具体口径。第十二条的免交名单没有它。':'常见问题列出工商管理、工程管理的跨考例外，还要对照章程第十条工作经验要求。',2)
        } else add('todo','核实专业代码','跨考限制列出三个专业例外，单独交件只豁免其中两个。先问清具体专业。',2)
        if(program===2){
          add('warn','另核 5 年工作经验','专科同等学力报这两类硕士须符合相关学业要求，并有 5 年以上工作经验。第十二条的单独发送证明要求将两类排除，网报和其他审核仍要完成。')
        } else if(program===0||program===1){
          const gap=check('years','毕业年限','专科毕业到录取当年入学前满 2 年吗？','年限按毕业到入学前计算，不按网报当天。',['满 2 年','不满 2 年'],(s,m)=>/不满两年|不满2年|不足两年/.test(s)?1:/我(?:已经|已)?满[两2]年|到入学前满[两2]年/.test(s)||m&&/^满[两2]年/.test(s)?0:-1)
          add(gap===1?'warn':'todo',gap===1?'年限尚不足':'两年只是其中一项','另核英语四级、至少 8 门相关本科主干课成绩证明、第一作者在公开出版专业学术期刊上发表的相关论文。论文由报考学院认定。')
          if(program===1) add('info','全日制 035101 的加试','2027 全日制目录列出法理学和民法。加试安排不能反推已经具备报考资格。',5)
        }
        if(program!==2) add('todo','另查研招办邮箱交件记录','2026 年 10 月 24 日前，除工商管理和工程管理硕士外，同等学力考生须发送毕业或结业证、课程成绩单、四级证明、学术论文的原件扫描件。网报成功不能替代。')
      } else add('todo','核本科资格或补报考身份','本科毕业、专升本在读与本科结业要区分，请按第九条核毕业证取得时间和报考身份。')
      add('info','保留年限算法，重新查专业限制','2011 年简章也按入学节点计算。历史经验不能证明 2027 年能跨考，更不能直接用于下一批招生。',3)
      message='老师您好，我的前置专业是【专业及代码】，想报【目标专业及代码】。请问是否属于跨学科专业，报考身份和单独交件要求如何认定？'
    }
    if(id==='whu'){
      title='团队竞赛，自己能计多少？'
      scope='武汉大学新闻与传播学院 · 本科生 · 2025 年 9 月起施行的修订版试算'
      const url='https://journal.whu.edu.cn/uploadfiles/20260331qkrmy.pdf#page='
      cite('武汉大学新传院 · 学科竞赛表三',url+'14','附件 2 · 第 14 页，表三及备注（一）','参见本科生院出具的赛事目录，其他不予加分。')
      cite('团队贡献及同一项目规则',url+'13','附件 2 · 第 13 至 14 页，C3','同一项目获不同等级奖，只计最高分')
      cite('板块上限和权重',url+'5','第十七、十八条 · 第 5 页','每个测评板块设定上限为 30 分，F3累计设定上限为 100 分。')
      const category=ask('category','赛事目录','本科生院对应年度目录把本赛事列在哪一类？','同为省级二等奖，I 类取 8 分，II 类取 6 分，目录外不加。',['I 类','II 类','未列入目录'],(s,m)=>{
        if(/未列入|未收录|目录外|不在目录/.test(s)) return 2
        if(/不清楚|不确定|没查|是不是|是否|可能|学长说|听说|不知|没核对/.test(s))return -1
        return one(/(?:^|[^I])(?:I|一|1)类/i.test(s)||m&&s==='I',/(?:II|二|2)类/i.test(s)||m&&s==='II')
      },'没有确认目录可填写“不确定”')
      const tiers=['国家级','省级','校级','院级'], awards=['一等奖','二等奖','三等奖','优秀奖']
      const level=ask('award','证书奖级','证书上的学科竞赛级别和奖项是什么？','按表三选档。文体、科研立项等另有规则。',['省级二等奖','国家级一等奖','省级一等奖'],(s,m)=>{
        const found=[...s.matchAll(/(国家级|国家|国|省级?|校级?|院级?)(?:竞赛|比赛|学科竞赛)?(特等?奖|一等?奖?|二等?奖?|三等?奖?|优秀奖)/g)].map(x=>tiers['国省校院'.indexOf(x[1][0])]+awards[Math.max(0,'一二三优'.indexOf(x[2][0]))])
        return new Set(found).size===1 ? found[0] : ''
      },'也可填国家级三等奖、校级优秀奖等')
      const award=typeof level==='number'&&level>=0?fields.at(-1).options[level]:level
      const total=ask('members','团队规模','这项获奖证书上有几名成员？','同等贡献时按人数平分，其他情况按本人位次。',['1 人','3 人','5 人'],(s,m)=>{
        const hit=s.match(/(\d{1,2}|[一二三四五六七八九十])(?:个)?人(?:团队|组队|合作|队伍|一队|组|参赛|[，,。]|$)/)||m&&s.match(/^(\d{1,2}|[一二三四五六七八九十])$/)
        return hit&&number(hit[1])>0?number(hit[1])+' 人':/个人赛|单人赛/.test(s)?'1 人':''
      },'例如 4 人')
      const n=typeof total==='number'?[1,3,5][total]:parseInt(total)
      const equal=n===1?1:check('equal','贡献认定','赛事举办方明确说明成员贡献相同吗？','队内口头约定不能替代举办方说明。',['举办方明确相同','举办方未明确'],(s,m)=>{
        if(/未明确|没写|未说明|没说明|没有明确|没有说明|贡献不同|不等同|未同等|非同等|不同等|不相同|不均等/.test(s))return 1
        return /(?:主办方|举办方|赛事方|证书).{0,8}(?:同等贡献|贡献相同|贡献度相同|等贡献|贡献均等)/.test(s)||m&&/同等贡献|明确相同|贡献相同/.test(s)?0:-1
      })
      const rank=n===1?1:ask('rank','本人位次','你在获奖证书名单中排第几？','按证书顺序，学科竞赛加分最多到第五名。',['第 1 名','第 2 名','第 3 名'],(s,m)=>{
        const hit=s.match(/(?:我(?:的)?(?:排名?|位次|是)?|证书(?:上)?排名?|位次|排(?:名)?)第?(\d{1,2}|[一二三四五六七八九十])(?:名|位|[，,。]|$)/)||m&&s.match(/^第?(\d{1,2}|[一二三四五六七八九十])(?:名|位)?$/)
        return hit&&number(hit[1])>0?'第 '+number(hit[1])+' 名':''
      },'例如 第 4 名')
      const pos=n===1?1:typeof rank==='number'?rank+1:parseInt(rank.replace('第',''))
      const repeated=check('repeat','重复项目','同一项目还有其他等级的获奖吗？','跨级获奖只保留最高计分，同一项目不能相加。',['还有其他等级','仅这一项'],(s,m)=>/没有重复|仅此一项|只有这一项|只有一个奖|没有其他等级/.test(s)||m&&/^没有$/.test(s)?1:/同一项目.{0,6}(?:另|还有|多个|两项|获了)|重复获奖/.test(s)||m&&/^有/.test(s)?0:-1)
      const excluded=/文体赛|文体竞赛|体育竞赛|科研立项/.test(input.split('\n')[0])
      if(excluded) add('warn','该类成果需要换表','当前只试算学科竞赛，请按文体类或科研项目对应条款另核。')
      else if(category===2) add('warn','目录外赛事不予加分','先核对测评年度、赛事正式全名与改名情况。未查到目录和确认目录外有区别。')
      else if(!Number.isFinite(n)||!Number.isFinite(pos)||!award||![0,1].includes(category)||![0,1].includes(equal)) add('todo','还不能给出个人分值','需要目录类别、证书奖级、团队人数、本人位次及贡献说明。核对证书名单，未确认不等于不计分。')
      else if(pos>n) add('warn','位次超过团队人数','人数与位次无法同时成立，请重新对照证书。',2)
      else if(pos>5) add('warn','已超过学科竞赛计分位次','证书排名在第五名之后，不能套用前五位的计分公式。',2)
      else {
        const i=tiers.findIndex(x=>award.startsWith(x)), j=awards.findIndex(x=>award.endsWith(x))
        if(i>=0 && j>=0){
          const table=[[[12,9,6,4],[11,8,5,3],[10,7,4,2],[9,6,3,1]],[[10,7,5,3],[9,6,4,2],[8,5,3,1],[7,4,2,0.5]]]
          const base=table[category][j][i]
          const div=equal===0?n:pos
          const rounded=Number((base/div).toFixed(2))
          add('info','这一项试算 '+(rounded*div===base?'':'约 ')+rounded+' 分',award+' · '+(category?'II 类取下限':'I 类取上限')+' '+base+' 分，'+(equal===0?'同等贡献按 '+n+' 人平分':'按第 '+pos+' 位计算')+'。'+base+' ÷ '+div+'，仅为 C3 单项分。')
          if(i===0&&j===0) add('todo','特殊奖项另核满分资格','重大影响力的指定赛事需学院另行认定。本次用普通表三试算。',2)
        }
      }
      if(repeated!==1)add(repeated===0?'warn':'todo','核同一项目是否已有更高奖','同一项目不同等级只取最高，学科竞赛限 5 项代表奖项。不同名称不保证是独立项目。',2)
      add('info','单项分不能直接加进总分','C3 最高 30，F3 累计最高 100，F3 在综测总分中占 15%。已到上限的部分不再增加总分。',3)
      message='老师您好，想确认【赛事全名及年度】在本科生院目录的类别。我有获奖证书和团队名单，如何认定贡献及同项目多等级奖项？'
    }
    if(id==='neuq'){
      title='两份命名奖，先看能否兼评'
      scope='东北大学秦皇岛分校资源与材料学院 · 2024—2025 学年 · 2025 年 11 月申报已结束'
      cite('资源与材料学院 · 比亚迪奖学金','https://zycl.neuq.edu.cn/info/1391/8000.htm','2025-11-06 · 四第 6 点、文末材料及注意事项','学校现有命名奖学金之间不可兼评')
      cite('资源与材料学院 · 文浩奖学金','https://zycl.neuq.edu.cn/info/1391/7999.htm','2025-11-06 · 三、提交材料及注意事项','个人事迹材料（1000 字以内，WORD 版）')
      add('warn','比亚迪与文浩不可兼评','该学年宝钢教育、美烨基金、文浩、比亚迪四项之间不可兼评。能否先递交多份再择一，原文没有说，需问学院。')
      const target=ask('target','准备哪项','接下来想核对哪项材料？','两份表格不同，不能共用一份汇总表。',['比亚迪','文浩','对照两项'],s=>one(/比亚迪/.test(s),/文浩/.test(s)))
      const competing=check('other','其他命名奖','已获评或正在参评其中的另一项吗？','如已报另一项，先向学院确认撤回或改选方式。',['已报另一项','没有'],(s,m)=>/没有参加|未申报|没报过/.test(s)?1:/已经?(?:申请|报了|参评|获评)(?:宝钢|美烨|另|文浩|比亚迪)/.test(s)?0:-1)
      if(competing===0)add('warn','先联系学院确认能否改选','保留原提交记录，核对当前评审阶段和撤回方式，避免自行重复提交。')
      if(target!==1){
        const paper=check('paper','纸质申请表','比亚迪申请表有纸质交件记录吗？','只发电子材料仍缺线下交件核对。',['已交纸质版','未交纸质版'],s=>/没交纸质|未交纸质|只发了邮件/.test(s)?1:/已交纸质|纸质版已交/.test(s)?0:-1)
        add(paper===1?'warn':'todo','比亚迪 · 两份电子表和一份纸质表','附件 1 汇总表、附件 2 申请表按「学号姓名+比亚迪奖学金申请」命名发邮件。另交纸质申请表至综合楼 904。')
        add('info','比亚迪 · 先核同年级同专业排名','该学年综测排名要在前 30%（含），另查年级和其他条件。达到排名不代表获奖。')
      }
      if(target!==0){
        const story=check('story','文浩事迹','个人事迹是 1000 字以内的 Word 文件吗？','文浩通知明确了材料格式和字数。',['Word 且不超过 1000 字','还需调整'],s=>/只有PDF|超过1000字|缺事迹/i.test(s)&&!/不超过1000字/.test(s)?1:/Word.{0,8}1000字以内|1000字以内.{0,8}Word/i.test(s)?0:-1)
        add(story===1?'warn':'todo','文浩 · 汇总表和个人事迹','核对命名奖学金推荐学生汇总表、1000 字以内 Word 事迹。按「学号姓名+东北大学命名奖学金申报材料」命名发邮件，该通知未列纸质申请表。',2)
      }
      add('info','两份通知的提交窗口都已结束','当时截止为 2025 年 11 月 7 日 15:00。新学年请找对应学院的新通知、表格和邮箱。',2)
      message='老师您好，我想核对'+(target===0?'比亚迪':target===1?'文浩':'比亚迪和文浩')+'奖学金。两项不可兼评，申请阶段是否也只能提交一项？如果已投另一项，应怎样改选？本学年的表格和交件要求有变化吗？'
    }
    if(!title) return null
    return {title,scope,fields,actions,sources,message}
  }
  globalThis.Guides={run}
})()
