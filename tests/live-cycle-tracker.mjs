import {chromium} from 'playwright';
import assert from 'node:assert/strict';
// Guest-mode regression for the redesigned cycle tracker: status, Log period sheet, missed periods,
// editing, deleting, tabs and honest estimate wording for an irregular (PCOS-like) history.
const browser=await chromium.launch({headless:true});
const context=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});
await context.addInitScript(()=>{try{localStorage.setItem('ovacare-tour-v1','done')}catch{}});
await context.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
page.on('dialog',d=>d.accept());
const iso=n=>new Date(Date.now()+6*3600000+n*86400000).toISOString().slice(0,10);
const tab=name=>page.getByRole('tab',{name,exact:true});
try{
 await page.goto('http://127.0.0.1:8080/live.html');
 await page.getByRole('button',{name:'Try Demo — no account needed',exact:true}).click();
 await page.getByRole('heading',{name:/Welcome/}).waitFor();
 await page.evaluate(()=>location.hash='cycle');
 // Irregular demo history → a range, never a single date; not presented as contraception.
 await page.getByRole('heading',{name:'Your cycles vary'}).waitFor();
 await page.getByText('Irregular pattern',{exact:true}).waitFor();
 assert.equal(await tab('Log & calendar').getAttribute('aria-selected'),'true');
 await page.locator('.cal-day').first().waitFor();
 // History: one list (no duplicate "Confirm period dates" list).
 await tab('History').click();
 await page.getByRole('heading',{name:'Period history'}).waitFor();
 assert.equal(await page.getByRole('heading',{name:'Confirm period dates'}).count(),0);
 const before=await page.locator('.hist-card .cycle-history-item').count();
 // Add a missed historical period.
 await page.getByRole('button',{name:'Add a missed period'}).click();
 const sheet=page.locator('dialog.cycle-sheet');
 await sheet.getByLabel('Period start',{exact:true}).fill(iso(-400));
 await sheet.getByLabel('Period end (optional)',{exact:true}).fill(iso(-396));
 await sheet.getByRole('button',{name:'Save period'}).click();
 await page.getByText('Period dates saved.').waitFor();
 await tab('History').click();
 assert.equal(await page.locator('.hist-card .cycle-history-item').count(),before+1);
 // Validation: end before start is rejected.
 await page.getByRole('button',{name:'Add a missed period'}).click();
 await sheet.getByLabel('Period start',{exact:true}).fill(iso(-200));
 await sheet.getByLabel('Period end (optional)',{exact:true}).fill(iso(-210));
 await sheet.getByRole('button',{name:'Save period'}).click();
 await sheet.getByText(/The end date must be after the start/).waitFor();
 await sheet.getByRole('button',{name:'Cancel'}).click();
 // Edit the added period's dates.
 await page.getByRole('button',{name:/^Edit period starting/}).last().click();
 await sheet.getByLabel('Period end (optional)',{exact:true}).fill(iso(-394));
 await sheet.getByRole('button',{name:'Save changes'}).click();
 await page.getByText('Period updated.').waitFor();
 await tab('History').click();
 await page.getByText('7 days of bleeding',{exact:false}).first().waitFor();
 // Delete it again.
 await page.getByRole('button',{name:/^Delete period starting/}).last().click();
 await page.getByText('Period deleted.').waitFor();
 await tab('History').click();
 assert.equal(await page.locator('.hist-card .cycle-history-item').count(),before);
 // Insights tab.
 await tab('Insights').click();
 await page.getByRole('heading',{name:'Your pattern'}).waitFor();
 await page.getByRole('img',{name:/Recorded cycle lengths/}).waitFor();
 await page.getByText(/must not be used for contraception/).waitFor();
 await page.screenshot({path:'cycle-insights-mobile.png',fullPage:true});
 // Log a current period from the status card → ongoing → end it.
 await page.getByRole('button',{name:'Log period',exact:true}).click();
 await sheet.getByRole('button',{name:'Save period'}).click();
 await page.getByRole('heading',{name:'Period · day 1'}).waitFor();
 await page.getByRole('button',{name:'Period ended today'}).click();
 await page.getByText('Period end saved.').waitFor();
 await page.getByRole('button',{name:'Log period',exact:true}).waitFor();
 // Keyboard tab navigation.
 await tab('Log & calendar').focus();await page.keyboard.press('ArrowRight');
 assert.equal(await tab('History').getAttribute('aria-selected'),'true');
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,'overflow');
 assert.deepEqual(errors,[]);
 console.log('PASS: cycle tracker — irregular range wording, single history list, add missed period, date validation, edit, delete, insights chart, log/end current period, keyboard tabs, no overflow.');
}finally{await browser.close()}
