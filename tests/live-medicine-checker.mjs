import {chromium} from 'playwright';
import assert from 'node:assert/strict';
// Guest-mode browser regression for the medicine & supplement checker.
const browser=await chromium.launch({headless:true});
const context=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});
await context.addInitScript(()=>{try{localStorage.setItem('ovacare-tour-v1','done')}catch{}});
await context.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
const box=()=>page.getByLabel('Medicine or supplement name',{exact:true});
const verdict=()=>page.locator('.med-verdict h2').textContent();
try{
 await page.goto('http://127.0.0.1:8080/live.html');
 await page.getByRole('button',{name:'Try Demo — no account needed',exact:true}).click();
 await page.getByRole('heading',{name:/Welcome/}).waitFor();
 await page.evaluate(()=>location.hash='supplements');
 await box().waitFor();
 // Empty and random input never produce a result.
 await box().fill('!!!');await box().press('Enter');
 await page.getByText('That does not look like a medicine name').waitFor();
 assert.equal(await page.locator('.med-verdict').count(),0);
 // Verified Oramet brand and formulation; single-medicine information visible.
 await box().fill('Oramet-SR 1000 mg');await box().press('Enter');
 await page.getByText('Metformin 1000 mg',{exact:true}).waitFor();
 await page.getByText(/Drug International Ltd.*Sustained-release tablet/).waitFor();
 await page.getByRole('button',{name:'Add to my list'}).click();
 assert.equal(await verdict(),'Product identified');
 await page.getByText(/Used for: Type 2 diabetes/).waitFor({state:'visible'});
 await page.getByRole('button',{name:'Remove Oramet-SR'}).click();
 // Local brand → identified, single item asks for more.
 await box().fill('Napa');await box().press('Enter');
 await page.getByText('Product identified').first().waitFor();
 await page.getByRole('button',{name:'Add to my list'}).click();
 assert.equal(await verdict(),'Product identified');
 // Combination brand with the same ingredient → duplicate warning.
 await box().fill('N-MAX');await box().press('Enter');
 await page.getByRole('button',{name:'Add to my list'}).click();
 assert.equal(await verdict(),'Potential interaction detected');
 await page.getByRole('heading',{name:/Same ingredient in more than one product: Paracetamol/}).waitFor();
 // Misspelling → suggestion, not automatic identification.
 await box().fill('metfromin');await box().press('Enter');
 await page.getByText('Did you mean').waitFor();
 assert.equal(await page.getByRole('button',{name:'Add to my list'}).count(),0);
 // Fictional name → not identified, explicitly not assessed.
 await box().fill('Zorblaxin');await box().press('Enter');
 await page.getByText('We could not identify this medicine.').waitFor();
 await page.getByRole('button',{name:'Add as unidentified item'}).click();
 await page.getByText('Not identified · not assessed').waitFor();
 await page.getByText('Not assessed: Zorblaxin.').waitFor();
 // Remove the duplicate — unknown item must keep the result incomplete, never "no interaction".
 await page.getByRole('button',{name:'Remove N-MAX'}).click();
 assert.equal(await verdict(),'Insufficient information');
 await page.getByRole('button',{name:'Remove Zorblaxin'}).click();
 await box().fill('folic acid');await box().press('Enter');
 await page.getByRole('button',{name:'Add to my list'}).click();
 assert.equal(await verdict(),'No known interaction found in checked sources');
 await page.getByText(/not a safety clearance/).waitFor();
 // Consent-scoped context.
 await page.getByText('Liver problems').click();
 assert.equal(await verdict(),'Professional review recommended');
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,'horizontal overflow');
 await page.screenshot({path:'medicine-checker-mobile.png',fullPage:true});
 assert.deepEqual(errors,[]);
 console.log('PASS: medicine checker — invalid input, local brand identification, duplicate paracetamol, misspelling suggestion, fictional name not assessed, insufficient-information state, limited no-interaction label, consent context, no overflow.');
}finally{await browser.close()}
