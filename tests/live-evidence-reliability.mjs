import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const browser=await chromium.launch({headless:true});
try{
 for(const [width,height,lang] of [[1280,800,'en'],[390,844,'bn']]){
  const ctx=await browser.newContext({viewport:{width,height},serviceWorkers:'block'});
  await ctx.addInitScript(l=>{localStorage.setItem('ovacare-tour-v1','done');localStorage.setItem('ovacare-ui-language',l)},lang);
  await ctx.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
  const page=await ctx.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:8080/live.html?demo=1#analytics');
  const panel=page.locator('.reliability-card');await panel.waitFor({timeout:15000});
  const metrics=await panel.locator('.reliability-metrics strong').allTextContents();
  assert.deepEqual(metrics,['6','2','0 / 2','9']);
  await panel.locator('summary').click();
  const content=await panel.innerText();
  assert.match(content,lang==='bn'?/তথ্যের নির্ভরযোগ্যতা/:/Evidence reliability/);
  assert.match(content,lang==='bn'?/নির্ভুলতার কোনো স্কোর দাবি করা হচ্ছে না/:/No accuracy score is claimed/);
  assert.match(content,lang==='bn'?/বর্তমান নিশ্চিত রিপোর্ট/:/Only results linked to a current verified report/);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);
  if(lang==='en'){
    await page.getByRole('heading',{name:'Your health at a glance'}).waitFor();
    await page.getByRole('button',{name:'Generate progress report'}).click();
    await page.getByText('45 recorded days · 64 completed tasks',{exact:true}).waitFor();
    await page.getByRole('button',{name:'Download health summary'}).waitFor();
    await page.evaluate(()=>location.hash='reports');
    await page.getByRole('button',{name:'Try hormone & glucose panel'}).click();
    await page.getByRole('button',{name:'Confirm all & see explanation'}).click();
    await page.getByRole('heading',{name:'Compare with earlier confirmed results'}).waitFor();
    assert.match(await page.locator('.report-understand-card').innerText(),/78 → 68 ng\/dL/);
    await page.evaluate(()=>location.hash='analytics');
    await page.getByRole('button',{name:'Generate progress report'}).click();
    await page.getByText('78 ng/dL → 68 ng/dL',{exact:true}).waitFor();
    await page.evaluate(()=>location.hash='assessment');
    await page.getByRole('button',{name:'Use fictional sample answers'}).click();
    await page.getByRole('heading',{name:'Clinical evaluation recommended'}).waitFor();
    assert.equal(await page.locator('.pcos-output .pcos-reason').count(),4);
    await page.getByRole('checkbox',{name:'Save this assessment to my private health records'}).check();
    await page.getByRole('button',{name:'Save assessment'}).click();
    await page.locator('.pcos-history-entry').waitFor();
  }
  assert.deepEqual(errors,[]);
  await ctx.close();
 }
 // Competition presentation is a distinct fictional session, without unlocking private Free features.
 const walk=await browser.newContext({viewport:{width:1280,height:820},serviceWorkers:'block'});
 await walk.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
 const page=await walk.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:8080/live.html?demo=1&walkthrough=1#home');
 await page.getByRole('heading',{name:'Welcome, Sara'}).waitFor();
 const stage=async id=>{await page.getByLabel('Walkthrough stage').selectOption(id)};
 await stage('assessment');await page.getByRole('button',{name:'Use fictional sample answers'}).click();
 await page.getByRole('heading',{name:'Clinical evaluation recommended'}).waitFor();
 await stage('cycle');await page.getByRole('button',{name:'Log period',exact:true}).waitFor();
 await stage('reports');await page.getByRole('button',{name:'Choose Sara’s sample report'}).click();
 await page.getByRole('button',{name:'Load sample readings (simulated scan)'}).click();
 await page.getByRole('button',{name:'Confirm all & see explanation'}).click();
 await page.getByRole('heading',{name:'Compare with earlier confirmed results'}).waitFor();
 await stage('guide');await page.getByRole('button',{name:'Use Sara’s sample question & records'}).click();
 await page.getByRole('button',{name:'Send',exact:true}).click();
 await page.getByText('Questions from Sara’s fictional records (local evidence rules)',{exact:true}).waitFor();
 await stage('doctors');await page.locator('.doctor-result').first().waitFor();
 await stage('visit');await page.getByRole('button',{name:'Generate Sara’s fictional visit summary'}).click();
 const sheet=page.locator('#visit-print-sheet');await sheet.waitFor();
 assert.match(await sheet.innerText(),/FICTIONAL DEMONSTRATION — Sara/);
 assert.match(await sheet.innerText(),/68 ng\/dL/);
 assert.match(await sheet.innerText(),/4\.6 mIU\/L/);
 await page.getByRole('button',{name:'Print / Save as PDF'}).waitFor();
 assert.equal(await page.getByRole('button',{name:'Create 24-hour share link'}).count(),0);
 assert.deepEqual(errors,[]);
 await walk.close();
 console.log('PASS: evidence reliability analytics on desktop English and mobile Bangla, offline-network demo, data-provenance counts and safe abstention');
}finally{await browser.close()}
