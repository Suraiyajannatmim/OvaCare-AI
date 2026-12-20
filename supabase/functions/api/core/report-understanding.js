// GENERATED from core/ by scripts/sync-core.mjs — edit core/, not this copy.
// Conservative, local educational meanings for user-confirmed transcriptions.
// Never use this module to read images, infer a diagnosis, or validate a report.
export const REPORT_SOURCES = Object.freeze({
  radiology:'https://www.radiologyinfo.org/en/info/bonerad',
  report:'https://www.radiologyinfo.org/info/all-about-your-radiology-report',
  laboratory:'https://www.medlineplus.gov/lab-tests/how-to-understand-your-lab-results/',
  cbc:'https://medlineplus.gov/lab-tests/complete-blood-count-cbc/',
  hemoglobin:'https://medlineplus.gov/lab-tests/hemoglobin-test/',
  wbc:'https://medlineplus.gov/lab-tests/white-blood-count-wbc/',
  platelets:'https://medlineplus.gov/lab-tests/platelet-tests/',
  ferritin:'https://medlineplus.gov/lab-tests/ferritin-blood-test/',
  tsh:'https://medlineplus.gov/lab-tests/tsh-thyroid-stimulating-hormone-test/',
  hba1c:'https://medlineplus.gov/lab-tests/hemoglobin-a1c-hba1c-test/',
  testosterone:'https://medlineplus.gov/lab-tests/testosterone-levels-test/'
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
MEASURES.hemoglobin=MEASURES.hb;
// Test-specific educational associations and discussion prompts, not clinical
// decisions. These match canonical catalogue codes, including old demo aliases.
// Only use a directional explanation when the validated printed comparison exists.
const canonicalCode=o=>({hb:'hemoglobin',plt:'platelets'}[o.test_code]??o.test_code);
const TOPICS={
 hemoglobin:{
  within:['The oxygen-carrying protein is not flagged as low or high on this report. Hemoglobin alone does not measure stored iron.','অক্সিজেন বহনকারী হিমোগ্লোবিন এই রিপোর্টে কম বা বেশি হিসেবে চিহ্নিত নয়। তবে শুধু হিমোগ্লোবিন দিয়ে আয়রনের মজুত জানা যায় না।','Hemoglobin report e kom ba beshi noy. Shudhu Hb diye iron er mojood jana jay na.'],
  below:['Lower hemoglobin can be associated with anemia, blood loss or nutritional deficiencies, among other causes. The result alone cannot determine which.','কম হিমোগ্লোবিন রক্তস্বল্পতা, রক্তক্ষরণ বা পুষ্টির ঘাটতিসহ নানা কারণে হতে পারে। শুধু এই মানে কারণ নির্ণয় হয় না।','Kom hemoglobin anemia, blood loss ba pushtir obhab shoho onek karone hote pare. Ei value diye karon jana jay na.'],
  above:['Higher hemoglobin may be related to dehydration or changes in red blood cell production, among other possibilities.','বেশি হিমোগ্লোবিন পানিশূন্যতা বা লোহিত রক্তকণিকা তৈরির পরিবর্তনসহ নানা কারণে হতে পারে।','Beshi hemoglobin dehydration ba red blood cell production er poriborton shoho onek karone hote pare.'],
  action:['If you experience fatigue, dizziness or heavy periods, note them and ask whether iron-store testing (such as ferritin) or other evaluation is appropriate.','ক্লান্তি, মাথা ঘোরা বা অতিরিক্ত মাসিক থাকলে লিখে রাখুন। ফেরিটিন দিয়ে আয়রনের মজুত বা অন্য পরীক্ষা দরকার কি না চিকিৎসককে জিজ্ঞেস করুন।','Fatigue, matha ghora ba heavy period thakle note korun. Ferritin diye iron store ba onno test dorkar kina doctor ke jiggesh korun.'],
  sources:['hemoglobin','ferritin']},
 wbc:{
  within:['The total white cell count is not flagged, but a count alone cannot rule out infection or assess each type of immune cell.','মোট শ্বেত রক্তকণিকা কম বা বেশি নয়। শুধু এই সংখ্যা দিয়ে সংক্রমণ বাদ দেওয়া বা সব ধরনের রোগপ্রতিরোধী কোষের অবস্থা জানা যায় না।','Total WBC flag hoyni, kintu shudhu ei count diye infection ba protiti immune cell er obostha bojha jay na.'],
  below:['A low white cell count can be associated with infections, medicines or changes in blood cell production. The types of white cells and symptoms matter.','কম শ্বেত রক্তকণিকা সংক্রমণ, ওষুধ বা রক্তকণিকা তৈরির পরিবর্তনের সঙ্গে যুক্ত হতে পারে। কোষের ধরন ও উপসর্গও গুরুত্বপূর্ণ।','Kom WBC infection, medicine ba blood cell production er poriborton er sathe jukto hote pare. Cell er type ar symptom guruttopurno.'],
  above:['A high white cell count can occur with infection or inflammation, among other causes; it is not proof of infection.','সংক্রমণ বা প্রদাহসহ বিভিন্ন কারণে শ্বেত রক্তকণিকা বাড়তে পারে; শুধু এই মান সংক্রমণের প্রমাণ নয়।','Beshi WBC infection ba inflammation shoho bibhinno karone hote pare; eta infection er proman noy.'],
  action:['If you have persistent fever or recurrent infections, discuss the symptoms and whether a white-cell differential or other tests are needed.','জ্বর না কমলে বা বারবার সংক্রমণ হলে উপসর্গ এবং শ্বেত রক্তকণিকার বিভিন্ন ধরন মাপার পরীক্ষা দরকার কি না আলোচনা করুন।','Jor na komle ba bar bar infection hole symptom ar WBC differential dorkar kina doctor er sathe alochona korun.'],
  sources:['wbc']},
 platelets:{
  within:['The number of clotting cells is not flagged. The count does not measure how well the platelets function.','রক্ত জমাট বাঁধতে সাহায্যকারী প্লাটিলেটের সংখ্যা কম বা বেশি নয়। এই সংখ্যা দিয়ে প্লাটিলেট কতটা ভালো কাজ করছে জানা যায় না।','Platelet count flag hoyni. Ei count diye platelet kotota bhalo kaj kore bojha jay na.'],
  below:['A low platelet count can affect bleeding; causes and significance depend on the clinical situation.','কম প্লাটিলেট রক্তপাতের সঙ্গে সম্পর্কিত হতে পারে; কারণ ও গুরুত্ব রোগীর অবস্থার ওপর নির্ভর করে।','Kom platelet bleeding er sathe jukto hote pare; karon ar gurutto clinical obosthar upor nirvor kore.'],
  above:['Some causes of a high platelet count can affect clotting. A count alone cannot show an individual clotting risk or cause.','বেশি প্লাটিলেটের কিছু কারণ রক্ত জমাট বাঁধাকে প্রভাবিত করতে পারে। শুধু সংখ্যা দিয়ে ব্যক্তিগত ঝুঁকি বা কারণ নির্ণয় হয় না।','Beshi platelet er kichu karon clotting ke probhabit korte pare. Shudhu count diye bektigoto risk ba karon jana jay na.'],
  action:['Tell your clinician about unexplained bruising, frequent nosebleeds or prolonged bleeding, even if the count is in range.','অকারণে কালশিটে, বারবার নাক দিয়ে রক্ত পড়া বা দীর্ঘস্থায়ী রক্তপাত হলে মান সীমার মধ্যে থাকলেও চিকিৎসককে জানান।','Karon chara kalshite, bar bar nak diye rokto ba dirgho bleeding hole count range e thakleo doctor ke janan.'],
  sources:['platelets']},
 ferritin:{
  within:['This result is not flagged, but inflammation and other factors can affect ferritin. It is not an iron-deficiency diagnosis or exclusion by itself.','ফেরিটিন সীমার মধ্যে থাকলেও প্রদাহসহ অন্য বিষয় ফলকে প্রভাবিত করতে পারে; একা এটি আয়রনের ঘাটতি নিশ্চিত বা বাতিল করে না।','Ferritin range e thakleo inflammation result ke probhabit korte pare; eka eta iron deficiency confirm ba bad dey na.'],
  below:['A low ferritin can suggest reduced iron stores. Causes such as blood loss need clinical assessment.','কম ফেরিটিন আয়রনের মজুত কম থাকার ইঙ্গিত দিতে পারে। রক্তক্ষরণসহ কারণগুলো চিকিৎসকের মূল্যায়ন দরকার।','Kom ferritin iron store kom thakar ingit dite pare; blood loss shoho karon doctor review korben.'],
  above:['A high ferritin can be associated with inflammation or excess iron, among other causes. It does not establish which.','বেশি ফেরিটিন প্রদাহ বা অতিরিক্ত আয়রনসহ নানা কারণে হতে পারে। কোন কারণটি আছে তা নিশ্চিত নয়।','Beshi ferritin inflammation ba excess iron shoho onek karone hote pare; kon karon nishchit noy.'],
  action:['Discuss ferritin alongside hemoglobin, menstrual bleeding and any other iron studies; do not start iron just from this result.','হিমোগ্লোবিন, মাসিকের রক্তপাত ও অন্য আয়রন পরীক্ষার সঙ্গে ফেরিটিন মিলিয়ে দেখাতে পারেন। নিজে থেকে আয়রন শুরু করবেন না।','Hb, period bleeding ar onno iron test er sathe ferritin review korun. Nij theke iron shuru korben na.'],
  sources:['ferritin']},
 tsh:{
  within:['TSH is not flagged; thyroid symptoms and other thyroid tests can still matter.','TSH সীমার মধ্যে; থাইরয়েডের উপসর্গ এবং অন্য পরীক্ষাও গুরুত্বপূর্ণ হতে পারে।','TSH flag hoyni; thyroid symptom ar onno test guruttopurno hote pare.'],
  below:['Low TSH can occur when thyroid hormone is high, but medicines and other factors can also affect the result.','থাইরয়েড হরমোন বেশি হলে TSH কম হতে পারে; ওষুধসহ অন্য কারণেও ফল বদলাতে পারে।','Thyroid hormone beshi hole TSH kom hote pare; medicine ar onno factor o probhab felte pare.'],
  above:['High TSH can occur when thyroid hormone production is low. This needs interpretation with other thyroid tests, not an automatic diagnosis.','থাইরয়েড হরমোন কম তৈরি হলে TSH বাড়তে পারে। অন্য থাইরয়েড পরীক্ষার সঙ্গে অর্থ বুঝতে হবে; একা এটি রোগনির্ণয় নয়।','Thyroid hormone kom hole TSH beshi hote pare. Onno thyroid test er sathe bujhte hobe; eta diagnosis noy.'],
  action:['Bring any Free T4 result and note cycle changes, tiredness or palpitations if present; ask whether further thyroid review is appropriate.','Free T4 রিপোর্ট থাকলে সঙ্গে নিন। মাসিকের পরিবর্তন, ক্লান্তি বা বুক ধড়ফড় থাকলে লিখুন; আরও থাইরয়েড পর্যালোচনা দরকার কি না জিজ্ঞেস করুন।','Free T4 report thakle nin. Cycle change, fatigue ba buk dhorfor hole note korun; aro thyroid review dorkar kina jiggesh korun.'],
  sources:['tsh']},
 hba1c:{
  within:['The average-glucose marker is not flagged by the printed interval; the clinician may use separate diagnostic or personal target criteria.','গড় শর্করার সূচক ছাপা সীমার মধ্যে; চিকিৎসকের রোগনির্ণয়ের মানদণ্ড বা ব্যক্তিগত লক্ষ্যমাত্রা আলাদা হতে পারে।','Average glucose marker printed range e; diagnosis criteria ba personal target alada hote pare.'],
  below:['A lower HbA1c needs context; some blood conditions or changes in red cell lifespan can affect HbA1c.','কম HbA1c বুঝতে প্রেক্ষাপট দরকার; কিছু রক্তের সমস্যা বা লোহিত কণিকার আয়ুর পরিবর্তন ফলকে প্রভাবিত করতে পারে।','Kom HbA1c bujhte context lage; kichu blood condition ba red cell lifespan probhab felte pare.'],
  above:['Higher HbA1c can reflect higher average blood glucose. The result needs confirmation and context before a diagnosis.','বেশি HbA1c গড় রক্তে শর্করা বেশি থাকার ইঙ্গিত দিতে পারে। রোগনির্ণয়ের আগে নিশ্চিতকরণ ও প্রেক্ষাপট দরকার।','Beshi HbA1c average blood glucose beshi thakar ingit dite pare; diagnosis er age confirmation ar context lage.'],
  action:['Discuss the result with your clinician, including previous glucose tests and any anemia; ask what monitoring or follow-up is right for you.','আগের শর্করা পরীক্ষার ফল ও রক্তস্বল্পতা থাকলে তা চিকিৎসককে জানান; কী ধরনের পর্যবেক্ষণ বা ফলো-আপ দরকার জিজ্ঞেস করুন।','Ager glucose test ar anemia thakle doctor ke janan; ki monitoring ba follow-up dorkar jiggesh korun.'],
  sources:['hba1c']},
 testosterone_total:{
  within:['A result inside the printed interval does not rule out hormonal conditions.','ছাপা সীমার মধ্যে থাকলেও হরমোন-সংক্রান্ত সমস্যা বাদ যায় না।','Printed range e thakleo hormone er problem bad jay na.'],
  above:['Higher testosterone may be relevant to hormonal symptoms, including irregular cycles or excess hair growth; it does not by itself establish PCOS.','বেশি টেস্টোস্টেরন অনিয়মিত মাসিক বা অতিরিক্ত লোমের মতো হরমোন-সংক্রান্ত উপসর্গের সঙ্গে সম্পর্কিত হতে পারে; একা এটি PCOS নিশ্চিত করে না।','Beshi testosterone irregular cycle ba extra hair er sathe jukto hote pare; eka eta PCOS confirm kore na.'],
  below:['Lower testosterone has multiple possible explanations; context and the applicable reference interval matter.','কম টেস্টোস্টেরনের একাধিক সম্ভাব্য কারণ আছে; প্রেক্ষাপট ও প্রযোজ্য সীমা গুরুত্বপূর্ণ।','Kom testosterone er onek possible karon ache; context ar applicable range guruttopurno.'],
  action:['Bring your cycle history and note changes in acne or hair growth, if present. Ask which other information is needed to evaluate hormonal symptoms.','মাসিকের ইতিহাস এবং ব্রণ বা লোমের পরিবর্তন থাকলে লিখে নিন; হরমোনের উপসর্গ মূল্যায়নে আর কী তথ্য দরকার জিজ্ঞেস করুন।','Cycle history ar acne ba hair growth er change thakle note korun; hormone symptom review er jonno aro ki info dorkar jiggesh korun.'],
  sources:['testosterone']}
};
const usable=o=>o.kind==='lab'&&!o.uncertain&&['within','below','above'].includes(o.range_status);
function positionNote(o,lang){
 // Only state arithmetic on a valid, internally consistent printed interval.
 if(canonicalCode(o)!=='hemoglobin'||o.range_status!=='within'||!usable(o)||[o.value_numeric,o.ref_low,o.ref_high].some(v=>v==null||v==='')||!o.unit)return '';
 const [v,lo,hi]=[o.value_numeric,o.ref_low,o.ref_high].map(Number);
 if(![v,lo,hi].every(Number.isFinite)||lo>=hi||v<lo||v>hi||v-lo>hi-v)return '';
 const d=Number((v-lo).toPrecision(4)),gap=d+' '+o.unit;
 return langText(lang,'This is '+gap+' above the printed lower limit; that is a numerical difference, not a medical risk category.','এটি ছাপা নিচের সীমার চেয়ে '+gap+' বেশি; এটি সংখ্যাগত পার্থক্য, রোগের ঝুঁকির শ্রেণি নয়।','Eta printed lower limit er cheye '+gap+' beshi; eta shudhu number er parthokko, medical risk category noy.');
}
function reportOverview(observations,lang){
 const numeric=observations.filter(o=>o.kind==='lab'),confirmed=numeric.filter(usable),outside=confirmed.filter(o=>o.range_status!=='within'),inside=confirmed.length-outside.length,unknown=numeric.length-confirmed.length,findings=observations.filter(o=>o.kind==='finding'),uncertain=observations.some(o=>o.uncertain);
 const codes=new Set(confirmed.map(canonicalCode));
 const cbc=['hemoglobin','wbc','platelets'].every(c=>codes.has(c));
 const parts=[];
 if(numeric.length)parts.push(langText(lang,`${inside} of ${numeric.length} listed blood/lab readings are inside their printed intervals; ${outside.length} are outside${unknown?'; '+unknown+' cannot be compared':''}.`,`তালিকাভুক্ত ${numeric.length}টি ল্যাব ফলের মধ্যে ${inside}টি ছাপা সীমায়, ${outside.length}টি সীমার বাইরে${unknown?'; '+unknown+'টি তুলনা করা যায়নি':''}।`,`${numeric.length} lab result er moddhe ${inside}ti printed range e, ${outside.length}ti baire${unknown?'; '+unknown+'ti tulona kora jayni':''}.`));
 if(cbc)parts.push(langText(lang,'Together, these blood counts give information about oxygen transport, immune cells and clotting cell numbers; they are not a full assessment of iron stores, infection or clotting function.','একসঙ্গে এই রক্তের ফলগুলো অক্সিজেন পরিবহন, রোগপ্রতিরোধী কোষ ও রক্ত জমাট বাঁধার কোষের সংখ্যা সম্পর্কে ধারণা দেয়; আয়রনের মজুত, সংক্রমণ বা রক্ত জমাট বাঁধার ক্ষমতার পূর্ণ মূল্যায়ন নয়।','Ei blood count gulo oxygen transport, immune cell ar clotting cell er count er dharona dey; iron store, infection ba clotting function er full assessment noy.'));
 if(findings.length)parts.push(langText(lang,'Written findings describe what the clinician observed in the examination. This app explains the written report, not a fresh reading of the image. Symptoms and examination history still matter.','লিখিত পর্যবেক্ষণ পরীক্ষায় যা দেখা গেছে তা বোঝায়। অ্যাপ রিপোর্টের লেখার ব্যাখ্যা দেয়, মেডিকেল ছবি নতুন করে পড়ে না। উপসর্গ ও পরীক্ষার ইতিহাসও গুরুত্বপূর্ণ।','Written finding e porikkhay ja dekha geche ta bola hoyeche. App report er lekha bojhay, image abar pore na. Symptom ar examination history o guruttopurno.'));
 if(!parts.length)parts.push(langText(lang,'These readings need individual review; no overall health conclusion can be drawn.','ফলগুলো আলাদাভাবে পর্যালোচনা দরকার; সামগ্রিক স্বাস্থ্য সম্পর্কে সিদ্ধান্ত দেওয়া যায় না।','Result gulo alada review dorkar; overall health conclusion deya jay na.'));
 const steps=[];
 if(uncertain||unknown)steps.push(langText(lang,'Check uncertain or missing reference information against the original and ask the laboratory or clinician before interpreting those readings.','অনিশ্চিত মান বা অনুপস্থিত রেফারেন্স মূল রিপোর্টের সঙ্গে মিলিয়ে নিন এবং ল্যাব বা চিকিৎসকের কাছে বুঝে নিন।','Onishchit ba missing reference original report er sathe milan ar lab ba doctor ke jiggesh korun.'));
 if(outside.length)steps.push(langText(lang,'Discuss the out-of-range readings with your clinician, along with your symptoms, medicines and previous reports. Do not change medicines on your own.','সীমার বাইরের ফলগুলো উপসর্গ, ওষুধ ও আগের রিপোর্টসহ চিকিৎসককে দেখান। নিজে থেকে ওষুধ পরিবর্তন করবেন না।','Range er bairer result, symptom, medicine ar ager report doctor ke dekhan. Nij theke medicine change korben na.'));
 if(numeric.length&&!outside.length&&!unknown)steps.push(langText(lang,'Share these results at your planned follow-up; if symptoms persist, do not rely on in-range results alone.','পরিকল্পিত ফলো-আপে ফলগুলো দেখান; উপসর্গ থাকলে শুধু সীমার মধ্যে থাকা মানের ওপর নির্ভর করবেন না।','Planned follow-up e result dekhan; symptom thakle shudhu in-range result er upor nirvor korben na.'));
 if(findings.some(o=>!o.uncertain))steps.push(langText(lang,'Bring the written report and images to your clinician; note the location, duration and changes in your symptoms. Ask if examination or follow-up is needed.','লিখিত রিপোর্ট ও ছবি চিকিৎসকের কাছে নিন। উপসর্গের স্থান, কত দিন আছে এবং কীভাবে বদলেছে লিখুন। পরীক্ষা বা ফলো-আপ লাগবে কি না জিজ্ঞেস করুন।','Written report ar chobi doctor ke nin. Symptom kothay, kotodin ar ki change hoyeche note korun. Examination ba follow-up dorkar kina jiggesh korun.'));
 steps.push(langText(lang,'Keep the original and confirmed results together. Bring earlier reports for a comparison by your clinician, preferably from the same laboratory.','মূল রিপোর্ট ও নিশ্চিত ফল একসঙ্গে রাখুন। তুলনার জন্য আগের রিপোর্ট চিকিৎসককে দেখান, সম্ভব হলে একই ল্যাবের।','Original ar confirmed result eksathe rakhun. Ager report doctor ke dekhan, sombhob hole eki lab er.'));
 return {summary:parts.join(' '),practical_steps:steps};
}
export function basicReportExplanation(observations,lang='en'){
 const topics=new Set();
 const items=observations.map(o=>{
  const code=canonicalCode(o),topic=usable(o)?TOPICS[code]:null,written=o.kind==='finding'&&!o.uncertain?explainWrittenFinding(o.value_text,lang):null;
  if(topic)for(const src of topic.sources)topics.add(src);
  const specific=topic?.[o.range_status]?langText(lang,...topic[o.range_status]):'';
  return {observation_id:o.id,what_it_measures:o.kind==='lab'&&MEASURES[o.test_code]?langText(lang,...MEASURES[o.test_code]):null,
   plain_explanation:written?written.plain_explanation:[explainRange(o,lang),specific,positionNote(o,lang)].filter(Boolean).join(' '),
   next_step:topic?langText(lang,...topic.action):null,questions:written?.questions??[]};
 });
 const findings=observations.some(o=>o.kind==='finding'),labs=observations.some(o=>o.kind!=='finding');
 const names={cbc:'Complete blood count',hemoglobin:'Hemoglobin',wbc:'White blood count',platelets:'Platelet tests',ferritin:'Ferritin',tsh:'TSH',hba1c:'HbA1c',testosterone:'Testosterone'};
 if(observations.filter(o=>usable(o)&&['hemoglobin','wbc','platelets'].includes(canonicalCode(o))).length>=2)topics.add('cbc');
 return {
  ...reportOverview(observations,lang),items,
  general_questions:[],
  limitations:[langText(lang,'Educational explanation only, not a diagnosis or clinician review. If the report explicitly marks a result urgent/critical, or you have urgent symptoms, seek prompt medical care; do not wait for the app.','শিক্ষামূলক ব্যাখ্যা, রোগনির্ণয় বা চিকিৎসকের পর্যালোচনা নয়। রিপোর্টে জরুরি/ক্রিটিক্যাল ফল লেখা থাকলে বা জরুরি উপসর্গ থাকলে দ্রুত চিকিৎসা নিন; অ্যাপের জন্য অপেক্ষা করবেন না।','Shikkhamulok bekkhya, diagnosis ba doctor review noy. Report e urgent/critical lekha thakle ba urgent symptom hole druto chikitsa nin; app er jonno opekkha korben na.')],
  sources:[...(findings?[{label:'RadiologyInfo — understanding radiology reports',url:REPORT_SOURCES.report},{label:'RadiologyInfo — bone X-ray and limits',url:REPORT_SOURCES.radiology}]:[]),...(labs?[{label:'MedlinePlus — understanding lab results',url:REPORT_SOURCES.laboratory}]:[]),...[...topics].map(k=>({label:'MedlinePlus — '+names[k],url:REPORT_SOURCES[k]}))],
 };
}
