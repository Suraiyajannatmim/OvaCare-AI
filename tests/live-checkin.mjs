// Guest demo: 30-second daily check-in saves, updates Home, and escalates heavy bleeding + dizziness.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch({headless:true}),context=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block'}),page=await context.newPage(),errors=[];
page.on('pageerror',e=>errors.push(e.message));
await context.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());
try{
 await page.goto('http://127.0.0.1:8080/live.html');
 await page.getByRole('button',{name:'Try Demo — no account needed',exact:true}).click();
 await page.getByRole('heading',{name:'Welcome, Demo user'}).waitFor();
 const bar=page.locator('.checkin-bar');await bar.waitFor();
 await bar.getByRole('button').click();
 const dlg=page.locator('dialog.checkin-dialog');await dlg.waitFor();
 await dlg.getByText('Good',{exact:true}).click();await dlg.getByText('Light',{exact:true}).click();await dlg.getByText('7–8 h').click();await dlg.getByText('Cramps').click();
 await dlg.getByRole('button',{name:'Save check-in'}).click();
 await page.getByText('Check-in saved.').waitFor();
 await page.locator('.checkin-bar.is-done').waitFor();
 assert.match(await page.locator('.checkin-bar').innerText(),/Today’s check-in is done/);
 await page.getByRole('button',{name:'Edit today’s check-in'}).click();
 assert.equal(await page.locator('dialog.checkin-dialog input[name=mood][value=good]').isChecked(),true,'existing answers prefilled');
 await page.locator('dialog.checkin-dialog').getByText('Heavy',{exact:true}).click();await page.locator('dialog.checkin-dialog').getByText('Dizziness').click();
 await page.locator('dialog.checkin-dialog').getByRole('button',{name:'Save check-in'}).click();
 await page.locator('dialog.urgent-dialog').waitFor({timeout:5000});
 assert.equal(await page.locator('dialog.urgent-dialog').getByRole('link',{name:/999/}).getAttribute('href'),'tel:999');
 assert.deepEqual(errors,[]);
 console.log('PASS: daily check-in saves, prefills, updates Home and escalates heavy bleeding with dizziness.');
}finally{await browser.close()}
