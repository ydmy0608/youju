// 用本机文件和内存中的合成材料验收。无需服务器、账号或网络。
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const root=pathToFileURL(path.resolve(process.argv[2]||path.resolve(__dirname,'../web/index.html'))).href;
const button=(p,key)=>p.locator('[data-act="'+key+'"]:visible').first();
const click=(p,key)=>button(p,key).click();

async function exported(p){
  await click(p,'study:review');
  const [download]=await Promise.all([p.waitForEvent('download'),click(p,'study:export')]);
  assert.equal(download.suggestedFilename(),'有据-匿名学习记录.json');
  const chunks=[];
  for await(const chunk of await download.createReadStream())chunks.push(chunk);
  await download.delete();
  const text=Buffer.concat(chunks).toString('utf8');
  assert.doesNotMatch(text,/验收用草稿|华东理工|对外经贸|差商|[.]txt|https?:/);
  const data=JSON.parse(text);
  assert.deepEqual(Object.keys(data).sort(),['版本','类型','记录'].sort());
  assert.equal(data.版本,'3.0');
  assert.equal(data.类型,'本机练习');
  assert.equal(data.记录.length,1);
  const r=data.记录[0];
  assert.deepEqual(Object.keys(r).sort(),
    '初选 初选秒 核对后确认 确认用时秒 首次变式 知识点 摸底 变式 点击资源 反馈 本轮用时秒'.split(' ').sort());
  assert.equal(r.知识点,'导数的定义');
  assert.equal(r.初选,'2.2.1');
  assert.equal(r.核对后确认,'2.1.1');
  assert.ok(r.初选秒>0&&r.确认用时秒>=r.初选秒&&r.本轮用时秒>0);
  assert.deepEqual(r.点击资源,[]);
  assert.equal(r.首次变式,'答错');
  return r;
}

async function challenge(p){
  await p.goto(root);
  await p.fill('#question','验收用草稿');
  await click(p,'study:challenge');
  assert.match(await button(p,'study:choose:0').innerText(),/2\.2\.1/);
  await click(p,'study:choose:0');
  assert.match(await p.innerText('.sj-verdict'),/2\.2\.1.*四则求导/);
  await click(p,'study:confirmCourse');
  assert.match(await p.innerText('.sj-verdict'),/已选择 2\.1\.1/);
  await click(p,'study:pick:0');
  assert.match(await p.innerText('#miniTest'),/先补.*函数极限/);
  await click(p,'study:pick:0');
  const first=await exported(p);
  assert.deepEqual([first.摸底,first.变式],['答错','答错']);
  await click(p,'dismiss');
  await click(p,'study:retry');
  await click(p,'study:pick:1');
  await click(p,'study:pick:2');
  const second=await exported(p);
  assert.deepEqual([second.摸底,second.变式],['答对','答对']);
  assert.equal(second.确认用时秒,first.确认用时秒);
  assert.match(await p.innerText('#popup'),/首次变式答错/);
  await click(p,'study:purge');
  const cleared=async()=>{
    assert.equal(await button(p,'study:review').count(),0);
    assert.equal(await p.locator('#popup').textContent(),'','清除后隐藏弹窗中仍有内容');
    assert.doesNotMatch(await p.innerText('body'),/初选 2\.2\.1|首次变式|已选择 2\.1\.1|继续学 导数的定义/);
  };
  await p.waitForSelector('#studyQ');
  await cleared();
  // 清除后先后退到原题，再到首页，最后向前经过这两条历史。
  for(const direction of ['goBack','goBack','goForward','goForward']){
    await p[direction]();
    await cleared();
  }
  await p.waitForSelector('#studyQ');
}

async function pair(p){
  const question='哪份通知改了报名条件？';
  const original=['原通知\n报名费 50 元，12 月 18 日前仅限本科生。','补充通知\n报名费 20 元，12 月 17 日前仅限研究生。'];
  const files=original.map((text,i)=>({name:'合成通知'+i+'.txt',mimeType:'text/plain',buffer:Buffer.from(text)}));
  await p.goto(root);
  await click(p,'mode:proof');
  await p.fill('#question',question);
  await p.setInputFiles('#pick',files);
  await p.locator('.chip').nth(1).waitFor();
  await click(p,'start');
  const verify=async right=>{
    assert.equal(await p.inputValue('#pf-left'),original[0]);
    assert.equal(await p.inputValue('#pf-right'),right);
    assert.deepEqual(await p.locator('#pf-comparison .pf-different').allTextContents(),
      ['识别到的值不同','识别到的值不同','条件原句不同']);
  };
  await verify(original[1]);
  const edited=original[1].replace('20 元','35 元');
  await p.fill('#pf-right',edited);
  await click(p,'proof:compare');
  await p.goBack();
  assert.equal(await p.inputValue('#question'),question);
  assert.deepEqual(await p.locator('.chip button.file').allTextContents(),files.map(f=>f.name));
  await p.goForward();
  await verify(edited);
  assert.match(await p.innerText('#pf-comparison'),/35 元/);
}

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined});
  try{
    for(const width of [1366,390]){
      const ctx=await browser.newContext({offline:true,viewport:{width,height:850}});
      const errors=[];
      await ctx.route(/^https?:/,route=>{errors.push('联网请求');return route.abort()});
      for(const test of [challenge,pair]){
        const page=await ctx.newPage();
        page.on('pageerror',e=>errors.push(e.message));
        page.setDefaultTimeout(3000);
        await test(page);
        assert.deepEqual(errors,[]);
        await page.close();
        console.log(width,test.name,'OK');
      }
      await ctx.close();
    }
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
