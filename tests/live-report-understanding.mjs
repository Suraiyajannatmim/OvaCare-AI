import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const browser=await chromium.launch({headless:true});
try {
  for(const [width,height] of [[1280,820],[390,844]]) {
    const ctx=await browser.newContext({viewport:{width,height},serviceWorkers:'block'});
    await ctx.addInitScript(()=>{localStorage.setItem('ovacare-tour-v1','done');localStorage.setItem('ovacare-ui-language','en')});
    await ctx.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
    const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.goto('http://127.0.0.1:8080/live.html?demo=1#reports');
    const report=page.locator('.report-library-row').filter({hasText:'Synthetic X-ray · written report'});
    await report.getByRole('button',{name:'Open report'}).click();
    await page.locator('.report-confirm-panel').waitFor();
    assert.equal(await page.locator('.report-understand-card').count(),0);
    await page.getByRole('button',{name:'Understand report — verify first'}).click();
    assert.equal(await page.locator('.report-understand-card').count(),0);
    const confirm=page.getByRole('button',{name:'Confirm all & see explanation'});
    assert.ok(await confirm.isVisible());
    await confirm.click();
    const explanation=page.locator('.report-understand-card');await explanation.waitFor();
    assert.match(await explanation.innerText(),/swelling in the tissues|swelling in the tissues around/);
    assert.match(await explanation.innerText(),/does not establish the cause/);
    assert.match(await explanation.innerText(),/not a diagnosis/);
    assert.equal(await explanation.getByRole('link',{name:'RadiologyInfo — bone X-ray and limits'}).count(),1);
    await explanation.getByLabel('Explanation language').selectOption('bn');
    assert.match(await explanation.innerText(),/নরম টিস্যু ফুলে/);
    await explanation.getByLabel('Explanation language').selectOption('banglish');
    assert.match(await explanation.innerText(),/norom tissue/);
    await explanation.getByLabel('Explanation language').selectOption('en');
    await explanation.getByRole('button',{name:'Analyze report'}).click();
    await explanation.getByText('Explanation ready.',{exact:true}).waitFor();
    assert.match(await explanation.innerText(),/local educational explanation, no AI call/);
    const overflow=await page.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth,offenders:[...document.querySelectorAll('body *')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&r.right>innerWidth+1&&getComputedStyle(e).position!=='fixed'}).slice(0,12).map(e=>({tag:e.tagName,className:String(e.className),right:e.getBoundingClientRect().right,width:e.getBoundingClientRect().width}))}));
    assert.ok(overflow.scroll<=overflow.width+1,JSON.stringify(overflow));
    assert.deepEqual(errors,[]);
    console.log('PASS report written-finding flow: '+width+'px; verification gate, local explanation, translations, and demo analyze.');
    await ctx.close();
  }
}finally{await browser.close()}
