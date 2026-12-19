import {mkdir,readFile,writeFile,copyFile,rm} from 'node:fs/promises';
import {build} from 'esbuild';
const root=new URL('../',import.meta.url), dest=new URL('./www/',import.meta.url);
await rm(dest,{recursive:true,force:true});await mkdir(dest,{recursive:true});
for(const f of ['styles.css','live.css','favicon.svg','live-icon-180.png','live-icon-192.png','live-icon-512.png','live.webmanifest','live-install.js','live-sw.js','live-help.js'])await copyFile(new URL(f,root),new URL(f,dest));
// The service worker pre-caches core/*.js, so ship the folder as well as the bundled copy.
for(const dir of ['core/','vendor/','navigation/']){await mkdir(new URL(dir,dest),{recursive:true});for(const f of (await import('node:fs')).readdirSync(new URL(dir,root)))if(/\.m?js$/.test(f))await copyFile(new URL(dir+f,root),new URL(dir+f,dest))}
const html=(await readFile(new URL('live.html',root),'utf8')).replace('<a class="secondary" href="index.html">Original design preview</a>','');
await writeFile(new URL('index.html',dest),html);await writeFile(new URL('live.html',dest),html);
let src=(await readFile(new URL('live.js',root),'utf8')).replace('https://esm.sh/@supabase/supabase-js@2.49.4','@supabase/supabase-js');
// Shared core modules live at the repo root; this build runs from mobile/.
src=src.replace("from './live-help.js'","from '../live-help.js'").replace(/from '\.\/core\//g,"from '../core/").replace(/import\('\.\/vendor\//g,"import('../vendor/");
const enableNativeAuth=process.env.OVACARE_NATIVE_AUTH==='1';
const bridge=`import {Capacitor} from '@capacitor/core';
import {App} from '@capacitor/app';
import {authRedirect,authorizationCode} from './auth-callback.mjs';
import {Share} from '@capacitor/share';
import {Browser} from '@capacitor/browser';
import {Filesystem,Directory} from '@capacitor/filesystem';
import {LocalNotifications} from '@capacitor/local-notifications';
import {SecureStorage} from '@aparajita/capacitor-secure-storage';
function removeLegacySession(key){try{localStorage.removeItem(key)}catch{}}
const authStorage={
 async getItem(key){
  const secured=await SecureStorage.get(key,false,false);
  if(typeof secured==='string'){removeLegacySession(key);return secured}
  let legacy=null;
  try{legacy=localStorage.getItem(key)}catch{}
  if(legacy!==null){await SecureStorage.set(key,legacy,false,false);removeLegacySession(key)}
  return legacy;
 },
 async setItem(key,value){await SecureStorage.set(key,value,false,false);removeLegacySession(key)},
 async removeItem(key){await SecureStorage.remove(key,false);removeLegacySession(key)},
};

import {schedulePlan,reminderId} from './reminder-plan.mjs';
let reminderSignature='';
async function cancelCareReminders(){
 const {notifications}=await LocalNotifications.getPending();
 const owned=notifications.filter(item=>reminderId(item.id)).map(({id})=>({id}));
 if(owned.length)await LocalNotifications.cancel({notifications:owned});
 reminderSignature='';
}
async function careChannel(){
 if(Capacitor.getPlatform()==='android')await LocalNotifications.createChannel({id:'ovacare-care',name:'Care reminders',importance:3,visibility:-1});
}
async function reconcileCare(tasks,medications,options){
 if((await LocalNotifications.checkPermissions()).display!=='granted'){await cancelCareReminders();return 0}
 const notifications=schedulePlan(tasks,medications,options);
 const signature=JSON.stringify(notifications);
 if(signature===reminderSignature)return notifications.length;
 await cancelCareReminders();
 if(notifications.length){await careChannel();await LocalNotifications.schedule({notifications})}
 reminderSignature=signature;
 return notifications.length;
}
async function testCare(){
 await careChannel();
 await LocalNotifications.schedule({notifications:[{id:391759,title:'OvaCare',body:'This is a care reminder test.',
  channelId:'ovacare-care',schedule:{at:new Date(Date.now()+4000)}}]});
}
import {renderVisitPdf} from './visit-pdf.mjs';
async function shareVisitPdf(sheet){
 const prefix='ovacare-visit-',name=prefix+Date.now()+'.pdf',directory=Directory.Cache;
 try{
  const {files}=await Filesystem.readdir({path:'',directory});
  await Promise.allSettled(files.filter(file=>/^ovacare-visit-\\d+\\.pdf$/.test(file.name)&&Date.now()-file.mtime>24*60*60*1000)
   .map(file=>Filesystem.deleteFile({path:file.name,directory})));
 }catch{}
 const data=await renderVisitPdf(sheet);
 const {uri}=await Filesystem.writeFile({path:name,data,directory});
 await Share.share({title:'OvaCare Doctor Visit Summary',files:[uri]});
}
async function listenForAuth(callback){
 let completed=null;
 const active=new Set();
 async function receive(value){
  const code=authorizationCode(value);
  if(!code||code===completed||active.has(code))return;
  active.add(code);
  try{if(await callback(code))completed=code}finally{active.delete(code)}
 }
 await App.addListener('appUrlOpen',event=>void receive(event.url));
 const launch=await App.getLaunchUrl();
 if(launch?.url)await receive(launch.url);
}
const nativeBridge={authRedirect:${enableNativeAuth}?authRedirect:null,listenForAuth,isNative:()=>Capacitor.isNativePlatform(),platform:()=>Capacitor.getPlatform(),authStorage,share:options=>Share.share(options),shareVisitPdf,reconcileCare,cancelCareReminders,testCare,requestReminderPermission:()=>LocalNotifications.requestPermissions(),onResume:handler=>App.addListener('resume',handler),openBrowser:url=>Browser.open({url}),onBack:handler=>App.addListener('backButton',handler),exit:()=>App.exitApp()};`;
if(!src.includes('const nativeBridge=null;'))throw new Error('Missing native bridge marker');
src=src.replace('const nativeBridge=null;',bridge);
await build({stdin:{contents:src,resolveDir:process.cwd(),sourcefile:'live.js',loader:'js'},bundle:true,format:'esm',target:'es2022',outfile:'www/live.js',minify:true,loader:{'.woff2':'dataurl'}});
console.log('Packaged OvaCare mobile web assets with local SDK bundle.');