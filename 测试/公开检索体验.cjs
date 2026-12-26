// 显式运行时，仅向本机的公开搜索接口发送下方合成词。不要传带凭证的预览。
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const root=new URL(process.argv[2]);
if(root.hostname!=='127.0.0.1'||root.protocol!=='http:')throw Error('仅限本机');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined});
 try{
 const p=await browser.newPage({viewport:{width:1280,height:900}});
 const errors=[],sent=[];
 p.on('pageerror',e=>errors.push(e.message));
 p.on('request',r=>{if(r.method()==='POST')sent.push([new URL(r.url()).pathname,r.postDataJSON()])});
 const click=k=>p.locator('[data-act="'+k+'"]').first().click();
 p.setDefaultTimeout(4200);
 const info=await (await p.request.get(root.href+'api/status')).json();
 assert.equal(info.models.length,0);
 await p.goto(root.href);
 await click('mode:proof');
 const q='高数 导数 链式法则';
 await p.fill('#question',q);await click('start');
 await p.fill('#pf-left','这段只用于本地核对，不应随关键词转发。');
 await click('proof:search');
 await p.locator('.pf-results,.pf-warn').first().waitFor({timeout:20000});
 assert.deepEqual(sent,[['/api/evidence',{q,engine:'public'}]]);
 assert.deepEqual(errors,[]);
 const rows=p.locator('.pf-source'),n=await rows.count();
 console.log('读取',n,'展示候选',await p.locator('.pf-candidate').count(),'附件未外发');
 if(n){
  assert(n<=6);
  const row=rows.first(),text=await row.locator('blockquote').innerText();
  const dest=await row.locator('a').first().getAttribute('href');
  assert.equal(new URL(dest).protocol,'https:');
  console.log('第一条来源',new URL(dest).hostname,'正文摘录字数',text.length);
  await row.locator('button').first().click();
  assert.equal(await p.inputValue('#pf-right'),text);
  console.log('原文加入 B 栏通过');
 }else{console.log((await p.locator('.pf-warn,.pf-results>p').first().innerText()).slice(0,150));process.exitCode=2}
 assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e.message);process.exitCode=1});
