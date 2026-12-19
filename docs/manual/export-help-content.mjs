// Exports the Help Center text (live-help.js) so the PDF manuals stay in sync with the app.
import {helpContent} from '../../live-help.js';
import {writeFileSync} from 'node:fs';
const plain=o=>JSON.parse(JSON.stringify(o,(k,v)=>typeof v==='function'?undefined:v));
writeFileSync(process.argv[2]||'help-content.json',JSON.stringify(plain(helpContent),null,1));
console.log('exported');
