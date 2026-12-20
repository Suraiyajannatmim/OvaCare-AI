// GENERATED from core/ by scripts/sync-core.mjs — edit core/, not this copy.
// Conservative, local educational meanings for user-confirmed transcriptions.
// Never use this module to read images, infer a diagnosis, or validate a report.
export const REPORT_SOURCES = Object.freeze({
  radiology:'https://www.radiologyinfo.org/en/info/bonerad',
  report:'https://www.radiologyinfo.org/info/all-about-your-radiology-report',
  laboratory:'https://www.medlineplus.gov/lab-tests/how-to-understand-your-lab-results/'
});
const langText=(lang,en,bn,bl)=>lang==='bn'?bn:lang==='banglish'?bl:en;
const clauses=text=>String(text??'').normalize('NFC').split(/(?<=[.!?।;])\s+|\n+/u).map(s=>s.trim().toLowerCase().replace(/[.!?।;]+$/u,'')).filter(Boolean);
// Match only clearly asserted phrases, not free-form keyword matches. Unmatched
// clauses are explicitly left uninterpreted rather than converted into findings.
const TERMS=[
 {re:/^(?:mild |moderate |marked )?soft[ -]tissue swelling (?:is )?(?:noted|seen|present)(?: (?:surrounding|around|at|of|over) (?:the )?[a-z -]{1,60})?$/i,
  en:'The report describes swelling in the tissues around the joint or bone, rather than a finding inside the bone. This wording alone does not establish the cause.',
  bn:'রিপোর্টে জয়েন্ট বা হাড়ের চারপাশের নরম টিস্যু ফুলে থাকার কথা বলা হয়েছে। এই লেখা থেকে ফোলার কারণ নিশ্চিত করা যায় না।',
  bl:'Report e joint ba harer charpasher norom tissue fule thakar kotha bola hoyeche. Ei lekha diye fulyar karon nishchit kora jay na.'},
 {re:/^no (?:other )?(?:definite |obvious )?bony lesion (?:is )?(?:seen|noted|identified)$/i,
  en:'The radiologist did not see a definite abnormal area in the bone on this examination. This does not prove that every bone or soft-tissue problem is absent.',
  bn:'এই পরীক্ষায় হাড়ে নিশ্চিত কোনো অস্বাভাবিক অংশ দেখা যায়নি বলে রেডিওলজিস্ট লিখেছেন। এর অর্থ সব ধরনের হাড় বা নরম টিস্যুর সমস্যা বাদ পড়েছে, এমন নয়।',
  bl:'Ei porikkhay harer kono nishchit oshabhabik angsho dekha jayni bole radiologist likhechen. Shob dhoroner problem bad pore geche emon na.'},
 {re:/^(?:the )?joint space (?:is )?(?:intact|preserved|maintained)$/i,
  en:'The gap between the bones at the joint appears maintained on the image. This finding does not establish that cartilage, ligaments or tendons are normal.',
  bn:'ছবিতে জয়েন্টের দুই হাড়ের মাঝের ফাঁক বজায় আছে বলে উল্লেখ করা হয়েছে। এটি একা তরুণাস্থি, লিগামেন্ট বা টেন্ডন স্বাভাবিক থাকার নিশ্চয়তা দেয় না।',
  bl:'Chobite joint er dui harer majher faka bojay ache bole lekha hoyeche. Ete cartilage, ligament ba tendon shabhabik kina nishchit hoy na.'},
 {re:/^no (?:acute |definite |obvious )?fracture (?:is )?(?:seen|noted|identified|demonstrated)$/i,
  en:'The report says no definite break in the bone was visible on this examination. Some injuries are not visible on an initial X-ray; symptoms and examination still matter.',
  bn:'এই ছবিতে নিশ্চিত হাড় ভাঙা দেখা যায়নি বলে রিপোর্টে লেখা হয়েছে। কিছু আঘাত প্রথম এক্স-রেতে ধরা নাও পড়তে পারে; উপসর্গ ও চিকিৎসকের পরীক্ষা গুরুত্বপূর্ণ।',
  bl:'Ei chobite nishchit har bhanga dekha jayni bole report e lekha hoyeche. Kichu injury prothom X-ray te dhora nao porte pare.'},
 {re:/^no (?:joint )?effusion (?:is )?(?:seen|noted|identified|present)$/i,
  en:'The report does not describe a visible collection of excess fluid in the joint. This is limited to what the examination could show.',
  bn:'জয়েন্টের মধ্যে অতিরিক্ত তরল জমা দেখা যায়নি বলে রিপোর্টে উল্লেখ আছে। এটি শুধু এই পরীক্ষায় যা দেখা গেছে তা বোঝায়।',
  bl:'Joint er moddhe otirikto fluid joma dekha jayni bole report e lekha ache. Eta ei porikkhar dekha porjonto shimit.'},
];
const administrative=/^(?:comment\s*:\s*)?as per description$/i;
export function explainWrittenFinding(value,lang='en'){
 const parts=clauses(value).filter(s=>!administrative.test(s));const matched=[];let unknown=0;
 for(const part of parts){const term=TERMS.find(t=>t.re.test(part));if(term)matched.push(term[lang==='bn'?'bn':lang==='banglish'?'bl':'en']);else unknown++}
 const unhandled=langText(lang,'The local reference does not safely explain every part of this finding. Ask the clinician to clarify the remaining wording.','স্থানীয় তথ্যভাণ্ডার এই ফলের সব অংশ নিরাপদভাবে ব্যাখ্যা করতে পারে না। বাকিটা চিকিৎসকের কাছে পরিষ্কার করে নিন।','Local reference ei finding er shob angsho nirapode bojhate pare na. Baki angsho doctor er kache bujhe nin.');
 return {plain_explanation:[...new Set(matched),...(unknown||!matched.length?[unhandled]:[])].join(' '),matched:matched.length,unmatched:unknown,questions:[langText(lang,'What does this finding mean alongside my symptoms and examination?','আমার উপসর্গ ও শারীরিক পরীক্ষার সঙ্গে মিলিয়ে এই পর্যবেক্ষণের অর্থ কী?','Amar symptom ar examination er sathe ei finding er mane ki?')]};
}
export function explainRange(o,lang='en') {
 if(o.uncertain)return langText(lang,'This reading is uncertain; correct it before interpreting.','এই মানটি অনিশ্চিত; ব্যাখ্যার আগে সংশোধন করুন।','Ei reading onishchit; age thik korun.');
 const status=o.range_status;
 const messages={
 below:['This measurement is lower than the reference interval printed on your report. That comparison alone does not tell us why it is low.','মানটি রিপোর্টে ছাপা সীমার চেয়ে কম। শুধু এ থেকে কেন কম তা বোঝা যায় না।','Man report er printed range er cheye kom. Shudhu eta diye karon bola jay na.'],
 above:['This measurement is higher than the reference interval printed on your report. That comparison alone does not tell us why it is high.','মানটি রিপোর্টে ছাপা সীমার চেয়ে বেশি। শুধু এ থেকে কেন বেশি তা বোঝা যায় না।','Man report er printed range er cheye beshi. Shudhu eta diye karon bola jay na.'],
 within:['This measurement falls within the reference interval printed on your report. It does not rule out a health problem.','মানটি রিপোর্টে ছাপা সীমার মধ্যে আছে। এতে সব স্বাস্থ্যসমস্যা বাদ পড়ে না।','Man printed range er moddhe ache. Ete shob health problem bad pore na.'],
 unknown:['No comparable printed range is available. The app cannot classify this measurement as high, low or normal.','তুলনা করার মতো ছাপা সীমা নেই। অ্যাপ থেকে মানকে বেশি, কম বা স্বাভাবিক বলা যাচ্ছে না।','Tulona korar printed range nei. App man ke beshi, kom ba normal bolte parbe na.']
 };
 return langText(lang,...(messages[status]??messages.unknown));
}
// Small offline subset of the existing laboratory catalog. The server's full
// catalog supplies additional descriptions during the requested analysis.
const MEASURES={
 hb:['Hemoglobin carries oxygen in red blood cells.','হিমোগ্লোবিন লোহিত রক্তকণিকার মাধ্যমে অক্সিজেন বহন করে।','Hemoglobin lal roktokonika diye oxygen bohon kore.'],
 wbc:['White blood cells help the body respond to infection.','শ্বেত রক্তকণিকা সংক্রমণের বিরুদ্ধে শরীরকে প্রতিরোধ করতে সাহায্য করে।','White blood cell infection er biruddhe kaj kore.'],
 platelets:['Platelets help blood clot.','প্লাটিলেট রক্ত জমাট বাঁধতে সাহায্য করে।','Platelet rokto jomat bandhte shahajjo kore.'],
 tsh:['TSH signals the thyroid gland to produce thyroid hormone.','TSH থাইরয়েড গ্রন্থিকে হরমোন তৈরি করার সংকেত দেয়।','TSH thyroid gland ke hormone toirir signal dey.'],
 ft4:['Free T4 measures a form of thyroid hormone circulating in blood.','Free T4 রক্তের একটি থাইরয়েড হরমোনের মাত্রা মাপে।','Free T4 rokte thyroid hormone er poriman mape.'],
 hba1c:['HbA1c reflects average blood glucose over approximately the preceding two to three months.','HbA1c আগের প্রায় দুই থেকে তিন মাসের গড় রক্তে শর্করার ধারণা দেয়।','HbA1c ager pray dui theke tin masher average blood glucose er dharona dey.'],
 ferritin:['Ferritin provides information about iron stores; inflammation can affect the result.','ফেরিটিন শরীরের আয়রনের মজুত সম্পর্কে ধারণা দেয়; প্রদাহ ফলকে প্রভাবিত করতে পারে।','Ferritin iron store er dharona dey; inflammation result e probhab felte pare.'],
 testosterone_total:['Testosterone is an androgen hormone found in all sexes.','টেস্টোস্টেরন একটি অ্যান্ড্রোজেন হরমোন, যা সব লিঙ্গের মানুষের শরীরেই থাকে।','Testosterone ekta androgen hormone, shobar shorire thake.']
};
MEASURES.plt=MEASURES.platelets;
export function basicReportExplanation(observations,lang='en'){
 const items=observations.map(o=>({observation_id:o.id,what_it_measures:o.kind==='lab'&&MEASURES[o.test_code]?langText(lang,...MEASURES[o.test_code]):null,plain_explanation:o.uncertain?explainRange(o,lang):o.kind==='finding'?explainWrittenFinding(o.value_text,lang).plain_explanation:explainRange(o,lang),questions:o.kind==='finding'&&!o.uncertain?explainWrittenFinding(o.value_text,lang).questions:[]}));
 const findings=observations.some(o=>o.kind==='finding'),labs=observations.some(o=>o.kind!=='finding');
 return {
  summary:langText(lang,'Your confirmed report is explained below in everyday language. This is based on the written results, not a fresh reading of the medical image.','নিশ্চিত করা রিপোর্টের ফল নিচে সহজ ভাষায় ব্যাখ্যা করা হয়েছে। এটি রিপোর্টের লেখার ব্যাখ্যা, মেডিকেল ছবির নতুন পরীক্ষা নয়।','Apnar nishchit kora report er fol niche shohoj bhashay bojhano hoyeche. Eta report er lekhar bekkhya, medical chobi abar pora noy.'),
  items,
  general_questions:[langText(lang,'What follow-up is appropriate based on the report and my symptoms?','রিপোর্ট ও আমার উপসর্গ অনুযায়ী কী ধরনের ফলো-আপ দরকার?','Report ar amar symptom onujayi ki follow-up dorkar?')],
  limitations:[langText(lang,'Educational explanation only, not a diagnosis or clinician review. A normal-looking result does not guarantee good health. If your report explicitly marks a result as urgent or critical, contact your clinician promptly; do not wait for this app.','শুধু শিক্ষামূলক ব্যাখ্যা, রোগনির্ণয় বা চিকিৎসকের পর্যালোচনা নয়। স্বাভাবিক দেখানো ফলও সুস্থতার নিশ্চয়তা নয়। রিপোর্টে কোনো ফল জরুরি বা ক্রিটিক্যাল বলা থাকলে দ্রুত চিকিৎসকের সঙ্গে যোগাযোগ করুন; অ্যাপের জন্য অপেক্ষা করবেন না।','Shudhu shikkhamulok bekkhya, diagnosis ba doctor er review noy.')],
  sources:[...(findings?[{label:'RadiologyInfo — understanding radiology reports',url:REPORT_SOURCES.report},{label:'RadiologyInfo — bone X-ray and limits',url:REPORT_SOURCES.radiology}]:[]),...(labs?[{label:'MedlinePlus — understanding lab results',url:REPORT_SOURCES.laboratory}]:[])],
 };
}
