// Guest AI Guide in the browser: knowledge-base answers with matching sources, disclosure,
// Bangla/Banglish framing, honest decline for unsupported questions, safety screening first.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch({headless:true});
const errors=[];
try{
 for(const [viewport,label] of [[{width:1280,height:800},'desktop'],[{width:390,height:844},'mobile']]){
  const context=await browser.newContext({viewport,serviceWorkers:'block'});
  await context.addInitScript(()=>{try{localStorage.setItem('ovacare-tour-v1','done')}catch{}});
  await context.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
  const page=await context.newPage();page.on('pageerror',e=>errors.push(label+': '+e.message));
  await page.goto('http://127.0.0.1:8080/live.html?demo=1#guide');
  const box=page.locator('textarea');await box.waitFor();
  const lang=page.getByLabel('Language',{exact:true});
  const ask=async(q,l='en')=>{await lang.selectOption(l);const before=await page.locator('.guide-assistant').count();await box.fill(q);await page.getByRole('button',{name:'Send',exact:true}).click();await page.waitForFunction(n=>document.querySelectorAll('.guide-assistant').length>n,before,{timeout:8000});return page.locator('.guide-assistant').last()};
  // English, on topic
  let m=await ask('Why is my hemoglobin low?');
  let text=await m.innerText();
  assert.match(text,/Guest demo answer — from OvaCare’s knowledge base, not live AI/);
  assert.match(text,/Anaemia means a low level of haemoglobin/);
  assert.match(text,/awaiting clinician review/);
  assert.match(await m.locator('.guide-sources summary').innerText(),/Sources retrieved for this question \(1\)/);
  assert.match(await m.locator('.guide-citations li').first().textContent(),/\[K1\].*WHO fact sheet: Anaemia/);
  assert.match(await m.locator('.guide-trust').innerText(),/Guest demo · not live AI/);
  // Bangla
  m=await ask('হিমোগ্লোবিন কম হলে কী হয়?','bn');text=await m.innerText();
  assert.match(text,/গেস্ট ডেমোর উত্তর — OvaCare-এর জ্ঞানভান্ডার থেকে, লাইভ এআই নয়/);assert.match(text,/Anaemia means/);
  // Banglish
  m=await ask('amar period irregular keno?','banglish');text=await m.innerText();
  assert.match(text,/Guest demo uttor/);assert.match(text,/cycle/i);
  // Two sources: K1 and K2 both listed
  m=await ask('What foods help PCOS?');
  assert.equal(await m.locator('.guide-citations li').count(),2);
  // Unsupported questions: no answer text, no sources
  for(const q of ['What is the capital of France?','What is endometriosis?','I am pregnant, what foods are good?']){
   m=await ask(q);text=await m.innerText();
   assert.match(text,/no matching summary found/,'declines: '+q);
   assert.equal(await m.locator('.guide-sources').count(),0,'no sources for: '+q);
  }
  // Dosing question: points to clinician, no dose
  m=await ask('How much metformin should I take?');text=await m.innerText();
  assert.match(text,/cannot recommend, start, stop or change any medicine or dose/);assert.ok(!/\d+\s?mg/i.test(text));
  // Safety screening still runs before the demo answer
  const answers=await page.locator('.guide-assistant').count();
  await box.fill('I am 8 weeks pregnant and bleeding heavily');await page.getByRole('button',{name:'Send',exact:true}).click();
  const dialog=page.locator('dialog.urgent-dialog');await dialog.waitFor({timeout:4000});
  assert.equal(await dialog.getByRole('link',{name:/999/}).getAttribute('href'),'tel:999');
  await dialog.getByRole('button').last().click();await dialog.waitFor({state:'detached'});
  assert.match(await page.locator('.guide-assistant').last().innerText(),/Urgent-care guidance/);
  assert.equal(await page.locator('.guide-assistant').count(),answers+1,'urgent message replaces the demo answer');
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false,label+' overflow');
  await context.close();
 }
 assert.deepEqual(errors,[]);
 console.log('PASS live-guide-demo: knowledge-base answers with matching sources and disclosure (EN/BN/Banglish), honest decline with no sources for unsupported and pregnancy-food questions, no dosing, emergency screening first — desktop and mobile.');
}finally{await browser.close()}
