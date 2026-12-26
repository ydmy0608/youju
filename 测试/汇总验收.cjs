const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
const page=require('node:url').pathToFileURL(path.join(__dirname,'试用汇总.html')).href;
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined});
 try{
  const p=await b.newPage({offline:true});const errors=[];p.setDefaultTimeout(3000);
  p.on('pageerror',e=>errors.push(e.message));
  p.on('request',r=>{if(r.url().startsWith('http'))errors.push('联网')});
  await p.goto(page);
  const sample=(code,after,answer)=>({版本:'3.0',类型:'本机练习',记录:[{初选:code,核对后确认:after,首次变式:answer,知识点:'导数的定义',摸底:'答错',变式:'答对',反馈:'跟不上'}]});
  const one=sample('2.2.1','2.1.1','答对');
  const cases=[one,one,sample('2.1.2','2.2.1','答错'),sample('不确定','未确认','未做'),{版本:'旧格式'}];
  await p.setInputFiles('#files',cases.map((data,i)=>({name:'合成-'+i+'.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))})));
  await p.waitForSelector('#rows tr');
  assert.match(await p.innerText('#status'),/有效 3 份.*相同 1 份.*使用 1 份/);
  assert.deepEqual(await p.locator('#bars strong').allTextContents(),['2 / 3','1 / 2','1 / 1','1 / 3']);
  const [f]=await Promise.all([p.waitForEvent('download'),p.click('#save')]);
  const chunks=[];for await(const chunk of await f.createReadStream())chunks.push(chunk);
  const text=Buffer.concat(chunks).toString();assert.equal(JSON.parse(text).挑战次数,3);
  assert.doesNotMatch(text,/合成-|2\.2\.1|初选秒/);
  await f.delete();await p.click('#clear');assert.equal(await p.locator('#rows tr').count(),0);
  assert.deepEqual(errors,[]);console.log('汇总页离线测试通过，含去重、未知格式、指标分母、导出及清空')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
