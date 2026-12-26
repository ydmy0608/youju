'use strict';
// 纯本地断言。公开目录里的编号只在各自来源内使用。
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const source=['curriculum.js','scope.js'].map(f=>fs.readFileSync(path.resolve(__dirname,'../web',f),'utf8')).join('\n');
const {Scope,Curriculum}=Function(source+'\nreturn {Scope,Curriculum}')();
let count=0,failed=0;
function run(msg,fn){
 count++;
 try{fn()}catch(e){failed++;console.error(msg,e.message)}
}
function check(input,ids,wrong=[],other=[]){
 const m=Scope.match(input);
 run(input,()=>assert.deepEqual([m.ids,m.wrong,m.other],[ids,wrong,other]));
}
for(const {title,id,quiz,prereq} of Curriculum.lessons){
 check(title,[id]);check('不考'+title,[],[id]);
 run(title+' 课程结构',()=>{
   assert.equal(quiz.length,2);
   assert(quiz.every(q=>q.options.length===3&&new Set(q.options).size===3&&q.options[q.correct]&&q.why));
   const seen=new Set([id]);let next=prereq;
   while(next){assert(!seen.has(next));seen.add(next);next=Curriculum.lessons.find(x=>x.id===next).prereq}
   assert(/^https:\/\/www\.bilibili\.com\/video\/BV\w+\/\?p=\d+$/.test(Curriculum.clips[id].url))
 })
}
check('泰勒、洛必达不考，重点为导数的定义。',['derivative'],['taylor','lhopital']);
check('考导数定义，泰勒公式不考',['derivative'],['taylor']);
check('期末只考导数的定义、微分、洛必达法则',['derivative','differential','lhopital']);
check('高数期末不考：\n泰勒公式\n洛必达法则\n重点考导数定义。',['derivative'],['taylor','lhopital']);
check('高等数学本次只考定积分。\n1.导数的定义\n2.定积分',[],[],['定积分']);
check('同济第七版下册第二章第一节讲什么？',[]);
check('同济第八版第二章第一节第二目，贸大 2.1.2 能看吗？',['derivative']);
check('同济高数第8版上册 2.1.2',['derivative']);
check('同济第八版第二章第一节第三目',['tangent']);
check('贸大高数 2.1.2',['formula']);
check('高数 2.2.1',['derivative','product']);
check('华东理工 2.2.1',['derivative']);
check('对外经济贸易大学的 2.2.1',['product']);
check('高数 2.2.3',['limit','chain']);
check('高数 3.2.1',['differential','lhopital']);
check('高数 2.2.1 是导数的定义吗？我不懂差商为什么不能直接代 0。',['derivative']);
check('我不是问导数定义，是不明白复合函数求导',['chain'],['derivative']);
check('高数 dy 和 Δy 到底差在哪',['differential']);
check('求二重积分的极坐标换元',[],[],['二重积分']);
check('求偏导数',[],[],['偏导数']);
check('微积分',[]);
check('微积分基本定理',[],[],['微积分基本定理']);
check('高数期末只考导数的定义、不定积分，不考泰勒公式。\n1 导数的定义\n2 不定积分\n3 泰勒公式\n4 复合函数求导',['derivative','integral'],['taylor']);
check('不考泰勒、洛必达，导数的定义要考。',['derivative'],['taylor','lhopital']);
check('【不考】\n1. 泰勒公式\n2. 洛必达法则\n【重点】\n导数定义',['derivative'],['taylor','lhopital']);
check('复合函数求导总漏一项',['chain']);
check('导数的定义和切线斜率',['derivative','tangent']);
check('不定积分、换元积分、分部积分',['integral','substitution','parts']);
check('求导的时候总忘记乘里面那个',['chain']);
check('函数的和、差、积、商的求导法则',['product']);
check('考微分，不考微分',[],['differential']);
run('冲突提示',()=>assert.deepEqual(Scope.match('考微分，不考微分').clash,['differential']));
for(const [q,g] of [['大一必修课','大学'],['大学一年级','大学'],['小学四年级','小学'],['高一人教版','高中'],['初一数学','初中'],['圆锥曲线','高中'],['高中数学 圆锥曲线','高中']]){
 run(q,()=>assert.equal(Scope.grade(q),g))
}
const proofSource=fs.readFileSync(path.resolve(__dirname,'../web/proof.js'),'utf8');
const proofWindow={};
const proof=Function('window','document','hosted',proofSource+'\nreturn window.Proof;')(proofWindow,{addEventListener(){}},false);
run('高中搜索排除小学候选',()=>{
 const result=proof.classify([
  {url:'https://example.edu.cn/primary',title:'小学电子课本下载',snippet:'小学五年级数学教材',read:true},
  {url:'https://example.edu.cn/high',title:'高中数学圆锥曲线',snippet:'高中圆锥曲线：椭圆的标准方程',read:true}
 ],'高中 数学 圆锥曲线 教材 目录 知识点');
 assert.deepEqual(result.chosen.map(x=>x.title),['高中数学圆锥曲线']);
 assert.match(result.all[0].note,/学段未核实/)
});
run('大学知识点仍可引用',()=>{
 const result=proof.classify([{url:'https://example.edu.cn/calc',title:'导数的定义',snippet:'高数差商与导数定义',read:true}],'大学 数学 导数 定义');
 assert.equal(result.chosen.length,1)
});
console.log('范围解析、页面来源、例题结构与课节映射',count-failed,'/',count);
if(failed)process.exitCode=1;
