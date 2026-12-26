// Run with Node and the workstation's existing Playwright. No account needed.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
const root=process.argv[2]||require('node:url').pathToFileURL(path.resolve(__dirname,'../web/index.html')).href;
const cap=process.env.YJ_SHOTS,rounds=Math.max(1,Number(process.env.YJ_ROUNDS)||1);
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined});
 try{
 let errors=[];
 for(let round=1;round<=rounds;round++)for(const width of [1366,390,320]){
  const p=await browser.newPage({viewport:{width,height:width<500?844:910}});
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)});
  p.setDefaultTimeout(2800);
  const btn=k=>p.locator('[data-act="'+k+'"]').first();
  const click=k=>btn(k).click();
  const expect=async needle=>assert((await p.locator('body').innerText()).includes(needle),needle);
  const snap=async f=>{
    const diff=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
    if(diff>1) errors.push([width,'overflow',f,diff]);
    if(cap&&width>320)await p.screenshot({path:path.join(cap,f+'-'+width+'.png')});
  };
  await p.goto(root);await p.waitForSelector('textarea#question');
  assert.equal(await p.locator('header nav button').count(),5);
  await snap('首页');await click('sampleCourse');await expect('讲的是两件事');await snap('错课');
  await click('study:jump');await click('study:pick:0');await expect('先补');
  await click('study:prep:limit');await expect('正在补基础');await snap('补基础');
  await click('study:rejoin');await expect('换一道题');await click('study:pick:2');await expect('答对了');
  await click('study:review');await expect('摸底答错');await click('dismiss');
  await click('verify');await expect('公开目录');await snap('查证');
  await p.locator('#pf-left').fill('报名费 50 元，12月18日前仅限本科生。');
  await p.locator('#pf-right').fill('报名费 20 元，12月17日前仅限研究生。');
  await click('proof:compare');await expect('识别到的值不同');
  await p.goBack();await expect('答对了');await p.goForward();await expect('识别到的值不同');
  await click('home');await click('mode:study');await p.fill('#question','期末范围是洛必达法则、复合函数求导，不考泰勒公式');
  await click('start');await expect('按文字排除');
  assert.equal(await p.locator('.sj-grid button').count(),2);
  await snap('范围');await click('study:focus:chain');await expect('复合函数');await click('study:tab:extra');await expect('题型');
  await p.goBack();await expect('这次复习');await p.goBack();assert.match(await p.inputValue('#question'),/洛必达/);
  await click('study');if(await btn('study:catalog').count())await click('study:catalog');await expect('学习中心');await snap('学习');
  await click('study:grade:初中');await expect('代数式的值');
  await click('home');await click('learn');await expect('经验验证室');await click('lesson:nbu');await expect('答辩 PPT');await click('learn');
  await click('home');await click('mode:study');await p.fill('#question','圆锥曲线');await click('start');await click('study:grade:高中');await click('study:find');
  await expect('高中数学');await expect('本地尚未收录');assert.doesNotMatch(await p.locator('.sj-dir').innerText(),/小学/);await snap('高中未收录');
  await click('study:remote');await expect('查证');assert.match(await p.inputValue('#pf-keywords'),/高中.*圆锥曲线/);
  await p.goto(root);await p.fill('#question','圆锥曲线');await click('start');await expect('学习中心');await expect('高中数学');
  await click('tools');await snap('工具');await click('letters');await snap('申请书');
  await click('back');await p.locator('.sj-tools').waitFor();await expect('材料工具');await click('desk');await snap('回执');await click('tools');
  await click('blind');await snap('匿名');await click('library');await click('lesson:nbu');await expect('答辩');await snap('案例');
  await click('about');await snap('说明');
  await click('home');await click('mode:study');
  await p.fill('#question','同济八版第二章第一节第二目，对外经贸的 2.1.2 能看吗？');
  await click('start');assert.equal(await p.locator('.sj-topic h1').innerText(),'导数的定义');await expect('对应另一个主题');
  await click('study:catalog');await p.fill('#studyQ','泰勒、洛必达不考，重点为导数的定义。');
  await click('study:find');await expect('按文字排除');await expect('泰勒公式、洛必达法则');await snap('排除');
  await click('study:catalog');await p.fill('#studyQ','高数 2.2.3');
  await click('study:find');await expect('函数极限的定义');await expect('复合函数的求导法则');
  if(width===1366){
    await click('tools');
    const check=await p.locator('a[href*="school=sj"]').first().getAttribute('href');
    await click('about');
    const trial=await p.locator('a[href*="trial"]').first().getAttribute('href');
    for(const [href,selector] of [[check,'#head a.brand'],[trial,'.yj-return a']]){
      const tab=await browser.newPage();
      tab.on('pageerror',e=>errors.push(e.message));
      await tab.goto(new URL(href,root).href);
      await tab.locator(selector).first().click({timeout:2300});
      await tab.locator('header .brand').waitFor({timeout:2300});await tab.close()
    }
  }
  await p.close();console.log('round',round,'width',width,'OK');
 }
 assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

