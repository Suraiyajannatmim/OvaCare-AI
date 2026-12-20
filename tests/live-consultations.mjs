import {chromium} from 'playwright';
import assert from 'node:assert/strict';
// Guest-demo journey: Free user sees pay-per-visit; upgrades to Care; books with the included credit;
// cannot redeem twice; reschedules; cancels early (credit returned); completes a demo visit.
const browser=await chromium.launch({headless:true});
const context=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});
await context.addInitScript(()=>{try{localStorage.setItem('ovacare-tour-v1','done')}catch{}});
await context.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
const go=async h=>{await page.evaluate(h=>location.hash=h,h)};
try{
 await page.goto('http://127.0.0.1:8080/live.html');
 await page.getByRole('button',{name:'Try Demo — no account needed',exact:true}).click();
 await page.getByRole('heading',{name:/Welcome/}).waitFor();
 await go('consult');
 await page.getByRole('heading',{name:'Talk to a doctor'}).waitFor();
 await page.getByText('Demo providers',{exact:true}).waitFor();
 assert.equal(await page.locator('.consult-demo-chip').count(),4,'every demo doctor labelled');
 await page.getByRole('heading',{name:'৳600 per consultation'}).waitFor();
 // Free: choose a doctor and time → only pay-per-visit offered.
 await page.getByRole('button',{name:'Gynecology',exact:true}).click();
 await page.getByRole('button',{name:'Choose a time'}).first().click();
 await page.locator('.consult-day').nth(1).click();await page.locator('.consult-time').first().click();
 assert.equal(await page.getByText('Use my included Care consultation').count(),0);
 await page.getByRole('button',{name:/Pay ৳600 & book \(simulated\)/}).waitFor();
 // Upgrade to Care (simulated checkout).
 await go('subscription');await page.getByRole('button',{name:'Choose Care',exact:true}).click();
 await page.getByRole('button',{name:'Simulate payment',exact:true}).click();
 await page.getByText('OvaCare Care is active. No funds transferred.').waitFor();
 // Book with the included credit.
 await go('consult');await page.getByRole('heading',{name:'1 included consultation available'}).waitFor();
 await page.getByRole('button',{name:'Choose a time'}).first().click();
 await page.locator('.consult-day').nth(2).click();await page.locator('.consult-time').first().click();
 await page.getByLabel('What would you like to discuss?').fill('Irregular cycles and acne');
 await page.getByRole('button',{name:'Confirm booking',exact:true}).click();
 await page.getByText(/Consultation booked for/).waitFor();
 await page.getByRole('heading',{name:'Upcoming'}).waitFor();
 await page.getByText('Included Care consultation',{exact:true}).waitFor();
 // Credit used: second booking offers only pay-per-visit.
 await page.getByRole('tab',{name:'Book'}).click();
 await page.getByRole('heading',{name:/included consultation is used/}).waitFor();
 await page.getByRole('button',{name:'Choose a time'}).nth(1).click();
 await page.locator('.consult-day').nth(3).click();await page.locator('.consult-time').first().click();
 assert.equal(await page.getByText('Use my included Care consultation').count(),0,'no double redemption');
 // Private notes, reschedule, early cancel restores the credit.
 await page.getByRole('tab',{name:/My appointments/}).click();
 await page.getByText('My private notes').click();await page.getByPlaceholder('Only you can see these notes').fill('Ask about metformin side effects');
 await page.getByRole('button',{name:'Save notes'}).click();await page.getByText('Notes saved.').waitFor();
 await page.getByRole('button',{name:'Reschedule',exact:true}).click();
 const pick=page.getByLabel('New time',{exact:true});await pick.selectOption({index:5});
 await page.getByRole('button',{name:'Move appointment'}).click();await page.getByText('Consultation moved.').waitFor();
 await page.getByRole('button',{name:'Cancel',exact:true}).click();await page.getByText('Consultation cancelled.').waitFor();
 await page.getByText(/credit returned/).waitFor();
 await page.getByRole('tab',{name:'Book'}).click();await page.getByRole('heading',{name:'1 included consultation available'}).waitFor();
 // Re-book and complete the demo visit → visit summary + follow-up.
 await page.getByRole('button',{name:'Choose a time'}).first().click();
 await page.locator('.consult-day').nth(4).click();await page.locator('.consult-time').nth(2).click();
 await page.getByRole('button',{name:'Confirm booking',exact:true}).click();await page.getByText(/Consultation booked for/).waitFor();
 await page.getByRole('button',{name:'Simulate visit completed (demo)'}).click();
 await page.getByText(/DEMO SUMMARY/).waitFor();await page.getByRole('button',{name:'Plan a follow-up'}).waitFor();
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,'overflow');
 await page.screenshot({path:'consultations-mobile.png',fullPage:true});
 assert.deepEqual(errors,[]);
 console.log('PASS: consultations — demo labels, free pay-per-visit only, Care upgrade, credit booking, no double redemption, private notes, reschedule, early cancel returns credit, demo completion with summary.');
}finally{await browser.close()}
