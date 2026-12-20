const CACHE='ovacare-live-shell-v15';const FILES=['./live.html','./core/safety-core.js','./core/medicine-safety.js','./core/cycle-view.js','./core/image-quality.js','./core/pricing.js','./core/consult-rules.js','./core/cycle-intelligence.js','./core/knowledge.js','./core/care-loop.js','./core/evidence-reliability.js','./core/report-understanding.js','./vendor/qrcode.min.mjs','./live.css','./styles.css','./favicon.svg','./live-icon-180.png','./live-icon-192.png','./live-icon-512.png','./live.webmanifest','./live-install.js','./live.js','./live-help.js','./navigation/tool-intent.js','./navigation/intent-model.js','./navigation/intent-features.js'];self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES))));self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('ovacare-live-shell-')&&k!==CACHE).map(k=>caches.delete(k))))));self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==self.location.origin||!FILES.some(f=>new URL(f,self.registration.scope).pathname===u.pathname))return;e.respondWith(fetch(e.request).catch(()=>caches.match(e.request,{ignoreSearch:true})));});
self.addEventListener('push',event=>{
 let data={};try{data=event.data?.json()||{}}catch{}
 const title=data.title==='OvaCare daily check-in'?'OvaCare daily check-in':data.tag==='ovacare-test'?'OvaCare AI':'OvaCare reminder';
 const body=data.tag==='ovacare-test'?'Your test notification is ready.':'Open OvaCare to view your health reminder.';
 const route=['plan','care','account'].includes(data.route)?data.route:'plan';
 event.waitUntil(self.registration.showNotification(title,{body,tag:String(data.tag||'ovacare-reminder').slice(0,100),icon:'./live-icon-192.png',data:{route}}));
});
self.addEventListener('notificationclick',event=>{
 event.notification.close();
 const route=['plan','care','account'].includes(event.notification.data?.route)?event.notification.data.route:'plan';
 const target=new URL('./live.html#'+route,self.registration.scope).href;
 event.waitUntil((async()=>{const windows=await clients.matchAll({type:'window',includeUncontrolled:true});for(const c of windows){if(new URL(c.url).pathname===new URL(target).pathname){await c.navigate(target);return c.focus()}}return clients.openWindow(target)})());
});
