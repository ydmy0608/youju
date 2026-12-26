'use strict';
// Keep original lines for review. A negative heading has scope until the next
// heading or paragraph break. Bare section numbers are scoped to the source.
const Scope=(()=>{
 const tidy=t=>t.normalize('NFKC').toLowerCase().replace(/[\s、,《》]/g,'');
 const {lessons}=Curriculum;
 const terms=lessons.flatMap(l=>[...new Set([l.title,l.book,...l.match])].map(text=>({id:l.id,label:tidy(text)}))).sort((a,b)=>b.label.length-a.label.length);
 const unknown=['二重积分','三重积分','反常积分','定积分','数列极限','数列的极限','偏导数','偏微分','方向导数','线性代数','概率论','微分方程','无穷级数','多元函数','向量代数','曲线积分','曲面积分','反函数求导','反函数的导数','反函数的求导','参数方程求导','柯西中值定理','无穷级数','微积分基本定理','全微分','多重积分','有理函数积分'];
 const patterns=[
  ['differentiability',/(?:尖点|尖尖|尖角|左右导数|左导数|右导数|能不能求导|不能求导|不可导|能求导吗|连续.*可导|可导.*连续|可微.*连续|没断开.*求导)/],
  ['implicit',/(?:隐式|隐函数|两边求导|x.{0,8}y.{0,10}=.{1,25}(?:dy\/dx|求导|y['′]))/],
  ['chain',/(?:链式|外层|里边|里面|内函数|内层|漏乘|漏了.*导|套着|函数套函数).*(?:求导|导数|乘|求一遍|因子)|(?:求导|导数).*(?:漏|外面|里面|内层|再乘)|(?:求导|导数).*(?:sin|cos|ln|e\^)\(?[2-9]x/],
  ['product',/乘起来|乘一起|相乘|乘积|两函数之积|两个函数乘|除法怎么求导|相除/],
  ['differential',/δy.*dy|dy.*δy|增量.*微分|微分.*增量/],
  ['lhopital',/(?:上下|分子分母|分母分子).{0,10}(?:求导|各求|求一次导)|洛必达|洛比达|罗必达|0比0/],
  ['equivalent',/(?:sin|tan)\(?\d*x\)?\/(?:\d*x|sin|tan)|等价无穷小/],
  ['derivative',/差商|步长|瞬时速度|瞬时变化率|h.*(?:不能|趋近|趋于).*0/],
  ['tangent',/切线的斜率|切线方程|斜率.*导数|导数.*斜率/],
  ['integral',/原函数|积分.*加.*c|积分常数/]
 ];
 function interpret(value){
   const tokens=tidy(value),outside=[];
   let t=tokens.replace(/微积分(?!基本定理)/g,'课程').replace(/不定积分/g,'原函数').replace(/不定式/g,'未定式');
   for(const word of unknown)if(t.includes(word)){
     outside.push(word);t=t.replaceAll(word,'·')
   }
   if(outside.length&&/二重积分|三重积分|多重积分|曲线积分|定积分/.test(tokens))t=t.replace(/换元|分部|积分法|积分/g,'·');
   if(outside.length&&/偏导数|方向导数|反函数|参数方程/.test(tokens))t=t.replace(/求导|导数/g,'·');
   const found=[];
   for(const {id,label} of terms){
     const index=t.indexOf(label);
     if(index<0)continue;
     found.push({index,id});t=t.replaceAll(label,'·'.repeat(label.length))
   }
   const explicitList=/(?:导数的?定义|微分|不定积分|极限|法则|公式|求导|原函数|斜率|定理)(?:和|与|及|跟|并且)/.test(tokens)&&new Set(found.map(x=>x.id)).size>1;
   const ambiguousRule=/洛必达|洛比达/.test(tokens)&&new Set(found.map(x=>x.id)).size>1&&!/求极限|0\/0|分子|分母/.test(tokens);
   const inferred=outside.length||explicitList||ambiguousRule?'':patterns.find(([,re])=>re.test(tokens))?.[0];
   const hits=found.sort((a,b)=>a.index-b.index).map(x=>x.id);
   if(inferred){
     const generic=['formula','derivative','limit','continuity','differential','integral','lhopital','tangent'];
     return {ids:[inferred,...hits.filter(id=>!generic.includes(id)&&id!==inferred)],outside}
   }
   return {ids:hits,outside}
 }
 function match(txt){
   const raw=String(txt).replace(/\r\n?/g,'\n').slice(0,120000);
   const hits=new Set(),out=new Set(),excluded=new Set(),restricted=new Set(),mentioned=[],hints=[];
   const add=(set,ids)=>ids.forEach(id=>set.add(id));
   const neg='不包括|不用复习|不用看|不会考|不需要复习|无需复习|不作为考点|不在范围内|不考察|不考查|不考|不含|不涉及|排除|不复习|取消|删去|略去|跳过|不是问|不想学|不想看|别给我找|不要推荐|不需要学';
   const pos='需要掌握|重点考点|重点复习|重点考查|重点为|重点是|考试范围|复习范围|必考|只考|要考|会考|要掌握|必学|重点|只想学|想学|是想问|是想弄懂|是不明白|是想学|而是|是想看|但是|但要|实际考|改考|需要复习';
   const marker=new RegExp('('+neg+'|'+pos+')','g');
   const deny=new RegExp('^('+neg+')$');
   let header='',lineNo=0,only=false;
   const selectedOther=new Set();
   for(let original of raw.split('\n')){
     lineNo++;
     let line=original.normalize('NFKC').trim().replace(/^[\s#•·①②③④⑤+*-]+/,'').replace(/[【】\[\]]/g,'');
     if(!line){header='';continue}
     if(line.length>1500)line=line.slice(0,1500);
     const heading=line.replace(/[:。]$/,'');
     if(new RegExp('^(?:本次|期末|期末考试|高等数学|高数|复习|考试|这次|本学期|\\s){0,6}(?:'+neg+'|'+pos+')(?:部分|内容|章节|范围|清单)?$').test(heading)){
        header=new RegExp(neg).test(heading)?'exclude':heading.includes('只考')?'only':'include';if(header==='only')only=true;continue
     }
     const num=line.match(/(?:^|[^\d])([1-6]\.\d{1,2}(?:\.\d{1,2})?)(?!\d)/)?.[1];
     if(num)hints.push(num);
     const previous=hits.size+excluded.size;
     for(let sentence of line.split(/[;。！？!?]/)){
       if(!sentence.trim())continue;
       // 别把“高数不考泰勒”和“泰勒不考”当作同一种词序。
       const parts=sentence.split(marker);
       let mode=header||'include';
       for(let i=0;i<parts.length;i+=2){
         const segment=parts[i],next=parts[i+1]||'';
         const segments=segment.split(/[,，]/);
         let suffix=false;
         for(const [idx,sub] of segments.entries()){
           if(!sub.trim())continue;
           const follow=deny.test(next)||/^(要考|会考|必考)$/.test(next);
           const post=!!(follow&&idx===segments.length-1&&!/[,，:]\s*$/.test(segment)&&(!parts[i+2]?.trim()||/^\s*[,，:]/.test(parts[i+2])||/^(要考|会考|必考)$/.test(next)));
           const role=post?(deny.test(next)?'exclude':'include'):mode;
           const unit=sub.replace(/和、差、积、商/g,'和差积商').split(/、|以及|还有/).map(interpret);
           const ids=[...new Set(unit.flatMap(x=>x.ids))],outside=unit.flatMap(x=>x.outside);
           if(!ids.length&&!outside.length)continue;
           if(post)suffix=true;
           if(role==='exclude')add(excluded,ids);
           else{
             add(hits,ids);add(out,outside);
             if(role==='only'){only=true;add(restricted,ids);add(selectedOther,outside)}
           }
           if(mentioned.length<32)mentioned.push({line:lineNo,raw:original.trim().slice(0,170),ids,role,outside})

         }
         mode=suffix?'include':deny.test(next)?'exclude':next==='只考'?'only':'include';
       }
     }
     if(num&&hits.size+excluded.size!==previous&&mentioned.length&&mentioned.at(-1).line===lineNo)mentioned.at(-1).number=num;
   }
   const t=tidy(raw);
   const number=hints[0]||'',names=/华东理工/.test(t)?'ecust':/贸大|对外经贸|对外经济贸易/.test(t)?'video':'';
   const clash=[...hits].filter(i=>excluded.has(i));
   const otherEdition=/七版|第?7版|下册|复旦|六版|第?6版|非同济|不是同济|第[一二三四五九1-59]版/.test(t);
   const book=/同济|八版|第?8版/.test(t)&&!otherEdition;
   const cn=n=>'零一二三四五六七八九十'[n]||n;
   const sec=t.match(/第([一二三四1234])章第([一二三四五六七八九十1-9])节(?:[·.：:]?第?([一二三四五六七八九十1-9])(?:小?目|小节|点|项|部分|$))?/);
   const coord=sec?sec.slice(1):number.split('.');
   const [ch,part,item]=coord.map(n=>cn(n));
   const section=book&&ch&&part?'第'+ch+'章第'+part+'节'+(item?' · '+item:''):'';
   const bookHits=section?lessons.filter(l=>item?l.chapter===section:l.chapter.startsWith(section)):[];
   // 明确的教材小目优先于课号，未收录的教材编号不能借用另一门课的标题。
   if(!hits.size&&!out.size&&!excluded.size&&!otherEdition&&!only){
     if(section&&(sec||!names))add(hits,bookHits.map(l=>l.id));
     else if(number)for(const l of lessons){
       const a=names!=='ecust'&&l.video.startsWith(number+' ');
       const b=names!=='video'&&l.alt?.key==='ecust'&&l.alt.label.startsWith(number+' ');
       if(a||b)hits.add(l.id)
     }
   }
   const ids=[...hits].filter(id=>!excluded.has(id)&&(!only||restricted.has(id)));
   return {ids,wrong:[...excluded],other:[...(only?selectedOther:out)],idHint:number,section,otherEdition,clash,mentioned,restricted:only};
 }
 function grade(q){
   if(/大学|大一|大二|高等数学|高数|微积分|本科|考研|同济/.test(q))return '大学';
   if(/初中|初[一二三]|[七八九]年级|七上/.test(q))return '初中';
   if(/高中|高[一二三]|必修(?!课)|高考|圆锥曲线|椭圆的?标准方程|双曲线|抛物线|直线与圆|立体几何|空间向量/.test(q))return '高中';
   if(/小学|[一二三四五六]年级/.test(q))return '小学';
   return '大学'
 }
 return {match,grade,recognize:t=>!!interpret(t.slice(0,600)).ids.length}
})();
