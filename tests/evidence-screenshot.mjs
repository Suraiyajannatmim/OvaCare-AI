import {chromium} from 'playwright';
// The first-run guided tour is covered by tests/live-help.mjs; these suites start as returning users.
const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:Number(process.argv[2]||390),height:900},serviceWorkers:'block'});
await ctx.addInitScript(()=>{try{localStorage.setItem('ovacare-tour-v1','done')}catch{}});const p=await ctx.newPage();
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
await p.goto('http://127.0.0.1:8080/live.html');
await p.getByRole('button',{name:'Try Demo — no account needed',exact:true}).click();
await p.getByRole('heading',{name:'Welcome, Demo user'}).waitFor();
await p.evaluate(()=>location.hash='analytics');await p.waitForTimeout(1500);
const card=p.locator('.evidence-card');console.log('evidence cards:',await card.count());
if(await card.count()){await card.screenshot({path:process.argv[3]||'/tmp/evidence.png'});console.log((await card.innerText()).slice(0,1500))}
console.log('errors:',errs.filter(e=>!/net::|Failed to load/.test(e)));await b.close();
