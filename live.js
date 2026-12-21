import {basicReportExplanation} from './core/report-understanding.js';
import {assessSafety,urgentNotice,advisoryNote} from './core/safety-core.js';
import {buildEvidenceProfile,summarizeForVisit} from './core/cycle-intelligence.js';
import {weeklySummary,hasCheckIn} from './core/care-loop.js';
import {auditCycleEstimate,cycleEstimate,confirmedStarts,verifiedEvidence} from './core/evidence-reliability.js';
import {retrieve} from './core/knowledge.js';
import {cycleOutlook,regularity,cycleGaps} from './core/cycle-view.js';
import {assessImageQuality} from './core/image-quality.js';
import {PLANS,CONSULT_POLICY,yearlySaving,priceLabel} from './core/pricing.js';
import {entitlement,validateBooking,cancellationOutcome,canReschedule} from './core/consult-rules.js';
import {identifyMedicine,assessMedicines,INGREDIENTS,BD_PRODUCTS,MED_SOURCES,STATE_TEXT,BRAND_CHECKED_ON} from './core/medicine-safety.js';
import {helpCenter,openHelpDialog,startTour,closeTour,shouldAutoStartTour,tourIsOpen,helpIcon} from './live-help.js';
const URL='https://sghdlolcsnujxwchacoh.supabase.co', KEY="sb_publishable_q8NuJFb3Pl-07bZLQDAuIw_tHMLhTYc";

/* Guest AI Guide answers. The public demo never calls an AI provider: it shows the closest
   matching summaries from OvaCare's curated knowledge base (core/knowledge.js) with their
   sources, or says plainly that it has no matching summary. Safety screening runs first in the
   page (localUrgency); this only adds the same advisory note the live path uses. */
const DEMO_GUIDE_EXPAND=[
 [/হিমোগ্লোবিন|রক্তস্বল্পতা|রক্তশূন্যতা|haemoglobin|hemoglobin|roktoshunnota|roktoshollota/i,'hemoglobin anemia'],
 [/বেশি রক্ত|অনেক রক্ত|অতিরিক্ত রক্ত|রক্তপাত|beshi rokto|onek rokto|beshi blood|onek blood|rokto beshi|blood beshi/i,'heavy bleeding flow soaking'],
 [/ব্যথা|ব্যাথা|betha|batha|byatha|byotha/i,'pain'],
 [/মাসিক|পিরিয়ড|ঋতুস্রাব|mashik|masik|mashiker/i,'period'],
 [/অনিয়মিত|oniyomito|oniomito|oniyomit/i,'irregular'],
 [/থাইরয়েড|থাইরয়েড/i,'thyroid'],
 [/ভিটামিন ডি|ভিটামিন-ডি/i,'vitamin'],
 [/ডায়াবেটিস|ডায়াবেটিস|সুগার|ডায়াবেটিক|diabetes|blood sugar/i,'diabetes glucose'],
 [/ওজন|ojon/i,'weight'],
 [/খাবার|খাদ্য|khabar|khadda/i,'food'],
 [/ব্যায়াম|হাঁটা|byayam|bayam|beyam/i,'exercise'],
 [/দুশ্চিন্তা|উদ্বেগ|বিষণ্ণ|মন খারাপ|mon kharap|dushchinta|uddeg/i,'anxiety stress'],
 [/ওষুধ|ঔষধ|oshudh|osudh|oushodh/i,'medicine'],
 [/ব্রণ|brono/i,'acne'],
 [/অবাঞ্ছিত লোম|মুখে লোম|লোম|lom/i,'hair'],
 [/গর্ভ|প্রেগন্যান্ট|gorbho|pregnant|pregnancy/i,'pregnancy'],
 [/পিসিওএস|পিসিওডি|pcod/i,'pcos'],
];
// Generic words that otherwise create false matches (e.g. "কী", "test", "under").
const DEMO_GUIDE_GENERIC=new Set('কী কি কেন কিভাবে কীভাবে হয় হলে হচ্ছে হয়েছে কম বেশি খুব অনেক সময় যায় আমার আমি আমাকে করব করবো করে করা এটা এটি কোন কোনো না তো আছে test tests show shows under who after before best tell please help know want need much many should cannot get reason onek beshi kom hoy keno kivabe somoy khub jay ache korbo kori'.split(' '));
const DEMO_GUIDE_MIN=3;
function demoGuideAnswer(message,language){
 const raw=String(message||'').normalize('NFC');
 const words=raw.split(/[^\p{L}\p{M}\p{N}-]+/u).filter(w=>w&&!DEMO_GUIDE_GENERIC.has(w.toLowerCase()));
 const extra=DEMO_GUIDE_EXPAND.filter(([re])=>re.test(raw)).map(([,t])=>t);
 // General summaries (for example PCOS food advice) do not apply to pregnancy. For pregnancy
 // questions the topic is matched without the pregnancy words, and only pregnancy-relevant
 // entries may answer; otherwise the demo says it has no matching summary.
 const PREG=/pregnan\S*|গর্ভ\S*|প্রেগন্যান্ট\S*|gorbho\S*|gorvo\S*/gi;
 const pregnancy=PREG.test(raw);PREG.lastIndex=0;
 const query=[...words,...extra].join(' ');
 const topicQuery=pregnancy?query.replace(PREG,' ').replace(/\bpregnancy\b/g,' '):query;
 const hits=topicQuery.trim()?retrieve(topicQuery,3,DEMO_GUIDE_MIN):[];
 const eligible=pregnancy?hits.filter(h=>['ectopic','preeclampsia','anaemia','medicines'].includes(h.id)):hits;
 const lead=eligible[0]?.score||0;
 const used=eligible.filter((h,i)=>i===0||(i<2&&h.score>=Math.max(DEMO_GUIDE_MIN,lead*0.6))).map((h,i)=>({...h,ref:'K'+(i+1)}));
 const lang=['bn','banglish'].includes(language)?language:'en';
 const T={
  en:{head:'**Guest demo answer — from OvaCare’s knowledge base, not live AI**',intro:'Closest matching summaries for your question:',note:'These summaries were written by the OvaCare team from the cited sources and are still awaiting clinician review. The guest demo does not analyse your personal situation. Educational information, not a diagnosis. For sudden or severe symptoms, call 999.',
      none:'**Guest demo — no matching summary found**',noneBody:'The guest demo answers only from OvaCare’s curated knowledge base, and it has no summary that matches this question closely enough, so no answer or sources are shown. Topics it covers include periods and cycle length, heavy or painful periods, PCOS and PMOS, hemoglobin and anaemia, thyroid, vitamin D, blood sugar, food and activity, mood, pregnancy warning signs and medicines. Signed-in accounts use the live AI Guide. For sudden or severe symptoms, call 999.'},
  bn:{head:'**গেস্ট ডেমোর উত্তর — OvaCare-এর জ্ঞানভান্ডার থেকে, লাইভ এআই নয়**',intro:'আপনার প্রশ্নের সঙ্গে সবচেয়ে মিল থাকা সারাংশ (সারাংশগুলো এখনো ইংরেজিতে):',note:'এই সারাংশগুলো উল্লেখিত উৎস থেকে OvaCare টিম লিখেছে; চিকিৎসকের পর্যালোচনা এখনো বাকি। গেস্ট ডেমো আপনার ব্যক্তিগত অবস্থা বিশ্লেষণ করে না। শিক্ষামূলক তথ্য, রোগনির্ণয় নয়। হঠাৎ বা তীব্র উপসর্গে ৯৯৯-এ কল করুন।',
      none:'**গেস্ট ডেমো — মিল থাকা কোনো সারাংশ পাওয়া যায়নি**',noneBody:'গেস্ট ডেমো শুধু OvaCare-এর জ্ঞানভান্ডার থেকে উত্তর দেয়, আর এই প্রশ্নের সঙ্গে যথেষ্ট মিল থাকা কোনো সারাংশ সেখানে নেই, তাই কোনো উত্তর বা উৎস দেখানো হচ্ছে না। যেসব বিষয় আছে: মাসিক ও চক্রের দৈর্ঘ্য, অতিরিক্ত রক্তপাত বা ব্যথা, PCOS ও PMOS, হিমোগ্লোবিন ও রক্তস্বল্পতা, থাইরয়েড, ভিটামিন ডি, রক্তে শর্করা, খাবার ও ব্যায়াম, মন ও মেজাজ, গর্ভাবস্থার সতর্কসংকেত এবং ওষুধ। সাইন-ইন করা অ্যাকাউন্টে লাইভ এআই গাইড ব্যবহার হয়। হঠাৎ বা তীব্র উপসর্গে ৯৯৯-এ কল করুন।'},
  banglish:{head:'**Guest demo uttor — OvaCare-er knowledge base theke, live AI na**',intro:'Apnar proshner sathe shobcheye mil thaka summary (summary gulo ekhono English-e):',note:'Ei summary gulo cited source theke OvaCare team likheche; doctor review ekhono baki. Guest demo apnar personal obostha analyse kore na. Shikkhamulok tottho, rognirnoy na. Hothat ba tibro lokkhon hole 999-e call korun.',
      none:'**Guest demo — mil thaka kono summary pawa jayni**',noneBody:'Guest demo shudhu OvaCare-er knowledge base theke uttor dey, ar ei proshner sathe jothesto mil thaka kono summary nei, tai kono uttor ba source dekhano hocche na. Je bishoy gulo ache: mashik o cycle length, beshi bleeding ba betha, PCOS o PMOS, hemoglobin o anaemia, thyroid, vitamin D, blood sugar, khabar o exercise, mood, pregnancy-r sotorko lokkhon ebong oshudh. Sign-in kora account-e live AI Guide use hoy. Hothat ba tibro lokkhon hole 999-e call korun.'},
 }[lang];
 const advisory=assessSafety(raw).advisory?'\n\n**'+advisoryNote(lang)+'**':'';
 if(!used.length)return {content:T.none+'\n\n'+T.noneBody+advisory,citations:[]};
 const body=used.map(h=>h.text+' ['+h.ref+']').join('\n\n');
 return {content:T.head+'\n\n'+T.intro+'\n\n'+body+advisory+'\n\n'+T.note,citations:used.map(h=>({ref:h.ref,id:h.id,title:h.source.title,url:h.source.url}))};
}

/* Guest demo is a separate in-memory workspace. It never initializes Supabase
   auth, reads actual accounts, or sends sample actions to the backend. */
// UI locale is a non-sensitive device preference. Medical values, names and saved data are never translated.
const uiDictionary=Object.freeze({"Overview":"সারসংক্ষেপ","Home":"হোম","Cycle & wellness":"মাসিক ও সুস্থতা","Cycle":"মাসিক","Medical reports":"মেডিকেল রিপোর্ট","Reports":"রিপোর্ট","Verified timeline":"নিশ্চিত রিপোর্টের ইতিহাস","Health Analytics":"স্বাস্থ্য বিশ্লেষণ","Health analytics":"স্বাস্থ্য বিশ্লেষণ","Supplement Safety":"সাপ্লিমেন্টের নিরাপত্তা","Supplement safety":"সাপ্লিমেন্টের নিরাপত্তা","Subscription":"সাবস্ক্রিপশন","AI Guide":"এআই সহায়তা","AI Health Guide":"এআই স্বাস্থ্য সহায়তা","Doctor Finder":"চিকিৎসক খুঁজুন","Doctor finder":"চিকিৎসক খুঁজুন","Visit Summary":"ভিজিট সারাংশ","Follow-up":"ফলো-আপ","Care plan":"যত্ন পরিকল্পনা","Health assessment":"স্বাস্থ্য মূল্যায়ন","Account":"অ্যাকাউন্ট","Track":"ট্র্যাকিং","Care":"যত্ন","More":"আরও","Close menu":"মেনু বন্ধ করুন","Close navigation":"নেভিগেশন বন্ধ করুন","Explore OvaCare":"OvaCare-এর সেবাগুলো","Demo · fictional data":"ডেমো · কাল্পনিক তথ্য","Exit":"বের হন","Exit demo":"ডেমো থেকে বের হন","Women’s health companion":"নারীর স্বাস্থ্যসঙ্গী","Care at every stage.":"প্রতিটি পর্যায়ে যত্ন।","Skip to content":"মূল অংশে যান","Main navigation":"প্রধান নেভিগেশন","Welcome, ":"স্বাগতম, ","Your health, one day at a time.":"প্রতিদিন নিজের স্বাস্থ্যের যত্ন নিন।","Your cycle":"আপনার মাসিক চক্র","Last period":"শেষ মাসিক","Next period (estimate)":"পরবর্তী মাসিক (আনুমানিক)","Cycle day":"চক্রের দিন","Daily check-in":"আজকের স্বাস্থ্য তথ্য","Today’s wellness":"আজকের সুস্থতা","Next care":"পরবর্তী যত্ন","Your health tools":"স্বাস্থ্যসেবা টুল","Scan a report":"রিপোর্ট স্ক্যান করুন","Medical records":"মেডিকেল রেকর্ড","Ask OvaCare":"OvaCare-কে জিজ্ঞাসা করুন","Health education":"স্বাস্থ্য শিক্ষা","Find a doctor":"চিকিৎসক খুঁজুন","By neighborhood":"এলাকা অনুযায়ী","PCOS screening":"PCOS মূল্যায়ন","Review symptoms":"উপসর্গ পর্যালোচনা","Doctor Visit Summary":"চিকিৎসকের জন্য স্বাস্থ্যসারাংশ","Bring your health history to your consultation":"চিকিৎসকের কাছে স্বাস্থ্য ইতিহাস নিয়ে যান","More health details":"আরও স্বাস্থ্য তথ্য","Educational support, not a diagnosis.":"শিক্ষামূলক সহায়তা, রোগনির্ণয় নয়।","Your body metrics":"শরীরের পরিমাপ","Height":"উচ্চতা","Weight":"ওজন","Update height & weight":"উচ্চতা ও ওজন পরিবর্তন করুন","Open cycle tracker":"মাসিক ট্র্যাকার খুলুন","Log symptoms & wellness":"উপসর্গ ও সুস্থতার তথ্য দিন","Update wellness log":"সুস্থতার তথ্য আপডেট করুন","Upcoming care":"আসন্ন যত্ন","Manage follow-ups":"ফলো-আপ পরিচালনা করুন","Open medical reports":"মেডিকেল রিপোর্ট খুলুন","View verified timeline":"নিশ্চিত রিপোর্টের ইতিহাস দেখুন","My health concerns":"আমার স্বাস্থ্য সমস্যা","Edit health profile":"স্বাস্থ্য প্রোফাইল সম্পাদনা করুন","Plan follow-up":"ফলো-আপ পরিকল্পনা","No pending care reminders found today.":"আজ কোনো বাকি রিমাইন্ডার পাওয়া যায়নি।","Some reminder records could not be loaded.":"কিছু রিমাইন্ডার লোড হয়নি।","Low":"খারাপ","Uneasy":"অস্বস্তি","Okay":"মোটামুটি","Good":"ভালো","Great":"খুব ভালো","How is your mood right now?":"এখন আপনার মন কেমন?","Today":"আজ","Jump to month":"মাস নির্বাচন করুন","Calendar logging mode":"ক্যালেন্ডারে তথ্য দেওয়ার ধরন","Changes save automatically.":"পরিবর্তন স্বয়ংক্রিয়ভাবে সেভ হয়।","Recorded cycle average":"নথিভুক্ত চক্রের গড়","Recorded bleeding average":"নথিভুক্ত রক্তপাতের গড় সময়","Tap a date, then choose flow, symptoms or mood. Each choice saves automatically.":"একটি তারিখ বেছে নিয়ে রক্তপাত, উপসর্গ বা মনের অবস্থা নির্বাচন করুন। প্রতিটি নির্বাচন স্বয়ংক্রিয়ভাবে সেভ হবে।","Wellness & notes":"সুস্থতা ও নোট","Sleep hours":"ঘুমের সময় (ঘণ্টা)","Water glasses":"পানি (গ্লাস)","Movement minutes":"শারীরিক কার্যকলাপ (মিনিট)","Weight (kg, optional)":"ওজন (কেজি, ঐচ্ছিক)","Notes":"নোট","Period history":"মাসিকের ইতিহাস","Confirm period dates":"মাসিকের তারিখ নিশ্চিত করুন","Period start":"মাসিক শুরুর তারিখ","Period end (optional)":"মাসিক শেষের তারিখ (ঐচ্ছিক)","Save period dates":"মাসিকের তারিখ সেভ করুন","Period dates saved.":"মাসিকের তারিখ সেভ হয়েছে।","When to seek care":"কখন চিকিৎসা নেবেন","Report scanner":"রিপোর্ট স্ক্যানার","Upload, check and understand your medical reports.":"আপনার মেডিকেল রিপোর্ট আপলোড, যাচাই ও বুঝুন।","YOUR MEDICAL RECORDS":"আপনার মেডিকেল রেকর্ড","MEDICAL REPORTS":"মেডিকেল রিপোর্ট","Scan a new report":"নতুন রিপোর্ট স্ক্যান করুন","Report title":"রিপোর্টের শিরোনাম","Report category":"রিপোর্টের ধরন","My report library":"আমার রিপোর্ট","Filter reports":"রিপোর্ট ফিল্টার","Open report":"রিপোর্ট খুলুন","Try a sample report":"নমুনা রিপোর্ট দেখুন","Open sample report":"নমুনা রিপোর্ট খুলুন","Upload & Analyze":"আপলোড ও বিশ্লেষণ","Upload for manual entry":"নিজে তথ্য লেখার জন্য আপলোড","Choose report or take a photo":"রিপোর্ট নির্বাচন করুন বা ছবি তুলুন","Scan":"স্ক্যান","Verify":"যাচাই","Understand":"বুঝুন","Original document":"মূল নথি","Retry original":"মূল নথি আবার খুলুন","Loading your private document…":"আপনার ব্যক্তিগত নথি লোড হচ্ছে…","Verified report results":"নিশ্চিত রিপোর্টের ফল","Understand your report":"রিপোর্ট বুঝুন","Explanation language":"ব্যাখ্যার ভাষা","Analyze report":"রিপোর্ট বিশ্লেষণ করুন","Next steps":"পরবর্তী পদক্ষেপ","See verified health timeline":"নিশ্চিত স্বাস্থ্য ইতিহাস দেখুন","Plan clinician follow-up":"চিকিৎসকের ফলো-আপ পরিকল্পনা","Your report analysis":"রিপোর্ট বিশ্লেষণ","Extracted results":"রিপোর্ট থেকে নেওয়া ফল","Compare original":"মূল রিপোর্টের সঙ্গে মিলিয়ে দেখুন","Test name":"পরীক্ষার নাম","Result":"ফল","Unit":"একক","Printed reference interval":"রিপোর্টে মুদ্রিত রেফারেন্স সীমা","Save correction":"সংশোধন সেভ ও পুনর্বিশ্লেষণ","Remove incorrect result":"ভুল ফল সরান","Confirm all & save to timeline":"সব নিশ্চিত করে ইতিহাসে সেভ করুন","Uncertain reading · check this value against the original.":"অনিশ্চিত পাঠ · মূল রিপোর্টের সঙ্গে মিলিয়ে দেখুন।","Educational explanation":"শিক্ষামূলক ব্যাখ্যা","What you can do":"আপনি কী করতে পারেন","No readable results yet. Try scanning again or add the printed values.":"এখনও পাঠযোগ্য ফল নেই। আবার স্ক্যান করুন অথবা মুদ্রিত মান লিখুন।","YOUR HEALTH COMPANION":"আপনার স্বাস্থ্যসঙ্গী","Data shared: none":"শেয়ার করা তথ্য: নেই","Personalize your answers":"উত্তর ব্যক্তিগতকরণ করুন","New conversation":"নতুন কথোপকথন","Send":"পাঠান","Language":"ভাষা","Chat history":"কথোপকথনের ইতিহাস","Your question":"আপনার প্রশ্ন","Tell me what you would like to understand today.":"আজ কী জানতে চান বলুন।","Explain my report":"আমার রিপোর্ট বুঝিয়ে দিন","Is my cycle regular?":"আমার মাসিক কি নিয়মিত?","PCOS diet":"PCOS-এর খাবার","Prepare for doctor":"চিকিৎসকের জন্য প্রস্তুতি","LOCAL CARE":"স্থানীয় স্বাস্থ্যসেবা","Find the right type of clinician in your preferred area.":"আপনার পছন্দের এলাকায় উপযুক্ত বিশেষজ্ঞ খুঁজুন।","Find a specialist near you":"এলাকায় বিশেষজ্ঞ খুঁজুন","Division":"বিভাগ","District":"জেলা","Area / upazila":"এলাকা / উপজেলা","Area / upazila name":"এলাকা / উপজেলার নাম","Health concern":"স্বাস্থ্য সমস্যা","Specialty":"বিশেষজ্ঞের ধরন","Doctor name":"চিকিৎসকের নাম","Doctor preference":"চিকিৎসকের পছন্দ","Choose division":"বিভাগ নির্বাচন করুন","Choose district":"জেলা নির্বাচন করুন","Whole district":"পুরো জেলা","Other area / upazila":"অন্য এলাকা / উপজেলা","Specialties for selected concern":"সমস্যা অনুযায়ী বিশেষজ্ঞ","Any / not specified":"যেকোনো / নির্দিষ্ট নয়","Female doctor — explicitly documented":"নারী চিকিৎসক (নথিভুক্ত তথ্য)","Prepare for your consultation":"চিকিৎসকের পরামর্শের জন্য প্রস্তুতি","Prepare visit note":"ভিজিট নোট তৈরি করুন","Prepare visit":"ভিজিটের প্রস্তুতি","Call chamber":"চেম্বারে কল করুন","Directions":"যাওয়ার পথ","Official listing":"অফিশিয়াল তালিকা","Show district-wide doctors":"পুরো জেলার চিকিৎসক দেখুন","Directory unavailable":"ডিরেক্টরি লোড হয়নি","Retry directory":"আবার চেষ্টা করুন","No exact neighborhood listing":"নির্দিষ্ট এলাকায় তালিকা নেই","Main concern (optional)":"প্রধান সমস্যা (ঐচ্ছিক)","Duration (optional)":"সমস্যার সময়কাল (ঐচ্ছিক)","Questions for your clinician":"চিকিৎসককে করার প্রশ্ন","Confirmed date and time (Bangladesh time)":"নিশ্চিত তারিখ ও সময় (বাংলাদেশ সময়)","Save appointment reminder":"অ্যাপয়েন্টমেন্ট রিমাইন্ডার সেভ করুন","View follow-up reminders":"ফলো-আপ রিমাইন্ডার দেখুন","After confirming your appointment":"অ্যাপয়েন্টমেন্ট নিশ্চিত করার পর","Your schedule":"আপনার সময়সূচি","Save follow-up":"ফলো-আপ সেভ করুন","Mark completed":"সম্পন্ন হিসেবে চিহ্নিত করুন","My care plan":"আমার যত্ন পরিকল্পনা","Daily care plan":"দৈনিক যত্ন পরিকল্পনা","Your health conditions":"আপনার স্বাস্থ্যগত অবস্থা","Care context":"যত্নের প্রেক্ষাপট","Save & generate my plan":"সেভ করে পরিকল্পনা তৈরি করুন","Medication reminders":"ওষুধের রিমাইন্ডার","Medication name":"ওষুধের নাম","Prescribed instructions":"চিকিৎসকের নির্দেশনা","Reminder time (Bangladesh)":"রিমাইন্ডারের সময় (বাংলাদেশ)","Start date":"শুরুর তারিখ","End date (optional)":"শেষের তারিখ (ঐচ্ছিক)","Add reminder":"রিমাইন্ডার যোগ করুন","Stop reminder":"রিমাইন্ডার বন্ধ করুন","Meal preferences & budget":"খাবারের পছন্দ ও বাজেট","Budget preference":"বাজেটের পছন্দ","Food allergy / special diet":"খাবারে অ্যালার্জি / বিশেষ খাদ্যাভ্যাস","Save meal preferences":"খাবারের পছন্দ সেভ করুন","Food preference":"খাবারের পছন্দ","Plan date":"পরিকল্পনার তারিখ","Your care priorities":"আপনার যত্নের অগ্রাধিকার","Your tailored guidance":"আপনার জন্য নির্দেশনা","When to seek urgent help":"কখন জরুরি সহায়তা নেবেন","Guidance sources":"নির্দেশনার উৎস","No medication reminders scheduled for this day.":"এই দিনের জন্য ওষুধের রিমাইন্ডার নেই।","YOUR HEALTH OVER TIME":"সময়ের সঙ্গে আপনার স্বাস্থ্য","Understand your own recorded patterns, without guessing missing data.":"অনুপস্থিত তথ্য অনুমান না করে নথিভুক্ত স্বাস্থ্য তথ্য বুঝুন।","Weekly mood insights":"সাপ্তাহিক মনের অবস্থার তথ্য","Log your mood":"মনের অবস্থা লিখুন","Log a weight measurement":"ওজন লিখুন","Open medication reminders":"ওষুধের রিমাইন্ডার খুলুন","Open daily care plan":"দৈনিক যত্ন পরিকল্পনা খুলুন","Open verified timeline":"নিশ্চিত তথ্যের ইতিহাস খুলুন","Safety checker":"নিরাপত্তা যাচাই","Check medicines & supplements":"ওষুধ ও সাপ্লিমেন্ট যাচাই করুন","Check selected ingredients":"নির্বাচিত উপাদান যাচাই করুন","Screening results":"মূল্যায়নের ফল","Find ingredient":"উপাদান খুঁজুন","Unlisted brand or product":"তালিকায় নেই এমন ব্র্যান্ড বা পণ্য","MEMBERSHIP":"সদস্যপদ","Your membership":"আপনার সদস্যপদ","Care that grows with you":"আপনার প্রয়োজন অনুযায়ী যত্ন","Explore OvaCare Plus":"OvaCare Plus দেখুন","View subscription":"সাবস্ক্রিপশন দেখুন","Manage subscription":"সাবস্ক্রিপশন পরিচালনা","See plans":"প্ল্যান দেখুন","Upgrade to Plus":"Plus-এ আপগ্রেড করুন","Monthly":"মাসিক","Yearly":"বার্ষিক","Compare plans":"প্ল্যান তুলনা করুন","Simulate payment":"ডেমো পেমেন্ট করুন","Demo payment method":"ডেমো পেমেন্ট পদ্ধতি","Simulated payment":"সিমুলেটেড পেমেন্ট","Review demo order":"ডেমো অর্ডার পর্যালোচনা","Demo payment successful":"ডেমো পেমেন্ট সফল","OvaCare Plus is active. No funds transferred.":"OvaCare Plus সক্রিয়। কোনো টাকা লেনদেন হয়নি।","View active subscription":"সক্রিয় সাবস্ক্রিপশন দেখুন","Cancel subscription":"সাবস্ক্রিপশন বাতিল করুন","Billing history":"পেমেন্টের ইতিহাস","Frequently asked questions":"সাধারণ প্রশ্ন","Personal health progress report":"ব্যক্তিগত স্বাস্থ্য অগ্রগতি রিপোর্ট","Download health summary":"স্বাস্থ্যসারাংশ ডাউনলোড করুন","Summary period":"সারাংশের সময়কাল","Generate progress report":"অগ্রগতি রিপোর্ট তৈরি করুন","VISIT PREPARATION":"ভিজিটের প্রস্তুতি","Choose what to include":"কোন তথ্য যুক্ত করবেন বেছে নিন","Symptom history period":"উপসর্গের ইতিহাসের সময়কাল","Last 30 days":"গত ৩০ দিন","Last 90 days":"গত ৯০ দিন","Generate visit summary":"ভিজিট সারাংশ তৈরি করুন","Print / Save as PDF":"প্রিন্ট / PDF হিসেবে সেভ","Share summary as text":"সারাংশ টেক্সট হিসেবে শেয়ার করুন","Create 24-hour share link":"২৪ ঘণ্টার শেয়ার লিংক তৈরি করুন","Revoke existing share link":"আগের শেয়ার লিংক বাতিল করুন","Copy share link":"শেয়ার লিংক কপি করুন","Share link":"লিংক শেয়ার করুন","Open free visit preparation":"বিনামূল্যের ভিজিট প্রস্তুতি খুলুন","I consent to include only the categories selected above in this summary.":"উপরে নির্বাচিত তথ্যগুলোই সারাংশে যুক্ত করার সম্মতি দিচ্ছি।","Bring the important details to your next consultation.":"পরবর্তী পরামর্শে গুরুত্বপূর্ণ স্বাস্থ্য তথ্য নিয়ে যান।","Privacy & data controls":"গোপনীয়তা ও তথ্য নিয়ন্ত্রণ","Account and privacy":"অ্যাকাউন্ট ও গোপনীয়তা","Preferred language":"পছন্দের ভাষা","Save preferences":"পছন্দ সেভ করুন","Export my records":"আমার রেকর্ড রপ্তানি করুন","Sign out":"সাইন আউট","Reset guest demo":"গেস্ট ডেমো রিসেট করুন","Revoke":"সম্মতি বাতিল করুন","Revoke all AI data-sharing permissions":"এআই-তে তথ্য শেয়ারের সব সম্মতি বাতিল করুন","What is shared with AI?":"এআই-এর সঙ্গে কী তথ্য শেয়ার হয়?","AI data-sharing history":"এআই-তে তথ্য শেয়ারের ইতিহাস","Delete my account":"আমার অ্যাকাউন্ট মুছুন","Permanently delete my account":"আমার অ্যাকাউন্ট স্থায়ীভাবে মুছুন","Type DELETE to confirm":"নিশ্চিত করতে DELETE লিখুন","Confirm current password":"বর্তমান পাসওয়ার্ড নিশ্চিত করুন","Phone & browser reminders":"ফোন ও ব্রাউজার রিমাইন্ডার","Daily wellness reminder":"দৈনিক সুস্থতার রিমাইন্ডার","Enable notifications":"নোটিফিকেশন চালু করুন","Send test notification":"টেস্ট নোটিফিকেশন পাঠান","Disable on this device":"এই ডিভাইসে বন্ধ করুন","Full name":"পূর্ণ নাম","Date of birth":"জন্মতারিখ","Phone number":"ফোন নম্বর","Gender":"লিঙ্গ","Height unit":"উচ্চতার একক","Height (cm)":"উচ্চতা (সেমি)","Feet":"ফুট","Inches":"ইঞ্চি","Weight (kg)":"ওজন (কেজি)","Health concerns (optional)":"স্বাস্থ্য সমস্যা (ঐচ্ছিক)","Email":"ইমেইল","Password":"পাসওয়ার্ড","Confirm password":"পাসওয়ার্ড নিশ্চিত করুন","Email address":"ইমেইল ঠিকানা","Re-enter password":"পাসওয়ার্ড আবার লিখুন","Sign in":"সাইন ইন","Register account":"অ্যাকাউন্ট নিবন্ধন","Create account":"অ্যাকাউন্ট তৈরি করুন","Back to sign in":"সাইন ইনে ফিরে যান","Sign in to OvaCare":"OvaCare-এ সাইন ইন করুন","Create your OvaCare account":"OvaCare অ্যাকাউন্ট তৈরি করুন","Recover your OvaCare account":"OvaCare অ্যাকাউন্ট পুনরুদ্ধার","Forgot password?":"পাসওয়ার্ড ভুলে গেছেন?","Send password reset email":"পাসওয়ার্ড রিসেট ইমেইল পাঠান","Resend confirmation email":"নিশ্চিতকরণ ইমেইল আবার পাঠান","Try Demo — no account needed":"ডেমো দেখুন — অ্যাকাউন্ট লাগবে না","Set a new password":"নতুন পাসওয়ার্ড দিন","New password":"নতুন পাসওয়ার্ড","Confirm new password":"নতুন পাসওয়ার্ড নিশ্চিত করুন","Save new password":"নতুন পাসওয়ার্ড সেভ করুন","Cancel":"বাতিল","Save":"সেভ করুন","View":"দেখুন","Try again":"আবার চেষ্টা করুন","Unable to load":"লোড করা যায়নি","Connection unavailable":"ইন্টারনেট সংযোগ নেই","Retry connection":"সংযোগ আবার চেষ্টা করুন","Your records are unchanged. Check your connection and try again.":"আপনার রেকর্ড অপরিবর্তিত আছে। সংযোগ পরীক্ষা করে আবার চেষ্টা করুন।","No records yet.":"এখনও কোনো রেকর্ড নেই।","Previous assessments":"আগের মূল্যায়ন","PCOS screening support":"PCOS মূল্যায়ন সহায়তা","Review my answers":"উত্তর পর্যালোচনা করুন","Save assessment":"মূল্যায়ন সেভ করুন","Preparing for a consultation?":"চিকিৎসকের পরামর্শের প্রস্তুতি নিচ্ছেন?","Prepare a visit":"ভিজিটের প্রস্তুতি","Title":"শিরোনাম","Type":"ধরন","Reminder":"রিমাইন্ডার","Response received.":"উত্তর পাওয়া গেছে।","Preferences saved.":"পছন্দ সেভ হয়েছে।","Health profile saved.":"স্বাস্থ্য প্রোফাইল সেভ হয়েছে।","Appointment reminder saved.":"অ্যাপয়েন্টমেন্ট রিমাইন্ডার সেভ হয়েছে।","Assessment saved.":"মূল্যায়ন সেভ হয়েছে।","Signed in.":"সাইন ইন হয়েছে।","Signed out.":"সাইন আউট হয়েছে।","Emergency symptoms? Call 999 or seek urgent care now; do not wait to complete this form.":"জরুরি উপসর্গ থাকলে এখনই ৯৯৯-এ কল করুন বা জরুরি চিকিৎসা নিন; ফর্ম পূরণের জন্য অপেক্ষা করবেন না।"});
let uiLanguage='en';try{if(localStorage.getItem('ovacare-ui-language')==='bn')uiLanguage='bn'}catch{}
const additionalBangla=Object.freeze({
 "Help & guide":"সহায়তা ও নির্দেশিকা",
 "Help & user guide":"সহায়তা ও ব্যবহার নির্দেশিকা",
 "Help":"সহায়তা",
 "Watch the 3-minute walkthrough, download the illustrated manual or replay the guided tour.":"৩ মিনিটের ভিডিও গাইড দেখুন, ছবিসহ ব্যবহার নির্দেশিকা ডাউনলোড করুন বা গাইডেড ট্যুর আবার দেখুন।",
 "Open Help Center":"সহায়তা কেন্দ্র খুলুন",
 "Restart guided tour":"গাইডেড ট্যুর আবার শুরু করুন",
 "Track every day":"প্রতিদিনের ট্র্যাকিং",
 "Understand your health":"নিজের স্বাস্থ্য বুঝুন",
 "Get care and stay well":"সেবা নিন ও সুস্থ থাকুন",
 "Cycle & check-ins":"মাসিক ও চেক-ইন",
 "Flow, mood and symptoms":"রক্তপাত, মেজাজ ও উপসর্গ",
 "Your trends":"আপনার প্রবণতা",
 "Analytics over time":"সময়ের সঙ্গে বিশ্লেষণ",
 "Upload and verify results":"ফল আপলোড ও যাচাই করুন",
 "Answers with sources":"উৎসসহ উত্তর",
 "Daily care plan":"দৈনিক যত্ন পরিকল্পনা",
 "Tasks, meals and reminders":"কাজ, খাবার ও রিমাইন্ডার",
 "Supplement check":"সাপ্লিমেন্ট যাচাই",
 "Known interaction cautions":"পরিচিত মিথস্ক্রিয়া-সতর্কতা",
 "Review symptoms":"উপসর্গ পর্যালোচনা",
 "By neighborhood":"এলাকা অনুযায়ী",
 "New to OvaCare?":"OvaCare-এ নতুন?",
 "Take the 1-minute tour or open the user guide any time.":"যেকোনো সময় এক মিনিটের ট্যুর নিন বা ব্যবহার নির্দেশিকা খুলুন।",
 "Take the tour":"ট্যুর নিন",
 "Lab timeline":"ল্যাব টাইমলাইন",
 "Confirmed results over time":"সময়ের সঙ্গে নিশ্চিত ফল",
 "How OvaCare works — video & user guide":"OvaCare কীভাবে কাজ করে — ভিডিও ও নির্দেশিকা",
 "Mood support":"মেজাজ ও সহায়তা",
 "Dizziness":"মাথা ঘোরা",
 "Sources retrieved for this question":"এই প্রশ্নের জন্য খুঁজে পাওয়া উৎস",
 "Safety-screened":"নিরাপত্তা যাচাই করা",
 "source":"উৎস",
 "sources":"উৎস",
 "Demo answer is prewritten":"ডেমো উত্তর আগে থেকে লেখা",
 "Guest demo · not live AI":"গেস্ট ডেমো · লাইভ এআই নয়",
 "Everything in Free":"Free-এর সবকিছু",
 "Detailed AI report interpretation":"বিস্তারিত এআই রিপোর্ট ব্যাখ্যা",
 "Personalized AI meals":"ব্যক্তিগত এআই খাবার পরিকল্পনা",
 "90-day analytics and lab comparison":"৯০ দিনের বিশ্লেষণ ও ল্যাব তুলনা",
 "Downloadable progress and doctor visit summaries":"ডাউনলোডযোগ্য অগ্রগতি ও চিকিৎসকের জন্য স্বাস্থ্যসারাংশ",
 "Basic PCOS symptom screening":"প্রাথমিক PCOS উপসর্গ স্ক্রিনিং",
 "PCOS · PMOS evidence profile":"PCOS · PMOS এভিডেন্স প্রোফাইল",
 "Cycle, mood and symptom tracking":"মাসিক, মেজাজ ও উপসর্গ ট্র্যাকিং",
 "Area-based doctor finder":"এলাকাভিত্তিক চিকিৎসক খোঁজা",
 "Basic report and wellness guidance":"প্রাথমিক রিপোর্ট ও সুস্থতা নির্দেশনা",
 "Safety alerts and access to personal records":"নিরাপত্তা সতর্কতা ও ব্যক্তিগত রেকর্ডে প্রবেশাধিকার",
 "Is my cycle regular?":"আমার মাসিক কি নিয়মিত?",
 "What do my latest lab results mean?":"আমার সর্বশেষ ল্যাব ফলের মানে কী?",
 "Affordable PCOS-friendly Bangladeshi meals":"সাশ্রয়ী PCOS-উপযোগী বাংলাদেশি খাবার",
 "Prepare questions for my doctor":"চিকিৎসকের জন্য প্রশ্ন তৈরি করুন",
 "What would you like to understand today?":"আজ কী বুঝতে চান?",
 "Answers are grounded in reviewed sources and every message is safety-screened first. Educational support, not a diagnosis.":"উত্তরগুলো যাচাই করা উৎসের ওপর ভিত্তি করে, আর প্রতিটি বার্তা আগে নিরাপত্তা যাচাই হয়। শিক্ষামূলক সহায়তা, রোগনির্ণয় নয়।",
 "Emergency? Severe pain, very heavy bleeding or fainting — call 999 or go to an emergency department now. Do not wait for a chat reply.":"জরুরি অবস্থা? তীব্র ব্যথা, অতিরিক্ত রক্তপাত বা অজ্ঞান হলে এখনই ৯৯৯-এ কল করুন বা জরুরি বিভাগে যান। চ্যাটের উত্তরের জন্য অপেক্ষা করবেন না।",
 "Women’s health companion · Bangladesh":"নারীর স্বাস্থ্যসঙ্গী · বাংলাদেশ",
 "Understand your cycle, your reports and your next step.":"আপনার মাসিক, রিপোর্ট আর পরবর্তী করণীয় বুঝুন।",
 "Built for women in Bangladesh, in বাংলা and English. Educational support, not a diagnosis.":"বাংলাদেশের নারীদের জন্য, বাংলা ও ইংরেজিতে। শিক্ষামূলক সহায়তা, রোগনির্ণয় নয়।",
 "Evidence profile":"এভিডেন্স প্রোফাইল",
 "Your cycles and confirmed lab results compared with the 2023 international PCOS guideline. Every observation shows its source.":"আপনার মাসিক ও নিশ্চিত ল্যাব ফল ২০২৩ সালের আন্তর্জাতিক PCOS নির্দেশিকার সঙ্গে তুলনা। প্রতিটি পর্যবেক্ষণে উৎস দেখানো হয়।",
 "Verify-first reports":"আগে যাচাই, তারপর রিপোর্ট",
 "AI reads your lab report. Nothing becomes part of your record until you confirm each value.":"AI আপনার ল্যাব রিপোর্ট পড়ে। প্রতিটি মান আপনি নিশ্চিত না করা পর্যন্ত কিছুই রেকর্ডে যোগ হয় না।",
 "Safety first — always free":"নিরাপত্তা আগে — সবসময় বিনামূল্যে",
 "Emergency and crisis messages in বাংলা, English or Banglish are routed to 999 immediately.":"বাংলা, ইংরেজি বা বাংলিশে জরুরি বা সংকটের বার্তা পেলে সঙ্গে সঙ্গে ৯৯৯-এর নির্দেশনা দেওয়া হয়।",
 "Doctor-ready in one page":"এক পাতায় চিকিৎসকের জন্য প্রস্তুত",
 "A visit summary with your questions, shared by an expiring QR link.":"আপনার প্রশ্নসহ ভিজিট সারাংশ, মেয়াদি QR লিংকে শেয়ার।",
 "Let your clinician scan this code. It opens the same private link and stops working when the link expires or you revoke it.":"চিকিৎসককে কোডটি স্ক্যান করতে দিন। এটি একই ব্যক্তিগত লিংক খোলে এবং মেয়াদ শেষ হলে বা আপনি বাতিল করলে আর কাজ করে না।",
 "QR code unavailable. Share the link instead.":"QR কোড পাওয়া যায়নি। লিংক শেয়ার করুন।",
 'Scan complete. Review the extracted results.':'স্ক্যান শেষ হয়েছে। বের করা ফলাফলগুলো যাচাই করুন।',
 'This sign-in link could not be opened. Request a new link on this device.':'সাইন-ইন লিংকটি খোলা যায়নি। এই ডিভাইসে নতুন লিংক চেয়ে নিন।',
 'Create 24-hour share link':'২৪ ঘণ্টার শেয়ার লিংক তৈরি করুন',
 'Copy share link':'শেয়ার লিংক কপি করুন',
 'Share link':'লিংক শেয়ার করুন',
 'Generate visit summary':'চিকিৎসকের জন্য সারসংক্ষেপ তৈরি করুন',
 'Select records and generate your summary.':'রেকর্ড বেছে নিয়ে সারসংক্ষেপ তৈরি করুন।',
 'Preparing your selected records…':'নির্বাচিত রেকর্ডগুলো প্রস্তুত করা হচ্ছে…',
 'Share only with your clinician. The preview deployment may require access permission.':'শুধু আপনার চিকিৎসকের সঙ্গে শেয়ার করুন। প্রিভিউ দেখতে অ্যাক্সেসের অনুমতি লাগতে পারে।',
 'Anyone with this link can view the selected health information until it expires or you revoke it. Create the link? This replaces any previous link.':'মেয়াদ শেষ হওয়া বা আপনি বাতিল করা পর্যন্ত লিংকটি যার কাছে থাকবে, তিনি নির্বাচিত স্বাস্থ্যতথ্য দেখতে পারবেন। লিংক তৈরি করবেন? আগের লিংকটি বাতিল হবে।',
 'Select at least one category and confirm consent.':'অন্তত একটি বিভাগ বেছে নিয়ে সম্মতি নিশ্চিত করুন।',
 'Review the summary before sharing. The PDF is generated on this device.':'শেয়ার করার আগে সারসংক্ষেপটি দেখে নিন। পিডিএফ এই ডিভাইসেই তৈরি হয়।',
 'Link copied. Share it privately.':'লিংক কপি হয়েছে। ব্যক্তিগতভাবে শেয়ার করুন।',
 'Revoke share link':'শেয়ার লিংক বাতিল করুন',
 'Close OvaCare?':'OvaCare বন্ধ করবেন?',
 'Could not open the external page.':'বাইরের ওয়েব পেজটি খোলা যায়নি।',
 'Connection unavailable':'সংযোগ পাওয়া যাচ্ছে না',
 'Retry connection':'সংযোগের জন্য আবার চেষ্টা করুন',
 'Link active until':'লিংকটি সক্রিয় থাকবে',

 'Review my answers':'উত্তর পর্যালোচনা করুন',
 'Save assessment':'মূল্যায়ন সেভ করুন',
 'No saved assessments yet.':'এখনও কোনো মূল্যায়ন সেভ করা হয়নি।',
 'Confirm results to unlock explanation':'ব্যাখ্যা দেখতে ফলাফল নিশ্চিত করুন',
 'Confirm all & save to timeline':'সব ফল যাচাই করে টাইমলাইনে সেভ করুন',
 'Compare each reading with the original, then confirm the results to unlock the explanation.':'প্রতিটি মান মূল রিপোর্টের সঙ্গে মিলিয়ে দেখুন। ব্যাখ্যা দেখতে ফলাফল নিশ্চিত করুন।',
 'Check the results and dates against the original. Correct or remove uncertain entries before confirming.':'ফলাফল ও তারিখ মূল রিপোর্টের সঙ্গে মেলান। নিশ্চিত করার আগে অনিশ্চিত মান সংশোধন করুন অথবা সরান।',
 'Collection date (if printed)':'নমুনা সংগ্রহের তারিখ (ছাপা থাকলে)',
 'Report date (if printed)':'রিপোর্টের তারিখ (ছাপা থাকলে)',
 'Edit incorrect result':'ভুল ফল সংশোধন করুন',
 'Save correction':'সংশোধন সেভ করুন',
 'Remove incorrect result':'ভুল ফল সরান',
 'Save result':'ফল সেভ করুন',
 'Scan document':'নথি স্ক্যান করুন',
 'Upload & Scan':'আপলোড ও স্ক্যান করুন',
 'Re-scan document':'নথি আবার স্ক্যান করুন',
 'Share PDF':'পিডিএফ শেয়ার করুন',
 'Share this reviewed PDF? The selected app may retain a copy.':'যাচাই করা পিডিএফটি শেয়ার করবেন? নির্বাচিত অ্যাপ একটি কপি রেখে দিতে পারে।',
 'Enable or update phone reminders':'ফোনের রিমাইন্ডার চালু বা হালনাগাদ করুন',
 'On-device reminders enabled.':'এই ফোনে রিমাইন্ডার চালু আছে।',
 'On-device reminders disabled.':'এই ফোনে রিমাইন্ডার বন্ধ আছে।',
 'Optional reminders use Bangladesh time. Lock-screen messages show no medication names, appointments, or results. Keep your usual care schedule.':'ঐচ্ছিক রিমাইন্ডার বাংলাদেশের সময় অনুসরণ করে। লক স্ক্রিনে ওষুধের নাম, সাক্ষাতের বিবরণ বা ফলাফল দেখানো হয় না। স্বাভাবিক পরিচর্যার সময়সূচি বজায় রাখুন।',
 'Check your phone notification centre.':'ফোনের নোটিফিকেশন সেন্টার দেখুন।',
 'Date and time (Bangladesh)':'তারিখ ও সময় (বাংলাদেশ)',
 'Loading your workspace':'আপনার তথ্য লোড হচ্ছে',
 'Feature':'সুবিধা',
 'Incorrect result removed.':'ভুল ফল সরানো হয়েছে।',
 'Correction saved.':'সংশোধন সেভ হয়েছে।',
 'Check report dates.':'রিপোর্টের তারিখগুলো যাচাই করুন।',
 'Assessment saved.':'মূল্যায়ন সেভ হয়েছে।',
 'Follow-up saved.':'ফলো-আপ সেভ হয়েছে।',
 'Current plan':'বর্তমান প্ল্যান',
 'Include my notes in the local PDF':'লোকাল পিডিএফে আমার নোট অন্তর্ভুক্ত করুন',
 'Patient notes':'রোগীর নোট',
 'Your optional notes':'আপনার ঐচ্ছিক নোট',
 'Notes are included in the local PDF only.':'নোট শুধু লোকাল পিডিএফে থাকবে।',
 'Review before exporting. In the print dialog, choose Save as PDF.':'এক্সপোর্টের আগে দেখে নিন। প্রিন্ট উইন্ডো থেকে পিডিএফ হিসেবে সেভ করুন।',
});
const newBangla=Object.freeze({"Try Care in the fictional demo":"কাল্পনিক ডেমোতে Care দেখুন","Proposed plan · guest demo only. Real booking and payments are not live.":"প্রস্তাবিত প্ল্যান · শুধু কাল্পনিক ডেমো। বাস্তব বুকিং ও পেমেন্ট চালু নয়।","Open fictional consultation demo":"কাল্পনিক পরামর্শ ডেমো খুলুন","Consultation preview":"চিকিৎসক পরামর্শের ডেমো","Real doctor booking is not active yet. Try the fictional demo without sharing health records or making a payment.":"বাস্তব চিকিৎসক বুকিং এখনো চালু নয়। স্বাস্থ্যতথ্য না দিয়ে বা টাকা পরিশোধ না করে কাল্পনিক ডেমো দেখুন।","Actionable reference explanations and next steps":"রিপোর্টের অর্থ ও করণীয়","Basic AI report explanation (up to 3/day)":"মৌলিক AI রিপোর্ট ব্যাখ্যা (দিনে সর্বোচ্চ ৩টি)","Log & calendar": "লগ ও ক্যালেন্ডার", "History": "ইতিহাস", "Insights": "বিশ্লেষণ", "Log period": "মাসিক লগ করুন", "Log symptoms & mood": "উপসর্গ ও মন লগ করুন", "Period ended today": "আজ মাসিক শেষ হয়েছে", "Your cycles vary": "আপনার চক্র অনিয়মিত", "Irregular pattern": "অনিয়মিত ধরন", "Fairly regular": "মোটামুটি নিয়মিত", "Not enough history to estimate": "অনুমানের জন্য যথেষ্ট তথ্য নেই", "Log your period to start": "শুরু করতে মাসিক লগ করুন", "Add a missed period": "বাদ পড়া মাসিক যোগ করুন", "Log a period": "মাসিক লগ করুন", "Edit period": "মাসিক সম্পাদনা", "Save period": "মাসিক সেভ করুন", "Save changes": "পরিবর্তন সেভ করুন", "Edit": "সম্পাদনা", "Delete": "মুছুন", "Confirm dates": "তারিখ নিশ্চিত করুন", "Your pattern": "আপনার ধরন", "Cycle lengths": "চক্রের দৈর্ঘ্য", "About the estimate": "অনুমান সম্পর্কে", "Shortest · longest": "সবচেয়ে ছোট · বড়", "Periods recorded": "নথিভুক্ত মাসিক", "Quick logging & jump to month": "দ্রুত লগ ও মাস নির্বাচন", "Next period": "পরবর্তী মাসিক", "Not enough history": "যথেষ্ট তথ্য নেই", "Later than usual": "স্বাভাবিকের চেয়ে দেরি", "OvaCare only uses dates you have recorded. It does not predict ovulation or fertile days and must not be used for contraception.": "OvaCare শুধু আপনার লেখা তারিখ ব্যবহার করে। এটি ডিম্বস্ফোটন বা উর্বর দিন অনুমান করে না এবং জন্মনিয়ন্ত্রণের জন্য ব্যবহার করা যাবে না।", "Shaded band: the common 21–35 day range. Bars outside it are highlighted.": "ছায়াযুক্ত অংশ: সাধারণ ২১–৩৫ দিনের সীমা। এর বাইরের চক্র আলাদা রঙে দেখানো হয়েছে।", "Medicine or supplement name": "ওষুধ বা সাপ্লিমেন্টের নাম", "Add to my list": "তালিকায় যোগ করুন", "Your list": "আপনার তালিকা", "Remove": "সরান", "Product identified": "পণ্য শনাক্ত হয়েছে", "Generic name": "জেনেরিক নাম", "Not identified · not assessed": "শনাক্ত হয়নি · যাচাই করা হয়নি", "We could not identify this medicine.": "এই ওষুধটি শনাক্ত করা যায়নি।", "Which one do you mean?": "কোনটি বোঝাচ্ছেন?", "Did you mean…? Check the pack before choosing.": "আপনি কি এটি বোঝাচ্ছেন? বেছে নেওয়ার আগে প্যাকেট দেখে নিন।", "Add as unidentified item": "অশনাক্ত আইটেম হিসেবে যোগ করুন", "SCREENING RESULT": "যাচাইয়ের ফল", "Potential interaction detected": "সম্ভাব্য পারস্পরিক ক্রিয়া পাওয়া গেছে", "Precaution required": "সতর্কতা প্রয়োজন", "Insufficient information": "তথ্য যথেষ্ট নয়", "Professional review recommended": "চিকিৎসক বা ফার্মাসিস্টের পর্যালোচনা প্রয়োজন", "No known interaction found in checked sources": "যাচাইকৃত উৎসে কোনো জানা পারস্পরিক ক্রিয়া পাওয়া যায়নি", "Add a medicine": "ওষুধ যোগ করুন", "What to do": "কী করবেন", "About these medicines": "এই ওষুধগুলো সম্পর্কে", "Pregnant or trying to conceive": "গর্ভবতী বা গর্ভধারণের চেষ্টা করছেন", "Kidney problems": "কিডনির সমস্যা", "Liver problems": "লিভারের সমস্যা", "Anything that applies to you? (optional, stays on this device)": "আপনার ক্ষেত্রে প্রযোজ্য কিছু? (ঐচ্ছিক, শুধু এই ডিভাইসে থাকে)", "Potential interaction": "সম্ভাব্য পারস্পরিক ক্রিয়া", "Precaution": "সতর্কতা", "Take a photo": "ছবি তুলুন", "Photo check passed": "ছবি পরীক্ষায় উত্তীর্ণ", "This photo may be hard to read": "এই ছবি পড়া কঠিন হতে পারে", "Retake or choose another": "আবার তুলুন বা অন্যটি বেছে নিন", "You have uploaded this exact file before": "এই একই ফাইল আগে আপলোড করেছেন", "Open existing report": "আগের রিপোর্ট খুলুন", "Compared after you confirm": "নিশ্চিত করার পর তুলনা করা হবে", "Quick actions": "দ্রুত কাজ", "Scan a report": "রিপোর্ট স্ক্যান করুন", "Talk to a doctor": "চিকিৎসকের সঙ্গে কথা বলুন", "Book a consultation": "পরামর্শ বুক করুন", "Start, end or a missed one": "শুরু, শেষ বা বাদ পড়া", "Photo or PDF": "ছবি বা PDF", "Medicine check": "ওষুধ যাচাই", "Identify & screen interactions": "শনাক্ত ও পারস্পরিক ক্রিয়া যাচাই", "Consultations": "চিকিৎসকের পরামর্শ", "DOCTOR CONSULTATIONS": "চিকিৎসকের পরামর্শ", "Book": "বুক করুন", "My appointments": "আমার অ্যাপয়েন্টমেন্ট", "Demo providers": "ডেমো চিকিৎসক", "Choose a time": "সময় বেছে নিন", "Selected": "নির্বাচিত", "Review & confirm": "দেখে নিশ্চিত করুন", "Confirm booking": "বুকিং নিশ্চিত করুন", "Consultation type": "পরামর্শের ধরন", "What would you like to discuss?": "কী নিয়ে কথা বলতে চান?", "Payment": "পেমেন্ট", "Upcoming": "আসন্ন", "Reschedule": "সময় পরিবর্তন", "Move appointment": "অ্যাপয়েন্টমেন্ট সরান", "New time": "নতুন সময়", "My private notes": "আমার ব্যক্তিগত নোট", "Save notes": "নোট সেভ করুন", "Plan a follow-up": "ফলো-আপ পরিকল্পনা করুন", "Visit summary": "ভিজিট সারাংশ", "No consultations yet": "এখনও কোনো পরামর্শ নেই", "See OvaCare Care": "OvaCare Care দেখুন", "Video call": "ভিডিও কল", "Audio call": "অডিও কল", "All": "সব", "Gynecology": "স্ত্রীরোগ", "Endocrinology": "এন্ডোক্রাইনোলজি", "General medicine": "সাধারণ চিকিৎসা", "Nutrition & diet": "পুষ্টি ও খাদ্য", "Share confirmed reports with the doctor (optional)": "চিকিৎসকের সঙ্গে নিশ্চিত রিপোর্ট শেয়ার করুন (ঐচ্ছিক)", "1 included consultation available": "১টি অন্তর্ভুক্ত পরামর্শ বাকি আছে", "Consultations unavailable": "পরামর্শ সেবা পাওয়া যাচ্ছে না", "Choose Care": "Care বেছে নিন", "Upgrade to Care": "Care-এ আপগ্রেড করুন", "Book my included consultation": "আমার অন্তর্ভুক্ত পরামর্শ বুক করুন", "Includes a doctor": "চিকিৎসক অন্তর্ভুক্ত", "With consultations": "পরামর্শসহ", "Book a consultation ": "পরামর্শ বুক করুন", "Care": "Care", "Free": "ফ্রি", "Plus": "Plus", "Feature": "সুবিধা", "Book a video or audio consultation, share only what you choose, and keep notes in one place.": "ভিডিও বা অডিও পরামর্শ বুক করুন, শুধু আপনার বেছে নেওয়া তথ্য শেয়ার করুন এবং নোট এক জায়গায় রাখুন।", "The doctors listed here are fictional profiles for demonstration. Bookings are simulated and no real consultation takes place. A real clinician verification and booking service is planned but not active.": "এখানে দেখানো চিকিৎসকেরা প্রদর্শনের জন্য কাল্পনিক প্রোফাইল। বুকিং সিমুলেটেড, কোনো আসল পরামর্শ হয় না। আসল চিকিৎসকের ক্ষেত্রে যাচাইকৃত BMDC নিবন্ধন দেখানো হবে।", "Bangladesh time · 20-minute consultation": "বাংলাদেশ সময় · ২০ মিনিটের পরামর্শ", "Type each medicine, vitamin or herbal product — brand or generic. Nothing you type is sent to an AI provider.": "প্রতিটি ওষুধ, ভিটামিন বা ভেষজ পণ্যের নাম লিখুন — ব্র্যান্ড বা জেনেরিক। আপনার লেখা কোনো এআই সেবায় পাঠানো হয় না।", "Identify what you take and screen for known interaction cautions.": "আপনি কী খান তা শনাক্ত করুন এবং জানা পারস্পরিক ক্রিয়ার সতর্কতা যাচাই করুন।", "Type the name printed on the strip, box or bottle.": "স্ট্রিপ, বাক্স বা বোতলে ছাপা নামটি লিখুন।", "That does not look like a medicine name. Check the spelling on the pack.": "এটি ওষুধের নাম মনে হচ্ছে না। প্যাকেটের বানান দেখে নিন।", "Nothing added yet. Add every medicine, vitamin and herbal product you take.": "এখনও কিছু যোগ করা হয়নি। আপনি যত ওষুধ, ভিটামিন ও ভেষজ পণ্য খান সব যোগ করুন।", "Ask a pharmacist to check this product’s ingredients.": "এই পণ্যের উপাদান ফার্মাসিস্টকে দিয়ে যাচাই করান।", "Type the name on the strip or bottle — brand or generic.": "স্ট্রিপ বা বোতলের নাম লিখুন — ব্র্যান্ড বা জেনেরিক।", "Add every other medicine or supplement you take to check for interactions.": "পারস্পরিক ক্রিয়া যাচাই করতে আপনার অন্য সব ওষুধ বা সাপ্লিমেন্ট যোগ করুন।", "OvaCare checks a limited set of interaction rules. This is not a safety clearance — a pharmacist can do a full check.": "OvaCare সীমিত কিছু নিয়ম যাচাই করে। এটি নিরাপদ বলে ছাড়পত্র নয় — পূর্ণ যাচাইয়ের জন্য ফার্মাসিস্টের কাছে যান।", "Nothing here means stop. Read each precaution and ask a pharmacist about timing or monitoring.": "এর মানে ওষুধ বন্ধ করা নয়। প্রতিটি সতর্কতা পড়ুন এবং সময় বা পর্যবেক্ষণ নিয়ে ফার্মাসিস্টকে জিজ্ঞেস করুন।", "At least one item could not be identified, so it was not checked. The result is incomplete.": "অন্তত একটি আইটেম শনাক্ত হয়নি, তাই যাচাই করা হয়নি। ফলাফল অসম্পূর্ণ।", "Something in your selection needs a doctor or pharmacist to look at it.": "আপনার নির্বাচনের কিছু বিষয় চিকিৎসক বা ফার্মাসিস্টের দেখা দরকার।", "Ask a pharmacist or your prescriber before taking these together. Do not stop a prescribed medicine on your own.": "একসঙ্গে খাওয়ার আগে ফার্মাসিস্ট বা চিকিৎসককে জিজ্ঞেস করুন। নিজে থেকে নির্ধারিত ওষুধ বন্ধ করবেন না।", "For severe bleeding, trouble breathing, fainting or suspected overdose, call 999 or go to emergency care now. Do not start, stop or change a prescribed medicine based on this tool.": "অতিরিক্ত রক্তপাত, শ্বাসকষ্ট, অজ্ঞান হওয়া বা অতিরিক্ত ওষুধ খাওয়ার সন্দেহ হলে এখনই ৯৯৯-এ কল করুন বা জরুরি বিভাগে যান। এই টুলের ভিত্তিতে নির্ধারিত ওষুধ শুরু, বন্ধ বা পরিবর্তন করবেন না।", "Log your flow each day, and tap “Period ended” on the last day.": "প্রতিদিন রক্তপাত লগ করুন এবং শেষ দিনে “মাসিক শেষ” চাপুন।", "Emergency? Call 999": "জরুরি? ৯৯৯-এ কল করুন"});
const tr=label=>uiLanguage==='bn'&&typeof label==='string'?
  (Object.hasOwn(newBangla,label)?newBangla[label]:Object.hasOwn(additionalBangla,label)?additionalBangla[label]:Object.hasOwn(uiDictionary,label)?uiDictionary[label]:label):label;
const displayLocale=()=>uiLanguage==='bn'?'bn-BD':'en-GB';

document.documentElement.lang=uiLanguage;
const nativeBridge=null; // replaced by mobile/build-web.mjs
const nativeMode=!!nativeBridge?.isNative();
const mobileWebURL='https://ovacare-ai-bd-git-live-integration-suraiyajannatmim.vercel.app/live.html';
const nativeHistory=[];
let nativeReturning=false;
const sharedVisitMode=location.hash.startsWith('#visit-share=');
const demoMode=!sharedVisitMode&&new URLSearchParams(location.search).get('demo')==='1';
const walkthroughMode=demoMode&&new URLSearchParams(location.search).get('walkthrough')==='1';
const walkthroughQuestion='What should I discuss with my doctor about my irregular periods?';
function demoLabComparisons(rows,from,to){
 const groups=new Map();
 for(const o of rows){if(o.kind==='finding'||!o.collection_date||o.collection_date<from||o.collection_date>to||!o.unit||o.value_numeric==null||!Number.isFinite(Number(o.value_numeric)))continue;const k=(o.test_code||String(o.test_name).toLowerCase())+'|'+o.unit;if(!groups.has(k))groups.set(k,[]);groups.get(k).push(o)}
 return [...groups.values()].map(g=>[...new Map(g.sort((a,b)=>a.collection_date.localeCompare(b.collection_date)).map(o=>[o.collection_date,o])).values()]).filter(g=>g.length>1).map(g=>{const a=g[0],b=g.at(-1);return {test:b.test_name,first:a.value_text,last:b.value_text,unit:b.unit,first_date:a.collection_date,last_date:b.collection_date,change:Number((Number(b.value_numeric)-Number(a.value_numeric)).toFixed(3)),status:b.range_status}});
}
function createDemoWorkspace(){
 const uid='ovacare-local-demo',now=new Date().toISOString(),today=new Date(Date.now()+21600000).toISOString().slice(0,10);
 const day=offset=>new Date(Date.parse(today)+offset*86400000).toISOString().slice(0,10);
 const sampleName=walkthroughMode?'Sara':'Demo user';const sampleUser={id:uid,email:'demo@example.test',user_metadata:{display_name:sampleName}};
 const copy=x=>JSON.parse(JSON.stringify(x)),row=(id,fields)=>({id,user_id:uid,created_at:now,updated_at:now,...fields});
 const profile={id:uid,display_name:sampleName,date_of_birth:walkthroughMode?(Number(today.slice(0,4))-23)+'-01-01':'2001-06-15',gender_identity:'female',contact_phone:'+8801000000000',height_cm:160,weight_kg:63.5,health_concerns:['PCOS','Irregular cycle'],care_condition_codes:['pcos'],care_confirmed_codes:[],care_context:'none',care_food_style:'mixed',meal_budget:'moderate',meal_avoid:[],meal_allergy_status:'none',onboarding_completed_at:now};
 const data={profiles:[profile],user_preferences:[row('preferences',{language:'en',notify_browser:false,notify_daily_tasks:false})],daily_logs:[],cycle_periods:[],care_tasks:[row('followup',{title:'Sample gynecology follow-up',kind:'appointment',due_at:new Date(Date.now()+3*86400000).toISOString(),remind_before_minutes:1440,status:'planned'})],reports:[],report_versions:[],extracted_values:[],observations:[],verifications:[],care_daily_checks:[row('done1',{log_date:today,task_code:'breakfast',completed:true})],medication_reminders:[],medication_checkins:[],ai_conversations:[],ai_messages:[],personal_meal_plans:[],assessments:[]};
 // Fictional PCOS-like pattern for the demo: long, variable cycles with one >90-day gap.
 for(const start of [-330,-279,-226,-128,-77,-12])data.cycle_periods.push(row('period'+start,{start_date:day(start),end_date:day(start+4)}));
 for(let i=-89;i<=0;i++)if(i%2===0||i===0)data.daily_logs.push(row('log'+i,{log_date:day(i),mood:['good','okay','great','uneasy'][Math.abs(i/2)%4],sleep_hours:6.5+Math.abs(i%5)*.5,water_glasses:5+Math.abs(i%4),activity_minutes:10+Math.abs(i%5)*5,weight_kg:i%6===0?Number((63.5+Math.abs(i)*.035).toFixed(1)):null,symptoms:i%6===0?['Fatigue']:i%4===0?['Acne','Unwanted hair growth']:[],flow:(i>=-12&&i<=-8)||(i>=-77&&i<=-73)?'medium':null,mood_context:[],mood_action_done:false}));
 // Synthetic records, with fixed printed source values and date-relative history.
 for(let i=-84;i<0;i+=2){data.care_daily_checks.push(row('breakfast'+i,{log_date:day(i),task_code:'breakfast',completed:true}));if(i%4===0)data.care_daily_checks.push(row('lunch'+i,{log_date:day(i),task_code:'lunch',completed:true}));}
 const reportDefs=[['cbc-old','Synthetic CBC · earlier',-65,'verified','11.2'],['cbc-new','Synthetic CBC · recent',-8,'verified','12.1'],['cbc-scan','Sample CBC to review',-1,'needs_review','12.1'],['hormones-old','Synthetic hormone & glucose panel · earlier',-54,'verified',null],['hormones-new','Sample hormone & glucose panel to review',-3,'needs_review',null]];
 const sampleValues=def=>def[0].startsWith('hormones')?[
  ['Total testosterone','testosterone_total',def[0]==='hormones-old'?'78':'68','ng/dL','15 - 70',15,70],
  ['TSH','tsh',def[0]==='hormones-old'?'4.8':'4.6','mIU/L','0.4 - 4.0',0.4,4],
  ['HbA1c','hba1c',def[0]==='hormones-old'?'5.9':'5.8','%','4.0 - 5.6',4,5.6]
 ]:[['Hemoglobin','hb',def[4],'g/dL','12.0 - 15.5',12,15.5],['White blood cells','wbc','6.8','10^9/L','4.0 - 11.0',4,11],['Platelets','plt','250','10^9/L','150 - 450',150,450]];
 for(const [id,title,offset,state,hb] of reportDefs){
   const vid=id+'-v',ver=id+'-verified',date=day(offset);
   data.reports.push(row(id,{title,category:id.startsWith('hormones')?'hormonal':'cbc',status:state,current_version_id:vid,collection_date:date,report_date:date,created_at:date+'T10:00:00Z'}));
   data.report_versions.push(row(vid,{report_id:id,mime_type:'image/png',storage_path:id+'.png'}));
   const values=sampleValues(reportDefs.find(d=>d[0]===id));
   if(state==='verified')data.verifications.push(row(ver,{report_version_id:vid,verified_at:date+'T10:00:00Z',invalidated_at:null}));
   values.forEach(([name,code,value,unit,ref,low,high],i)=>{
     const v=row(vid+'-'+i,{report_version_id:vid,test_name:name,test_code:code,kind:'lab',value_text:value,value_numeric:Number(value),unit,ref_text:ref,ref_low:low,ref_high:high,sort_order:i,user_status:state==='verified'?'confirmed':'pending',uncertain:false,evidence_found:true,source_page:1});
     data.extracted_values.push(v);if(state==='verified')data.observations.push({...v,id:v.id+'-observation',report_id:id,verification_id:ver,collection_date:date,range_status:+value<low?'below':+value>high?'above':'within'});
   });
 }
 // A fictional written radiology report (no real patient or original image).
 const writtenText='Mild soft tissue swelling is noted around the wrist. No definite bony lesion is seen. The joint space is intact.';
 {const id='xray-demo',vid=id+'-v',date=day(-2);data.reports.push(row(id,{title:'Synthetic X-ray · written report',category:'other',status:'needs_review',current_version_id:vid,collection_date:date,report_date:date,created_at:date+'T10:00:00Z'}));data.report_versions.push(row(vid,{report_id:id,mime_type:'image/png',storage_path:id+'.png'}));data.extracted_values.push(row(vid+'-0',{report_version_id:vid,test_name:'Wrist X-ray written finding',kind:'finding',value_text:writtenText,sort_order:0,user_status:'pending',uncertain:false,evidence_found:true,source_page:1}));}
 const ok=x=>({data:copy(x),error:null}),err=message=>({data:null,error:{message}});
 let sequence=0;const newId=()=> 'local-'+(++sequence);
 class Query{
  constructor(table){this.table=table;this.filters=[];this.operation='select';this.one=false;this.offset=0;this.max=1000;this.sort=null}
  select(){return this}eq(k,v){this.filters.push(r=>r[k]===v);return this}gte(k,v){this.filters.push(r=>String(r[k]??'')>=String(v));return this}lte(k,v){this.filters.push(r=>String(r[k]??'')<=String(v));return this}order(k,o={}){this.sort=[k,o.ascending!==false];return this}limit(n){this.max=n;return this}range(a,b){this.offset=a;this.max=b-a+1;return this}single(){this.one=true;return this}maybeSingle(){return this.single()}
  insert(v){this.operation='insert';this.value=v;return this}update(v){this.operation='update';this.value=v;return this}upsert(v,o={}){this.operation='upsert';this.value=v;this.keys=(o.onConflict||'id').split(',');return this}delete(){this.operation='delete';return this}
  async run(){
   const rows=data[this.table]||(data[this.table]=[]);let found=rows.filter(r=>this.filters.every(fn=>fn(r)));
   if(this.operation==='insert'||this.operation==='upsert'){found=[];for(const value of Array.isArray(this.value)?this.value:[this.value]){let existing=this.operation==='upsert'?rows.find(r=>this.keys.every(k=>r[k]===value[k])):null;if(existing)Object.assign(existing,copy(value));else{existing=row(newId(),copy(value));if(this.table==='care_tasks'&&!existing.status)existing.status='planned';rows.push(existing)}found.push(existing)}}
   if(this.operation==='update')for(const r of found)Object.assign(r,copy(this.value));if(this.operation==='delete')data[this.table]=rows.filter(r=>!found.includes(r));
   if(this.sort){const [k,asc]=this.sort;found.sort((a,b)=>String(a[k]??'').localeCompare(String(b[k]??''))*(asc?1:-1))}
   found=found.slice(this.offset,this.offset+this.max);return ok(this.one?found[0]||null:found);
  }
  then(resolve,reject){return this.run().then(resolve,reject)}
 }
 async function sampleDocument(path){
   const r=data.reports.find(x=>path===x.id+'.png');if(!r)return err('Sample file not found.');
   const canvas=document.createElement('canvas');canvas.width=1000;canvas.height=680;const ctx=canvas.getContext('2d');
   ctx.fillStyle='#fff';ctx.fillRect(0,0,1000,680);ctx.fillStyle='#503761';ctx.font='bold 36px sans-serif';ctx.fillText('OvaCare · SYNTHETIC SAMPLE',45,70);ctx.fillStyle='#333';ctx.font='24px sans-serif';ctx.fillText(r.id==='xray-demo'?'Illustrative written X-ray report · not a patient record':r.id.startsWith('hormones')?'Illustrative hormone & glucose panel · not a patient record':'Illustrative CBC · not a patient record',45,120);ctx.fillText('Collection: '+r.collection_date,45,165);
   // The original remains fixed even when a guest edits a transcription.
   if(r.id==='xray-demo'){ctx.fillStyle='#333';ctx.font='bold 26px sans-serif';ctx.fillText('WRIST X-RAY — WRITTEN FINDINGS',45,285);ctx.font='22px sans-serif';for(const [i,line] of writtenText.split(/(?<=\.) /).entries())ctx.fillText(line,45,340+i*45);return {data:await new Promise(resolve=>canvas.toBlob(resolve,'image/png')),error:null};}
   ctx.font='bold 22px sans-serif';ctx.fillText('TEST',45,235);ctx.fillText('RESULT',410,235);ctx.fillText('REFERENCE',700,235);ctx.font='22px sans-serif';
   const original=reportDefs.find(d=>d[0]===r.id);const values=sampleValues(original).map(([name,code,value,unit,ref])=>[name,value+' '+unit,ref]);
   values.forEach((v,i)=>{const y=300+i*65;ctx.fillText(v[0],45,y);ctx.fillText(v[1],410,y);ctx.fillText(v[2],700,y);ctx.strokeStyle='#ddd';ctx.beginPath();ctx.moveTo(45,y+20);ctx.lineTo(950,y+20);ctx.stroke()});ctx.fillStyle='#77598b';ctx.fillText('DEMONSTRATION ONLY · fictional values',45,590);
   const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));return {data:blob,error:null};
 }
 const membership={plan:'free',tier:'free',subscription:{plan:'free',status:'active',preferred_cycle:'monthly',activated_at:now,expires_at:null,payment_mode:'none'},pricing:{monthly:PLANS.plus.monthly,yearly:PLANS.plus.yearly,care_monthly:PLANS.care.monthly,care_yearly:PLANS.care.yearly,consult_fee:CONSULT_POLICY.payPerVisitBDT},demo_enabled:true,consultation:{included:0,used:0,remaining:0},usage:{chat_used:0,chat_limit:8,free_chat_limit:8,plus_chat_limit:30},history:[]};let order=null;
 // Fictional consultation providers and slots for the guest demo (same rules as the server: core/consult-rules.js).
 const demoClinicians=[['dc-gyn','Demo Doctor A (fictional) — Gynecology','gynecology','Example: MBBS, FCPS (Obs & Gynae)',600],['dc-endo','Demo Doctor B (fictional) — Endocrinology','endocrinology','Example: MBBS, MD (Endocrinology)',600],['dc-gp','Demo Doctor C (fictional) — General medicine','general_medicine','Example: MBBS',400],['dc-nut','Demo Nutritionist D (fictional)','nutrition','Example: MSc Food & Nutrition',400]].map(([id,display_name,specialty,qualifications,fee_bdt])=>({id,display_name,specialty,qualifications,registration_body:'BMDC',registration_no:null,verification_status:'demo',is_demo:true,languages:['bn','en'],modes:['video','audio'],fee_bdt,bio:'Fictional profile for demonstration. Not a real clinician.'}));
 const demoSlots=[];{const base=Date.parse(today+'T00:00:00+06:00');for(const c of demoClinicians)for(let d=0;d<=14;d++)for(let h=0;h<8;h++){const start=base+d*86400000+(17*60+h*30)*60000;demoSlots.push({id:c.id+'-'+d+'-'+h,clinician_id:c.id,starts_at:new Date(start).toISOString(),ends_at:new Date(start+20*60000).toISOString(),status:'open'})}}
 data.consultations=[];
 function demoMembership(){const tier=membership.subscription.plan!=='free'&&new Date(membership.subscription.expires_at)>new Date()?membership.subscription.plan:'free';membership.tier=tier;membership.plan=tier==='free'?'free':'plus';const e=entitlement({plan:tier,subscription:membership.subscription,consultations:data.consultations});membership.consultation={included:e.included,used:e.used,remaining:e.remaining,window_start:e.window?.start,window_end:e.window?.end,renews_at:e.renewsAt};membership.usage.chat_limit=tier==='free'?8:tier==='care'?PLANS.care.chatPerDay:30;return membership}
 const leave=()=>{const u=new globalThis.URL(location.href);u.searchParams.delete('demo');u.hash='';location.replace(u.href)};
 const db={from:t=>new Query(t),auth:{getSession:async()=>ok({session:{user:sampleUser}}),signOut:async()=>{leave();return ok(null)}},storage:{from:()=>({download:sampleDocument,upload:async()=>err('Personal uploads are disabled in guest demo.')})},rpc:async(name,args)=>{
   const report=data.reports.find(r=>r.current_version_id===args.p_version_id);if(!report)return err('Sample report not found.');
   if(name==='mark_report_needs_review'){report.status='needs_review';return ok(true)}
   if(name==='verify_report_version'){for(const v of data.verifications)if(v.report_version_id===args.p_version_id&&!v.invalidated_at)v.invalidated_at=now;data.observations=data.observations.filter(o=>o.report_version_id!==args.p_version_id);const id=newId();data.verifications.push(row(id,{report_version_id:args.p_version_id,verified_at:now,invalidated_at:null}));for(const v of data.extracted_values.filter(r=>r.report_version_id===args.p_version_id&&r.user_status!=='rejected'))data.observations.push({...v,id:newId(),report_id:report.id,verification_id:id,collection_date:report.collection_date,range_status:v.kind==='finding'?'not_applicable':v.ref_low!=null&&v.ref_high!=null&&v.value_numeric!=null?(+v.value_numeric<+v.ref_low?'below':+v.value_numeric>+v.ref_high?'above':'within'):'unknown'});report.status='verified';return ok(true)}
   return err('Not available in guest demo.');
 }};
 async function demoApi(route,b){
   if(route==='visit-summary'){
    if(b.action==='status')return {expires_at:null};
    if(b.action!=='preview')throw Error('Guest demo supports local summary only.');
    if(!walkthroughMode&&membership.plan!=='plus')throw Error('Plus is required.');
    const selected=['cycles','symptoms','labs','medications','evidence'].filter(k=>b.include?.[k]===true);if(!selected.length||b.consent!==true)throw Error('Select records and confirm consent.');
    const days=b.days===90?90:30,from=day(1-days),logs=data.daily_logs.filter(r=>r.log_date>=from&&r.log_date<=today),periods=data.cycle_periods.slice().sort((a,b)=>a.start_date.localeCompare(b.start_date)).slice(-4),counts=new Map();
    for(const l of logs)for(const v of new Set(l.symptoms||[]))counts.set(v,(counts.get(v)||0)+1);
    const valid=new Set(data.verifications.filter(v=>!v.invalidated_at&&data.reports.some(r=>r.status==='verified'&&r.current_version_id===v.report_version_id)).map(v=>v.id));
    const latest=[...new Map(data.observations.filter(v=>valid.has(v.verification_id)).sort((a,b)=>String(a.collection_date).localeCompare(String(b.collection_date))).map(r=>[(r.test_code||r.test_name)+'|'+r.unit,r])).values()];
    const meds=[...new Set(data.medication_reminders.filter(m=>!m.archived_at&&m.starts_on<=today&&(!m.ends_on||m.ends_on>=today)).map(m=>m.medication_name))];
    const out={to:today,from,days,language:['en','bn','both'].includes(b.language)?b.language:'en',selected,periods:selected.includes('cycles')?periods.map(r=>({start:r.start_date,end:r.end_date})):[],intervals:selected.includes('cycles')?periods.slice(1).map((r,i)=>(Date.parse(r.start_date)-Date.parse(periods[i].start_date))/86400000):[],symptoms:selected.includes('symptoms')?[...counts].slice(0,8).map(([name,count])=>({name,count})):[],loggedDays:selected.includes('symptoms')?logs.length:undefined,labs:selected.includes('labs')?latest.slice(0,7).map(r=>({name:r.test_name,value:r.value_text,unit:r.unit,range:r.ref_text,date:r.collection_date,status:r.range_status})):[],medications:selected.includes('medications')?meds.slice(0,8):[],omitted:{symptoms:selected.includes('symptoms')?Math.max(0,counts.size-8):0,labs:selected.includes('labs')?Math.max(0,latest.length-7):0,medications:selected.includes('medications')?Math.max(0,meds.length-8):0},questions:visitQuestions};
    if(selected.includes('evidence')){const ev=buildEvidenceProfile({periods:data.cycle_periods,logs:data.daily_logs,observations:data.observations.filter(v=>valid.has(v.verification_id)),today,profile:{pregnant:data.profiles?.[0]?.care_context==='pregnancy_possible'}});out.evidence=summarizeForVisit(ev,visitQuestions);out.questions=out.evidence.questions}
    if(walkthroughMode){out.fictional_patient='Sara';out.fictional=true;}return {summary:copy(out),hash:'local-sample'}
   }

   if(route==='billing'){
    demoMembership();
    if(b.action==='state')return copy(membership);
    if(b.action==='checkout'){const plan=b.plan||'plus';if(!['plus','care'].includes(plan))throw Error('Choose a plan.');if(membership.tier===plan)throw Error('This plan is already active.');if(membership.tier==='care'&&plan==='plus')throw Error('Downgrade takes effect at renewal.');if(!['monthly','yearly'].includes(b.cycle))throw Error('Choose a billing cycle.');order={id:newId(),plan,billing_cycle:b.cycle,amount_bdt:plan==='care'?membership.pricing[b.cycle==='monthly'?'care_monthly':'care_yearly']:membership.pricing[b.cycle]};return {result:copy(order)}}
    if(b.action==='simulate'){if(!order||order.id!==b.order_id||!['bkash','nagad','card'].includes(b.method))throw Error('Choose a valid sample order.');if(membership.tier===order.plan)return {result:copy(membership)};const end=new Date();if(order.billing_cycle==='yearly')end.setFullYear(end.getFullYear()+1);else end.setMonth(end.getMonth()+1);Object.assign(membership.subscription,{plan:order.plan,status:'active',billing_cycle:order.billing_cycle,preferred_cycle:order.billing_cycle,activated_at:new Date().toISOString(),expires_at:end.toISOString(),payment_mode:'demo'});membership.history.push({...order,payment_method:b.method,paid_at:new Date().toISOString()});order=null;return {result:copy(demoMembership())}}
    if(b.action==='cancel')membership.subscription.status='cancelled';else if(b.action==='preference'&&['monthly','yearly'].includes(b.cycle))membership.subscription.preferred_cycle=b.cycle;else throw Error('Unsupported demo billing action.');return {result:copy(demoMembership())};
   }
   if(route==='consult'){
    demoMembership();const nowMs=Date.now(),mine=()=>data.consultations;
    if(b.action==='providers')return {clinicians:copy(demoClinicians),slots:copy(demoSlots.filter(s=>s.status==='open'&&Date.parse(s.starts_at)>nowMs+3600000)),billing:copy(membership)};
    if(b.action==='list')return {consultations:copy(mine().slice().sort((x,y)=>y.starts_at.localeCompare(x.starts_at))),billing:copy(membership)};
    if(b.action==='book'){const slot=demoSlots.find(s=>s.id===b.slot_id),cl=demoClinicians.find(c=>c.id===slot?.clinician_id);if(!['video','audio'].includes(b.mode))throw Error('Choose video or audio.');const share=(b.share_report_ids||[]).slice(0,10);if(share.some(id=>!data.reports.some(r=>r.id===id&&r.status==='verified')))throw Error('Only your own confirmed reports can be shared.');
     const v=validateBooking({slot,plan:membership.tier,subscription:membership.subscription,consultations:mine(),useCredit:b.use_credit===true,now:nowMs});if(!v.ok)throw Error(v.error);
     const c=row(newId(),{clinician_id:cl.id,slot_id:slot.id,starts_at:slot.starts_at,mode:b.mode,status:'booked',payment_type:v.paymentType,payment_status:v.paymentType==='credit'?'not_required':'demo_paid',credit_cycle_start:v.creditCycleStart||null,fee_bdt:v.paymentType==='credit'?0:CONSULT_POLICY.payPerVisitBDT,concern:(b.concern||'').slice(0,500)||null,shared_report_ids:share,private_notes:null,visit_summary:null,is_demo:true});slot.status='booked';data.consultations.push(c);if(v.paymentType==='pay_per_visit')membership.history.push({id:newId(),plan:'consult',billing_cycle:'monthly',amount_bdt:CONSULT_POLICY.payPerVisitBDT,payment_method:'bkash',paid_at:new Date().toISOString()});return {result:copy(c),billing:copy(demoMembership())}}
    const c=mine().find(x=>x.id===b.id);if(!c)throw Error('Consultation not found.');
    if(b.action==='cancel'){const out=cancellationOutcome(c,nowMs);if(!out.ok)throw Error(out.error);c.status=out.status;c.cancelled_at=new Date().toISOString();if(out.refundable)c.payment_status='refund_due';const sl=demoSlots.find(s=>s.id===c.slot_id);if(sl)sl.status='open';return {result:copy(c),billing:copy(demoMembership())}}
    if(b.action==='reschedule'){if(!canReschedule(c,nowMs))throw Error('Rescheduling closes 12 hours before the appointment.');const slot=demoSlots.find(s=>s.id===b.slot_id&&s.clinician_id===c.clinician_id);const v=validateBooking({slot,plan:membership.tier,subscription:membership.subscription,consultations:mine().filter(x=>x.id!==c.id),useCredit:false,now:nowMs});if(!v.ok&&!/payment/.test(v.error))throw Error(v.error);if(c.payment_type==='credit'&&Date.parse(slot.starts_at)>=Date.parse(membership.subscription.expires_at))throw Error('This time is after your Care plan ends.');const old=demoSlots.find(s=>s.id===c.slot_id);if(old)old.status='open';slot.status='booked';c.slot_id=slot.id;c.starts_at=slot.starts_at;return {result:copy(c),billing:copy(demoMembership())}}
    if(b.action==='notes'){c.private_notes=String(b.notes||'').slice(0,2000)||null;return {result:copy(c)}}
    if(b.action==='demo_complete'){if(c.status!=='booked')throw Error('Only upcoming demo bookings can be completed.');c.status='completed';c.visit_summary='DEMO SUMMARY — written by a fictional demo clinician, not medical advice. Discussed: cycle history and recent results the patient chose to share. Suggested next step: follow up with a registered doctor in person if symptoms continue.';return {result:copy(c),billing:copy(demoMembership())}}
    throw Error('Unsupported consultation action.');
   }
   if(route==='guide'){
    const id=b.conversation_id||newId();if(!data.ai_conversations.some(c=>c.id===id))data.ai_conversations.push(row(id,{title:'Sample educational chat'}));
    const answer=demoGuideAnswer(b.message,b.language);const contextUsed=[];
    if(walkthroughMode&&b.message.trim()===walkthroughQuestion&&answer.citations.length&&['cycle','symptoms','reports'].some(k=>b.share?.[k]===true)){
     const ev=buildEvidenceProfile({periods:b.share.cycle?data.cycle_periods:[],logs:b.share.symptoms?data.daily_logs:[],observations:b.share.reports?verifiedEvidence(data).rows:[],today,profile:{}});
     const questions=summarizeForVisit(ev,visitQuestions).questions;
     contextUsed.push(...['cycle','symptoms','reports'].filter(k=>b.share[k]));
     const bn=b.language==='bn';answer.content+='\n\n**'+(bn?'সারার কাল্পনিক রেকর্ড থেকে চিকিৎসকের জন্য প্রশ্ন (স্থানীয় নিয়ম)':'Questions from Sara’s fictional records (local evidence rules)')+'**\n\n'+questions.map((q,i)=>(i+1)+'. '+q[bn?1:0]).join('\n');
    }
    const msg={role:'assistant',content:answer.content,citations:answer.citations,context_used:contextUsed};
    // Do not store visitor-entered health questions even in demo history.
    data.ai_messages.push(row(newId(),{conversation_id:id,...msg}));membership.usage.chat_used=Math.min(membership.usage.chat_limit,membership.usage.chat_used+1);return {conversation_id:id,message:msg,context_used:contextUsed}
   }
   if(route==='preview-analysis'||route==='explain'){
    if(route!=='explain'||!data.reports.some(r=>r.current_version_id===b.version_id&&r.status==='verified'))throw Error('Confirm the report before explaining.');
    const rows=data.observations.filter(v=>v.report_version_id===b.version_id);const content=basicReportExplanation(rows,b.language);
    return {interpretation:{generator:'demo-sample',content}}
   }
   if(route==='meal-plan'){
    if(membership.plan!=='plus')throw Error('Plus is required for this sample feature.');
    const p=data.profiles[0];if(p.meal_allergy_status!=='none'||p.care_context!=='none'||(p.meal_avoid||[]).length||!['mixed','vegetarian','vegan'].includes(p.care_food_style))throw Error('The guest sample supports simple preferences only. Use a suitable meal of your own instead.');
    const plant=p.care_food_style!=='mixed';const menus={breakfast:plant?'Roti, dal and cucumber':'Roti, egg and vegetable bhaji',lunch:plant?'Rice, dal and mixed vegetables':'Rice, chicken curry and vegetables',snack:'Seasonal fruit',dinner:'Vegetable khichuri with masoor dal'};
    const signature=JSON.stringify([p.care_food_style||'unspecified',p.meal_budget||'affordable',p.meal_allergy_status||'unknown',[...(p.meal_avoid||[])].sort(),p.care_context||'unknown',[...(p.care_condition_codes||[])].sort(),[...(p.care_confirmed_codes||[])].sort()]);
    const meals=Object.fromEntries(Object.entries(menus).map(([k,meal])=>[k,{meal,note:'Prewritten sample, not a prescribed diet.'}]));const entry=row(newId(),{log_date:b.date,profile_signature:signature,provider:'demo-sample',meals});data.personal_meal_plans=data.personal_meal_plans.filter(r=>r.log_date!==b.date);data.personal_meal_plans.push(entry);return copy(entry)
   }
   if(route==='health-summary'){
    // Guests may explore the complete summary using fictional records, even on Free.
    const days=b.days===30?30:90,from=day(1-days),logs=data.daily_logs.filter(r=>r.log_date>=from&&r.log_date<=today),average=k=>{const v=logs.map(r=>r[k]).filter(x=>x!=null&&Number.isFinite(Number(x))).map(Number);return {average:v.length?Math.round(v.reduce((a,b)=>a+b,0)/v.length*10)/10:null,days:v.length}};const mood={};for(const l of logs)if(l.mood)mood[l.mood]=(mood[l.mood]||0)+1;
    return {from,to:today,logged_days:logs.length,period_starts:data.cycle_periods.filter(r=>r.start_date>=from&&r.start_date<=today).length,completed_tasks:data.care_daily_checks.filter(r=>r.completed&&r.log_date>=from&&r.log_date<=today).length,medication:{taken:data.medication_checkins.filter(r=>r.status==='taken'&&r.log_date>=from&&r.log_date<=today).length,skipped:data.medication_checkins.filter(r=>r.status==='skipped'&&r.log_date>=from&&r.log_date<=today).length},mood,wellness:{sleep:average('sleep_hours'),water:average('water_glasses'),movement:average('activity_minutes')},comparisons:demoLabComparisons(verifiedEvidence(data).rows,from,today),limitations:'SYNTHETIC GUEST DEMO. Descriptive example only; not a clinical record.'}
   }
   throw Error('This action is disabled in guest demo. Sign in to a private account for live functionality.');
 }
 return {db,api:demoApi,user:sampleUser,leave};
}
const demoWorkspace=demoMode?createDemoWorkspace():null;

let sdkFailed=false,db=demoWorkspace?.db||null;
if(!sharedVisitMode&&!demoMode){
 try{const {createClient}=await import('https://esm.sh/@supabase/supabase-js@2.49.4');db=createClient(URL,KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:!nativeMode,...(nativeMode?{storage:nativeBridge.authStorage}:{}),...(nativeBridge?.authRedirect?{flowType:'pkce'}:{})}})}
 catch{sdkFailed=true}
}
const $=s=>document.querySelector(s);
const host=$('#live-content'), status=$('#live-status'), nav=$('#live-tabs');
let user=null,section='home',epoch=0,conversation=null,recoveryMode=new URLSearchParams(location.hash.slice(1)).get('type')==='recovery';
const draftKey='ovacare-signup-draft-v1';
function rememberDraft(email,profile){try{sessionStorage.setItem(draftKey,JSON.stringify({email:email.toLowerCase(),profile,expires:Date.now()+30*60000}))}catch{}}
function clearDraft(){try{sessionStorage.removeItem(draftKey)}catch{}}
function readDraft(email){try{const d=JSON.parse(sessionStorage.getItem(draftKey)||'null');if(!d||d.expires<Date.now()){clearDraft();return null}return d.email===email?.toLowerCase()?d.profile:null}catch{return null}}

const route=()=>{const h=location.hash.slice(1);return sections.some(([id])=>id===h)?h:'home'};
const E=(tag,text,cls)=>{const e=document.createElement(tag);if(text!=null)e.textContent=uiLanguage==='bn'&&typeof text==='string'&&Object.hasOwn(newBangla,text)?newBangla[text]:text;if(cls)e.className=cls;return e};
const add=(parent,...children)=>{parent.append(...children.filter(Boolean));return parent};
const field=(label,input)=>{const localized=tr(label);input.setAttribute('aria-label',localized);return add(E('label',null,'live-field'),E('span',localized),input)};
const input=(type,value='',placeholder='')=>Object.assign(E('input'),{type,value,placeholder});
const select=(items,value)=>{const s=E('select');for(const i of items){const o=E('option',Array.isArray(i)?i[1]:i);o.value=Array.isArray(i)?i[0]:i;s.append(o)}if(value!=null)s.value=value;return s};
const button=(label,fn)=>{const b=E('button',tr(label),'button');b.type='button';b.onclick=async()=>{if(b.disabled)return;b.disabled=true;try{await fn();}catch(e){notice(e.message||'Request failed',true)}finally{b.disabled=false}};return b};
const notice=(t,error=false)=>{status.textContent=tr(t);status.dataset.error=String(error)};
const checked=r=>{if(r.error)throw Error(r.error.message);return r.data};
const today=()=>new Date(Date.now()+6*3600000).toISOString().slice(0,10);
const card=(title,...children)=>add(E('section',null,'card live-card'),E('h2',tr(title)),...children);
const list=(rows,render)=>{const out=E('div',null,'live-list');if(!rows?.length)out.append(E('p',tr('No records yet.'),'sub'));else rows.forEach(r=>out.append(render(r)));return out};
const own=async(table,sort='created_at')=>checked(await db.from(table).select('*').eq('user_id',user.id).order(sort,{ascending:false}).limit(100));
const save=async(table,data,conflict)=>{const result=checked(await db.from(table).upsert({...data,user_id:user.id},conflict?{onConflict:conflict}:{}));if(['daily_logs','care_daily_checks','medication_checkins','medication_reminders','cycle_periods'].includes(table))careWeekCache=null;return result};
const insert=async(table,data)=>checked(await db.from(table).insert({...data,user_id:user.id}));
async function api(route,body){if(demoWorkspace)return demoWorkspace.api(route,body);const session=checked(await db.auth.getSession()).session;if(!session||session.user.id!==user?.id)throw Error('Please sign in again.');const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),route==='guide'?135000:route==='billing'||route==='visit-summary'?30000:150000);let res;
try{res=await fetch(URL+'/functions/v1/api/'+route,{method:'POST',headers:{apikey:KEY,Authorization:'Bearer '+session.access_token,'Content-Type':'application/json'},body:JSON.stringify(body),signal:controller.signal,cache:'no-store'})}catch(e){throw Error(controller.signal.aborted?'The service took too long. Check your connection and refresh the page before retrying an order or other saved action.':'Connection unavailable. Check your internet and try again.')}finally{clearTimeout(timer)}const data=await res.json().catch(()=>({}));if(!res.ok)throw Error(data.error?.message||'Service returned '+res.status);return data}

function ageYears(dob){
  if(!dob)return null;const [y,m,d]=dob.split('-').map(Number),[ny,nm,nd]=today().split('-').map(Number);
  if(!y||!m||!d)return null;return ny-y-((nm<m||nm===m&&nd<d)?1:0)
}
function bmiOf(height,weight){const h=Number(height),w=Number(weight);return Number.isFinite(h)&&Number.isFinite(w)&&h>=80&&h<=250&&w>=20&&w<=300?w/(h/100)**2:null}
function bmiCategory(bmi,age){if(bmi===null||age===null||age<20)return 'Adult category not displayed for ages under 20';return bmi<18.5?'Below standard adult range':bmi<25?'Within standard adult range':bmi<30?'Above standard adult range (overweight)':'Above standard adult range (obesity category)'}
const getProfile=async()=>checked(await db.from('profiles').select('*').eq('id',user.id).maybeSingle())||{};
function profileComplete(p){return Boolean(p.onboarding_completed_at&&p.display_name?.trim()&&p.date_of_birth&&p.contact_phone&&p.gender_identity&&bmiOf(p.height_cm,p.weight_kg)!==null)}
function healthProfile(p={},onboarding=false,registration=false){
  const name=input('text',p.display_name||user?.user_metadata?.display_name||'','Full name'),dob=input('date',p.date_of_birth||''),phone=input('tel',p.contact_phone||'','+8801XXXXXXXXX');
  name.maxLength=80;name.autocomplete='name';dob.max=today();dob.min='1901-01-01';dob.autocomplete='bday';phone.autocomplete='tel';
  const gender=select([['','Select'],['female','Female / woman'],['other','Another identity'],['prefer_not_to_say','Prefer not to say']],p.gender_identity||'');
  const units=select([['cm','Centimeters (cm)'],['ft','Feet and inches']]),height=input('number',p.height_cm??''),feet=input('number'),inches=input('number'),weight=input('number',p.weight_kg??'');
  height.min=80;height.max=250;height.step='0.1';feet.min=2;feet.max=8;feet.step=1;inches.min=0;inches.max=11.9;inches.step='0.1';weight.min=20;weight.max=300;weight.step='0.1';
  const cmField=field('Height (cm)',height),imperial=add(E('div',null,'live-grid'),field('Feet',feet),field('Inches',inches));imperial.hidden=true;
  const ageLine=E('p','','sub'),bmiLine=E('p','','sub');
  const heightCm=()=>units.value==='cm'?(height.value===''?NaN:Number(height.value)):(feet.value===''||inches.value===''?NaN:(Number(feet.value)*12+Number(inches.value))*2.54);
  const refresh=()=>{const age=ageYears(dob.value),bmi=bmiOf(heightCm(),weight.value);ageLine.textContent=age!==null&&age>=0?'Age: '+age+' years':'';bmiLine.textContent=bmi===null?'Enter height and weight to calculate BMI.':'Estimated BMI: '+bmi.toFixed(1)+' kg/m² · '+bmiCategory(bmi,age)};
  units.onchange=()=>{if(units.value==='ft'){const cm=Number(height.value);if(cm>0){const total=cm/2.54;feet.value=Math.floor(total/12);inches.value=(total%12).toFixed(1)}}else{const ft=Number(feet.value),inch=Number(inches.value);if(feet.value!==''&&inches.value!=='')height.value=((ft*12+inch)*2.54).toFixed(1)}cmField.hidden=units.value!=='cm';imperial.hidden=units.value!=='ft';refresh()};
  for(const el of [dob,height,weight,feet,inches])el.addEventListener('input',refresh);refresh();
  const concerns=E('textarea');concerns.value=(p.health_concerns||[]).join(', ');concerns.placeholder='Optional: irregular periods, PCOS already diagnosed by a doctor, acne, thyroid concerns…';concerns.maxLength=800;
  const collect=()=>{
    const age=ageYears(dob.value);let number=phone.value.trim().replace(/[\s()-]/g,'');if(/^01[0-9]{9}$/.test(number))number='+88'+number;
    const h=heightCm(),w=Number(weight.value);if(!name.value.trim())throw Error('Enter your full name.');if(age===null||age<18||age>120||!dob.checkValidity())throw Error('Enter a valid date of birth. This workspace is for adults aged 18 or older.');
    if(!/^\+[1-9][0-9]{7,14}$/.test(number))throw Error('Enter a phone number with country code, for example +8801XXXXXXXXX.');
    if(!gender.value)throw Error('Select your gender or prefer not to say.');
    if(bmiOf(h,w)===null||units.value==='ft'&&(!feet.checkValidity()||!inches.checkValidity()))throw Error('Enter a valid height and weight.');
    const payload={display_name:name.value.trim(),date_of_birth:dob.value,contact_phone:number,gender_identity:gender.value,height_cm:Math.round(h*10)/10,weight_kg:w,health_concerns:concerns.value.split(',').map(x=>x.trim().slice(0,100)).filter(Boolean).slice(0,12),onboarding_completed_at:p.onboarding_completed_at||new Date().toISOString()};
    return payload;
  };
  const submit=button(onboarding?'Complete profile & open dashboard':'Save health profile',async()=>{const payload=collect();const saved=checked(await db.from('profiles').update(payload).eq('id',user.id).select('id').single());if(!saved?.id)throw Error('Profile was not saved. Try again.');clearDraft();notice('Health profile saved.');await open(onboarding?'home':'account')});
  const panel=card(registration?'Personal health details':onboarding?'Complete your health profile':'Personal health profile',E('p','OvaCare is designed around women’s health. Your profile helps personalize the dashboard.','sub'),field('Full name',name),field('Date of birth',dob),ageLine,field('Phone number',phone),E('p','Contact number only; no SMS or OTP verification is enabled.','sub'),field('Gender',gender),field('Height unit',units),cmField,imperial,field('Weight (kg)',weight),bmiLine,E('p','BMI is a screening measure, not a diagnosis or an assessment of PCOS. It is not appropriate for interpreting pregnancy weight.','sub'),field('Health concerns (optional)',concerns),E('p','Profile information is stored in your private account. You can update measurements later. Use synthetic data in this QA build.','sub'),registration?null:submit,onboarding?button('Sign out',async()=>{clearDraft();checked(await db.auth.signOut())}):null);return registration?{panel,collect}:panel
}

function redirectURL(){if(nativeMode)return nativeBridge.authRedirect||mobileWebURL;return location.protocol==='https:'&&location.hostname.endsWith('.vercel.app')?location.origin+location.pathname:undefined}
function recoveryScreen(){
  document.body.classList.remove('live-signed-in');document.body.dataset.section='auth';host.replaceChildren();nav.hidden=true;notice('');const pw=input('password','','New password'),again=input('password','','Confirm new password');pw.autocomplete=again.autocomplete='new-password';
  host.append(card('Set a new password',E('p','Choose a new password for your verified email account.','sub'),field('New password',pw),field('Confirm new password',again),button('Save new password',async()=>{if(pw.value.length<8||pw.value!==again.value)throw Error('Use at least 8 characters and enter matching passwords.');checked(await db.auth.updateUser({password:pw.value}));recoveryMode=false;await db.auth.signOut().then(checked);notice('Password updated. Sign in using your new password.')}),button('Cancel',async()=>{recoveryMode=false;checked(await db.auth.signOut())})));
}
function login(mode='signin',initialEmail=''){releaseReportPreview();nativeHistory.length=0;
  document.body.classList.remove('live-signed-in');document.body.dataset.section='auth';host.replaceChildren();nav.hidden=true;notice('');
  const signup=mode==='signup',reset=mode==='reset',email=input('email',initialEmail,'Email address'),pw=input('password','','Password'),confirmPw=input('password','','Re-enter password');
  email.autocomplete='email';email.required=true;pw.autocomplete=signup?'new-password':'current-password';pw.required=true;if(signup)pw.minLength=8;confirmPw.autocomplete='new-password';confirmPw.required=signup;confirmPw.minLength=8;
  const details=signup?healthProfile({},false,true):null;
  const feedback=E('p','','sub');feedback.setAttribute('role','status');
  const emailValue=()=>{if(!email.value.trim()||!email.checkValidity())throw Error('Enter a valid email address.');return email.value.trim()};
  const send=async()=>{
    try{
      const addr=emailValue(),url=redirectURL();
      if(reset){checked(await db.auth.resetPasswordForEmail(addr,url?{redirectTo:url}:undefined));feedback.textContent='If this email has an account, check its inbox and spam for a password reset link. Open it to choose a new password.';notice('Password recovery requested.');return}
      if(!pw.value)throw Error('Enter your password.');if(signup&&pw.value.length<8)throw Error('Choose a password of at least 8 characters.');if(signup&&pw.value!==confirmPw.value)throw Error('Passwords do not match.');
      const profile=signup?details.collect():null;
      feedback.textContent=signup?'Creating your account…':'Signing in…';
      const options={...(url?{emailRedirectTo:url}:{}),...(signup?{data:{display_name:profile.display_name}}:{})};
      if(signup)rememberDraft(addr,profile);
      const r=signup?await db.auth.signUp({email:addr,password:pw.value,options}):await db.auth.signInWithPassword({email:addr,password:pw.value});checked(r);
      if(r.data.session){notice('Signed in.');return}
      if(signup){pw.value='';confirmPw.value='';login('signin',addr);notice('Check your email to confirm your account. Return to this same tab and sign in. If you already registered this email, use your original password or Forgot password.')}
    }catch(e){const msg=e.message||'Authentication failed.';feedback.textContent=/not confirmed/i.test(msg)?'Your email is not confirmed. Check your email or resend confirmation.':/invalid login credentials/i.test(msg)?'Email or password did not match. Re-registering an existing email does not change its password. Use Forgot password to reset it.':/rate limit/i.test(msg)?'The email service is rate limited. Try again later.':msg;throw Error(feedback.textContent)}
  };
  const submit=button(reset?'Send password reset email':signup?'Register account':'Sign in',send);submit.type='submit';submit.onclick=null;
  const form=E('form',null,'live-card');form.noValidate=true;form.onsubmit=async e=>{e.preventDefault();if(submit.disabled)return;submit.disabled=true;try{await send()}catch(e){notice(e.message||'Authentication failed.',true)}finally{submit.disabled=false}};
  form.append(field('Email',email));if(!reset)form.append(field('Password',pw));if(signup){form.append(field('Confirm password',confirmPw),details.panel,E('p','Your profile draft is kept in this browser tab for up to 30 minutes so it can be saved after email confirmation. No password is stored in the draft. Use fictional details when trying OvaCare.','sub'))}form.append(submit,feedback);
  const switchMode=button(signup||reset?'Back to sign in':'Create account',()=>{if(signup)clearDraft();login(signup||reset?'signin':'signup',email.value.trim())});
  const panel=card(reset?'Recover your OvaCare account':signup?'Create your OvaCare account':'Sign in to OvaCare',E('p',signup?'Enter your account details and initial health profile, then verify your email.':reset?'A reset link will be sent to your registered email address.':'Use fictional records when exploring OvaCare.','sub'),form,switchMode);
  if(!signup&&!reset)panel.append(button('Forgot password?',()=>login('reset',email.value.trim())),button('Resend confirmation email',async()=>{const addr=emailValue(),url=redirectURL();checked(await db.auth.resend({type:'signup',email:addr,options:url?{emailRedirectTo:url}:undefined}));feedback.textContent='If your account needs confirmation, check your inbox and spam folder.';notice('Confirmation requested.')}));
  if(!signup&&!reset){const demoButton=button('Try Demo — no account needed',()=>{const u=new globalThis.URL(location.href);u.searchParams.set('demo','1');u.hash='home';location.assign(u.href)});demoButton.className='secondary guest-demo-button';panel.append(add(E('div',null,'guest-demo-entry'),E('p','Explore a fictional health profile, sample reports and simulated Free → Plus checkout. No registration required.','dash-muted'),demoButton))}
  if(signup||reset){host.append(panel);return}
  for(const b of panel.querySelectorAll('button')){const t=b.textContent.trim();if(t===tr('Forgot password?')||t===tr('Resend confirmation email'))b.className='link-button';if(t===tr('Create account'))b.className='secondary'}
  const proof=[['chart','Evidence profile','Your cycles and confirmed lab results compared with the 2023 international PCOS guideline. Every observation shows its source.'],['report','Verify-first reports','AI reads your lab report. Nothing becomes part of your record until you confirm each value.'],['heart','Safety first — always free','Emergency and crisis messages in বাংলা, English or Banglish are routed to 999 immediately.'],['calendar','Doctor-ready in one page','A visit summary with your questions, shared by an expiring QR link.']];
  const hero=add(E('section',null,'auth-hero'),E('p',tr('Women’s health companion · Bangladesh'),'auth-eyebrow'),E('h1',tr('Understand your cycle, your reports and your next step.'),'auth-title'),E('p',tr('Built for women in Bangladesh, in বাংলা and English. Educational support, not a diagnosis.'),'auth-lede'),
   add(E('ul',null,'auth-proof'),...proof.map(([icon,t,d])=>add(E('li'),dashIcon(icon),add(E('div'),E('strong',tr(t)),E('span',tr(d)))))));
  const howTo=button('How OvaCare works — video & user guide',()=>openHelpDialog(helpOptions(false)));howTo.className='link-button auth-help-link';howTo.prepend(helpIcon('play','help-inline-icon'));hero.append(howTo);
  host.append(add(E('div',null,'auth-welcome'),hero,panel));
}
const sections=[['home','Overview'],['cycle','Cycle & wellness'],['reports','Medical reports'],['timeline','Verified timeline'],['analytics','Health Analytics'],['supplements','Medicine check'],['subscription','Subscription'],['guide','AI Guide'],['consult','Consultations'],['doctors','Doctor Finder'],['visit','Visit Summary'],['care','Follow-up'],['plan','Care plan'],['assessment','Health assessment'],['account','Account'],['help','Help & guide']];
function navigation(){nav.hidden=false;const title=$('#live-page-title');if(title)title.textContent=tr(sections.find(([id])=>id===section)?.[1]||'OvaCare AI');nav.replaceChildren();const main=E('div',null,'live-nav-primary'),extra=E('div',null,'live-nav-extra'),mobile=E('div',null,'live-nav-mobile-more');const map={consult:'chat',home:'heart',cycle:'cycle',reports:'report',timeline:'chart',analytics:'chart',supplements:'heart',subscription:'check',guide:'chat',doctors:'profile',visit:'report',care:'calendar',plan:'heart',assessment:'check',account:'profile',help:'help'};
for(const [id,label] of sections){const b=button(label,()=>{mobile.classList.remove('is-open');mobile.querySelector('.live-more-btn')?.setAttribute('aria-expanded','false');open(id)});b.className='live-nav-item';b.dataset.navId=id;b.setAttribute('aria-label',tr(label));b.setAttribute('aria-current',id===section?'page':'false');b.replaceChildren(dashIcon(map[id]),E('span',tr(id==='home'?'Home':id==='cycle'?'Cycle':id==='reports'?'Reports':id==='guide'?'AI Guide':label)));(['home','cycle','reports','guide'].includes(id)?main:extra).append(b)}
const groups=[['Care',['consult','doctors','supplements','plan','care']],['Track',['analytics','assessment']],['Reports',['timeline','visit']],['Account',['subscription','account','help']]];const existing=[...extra.children];extra.replaceChildren();for(const [title,ids] of groups){const group=E('section',null,'nav-group');group.append(E('p',tr(title),'nav-group-label'));for(const id of ids){const label=sections.find(x=>x[0]===id)?.[1],item=existing.find(b=>b.dataset.navId===id);if(item)group.append(item)}extra.append(group)}
const setMore=on=>{mobile.classList.toggle('is-open',on);more.setAttribute('aria-expanded',String(on));if(on)extra.scrollTop=0};
const more=button('More',()=>setMore(!mobile.classList.contains('is-open')));more.className='live-nav-item live-more-btn';more.setAttribute('aria-expanded','false');more.setAttribute('aria-controls','live-more-panel');more.replaceChildren(dashIcon('profile'),E('span',tr('More')));
extra.id='live-more-panel';const close=button('Close menu',()=>{setMore(false);more.focus()});close.className='secondary nav-close';const panelHead=add(E('div',null,'nav-panel-head'),E('strong',tr('Explore OvaCare')),close);extra.prepend(panelHead);
const scrim=button('Close navigation',()=>setMore(false));scrim.className='nav-scrim';scrim.tabIndex=-1;
mobile.append(more,scrim,extra);nav.append(main,mobile);mobile.addEventListener('keydown',event=>{if(event.key==='Escape'&&mobile.classList.contains('is-open')){setMore(false);more.focus()}});
if(!['home','cycle','reports','guide'].includes(section))more.classList.add('more-selected');
document.body.classList.add('live-signed-in');document.body.dataset.section=section;
}
const walkthroughStages=[['home','1 · Dashboard'],['assessment','2 · PCOS screening'],['cycle','3 · Cycle & symptoms'],['reports','4 · Report verification'],['guide','5 · AI Guide'],['doctors','6a · Doctor discovery'],['visit','6b · Visit summary']];
function walkthroughBar(id){
 const index=walkthroughStages.findIndex(([key])=>key===id),pick=select(walkthroughStages,index>=0?id:'home');pick.setAttribute('aria-label','Walkthrough stage');pick.onchange=()=>open(pick.value);
 const next=button(index<0?'Back to dashboard':index===walkthroughStages.length-1?'Return to dashboard':'Next step →',()=>open(walkthroughStages[index<0||index===walkthroughStages.length-1?0:index+1][0]));next.className='secondary';
 const row=add(E('div'),pick,next);row.style.cssText='display:flex;align-items:center;gap:8px;flex-wrap:wrap';pick.style.cssText='width:auto;max-width:100%';
 const bar=add(E('section',null,'card'),add(E('div'),E('strong','Sara’s guided demo'),E('p','Fictional records · local demonstration; no live AI or real booking.','dash-muted')),row);bar.style.cssText='margin:0 0 14px;padding:12px;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap';return bar;
}
async function open(id){releaseReportPreview();if(tourIsOpen())closeTour('skipped');if(!user)return login();if(recoveryMode)return recoveryScreen();if(nativeMode&&!nativeReturning&&id!==section&&sections.some(([key])=>key===section)){nativeHistory.push(section);if(nativeHistory.length>30)nativeHistory.shift()}const n=++epoch;section=id;if(location.hash!=='#'+id)history.replaceState(null,'','#'+id);const skeleton=add(E('div',null,'live-skeleton'),...Array.from({length:3},()=>add(E('div',null,'card'),E('div',null,'skeleton-line'),E('div',null,'skeleton-line short'),E('div',null,'skeleton-line'))));skeleton.setAttribute('role','status');skeleton.setAttribute('aria-label',tr('Loading your workspace'));host.replaceChildren(skeleton);try{const p=await getProfile();if(n!==epoch||!user)return;if(!profileComplete(p)){nav.hidden=true;document.body.classList.remove('live-signed-in');document.body.dataset.section='auth';host.replaceChildren(healthProfile({...p,...(readDraft(user.email)||{})},true));return}navigation();const out=await pages[id]();if(n===epoch&&user){host.replaceChildren(...(walkthroughMode?[walkthroughBar(id),out]:[out]));void syncNativeReminders().catch(()=>{});if(id==='home'&&(pendingTour||(!walkthroughMode&&shouldAutoStartTour()))){pendingTour=false;setTimeout(()=>{if(n===epoch&&section==='home'&&user&&!document.querySelector('dialog[open]'))launchTour()},450)}}}catch(e){if(n===epoch){host.replaceChildren(card('Unable to load',E('p',tr('Your records are unchanged. Check your connection and try again.')),E('p',e.message,'dash-muted'),button('Try again',()=>open(id)),button('Sign out',async()=>{checked(await db.auth.signOut())})));notice(e.message,true)}}}

async function readDocumentLocally(file,onProgress){
  if(!file||file.size>9*1024*1024||!['application/pdf','image/jpeg','image/png','image/webp'].includes(file.type))throw Error('Choose a supported document up to 9 MB.');
  let worker=null,doc=null,loading=null;
  const scan=async image=>{
    if(!worker){
      onProgress('Loading the English OCR engine…');
      const tess=await import('https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.esm.min.js');
      worker=await tess.createWorker('eng',1,{workerPath:'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/worker.min.js',corePath:'https://cdn.jsdelivr.net/npm/tesseract.js-core@5.0.0',logger:m=>{if(m.status==='recognizing text')onProgress('Reading text… '+Math.round(m.progress*100)+'%')}});
    }
    return (await worker.recognize(image)).data.text||'';
  };
  try{
    if(file.type!=='application/pdf'){
      const bitmap=await createImageBitmap(file);
      try{const scale=Math.min(1,2200/Math.max(bitmap.width,bitmap.height)),canvas=E('canvas');canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);return {pages:[(await scan(canvas)).slice(0,20000)],total:1}}finally{bitmap.close()}
    }
    onProgress('Opening PDF on this device…');
    const pdf=await import('https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.min.mjs');
    pdf.GlobalWorkerOptions.workerSrc='https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.worker.min.mjs';
    loading=pdf.getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false,enableXfa:false,stopAtErrors:true});
    doc=await loading.promise;const pages=[];
    for(let i=1;i<=Math.min(doc.numPages,5);i++){
      onProgress('Reading page '+i+' of '+Math.min(doc.numPages,5)+'…');const page=await doc.getPage(i);
      try{
        const content=await page.getTextContent();
        let text=content.items.map(x=>('str' in x?x.str+(x.hasEOL?'\n':' '):'')).join('').trim();
        if(text.replace(/\s/g,'').length<40){
          const base=page.getViewport({scale:1}),scale=Math.min(2.5,2200/Math.max(base.width,base.height)),viewport=page.getViewport({scale}),canvas=E('canvas');
          canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height);await page.render({canvasContext:canvas.getContext('2d'),viewport}).promise;text=await scan(canvas);
          canvas.width=0;canvas.height=0;
        }
        pages.push(text.slice(0,20000));
      }finally{page.cleanup()}
    }
    return {pages,total:doc.numPages};
  }finally{if(worker)await worker.terminate();if(doc)await doc.destroy();else if(loading)await loading.destroy()}
}
function localReadPanel(file,onRead=()=>{}){
  const result=E('textarea');result.readOnly=true;result.rows=8;result.setAttribute('aria-label','Unverified extracted text');result.hidden=true;
  const progress=E('p','English OCR is processed on the device; initial library and model downloads require internet. Nothing is submitted to the AI providers by this action.','sub');progress.setAttribute('role','status');
  const b=button('Read text on this device',async()=>{
    const source=typeof file==='function'?await file():file;
    try{const out=await readDocumentLocally(source,t=>progress.textContent=t);result.value=out.pages.map((x,i)=>'--- Page '+(i+1)+' ---\n'+x).join('\n\n');result.hidden=false;progress.textContent='Unverified draft. Read '+out.pages.length+' of '+out.total+' page(s). Compare against the original; do not use this as a medical interpretation.';onRead(source,out)}catch(e){result.hidden=true;result.value='';progress.textContent='Local reader unavailable: '+e.message+'. Manual transcription remains available.';throw e}
  });
  return card('Local document text',progress,b,result)
}
function displayInterpretation(target,interpretation,observations,language=uiLanguage){
  // Keep the deterministic, source-linked overview and practical steps even if a
  // provider or a cached interpretation lacks them. No extra AI call is needed.
  const data=interpretation?.content||{},local=basicReportExplanation(observations,language),L=(en,bn,bl)=>language==='bn'?bn:language==='banglish'?bl:en;
  const isLocal=['demo-sample','local-reference','ovacare-library'].includes(interpretation.generator);
  const out=card(L('Your report explained','আপনার রিপোর্টের ব্যাখ্যা','Apnar report er bekkhya'));
  const overview=add(E('section',null,'report-insight'),E('h3',L('What these results mean together','সব ফল একসঙ্গে কী বোঝায়','Shob result eksathe ki bojhay')),E('p',local.summary));
  const steps=E('ol',null,'report-action-list');for(const text of local.practical_steps)steps.append(E('li',text));
  const next=add(E('section',null,'report-action-panel'),E('h3',L('What to do next','এখন কী করবেন','Ekhon ki korben')),steps,button(L('Open free visit preparation','বিনামূল্যের ভিজিট প্রস্তুতি','Free visit prostuti'),()=>open('doctors')));
  next.lastChild.className='secondary';
  out.append(overview,next,E('p',local.limitations[0],'dash-muted'));
  if(data.escalation){const alert=E('p',data.escalation,'report-escalation');out.prepend(alert)}
  if(!isLocal&&data.summary)out.append(add(E('div',null,'report-ai-detail'),E('h3',L('Additional AI explanation','AI-এর অতিরিক্ত ব্যাখ্যা','AI er otirikto bekkhya')),E('p',data.summary)));
  out.append(E('h3',L('Result-by-result meaning','প্রতিটি ফলের অর্থ','Protiti result er mane')));
  const aiById=new Map((Array.isArray(data.items)?data.items:[]).map(i=>[i.observation_id,i]));
  const obsById=new Map(observations.map(o=>[o.id,o]));
  for(const item of local.items){
    const ob=obsById.get(item.observation_id);if(!ob)continue;const ai=aiById.get(ob.id);
    const box=add(E('div',null,'report-meaning-row'),E('strong',ob.test_name),E('p',[ob.value_text,ob.unit,ob.ref_text].filter(Boolean).join(' · '),'dash-muted'));
    if(item.what_it_measures||ai?.what_it_measures)box.append(E('p',item.what_it_measures||ai.what_it_measures));
    box.append(E('strong',L('Why it matters','কেন গুরুত্বপূর্ণ','Keno guruttopurno')),E('p',item.plain_explanation));
    if(item.next_step)box.append(add(E('div',null,'report-result-action'),E('strong',L('What to discuss','কী নিয়ে আলোচনা করবেন','Ki niye alochona korben')),E('p',item.next_step)));
    for(const q of item.questions||[])box.append(E('p',L('Ask your clinician: ','চিকিৎসকের কাছে প্রশ্ন: ','Doctor ke jiggesh korun: ')+q));
    if(!isLocal&&!ob.uncertain&&ai?.plain_explanation&&ai.plain_explanation!==item.plain_explanation)box.append(add(E('div',null,'report-ai-detail'),E('strong',L('AI detail','AI-এর বিস্তারিত','AI er details')),E('p',ai.plain_explanation)));
    if(!isLocal&&!ob.uncertain)for(const q of Array.isArray(ai?.questions)?ai.questions:[])box.append(E('p',L('Ask your clinician: ','চিকিৎসকের কাছে প্রশ্ন: ','Doctor ke jiggesh korun: ')+q));
    out.append(box);
  }
  if(!isLocal&&observations.every(o=>!o.uncertain)&&Array.isArray(data.practical_steps)&&data.practical_steps.length)out.append(add(E('div',null,'report-ai-detail'),E('h3',L('AI suggested general steps','AI-এর সাধারণ পরামর্শ','AI er shadharon poramorsho')),...data.practical_steps.map(t=>E('p',t))));
  if(!isLocal){for(const q of Array.isArray(data.general_questions)?data.general_questions:[])out.append(E('p',L('Ask your clinician: ','চিকিৎসকের কাছে প্রশ্ন: ','Doctor ke jiggesh korun: ')+q));}
  const sources=E('div',null,'report-reference-links');for(const source of local.sources){const a=E('a',source.label);a.href=source.url;a.target='_blank';a.rel='noopener noreferrer';sources.append(a)}
  if(sources.childElementCount)out.append(E('p',L('General educational sources','সাধারণ শিক্ষামূলক সূত্র','Shikkhamulok source'),'dash-muted'),sources);
  if(interpretation.generator)out.append(E('p',interpretation.generator==='demo-sample'?L('Fictional demo · local educational explanation, no AI call','কাল্পনিক ডেমো · স্থানীয় শিক্ষামূলক ব্যাখ্যা, AI কল হয়নি','Fictional demo · local educational explanation, AI call hoyni'):isLocal?L('Basic educational reference explanation','মৌলিক শিক্ষামূলক ব্যাখ্যা','Basic shikkhamulok bekkhya'):L('Local reference + AI-generated educational explanation','স্থানীয় তথ্যসূত্র ও AI-এর শিক্ষামূলক ব্যাখ্যা','Local reference + AI er shikkhamulok bekkhya'),'dash-muted'));
  target.replaceChildren(out)
}
function trendChart(rows){
  const usable=rows.filter(r=>r.collection_date&&r.value_numeric!==null&&r.value_numeric!==undefined&&Number.isFinite(Number(r.value_numeric))&&r.unit&&Number.isFinite(Date.parse(r.collection_date)));
  if(!usable.length)return E('p','No dated numeric results with units are available for charts.','sub');
  const groups=new Map();for(const r of usable){const k=(r.test_code||r.test_name.trim().toLowerCase())+'|'+r.unit;if(!groups.has(k))groups.set(k,[]);groups.get(k).push(r)}
  const pick=select([...groups].map(([k,v])=>[k,v[0].test_name+' ('+v[0].unit+')'])),panel=E('div');
  function draw(){
    const data=(groups.get(pick.value)||[]).slice().sort((a,b)=>a.collection_date.localeCompare(b.collection_date));panel.replaceChildren();
    const nums=data.map(r=>Number(r.value_numeric)),times=data.map(r=>Date.parse(r.collection_date));
    let lo=Math.min(...nums),hi=Math.max(...nums);const pad=Math.max((hi-lo)*.15,Math.abs(lo)*.05,0.1);lo-=pad;hi+=pad;
    const x0=56,x1=328,y0=18,y1=142,minT=Math.min(...times),maxT=Math.max(...times);
    const x=t=>minT===maxT?(x0+x1)/2:x0+(t-minT)/(maxT-minT)*(x1-x0),y=n=>y1-(n-lo)/(hi-lo)*(y1-y0);
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 360 185');svg.setAttribute('role','img');svg.setAttribute('aria-label',data[0].test_name+' trend in '+data[0].unit);svg.style.width='100%';
    const S=(tag,attrs,text)=>{const el=document.createElementNS(svg.namespaceURI,tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,String(v));if(text!=null)el.textContent=text;svg.append(el);return el};
    for(let i=0;i<5;i++){const n=lo+(hi-lo)*i/4,yy=y(n);S('line',{x1:x0,y1:yy,x2:x1,y2:yy,stroke:'#e9e0ef'});S('text',{x:x0-7,y:yy+4,'text-anchor':'end','font-size':10,fill:'#62566e'},Number(n.toPrecision(3)))}
    S('line',{x1:x0,y1:y1,x2:x1,y2:y1,stroke:'#74518a'});
    if(data.length>1)S('polyline',{points:nums.map((n,i)=>x(times[i])+','+y(n)).join(' '),fill:'none',stroke:'#74518a','stroke-width':2.5});
    data.forEach((r,i)=>{const c=S('circle',{cx:x(times[i]),cy:y(nums[i]),r:4,fill:'#74518a'});const tip=document.createElementNS(svg.namespaceURI,'title');tip.textContent=r.collection_date+': '+r.value_text+' '+r.unit;c.append(tip)});
    S('text',{x:x0,y:164,'font-size':10,fill:'#62566e'},data[0].collection_date);
    if(minT!==maxT)S('text',{x:x1,y:164,'text-anchor':'end','font-size':10,fill:'#62566e'},data[data.length-1].collection_date);
    panel.append(svg,E('p','Latest: '+data[data.length-1].value_text+' '+data[0].unit+'. '+(data.length>1?'Trend is descriptive only.':'One measurement; no trend can be inferred.'),'sub'));
    const tab=E('table');tab.style.width='100%';const hdr=E('tr');for(const h of ['Date','Result','Lab interval'])hdr.append(E('th',h));tab.append(add(E('thead'),hdr));const body=E('tbody');for(const r of data){const tr=E('tr');for(const t of [r.collection_date,r.value_text+' '+r.unit,r.ref_text||'Not provided'])tr.append(E('td',t));body.append(tr)}tab.append(body);panel.append(tab)
  }
  pick.onchange=draw;draw();return card('Measured changes over time',field('Test and unit',pick),panel,E('p','Reference ranges can differ between labs; no universal reference band is assumed.','sub'))
}

const pages={};
// Help Center and guided tour (see live-help.js). Media is served from the web app so the
// Android bundle stays small; native builds link to the hosted copies.
const helpAssetBase=nativeMode?'https://ovacare-ai-bd.vercel.app/':'';
let pendingTour=false;
function launchTour(){startTour({lang:uiLanguage})}
function restartTour(){pendingTour=true;if(section==='home'&&host.querySelector('.dash-root')){pendingTour=false;launchTour()}else void open('home')}
function helpOptions(signedIn){return {lang:uiLanguage,open:signedIn?id=>open(id):null,onStartTour:signedIn?restartTour:null,assetBase:helpAssetBase,signedIn,demo:demoMode}}
pages.help=async()=>helpCenter(helpOptions(true));
function helpCard(){const c=dashCard('Help & user guide','help',E('p',tr('Watch the 3-minute walkthrough, download the illustrated manual or replay the guided tour.'),'dash-muted'));const actions=add(E('div',null,'help-card-actions'),button('Open Help Center',()=>open('help')),button('Restart guided tour',restartTour));actions.lastChild.className='secondary';c.append(actions);c.classList.add('help-account-card');return c}

const dashDate=d=>d&&Number.isFinite(Date.parse(d))?new Intl.DateTimeFormat(displayLocale(),{day:'numeric',month:'short',year:'numeric',timeZone:'Asia/Dhaka'}).format(new Date(d)):'Not recorded';
const dayNumber=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)?Date.parse(d+'T00:00:00Z')/86400000:NaN;
const fromDay=n=>new Date(n*86400000).toISOString().slice(0,10);
const dateOfTime=t=>Number.isFinite(Date.parse(t))?new Date(Date.parse(t)+6*3600000).toISOString().slice(0,10):'';
function cycleSummary(records,date){
  const now=dayNumber(date),starts=confirmedStarts(records.map(r=>({...r,explicit:true})),date);
  if(!starts.length)return {day:null,last:null,average:null,next:null,note:'Log the first day of your period to begin tracking.'};
  const last=starts.at(-1),day=now-dayNumber(last)+1;
  const gaps=starts.slice(1).map((s,i)=>dayNumber(s)-dayNumber(starts[i])).slice(-6);
  const model=cycleEstimate(gaps),average=model.mean,consistent=model.estimate!==null;
  const estimate=consistent?fromDay(dayNumber(last)+model.estimate):null;
  const next=estimate&&estimate>=date?estimate:null;
  return {day,last,average,next,note:next?'Approximate date based on your recorded intervals. Not a fertility prediction.':consistent?'The previous estimate has passed. Log your next period when it begins.':'More consistent cycle history is needed for a useful estimate.'}
}
function dashIcon(name){const paths={cycle:'M12 3a9 9 0 1 0 9 9M12 3v4M12 3h4M12 8c-1 2-3 4-3 6a3 3 0 0 0 6 0c0-2-2-4-3-6Z',heart:'M12 20 4.5 12.5a5 5 0 0 1 7.5-6 5 5 0 0 1 7.5 6Z',report:'M6 3h8l4 4v14H6zM14 3v5h4M9 12h6M9 16h6',chat:'M21 11.5a9 9 0 0 1-9 9 10 10 0 0 1-4-.8L3 21l1.3-5A9 9 0 1 1 21 11.5Z M8 12h.01M12 12h.01M16 12h.01',calendar:'M4 6h16v15H4zM8 3v6M16 3v6M4 11h16M8 15h3M14 15h2',water:'M12 3C9 8 6 11 6 15a6 6 0 0 0 12 0c0-4-3-7-6-12Z',moon:'M20 15a8 8 0 0 1-11-11 8.5 8.5 0 1 0 11 11Z',move:'M3 12h4l3-7 4 14 3-7h4',profile:'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4 21v-2a8 8 0 0 1 16 0v2',chart:'M4 4v16h16M7 15l4-5 4 3 5-6',check:'M4 12l5 5L20 6',help:'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .8-1 1.5v.7M12 17h.01'};const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');svg.setAttribute('fill','none');svg.setAttribute('stroke','currentColor');svg.setAttribute('stroke-width','1.7');svg.setAttribute('stroke-linecap','round');svg.setAttribute('stroke-linejoin','round');const path=document.createElementNS(svg.namespaceURI,'path');path.setAttribute('d',paths[name]||paths.heart);svg.append(path);return add(E('span',null,'dash-icon'),svg)}
function dashCard(title,icon,...content){return add(E('section',null,'card dash-card'),add(E('div',null,'dash-card-head'),dashIcon(icon),E('h2',tr(title))),...content)}
function dashAction(title,description,icon,target){const b=button(title,()=>open(target));b.className='dash-action';b.replaceChildren(dashIcon(icon),add(E('span',null,'dash-action-copy'),E('strong',tr(title)),E('small',tr(description))),E('span','›','dash-chevron'));return b}
function dashMetric(title,value,unit,icon){return add(E('div',null,'dash-metric'),add(E('div',null,'dash-metric-title'),dashIcon(icon),E('span',title)),E('h2',value),E('small',unit))}
function bmiScale(bmi,age){const wrap=E('div',null,'dash-bmi');if(bmi===null||age===null||age<20)return wrap;const bar=E('div',null,'dash-bmi-bar');for(const cl of ['low','standard','above','high'])bar.append(E('span',null,'dash-bmi-segment '+cl));const marker=E('span',null,'dash-bmi-marker');marker.style.left=Math.max(1,Math.min(99,(bmi-15)/25*100))+'%';bar.append(marker);const labels=add(E('div',null,'dash-bmi-labels'),E('span','15'),E('span','18.5'),E('span','25'),E('span','30'),E('span','40+'));labels.style.gridTemplateColumns='14fr 26fr 20fr 40fr auto';wrap.append(bar,labels);return wrap}

const moodOptions=[['low','Low','😞'],['uneasy','Uneasy','😕'],['okay','Okay','😐'],['good','Good','🙂'],['great','Great','😊']];
const moodSupport={
  low:{title:'A difficult day deserves care, too.',reply:'You do not have to solve everything today. Choose one small thing that feels manageable, or skip it and come back later.',prompt:'What might be affecting how you feel?',contexts:['stress','sleep','pain','cycle','work_study','relationships','unknown'],actions:['rest_break','reach_out','water_break']},
  uneasy:{title:'Make a little space for yourself.',reply:'Feeling unsettled can have many causes. If you want, notice what is bothering you and choose a gentle activity that feels comfortable.',prompt:'What feels uncomfortable today?',contexts:['stress','sleep','pain','cycle','work_study','relationships','unknown'],actions:['gentle_breathing','rest_break','reach_out']},
  okay:{title:'A steady day is enough.',reply:'You can keep things simple today. A small moment for your wellbeing is worthwhile, even on an ordinary day.',prompt:'Anything influencing your day?',contexts:['sleep','work_study','rest','movement','connection','cycle','unknown'],actions:['water_break','short_walk','rest_break']},
  good:{title:'It is nice to hear you are feeling good.',reply:'Notice what is working for you. You can build on it with a small activity you enjoy, without putting pressure on yourself.',prompt:'What helped you feel good?',contexts:['rest','sleep','movement','connection','work_study','relationships','unknown'],actions:['short_walk','positive_reflection','water_break']},
  great:{title:'Enjoy this good moment!',reply:'If you like, remember what contributed to today. Good days are worth noticing, but you do not need to feel this way every day.',prompt:'What made today feel great?',contexts:['rest','sleep','movement','connection','work_study','relationships','unknown'],actions:['positive_reflection','short_walk','reach_out']}
};
const moodContextLabels={stress:'Stress',sleep:'Sleep',pain:'Physical discomfort',cycle:'Period or cycle',work_study:'Work or study',relationships:'Relationships',rest:'Rest',movement:'Movement',connection:'Time with others',unknown:'Not sure'};
const moodActionLabels={rest_break:['Take a short rest','Find a comfortable place to rest for a few minutes.'],gentle_breathing:['Try slow, comfortable breathing','Breathe gently without forcing or holding your breath. Stop if you feel uncomfortable.'],water_break:['Take a water break','Have a drink if you are thirsty and have no fluid restriction.'],short_walk:['Enjoy a little movement','If you feel well enough, choose a short walk or gentle movement.'],positive_reflection:['Notice one positive moment','Think of one thing you appreciated today.'],reach_out:['Connect with someone','If you want, check in with a trusted person or spend time together.']};
let moodGuideDraft=null;
async function saveMoodPatch(uid,date,patch){
  if(user?.id!==uid)throw Error('Please sign in again.');
  const existing=checked(await db.from('daily_logs').select('id').eq('user_id',uid).eq('log_date',date).maybeSingle());
  if(existing){checked(await db.from('daily_logs').update(patch).eq('user_id',uid).eq('log_date',date).select('id').single());careWeekCache=null;return}
  const result=await db.from('daily_logs').insert({user_id:uid,log_date:date,...patch});
  if(result.error?.code==='23505')checked(await db.from('daily_logs').update(patch).eq('user_id',uid).eq('log_date',date).select('id').single());else checked(result);careWeekCache=null
}
function moodResponse(daily,uid,date){
  const panel=E('div',null,'mood-response');const support=moodSupport[daily?.mood];if(!support)return panel;
  panel.dataset.mood=daily.mood;
  const reply=add(E('div',null,'mood-response-copy'),E('strong',support.title),E('p',support.reply));reply.setAttribute('aria-live','polite');
  const selected=new Set(daily.mood_context||[]),contextRow=E('div',null,'mood-context-row');
  for(const key of [...new Set([...support.contexts,...selected])]){
    if(!moodContextLabels[key])continue;
    const chip=button(moodContextLabels[key],async()=>{if(selected.has(key))selected.delete(key);else{if(selected.size>=8)throw Error('Choose up to eight reasons.');selected.add(key)}for(const c of contextRow.querySelectorAll('button'))c.disabled=true;try{await saveMoodPatch(uid,date,{mood_context:[...selected]});chip.setAttribute('aria-pressed',String(selected.has(key)));note.textContent='Your context is saved.'}catch(e){if(selected.has(key))selected.delete(key);else selected.add(key);throw e}finally{for(const c of contextRow.querySelectorAll('button'))c.disabled=false}});
    chip.className='mood-context-chip';chip.setAttribute('aria-pressed',String(selected.has(key)));contextRow.append(chip)
  }
  const note=E('p','Optional. You can choose more than one or skip.','dash-muted');
  panel.append(reply,E('h3',support.prompt),contextRow,note,E('h3','A small step for today'));
  const actions=E('div',null,'mood-action-list');
  const keys=[...new Set([...(daily.mood_action?[daily.mood_action]:[]),...support.actions])].filter(k=>moodActionLabels[k]);
  for(const key of keys){const [label,description]=moodActionLabels[key],chosen=daily.mood_action===key,done=chosen&&daily.mood_action_done===true;
    const action=button(done?'Completed':chosen?'Mark completed':'Choose',async()=>{await saveMoodPatch(uid,date,{mood_action:key,mood_action_done:chosen?!done:false});notice(done?'Activity reopened.':chosen?'Your wellness activity is complete.':'Your wellness activity is saved.');if(user?.id===uid&&section==='home')await open('home')});
    action.className='mood-action-button';action.setAttribute('aria-label',(done?'Reopen ':chosen?'Complete ':'Choose ')+label);
    actions.append(add(E('div',null,'mood-action-item'+(chosen?' is-selected':'')),add(E('div'),E('strong',label),E('p',description,'dash-muted')),action))
  }
  panel.append(actions);
  const talk=button('Talk to OvaCare',async()=>{moodGuideDraft={uid,text:'I am feeling '+daily.mood+' today. Can you suggest some gentle ways to support my wellbeing?'};await open('guide')});
  talk.className='mood-talk';panel.append(talk,E('p','You can edit the suggested message before sending it to the AI Guide. Nothing is sent automatically.','dash-muted'));
  if(daily.mood==='low'||daily.mood==='uneasy')panel.append(E('p','If difficult feelings persist, worsen, or affect daily life, consider speaking with a qualified health professional. If you feel unsafe, seek immediate local help.','dash-muted'));
  return panel
}
function moodHistory(logs,periods,date,available,periodAvailable){
  const box=dashCard('Weekly mood insights','chart');
  if(!available){box.append(E('p','Mood history could not be loaded.','dash-muted'));return box}
  const end=dayNumber(date),days=Array.from({length:7},(_,i)=>fromDay(end-6+i));
  const data=days.map(d=>({date:d,log:logs.find(l=>l.log_date===d)}));
  const valid=data.filter(x=>moodSupport[x.log?.mood]);const low=valid.filter(x=>['low','uneasy'].includes(x.log.mood)).length;
  const completed=valid.filter(x=>x.log.mood_action_done===true).length;
  const history=E('div',null,'mood-week');
  for(const item of data){const option=moodOptions.find(o=>o[0]===item.log?.mood);const day=new Intl.DateTimeFormat(displayLocale(),{weekday:'short',timeZone:'Asia/Dhaka'}).format(new Date(item.date+'T00:00:00Z'));const cell=add(E('div',null,'mood-week-day'+(option?' recorded':'')),E('small',day),E('span',option?.[2]||'—'),E('small',item.date.slice(-2)));cell.setAttribute('aria-label',item.date+': '+(option?.[1]||'not logged'));history.append(cell)}
  box.append(history,E('p',valid.length+' of 7 days checked in · '+completed+' wellness activities completed','dash-muted'));
  if(valid.length===0)box.append(E('p','Your patterns will appear as you record how you feel. No mood score is assumed.','dash-muted'));
  else if(low>=3)box.append(add(E('div',null,'mood-insight-note'),E('strong','You recorded low or uneasy feelings on '+low+' days.'),E('p','If these feelings keep returning or interfere with daily life, consider talking with a health professional.','dash-muted')));
  else box.append(E('p','These are your own recorded feelings, not a mental-health score.','dash-muted'));
  if(periodAvailable&&valid.length){
    const during=valid.filter(x=>['light','medium','heavy'].includes(x.log?.flow)||periods.some(p=>p.start_date<=x.date&&p.end_date&&p.end_date>=x.date));
    if(during.length)box.append(E('p',during.length+' check-in'+(during.length===1?'':'s')+' coincided with recorded period days. This shows timing only, not a hormonal cause.','dash-muted'));
  }
  return box
}


const conditionLibrary={
 pcos:{name:'PCOS / PMOS',source:'2023 international PCOS guideline',url:'https://academic.oup.com/ejendo/article/189/2/G43/7242362',focus:'Sustainable lifestyle and cycle tracking',food:['Choose balanced meals with vegetables, dal, whole grains and a protein source. Rice and other carbohydrates can be included.','Choose a sustainable eating pattern; no single diet has been shown to be best for everyone with PCOS.'],caution:['Avoid crash diets and claims that supplements or food restrictions cure PCOS.'],routine:['Choose movement you enjoy, as tolerated and within any clinical restrictions.','Record periods and symptoms without assuming every change is due to PCOS.'],review:['Discuss long gaps between periods, metabolic health checks and your individual goals with your clinician.']},
 hypothyroidism:{name:'Underactive thyroid (hypothyroidism)',source:'AACE · hypothyroid treatment',url:'https://www.aace.com/patient-journey/thyroid/planning-and-treatment/hypothyroid-treatment',focus:'Thyroid follow-up and medication routine',food:['Eat a varied, balanced diet. A universal thyroid-specific food ban is not needed.'],caution:['Avoid starting iodine or kelp supplements without professional advice.','If you take levothyroxine, calcium and iron products can interfere with absorption. Ask your pharmacist about separating them and the correct timing of food and medication.'],routine:['Follow your prescribed treatment and record persistent symptoms.'],review:['Ask your clinician when thyroid blood tests are due and whether symptoms or pregnancy plans require a review.']},
 hyperthyroidism:{name:'Overactive thyroid (hyperthyroidism)',source:'NIDDK · hyperthyroidism',url:'https://www.niddk.nih.gov/health-information/endocrine-diseases/hyperthyroidism',focus:'Clinician-led thyroid care',food:['Eat enough varied, nutritious food to meet your needs; discuss unintentional weight loss with your clinician.'],caution:['Avoid high-dose iodine or kelp supplements unless your specialist recommends them.','Do not start a weight-loss or vigorous exercise program while thyroid symptoms are uncontrolled without medical advice.'],routine:['Record symptoms such as palpitations and discuss safe activity with your clinician.'],review:['Arrange thyroid monitoring and review with your treating team. Seek urgent help for severe symptoms such as chest pain, fainting or serious breathing difficulty.']},
 thyroid_unspecified:{name:'Thyroid condition — type not known',source:'American Thyroid Association · complementary care',url:'https://www.thyroid.org/thyroid-disease-cam/',focus:'Clarify the thyroid condition first',food:['Continue a balanced diet unless your clinician has prescribed a specific diet.'],caution:['Do not follow a restrictive thyroid diet or start iodine supplements based only on the word thyroid.'],routine:['Keep your symptoms and thyroid test results organized.'],review:['Ask whether your condition is underactive, overactive or another thyroid disorder. Update this plan when you know.']},
 ovarian_cyst:{name:'Ovarian cyst',source:'NHS · ovarian cyst',url:'https://www.nhs.uk/conditions/ovarian-cyst/',focus:'Symptoms and recommended follow-up',food:['Choose ordinary balanced meals; food is not a substitute for assessment or treatment of an ovarian cyst.'],caution:['Follow any activity restrictions given by your gynecologist. Do not use a diet or supplement as a cyst treatment.'],routine:['Keep ultrasound reports and track pain or changes in symptoms.'],review:['Ask about the type and size of the cyst, whether a repeat scan is needed, and safe activity.'],urgent:'Sudden severe pelvic pain, or abdominal pain with nausea or vomiting, requires urgent medical assessment.'},
 ovarian_mass:{name:'Ovarian mass / tumour',source:'NHS · ovarian cyst assessment',url:'https://www.nhs.uk/conditions/ovarian-cyst/',focus:'Specialist assessment comes first',food:['Follow your treating team’s nutrition advice. The appropriate plan depends on the nature of the mass and any treatment.'],caution:['Do not assume a mass is a simple cyst, PCOS or cancer. Do not use a diet or supplement to try to shrink it.'],routine:['Keep imaging, appointments and clinical instructions together. Do not begin a new exercise plan without checking your restrictions.'],review:['Discuss the imaging findings, next tests and follow-up with your gynecologist or specialist.'],urgent:'Sudden severe pelvic pain, or abdominal pain with nausea or vomiting, requires urgent medical assessment.'},
 endometriosis:{name:'Endometriosis',source:'NHS · endometriosis',url:'https://www.nhs.uk/conditions/endometriosis/',focus:'Track symptoms and clinician-led support',food:['Follow a balanced eating pattern and discuss any symptom-related dietary changes with a qualified professional.'],caution:['Avoid assuming a restrictive diet can cure endometriosis.'],routine:['Record pain, periods and effects on daily activities.'],review:['Discuss persistent symptoms and treatment options with your clinician.']},
 other:{name:'Other health concern',source:'',url:'',focus:'Clarify individual care needs',food:[],caution:[],routine:['Keep a record of symptoms and existing clinical instructions.'],review:['Ask your clinician what nutrition, activity and monitoring advice applies to your condition.']}
};
const careCodes=p=>[...new Set(p.care_condition_codes||[])].filter(k=>Object.hasOwn(conditionLibrary,k));
function carePlanOverview(p,dayProgress=null){
 const codes=careCodes(p),box=dashCard('My personalized care plan','heart');
 box.classList.add('care-plan-overview');
 if(codes.length){box.append(add(E('div',null,'dash-tags'),...codes.map(k=>E('span',conditionLibrary[k].name,'dash-tag'))));box.append(E('p','Your guidance adapts to your selected conditions and clinical restrictions.','dash-muted'))}
 else box.append(E('p','Choose your health conditions to get tailored food guidance, daily habits and follow-up suggestions.','dash-muted'));
 if(dayProgress){const meter=E('progress');meter.max=dayProgress.total;meter.value=dayProgress.done;meter.setAttribute('aria-label','Today’s care progress');box.append(E('p',dayProgress.done+' of '+dayProgress.total+' daily tasks completed','dash-muted'),meter);if(dayProgress.medDue)box.append(E('p',dayProgress.medDue+' medication reminder(s) due and not recorded.','dash-muted'))}box.append(button(codes.length?'View my care plan':'Set up my care plan',()=>{planDateSelection=null;open('plan')}));return box
}
function conditionEditor(p){
 const selected=new Map(careCodes(p).map(k=>[k,(p.care_confirmed_codes||[]).includes(k)?'diagnosed':'suspected'])),options=E('div',null,'condition-select-list');
 const context=select([['unknown','Not sure / prefer not to say'],['none','No known special restrictions'],['pregnancy_possible','Pregnant, possibly pregnant or planning pregnancy'],['clinician_restrictions','My clinician has given me restrictions']],p.care_context||'unknown');
 for(const [code,def] of Object.entries(conditionLibrary)){
   const choice=select([['none','Not selected'],['diagnosed','Diagnosed by my clinician'],['suspected','Suspected / being assessed']],selected.get(code)||'none');
   choice.onchange=()=>{if(choice.value==='none')selected.delete(code);else selected.set(code,choice.value)};
   options.append(field(def.name,choice));
 }
 return card('Your health conditions',E('p','Select all that apply. These are your own reports; OvaCare does not confirm diagnoses.','sub'),options,field('Care context',context),button('Save & generate my plan',async()=>{
   const codes=[...selected.keys()];const confirmed=codes.filter(k=>selected.get(k)==='diagnosed');
   if(codes.includes('thyroid_unspecified')&&(codes.includes('hypothyroidism')||codes.includes('hyperthyroidism')))throw Error('Select the known thyroid type instead of unspecified, or choose only unspecified if you are not sure.');
   const uid=user.id;checked(await db.from('profiles').update({care_condition_codes:codes,care_confirmed_codes:confirmed,care_context:context.value}).eq('id',uid).select('id').single());
   notice('Your personalized care plan is updated.');await open('plan')
 }))
}
function planBlock(title,items){if(!items.length)return null;const list=E('ul',null,'care-plan-list');for(const item of [...new Set(items)])list.append(E('li',item));return add(E('section',null,'care-plan-block'),E('h3',title),list)}

const careFoodChoices=[['unspecified','Choose a food preference'],['mixed','Mixed diet (fish, eggs or meat)'],['vegetarian','Vegetarian (dairy/eggs if suitable)'],['vegan','Plant-based / vegan'],['clinical','Special diet or food allergies — use my own meals']];
const careSafety=p=>{const codes=careCodes(p),pending=codes.some(k=>!(p.care_confirmed_codes||[]).includes(k));return {codes,holdActivity:p.care_context!=='none'||pending||codes.some(k=>['ovarian_mass','ovarian_cyst','hyperthyroidism','thyroid_unspecified','other'].includes(k)),holdMeals:p.care_context!=='none'||pending||codes.some(k=>['ovarian_mass','hyperthyroidism','other'].includes(k))||!['mixed','vegetarian','vegan'].includes(p.care_food_style)}};
const mealsByDay=[
 ['Roti, vegetable bhaji and protein','Rice, dal, mixed vegetables and protein','Seasonal fruit','Vegetable khichuri and protein'],
 ['Oats or chira, fruit and protein','Rice, leafy greens, dal and protein','Roasted chola or fruit','Roti, mixed vegetables and protein'],
 ['Roti, dal and cucumber','Rice, lau or shak, and protein','Seasonal fruit or roasted chola','Rice or roti, vegetables and dal'],
 ['Chira, fruit and protein','Rice, dal, vegetables and protein','Fruit or plain yogurt if suitable','Roti, vegetable curry and protein'],
 ['Roti, vegetable bhaji and protein','Vegetable khichuri with protein','Seasonal fruit','Rice, dal and seasonal vegetables'],
 ['Oats, fruit and protein','Rice, mixed vegetables and protein','Roasted chola or fruit','Roti, dal and vegetable curry'],
 ['Roti, dal and vegetables','Rice, shak and protein','Fruit or roasted chola','Vegetable khichuri with protein']
];
function careDailyPlan(p,date,daily,adapt={}){
 const safety=careSafety(p),day=new Date(date+'T00:00:00Z').getUTCDay(),foods=mealsByDay[day];
 const protein=p.care_food_style==='mixed'?'fish, egg or dal':p.care_food_style==='vegetarian'?'dal, chickpeas or egg if eaten':'dal, chickpeas or tofu';
 const mealItems=['Breakfast','Lunch','Snack (optional)','Dinner'].map((label,i)=>({code:['breakfast','lunch','snack','dinner'][i],label,description:safety.holdMeals?'Log your own suitable meal according to your clinical needs.':foods[i].replace(/protein/g,protein).replace('plain yogurt if suitable',p.care_food_style==='vegan'?'roasted chola':'plain yogurt if suitable')}));
 const lowEnergy=adapt.rest_bias||['low','uneasy'].includes(daily?.mood)||daily?.flow==='heavy'||(daily?.symptoms||[]).some(x=>/pain|cramp|dizz|fatigue/i.test(x));
 const activity=safety.holdActivity?[{code:'care_review',label:'Confirm safe activity with your clinician',description:'Follow your existing clinical instructions. No new exercise target is assigned.'}]:lowEnergy?[{code:'rest',label:'Rest or gentle movement if comfortable',description:'No workout target today. Stop if symptoms worsen.'}]:[{code:'movement',label:day===0||day===3?'Gentle movement or an easy walk':'Comfortable walking or familiar activity',description:'An optional 10–15 minute starting activity if you feel well. Adjust to your abilities; stop if you feel unwell.'}];
 const tasks=[{code:'cycle_log',label:'Check in with your cycle',description:'Record bleeding or symptoms if relevant.'},{code:'sleep_routine',label:'Make time for your usual sleep routine',description:'Choose a comfortable wind-down routine.'}];
 if(safety.codes.some(k=>['pcos','endometriosis','ovarian_cyst','ovarian_mass','other'].includes(k)))tasks.push({code:'symptom_log',label:'Review today’s symptoms',description:'Note changes or concerns for your clinician.'});
 if(safety.codes.some(k=>['hypothyroidism','hyperthyroidism','thyroid_unspecified'].includes(k)))tasks.push({code:'thyroid_review',label:'Check your existing thyroid care instructions',description:'Follow your clinician’s medication and monitoring instructions. Do not change the dose.'});
 if(safety.codes.some(k=>['ovarian_cyst','ovarian_mass'].includes(k)))tasks.push({code:'report_review',label:'Check your specialist follow-up plan',description:'Review any existing scan or appointment instructions; no new test is automatically scheduled.'});
 const why=f=>'Adapted this week: '+f;
 if(adapt.add_sleep_task){const t=tasks.find(x=>x.code==='sleep_routine');if(t){t.label='Wind down at a fixed time tonight';t.description='Screens off 30 minutes before bed. '+why('your logged sleep was short.')}}
 if(adapt.add_med_routine_task)tasks.push({code:'med_routine',label:'Check your medicine reminder time fits your day',description:'Mark doses as you take them. Never change the dose yourself. '+why('several reminders were not marked taken.')});
 if(adapt.add_visit_prep_task)tasks.push({code:'visit_prep',label:'Add your evidence questions to a visit summary',description:why('your evidence profile has questions for your clinician.')});
 if(adapt.light_plan){const keep=new Set(['cycle_log','med_routine']);for(let i=tasks.length-1;i>=0;i--)if(!keep.has(tasks[i].code))tasks.splice(i,1);tasks.forEach(t=>{if(!/Adapted/.test(t.description))t.description+=' '+why('a lighter plan helps you keep going.')})}
 if(adapt.rest_bias&&!safety.holdActivity)activity[0].description+=' '+why('heavy flow, low mood or low energy on several days.');
 return {safety,mealItems,activity,tasks,adapted:Object.values(adapt).some(Boolean)}
}
const careDateRows=async(table,date)=>checked(await db.from(table).select('*').eq('user_id',user.id).eq('log_date',date).limit(500));
const activeMeds=(rows,date)=>rows.filter(r=>(!r.archived_at||date<new Date(Date.parse(r.archived_at)+21600000).toISOString().slice(0,10))&&r.starts_on<=date&&(!r.ends_on||r.ends_on>=date)).sort((a,b)=>String(a.reminder_time).localeCompare(String(b.reminder_time)));
const dhakaClock=()=>new Date(Date.now()+21600000).toISOString().slice(11,16);
function medicationState(row,check,date){const status=check?.status;if(date>today())return 'Upcoming';if(status==='taken'||status==='skipped')return status==='taken'?'Taken':'Skipped (self-reported)';return date<today()?'Not recorded':String(row.reminder_time).slice(0,5)<=dhakaClock()?'Due · not recorded':'Upcoming'}
async function careReminderRows(){const uid=user.id,all=[];for(let offset=0;offset<10000;offset+=500){const q=db.from('medication_reminders').select('*').eq('user_id',uid).order('created_at',{ascending:false});if(typeof q.range!=='function')return checked(await q.limit(1000));const rows=checked(await q.range(offset,offset+499));all.push(...rows);if(rows.length<500)return all}throw Error('Too many medication schedules to load.');}
const careRangeRows=async(table,from,to)=>checked(await db.from(table).select('*').eq('user_id',user.id).gte('log_date',from).lte('log_date',to).limit(1000));
let careWeekCache=null;
async function careWeek(date,p=null){
 if(careWeekCache&&careWeekCache.date===date&&careWeekCache.uid===user?.id&&Date.now()-careWeekCache.at<15000)return careWeekCache.week;
 const from=fromDay(dayNumber(date)-13),[logs,checks,medChecks,meds,periods]=await Promise.all([careRangeRows('daily_logs',from,date),careRangeRows('care_daily_checks',from,date),careRangeRows('medication_checkins',from,date),careReminderRows(),cycleRows('cycle_periods','start_date').catch(()=>[])]);
 const observations=await loadVerifiedEvidence().then(r=>r.rows.filter(o=>o.kind==='lab')).catch(()=>[]);
 let evidence=null;try{evidence=buildEvidenceProfile({periods,logs:await cycleRows('daily_logs','log_date').catch(()=>logs),observations,today:date,profile:{pregnant:p?.care_context==='pregnancy_possible'}})}catch{}
 const week=weeklySummary({logs:logs.filter(l=>!l.is_demo||demoMode),checks,meds,medChecks,today:date,evidence});
 careWeekCache={date,uid:user?.id,at:Date.now(),week};return week
}
async function careDayData(date){const [checks,meds,medChecks,logs]=await Promise.all([careDateRows('care_daily_checks',date),careReminderRows(),careDateRows('medication_checkins',date),careDateRows('daily_logs',date)]);return {checks,meds,medChecks,daily:logs.find(r=>!r.is_demo)||null}}
function careDailyProgress(p,date,data,adapt={}){const plan=careDailyPlan(p,date,data.daily,adapt),items=[...plan.mealItems.filter(x=>x.code!=='snack'),...plan.activity,...plan.tasks];return {done:items.filter(i=>data.checks.some(c=>c.task_code===i.code&&c.completed)).length,total:items.length,medDue:activeMeds(data.meds,date).filter(m=>medicationState(m,data.medChecks.find(c=>c.reminder_id===m.id),date)==='Due · not recorded').length}}
function careChecklistCard(title,icon,items,data,date,refresh,description){
 const uid=user.id,box=dashCard(title,icon,E('p',description,'dash-muted'));box.classList.add('daily-plan-card');
 for(const item of items){const existing=data.checks.find(c=>c.task_code===item.code),label=E('label',null,'daily-plan-item'),cb=input('checkbox');cb.checked=existing?.completed===true;cb.disabled=date>today();cb.setAttribute('aria-label',item.label);cb.onchange=async()=>{if(user?.id!==uid)return;const value=cb.checked;cb.disabled=true;try{await save('care_daily_checks',{log_date:date,task_code:item.code,completed:value,updated_at:new Date().toISOString()},'user_id,log_date,task_code');await refresh()}catch(e){cb.checked=!value;notice(e.message||'Could not save task.',true)}finally{cb.disabled=false}};label.append(cb,add(E('span'),E('strong',item.label),E('small',item.description)));box.append(label)}
 return box
}
function medicationCard(data,date,refresh){
 const uid=user.id,box=dashCard('Medication reminders','calendar',E('p','Reminders only for your existing prescription. Times use Bangladesh time (UTC+6). This app does not recommend medicines or doses.','dash-muted'));
 box.classList.add('daily-plan-card');
 const rows=activeMeds(data.meds,date);
 if(!rows.length)box.append(E('p',tr('No medication reminders scheduled for this day.'),'dash-muted'));
 for(const med of rows){const check=data.medChecks.find(x=>x.reminder_id===med.id),status=medicationState(med,check,date),state=E('span',status,'med-status');state.dataset.due=String(status.startsWith('Due'));state.dataset.medId=med.id;
 const row=add(E('div',null,'med-row'),add(E('div',null,'med-row-top'),E('strong',String(med.reminder_time).slice(0,5)+' · '+med.medication_name),state),E('p',med.prescribed_instructions||'Follow your prescribed instructions.','dash-muted'));
 const set=async status=>{if(user?.id!==uid||date>today())return;await save('medication_checkins',{reminder_id:med.id,log_date:date,status,updated_at:new Date().toISOString()},'user_id,reminder_id,log_date');await refresh()};
 const actions=E('div',null,'med-actions');for(const [value,label] of [['taken','Taken'],['skipped','Skipped'],['not_recorded','Undo entry']]){const b=button(label,()=>set(value));b.className='secondary';b.disabled=date>today();b.setAttribute('aria-pressed',String(check?.status===value));b.setAttribute('aria-label',label+' '+med.medication_name+' '+String(med.reminder_time).slice(0,5));actions.append(b)}
 row.append(actions);
 const archive=button('Stop reminder',async()=>{if(!confirm('Stop future reminders? This does not change your prescription.'))return;checked(await db.from('medication_reminders').update({archived_at:new Date().toISOString()}).eq('id',med.id).eq('user_id',uid).select('id').single());void syncNativeReminders().catch(()=>{});await refresh()});archive.className='med-text-button';if(!med.archived_at)row.append(archive);box.append(row)
 }
 const name=input('text','','Medicine name as prescribed'),instructions=input('text','','Prescribed dose / instructions (optional)'),time=input('time','08:00'),start=input('date',today()),end=input('date','');
 name.maxLength=100;instructions.maxLength=300;
 const form=add(E('details',null,'med-add'),E('summary','+ Add daily medication reminder'),field('Medication name',name),field('Prescribed instructions',instructions),field('Reminder time (Bangladesh)',time),field('Start date',start),field('End date (optional)',end),button('Add reminder',async()=>{if(user?.id!==uid)return;if(!name.value.trim()||!time.value||!start.value||end.value&&end.value<start.value)throw Error('Enter a medicine name, time and valid dates.');if(data.meds.filter(m=>!m.archived_at).length>=30)throw Error('Up to 30 active reminders are supported.');await insert('medication_reminders',{medication_name:name.value.trim(),prescribed_instructions:instructions.value.trim(),reminder_time:time.value,starts_on:start.value,ends_on:end.value||null});notice('Medication reminder saved.');void syncNativeReminders().catch(()=>{});await refresh()}));
 box.append(form,E('p','Add a separate reminder for each prescribed daily time. Not recorded does not mean missed. If a dose is missed, check the medicine leaflet or ask a pharmacist; never take an extra dose based on this app.','dash-muted'),E('p','Phone notifications are optional. Enable them in Account; delivery is best effort.','dash-muted'));
 const link=E('a','Medication safety: missed or delayed doses');link.href='https://sps.nhs.uk/articles/advising-on-missed-or-delayed-doses-of-medicines/';link.target='_blank';link.rel='noopener noreferrer';box.append(link,button('Check medicine & supplement safety',()=>open('supplements')));return box
}

const mealSignature=p=>JSON.stringify([p.care_food_style||'unspecified',p.meal_budget||'affordable',p.meal_allergy_status||'unknown',[...(p.meal_avoid||[])].sort(),p.care_context||'unknown',[...(p.care_condition_codes||[])].sort(),[...(p.care_confirmed_codes||[])].sort()]);
const mealEligible=p=>!careSafety(p).holdMeals&&p.meal_allergy_status==='none'&&!careCodes(p).includes('thyroid_unspecified');
const mealAvoidChoices=[['rice','Rice'],['wheat','Wheat / roti'],['egg','Egg'],['fish','Fish'],['chicken','Chicken'],['dairy','Dairy'],['soy','Soy / tofu'],['lentils','Lentils / dal'],['chickpeas','Chickpeas / chola'],['oats','Oats']];
function mealPrefs(p,refresh){
 const uid=user.id,box=E('details',null,'med-add meal-prefs');
 const budget=select([['affordable','Affordable'],['moderate','Moderate'],['flexible','Flexible']],p.meal_budget||'affordable'),allergy=select([['unknown','Not sure / not answered'],['none','No known food allergies or prescribed diet'],['allergy_or_special_diet','Food allergy or medically prescribed diet']],p.meal_allergy_status||'unknown');
 const chosen=new Set(p.meal_avoid||[]),group=E('div',null,'meal-avoid-options');
 for(const [key,label] of mealAvoidChoices){const c=input('checkbox');c.checked=chosen.has(key);c.onchange=()=>{if(c.checked)chosen.add(key);else chosen.delete(key)};group.append(add(E('label',null,'meal-avoid-chip'),c,E('span',label)))}
 box.append(E('summary',tr('Meal preferences & budget')),field('Budget preference',budget),field('Food allergy / special diet',allergy),E('p','Foods you prefer not to eat (not an allergy checker).','dash-muted'),group,button('Save meal preferences',async()=>{if(user?.id!==uid)return;checked(await db.from('profiles').update({meal_budget:budget.value,meal_allergy_status:allergy.value,meal_avoid:[...chosen]}).eq('id',uid).select('id').single());notice('Meal preferences saved.');await refresh()}));return box
}
async function savedMealPlan(date,p){const result=checked(await db.from('personal_meal_plans').select('meals,profile_signature,provider').eq('user_id',user.id).eq('log_date',date).maybeSingle());return result&&result.profile_signature===mealSignature(p)&&mealEligible(p)?result:null}
function mealAiControls(p,date,plan,refresh,billing){
 const uid=user.id,box=E('div',null,'meal-ai-controls');const max=fromDay(dayNumber(today())+6);
 if(billing?.plan!=='plus'){box.append(upgradePrompt('Personalized AI meals','Plus creates meals from your preferences and health context. Basic wellness and previously saved meals remain available.'));return box}
 if(!mealEligible(p)){box.append(E('p','Complete food preferences and confirm whether you have allergies or a prescribed diet. If clinical restrictions apply, use your own clinician-approved meals.','dash-muted'));return box}
 if(date<today()||date>max){box.append(E('p','Past plans can be viewed if saved. Generate meals for today or the next six days.','dash-muted'));return box}
 const consent=input('checkbox');consent.setAttribute('aria-label','Allow limited AI meal personalization');const explain=add(E('label',null,'meal-consent'),consent,E('span','Allow Gemini or Groq to receive my selected conditions, age range, food preferences and budget for meal generation. No name, contact details, medical reports or exact measurements are shared.'));
 const status=E('p','','dash-muted');status.setAttribute('role','status');
 const generate=button(plan?'Generate a different meal plan':'Generate my meal plan',async()=>{if(user?.id!==uid)return;if(!consent.checked)throw Error('Choose whether to share limited preferences first.');status.textContent='Generating your personalized meals…';try{const result=await api('meal-plan',{date,consent:true,regenerate:!!plan});status.textContent=result.provider==='demo-sample'?'Sample meal plan saved locally.':result.provider==='catalog'?'AI unavailable. A filtered food-catalog plan was saved.':'Your AI meal plan was saved.';notice(status.textContent);await refresh()}catch(e){status.textContent=e.message||'Could not generate your plan.';notice(status.textContent,true)}});
 generate.className='button meal-generate';box.append(explain,generate,status);return box
}

let planDateSelection=null;
async function buildDailyCare(p){
 const uid=user.id,date=planDateSelection?.uid===uid?planDateSelection.date:today(),data=await careDayData(date),week=date===today()?await careWeek(date,p).catch(()=>null):null,adapt=week?.adapt||{},plan=careDailyPlan(p,date,data.daily,adapt),aiPlan=await savedMealPlan(date,p).catch(()=>null),progress=careDailyProgress(p,date,data,adapt),section=E('section',null,'daily-care-section');
 const refresh=async()=>{if(user?.id===uid&&document.body.dataset.section==='plan'){const fresh=await buildDailyCare(await getProfile());if(section.isConnected)section.replaceWith(fresh)}};
 const dateInput=input('date',date);dateInput.max=fromDay(dayNumber(today())+6);dateInput.onchange=async()=>{if(!dateInput.value||dateInput.value>dateInput.max){dateInput.value=date;return}planDateSelection={uid,date:dateInput.value};try{await refresh()}catch(e){notice(e.message,true)}};
 const style=select(careFoodChoices,p.care_food_style||'unspecified');style.onchange=async()=>{const prior=p.care_food_style||'unspecified';style.disabled=true;try{checked(await db.from('profiles').update({care_food_style:style.value}).eq('id',uid).select('id').single());await refresh()}catch(e){style.value=prior;notice(e.message,true)}finally{style.disabled=false}};
 const meter=E('progress');meter.max=progress.total;meter.value=progress.done;meter.setAttribute('aria-label','Daily care task progress');const dueStatus=E('p',progress.medDue?progress.medDue+' medication reminder(s) due and not recorded.':'No medication reminders currently due and unrecorded.','dash-muted');dueStatus.setAttribute('aria-live','polite');
 const header=dashCard('Daily care plan','check',add(E('div',null,'daily-plan-head'),add(E('div'),E('strong',progress.done+' of '+progress.total+' daily tasks completed'),E('p','Optional wellness goals, not a health score.','dash-muted')),field('Plan date',dateInput)),meter,dueStatus);
 const billing=await getBilling().catch(()=>null);const displayMeals=plan.mealItems.map(item=>{const generated=aiPlan?.meals?.[item.code];return {...item,description:generated?.meal?generated.meal+' · '+generated.note:mealEligible(p)?(billing?.plan==='plus'?'Generate your personalized meal to see today’s suggestion.':(p.meal_avoid||[]).length?'Choose a balanced meal fitting your food exclusions.':item.description):'Log your own suitable meal according to your clinical needs.'}});const meal=careChecklistCard('Daily meal plan','heart',displayMeals,data,date,refresh,mealEligible(p)?'Personalized Bangladeshi meal ideas from a constrained food catalog. These are not a prescribed diet.': 'Individual meal examples are paused until your food preferences and clinical needs are clear. You can still record your own meals.');
 meal.insertBefore(field('Food preference',style),meal.children[2]||null);meal.insertBefore(mealPrefs(p,refresh),meal.children[3]||null);meal.insertBefore(mealAiControls(p,date,aiPlan,refresh,billing),meal.children[4]||null);if(aiPlan)meal.insertBefore(E('p',aiPlan.provider==='demo-sample'?'Simulated meal example · no AI call':aiPlan.provider==='gemini'?'Generated with Gemini · validated food choices':aiPlan.provider==='groq'?'Generated with Groq · validated food choices':'Filtered catalog fallback · AI unavailable','dash-muted'),meal.children[5]||null);
 if(plan.safety.codes.includes('pcos'))meal.append(E('p','PCOS: there is no single best diet. Choose a sustainable balanced eating pattern; rice does not need to be eliminated.','dash-muted'));
 if(plan.safety.codes.some(k=>['hypothyroidism','hyperthyroidism','thyroid_unspecified'].includes(k)))meal.append(E('p','Thyroid: follow your medication-specific food instructions from your clinician or pharmacist. Avoid self-prescribed iodine supplements.','dash-muted'));
 const nutrition=E('a','Balanced nutrition guidance');nutrition.href='https://www.nhs.uk/live-well/eat-well/food-guidelines-and-food-labels/the-eatwell-guide/';nutrition.target='_blank';nutrition.rel='noopener noreferrer';meal.append(nutrition);
 const movement=careChecklistCard('Exercise & movement','move',plan.activity,data,date,refresh,plan.safety.holdActivity?'Your clinical restrictions or uncertain conditions take priority.':'Choose activity only when comfortable; skip if unwell, and follow any clinical restrictions.');
 const task=careChecklistCard('Daily health tasks','check',plan.tasks,data,date,refresh,'Small practical actions based on your selected conditions. Tasks reset by date; history stays saved.');task.append(button('Open cycle & symptom tracker',()=>open('cycle')),button('Manage clinician follow-ups',()=>open('care')));
 section.append(header);if(week)section.append(weeklyCard(week,true));section.append(add(E('div',null,'daily-plan-grid'),meal,movement,medicationCard(data,date,refresh),task));
 const ticker=setInterval(()=>{if(!section.isConnected||user?.id!==uid){clearInterval(ticker);return}for(const el of section.querySelectorAll('[data-med-id]')){const med=data.meds.find(m=>m.id===el.dataset.medId);if(!med)continue;const state=medicationState(med,data.medChecks.find(c=>c.reminder_id===med.id),date);if(el.textContent!==state)el.textContent=state;el.dataset.due=String(state.startsWith('Due'))}const n=careDailyProgress(p,date,data,adapt).medDue;const next=n?n+' medication reminder(s) due and not recorded.':'No medication reminders currently due and unrecorded.';if(dueStatus.textContent!==next)dueStatus.textContent=next},30000);
 return section
}

pages.plan=async()=>{
 const p=await getProfile(),codes=careCodes(p),confirmed=new Set(p.care_confirmed_codes||[]),confirmedCodes=codes.filter(k=>confirmed.has(k)),pending=codes.filter(k=>!confirmed.has(k)),conditions=confirmedCodes.map(k=>conditionLibrary[k]);
 const restricted=p.care_context!=='none'||codes.some(k=>['ovarian_mass','ovarian_cyst','hyperthyroidism','other'].includes(k))||(codes.includes('hypothyroidism')&&codes.includes('hyperthyroidism'));
 const root=E('div',null,'care-plan-root');
 const head=add(E('section',null,'dash-hero'),add(E('div',null,'dash-hero-copy'),E('p','TAILORED TO YOUR HEALTH PROFILE','dash-eyebrow'),E('h2',tr('My care plan')),E('p','Practical guidance, not an automated diagnosis or treatment prescription.')));
 root.append(head);
 const summary=dashCard('Your care priorities','heart');
 if(codes.length){
   for(const code of codes)summary.append(add(E('div',null,'care-condition-summary'),dashIcon('heart'),add(E('div'),E('strong',conditionLibrary[code].name),E('p',confirmed.has(code)?'Clinician diagnosis reported by you':'Suspected / under assessment','dash-muted'),E('p',confirmed.has(code)?conditionLibrary[code].focus:'Clarify this concern with a clinician.','dash-muted'))));
 }else summary.append(E('p','No conditions selected yet. Add a condition below to personalize your plan.','dash-muted'));
 if(pending.length)summary.append(E('p','Condition-specific guidance is limited to conditions you report as clinician-diagnosed. Suspected conditions get follow-up guidance, not treatment recommendations.','dash-muted'));
 if(codes.includes('hypothyroidism')&&codes.includes('hyperthyroidism'))summary.append(E('p','Both thyroid types are selected. Ask your clinician which currently applies before following condition-specific advice.','dash-muted'));
 const thyroidConflict=codes.includes('hypothyroidism')&&codes.includes('hyperthyroidism');
 const active=thyroidConflict?conditions.filter(c=>c!==conditionLibrary.hypothyroidism&&c!==conditionLibrary.hyperthyroidism):conditions;
 const food=active.flatMap(c=>c.food),caution=active.flatMap(c=>c.caution),routine=active.flatMap(c=>c.routine),review=active.flatMap(c=>c.review);
 if(restricted){routine.splice(0,routine.length,...routine.filter(t=>!/^Choose movement/.test(t)));if(codes.length)routine.unshift('Check with your clinician before starting a new exercise or weight-management plan; follow existing restrictions.')}
 if(codes.includes('ovarian_mass')||p.care_context==='pregnancy_possible'){food.splice(0,food.length,...food.filter(t=>!/^Choose a sustainable eating pattern/.test(t)));caution.unshift('Your specialist’s individual nutrition and activity instructions take priority over general wellness suggestions.')}
 if(pending.length)review.push('Discuss the suspected conditions with a clinician before adopting condition-specific restrictions.');
 if(thyroidConflict)review.push('Clarify the current thyroid diagnosis and any treatment-specific instructions.');
 if(!codes.length)food.push('Start with varied, balanced meals and discuss any individual restrictions with a clinician.');
 const plan=dashCard('Your tailored guidance','check',planBlock('Food to include / eating habits',food),planBlock('What to avoid or check first',caution),planBlock('Daily routine',routine),planBlock('Tests and follow-up to discuss',review));
 plan.append(E('p','No medication doses, automatic test schedules, cure claims or universal food bans. Changes to treatment require your clinician.','dash-muted'),button('Plan a clinician-recommended follow-up',()=>open('care')));
 const urgent=[...new Set(codes.map(k=>conditionLibrary[k].urgent).filter(Boolean))];if(urgent.length){const urgentCard=dashCard('When to seek urgent help','heart',...urgent.map(t=>E('p',t)));urgentCard.classList.add('care-plan-urgent');root.append(urgentCard)}
 const sources=dashCard('Guidance sources','report');
 for(const code of codes){const def=conditionLibrary[code];if(!def.url)continue;const link=E('a',def.source);link.href=def.url;link.target='_blank';link.rel='noopener noreferrer';sources.append(link)}
 if(!codes.length)sources.append(E('p','Condition-specific references appear once selected.','dash-muted'));
 const daily=await buildDailyCare(p).catch(e=>dashCard('Daily care plan unavailable','heart',E('p',e.message,'dash-muted'),button('Retry care plan',()=>open('plan'))));root.append(summary,daily,add(E('div',null,'care-plan-grid'),plan,conditionEditor(p)),sources,E('p','Educational plan based on selected conditions, not a clinical treatment plan. Clinical review is required before public release.','dash-footer'));return root
};

pages.home=async()=>{
  const uid=user.id,date=today(),[p,logResult,periodResult,reportResult,taskResult]=await Promise.all([getProfile(),...['daily_logs','cycle_periods','reports','care_tasks'].map((t,i)=>(i<2?cycleRows(t,['log_date','start_date'][i]):own(t,['log_date','start_date','created_at','due_at'][i])).then(data=>({data:data.filter(x=>!x.is_demo),ok:true})).catch(()=>({data:[],ok:false})))]);
  const logs=logResult.data,periods=periodResult.data,reports=reportResult.data,tasks=taskResult.data;
  const age=ageYears(p.date_of_birth),bmi=bmiOf(p.height_cm,p.weight_kg),daily=logs.find(x=>x.log_date===date)||null,cycle=realCycleSummary(logs,periods,date);
  const planned=tasks.filter(t=>t.status==='planned'&&Number.isFinite(Date.parse(t.due_at))).sort((a,b)=>Date.parse(a.due_at)-Date.parse(b.due_at));
  const overdue=planned.filter(t=>Date.parse(t.due_at)<Date.now()),upcoming=planned.filter(t=>Date.parse(t.due_at)>=Date.now());
  const pending=reports.filter(r=>r.status==='needs_review'),verified=reports.filter(r=>r.status==='verified'),recent=reports.slice().sort((a,b)=>String(b.created_at).localeCompare(String(a.created_at)))[0];
  const dayData=await careDayData(date).catch(()=>null);const week=await careWeek(date,p).catch(()=>null);const dayProgress=dayData?careDailyProgress(p,date,dayData,week?.adapt||{}):null;
  const first=p.display_name.trim().split(/\s+/)[0];
  const root=E('div',null,'dash-root');
  const header=add(E('section',null,'dash-hero'),add(E('div',null,'dash-hero-copy'),E('p',dashDate(date),'dash-eyebrow'),E('h2',tr('Welcome, ')+p.display_name),E('p',tr('Your health, one day at a time.'))),add(E('div',null,'dash-avatar'),E('span',Array.from(first)[0]?.toUpperCase()||'O')));
  root.append(header);
  if([logResult,periodResult,reportResult,taskResult].some(r=>!r.ok))root.append(add(E('div',null,'dash-note'),E('p','Some records could not be loaded. Unavailable data is not shown as zero.'),button('Refresh dashboard',()=>open('home'))));
  const profile= dashCard('Your body metrics','profile',add(E('div',null,'dash-metrics'),dashMetric('Height',String(p.height_cm)+' cm','', 'profile'),dashMetric('Weight',String(p.weight_kg)+' kg','','heart'),dashMetric('BMI',bmi===null?'—':bmi.toFixed(1)+' kg/m²','','chart')),E('p',bmi===null?'Measurements unavailable':bmiCategory(bmi,age),'dash-bmi-status'),bmiScale(bmi,age),E('p','Age '+(age??'not recorded')+' · BMI is a screening measure, not a diagnosis. Pregnancy and individual factors affect interpretation.','dash-muted'),button('Update height & weight',()=>open('account')));
  const outlook=cycleOutlook(cycle.episodes.filter(e=>e.explicit||dayNumber(e.end_date)-dayNumber(e.start_date)>=1).map(e=>e.start_date),date,dashDate,uiLanguage),reg=regularity(cycleGaps(cycle.episodes.map(e=>e.start_date)));
  const cycleCard=dashCard('Your cycle','cycle',add(E('div',null,'dash-cycle-main'),add(E('div',null,'dash-cycle-ring'+(periodResult.ok&&cycle.day!==null?' has-day':'')),E('span',periodResult.ok&&cycle.day!==null?'Cycle day':'Cycle'),E('strong',periodResult.ok&&cycle.day!==null?String(cycle.day):'—')),add(E('div',null,'dash-cycle-details'),E('p',tr('Last period'),'dash-muted'),E('strong',periodResult.ok?dashDate(cycle.last):'Unavailable'),E('p',outlook.kind==='window'||outlook.kind==='overdue'?'Next period':tr('Next period (estimate)'),'dash-muted'),E('strong',!periodResult.ok?'Unavailable':outlook.kind==='estimate'?'Around '+dashDate(outlook.date):outlook.kind==='window'?dashDate(outlook.from)+' – '+dashDate(outlook.to):outlook.kind==='overdue'?'Later than usual':'Not enough history'),reg.level!=='unknown'?E('span',reg.label,'cycle-reg-chip cycle-reg-'+reg.level):null)),(!periodResult.ok||['none','insufficient','overdue','passed'].includes(outlook.kind))?E('p',!periodResult.ok?'Cycle records could not be loaded.':outlook.kind==='none'?cycle.note:outlook.short,'dash-muted'):null,button('Open cycle tracker',()=>open('cycle')));
  const moodGroup=E('div',null,'dash-moods');moodGroup.setAttribute('role','group');moodGroup.setAttribute('aria-label','Today’s mood');const moodStatus=E('p',!logResult.ok?'Could not load today’s check-in.':daily?.mood?'Today’s mood is saved.':'Choose how you feel. Your check-in is private.','dash-muted');moodStatus.setAttribute('aria-live','polite');
  for(const [value,label,emoji] of [['low','Low','😞'],['uneasy','Uneasy','😕'],['okay','Okay','😐'],['good','Good','🙂'],['great','Great','😊']]){
    const b=button(label,async()=>{if(user?.id!==uid)throw Error('Please sign in again.');if(!logResult.ok)throw Error('Refresh the dashboard before saving.');for(const m of moodGroup.querySelectorAll('button'))m.disabled=true;try{
      await saveMoodPatch(uid,date,daily?.mood===value?{mood:value}:{mood:value,mood_context:[],mood_action:null,mood_action_done:false});
      if(user?.id===uid&&section==='home'){notice('Today’s mood saved.');await open('home')}
    }finally{for(const m of moodGroup.querySelectorAll('button'))m.disabled=false}});
    b.className='dash-mood';b.setAttribute('aria-label',label);b.setAttribute('aria-pressed',String(daily?.mood===value));const face=E('span',emoji,'dash-emoji');face.setAttribute('aria-hidden','true');b.replaceChildren(face,E('span',label));moodGroup.append(b)
  }
  const mood=dashCard('Mood support','heart',add(E('div',null,'home-mood-controls'),E('p',tr('How is your mood right now?'),'dash-muted'),moodGroup,moodStatus,button('Log symptoms & wellness',()=>open('cycle'))),logResult.ok?moodResponse(daily,uid,date):null);mood.id='home-mood-support';
  const wellness=dashCard('Today’s wellness','water',add(E('div',null,'dash-metrics'),dashMetric('Water',daily?.water_glasses!=null?String(daily.water_glasses):'—','glasses','water'),dashMetric('Sleep',daily?.sleep_hours!=null?String(daily.sleep_hours):'—','hours','moon'),dashMetric('Movement',daily?.activity_minutes!=null?String(daily.activity_minutes):'—','minutes','move')),E('p',logResult.ok?'Only your own entries appear here. A dash means not logged.':'Wellness data unavailable.','dash-muted'),button('Update wellness log',()=>open('cycle')));
  const care=dashCard('Upcoming care','calendar');
  if(!taskResult.ok)care.append(E('p','Follow-up records unavailable.','dash-muted'));else{
    const tags=add(E('div',null,'dash-tags'),E('span',overdue.length+' overdue',overdue.length?'dash-tag dash-tag-warn':'dash-tag'),E('span',upcoming.filter(t=>dateOfTime(t.due_at)===date).length+' later today','dash-tag'),E('span',upcoming.length+' upcoming','dash-tag'));
    care.append(tags);
    if(!planned.length)care.append(E('p','No planned appointments or tests. Add a follow-up when you need one.','dash-muted'));
    for(const t of [...overdue,...upcoming].slice(0,3))care.append(add(E('div',null,'dash-care-item'),dashIcon('calendar'),add(E('div'),E('strong',t.title),E('p',new Intl.DateTimeFormat(displayLocale(),{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Dhaka'}).format(new Date(t.due_at))+' · '+(Date.parse(t.due_at)<Date.now()?'Overdue':t.kind.replaceAll('_',' ')),'dash-muted'))));
  }
  care.append(button('Manage follow-ups',()=>open('care')));
  const reportsCard=dashCard('Medical reports','report');
  if(!reportResult.ok)reportsCard.append(E('p','Reports could not be loaded.','dash-muted'));else{
    reportsCard.append(add(E('div',null,'dash-tags'),E('span',verified.length+' verified','dash-tag'),E('span',pending.length+' need review',pending.length?'dash-tag dash-tag-warn':'dash-tag')));
    if(recent)reportsCard.append(E('p','Latest report: '+recent.title),E('p',String(recent.status).replaceAll('_',' ')+' · '+dashDate(recent.created_at),'dash-muted'));else reportsCard.append(E('p','Upload a report to organize your results. No reports yet.','dash-muted'));
  }
  reportsCard.append(button('Open medical reports',()=>open('reports')),button('View verified timeline',()=>open('timeline')));
  const concerns=dashCard('My health concerns','heart');
  if(p.health_concerns?.length)concerns.append(add(E('div',null,'dash-tags'),...p.health_concerns.map(c=>E('span',c,'dash-tag'))));else concerns.append(E('p','No health concerns added. You can add any symptoms or existing diagnoses in your profile.','dash-muted'));
  concerns.append(E('p','Self-reported information, not a diagnosis.','dash-muted'),button('Edit health profile',()=>open('account')));
  profile.classList.add('dash-profile-card');cycleCard.classList.add('dash-cycle-card');mood.classList.add('dash-mood-card');wellness.classList.add('dash-wellness-card');
  const actions=add(E('section',null,'dash-actions-section'),E('h2','Explore your health'),add(E('div',null,'dash-actions'),dashAction('Ask OvaCare','English · বাংলা · Banglish','chat','guide'),dashAction('Scan a report','Upload and verify results','report','reports'),dashAction('PCOS screening','Understand symptom patterns','heart','assessment'),dashAction('Find a doctor','Search by area & specialty','profile','doctors'),dashAction('Plan follow-up','Appointments and tests','calendar','care'),dashAction('Health analytics','See your recorded trends','chart','analytics'),dashAction('Supplement safety','Review known interactions','heart','supplements')));
  const membership=await getBilling().catch(()=>null);
  const nextCare=dashCard('Next care','calendar');nextCare.classList.add('home-next-care');const dueMeds=dayData?activeMeds(dayData.meds,date).filter(m=>!dayData.medChecks.some(c=>c.reminder_id===m.id&&['taken','skipped'].includes(c.status))):[];
 if(dueMeds.length){nextCare.append(E('strong',dueMeds[0].medication_name),E('p','Reminder · '+String(dueMeds[0].reminder_time).slice(0,5),'dash-muted'),button('Medication reminders',()=>open('plan')))}
 if(planned.length){const t=[...overdue,...upcoming][0];nextCare.append(E('strong',t.title),E('p',new Intl.DateTimeFormat(displayLocale(),{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Dhaka'}).format(new Date(t.due_at)),'dash-muted'),button('Follow-up',()=>open('care')))}
 if(!dueMeds.length&&!planned.length)nextCare.append(E('p',!dayData||!taskResult.ok?'Some reminder records could not be loaded.':'No pending care reminders found today.','dash-muted'),button('Plan follow-up',()=>open('care')));
 if(reportResult.ok&&pending.length){const pendingRow=add(E('div',null,'home-next-report'),E('strong',uiLanguage==='bn'?pending.length+'টি রিপোর্ট যাচাই দরকার':pending.length+(pending.length===1?' report needs review':' reports need review')),E('small',uiLanguage==='bn'?'যাচাই করা ফল আপনার ভিজিট সারাংশে যোগ হবে।':'Confirmed values can inform your visit summary.','dash-muted'),button(uiLanguage==='bn'?'রিপোর্ট যাচাই করুন':'Review pending reports',()=>{reportFilterSelection={uid,status:'needs_review'};return open('reports')}));nextCare.append(pendingRow)}
 const toolGroups=[['Track every day',[['Cycle & check-ins','Flow, mood and symptoms','cycle','cycle'],['Your trends','Analytics over time','chart','analytics'],['Lab timeline','Confirmed results over time','report','timeline']]],['Understand your health',[['PCOS screening','Review symptoms','check','assessment'],['Scan a report','Upload and verify results','report','reports'],['Ask OvaCare','Answers with sources','chat','guide']]],['Get care and stay well',[['Find a doctor','By neighborhood','profile','doctors'],['Daily care plan','Tasks, meals and reminders','heart','plan'],['Medicine check','Identify & screen interactions','water','supplements']]]];const quick=add(E('div',null,'home-tool-groups'),...toolGroups.map(([title,items])=>add(E('section',null,'home-tool-group'),E('h3',tr(title)),add(E('div',null,'home-tool-list'),...items.map(([t,d,i,target])=>dashAction(t,d,i,target))))));const visitAction=visitSummaryButton();visitAction.classList.add('home-visit-action');visitAction.setAttribute('aria-label',tr('Doctor Visit Summary'));visitAction.replaceChildren(dashIcon('report'),add(E('span',null,'dash-action-copy'),E('strong',tr('Doctor Visit Summary')),E('small',tr('Bring your health history to your consultation'))),E('span','›','dash-chevron'));
 const more=add(E('details',null,'home-details'),E('summary',tr('More health details')),add(E('div',null,'home-expanded'),add(E('section',null,'home-tools'),E('h2',tr('Your health tools')),quick,visitAction),profile,wellness,carePlanOverview(p,dayProgress),moodHistory(logs,periods,date,logResult.ok,periodResult.ok),care,reportsCard,concerns,actions));
 const memberStrip=add(E('div',null,'home-membership billing-overview'),E('strong',membership?.plan==='plus'?'OvaCare Plus':membership?'OvaCare Free':'Membership unavailable'),membership?E('small',membership.usage.chat_used+' / '+membership.usage.chat_limit+' AI messages today'):null,button(membership?.plan==='plus'?'Manage subscription':'See plans',()=>open('subscription')));const evCard=homeEvidenceCard(p,logs,periods,periodResult.ok&&logResult.ok,membership?.plan==='plus');
 more.querySelector('.home-expanded').prepend(evCard);
 const openTodayCheckin=()=>logResult.ok?openCheckIn(uid,date,daily,()=>open('home')):open('home');
 if(demoMode&&!walkthroughMode){const link=E('a','Open Sara’s guided walkthrough','secondary doctor-link');const u=new globalThis.URL(location.href);u.searchParams.set('walkthrough','1');u.hash='home';link.href=u.href;root.append(card('Guided product demo',E('p','Start a separate fictional case with step-by-step navigation and sample visit summary.','dash-muted'),link))}
 root.append(checkInBar(uid,date,daily,logs,()=>open('home'),logResult.ok));root.append(add(E('div',null,'home-priority home-care-grid home-today'),cycleCard,nextCare));
 const qa=(label,sub,icon,go)=>{const b=add(E('button',null,'home-quick-action'),dashIcon(icon),add(E('span'),E('strong',tr(label)),E('small',tr(sub))));b.type='button';b.onclick=go;return b};
 const sos=E('a',uiLanguage==='bn'?'জরুরি? ৯৯৯-এ কল করুন':'Emergency? Call 999','home-sos');sos.href='tel:999';
 root.append(add(E('section',null,'home-quick-section'),E('h2',tr('Quick actions')),add(E('div',null,'home-quick-actions'),qa('Log period','Start, end or a missed one','cycle',()=>{cycleTab='log';return open('cycle')}),qa('Scan a report','Photo or PDF','report',()=>open('reports')),qa('Ask OvaCare','English · বাংলা · Banglish','chat',()=>open('guide')),qa('Talk to a doctor','Book a consultation','profile',()=>open('consult'))),sos));
 if(week)root.append(weeklyCard(week,false,{checkin:openTodayCheckin,mood:()=>{mood.scrollIntoView({block:'start'});moodGroup.querySelector('button')?.focus({preventScroll:true})}}));
 else root.append(dashCard(uiLanguage==='bn'?'সাপ্তাহিক সারাংশ':'Your week','chart',E('p',uiLanguage==='bn'?'সারাংশ লোড হয়নি। আপনার রেকর্ড অপরিবর্তিত আছে।':'Weekly summary unavailable. Your records are unchanged.','dash-muted'),button('Refresh dashboard',()=>open('home'))));
 const helpStrip=add(E('section',null,'home-help-strip'),helpIcon('help','home-help-icon'),add(E('div',null,'home-help-copy'),E('strong',tr('New to OvaCare?')),E('span',tr('Take the 1-minute tour or open the user guide any time.'),'dash-muted')),add(E('div',null,'home-help-actions'),button('Take the tour',restartTour),button('Help & user guide',()=>open('help'))));helpStrip.querySelector('.home-help-actions').firstChild.className='secondary';helpStrip.querySelector('.home-help-actions').lastChild.className='link-button';
 root.append(mood,memberStrip,more,helpStrip,E('p',tr('Educational support, not a diagnosis.'),'dash-footer'));
  return root
};

/* 30-second daily check-in: one sheet, values match the daily_logs constraints. Safety-screens the note. */
function openCheckIn(uid,date,daily,onSaved){
 const bn=uiLanguage==='bn',dlg=E('dialog',null,'checkin-dialog'),form=E('form',null,'checkin-form');form.method='dialog';
 const group=(name,label,options,current)=>{const fs=add(E('fieldset',null,'checkin-group'),E('legend',label));const row=E('div',null,'checkin-options');for(const [value,text] of options){const id='ci-'+name+'-'+value,r=input('radio');r.name=name;r.value=String(value);r.id=id;if(String(current??'')===String(value))r.checked=true;const l=E('label',text);l.htmlFor=id;row.append(add(E('span',null,'checkin-option'),r,l))}fs.append(row);return fs};
 const moods=[['great',bn?'খুব ভালো':'Great'],['good',bn?'ভালো':'Good'],['okay',bn?'মোটামুটি':'Okay'],['uneasy',bn?'অস্বস্তি':'Uneasy'],['low',bn?'খারাপ':'Low']];
 const flows=[['none',bn?'নেই':'None'],['spotting',bn?'দাগ':'Spotting'],['light',bn?'হালকা':'Light'],['medium',bn?'মাঝারি':'Medium'],['heavy',bn?'বেশি':'Heavy']];
 const energy=[[1,'1'],[2,'2'],[3,'3'],[4,'4'],[5,'5']];
 const sleep=[[4.5,'<5 h'],[5.5,'5–6 h'],[6.5,'6–7 h'],[7.5,'7–8 h'],[8.5,'8+ h']];
 const water=[[0,'0'],[2,'2'],[4,'4'],[6,'6'],[8,'8'],[10,'10']];
 const measuredGroup=(name,label,options,current,max,step,hint)=>{const fs=group(name,label,options,current);const exact=input('number');exact.name=name+'_exact';exact.min='0';exact.max=String(max);exact.step=String(step);exact.inputMode=step===1?'numeric':'decimal';exact.value=current==null?'':String(current);exact.setAttribute('aria-label',name==='sleep'?(bn?'ঘুমের ঘণ্টা':'Sleep hours'):(bn?'পানির গ্লাস':'Water glasses'));const row=add(E('label',null,'checkin-measurement'),E('span',hint),exact);fs.append(row);fs.querySelectorAll('input[type=radio]').forEach(r=>r.addEventListener('change',()=>{if(r.checked)exact.value=r.value}));exact.addEventListener('input',()=>fs.querySelectorAll('input[type=radio]').forEach(r=>{r.checked=exact.value!==''&&Number(r.value)===Number(exact.value)}));return fs};
 const syms=[...new Set(['Cramps','Back pain','Headache','Bloating','Fatigue','Acne','Unwanted hair growth','Hair thinning','Dizziness',...(daily?.symptoms||[])])],chosen=new Set(daily?.symptoms||[]);
 const symBox=add(E('fieldset',null,'checkin-group'),E('legend',bn?'উপসর্গ (ঐচ্ছিক)':'Symptoms (optional)'));const symRow=E('div',null,'checkin-options checkin-symptoms');
 for(const [index,sname] of syms.entries()){const id='ci-s-'+index,cb=input('checkbox');cb.id=id;cb.value=sname;cb.checked=chosen.has(sname);const l=E('label',tr(sname));l.htmlFor=id;symRow.append(add(E('span',null,'checkin-option'),cb,l))}symBox.append(symRow);
 const note=E('textarea');note.rows=2;note.maxLength=2000;note.placeholder=bn?'কিছু যোগ করতে চান? (ঐচ্ছিক)':'Anything else? (optional)';note.value=daily?.notes||'';
 const status=E('p','','checkin-status');status.setAttribute('role','status');
 const save=button(bn?'সংরক্ষণ করুন':'Save check-in',async()=>{
  const val=n=>form.querySelector(`input[name="${n}"]:checked`)?.value;
  if(!form.reportValidity()){status.textContent=bn?'মানটি পরীক্ষা করুন।':'Please check the entered value.';return}
  const measurement=n=>{const v=form.querySelector(`input[name="${n}_exact"]`).value;return v===''?null:Number(v)};
  const patch={mood:val('mood')||null,flow:val('flow')||null,energy:val('energy')?Number(val('energy')):null,sleep_hours:measurement('sleep'),water_glasses:measurement('water'),symptoms:[...form.querySelectorAll('.checkin-symptoms input:checked')].map(x=>x.value),notes:note.value.trim()||null};
  if(patch.symptoms.length>20){status.textContent=bn?'সর্বোচ্চ ২০টি উপসর্গ বেছে নিন।':'Choose up to 20 symptoms.';return}
  if(!hasCheckIn(patch)&&!hasCheckIn(daily)){status.textContent=bn?'অন্তত একটি উত্তর দিন।':'Answer at least one question.';return}
  for(const k of ['mood','flow','energy'])if(patch[k]===null)delete patch[k];
  // Clearing a measurement removes it rather than fabricating a value; preserve unrelated log fields.
  for(const k of ['sleep_hours','water_glasses'])if(patch[k]===null&&daily?.[k]==null)delete patch[k];
  if(patch.mood&&patch.mood!==daily?.mood)Object.assign(patch,{mood_context:[],mood_action:null,mood_action_done:false});
  save.disabled=true;status.textContent=bn?'সংরক্ষণ হচ্ছে…':'Saving…';
  try{await saveMoodPatch(uid,date,patch);careWeekCache=null;dlg.close();dlg.remove();
   const kind=patch.notes?localUrgency(patch.notes):null;
   if(kind)showEmergency(urgentNotice(kind,uiLanguage),uiLanguage,kind);
   else if(patch.flow==='heavy'&&patch.symptoms.includes('Dizziness'))showEmergency(urgentNotice('urgent',uiLanguage),uiLanguage,'urgent');
   notice(bn?'আজকের তথ্য সংরক্ষিত।':'Check-in saved.');onSaved?.()}
  catch(e){save.disabled=false;status.textContent=e.message}
 });save.type='button';
 const cancel=button(bn?'বাতিল':'Cancel',()=>{dlg.close();dlg.remove()});cancel.type='button';cancel.className='secondary';
 form.append(add(E('header',null,'checkin-head'),E('p',bn?'দৈনিক তথ্য · ৩০ সেকেন্ড':'DAILY CHECK-IN · 30 SECONDS','dash-eyebrow'),E('h2',bn?'আজ কেমন আছেন?':'How is today going?')),
  group('mood',bn?'মেজাজ':'Mood',moods,daily?.mood),group('flow',bn?'রক্তপাত':'Bleeding today',flows,daily?.flow),group('energy',bn?'শক্তি (১ কম – ৫ বেশি)':'Energy (1 low – 5 high)',energy,daily?.energy),
  measuredGroup('sleep',bn?'গত রাতের ঘুম':'Sleep last night',sleep,daily?.sleep_hours,24,.1,bn?'আনুমানিক বা সঠিক ঘণ্টা':'Estimated or exact hours'),measuredGroup('water',bn?'পানি (গ্লাস)':'Water (glasses)',water,daily?.water_glasses,40,1,bn?'গ্লাসের সংখ্যা':'Number of glasses'),symBox,
  add(E('label',null,'checkin-note'),E('span',bn?'নোট':'Note'),note),status,add(E('div',null,'checkin-actions'),cancel,save),
  E('small',bn?'জরুরি লক্ষণ থাকলে এখনই ৯৯৯-এ কল করুন।':'Severe pain, very heavy bleeding or fainting? Call 999 now.','dash-muted'));
 dlg.append(form);document.body.append(dlg);dlg.addEventListener('close',()=>dlg.remove());dlg.showModal();form.querySelector('input')?.focus();
}
function checkInBar(uid,date,daily,logs,onSaved,available=true){
 const bn=uiLanguage==='bn',done=hasCheckIn(daily);
 if(!available)return add(E('section',null,'checkin-bar is-done'),add(E('div'),E('strong',bn?'আজকের তথ্য লোড হয়নি':'Today’s check-in unavailable'),E('span',bn?'রিফ্রেশ করে আবার চেষ্টা করুন।':'Refresh before editing your records.','dash-muted')),button('Refresh dashboard',()=>open('home')));
 let streak=0;for(let d=dayNumber(date)-(done?0:1);logs.some(l=>l.log_date===fromDay(d)&&hasCheckIn(l));d--)streak++;
 const btn=button(done?(bn?'আজকের তথ্য বদলান':'Edit today’s check-in'):(bn?'৩০ সেকেন্ডে তথ্য দিন':'Check in — 30 seconds'),()=>openCheckIn(uid,date,daily,onSaved));if(done)btn.className='secondary';
 return add(E('section',null,'checkin-bar'+(done?' is-done':'')),add(E('div'),E('strong',done?(bn?'আজকের তথ্য দেওয়া হয়েছে':'Today’s check-in is done'):(bn?'আজকের তথ্য এখনো দেওয়া হয়নি':'How is today going?')),E('span',streak?(bn?`টানা ${streak} দিন`:`${streak}-day streak`)+(bn?' · প্রতিটি তথ্য আপনার সাপ্তাহিক সারাংশকে আরও নির্ভরযোগ্য করে':' · every check-in makes your weekly summary more reliable'):(bn?'মেজাজ, রক্তপাত, ঘুম ও উপসর্গ — এক পাতায়।':'Mood, bleeding, sleep and symptoms in one sheet.'),'dash-muted')),btn);
}
/* Weekly summary + adaptive focus (core/care-loop.js). compact=false on home links to the plan. */
function weeklyCard(w,inPlan,actions={}){
 const bn=uiLanguage==='bn',L=o=>bn?o.bn:o.en,c=w.current,ch=w.changes,card=dashCard(inPlan?'This week and how your plan adapts':'Your week','chart');card.classList.add('weekly-card');
 const locale=bn?'bn-BD':'en-GB',fmtDate=d=>new Intl.DateTimeFormat(locale,{day:'numeric',month:'short',timeZone:'UTC'}).format(new Date(d+'T00:00:00Z'));
 const sign=(v,unit='')=>v==null||v===0?'':(v>0?'+':'−')+Math.abs(v)+unit+(bn?' আগের সপ্তাহ থেকে':' vs previous week');
 const moodWord=v=>v==null?'—':v>=4.5?(bn?'খুব ভালো':'Great'):v>=3.5?(bn?'ভালো':'Good'):v>=2.5?(bn?'মোটামুটি':'Okay'):v>=1.5?(bn?'অস্বস্তি':'Uneasy'):(bn?'খারাপ':'Low');
 const metric=(value,label,detail,delta)=>add(E('div',null,'weekly-metric'),E('small',label),E('strong',value),E('small',detail,'weekly-detail'),delta?E('span',delta,'weekly-delta'):null);
 const days=E('div',null,'weekly-days');days.setAttribute('role','group');days.setAttribute('aria-label',bn?'গত সাত দিনের তথ্য':'Last seven check-in days');
 for(const day of c.checkin_timeline){const d=new Date(day.date+'T00:00:00Z'),short=new Intl.DateTimeFormat(locale,{weekday:'short',timeZone:'UTC'}).format(d),btn=button(short,()=>{if(day.date===today()&&actions.checkin){actions.checkin();return}cycleSelection={uid:user.id,date:day.date};open('cycle')});btn.className='weekly-day'+(day.logged?' is-logged':'')+(day.date===w.to?' is-today':'');btn.setAttribute('aria-label',fmtDate(day.date)+' · '+(day.logged?(bn?'তথ্য আছে':'Logged'):(bn?'তথ্য নেই':'Not logged')));btn.title=btn.getAttribute('aria-label');btn.replaceChildren(E('small',short),E('span',day.logged?'✓':String(d.getUTCDate()),'weekly-day-mark'),E('span',day.logged?(bn?'লিখেছেন':'Logged'):(bn?'নেই':'No log'),'weekly-day-text'));days.append(btn)}
 const coverage=add(E('div',null,'weekly-coverage'),add(E('div',null,'weekly-coverage-head'),add(E('div'),E('strong',c.checkin_days+'/7 '+(bn?'দিন তথ্য দিয়েছেন':'days checked in')),E('small',fmtDate(w.from)+' – '+fmtDate(w.to),'dash-muted')),E('span',sign(ch.checkin_days,bn?' দিন':' days')||(bn?'আগের সপ্তাহের সমান':'Same as previous week'),'weekly-coverage-change')),days,E('p',bn?'✓ তথ্য আছে · কোনো দিন বেছে নিয়ে আগের তথ্য দেখুন।':'Select a day to review its log. Empty days are not assumed to be symptom-free.','dash-muted'));
 card.append(coverage,add(E('div',null,'weekly-metrics'),
  metric(moodWord(c.mood_avg),bn?'গড় মেজাজ':'Average mood',c.mood_days?(bn?c.mood_days+' দিনের তথ্য':c.mood_days+' logged days'):(bn?'তথ্য নেই':'Not logged'),sign(ch.mood_avg)),
  metric(c.sleep_avg!=null?c.sleep_avg+' h':'—',bn?'গড় ঘুম':'Average sleep',c.sleep_days?(bn?c.sleep_days+' রাতের তথ্য':c.sleep_days+' logged nights'):(bn?'তথ্য নেই':'Not logged'),sign(ch.sleep_avg,' h')),
  metric(c.meds.scheduled?c.meds.taken+'/'+c.meds.scheduled:'—',bn?'ওষুধের রিমাইন্ডার':'Reminder check-ins',c.meds.scheduled?(bn?c.meds.not_recorded+'টির তথ্য নেই':c.meds.not_recorded+' not recorded'):(bn?'কোনো রিমাইন্ডার নেই':'No scheduled reminders'),null),
  metric(String(c.tasks_done),bn?'সম্পন্ন কাজ':'Tasks completed',bn?'নিজের চিহ্নিত কাজ':'Self-reported completions',sign(ch.tasks_done))));
 if(c.symptoms.length){const symptoms=E('div',null,'weekly-symptoms');for(const x of c.symptoms.slice(0,3)){const bar=E('span',null,'weekly-symptom-bar');const fill=E('span');fill.style.width=Math.min(100,x.days/Math.max(1,c.checkin_days)*100)+'%';bar.append(fill);symptoms.append(add(E('div',null,'weekly-symptom'),E('span',tr(x.name)),bar,E('strong',x.days+(bn?' দিন':' d'))))}card.append(E('h3',bn?'লিখে রাখা উপসর্গ':'Most logged symptoms','weekly-subhead'),symptoms,E('p',bn?'এগুলো রিপোর্ট করা দিন, রোগনির্ণয় নয়।':'Counts reflect days with that symptom recorded, not a diagnosis.','dash-muted'))}
 if(w.highlights.length)card.append(add(E('ul',null,'weekly-highlights'),...w.highlights.map(h=>E('li',L(h)))));
 const plan=()=>{planDateSelection=null;open('plan')};
 const focusActions={
  heavy_flow:[bn?'রক্তপাতের তথ্য দেখুন':'Review bleeding log',()=>{cycleSelection={uid:user.id,date:today()};open('cycle')}],
  mood:[bn?'মেজাজ সহায়তা দেখুন':'Open mood support',actions.mood||(()=>open('home'))],
  adherence:[bn?'রিমাইন্ডার দেখুন':'Review reminders',plan],
  sleep:[bn?'ঘুমের তথ্য দেখুন':'Review sleep log',()=>{cycleSelection={uid:user.id,date:today()};open('cycle')}],
  late_period:[bn?'চক্রের রেকর্ড দেখুন':'Review cycle history',()=>{cycleSelection={uid:user.id,date:today()};open('cycle')}],
  clinician:[bn?'চিকিৎসকের প্রশ্নগুলো দেখুন':'Review doctor questions',async()=>{await open('analytics');document.querySelector('.evidence-discuss')?.scrollIntoView({block:'start'})}],
  checkins:[bn?'আজকের তথ্য দিন':'Log today’s health',actions.checkin||(()=>open('home'))],
  smaller_plan:[bn?'সহজ পরিকল্পনা দেখুন':'View lighter plan',plan]
 };
 const reason=f=>{if(!bn)return f.why;return ({heavy_flow:c.heavy_days+' দিন বেশি রক্তপাত লিখেছেন',mood:c.low_mood_days+' দিন মন খারাপ বা অস্বস্তি',adherence:c.meds.taken+'/'+c.meds.scheduled+' রিমাইন্ডার নেওয়া হয়েছে চিহ্নিত',sleep:c.sleep_days+' রাতের গড় ঘুম '+c.sleep_avg+' ঘণ্টা',late_period:'চক্রের এভিডেন্স প্রোফাইল',clinician:'চিকিৎসকের সঙ্গে আলোচনার প্রশ্ন প্রস্তুত',checkins:c.checkin_days+' দিন তথ্য দিয়েছেন',smaller_plan:c.tasks_done+'/'+c.tasks_recorded+'টি লিখে রাখা কাজ সম্পন্ন'})[f.id]||'আপনার লিখে রাখা তথ্য'};
 if(w.focus.length){card.append(E('h3',bn?'এ সপ্তাহে পরবর্তী পদক্ষেপ':'Your next steps','weekly-subhead'));const list=E('div',null,'weekly-focus-grid');for(const f of w.focus){const action=focusActions[f.id];const item=add(E('article',null,'weekly-focus-item priority-'+f.priority),E('strong',L(f.title)),E('p',L(f.action)),E('small',(bn?'কারণ: ':'Why: ')+reason(f),'dash-muted'));if(action){const go=button(action[0],action[1]);go.className='secondary weekly-focus-action';item.append(go)}list.append(item)}card.append(list)}
 else card.append(E('p',bn?'লিখে রাখা তথ্য থেকে নতুন পদক্ষেপ চিহ্নিত হয়নি।':'No new focus item from your available records this week.','dash-muted'));
 if(!inPlan){const go=button(bn?'আমার পরিকল্পনা দেখুন':'Open my adapted plan',plan);go.className='secondary weekly-plan-link';card.append(go)}
 else if(Object.values(w.adapt).some(Boolean))card.append(E('p',bn?'আজকের কাজগুলো এই সপ্তাহের তথ্য অনুযায়ী সাজানো হয়েছে ("Adapted this week" দেখুন)।':'Today’s tasks below were adjusted from this week’s data (look for “Adapted this week”).','weekly-adapt-note'));
 card.append(E('small',L(w.disclaimer),'dash-muted weekly-disclaimer'));return card
}
/* Home: compact view of the deterministic PCOS · PMOS evidence profile. Loads lab rows lazily. */
function homeEvidenceCard(p,logs,periods,ok,plus=false){
 const bn=uiLanguage==='bn',L=o=>bn?o.bn:o.en,card=dashCard('Evidence profile','chart',E('p',bn?'আপনার তথ্য দেখা হচ্ছে…':'Reading your records…','dash-muted home-ev-loading'));card.classList.add('home-evidence');
 if(!ok){card.replaceChildren(card.firstChild,E('p','Some records could not be loaded.','dash-muted'));return card}
 (async()=>{let obs=[],labAvailable=true;try{obs=(await loadVerifiedEvidence()).rows.filter(o=>o.kind==='lab')}catch{labAvailable=false}
  const ev=buildEvidenceProfile({periods,logs,observations:obs,today:today(),profile:{pregnant:p?.care_context==='pregnancy_possible'}});
  const top=ev.items.filter(i=>i.level!=='info').slice(0,2),conf={good:bn?'পর্যাপ্ত তথ্য':'Good data',limited:bn?'সীমিত তথ্য':'Limited data',insufficient:bn?'আরও তথ্য দরকার':'Needs more data'}[ev.confidence];
  const body=[add(E('div',null,'home-ev-head'),E('span',conf,'evidence-conf evidence-conf-'+ev.confidence),E('small',ev.cycle.median?((bn?'মধ্যমা চক্র ':'Median cycle ')+ev.cycle.median+(bn?' দিন':' days')):'','dash-muted'))];
  if(top.length)body.push(add(E('ul',null,'home-ev-list'),...top.map(i=>E('li',L(i.title),'home-ev-'+i.level))));
  else body.push(E('p',ev.items.length?(bn?'উপলব্ধ তথ্য থেকে আলোচনার নতুন বিষয় নেই।':'No discussion items identified in the available records.'):(bn?'নিয়মিত লিখলে পর্যবেক্ষণ তৈরি হবে।':'Keep logging to build observations.'),'dash-muted'));
  if(ev.discuss.length)body.push(E('p',(bn?'চিকিৎসকের জন্য ':'')+ev.discuss.length+(bn?'টি প্রশ্ন প্রস্তুত':(ev.discuss.length===1?' question ready for your doctor':' questions ready for your doctor')),'home-ev-questions'));
  if(!labAvailable)body.push(E('p',bn?'ল্যাবের তথ্য লোড হয়নি; শুধু চক্র ও উপসর্গ দেখা হচ্ছে।':'Lab records unavailable; showing cycle and symptom evidence only.','dash-muted'));
  const go=button(bn?'এভিডেন্স প্রোফাইল দেখুন':'Open evidence profile',()=>open('analytics'));go.className='secondary';
  if(ev.discuss.length&&plus){const visit=button(bn?'ভিজিট সারাংশ তৈরি করুন':'Prepare visit summary',()=>open('visit'));visit.className='secondary';body.push(go,visit)}else body.push(go);
  card.querySelector('.home-ev-loading')?.replaceWith(...body);
 })();
 return card
}
const isPeriodFlow=f=>['light','medium','heavy'].includes(f);
function recordedCycleEpisodes(logs,periods,date){
  const days=new Map(),end=dayNumber(date),explicit=new Set();
  for(const p of periods.filter(p=>!p.is_demo)){const start=dayNumber(p.start_date),finish=p.end_date?dayNumber(p.end_date):start;if(!Number.isFinite(start)||!Number.isFinite(finish)||start>end||finish<start)continue;explicit.add(p.start_date);for(let d=start;d<=Math.min(finish,end,start+20);d++)days.set(fromDay(d),'period')}
  for(const l of logs.filter(l=>!l.is_demo&&l.log_date<=date)){if(isPeriodFlow(l.flow))days.set(l.log_date,'period');else if(l.flow==='none'||l.flow==='spotting')days.delete(l.log_date)}
  const episodes=[];for(const d of [...days.keys()].sort()){const last=episodes.at(-1);if(last&&dayNumber(d)===dayNumber(last.end_date)+1)last.end_date=d;else episodes.push({start_date:d,end_date:d,explicit:explicit.has(d)})}
  return episodes
}
function realCycleSummary(logs,periods,date){const episodes=recordedCycleEpisodes(logs,periods,date),summary=cycleSummary(episodes,date);if(episodes.some(p=>!p.explicit)){summary.next=null;summary.note='Based on recorded bleeding days. Confirm period start dates for more reliable estimates.'}return {...summary,episodes}}
let cycleSelection=null,cycleTab='log';
async function cycleRows(table,sort){
  const uid=user.id,all=[];
  for(let offset=0;offset<10000;offset+=500){
    const q=db.from(table).select('*').eq('user_id',uid).order(sort,{ascending:false});
    if(typeof q.range!=='function')return checked(await q.limit(1000)).filter(r=>!r.is_demo);
    const rows=checked(await q.range(offset,offset+499));all.push(...rows.filter(r=>!r.is_demo));if(rows.length<500)return all;
  }
  throw Error('Your cycle history is too large to load at once.')
}
async function loadVerifiedEvidence(){
 const uid=user.id;
 const [reports,verifications,observations]=await Promise.all([cycleRows('reports','created_at'),cycleRows('verifications','verified_at'),cycleRows('observations','collection_date')]);
 if(user?.id!==uid)throw Error('Session changed.');
 return verifiedEvidence({reports,verifications,observations});
}
const cycleDateLabel=d=>new Intl.DateTimeFormat(displayLocale(),{weekday:'short',day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(d+'T00:00:00Z'));
function cycleLogState(d,logs,periods){const row=logs.find(l=>l.log_date===d),range=periods.some(p=>p.start_date<=d&&(p.end_date?d<=p.end_date:d===p.start_date));return {row,kind:row?.flow==='spotting'?'spotting':row?.flow==='none'?'none':isPeriodFlow(row?.flow)||range?'period':'unlogged'}}
pages.cycle=async()=>{
 const uid=user.id,now=today(),[logs,periods]=await Promise.all([cycleRows('daily_logs','log_date'),cycleRows('cycle_periods','start_date')]);
 let selected=cycleSelection?.uid===uid&&cycleSelection.date<=now?cycleSelection.date:now;
 let month=new Date(selected.slice(0,7)+'-01T00:00:00Z'),busy=false,quickMode='',failedPatch=null,wellnessExpanded=false;const autosaveStatus=E('p',tr('Changes save automatically.'),'cycle-autosave-status');autosaveStatus.setAttribute('role','status');const retry=button('Retry unsaved change',()=>failedPatch?persist(failedPatch.date,failedPatch.patch):undefined);retry.hidden=true;
 let summary=realCycleSummary(logs,periods,now);const root=E('div',null,'live-cycle-root');
 const fmtDate=d=>dashDate(d);
 function outlookStarts(){return summary.episodes.filter(p=>p.explicit||dayNumber(p.end_date)-dayNumber(p.start_date)>=1).map(p=>p.start_date)}
 function ongoingPeriod(){const open=periods.filter(p=>!p.end_date&&p.start_date<=now&&dayNumber(now)-dayNumber(p.start_date)<=14).sort((x,y)=>x.start_date<y.start_date?1:-1)[0];if(open)return {row:open,day:dayNumber(now)-dayNumber(open.start_date)+1};const ep=summary.episodes.find(p=>p.start_date<=now&&p.end_date===now);return ep?{row:periods.find(p=>p.start_date===ep.start_date)||null,day:dayNumber(now)-dayNumber(ep.start_date)+1}:null}
 function buildOverview(){
  const out=cycleOutlook(outlookStarts(),now,fmtDate,uiLanguage),reg=regularity(cycleGaps(outlookStarts())),live=ongoingPeriod();
  const ring=add(E('div',null,'dash-cycle-ring'),E('span',tr('Cycle day')),E('strong',out.cycleDay??'—'));
  const text=add(E('div',null,'cycle-status-text'),E('small',(uiLanguage==='bn'?'আজ · ':'Today · ')+cycleDateLabel(now)),E('h2',live?'Period · day '+live.day:out.headline),E('p',live?'Log your flow each day, and tap “Period ended” on the last day.':out.short,'dash-muted'));
  if(reg.level!=='unknown')text.append(E('span',reg.label,'cycle-reg-chip cycle-reg-'+reg.level));
  const actions=E('div',null,'cycle-status-actions');
  if(live&&live.row&&!live.row.end_date){const end=button('Period ended today',async()=>{checked(await db.from('cycle_periods').update({end_date:now}).eq('id',live.row.id).eq('user_id',uid));notice('Period end saved.');await open('cycle')});end.className='button cycle-primary';actions.append(end)}
  else{const log=button('Log period',()=>openPeriodSheet());log.className='button cycle-primary';actions.append(log)}
  const today=button('Log symptoms & mood',()=>{showTab('log');chooseDate(now);editor.scrollIntoView({block:'start',behavior:'smooth'})});today.className='secondary';actions.append(today);
  return add(E('section',null,'card cycle-overview cycle-status'),add(E('div',null,'cycle-status-main'),ring,text),actions)
 }
 function openPeriodSheet(prefill={}){
  const dlg=E('dialog',null,'cycle-sheet'),start=input('date',prefill.start_date||now),end=input('date',prefill.end_date||'');start.max=end.max=now;start.required=true;
  const err=E('p','','supp-warning');err.hidden=true;
  const save_=button(prefill.id?'Save changes':'Save period',async()=>{const st=start.value,en=end.value;if(!st||st>now){err.textContent='Choose a start date that is today or earlier.';err.hidden=false;return}if(en&&(en<st||en>now||dayNumber(en)-dayNumber(st)>20)){err.textContent='The end date must be after the start, not in the future, and within 21 days.';err.hidden=false;return}
   if(prefill.id&&prefill.start_date!==st)checked(await db.from('cycle_periods').delete().eq('id',prefill.id).eq('user_id',uid));
   await save('cycle_periods',{start_date:st,end_date:en||null},'user_id,start_date');cycleSelection={uid,date:st};dlg.close();notice(prefill.id?'Period updated.':'Period dates saved.');await open('cycle')});
  save_.className='button cycle-primary';const cancel=button('Cancel',()=>dlg.close());cancel.className='secondary';
  dlg.append(E('h2',prefill.id?'Edit period':'Log a period'),E('p',prefill.id?'Correct the dates of this period.':'Add a current period or one you missed logging. Leave the end date empty if it has not finished.','dash-muted'),field('Period start',start),field('Period end (optional)',end),err,add(E('div',null,'cycle-sheet-actions'),save_,cancel));
  dlg.addEventListener('close',()=>dlg.remove(),{once:true});document.body.append(dlg);dlg.showModal();start.focus()
 }
 let overview=buildOverview();root.append(overview);
 const tabs=E('div',null,'cycle-tabs'),panels={};tabs.setAttribute('role','tablist');tabs.setAttribute('aria-label','Cycle tracker sections');
 function showTab(id){for(const [k,p] of Object.entries(panels)){p.hidden=k!==id;const t=tabs.querySelector('[data-tab="'+k+'"]');t.setAttribute('aria-selected',String(k===id));t.tabIndex=k===id?0:-1}cycleTab=id}
 for(const [id,label] of [['log','Log & calendar'],['history','History'],['insights','Insights']]){const t=E('button',label,'cycle-tab');t.type='button';t.setAttribute('role','tab');t.dataset.tab=id;t.onclick=()=>showTab(id);tabs.append(t)}
 tabs.onkeydown=e=>{if(!['ArrowLeft','ArrowRight'].includes(e.key))return;const ids=Object.keys(panels),i=ids.indexOf(document.activeElement?.dataset?.tab||cycleTab),n=ids[(i+(e.key==='ArrowRight'?1:ids.length-1))%ids.length];showTab(n);tabs.querySelector('[data-tab="'+n+'"]').focus()};
 root.append(tabs);
 const cal=E('section',null,'card cal-card'),title=E('h2'),grid=E('div',null,'cal-month'),editor=E('section',null,'card log-card live-cycle-editor');
 grid.setAttribute('role','group');title.setAttribute('aria-live','polite');
 const monthMove=delta=>{if(busy)return;const target=new Date(Date.UTC(month.getUTCFullYear(),month.getUTCMonth()+delta,1));if(target.toISOString().slice(0,7)<'1901-01'||target.toISOString().slice(0,7)>now.slice(0,7))return;month=target;renderCalendar()};
 const prev=button('‹',()=>monthMove(-1)),next=button('›',()=>monthMove(1));prev.onclick=()=>monthMove(-1);next.onclick=()=>monthMove(1);prev.className=next.className='icon-btn';prev.setAttribute('aria-label','Previous month');next.setAttribute('aria-label','Next month');
 const weekdays=add(E('div',null,'cal-weekdays'),...['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(d=>E('span',d)));
 const legend=E('ul',null,'cal-legend');for(const [kind,label] of [['period','Period'],['spotting','Spotting'],['estimate','Estimated start'],['today','Today']])legend.append(add(E('li'),E('span',null,'lg lg-'+kind),E('span',label)));
 const jump=input('month',month.toISOString().slice(0,7));jump.min='1901-01';jump.max=now.slice(0,7);jump.onchange=()=>{if(jump.value&&jump.checkValidity()){month=new Date(jump.value+'-01T00:00:00Z');renderCalendar()}};
 const todayBtn=button('Today',()=>{if(busy)return;month=new Date(now.slice(0,7)+'-01T00:00:00Z');chooseDate(now);renderCalendar()});todayBtn.className='secondary';
 const quick=select([['','View / edit a day'],['light','Quick log: Light flow'],['medium','Quick log: Medium flow'],['heavy','Quick log: Heavy flow'],['spotting','Quick log: Spotting'],['none','Quick log: No bleeding']],quickMode);quick.onchange=()=>{quickMode=quick.value;quickHelp.textContent=quickMode?'Tap any past or current date to save this flow directly. Tap the same marked flow again to clear it (or mark no bleeding when a confirmed period covers that day).':'Tap a date, then choose flow, symptoms or mood. Each choice saves automatically.'};
 const quickHelp=E('p',tr('Tap a date, then choose flow, symptoms or mood. Each choice saves automatically.'),'dash-muted');
 const calOptions=add(E('details',null,'cal-options'),E('summary','Quick logging & jump to month'),add(E('div',null,'cycle-calendar-tools'),field('Jump to month',jump),todayBtn),field('Calendar logging mode',quick));calOptions.ontoggle=()=>{if(!calOptions.open&&quickMode){quickMode='';quick.value='';quickHelp.textContent=tr('Tap a date, then choose flow, symptoms or mood. Each choice saves automatically.')}};
 cal.append(add(E('div',null,'cal-head'),prev,title,next),quickHelp,weekdays,grid,legend,calOptions,autosaveStatus,retry);
 function chooseDate(d){if(busy||d>now)return;selected=d;cycleSelection={uid,date:d};renderCalendar();renderEditor()}
 async function tapDate(d){if(busy||d>now)return;chooseDate(d);if(!quickMode)return;const row=logs.find(l=>l.log_date===d),range=periods.some(p=>p.start_date<=d&&(p.end_date?d<=p.end_date:d===p.start_date));const flow=row?.flow===quickMode?(range&&quickMode!=='none'?'none':null):quickMode;await persist(d,{flow})}
 function setSaving(message,error=false){autosaveStatus.textContent=message;autosaveStatus.dataset.error=String(error)}
 function lockCycle(on){busy=on;for(const el of root.querySelectorAll('button,input,select,textarea')){if(on){if(!el.disabled){el.dataset.autosaveLock='1';el.disabled=true}}else if(el.dataset.autosaveLock==='1'){el.disabled=false;delete el.dataset.autosaveLock}}}
 async function persist(date,patch){if(busy||user?.id!==uid||date>now)return;if(failedPatch&&(failedPatch.date!==date||failedPatch.patch!==patch)){setSaving('Retry the unsaved change first.',true);return}lockCycle(true);setSaving('Saving…');try{await saveMoodPatch(uid,date,patch);const index=logs.findIndex(l=>l.log_date===date);if(index>=0)logs[index]={...logs[index],...patch};else logs.unshift({log_date:date,...patch});failedPatch=null;retry.hidden=true;summary=realCycleSummary(logs,periods,now);const fresh=buildOverview();overview.replaceWith(fresh);overview=fresh;renderCalendar();renderHistory();renderInsights();if(selected===date)renderEditor();setSaving('Saved automatically ✓');}
 catch(e){failedPatch={date,patch};retry.hidden=false;setSaving('Not saved — '+(e.message||'connection failed')+'. Retry below.',true);if(selected===date)renderEditor();notice('Cycle change was not saved.',true)}finally{lockCycle(false);renderCalendar()}}

 function renderCalendar(){
   const y=month.getUTCFullYear(),m=month.getUTCMonth(),monthKey=month.toISOString().slice(0,7);title.textContent=new Intl.DateTimeFormat(displayLocale(),{month:'long',year:'numeric',timeZone:'UTC'}).format(month);grid.setAttribute('aria-label',title.textContent);jump.value=monthKey;prev.disabled=busy||monthKey<='1901-01';next.disabled=busy||monthKey>=now.slice(0,7);
   grid.replaceChildren();for(let i=0;i<month.getUTCDay();i++)grid.append(E('span',null,'cal-blank'));
   const count=new Date(Date.UTC(y,m+1,0)).getUTCDate();
   for(let n=1;n<=count;n++){const d=fromDay(Date.UTC(y,m,n)/86400000),state=cycleLogState(d,logs,periods),isFuture=d>now;const estimate=summary.next===d&&state.kind==='unlogged';const kind=state.kind==='period'?' is-period':state.kind==='spotting'?' is-spotting':estimate?' is-estimate':'';const b=button(String(n),()=>tapDate(d));b.className='cal-day'+kind+(d===now?' is-today':'');b.disabled=isFuture||busy;b.setAttribute('aria-label',cycleDateLabel(d)+(state.kind==='period'?', period':state.kind==='spotting'?', spotting':estimate?', estimated period start':''));b.setAttribute('aria-pressed',String(selected===d));b.dataset.date=d;const mark=E('span',null,'mark');if(state.row&&(state.row.symptoms?.length||state.row.mood)&&!kind)mark.classList.add('has-log');mark.setAttribute('aria-hidden','true');b.replaceChildren(E('span',String(n),'num'),mark);grid.append(b)}
 }
 function renderEditor(){
   editor.replaceChildren();const state=cycleLogState(selected,logs,periods),r=state.row||{};const flow=r.flow||'',mood=r.mood||'';const symptoms=new Set(r.symptoms||[]);
   const label=E('p',selected===now?'TODAY':'SELECTED DATE','dash-eyebrow'),head=E('h2',cycleDateLabel(selected)),statusLine=E('p',state.kind==='period'?'Recorded period day':state.kind==='spotting'?'Recorded spotting':state.kind==='none'?'No bleeding recorded':'No bleeding entry yet','dash-muted');
   const fieldset=(name,content)=>add(E('fieldset',null,'log-group'),E('legend',name),content);
   const flowGroup=E('div',null,'segmented cycle-flow-options');
   function toggleFlow(){for(const b of flowGroup.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.value===flow))}
   for(const [v,l] of [['','Not logged'],['none','None'],['spotting','Spotting'],['light','Light'],['medium','Medium'],['heavy','Heavy']]){const b=button(l,()=>persist(selected,{flow:v||null}));b.dataset.value=v;flowGroup.append(b)}toggleFlow();
   const symptomGroup=E('div',null,'toggle-chips');for(const item of [...new Set(['Cramps','Back pain','Headache','Bloating','Fatigue','Acne','Unwanted hair growth','Hair thinning','Tender breasts','Cravings',...symptoms])]){const b=button(item,()=>{const updated=new Set(symptoms);if(updated.has(item))updated.delete(item);else{if(updated.size>=20)throw Error('Choose up to 20 symptoms.');updated.add(item)}return persist(selected,{symptoms:[...updated]})});b.setAttribute('aria-label',item);b.setAttribute('aria-pressed',String(symptoms.has(item)));symptomGroup.append(b)}
   const moodGroup=E('div',null,'mini-moods');for(const [v,l,emoji] of moodOptions){const b=button(l,()=>persist(selected,{mood:mood===v?null:v,mood_context:[],mood_action:null,mood_action_done:false}));b.dataset.value=v;b.setAttribute('aria-label',l);b.setAttribute('aria-pressed',String(mood===v));b.replaceChildren(E('span',emoji),E('span',l));moodGroup.append(b)}
   const sleep=input('number',r.sleep_hours??''),water=input('number',r.water_glasses??''),movement=input('number',r.activity_minutes??'');for(const [e,max] of [[sleep,24],[water,40],[movement,1440]]){e.min=0;e.max=max;e.step=e===sleep?'0.5':'1';e.onchange=()=>{if(!e.checkValidity()){setSaving('Check the wellness value before saving.',true);return}const key=e===sleep?'sleep_hours':e===water?'water_glasses':'activity_minutes';persist(selected,{[key]:e.value===''?null:Number(e.value)})}}
   const notes=E('textarea');notes.value=r.notes||'';notes.maxLength=2000;notes.onchange=()=>persist(selected,{notes:notes.value||null});
   const weight=input('number',r.weight_kg??'');weight.min=20;weight.max=300;weight.step='0.1';weight.onchange=()=>{if(!weight.checkValidity()){setSaving('Check the weight value before saving.',true);return}persist(selected,{weight_kg:weight.value===''?null:Number(weight.value)})};
   const wellness=add(E('details',null,'cycle-wellness-details'),E('summary',tr('Wellness & notes')),field('Sleep hours',sleep),field('Water glasses',water),field('Movement minutes',movement),field('Weight (kg, optional)',weight),field('Notes',notes));
   wellness.open=wellnessExpanded;wellness.ontoggle=()=>{wellnessExpanded=wellness.open};
   editor.append(label,head,statusLine,fieldset('Flow',flowGroup),fieldset('Symptoms',symptomGroup),fieldset('Mood',moodGroup),wellness,E('p','Changes are saved automatically. Wellness numbers and notes save when you leave the field.','dash-muted'))

 }
 const hist=E('section',null,'card hist-card');
 function renderHistory(){
  hist.replaceChildren(add(E('div',null,'hist-head'),E('h2',tr('Period history')),(()=>{const b=button('Add a missed period',()=>openPeriodSheet());b.className='secondary';return b})()));
  if(!summary.episodes.length){hist.append(E('p','No periods recorded yet. Tap “Log period” to add your last period — past periods count too.','dash-muted'));return}
  const eps=summary.episodes.slice().reverse().slice(0,24);
  eps.forEach((p,i)=>{const duration=dayNumber(p.end_date)-dayNumber(p.start_date)+1,prevEp=eps[i+1],gap=prevEp?dayNumber(p.start_date)-dayNumber(prevEp.start_date):null,row=periods.find(r=>r.start_date===p.start_date);
   const meta=duration+' day'+(duration===1?'':'s')+' of bleeding'+(gap?' · '+gap+'-day cycle before this':'')+(p.explicit?'':' · from daily flow logs');
   const acts=E('div',null,'hist-actions');
   const view=button('View',()=>{showTab('log');month=new Date(p.start_date.slice(0,7)+'-01T00:00:00Z');chooseDate(p.start_date)});view.className='link-btn';view.setAttribute('aria-label','View '+dashDate(p.start_date)+' on calendar');acts.append(view);
   if(row){const ed=button('Edit',()=>openPeriodSheet(row));ed.className='link-btn';ed.setAttribute('aria-label','Edit period starting '+dashDate(p.start_date));const del=button('Delete',async()=>{if(!confirm('Delete the period starting '+dashDate(p.start_date)+'? Daily flow entries stay in your log.'))return;checked(await db.from('cycle_periods').delete().eq('id',row.id).eq('user_id',uid));notice('Period deleted.');await open('cycle')});del.className='link-btn link-danger';del.setAttribute('aria-label','Delete period starting '+dashDate(p.start_date));acts.append(ed,del)}
   else{const conf=button('Confirm dates',()=>openPeriodSheet({start_date:p.start_date,end_date:p.end_date}));conf.className='link-btn';acts.append(conf)}
   hist.append(add(E('div',null,'cycle-history-item'),add(E('div'),E('strong',dashDate(p.start_date)+(p.end_date!==p.start_date?' – '+dashDate(p.end_date):'')),E('p',meta,'dash-muted')),acts))});
  if(summary.episodes.some(p=>!p.explicit))hist.append(E('p','Periods marked “from daily flow logs” were built from days you logged flow. Confirm their dates for more reliable insights.','dash-muted'));
 }
 const insights=E('div',null,'cycle-insights');
 function renderInsights(){
  insights.replaceChildren();const starts=outlookStarts(),gaps=cycleGaps(starts),reg=regularity(gaps),out=cycleOutlook(starts,now,fmtDate,uiLanguage);
  const avgBleed=summary.episodes.length?Math.round(summary.episodes.reduce((n,p)=>n+dayNumber(p.end_date)-dayNumber(p.start_date)+1,0)/summary.episodes.length):null;
  const stat=(l,v)=>add(E('div',null,'cycle-stat'),E('small',l),E('strong',v));
  const recent=gaps.slice(-6);
  insights.append(add(E('section',null,'card'),E('h2','Your pattern'),add(E('div',null,'cycle-stats'),stat(tr('Recorded cycle average'),recent.length?Math.round(recent.reduce((a,b)=>a+b,0)/recent.length)+' days':'—'),stat('Shortest · longest',recent.length?Math.min(...recent)+' · '+Math.max(...recent)+' days':'—'),stat(tr('Recorded bleeding average'),avgBleed?avgBleed+' days':'—'),stat('Periods recorded',String(summary.episodes.length))),E('p',reg.detail,'dash-muted')));
  if(recent.length){const max=Math.max(...recent,35),chart=E('div',null,'cycle-bars');chart.setAttribute('role','img');chart.setAttribute('aria-label','Recorded cycle lengths: '+recent.join(', ')+' days');
   const band=E('div',null,'cycle-band');band.style.bottom=(21/max*100)+'%';band.style.height=((35-21)/max*100)+'%';band.title='21–35 days';chart.append(band);
   for(const g of recent){const bar=add(E('div',null,'cycle-bar'+(g<21||g>35?' is-out':'')),E('span',String(g)));bar.style.height=Math.max(8,g/max*100)+'%';chart.append(bar)}
   insights.append(add(E('section',null,'card'),E('h2','Cycle lengths'),chart,E('p','Shaded band: the common 21–35 day range. Bars outside it are highlighted.','dash-muted')))}
  insights.append(add(E('section',null,'card'),E('h2','About the estimate'),E('p',out.detail),E('p','OvaCare only uses dates you have recorded. It does not predict ovulation or fertile days and must not be used for contraception.','dash-muted')));
  const seek=add(E('section',null,'card'),E('h2',tr('When to seek care')),E('p','Talk to a doctor if your cycles are often shorter than 21 or longer than 35 days, you go more than 90 days without a period, or pain or heavy bleeding disrupts daily life. These can have many causes, including PCOS or thyroid problems.','dash-muted'),E('p','Seek urgent care for sudden severe pelvic pain, or very heavy bleeding with dizziness or fainting — call 999.','dash-muted'));
  const docs=button('Find a doctor',()=>open('doctors'));docs.className='secondary';seek.append(docs);insights.append(seek);
 }
 const logPanel=add(E('div',null,'live-cycle-layout'),add(E('div',null,'live-cycle-left'),cal),add(E('div',null,'live-cycle-right'),editor));
 panels.log=add(E('div',null,'cycle-panel'),logPanel);panels.history=add(E('div',null,'cycle-panel'),hist);panels.insights=add(E('div',null,'cycle-panel'),insights);
 for(const [k,p] of Object.entries(panels)){p.setAttribute('role','tabpanel');p.setAttribute('aria-label',k);root.append(p)}
 showTab(cycleTab&&panels[cycleTab]?cycleTab:'log');renderCalendar();renderHistory();renderInsights();renderEditor();
 return root
};


/* Safe Markdown subset for AI answers. Model text is never inserted as HTML. */
function guideInline(parent,text){
  const pattern=/(\*\*[^*\n]+\*\*|__[^_\n]+__|\*[^*\n]+\*|_[^_\n]+_|`[^`\n]+`|\[[^\]\n]+\]\([^\s)\n]+\))/g;
  let cursor=0;
  for(const match of String(text).matchAll(pattern)){
    parent.append(document.createTextNode(text.slice(cursor,match.index)));
    const token=match[0];
    if(token.startsWith('**')||token.startsWith('__'))parent.append(E('strong',token.slice(2,-2)));
    else if(token.startsWith('*')||token.startsWith('_'))parent.append(E('em',token.slice(1,-1)));
    else if(token.charCodeAt(0)===96)parent.append(E('code',token.slice(1,-1)));
    else{const parts=token.match(/^\[([^\]]+)\]\(([^)]+)\)$/);parent.append(document.createTextNode(parts?.[1]||token));}
    cursor=match.index+token.length;
  }
  parent.append(document.createTextNode(text.slice(cursor)));
  return parent
}
function guideMarkdown(raw){
  const root=E('div',null,'guide-markdown');
  let text=String(raw||'No response returned.').replace(/\r\n?/g,'\n');
  // Older saved answers lost some line breaks during safety filtering.
  text=text.replace(/[ \t]+(?=#{1,6}[ \t]+\S)/g,'\n\n');
  const lines=text.split('\n').flatMap(line=>line.trimStart().startsWith('|')?[line]:line.replace(/[ \t]+(?=-[ \t]+\*\*)/g,'\n').replace(/([.!?।])[ \t]+(?=[0-9০-৯]+[.)][ \t]+\*\*)/g,'$1\n').split('\n'));
  const cells=line=>line.trim().replace(/^\|/,'').replace(/\|$/,'').split(/(?<!\\)\|/).map(x=>x.trim().replace(/\\\|/g,'|'));
  const separator=line=>{const c=cells(line);return c.length>1&&c.every(x=>/^:?-{3,}:?$/.test(x))};
  const item=line=>line.match(/^\s*(?:([-+*])|([0-9০-৯]+)[.)])\s+(.+)$/);
  let i=0;
  while(i<lines.length){
    const line=lines[i].trim();
    if(!line){i++;continue}
    const heading=line.match(/^(#{1,6})\s+(.+)$/);
    if(heading){root.append(guideInline(E(heading[1].length===1?'h3':'h4'),heading[2].replace(/\s+#+$/,'')));i++;continue}
    if(/^(-{3,}|\*{3,}|_{3,})$/.test(line)){root.append(E('hr'));i++;continue}
    if(line.includes('|')&&i+1<lines.length&&separator(lines[i+1])){
      const headers=cells(line),aligns=cells(lines[i+1]);
      if(headers.length===aligns.length&&headers.length<=12){
        const table=E('table',null,'guide-md-table'),head=E('thead'),tr=E('tr'),body=E('tbody');
        for(const h of headers){const th=guideInline(E('th'),h);th.scope='col';tr.append(th)}head.append(tr);table.append(head,body);i+=2;
        while(i<lines.length&&lines[i].includes('|')&&!separator(lines[i])){
          const values=cells(lines[i]);if(values.length!==headers.length)break;
          const row=E('tr');values.forEach((v,j)=>{const td=guideInline(E('td'),v);td.dataset.label=headers[j].replace(/[*_]/g,'');row.append(td)});body.append(row);i++;
        }
        const wrap=add(E('div',null,'guide-table-scroll'),table);wrap.tabIndex=0;wrap.setAttribute('aria-label','Scrollable answer table');root.append(wrap);continue;
      }
    }
    const bullet=item(line);
    if(bullet){
      const ordered=!!bullet[2],list=E(ordered?'ol':'ul');
      if(ordered&&/^\d+$/.test(bullet[2]))list.start=Number(bullet[2]);
      while(i<lines.length){const next=item(lines[i]);if(!next||!!next[2]!==ordered)break;list.append(guideInline(E('li'),next[3]));i++}
      root.append(list);continue;
    }
    if(line.startsWith('> ')){root.append(guideInline(E('blockquote'),line.slice(2)));i++;continue}
    const paragraph=[line];i++;
    while(i<lines.length&&lines[i].trim()&&!/^\s*(?:#{1,6}\s|>\s|[-*_]{3,}\s*$)/.test(lines[i])&&!item(lines[i])&&!(lines[i].includes('|')&&i+1<lines.length&&separator(lines[i+1]))){paragraph.push(lines[i].trim());i++}
    const p=E('p');paragraph.forEach((part,j)=>{if(j)p.append(E('br'));guideInline(p,part)});root.append(p);
  }
  return root;
}

const guideContextOptions=[['profile','Health profile','Selected conditions, age range and dietary preferences'],['reports','Confirmed report results','Latest user-confirmed lab values, not raw reports'],['cycle','Cycle history','Logged period dates and recent flow entries'],['symptoms','Symptoms & mood','Last 30 days of symptom and mood summaries'],['wellness','Wellness history','Recent sleep, water and movement averages'],['medications','Medication reminders','Names of active self-entered reminders, not doses']];
let guideDraftState=null;

// Shared engine (core/safety-core.js) — identical rules for guest, signed-in and server checks.
function localUrgency(text){return assessSafety(text).kind}
function showEmergency(message,lang='en',kind='urgent'){
 const previous=document.querySelector('.urgent-dialog');if(previous)previous.remove();
 const bn=lang==='bn',crisis=kind==='self_harm',overlay=E('dialog',null,'urgent-dialog'+(crisis?' urgent-crisis':'')),title=E('h2',crisis?(bn?'আপনি একা নন':'You are not alone'):(bn?'জরুরি চিকিৎসা নিন':'Seek urgent medical care'));title.id='urgent-title';
 overlay.setAttribute('aria-labelledby',title.id);overlay.setAttribute('aria-modal','true');
 const call=E('a',bn?'৯৯৯-এ কল করুন':'Call 999','urgent-call');call.href='tel:999';
 const nearby=E('p',crisis?(bn?'আমি এখন খুব কষ্টে আছি এবং নিরাপদ বোধ করছি না। অনুগ্রহ করে আমার সঙ্গে থাকুন এবং সাহায্য পেতে আমাকে সাহায্য করুন।':'I am going through something very hard and do not feel safe right now. Please stay with me and help me get support.'):(bn?'আমার এখন জরুরি চিকিৎসা দরকার। অনুগ্রহ করে আমার সঙ্গে থাকুন এবং ৯৯৯-এ কল করতে বা নিকটস্থ হাসপাতালের জরুরি বিভাগে যেতে সাহায্য করুন।':'I may need urgent medical care. Please stay with me and help me call 999 or reach the nearest hospital emergency department.'),'urgent-nearby');nearby.hidden=true;
 const show=button(bn?'কাছের কাউকে দেখান':'Show someone nearby',()=>{nearby.hidden=false;nearby.scrollIntoView({block:'nearest'})});show.className='urgent-secondary';
 const close=button(crisis?(bn?'কথা চালিয়ে যান':'Keep talking with OvaCare'):(bn?'চ্যাটে ফিরে যান':'Return to chat'),()=>overlay.close());close.className='urgent-secondary';
 overlay.append(E('p',crisis?'OVACARE · SUPPORT':'OVACARE · SAFETY','urgent-eyebrow'),title,E('p',message|| (bn?'এখনই নিকটস্থ হাসপাতালের জরুরি বিভাগে যান অথবা ৯৯৯-এ কল করুন।':'Go to the nearest hospital emergency department or call 999 now.')),call,show,nearby,close,E('small',bn?'OvaCare জরুরি সেবা নয়। চ্যাটের উত্তরের জন্য অপেক্ষা করবেন না।':'OvaCare is not an emergency service. Do not wait for a chat response.'));
 overlay.addEventListener('close',()=>overlay.remove(),{once:true});document.body.append(overlay);overlay.showModal();call.focus()
}

// Suggested first questions based only on conditions the user listed in their own profile. Nothing is inferred.
function guideStarters(p){const bn=uiLanguage==='bn',codes=new Set([...(p?.care_condition_codes||[]),...(p?.care_confirmed_codes||[])]),out=[];
 if(codes.has('pcos'))out.push(bn?'প্রতিদিনের জীবনে PCOS-এর উপসর্গ কীভাবে সামলাব?':'How can I manage PCOS symptoms day to day?');
 if(['hypothyroidism','hyperthyroidism','thyroid_unspecified'].some(c=>codes.has(c)))out.push(bn?'থাইরয়েডের সমস্যা মাসিকে কীভাবে প্রভাব ফেলে?':'How can thyroid problems affect my periods?');
 if(codes.has('endometriosis'))out.push(bn?'এন্ডোমেট্রিওসিস নিয়ে চিকিৎসককে কী জিজ্ঞেস করব?':'What should I ask my doctor about endometriosis?');
 if(codes.has('ovarian_cyst'))out.push(bn?'ওভারিয়ান সিস্ট নিয়ে চিকিৎসককে কী জিজ্ঞেস করব?':'What should I ask my doctor about an ovarian cyst?');
 return out.slice(0,2)}
pages.guide=async()=>{
 const uid=user.id,root=E('div',null,'guide-workspace'),state=guideDraftState?.uid===uid?guideDraftState:{uid,share:{},lang:uiLanguage,messages:[],historyOnly:false};
 guideDraftState=state;
 if(moodGuideDraft?.uid===uid&&!state.pending){state.messages=[];state.share={};state.historyOnly=false;conversation=null;state.draft=moodGuideDraft.text;moodGuideDraft=null}
 const [history,member,guideProfile]=await Promise.all([own('ai_conversations','updated_at').catch(()=>[]),getBilling().catch(()=>null),getProfile().catch(()=>({}))]);
 const personalStarters=guideStarters(guideProfile);const usage=E('p',member?member.usage.chat_used+' / '+member.usage.chat_limit+' AI Guide messages used today':'AI allowance unavailable','dash-muted');
 if(user?.id!==uid)return root;
 const lang=select([['en','English'],['bn','বাংলা'],['banglish','Banglish']],state.lang);lang.onchange=()=>state.lang=lang.value;
 const msg=E('textarea');msg.placeholder='Ask anything about your health…';msg.maxLength=2000;msg.rows=3;msg.value=state.draft||'';msg.oninput=()=>state.draft=msg.value;
 const log=E('div',null,'live-chat guide-chat-log');log.setAttribute('aria-live','polite');
 const hint=E('p','','dash-muted');hint.setAttribute('role','status');
 const shareBox=E('div',null,'guide-context-list'),checks=new Map();let running=Boolean(state.pending);
 function addMessage(item){const message=add(E('div',null,'live-message '+(item.role==='user'?'user':'guide-assistant')),E('strong',item.role==='user'?'You':item.safety_flag==='urgent'?'Urgent-care guidance':'OvaCare'),item.role==='user'?E('p',item.content||''):guideMarkdown(item.content));if(item.safety_flag==='urgent')message.classList.add('guide-urgent');if(Array.isArray(item.citations)&&item.citations.length){const list=E('ol',null,'guide-citations');for(const c of item.citations.slice(0,5)){let u=null;try{u=new globalThis.URL(c.url)}catch{}const li=E('li');if(u&&u.protocol==='https:'&&/(^|\.)(who\.int|doi\.org|mchri\.org\.au|monash\.edu|nhs\.uk|aafp\.org)$/.test(u.hostname)){const a=E('a',String(c.title||u.hostname).slice(0,160));a.href=u.href;a.target='_blank';a.rel='noopener noreferrer';li.append(E('span','['+String(c.ref||'')+'] '),a)}else li.textContent=String(c.title||'').slice(0,160);list.append(li)}message.append(add(E('details',null,'guide-sources'),E('summary',(item.demo_retrieved?tr('Sources retrieved for this question'):tr('Sources'))+' ('+item.citations.length+')'),list))}if(item.role!=='user'&&item.safety_flag!=='urgent'){const trust=add(E('div',null,'guide-trust'),E('span',tr('Safety-screened'),'guide-chip guide-chip-safe'));if(item.citations?.length)trust.append(E('span',item.citations.length+' '+tr(item.citations.length===1?'source':'sources'),'guide-chip'));if(item.demo_retrieved)trust.append(E('span',tr('Guest demo · not live AI'),'guide-chip guide-chip-demo'));message.append(trust)}const used=Array.isArray(item.context_used)?item.context_used:[];if(used.length)message.append(E('p','Context used: '+used.map(k=>guideContextOptions.find(x=>x[0]===k)?.[1]||k).join(' · '),'guide-used-context'));log.append(message)}
 function draw(){log.replaceChildren();if(!state.messages.length){const chips=E('div',null,'guide-starters');for(const q of [tr('Is my cycle regular?'),tr('What do my latest lab results mean?'),tr('Affordable PCOS-friendly Bangladeshi meals'),tr('Prepare questions for my doctor'),'মাসিক অনিয়মিত কেন হয়?']){const chip=button(q,()=>{if(!state.historyOnly&&!running){msg.value=q;state.draft=q;msg.focus()}});chip.className='guide-chip-button';chips.append(chip)}if(personalStarters.length){const mine=add(E('div',null,'guide-personal'),E('p',uiLanguage==='bn'?'আপনার প্রোফাইল অনুযায়ী প্রস্তাব':'Suggested for your profile','guide-personal-label'));for(const q of personalStarters){const chip=button(q,()=>{if(!state.historyOnly&&!running){msg.value=q;state.draft=q;msg.focus()}});chip.className='guide-chip-button guide-chip-personal';mine.append(chip)}chips.prepend(mine)}log.append(add(E('div',null,'guide-empty'),E('strong',tr('What would you like to understand today?')),E('p',tr('Answers are grounded in reviewed sources and every message is safety-screened first. Educational support, not a diagnosis.'),'dash-muted'),chips))}else for(const item of state.messages)addMessage(item);
 if(state.pending){
  const bn=uiLanguage==='bn',pending=E('div',null,'guide-pending'),dots=E('span',null,'guide-typing-dots');
  dots.setAttribute('aria-hidden','true');for(let i=0;i<3;i++)dots.append(E('span'));
  pending.append(dots,add(E('div',null,'guide-pending-copy'),E('strong',bn?'OvaCare উত্তর প্রস্তুত করছে…':'OvaCare is preparing your answer…'),E('small',state.pending.slow?(bn?'এতে একটু বেশি সময় লাগছে। আপনার প্রশ্ন পাঠানো হয়েছে।':'This is taking a little longer. Your question has been sent.'):(bn?'নিরাপত্তা যাচাই ও উত্তর প্রস্তুত হচ্ছে।':'Checking your question and preparing a response.'))));
  log.append(pending);
 }log.scrollTop=log.scrollHeight}
 function syncControls(){running=Boolean(state.pending);const chosen=Object.values(state.share).filter(Boolean).length;context.querySelector('summary').textContent=(walkthroughMode?'Local fictional context: ':'Data shared: ')+(chosen?chosen+' categories':'none');for(const [k,c] of checks){c.checked=state.share[k]===true;c.disabled=running||state.historyOnly}msg.disabled=running||state.historyOnly;lang.disabled=running||state.historyOnly;run.disabled=running||state.historyOnly;historyPick.disabled=running;newChat.disabled=running;run.textContent=running?(uiLanguage==='bn'?'অপেক্ষা করুন…':'Please wait…'):tr('Send');run.classList.toggle('is-pending',running);run.setAttribute('aria-busy',String(running));hint.textContent=running?(uiLanguage==='bn'?'প্রশ্ন পাঠানো হয়েছে। উত্তর আসছে।':'Question sent. Waiting for the reply.'):state.historyOnly?'Saved conversation · read only. Start a new conversation to ask more.':Object.values(state.share).some(Boolean)?(demoMode?'Selected fictional record categories stay in this browser.':'Selected records will be shared with the configured AI providers when you send.'):'General guidance only · no saved health records shared.'}
 function reset(clearShare=true){conversation=null;state.messages=[];state.historyOnly=false;state.draft='';if(clearShare)state.share={};msg.value='';historyPick.value='';draw();syncControls()}
 for(const [key,title,description] of guideContextOptions){const cb=input('checkbox');cb.setAttribute('aria-label',title);checks.set(key,cb);cb.checked=state.share[key]===true;cb.onchange=()=>{const value=cb.checked;if(conversation||state.messages.length){state.messages=[];conversation=null;historyPick.value='';draw();notice('A new chat was started for your changed sharing choices. Previous chats remain in history.')}state.share[key]=value;syncControls()};shareBox.append(add(E('label',null,'guide-context-item'),cb,add(E('span'),E('strong',title),E('small',description))))}
 const context=add(E('details',null,'guide-sharing'),E('summary',tr('Data shared: none')),card('Personalize your answers',E('p',demoMode?'Guest demo answers come from matching summaries in OvaCare’s knowledge base, not live AI. Nothing is sent to an AI provider. Do not enter personal health details.':'Choose which saved records OvaCare may send to Gemini or Groq for this chat. All options are off by default. Your typed messages are always sent when you choose Send.','dash-muted'),shareBox,E('p','Name, email, phone number and raw documents are not included in these selected context blocks. Older messages may contain information you typed or previously shared. Changing sharing choices starts a new chat.','dash-muted')));
 const historyPick=select([['','Choose a previous chat'],...history.map(h=>[h.id,h.title||'Previous conversation'])],'');
 historyPick.onchange=async()=>{if(running)return;const id=historyPick.value;if(!id){reset();return}try{const rows=checked(await db.from('ai_messages').select('role,content,context_used,safety_flag,created_at').eq('user_id',uid).eq('conversation_id',id).order('created_at',{ascending:true}).limit(100));if(user?.id!==uid)return;conversation=null;state.messages=rows;state.share={};state.historyOnly=true;state.draft='';msg.value='';draw();syncControls()}catch(e){notice(e.message,true)}};
 const newChat=button('New conversation',()=>reset());newChat.className='secondary';
 const run=button('Send',async()=>{const m=msg.value.trim();if(!m)throw Error('Enter a question.');if(running||state.historyOnly||user?.id!==uid)return;{const kind=localUrgency(m);if(kind){const content=urgentNotice(kind,state.lang);state.messages.push({role:'user',content:m},{role:'assistant',content,safety_flag:'urgent'});state.draft='';msg.value='';draw();showEmergency(content,state.lang,kind);return}}const pending={slow:false};state.pending=pending;state.draft='';msg.value='';const item={role:'user',content:m};state.messages.push(item);state.refresh?.();
 const timer=setTimeout(()=>{if(state.pending===pending){pending.slow=true;state.refresh?.()}},12000);try{
  const share=Object.fromEntries(guideContextOptions.map(([k])=>[k,state.share[k]===true]));
  for(const [k,granted] of Object.entries(share))if(granted&&!demoMode)await insert('consents',{consent_type:'ai_guide_'+k,granted:true});
  if(user?.id!==uid)return;
  const result=await api('guide',{message:m,language:state.lang,conversation_id:conversation,share});
  if(user?.id!==uid||guideDraftState!==state)return;
  conversation=result.conversation_id||null;const demoAnswer=demoMode&&result.message?.safety_flag!=='urgent';state.messages.push({...result.message,...(demoAnswer?{demo_retrieved:true}:{}),role:'assistant',content:result.message?.content||'No response returned.',context_used:result.context_used||result.message?.context_used||[]});
  if(result.message?.safety_flag==='urgent')showEmergency(result.message.content,state.lang,result.message?.safety_kind||'urgent');notice('Response received.');getBilling().then(m=>{if(user?.id===uid)usage.textContent=m.usage.chat_used+' / '+m.usage.chat_limit+' AI Guide messages used today'}).catch(()=>{});
 }catch(e){if(user?.id===uid&&guideDraftState===state){state.messages=state.messages.filter(x=>x!==item);state.draft=m;notice('Could not get an answer. Your question is still in the message box. Tap Send to retry. For urgent symptoms, seek care now.',true)}}finally{clearTimeout(timer);if(state.pending===pending){state.pending=null;state.refresh?.()}}});
 run.className='button guide-send';
 msg.onkeydown=e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();run.click()}};
 usage.className='guide-usage';
 const chat=add(E('section',null,'card guide-shell'),add(E('div',null,'guide-topbar'),add(E('div',null,'guide-toolbar'),field('Language',lang),field('Chat history',historyPick),newChat),usage),context,log,add(E('div',null,'guide-composer'),field('Your question',msg),run,hint),E('p',tr('Emergency? Severe pain, very heavy bleeding or fainting — call 999 or go to an emergency department now. Do not wait for a chat reply.'),'guide-footnote'));
 if(walkthroughMode){const use=button('Use Sara’s sample question & records',()=>{if(running)return;reset();state.share={cycle:true,symptoms:true,reports:true};state.draft=walkthroughQuestion;msg.value=walkthroughQuestion;state.lang='en';lang.value='en';syncControls();msg.focus()});root.append(card('Ask the demonstration question',E('p','This uses selected fictional history locally. The response combines retrieved educational material with record-based questions, not live AI.','dash-muted'),use))}
 root.append(add(E('header',null,'report-heading'),add(E('div'),E('p',tr('YOUR HEALTH COMPANION'),'dash-eyebrow'),E('h2',tr('Ask OvaCare'))),visitSummaryButton()),add(E('div',null,'guide-grid guide-grid-single'),chat));state.refresh=()=>{if(user?.id!==uid||guideDraftState!==state)return;msg.value=state.draft||'';if(conversation&&!Array.from(historyPick.options).some(o=>o.value===conversation)){const option=E('option',(state.messages.find(i=>i.role==='user')?.content||'Previous conversation').slice(0,60));option.value=conversation;historyPick.append(option)}draw();syncControls()};state.refresh();return root
};


/* Curated public chamber directory, not AI-generated or a live booking feed.
   Source review: 2026-12-11. Provider listings may change; confirm directly. */
const doctorBranches={
 uttara:{area:'Uttara',name:'Ibn Sina Diagnostic & Consultation Center',address:'House 52, Garib-E-Newaz Avenue, Sector 13, Uttara, Dhaka 1230, Bangladesh',phone:'09610009612'},
 dhanmondi:{area:'Dhanmondi',name:'Ibn Sina Diagnostic & Imaging Center',address:'House 48, Road 9/A, Dhanmondi, Dhaka 1209, Bangladesh',phone:'10615'},
 bashundhara:{area:'Bashundhara',name:'Evercare Hospital Dhaka',address:'Plot 81, Block E, Bashundhara R/A, Dhaka 1229, Bangladesh',phone:'10678'}
};
const doctorSpecialties={gyn:'Gynecology & obstetrics',endo:'Endocrinology',medicine:'Internal medicine',derm:'Dermatology',mental:'Mental health',nutrition:'Clinical nutrition',fertility:'Reproductive medicine & fertility'};
const doctorDirectory=[
 ['uttara','gyn','Prof. Dr. Tahmina Hossain','MBBS, FCPS (Obs & Gynae)','https://www.ibnsinatrust.com/view_departmentwiseDoctor.php?id=144'],
 ['uttara','gyn','Dr. Rebeka Tarannum (Sammi)','MBBS, BCS, FCPS (Gynae & Obs), FCPS (Fetomaternal Medicine)','https://www.ibnsinatrust.com/view_departmentwiseDoctor.php?id=144'],
 ['uttara','gyn','Dr. Sadia Mahfiza Khanam','MBBS, BCS, FCPS (Obs & Gynae)','https://www.ibnsinatrust.com/view_departmentwiseDoctor.php?id=144'],
 ['uttara','endo','Dr. Mohammad Imtiaj Mahbub','MBBS, MD (Endocrinology & Metabolism)','https://ibnsinatrust.com/view_departmentwiseDoctor.php?id=475'],
 ['uttara','endo','Dr. Tania Tofail','MBBS, MRCP, MD (Endocrinology)','https://ibnsinatrust.com/view_departmentwiseDoctor.php?id=475'],
 ['uttara','medicine','Dr. Md. Mamun Or Rashid Ibne Harun','MBBS, BCS (Health), FCPS (Medicine)','https://www.ibnsinatrust.com/view_departmentwiseDoctor.php?id=235'],
 ['dhanmondi','gyn','Dr. Kamrun Sattar (Dalia)','MBBS, FCPS (Gynae & Obs), MCPS, DGO','https://ibnsinatrust.com/view_departmentwiseDoctor.php?id=15'],
 ['dhanmondi','gyn','Prof. Dr. Masuda Begum Ranu','MBBS, FCPS (Gynae & Obs)','https://ibnsinatrust.com/view_departmentwiseDoctor.php?id=15'],
 ['dhanmondi','gyn','Dr. Fahmida Bayes Kakan','MBBS, MS (Gynaecology & Obs)','https://ibnsinatrust.com/view_departmentwiseDoctor.php?id=15'],
 ['dhanmondi','endo','Prof. Dr. Sultana Marufa Shefin','MBBS, MD (Endocrinology)','https://www.ibnsinatrust.com/view_doctor_profile_up.php?id=116'],
 ['dhanmondi','endo','Dr. Mohammad Jahangir Alam','MBBS, MD (Endocrinology & Metabolism)','https://ibnsinatrust.com/view_departmentwiseDoctor.php?id=578'],
 ['bashundhara','gyn','Dr. Mrinal Kumar Sarker','MBBS, DGO, FCPS','https://www.evercarebd.com/en/dhaka/doctors/dr-mrinal-kumar-sarker-obstetrics-gyneacology'],
 ['bashundhara','endo','Prof. Dr. Abdul Mannan Sarker','MBBS, DEM, MD (Endocrinology)','https://www.evercarebd.com/en/dhaka/doctors/prof-dr-abdul-mannan-sarker']
].map(([branch,specialty,name,qualification,source])=>({...doctorBranches[branch],branch,specialty,name,qualification,source}));
// Curated provider-directory entries, reviewed 2026-12-12. No inferred chamber locations.
const regionalClinics={"ctg":["Chattogram","Panchlaish","Ibn Sina Diagnostic & Consultation Center","12/A, Road 2, Katalganj R/A, Panchlaish, Chattogram","09610009622"],"bog":["Bogura","Kanojgari","Ibn Sina Diagnostic & Consultation Center","1103/1116, Sherpur Road, Kanojgari, Bogura Sadar","09610009617"],"jas":["Jashore","Daratana","Ibn Sina Hospital & Diagnostic Center","68 Jail Road, Daratana, Ghope, Jashore","09610009624"],"cum":["Cumilla","","Ibn Sina Diagnostic & Consultation Center","Cumilla, Bangladesh · confirm exact address with chamber","01841212275"],"raj":["Rajshahi","Laxmipur","Popular Diagnostic Centre","474 Chowdhury Tower, Laxmipur, Rajshahi","10636"],"ran":["Rangpur","Dhap","Popular Diagnostic Centre","77/1 Road 1, Dhap, Jail Road, Rangpur","09666787813"],"din":["Dinajpur","Upashahar","Popular Diagnostic Centre","44, No. 1 Upashahar, Fulbari Bus Stand, Dinajpur","09666787815"],"khul":["Khulna","","Popular Diagnostic Centre","Khulna, Bangladesh · confirm exact address with chamber","09666787821"],"mym":["Mymensingh","Charpara","Popular Diagnostic Centre","171 Charpara, Mymensingh","09666787814"],"bar":["Barishal","South Alekanda","Popular Diagnostic Centre","109, 955 Shahid Nazrul Islam Sarak, South Alekanda, Banglabazar, Barishal","10636"],"syl":["Sylhet","","Ibn Sina Hospital Sylhet Limited","Sylhet, Bangladesh · confirm consultation branch by phone","09610009640"],"noa":["Noakhali","","Popular Diagnostic Centre","Noakhali, Bangladesh · confirm exact address with chamber","09666787818"],"kus":["Kushtia","","Popular Diagnostic Centre","Kushtia, Bangladesh · confirm exact address with chamber","09666787817"],"tan":["Tangail","","Popular Diagnostic Centre","Tangail, Bangladesh · confirm exact address with chamber","09666787824"],"nar":["Narayanganj","Chashara","Popular Diagnostic Centre","231/4 Bangabandhu Road, Balur Math, Chashara, Narayanganj","09666787804"],"gaz":["Gazipur","Joydebpur","Popular Diagnostic Centre","Shib Bari More, Joydebpur, Gazipur Sadar","09666787816"]};
const regionalDirectory=[["ctg","gyn","Dr. Marjan Siddika Rupsa","Gynaecology, obstetrics & infertility","https://ibnsinatrust.com/index.php/index/user/setLocale/view_departmentwiseDoctor.php?id=766"],["ctg","gyn","Dr. Syeda Shirin Akter","Gynaecology, obstetrics & infertility","https://ibnsinatrust.com/index.php/index/user/setLocale/view_departmentwiseDoctor.php?id=683"],["ctg","gyn","Dr. Zayeda Sultana","Gynaecology, obstetrics & infertility","https://ibnsinatrust.com/index.php/index/user/setLocale/view_departmentwiseDoctor.php?id=683"],["ctg","medicine","Dr. Romana Afaz Ireen","MBBS, BCS, FCPS (Medicine)","https://www.ibnsinatrust.com/view_departmentwiseDoctor.php?id=514"],["bog","gyn","Dr. Aeysha Begum","Gynaecology","https://ibnsinatrust.com/index.php/index/user/setLocale/view_departmentwiseDoctor.php?id=766"],["bog","gyn","Dr. Hasina Akhter Rekha","Gynaecology","https://ibnsinatrust.com/index.php/backend/upload/view_departmentwiseDoctor.php?id=511"],["bog","endo","Lt. Col. Dr. Md. Abdullah Al Mamun","Endocrinology","https://www.ibnsinatrust.com/index.php/install/view_departmentwiseDoctor.php?id=5"],["jas","gyn","Dr. Rehana Sultana Kana","Gynaecology & obstetrics","https://ibnsinatrust.com/index.php/backend/upload/view_departmentwiseDoctor.php?id=511"],["cum","gyn","Dr. Fatematul Jannat Tania","Gynaecology","https://www.ibnsinatrust.com/index.php/upload/view_departmentwiseDoctor.php?id=183"],["cum","medicine","Dr. Mostaque Ahmed","Medicine","https://www.ibnsinatrust.com/index.php/install/view_departmentwiseDoctor.php?id=5"],["raj","gyn","Prof. Dr. Shahela Jesmin Shilpee","Gynaecology","https://www.populardiagnostic.com/doctors/gynaecology/prof-dr-shahela-jesmin-shilpee-gynaecology/2701"],["raj","gyn","Asstt. Prof. Dr. Eleza Khanom","MBBS, BCS, FCPS (Gynae & Obs)","https://www.populardiagnostic.com/doctors/infertility-gynae"],["ran","gyn","Prof. Dr. Aziza Begum Lucy","MBBS, DGO, FCPS (Gynae)","https://old.populardiagnostic.com/our-doctor-profile/3671"],["ran","gyn","Prof. Dr. Shahi Farzana Tasmin","MBBS, FCPS (Gynae)","https://old.populardiagnostic.com/our-doctor-profile/3648"],["ran","gyn","Asso. Prof. Dr. Rawshan Ara Begum (Bitu)","MBBS, DGO, FCPS (Gynae & Obs)","https://old.populardiagnostic.com/our-doctor-profile/3672"],["ran","gyn","Asso. Prof. Dr. Iffat Ara Tulip","MBBS, FCPS (Gynae & Obs)","https://old.populardiagnostic.com/our-doctor-profile/3650"],["din","gyn","Dr. Sima Basak","MBBS, FCPS (Gynae & Obs)","https://old.populardiagnostic.com/our-doctor-profile/4134/Dr.-Sima-Basak"],["din","gyn","Prof. Dr. Jahanara Begum (Munni)","MBBS, MCPS, DGO, FCPS","https://www.populardiagnostic.com/doctordetail/3805"],["din","gyn","Asstt. Prof. Dr. Siddika Sultana (Queen)","MBBS, FCPS (Gynae & Obs)","https://old.populardiagnostic.com/our-doctor-profile/3822"],["khul","gyn","Dr. Laxmi Rani Biswas","MBBS, BCS, DGO, FCPS (Obs & Gynae)","https://old.populardiagnostic.com/our-doctor-profile/6913"],["khul","gyn","Dr. Kaniz Mahmuda","MBBS, BCS, CMU, FCPS (Obs & Gynae)","https://old.populardiagnostic.com/our-doctor-profile/6935"],["mym","endo","Prof. Dr. Nizamul Karim Khan","MBBS, DEM, MACE","https://old.populardiagnostic.com/our-doctor-profile/2270"],["mym","medicine","Prof. Dr. Raihan Rotap Khan","Medicine","https://www.populardiagnostic.com/doctors/medicine/prof-dr-raihan-rotap-khan-medicine/2254"],["bar","gyn","Asst. Prof. Dr. Farzana Ferdous Munmun","Gynaecology","https://www.populardiagnostic.com/doctors/gynaecology/asst-prof-dr-farzana-ferdous-munmun-gynaecology/2235"],["bar","gyn","Prof. Dr. Rebeka Khanam","Gynaecology & infertility","https://www.populardiagnostic.com/doctors/infertility-gynae"],["bar","gyn","Asst. Prof. Dr. Tania Afroz Tani","Gynaecology & infertility","https://www.populardiagnostic.com/doctors/infertility-gynae"],["syl","gyn","Dr. Jamila Alam","MBBS, BCS, MCPS, DGO, FCPS (Gynae & Obs)","https://ibnsinahospitalsylhet.com.bd/consultant-details.php?id=dr-jamila-alam-26"],["syl","gyn","Dr. Rowshan Ara","MBBS, FCPS (Gynae & Obs), FCPS (Reproductive Endocrinology & Infertility)","https://ibnsinahospitalsylhet.com.bd/consultant-details.php?id=dr-rowshan-ara-1430"],["syl","gyn","Lt. Col. Dr. Marlina Roy","MBBS, FCPS (Gynae), MCPS, DGO","https://ibnsinahospitalsylhet.com.bd/consultant-details.php?id=lt-col-dr-marlina-roy-1435"],["noa","gyn","Asst. Prof. Dr. Jenifer Sharmin","MBBS, BCS, MS (Gynae & Obs), DMU","https://www.populardiagnostic.com/doctors/gynaecology/asst-pro-dr-jenifer-sharmin/8766"],["noa","gyn","Asst. Prof. Dr. Khaleda Aktar Khanam","MBBS, BCS, FCPS (Gynae & Obs), MMED, DMU","https://old.populardiagnostic.com/our-doctor-profile/3738"],["kus","gyn","Asst. Prof. Dr. Farhana Monsur (Jhumur)","MBBS, BCS, FCPS (Gynae & Obs)","https://www.populardiagnostic.com/doctors/gynaecology/asst-prof-dr-farhana-monsur-gynaecology/2498"],["kus","gyn","Asst. Prof. Dr. Sharmin Sultana Shefa","MBBS, BCS, MCPS, FCPS (Obs & Gynae)","https://old.populardiagnostic.com/our-doctor-profile/2497"],["tan","gyn","Asst. Prof. Dr. Rabeya Begum (Sumi)","MBBS, BCS, FCPS, MCPS (Gynae & Obs)","https://www.populardiagnostic.com/doctordetail/7629"],["nar","gyn","Dr. Kumar Tansen","MBBS, BCS, FCPS (Gynae & Obs)","https://www.populardiagnostic.com/doctors/infertility-gynae"],["nar","gyn","Asst. Prof. Dr. Gopa Kundu (Bonna)","MBBS, BCS, FCPS (Obs & Gynae), FCPS (Gynae Oncology)","https://www.populardiagnostic.com/doctors/gynae-oncology"],["gaz","gyn","Prof. Dr. Rifat Ara","MBBS, BCS, FCPS, MS (Gynae & Obs), FCPS (Gynae Oncology)","https://www.populardiagnostic.com/doctors/gynae-oncology"]].map(([key,specialty,name,qualification,source])=>{const [district,area,chamber,address,phone]=regionalClinics[key];return {branch:key,district,area,chamber,address,phone,specialty,name,qualification,source}});
for(const d of doctorDirectory){d.district='Dhaka';d.chamber=doctorBranches[d.branch].name}
doctorDirectory.push(...regionalDirectory);
const doctorConcerns=[
 ['general','General health / not sure',['medicine'],'A general physician or internal medicine clinician can help assess symptoms and guide referrals.'],
 ['cycle','Irregular periods / PCOS concerns',['gyn','endo'],'Gynecology can assess menstrual concerns; endocrinology can help evaluate hormone-related problems. This is not a diagnosis.'],
 ['thyroid','Thyroid / hormone concerns',['endo'],'An endocrinologist can evaluate hormone or thyroid concerns and review your test results.'],
 ['pelvic','Pelvic pain / ovarian concerns',['gyn'],'A gynecologist can evaluate ongoing pelvic or ovarian concerns. Sudden severe pain requires urgent care.'],
 ['fertility','Fertility / pregnancy planning',['gyn','fertility'],'Discuss fertility or pregnancy planning with a gynecology or reproductive medicine clinician.'],
 ['skin','Acne / unwanted hair',['derm','endo'],'A dermatologist can assess skin symptoms; an endocrinologist may be appropriate if hormone evaluation is needed.'],
 ['mood','Stress / emotional wellbeing',['mental'],'A qualified mental health professional can provide assessment and support.'],
 ['nutrition','Diet / nutrition support',['nutrition'],'A qualified clinical dietitian can help with individual nutrition needs.']
];
const doctorAreas=[['','Choose your area'],['uttara','Uttara / উত্তরা'],['dhanmondi','Dhanmondi / ধানমন্ডি'],['bashundhara','Bashundhara'],['mirpur','Mirpur'],['gulshan','Gulshan'],['banani','Banani'],['badda','Badda'],['mohammadpur','Mohammadpur'],['mohakhali','Mohakhali'],['farmgate','Farmgate'],['malibagh','Malibagh'],['rampura','Rampura'],['shahbag','Shahbag'],['other','Another area / city']];
// Bangladesh National Portal district list: https://bangladesh.gov.bd/views/district-list
const bdDistricts={"Dhaka":["Dhaka","Faridpur","Gazipur","Gopalganj","Kishoreganj","Madaripur","Manikganj","Munshiganj","Narayanganj","Narsingdi","Rajbari","Shariatpur","Tangail"],"Chattogram":["Bandarban","Brahmanbaria","Chandpur","Chattogram","Cumilla","Cox's Bazar","Feni","Khagrachhari","Lakshmipur","Noakhali","Rangamati"],"Khulna":["Bagerhat","Chuadanga","Jashore","Jhenaidah","Khulna","Kushtia","Magura","Meherpur","Narail","Satkhira"],"Rajshahi":["Bogura","Joypurhat","Naogaon","Natore","Chapainawabganj","Pabna","Rajshahi","Sirajganj"],"Sylhet":["Habiganj","Moulvibazar","Sunamganj","Sylhet"],"Rangpur":["Dinajpur","Gaibandha","Kurigram","Lalmonirhat","Nilphamari","Panchagarh","Rangpur","Thakurgaon"],"Mymensingh":["Jamalpur","Mymensingh","Netrokona","Sherpur"],"Barishal":["Barguna","Barishal","Bhola","Jhalokati","Patuakhali","Pirojpur"]};
const bdDivisionBangla={"Dhaka":"ঢাকা","Chattogram":"চট্টগ্রাম","Khulna":"খুলনা","Rajshahi":"রাজশাহী","Sylhet":"সিলেট","Rangpur":"রংপুর","Mymensingh":"ময়মনসিংহ","Barishal":"বরিশাল"};
const bdAreaSuggestions={"Chattogram":["Agrabad","Panchlaish","Chawkbazar","GEC Circle","Halishahar","Patenga"],"Sylhet":["Zindabazar","Ambarkhana","Subidbazar","Upashahar"],"Rajshahi":["Laxmipur","Shaheb Bazar","Boalia","Rajpara"],"Khulna":["Sonadanga","Khalishpur","Daulatpur"],"Barishal":["Sadar","Nathullabad","Rupatali"],"Rangpur":["Dhap","Sadar","Jahaj Company Mor"],"Mymensingh":["Charpara","Ganginarpar","Sadar"],"Cumilla":["Kandirpar","Sadar"],"Gazipur":["Tongi","Joydebpur","Konabari"],"Narayanganj":["Chashara","Fatullah","Siddhirganj"],"Bogura":["Satmatha","Sadar"],"Cox's Bazar":["Sadar","Chakaria"],"Madaripur":["Sadar","Shibchar","Rajoir","Kalkini","Dasar"]};
const baseDistrictAreaOptions=d=>d==='Dhaka'?[['','Whole district'],...doctorAreas.filter(a=>a[0]&&a[0]!=='other'),['Savar','Savar'],['Keraniganj','Keraniganj'],['other',tr('Other area / upazila')]]:[['','Whole district'],...[...new Set([...(bdAreaSuggestions[d]||[]),...regionalDirectory.filter(r=>r.district===d&&r.area).map(r=>r.area)])].map(a=>[a,a]),['other',tr('Other area / upazila')]];
const districtAreaOptions=(district,rows=[])=>{const items=baseDistrictAreaOptions(district),seen=new Set(items.map(([key,label])=>String(doctorBranches[key]?.area||label).split(' / ')[0].toLowerCase().trim()));const added=[];for(const r of rows){const name=String(r.area||'').trim();if(name&&!seen.has(name.toLowerCase())){seen.add(name.toLowerCase());added.push([name,name])}}return [...items.slice(0,-1),...added.sort((a,b)=>a[1].localeCompare(b[1])),items.at(-1)]};
async function readDoctorDistrict(district){
 const all=[];for(let offset=0;offset<2000;offset+=200){
  const rows=checked(await db.from('doctor_directory').select('id,division,district,area,branch,specialty,name,qualification,chamber,address,phone,source,source_reviewed_on,gender,consultation_fee_bdt,schedule_text').eq('district',district).eq('published',true).order('name').order('id').range(offset,offset+199));
  if(!Array.isArray(rows))throw Error('Directory unavailable');all.push(...rows);if(rows.length<200)return {rows:all,truncated:false}
 }
 return {rows:all,truncated:true}
}
const validDoctorDistrict=(division,district)=>!!bdDistricts[division]?.includes(district);
const doctorAreaLabel=k=>doctorBranches[k]?.area||doctorAreas.find(a=>a[0]===k)?.[1]||k||'';
const doctorMatches=(area,specialty,name='')=>doctorDirectory.filter(d=>d.branch===area&&(!specialty||d.specialty===specialty)&&(!name||[d.name,d.qualification,d.name+' '+d.address].join(' ').toLowerCase().includes(name.toLowerCase().trim())));
function doctorLink(label,url,cls='secondary doctor-link'){const a=E('a',label,cls);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a}
function doctorMaps(query){return 'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(query)}
async function doctorDownload(text){if(nativeMode){if(!confirm('Share this reviewed visit note outside OvaCare? The selected app may retain a copy.'))return;await nativeBridge.share({title:'OvaCare visit preparation',text});return}const url=globalThis.URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));const a=E('a');a.href=url;a.download='OvaCare-visit-preparation-'+today()+'.txt';a.click();setTimeout(()=>globalThis.URL.revokeObjectURL(url),1000)}
let doctorSelection=null;
pages.doctors=async()=>{
 const uid=user.id,root=E('div',null,'doctor-root'),results=E('div',null,'doctor-results'),count=E('p','','dash-muted'),guidance=E('p','','dash-muted'),selected=doctorSelection?.uid===uid?doctorSelection:{division:walkthroughMode?'Dhaka':'',district:walkthroughMode?'Dhaka':'',area:walkthroughMode?'uttara':'',custom:'',concern:'cycle',specialty:'',name:''};
 const division=select([['','Choose division'],...Object.keys(bdDistricts).map(k=>[k,k+' / '+bdDivisionBangla[k]])],selected.division||''),district=select([['','Choose district'],...(bdDistricts[division.value]||[]).map(d=>[d,d])],selected.district||''),area=select(districtAreaOptions(district.value),selected.area),custom=input('text',selected.custom||'','e.g. Sector 7, Agrabad or Shibchar'),concern=select(doctorConcerns.map(([id,label])=>[id,label]),selected.concern),specialty=select([['','Specialties for selected concern'],...Object.entries(doctorSpecialties)],selected.specialty),search=input('search',selected.name||'','Doctor name (optional)');
 custom.maxLength=100;search.maxLength=80;const customField=field('Area / upazila name',custom);customField.hidden=area.value!=='other';district.disabled=!division.value;area.disabled=!district.value;count.setAttribute('role','status');
 const filter=card('Find a specialist near you',E('p','Search across all 8 divisions and 64 districts of Bangladesh. Choose a district, then a neighborhood or upazila if you wish. Precise GPS is not required.','dash-muted'),add(E('div',null,'doctor-filter-grid'),field('Division',division),field('District',district),field('Area / upazila',area),customField,field('Health concern',concern),field('Specialty',specialty),field('Doctor name',search)),guidance,count);
 const prep=card('Prepare for your consultation',E('p','Create a private visit note from your own records. Review it before sharing with any clinician. This does not book an appointment.','dash-muted'));
 const chosen=E('p','No doctor selected. You can prepare a note without selecting one.','dash-muted'),due=input('datetime-local'),symptom=E('textarea'),duration=input('text','','e.g. 3 weeks'),questions=E('textarea'),include=input('checkbox'),summary=E('textarea'),feedback=E('p','','dash-muted');
 let doctor=null,districtRows=[],loadedDistrict='',directoryLoading=false,directoryError=false,directoryTruncated=false,directoryRevision=0;
 const directoryStatus=E('p',demoMode?'Offline demo directory · imported source-linked entries':'Live directory · choose a district','dash-muted');directoryStatus.setAttribute('role','status');
 const genderFilter=select([['','Any / not specified'],['female',tr('Female doctor — explicitly documented')]],selected.gender||'');
 filter.append(field('Doctor preference',genderFilter),directoryStatus);
 const includeLabel=add(E('label',null,'doctor-check'),include,E('span','Include selected health profile, recent cycle/symptom records and latest confirmed lab results'));
 symptom.placeholder='Describe your main concern in your own words';symptom.maxLength=1200;questions.placeholder='Questions you want to ask the doctor';questions.maxLength=1000;duration.maxLength=100;summary.rows=10;summary.hidden=true;summary.setAttribute('aria-label','Review and edit visit note');feedback.setAttribute('role','status');
 const download=button(nativeMode?'Share visit note':'Download visit note',async()=>{if(!summary.value.trim())throw Error('Generate or write your visit note first.');await doctorDownload(summary.value)});download.hidden=true;
 const gen=button('Prepare visit note',async()=>{
  if(user?.id!==uid)return;feedback.textContent='Preparing your note…';let lines=['OvaCare — Visit preparation',today(),demoMode?'SYNTHETIC DEMO — not a real patient record':'Patient-prepared note; not a diagnosis or clinical assessment.','',doctor?'Selected clinician: '+doctor.name+' · '+(doctor.area||doctor.district):'Suggested specialty: '+(doctorSpecialties[specialty.value]||doctorConcerns.find(c=>c[0]===concern.value)?.[2].map(k=>doctorSpecialties[k]).join(' / ')),'Main concern: '+(symptom.value.trim()||'To discuss during consultation'),'Duration: '+(duration.value.trim()||'Not recorded'),'Questions: '+(questions.value.trim()||'What further evaluation or follow-up is appropriate?')];
  if(include.checked){
   const sources=await Promise.all([getProfile(),cycleRows('daily_logs','log_date'),cycleRows('cycle_periods','start_date'),own('reports'),own('observations','collection_date'),own('verifications','verified_at'),careReminderRows()].map(p=>p.then(value=>({value})).catch(()=>({unavailable:true}))));
   if(user?.id!==uid)return;
   const [profile,logs,periods,reports,observations,verifications,meds]=sources.map(x=>x.value);
   lines.push('','Selected saved information (self-reported unless stated):');
   if(profile){lines.push('Health concerns: '+((profile.health_concerns||[]).join(', ')||'Not recorded'),'Conditions reported as clinician-diagnosed: '+((profile.care_confirmed_codes||[]).join(', ')||'None recorded'),'Other selected conditions (unconfirmed): '+((profile.care_condition_codes||[]).filter(k=>!(profile.care_confirmed_codes||[]).includes(k)).join(', ')||'None recorded'))}else lines.push('Profile unavailable.');
   if(logs&&periods){const recent=logs.filter(l=>l.log_date>=fromDay(dayNumber(today())-29)&&l.log_date<=today());const cycles=recordedCycleEpisodes(logs,periods,today());lines.push('Last recorded bleeding episode start: '+(cycles.at(-1)?.start_date||'Not recorded'),'Symptoms recorded in last 30 days: '+([...new Set(recent.flatMap(r=>r.symptoms||[]))].join(', ')||'None recorded; unlogged days unknown'))}else lines.push('Cycle/symptom records unavailable.');
   if(reports&&observations&&verifications){const versions=new Set(reports.filter(r=>r.status==='verified'&&!r.is_demo).map(r=>r.current_version_id)),valid=new Set(verifications.filter(v=>!v.invalidated_at&&versions.has(v.report_version_id)).map(v=>v.id));const latest=new Map();for(const o of observations.filter(o=>valid.has(o.verification_id)&&versions.has(o.report_version_id)).sort((a,b)=>String(b.collection_date||'').localeCompare(String(a.collection_date||'')))){const k=(o.test_code||o.test_name)+'|'+o.unit;if(!latest.has(k))latest.set(k,o)}lines.push('Latest confirmed transcriptions (not clinician-verified):');if(!latest.size)lines.push('No current confirmed results.');for(const o of [...latest.values()].slice(0,15))lines.push('- '+o.test_name+': '+o.value_text+' '+(o.unit||'')+' · '+(o.collection_date||'Date unknown')+' · printed interval '+(o.ref_text||'not recorded'))}else lines.push('Confirmed lab records unavailable.');
   if(meds)lines.push('Active self-entered medication reminders: '+(activeMeds(meds,today()).map(m=>m.medication_name).join(', ')||'None recorded')+'. Verify the actual medication list with your clinician.');else lines.push('Medication reminders unavailable.');
  }
  lines.push('','Bring original reports, your current medication list and relevant prior prescriptions. Verify all details before sharing.');summary.value=lines.join('\n');summary.hidden=false;download.hidden=false;feedback.textContent='Note prepared locally. Review or edit the text before downloading.';
 });
 const saveVisit=button('Save appointment reminder',async()=>{
  if(user?.id!==uid)return;if(!due.value)throw Error('Enter the appointment time confirmed by the chamber.');
  const date=new Date(due.value+':00+06:00');if(!Number.isFinite(date.getTime())||date.getTime()<=Date.now())throw Error('Choose a future date and time in Bangladesh time.');
  const title=doctor?'Appointment with '+doctor.name+' · '+doctor.area:'Doctor appointment';
  if(!confirm('Save this appointment reminder? OvaCare does not contact or book the clinic.'))return;
  await insert('care_tasks',{title:title.slice(0,140),kind:'appointment',due_at:date.toISOString(),remind_before_minutes:1440});
  feedback.textContent='Reminder saved. No appointment was booked by OvaCare.';notice('Appointment reminder saved.');
 });
 prep.append(chosen,field('Main concern (optional)',symptom),field('Duration (optional)',duration),field('Questions for your clinician',questions),includeLabel,gen,summary,download,E('h3',tr('After confirming your appointment')),field('Confirmed date and time (Bangladesh time)',due),saveVisit,button('View follow-up reminders',()=>open('care')),feedback);
 function draw(){
  customField.hidden=area.value!=='other';doctorSelection={uid,division:division.value,district:district.value,area:area.value,custom:custom.value,concern:concern.value,specialty:specialty.value,name:search.value,gender:genderFilter.value};const c=doctorConcerns.find(c=>c[0]===concern.value)||doctorConcerns[0];guidance.textContent=c[3];results.replaceChildren();
  if(!validDoctorDistrict(division.value,district.value)){count.textContent='Choose a division and district to find clinicians.';return}
  const neighborhood=area.value==='other'?custom.value.trim():doctorAreaLabel(area.value);
  if(area.value==='other'&&!neighborhood){count.textContent='Enter the area or upazila name.';return}
  const label=[neighborhood,district.value+' district'].filter(Boolean).join(', ');
  if(!demoMode&&(directoryLoading||loadedDistrict!==district.value)){count.textContent='Loading local doctor listings…';return}
  if(!demoMode&&directoryError){count.textContent='The directory could not be loaded. No results are being assumed.';results.append(card('Directory unavailable',E('p','Check your connection and retry. Your health records are unchanged.','dash-muted'),button('Retry directory',()=>loadDistrict())));return}
  const eligible=(demoMode?doctorDirectory:districtRows).filter(d=>d.district===district.value&&(!genderFilter.value||d.gender===genderFilter.value)&&(!specialty.value||d.specialty===specialty.value)&&(!search.value.trim()||d.name.toLowerCase().includes(search.value.trim().toLowerCase()))&&(specialty.value||c[2].includes(d.specialty)));
  const normalize=v=>String(v||'').toLowerCase().trim();
  const matches=eligible.filter(d=>!area.value||normalize(d.area)===normalize(neighborhood)||normalize(d.branch)===normalize(area.value));
  if(area.value&&matches.length===0&&eligible.length){results.append(card('No exact neighborhood listing',E('p','There are '+eligible.length+' matching listings elsewhere in '+district.value+' district. Show these separately rather than assuming they are in your chosen area.','dash-muted'),button('Show district-wide doctors',()=>{area.value='';draw()})))}
  count.textContent=matches.length+' source-listed clinician(s) in '+label+(matches.length?' · alphabetical order':' · no matching curated listing')+(directoryTruncated?' · directory limit reached; results incomplete':'');
  for(const d of matches.sort((a,b)=>a.name.localeCompare(b.name))){
   const cardEl=E('article',null,'card doctor-result');cardEl.append(add(E('div',null,'doctor-result-head'),add(E('div',null,'doctor-avatar'),dashIcon('profile')),add(E('div'),E('h3',d.name),E('p',doctorSpecialties[d.specialty],'doctor-specialty'))),E('p',d.qualification,'dash-muted'),E('strong',d.chamber),E('p',d.address||'Exact chamber address not recorded','dash-muted'),E('p',d.consultation_fee_bdt!=null?'Published consultation fee: ৳'+d.consultation_fee_bdt+' · confirm before visiting':'Fee: confirm with chamber','dash-muted'),E('p',d.schedule_text?'Published schedule: '+d.schedule_text+' · confirm directly':'Schedule and availability: confirm directly','dash-muted'),E('p',d.source_reviewed_on?'Source last reviewed: '+d.source_reviewed_on:'Source linked · review date not recorded','dash-muted'));
   const call=d.phone&&/^\+?[0-9 ()-]{3,24}$/.test(d.phone)?E('a',tr('Call chamber'),'secondary doctor-link'):null;if(call)call.href='tel:'+d.phone;if(call)call.setAttribute('aria-label','Call chamber for '+d.name);
   const choose=button('Prepare visit',()=>{doctor=d;chosen.textContent='Selected: '+d.name+' · '+(d.area||d.district);summary.hidden=true;download.hidden=true;prep.scrollIntoView({behavior:'smooth',block:'start'})});
   cardEl.append(add(E('div',null,'doctor-result-actions'),call,doctorLink('Directions',doctorMaps([d.chamber,d.address,d.district,'Bangladesh'].filter(Boolean).join(' '))),doctorLink('Official listing',d.source),choose));results.append(cardEl)
  }
  const mapTerm=[specialty.value?doctorSpecialties[specialty.value]:c[2].map(k=>doctorSpecialties[k]).join(' or '),'clinic',search.value.trim(),label,division.value+' division','Bangladesh'].filter(Boolean).join(' ');
  results.append(card(matches.length?'Find more clinicians in this area':'Search this exact area',E('p','Search a wider directory on Google Maps. These external results are not reviewed by OvaCare; confirm the clinician’s specialty, registration, fees and chamber details.','dash-muted'),doctorLink('Search '+label+' on Maps',doctorMaps(mapTerm))));
 }
 const replaceOptions=(control,items)=>{control.replaceChildren(...items.map(([value,label])=>{const o=E('option',label);o.value=value;return o}));control.value=''};
 async function loadDistrict(){
  const rev=++directoryRevision,target=district.value;
  districtRows=[];loadedDistrict='';directoryLoading=false;directoryError=false;directoryTruncated=false;
  if(!validDoctorDistrict(division.value,target)){directoryStatus.textContent=demoMode?'Offline demo directory':'Choose a district';draw();return}
  if(demoMode){draw();return}
  directoryLoading=true;directoryStatus.textContent='Loading live directory…';draw();
  try{const result=await readDoctorDistrict(target);if(rev!==directoryRevision||user?.id!==uid||district.value!==target)return;
   districtRows=result.rows;directoryTruncated=result.truncated;loadedDistrict=target;
   const prev=area.value;replaceOptions(area,districtAreaOptions(target,districtRows));if([...area.options].some(o=>o.value===prev))area.value=prev;
   directoryStatus.textContent='Live directory · '+districtRows.length+' listed entries in '+target+(directoryTruncated?' (partial)':'');
  }catch{if(rev!==directoryRevision||user?.id!==uid)return;loadedDistrict=target;directoryError=true;directoryStatus.textContent='Live directory temporarily unavailable'}
  finally{if(rev===directoryRevision&&user?.id===uid){directoryLoading=false;draw()}}
 }
 division.onchange=()=>{replaceOptions(district,[['','Choose district'],...(bdDistricts[division.value]||[]).map(d=>[d,d])]);district.disabled=!division.value;replaceOptions(area,districtAreaOptions(''));area.disabled=true;custom.value='';void loadDistrict()};
 district.onchange=()=>{replaceOptions(area,districtAreaOptions(district.value));area.disabled=!district.value;custom.value='';void loadDistrict()};area.onchange=draw;genderFilter.onchange=draw;custom.oninput=draw;concern.onchange=()=>{specialty.value='';draw()};specialty.onchange=draw;search.oninput=draw;
 root.append(add(E('header',null,'report-heading'),add(E('div'),E('p',tr('LOCAL CARE'),'dash-eyebrow'),E('h2',tr('Doctor finder')),E('p',tr('Find the right type of clinician in your preferred area.'),'dash-muted'))),E('p','For sudden severe pelvic pain, fainting, very heavy bleeding, or pregnancy with pain or bleeding, seek urgent medical care rather than waiting for a routine appointment.','report-escalation'),filter,results,prep,E('p','All 64 districts are searchable. Live listings are maintained in the directory database; coverage remains incomplete. The female-doctor filter only includes explicitly documented information. Use district-wide results or external Maps discovery when no exact listing is available. Not a complete directory, clinical endorsement or partnership. Fees, credentials and schedules must be confirmed directly. Maps receives the location, specialty and optional doctor name you search for, only when you open its link.','dash-muted'));void loadDistrict();return root
};

pages.care=async()=>{const tasks=await own('care_tasks','due_at');const title=input('text'),kind=select([['lab_test','Lab test'],['appointment','Appointment'],['checkup','Checkup'],['reminder','Reminder']]),due=input('datetime-local'),lead=select([['0','On time'],['1440','1 day before'],['10080','1 week before']],'1440');return add(E('div',null,'live-grid'),card('Plan follow-up',field('Title',title),field('Type',kind),field('Date and time (Bangladesh)',due),field('Reminder',lead),button('Save follow-up',async()=>{if(!title.value.trim()||!due.value)throw Error('Enter title and date.');await insert('care_tasks',{title:title.value.trim().slice(0,140),kind:kind.value,due_at:new Date(due.value+'+06:00').toISOString(),remind_before_minutes:Number(lead.value)});notice('Follow-up saved.');await open('care')})),card('Your schedule',E('p','Confirm appointments directly with the clinic. Phone reminders are optional in Account.','sub'),button('Find a doctor',()=>open('doctors')),list(tasks,t=>{const box=add(E('div',null,'live-record'),E('strong',t.title),E('p',new Date(t.due_at).toLocaleString()+' · '+t.status+(t.status==='planned'&&Date.now()>=Date.parse(t.due_at)-t.remind_before_minutes*60000?' · Reminder due':'')));if(t.status==='planned')box.append(button('Mark completed',async()=>{checked(await db.from('care_tasks').update({status:'done',completed_at:new Date().toISOString()}).eq('id',t.id).eq('user_id',user.id));await open('care')}));return box})))};

/* Educational, deterministic concern flags based on the international 2023 guideline.
   This is not a validated screening instrument, diagnostic algorithm or probability model. */
const pcosScreenVersion='2023-guideline-education-v1';
const pcosScreenSource='https://academic.oup.com/humrep/article/38/9/1655/7241786';
function pcosEducationalScreen(a){
 const flags=[];
 if(a.urgent==='yes')return {level:'urgent',flags:['urgent'],version:pcosScreenVersion};
 if(a.urgent!=='no')return {level:'safety_unknown',flags:[],version:pcosScreenVersion};
 if(a.pregnancy==='yes'||a.pregnancy==='unknown')return {level:'pregnancy_context',flags:[],version:pcosScreenVersion};
 if(a.context!=='natural'||a.stage!=='adult_3plus')return {level:'context',flags:[],version:pcosScreenVersion};
 if(a.longGap==='yes')flags.push('long_gap');
 if(a.cycle==='short'||a.cycle==='long'||a.cycle==='few')flags.push(a.cycle);
 if(a.hair==='yes')flags.push('hair');
 if(a.skin==='yes')flags.push('skin');
 if(a.diagnosed==='yes')return {level:'existing',flags,version:pcosScreenVersion};
 const cycleFlag=flags.some(f=>['long_gap','short','long','few'].includes(f));
 const incomplete=[a.cycle,a.longGap,a.hair,a.skin,a.diagnosed].some(v=>!v||v==='unknown');
 return {level:cycleFlag||a.hair==='yes'?'evaluation':a.skin==='yes'?'symptom_review':incomplete?'incomplete':'no_flag',flags,version:pcosScreenVersion};
}
const pcosFlagText={
 long_gap:['Gap longer than 90 days','A prolonged gap between periods warrants medical evaluation.','৯০ দিনের বেশি বিরতি','মাসিকের দীর্ঘ বিরতির কারণ চিকিৎসকের মাধ্যমে মূল্যায়ন করা দরকার।'],
 short:['Cycles shorter than 21 days','Short start-to-start intervals can indicate an irregular cycle pattern.','২১ দিনের কম চক্র','এটি অনিয়মিত চক্রের একটি লক্ষণ হতে পারে।'],
 long:['Cycles longer than 35 days','Long intervals between period starts can indicate ovulatory dysfunction, among other causes.','৩৫ দিনের বেশি চক্র','দীর্ঘ বিরতির বিভিন্ন কারণ থাকতে পারে, যার মধ্যে ডিম্বস্ফোটনের সমস্যা রয়েছে।'],
 few:['Fewer than eight periods in a year','Infrequent periods are a reason to evaluate cycle and hormone health.','বছরে আটটির কম মাসিক','এটি চক্র ও হরমোনের স্বাস্থ্য মূল্যায়নের কারণ।'],
 hair:['Unwanted coarse facial or body hair','Coarse hair growth can be associated with androgen excess; a clinician must assess it.','মুখে বা শরীরে মোটা লোম','এটি অ্যান্ড্রোজেনের আধিক্যের সঙ্গে সম্পর্কিত হতে পারে; চিকিৎসকের মূল্যায়ন প্রয়োজন।'],
 skin:['Persistent acne or scalp hair thinning','These symptoms have many causes. Alone they are less specific for androgen excess.','দীর্ঘস্থায়ী ব্রণ বা মাথার চুল পাতলা হওয়া','এর অনেক কারণ থাকতে পারে। শুধু এগুলো দিয়ে অ্যান্ড্রোজেনের আধিক্য বোঝা যায় না।']
};
function pcosResultPanel(result,bn=false){
 const t=(en,b)=>bn?b:en;
 const messages={
 urgent:[t('Urgent medical assessment','জরুরি চিকিৎসা প্রয়োজন'),t('Call 999 or go to the nearest emergency department now. Do not wait for a PCOS assessment.','এখনই ৯৯৯-এ কল করুন বা নিকটস্থ হাসপাতালের জরুরি বিভাগে যান। PCOS মূল্যায়নের জন্য অপেক্ষা করবেন না।')],
 safety_unknown:[t('Clarify urgent symptoms first','আগে জরুরি উপসর্গ নিশ্চিত করুন'),t('If severe pain, very heavy bleeding, fainting or pregnancy-related pain/bleeding is present, seek urgent care. If unsure about severity, contact a clinician promptly.','তীব্র ব্যথা, প্রচুর রক্তপাত, অজ্ঞান হওয়া বা গর্ভাবস্থায় ব্যথা/রক্তপাত থাকলে জরুরি চিকিৎসা নিন। তীব্রতা নিয়ে সন্দেহ হলে দ্রুত চিকিৎসকের সঙ্গে কথা বলুন।')],
 pregnancy_context:[t('Check pregnancy-related causes first','আগে গর্ভাবস্থার সম্ভাবনা যাচাই করুন'),t('A missed period can have pregnancy-related causes. If pregnancy is possible, consider a pregnancy test and contact a clinician; pain or bleeding with possible pregnancy needs urgent evaluation.','মাসিক না হওয়ার কারণ গর্ভাবস্থাও হতে পারে। সম্ভাবনা থাকলে প্রেগন্যান্সি টেস্ট ও চিকিৎসকের পরামর্শ নিন। ব্যথা বা রক্তপাত হলে জরুরি মূল্যায়ন প্রয়োজন।')],
 context:[t('Individual assessment needed','ব্যক্তিগত মূল্যায়ন প্রয়োজন'),t('These adult natural-cycle criteria do not reliably apply to your selected context. Discuss menstrual or hormone concerns with a clinician.','নির্বাচিত পরিস্থিতিতে প্রাপ্তবয়স্কদের স্বাভাবিক চক্রের এই মানদণ্ড নির্ভরযোগ্য নয়। চিকিৎসকের সঙ্গে মাসিক বা হরমোনের সমস্যা আলোচনা করুন।')],
 existing:[t('Review your existing diagnosis','আগের রোগনির্ণয় পর্যালোচনা করুন'),t('This tool does not confirm or overturn an existing diagnosis. Discuss current symptoms and ongoing follow-up with your clinician.','এই টুল পূর্বের রোগনির্ণয় নিশ্চিত বা বাতিল করে না। বর্তমান উপসর্গ ও ফলো-আপ চিকিৎসকের সঙ্গে আলোচনা করুন।')],
 evaluation:[t('Clinical evaluation recommended','চিকিৎসকের মূল্যায়ন সুপারিশ করা হচ্ছে'),t('Your answers include cycle or hair-growth patterns worth discussing with a gynecologist or endocrinologist. PCOS is one possible explanation, not the only one.','আপনার উত্তরে মাসিক বা লোমের এমন ধরন রয়েছে যা গাইনি বা হরমোন বিশেষজ্ঞের সঙ্গে আলোচনা করা উচিত। PCOS একটি সম্ভাব্য কারণ, একমাত্র কারণ নয়।')],
 symptom_review:[t('Discuss persistent symptoms','দীর্ঘস্থায়ী উপসর্গ আলোচনা করুন'),t('Acne and scalp hair thinning alone do not establish PCOS. Seek evaluation for persistent or bothersome symptoms.','শুধু ব্রণ বা মাথার চুল পাতলা হওয়া দিয়ে PCOS নিশ্চিত হয় না। দীর্ঘস্থায়ী বা বিরক্তিকর উপসর্গে চিকিৎসকের পরামর্শ নিন।')],
 incomplete:[t('More information needed','আরও তথ্য প্রয়োজন'),t('Unknown answers prevent a meaningful interpretation. Track your cycle and discuss concerns with a clinician.','অজানা উত্তর থাকায় যথাযথ ব্যাখ্যা দেওয়া সম্ভব নয়। মাসিকের তথ্য রাখুন ও চিকিৎসকের সঙ্গে আলোচনা করুন।')],
 no_flag:[t('No specific pattern flagged','নির্দিষ্ট লক্ষণ শনাক্ত হয়নি'),t('These answers did not flag the selected features. This cannot rule out PCOS, ovulation problems or other conditions. Seek care for ongoing concerns.','নির্বাচিত লক্ষণগুলো এই উত্তরে ধরা পড়েনি। এতে PCOS বা অন্য রোগ বাদ দেওয়া যায় না। সমস্যা থাকলে চিকিৎসকের পরামর্শ নিন।')]
 };
 const [title,detail]=messages[result.level]||messages.incomplete;
 const box=E('div',null,'pcos-result'+(result.level==='urgent'?' pcos-urgent':''));
 box.append(E('h3',title),E('p',detail));
 if(result.flags.length&&result.level!=='urgent'){
  box.append(E('h4',t('Why these answers matter','এই উত্তরগুলো কেন গুরুত্বপূর্ণ')));
  for(const key of result.flags){const f=pcosFlagText[key];if(f)box.append(add(E('div',null,'pcos-reason'),E('strong',f[bn?2:0]),E('p',f[bn?3:1])))}
 }
 if(result.level==='urgent'){const link=E('a',t('Call 999','৯৯৯-এ কল করুন'),'urgent-call');link.href='tel:999';box.append(link)}
 else if(['evaluation','existing','symptom_review','context','pregnancy_context'].includes(result.level))box.append(button(t('Find a clinician by area','এলাকা অনুযায়ী চিকিৎসক খুঁজুন'),()=>open('doctors')));
 box.append(E('p',t('Clinicians assess other causes, including pregnancy, thyroid or prolactin disorders, before diagnosing PCOS. Neither ovarian cysts alone nor BMI establishes PCOS. This tool has not been clinically validated.','PCOS নির্ণয়ের আগে চিকিৎসক গর্ভাবস্থা, থাইরয়েড, প্রোল্যাক্টিনসহ অন্যান্য কারণ মূল্যায়ন করেন। শুধু ওভারিয়ান সিস্ট বা BMI দিয়ে PCOS নির্ণয় হয় না। এই টুলের ক্লিনিক্যাল ভ্যালিডেশন হয়নি।'),'dash-muted'));
 return box
}
pages.assessment=async()=>{
 const uid=user.id,root=E('div',null,'pcos-screen-root'),out=E('div',null,'pcos-output'),feedback=E('p','','dash-muted');
 const lang=select([['en','English'],['bn','বাংলা']],uiLanguage),fields=new Map(),answers={},labels=[];
 const form=E('section',null,'card live-card pcos-form'),historyBox=card('Previous assessments'),saveConsent=input('checkbox');
 let result=null,revision=0;
 const makeOptions=(options,bn)=>options.map(([id,en,b])=>[id,bn?b:en]);
 const yesNo=[['unknown','Not sure / prefer not to answer','নিশ্চিত নই / উত্তর দিতে চাই না'],['yes','Yes','হ্যাঁ'],['no','No','না']];
 const questions=[
 ['urgent','Are you experiencing sudden severe pelvic pain, fainting, very heavy bleeding, breathing difficulty or pregnancy-related pain/bleeding?','তীব্র তলপেট ব্যথা, অজ্ঞান হওয়া, প্রচুর রক্তপাত, শ্বাসকষ্ট বা গর্ভাবস্থায় ব্যথা/রক্তপাত হচ্ছে কি?',yesNo],
 ['pregnancy','Is pregnancy possible, including a missed period with possible pregnancy?','গর্ভাবস্থার সম্ভাবনা আছে কি?',yesNo],
 ['stage','How long since your first period?','প্রথম মাসিকের পর কত বছর হয়েছে?',[['unknown','Not sure','নিশ্চিত নই'],['adult_3plus','At least 3 years, adult and before menopause','অন্তত ৩ বছর, প্রাপ্তবয়স্ক ও মেনোপজের আগে'],['other','Less than 3 years / after menopause','৩ বছরের কম / মেনোপজের পরে']]],
 ['context','Are you currently tracking natural menstrual cycles?','আপনি কি বর্তমানে স্বাভাবিক মাসিক চক্র ট্র্যাক করছেন?',[['unknown','Not sure','নিশ্চিত নই'],['natural','Yes, no hormonal medication or postpartum/breastfeeding context','হ্যাঁ, হরমোনাল ওষুধ নেই এবং প্রসব-পরবর্তী / স্তন্যদানকালীন নয়'],['other','Hormonal contraception/treatment, postpartum, breastfeeding or other relevant context','হরমোনাল ওষুধ, প্রসব-পরবর্তী, স্তন্যদান বা অন্য পরিস্থিতি']]],
 ['cycle','Which pattern best describes your periods? (start to start)','আপনার মাসিকের ধরন কী? (প্রথম দিন থেকে পরের প্রথম দিন)',[['unknown','Not sure / no reliable records','নিশ্চিত নই / নির্ভরযোগ্য রেকর্ড নেই'],['typical','Usually 21–35 days','সাধারণত ২১–৩৫ দিন'],['short','Recurring intervals under 21 days','বারবার ২১ দিনের কম'],['long','Recurring intervals over 35 days','বারবার ৩৫ দিনের বেশি'],['few','Fewer than 8 periods in the last year','গত বছরে ৮টির কম মাসিক']]],
 ['longGap','Have you had any interval longer than 90 days between periods?','মাসিকের মধ্যে ৯০ দিনের বেশি বিরতি হয়েছে কি?',yesNo],
 ['hair','Do you notice unwanted coarse facial or body hair?','মুখে বা শরীরে অনাকাঙ্ক্ষিত মোটা লোম আছে কি?',yesNo],
 ['skin','Do you have persistent acne or scalp hair thinning?','দীর্ঘস্থায়ী ব্রণ বা মাথার চুল পাতলা হওয়ার সমস্যা আছে কি?',yesNo],
 ['diagnosed','Has a clinician already diagnosed you with PCOS?','চিকিৎসক কি আগে PCOS নির্ণয় করেছেন?',yesNo]
 ];
 const title=E('h2',tr('PCOS screening support')),desc=E('p','Answer a few questions to identify topics to discuss with your clinician. No diagnosis or probability score is produced. Answers stay on this device unless you choose to save.','dash-muted');
 form.append(title,desc,field('Language',lang));
 const warning=E('p',tr('Emergency symptoms? Call 999 or seek urgent care now; do not wait to complete this form.'),'report-escalation');form.append(warning);
 for(const [key,en,bn,opts] of questions){answers[key]='unknown';const control=select(makeOptions(opts,false),'unknown');const holder=field(en,control);fields.set(key,control);labels.push({holder,control,en,bn,opts});control.onchange=()=>{answers[key]=control.value;revision++;result=null;out.replaceChildren();saveConsent.checked=false;if(key==='urgent'&&control.value==='yes'){result=pcosEducationalScreen(answers);out.append(pcosResultPanel(result,lang.value==='bn'));showEmergency(lang.value==='bn'?'জরুরি চিকিৎসা নিন। এখনই ৯৯৯-এ কল করুন।':'Seek urgent medical care now. Call 999 or go to the nearest emergency department.',lang.value)}};form.append(holder)}
 const consentLabel=add(E('label',null,'doctor-check'),saveConsent,E('span','Save this assessment to my private health records'));
 const evaluate=button('Review my answers',()=>{result=pcosEducationalScreen(answers);out.replaceChildren(pcosResultPanel(result,lang.value==='bn'));if(result.level==='urgent')showEmergency(lang.value==='bn'?'এখনই জরুরি চিকিৎসা নিন।':'Seek urgent medical care now.',lang.value);else{out.append(consentLabel,save);out.scrollIntoView({behavior:'smooth',block:'start'})}});
 const save=button('Save assessment',async()=>{if(user?.id!==uid||!result||!saveConsent.checked)throw Error('Review the result and explicitly choose to save.');const rev=revision;await insert('assessments',{kind:'pcos_education',answers:{...answers,language:lang.value},summary:{...result,educational:true}});if(user?.id!==uid||rev!==revision)return;saveConsent.checked=false;notice('Assessment saved.');await loadHistory()});
 async function loadHistory(){try{const rows=await own('assessments');if(user?.id!==uid)return;historyBox.replaceChildren(E('h2',lang.value==='bn'?'আগের মূল্যায়ন':'Previous assessments'));if(!rows.length)historyBox.append(E('p',tr('No saved assessments yet.'),'dash-muted'));for(const r of rows){const entry=E('details',null,'pcos-history-entry');entry.append(E('summary',new Date(r.created_at).toLocaleDateString()+' · '+(r.kind==='pcos_education'?'PCOS screening support':'Visit preparation')));if(r.kind==='pcos_education'&&r.summary?.version===pcosScreenVersion&&Array.isArray(r.summary?.flags))entry.append(pcosResultPanel(r.summary,lang.value==='bn'));else entry.append(E('p',r.answers?.concerns||'Earlier saved assessment.','dash-muted'));historyBox.append(entry)}}catch{historyBox.append(E('p','Saved assessments could not be loaded. You can still review answers locally.','dash-muted'))}}
 lang.onchange=async()=>{const bn=lang.value==='bn';title.textContent=bn?'PCOS মূল্যায়ন সহায়তা':'PCOS screening support';desc.textContent=bn?'চিকিৎসকের সঙ্গে আলোচনার বিষয় শনাক্ত করতে প্রশ্নগুলোর উত্তর দিন। এটি রোগনির্ণয় বা ঝুঁকির শতাংশ নয়। সেভ না করলে উত্তর ডিভাইসেই থাকে।':'Answer a few questions to identify topics to discuss with your clinician. No diagnosis or probability score is produced. Answers stay on this device unless you choose to save.';warning.textContent=bn?'জরুরি উপসর্গ থাকলে ৯৯৯-এ কল করুন বা জরুরি চিকিৎসা নিন।':'Emergency symptoms? Call 999 or seek urgent care now; do not wait to complete this form.';for(const {holder,control,en,bn:label,opts} of labels){const v=control.value;holder.querySelector('span').textContent=bn?label:en;control.setAttribute('aria-label',bn?label:en);control.replaceChildren(...makeOptions(opts,bn).map(([id,text])=>{const o=E('option',text);o.value=id;return o}));control.value=v}evaluate.textContent=bn?'উত্তর পর্যালোচনা করুন':'Review my answers';save.textContent=bn?'মূল্যায়ন সেভ করুন':'Save assessment';consentLabel.querySelector('span').textContent=bn?'নিজের ব্যক্তিগত স্বাস্থ্য রেকর্ডে এই মূল্যায়ন সেভ করুন':'Save this assessment to my private health records';if(result){out.replaceChildren(pcosResultPanel(result,bn));if(result.level!=='urgent')out.append(consentLabel,save)}await loadHistory()};
 const source=E('a','2023 International Evidence-based PCOS Guideline');source.href=pcosScreenSource;source.target='_blank';source.rel='noopener noreferrer';
 if(demoMode){
  const sample=button(uiLanguage==='bn'?'কাল্পনিক উত্তর পূরণ করুন':'Use fictional sample answers',()=>{
   const example={urgent:'no',pregnancy:'no',stage:'adult_3plus',context:'natural',cycle:'long',longGap:'yes',hair:'yes',skin:'yes',diagnosed:'no'};
   for(const [key,control] of fields){control.value=example[key];control.dispatchEvent(new Event('change'))}
   evaluate.click();
  });sample.className='secondary';form.insertBefore(add(E('div',null,'report-review-hint'),E('strong',uiLanguage==='bn'?'ডেমো কেস':'Fictional assessment case'),E('p',uiLanguage==='bn'?'অনিয়মিত চক্র ও উপসর্গের উদাহরণ। উত্তর পরিবর্তন করে আবার পর্যালোচনা করুন।':'Try a case with long, irregular cycles and recorded symptoms. Change any answer to see how the result responds. No diagnosis is made.','dash-muted'),sample),warning);
 }
 form.append(evaluate,E('p','Guideline-informed educational rules · not a validated clinical instrument.','dash-muted'),source);
 root.append(form,out,historyBox,card('Preparing for a consultation?',E('p','Write your own concerns or create a visit note without needing a PCOS result.','dash-muted'),button('Prepare a visit',()=>open('doctors')),visitSummaryButton()),feedback);await lang.onchange();return root
};


const pushSupported=()=>!demoMode&&globalThis.isSecureContext&&'serviceWorker' in navigator&&'PushManager' in globalThis&&'Notification' in globalThis;
async function pushRegistration(){
 if(!pushSupported())throw Error('This device does not support web notifications here. On iPhone, add OvaCare to the Home Screen and open it there.');
 return Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>setTimeout(()=>reject(Error('Notification service is not ready. Reload OvaCare once and try again.')),12000))])
}
async function currentPush(){const reg=await pushRegistration();return reg.pushManager.getSubscription()}
function pushKeyBytes(key){const base=key.replace(/-/g,'+').replace(/_/g,'/');return Uint8Array.from(atob(base+'='.repeat((4-base.length%4)%4)),c=>c.charCodeAt(0))}
async function disableDevicePush(){
 if(!pushSupported())return;
 const sub=await currentPush();if(!sub)return;
 await api('push',{action:'disable',endpoint:sub.endpoint});await sub.unsubscribe()
}
const nativeCareKey='ovacare-native-care-settings';
let nativeReminderQueue=Promise.resolve(0);
function nativeCarePreferences(){
 try{return JSON.parse(localStorage.getItem(nativeCareKey)||'null')}catch{return null}
}
function syncNativeReminders(){
 if(!nativeMode||demoMode)return Promise.resolve(0);
 const active=nativeReminderQueue.catch(()=>0).then(async()=>{
  const uid=user?.id,settings=nativeCarePreferences();
  if(!uid||settings?.uid!==uid){await nativeBridge.cancelCareReminders();return 0}
  const [tasks,medications]=await Promise.all([own('care_tasks','due_at'),own('medication_reminders')]);
  if(user?.id!==uid||nativeCarePreferences()?.uid!==uid){await nativeBridge.cancelCareReminders();return 0}
  return nativeBridge.reconcileCare(tasks,medications,{wellness:settings.wellness,weekly:settings.wellness,language:uiLanguage});
 });
 nativeReminderQueue=active;return active;
}
function nativeReminderSettings(){
 const uid=user.id,settings=nativeCarePreferences(),wellness=input('checkbox');
 wellness.checked=settings?.uid===uid&&settings.wellness;
 const status=E('p',tr(settings?.uid===uid?'On-device reminders enabled.':'On-device reminders disabled.'),'dash-muted');
 status.setAttribute('role','status');
 return card('Phone & browser reminders',E('p',tr('Optional reminders use Bangladesh time. Lock-screen messages show no medication names, appointments, or results. Keep your usual care schedule.'),'dash-muted'),
  field('Daily wellness reminder',wellness),
  button('Enable or update phone reminders',async()=>{
   if(user?.id!==uid)return;
   if((await nativeBridge.requestReminderPermission()).display!=='granted')throw Error('Allow notifications in your phone settings to enable reminders.');
   localStorage.setItem(nativeCareKey,JSON.stringify({uid,wellness:wellness.checked}));
   const count=await syncNativeReminders();status.textContent=tr('On-device reminders enabled.')+' '+new Intl.NumberFormat(uiLanguage).format(count);
  }),
  button('Send test notification',async()=>{
   if(user?.id!==uid||nativeCarePreferences()?.uid!==uid)throw Error('Enable notifications first.');
   if((await nativeBridge.requestReminderPermission()).display!=='granted')throw Error('Notification permission was not granted.');
   await nativeBridge.testCare();status.textContent=tr('Check your phone notification centre.');
  }),
  button('Disable on this device',async()=>{
   if(user?.id!==uid)return;localStorage.removeItem(nativeCareKey);await syncNativeReminders();
   status.textContent=tr('On-device reminders disabled.');
  }),status);
}
function pushSettings(pref){
 if(nativeMode&&!demoMode)return nativeReminderSettings();
 if(demoMode)return card('Phone & browser reminders',E('p','Device notification permissions are disabled in guest demo. Use a private account to test live notifications.','dash-muted'));

 const uid=user.id,status=E('p','Checking notification support…','dash-muted'),daily=input('checkbox');daily.checked=!!pref.notify_daily_tasks;status.setAttribute('role','status');
 const box=card('Phone & browser reminders',E('p','Enable private lock-screen reminders for scheduled medication and clinician follow-ups. Optional daily wellness check-in is at 8 PM Bangladesh time. No medication name or test result is shown.','dash-muted'),field('Daily wellness reminder',daily),status);
 let enabled=false,busy=false;
 const enable=button('Enable notifications',async()=>{if(busy||user?.id!==uid)return;if(!pushSupported())throw Error('On iPhone, open OvaCare from your Home Screen first.');busy=true;try{const permission=await Notification.requestPermission();if(permission!=='granted')throw Error('Notification permission was not granted. Check your browser or phone settings.');const reg=await pushRegistration(),key=await api('push',{action:'key'});let sub=await reg.pushManager.getSubscription();if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:pushKeyBytes(key.public_key)});const data=sub.toJSON();await api('push',{action:'subscribe',endpoint:data.endpoint,keys:data.keys,user_agent:navigator.userAgent,daily:daily.checked});enabled=true;notice('Notifications enabled on this device.');status.textContent='Enabled on this device. Send a test notification to check delivery.'}catch(e){status.textContent=e.message;notice(e.message,true)}finally{busy=false;sync()}});
 const test=button('Send test notification',async()=>{if(busy||user?.id!==uid)return;busy=true;sync();try{const sub=await currentPush();if(!sub)throw Error('Enable notifications first.');const result=await api('push',{action:'test',endpoint:sub.endpoint});status.textContent=result.accepted?'Push service accepted the test. Check your phone or browser notification centre.':'Test was not accepted by the push service. Re-enable and try again.';if(!result.accepted)notice(status.textContent,true)}finally{busy=false;sync()}});
 const disable=button('Disable on this device',async()=>{if(busy)return;busy=true;sync();try{await disableDevicePush();enabled=false;status.textContent='Notifications disabled on this device.';notice('Device notifications disabled.')}catch(e){status.textContent=e.message;notice(e.message,true)}finally{busy=false;sync()}});disable.className='secondary';
 function sync(){enable.disabled=busy||!pushSupported();enable.textContent=enabled?'Update notification preferences':'Enable notifications';test.disabled=busy||!enabled;disable.disabled=busy||!enabled}
 box.append(add(E('div',null,'push-setting-actions'),enable,test,disable),E('p','iPhone/iPad: Safari → Share → Add to Home Screen → open OvaCare → Enable notifications. Requires iOS/iPadOS 16.4 or later. Reminders are best effort, not an alarm or emergency service. Keep your usual medication schedule.','dash-muted'));
 sync();
 if(!pushSupported())status.textContent='Notifications are unavailable in this browser view. Install the Home Screen web app on iPhone, or use a supported browser.';
 else void (async()=>{try{const sub=await currentPush();if(sub){await api('push',{action:'status',endpoint:sub.endpoint});enabled=true;}status.textContent=enabled?'Notifications enabled on this device.':Notification.permission==='denied'?'Permission blocked. Enable notifications in your device settings.':'Notifications are off on this device.'}catch{status.textContent='Notifications are not registered on this device. Enable notifications to set up.'}finally{sync()}})();
 return box
}


async function privacyCenter(){
 const box=card('Privacy & data controls',E('p',demoMode?'Guest mode uses fictional records in this tab. No personal data or account changes are sent to the server.':'Your saved records are private to your account. These controls are available on both Free and Plus.','dash-muted'));
 box.classList.add('privacy-center');
 if(demoMode){box.append(button('Reset guest demo',()=>location.reload()));return box}
 const uid=user.id;
 const consentTypes=[['ai_report_processing','Medical report processing','Report documents or extracted results when you explicitly choose an AI analysis action.'],...guideContextOptions.map(([id,title,description])=>['ai_guide_'+id,title,description])];
 const list=E('div',null,'privacy-consent-list'),status=E('p','','dash-muted');status.setAttribute('role','status');
 async function refresh(){
  try{
   const rows=checked(await db.from('current_consents').select('consent_type,granted,created_at').eq('user_id',uid));
   if(user?.id!==uid)return;
   list.replaceChildren();
   for(const [key,title,description] of consentTypes){
    const record=rows.find(r=>r.consent_type===key),granted=record?.granted===true;
    const info=add(E('div'),E('strong',title),E('small',description),E('small',granted?'Last recorded choice: allowed':record?'Last recorded choice: revoked':'No permission recorded'));
    const line=add(E('div',null,'privacy-consent-row'),info);
    if(granted){const revoke=button('Revoke',async()=>{if(user?.id!==uid)return;await insert('consents',{consent_type:key,granted:false});guideDraftState=null;conversation=null;status.textContent='Permission revoked. You may explicitly grant it again later.';await refresh()});revoke.className='secondary';revoke.setAttribute('aria-label','Revoke '+title);line.append(revoke)}
    list.append(line);
   }
  }catch(e){list.replaceChildren(E('p','Could not load consent history. You can still revoke all AI data-sharing permissions below.','dash-muted'))}
 }
 const revokeAll=button('Revoke all AI data-sharing permissions',async()=>{
  if(user?.id!==uid)return;
  if(!confirm('Revoke recorded report and personal context sharing permissions? Your health records will remain saved.'))return;
  checked(await db.from('consents').insert(consentTypes.map(([consent_type])=>({user_id:uid,consent_type,granted:false}))));
  guideDraftState=null;conversation=null;
  status.textContent='All listed permissions revoked. New AI actions require an explicit choice again.';await refresh()
 });revokeAll.className='secondary';
 box.append(E('h3',tr('AI data-sharing history')),E('p','These are the most recent recorded choices, not automatic background sharing. Chat sends the message you type; selected context is shared only when requested. A new report analysis or chat sharing choice may grant permission again. Revoking does not delete previously saved conversations or data already sent to an external provider.','dash-muted'),list,revokeAll,status,E('h3',tr('What is shared with AI?')),E('p','Gemini or Groq may process a report you choose to analyze, your typed chat message, and selected context or meal preferences when you authorize that action. Use manual records and tracking if you do not want AI processing. A provider’s own retention policies may apply.','dash-muted'));
 await refresh();return box
}
function deletionPanel(){
 if(demoMode)return null;
 const uid=user.id,box=E('details',null,'privacy-delete'),word=input('text','','Type DELETE'),password=input('password','','Current password'),feedback=E('p','','dash-muted');
 password.autocomplete='current-password';word.autocomplete='off';feedback.setAttribute('role','status');
 const remove=button('Permanently delete my account',async()=>{
  if(user?.id!==uid)throw Error('Please sign in again.');
  if(word.value!=='DELETE'||!password.value)throw Error('Type DELETE and enter your current password.');
  if(!confirm('Permanently delete your OvaCare account, saved health records, chat history, report files and demo billing history? This cannot be undone.'))return;
  feedback.textContent='Verifying your identity…';
  try{
   const email=user.email,pass=password.value;password.value='';
   const result=await db.auth.signInWithPassword({email,password:pass});
   if(result.error||result.data?.session?.user?.id!==uid)throw Error('Password verification failed. Please try again.');
   feedback.textContent='Deleting your account and stored documents…';
   const response=await api('account-delete',{confirm:'DELETE'});
   if(response.deleted!==true)throw Error('Deletion could not be confirmed.');
   releaseReportPreview();guideDraftState=null;conversation=null;clearDraft();
   // The account no longer exists. Remove this device's local session.
   try{await db.auth.signOut({scope:'local'})}catch{}
   user=null;epoch++;login();notice('Your account was deleted. Previously exported copies and external provider retention are not controlled by OvaCare.');
  }catch(e){feedback.textContent=e.message||'Deletion could not be confirmed.';notice(feedback.textContent,true)}finally{password.value=''}
 });remove.className='privacy-danger';remove.disabled=true;
 function sync(){remove.disabled=word.value!=='DELETE'||!password.value}word.oninput=sync;password.oninput=sync;
 box.append(E('summary',tr('Delete my account')),E('p','This permanently removes your account, current stored health records, uploaded report files and billing history. Export your records first if needed. Backups and data already processed by external providers may have separate retention periods.','dash-muted'),field('Type DELETE to confirm',word),field('Confirm current password',password),remove,feedback);return box
}

pages.account=async()=>{const profile=await getProfile();const pref=checked(await db.from('user_preferences').select('*').eq('user_id',user.id).maybeSingle())||{};const lang=select([['en','English'],['bn','বাংলা'],['banglish','Banglish']],pref.language||'en');return add(E('div',null,'live-grid'),healthProfile(profile),carePlanOverview(profile),subscriptionOverview(await getBilling().catch(()=>null)),helpCard(),pushSettings(pref),await privacyCenter(),card('Account and privacy',E('p',user.email),field('Preferred language',lang),button('Save preferences',async()=>{await save('user_preferences',{language:lang.value},'user_id');notice('Preferences saved.')}),button('Export my records',async()=>{const data={profile,preferences:pref,export_scope:'Up to 100 entries per category; original files and provider-side data excluded.'};if(!demoMode){try{const billing=await getBilling();data.subscription=billing.subscription;data.billing_history=billing.history}catch{data.billing_export_note='Billing history unavailable at export time.'}}for(const t of ['daily_logs','cycle_periods','reports','report_versions','extracted_values','observations','care_tasks','assessments','consents','ai_conversations','ai_messages','notifications','care_daily_checks','medication_reminders','medication_checkins','personal_meal_plans'])data[t]=await own(t,['daily_logs','care_daily_checks','medication_checkins','personal_meal_plans'].includes(t)?'log_date':'created_at');const url=globalThis.URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));const a=E('a');a.href=url;a.download='ovacare-records.json';a.click();setTimeout(()=>globalThis.URL.revokeObjectURL(url),1000);notice('Export contains up to 100 records per category, not original files.')}),deletionPanel(),button(demoMode?'Exit demo':'Sign out',async()=>{try{await disableDevicePush()}catch{notice('Could not remove this device notification subscription.',true)}checked(await db.auth.signOut());notice('Signed out.')})))};

const REPORT_TYPES=['application/pdf','image/jpeg','image/png','image/webp'];
const reportCategories=[['other','Auto-detect / other'],['cbc','CBC / blood count'],['thyroid','Thyroid profile'],['hormonal','Hormone tests'],['vitamin_d','Vitamin D'],['vitamin_b12','Vitamin B12'],['hba1c','HbA1c'],['glucose','Blood glucose'],['lipid','Lipid profile'],['iron','Iron studies'],['urine','Urine test'],['ultrasound','Written ultrasound report']];
const reportStatus={uploaded:'Uploaded · not scanned',extracting:'Reading document',needs_review:'Scanned · AI-read',verified:'Values confirmed',failed:'Scan unsuccessful',rejected:'Rejected'};
const rangeText={below:'Below printed range',above:'Above printed range',within:'Within printed range',unknown:'No comparable printed range',not_applicable:'Written finding',pending_review:'Compared after you confirm'};
const typeForFile=f=>REPORT_TYPES.includes(f?.type)?f.type:({'pdf':'application/pdf','jpg':'image/jpeg','jpeg':'image/jpeg','png':'image/png','webp':'image/webp'}[(f?.name||'').split('.').pop().toLowerCase()]||'');
function validateReportFile(f){const mime=typeForFile(f);if(!f||!mime||!f.size||f.size>9*1024*1024)throw Error('Choose a PDF, JPEG, PNG or WebP file up to 9 MB.');return f.type===mime?f:new File([f],f.name,{type:mime})}
let activeReportPreviewUrl=null;
function releaseReportPreview(){if(activeReportPreviewUrl){globalThis.URL.revokeObjectURL(activeReportPreviewUrl);activeReportPreviewUrl=null}}
function documentPreview(container,file){
 releaseReportPreview();container.replaceChildren();if(!file)return;
 const url=globalThis.URL.createObjectURL(file);activeReportPreviewUrl=url;
 if(file.type==='application/pdf'){
  const frame=E('iframe');frame.title='Original PDF report';frame.src=url+'#toolbar=0';frame.className='report-pdf-preview';container.append(frame);
 }else{const img=E('img');img.src=url;img.alt='Original uploaded medical report';img.className='report-image-preview';container.append(img)}
 const a=E('a','Open / download original','secondary report-original-link');a.href=url;a.target='_blank';a.rel='noopener noreferrer';a.download=file.name||'medical-report';container.append(a);
}
async function prepareReportScan(file,progress){
 const result={};let doc=null,loading=null;
 if(file.type==='application/pdf'){
  try{
   progress('Preparing PDF pages for backup scanning…');
   const pdf=await import('https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.min.mjs');
   pdf.GlobalWorkerOptions.workerSrc='https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.worker.min.mjs';
   loading=pdf.getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false,enableXfa:false,stopAtErrors:true});
   doc=await loading.promise;result.page_count=doc.numPages;
   if(doc.numPages>5){result.note='PDF has more than five pages. Only the original PDF will be sent; page-image fallback is unavailable. Check that every page is reviewed.';return result}
   const texts=[],images=[];
   for(let i=1;i<=doc.numPages;i++){
    progress('Preparing page '+i+' of '+doc.numPages+'…');
    const page=await doc.getPage(i);
    try{const content=await page.getTextContent();texts.push(content.items.map(x=>('str' in x?x.str+(x.hasEOL?'\n':' '):'')).join('').slice(0,20000));
     const base=page.getViewport({scale:1}),scale=Math.min(2.5,1800/Math.max(base.width,base.height)),viewport=page.getViewport({scale}),canvas=E('canvas');
     canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height);await page.render({canvasContext:canvas.getContext('2d'),viewport,background:'white'}).promise;
     const data=canvas.toDataURL('image/jpeg',0.88).split(',')[1];if(data.length<2800000)images.push({mime:'image/jpeg',data});canvas.width=0;canvas.height=0;
    }finally{page.cleanup()}
   }
   if(texts.length===doc.numPages&&texts.every(t=>t.trim().length>20))result.page_texts=texts;
   if(images.length===doc.numPages)result.page_images=images;
  }catch{result.note='PDF backup preparation unavailable. Trying the original document.'}
  finally{if(doc)await doc.destroy();else if(loading)await loading.destroy()}
 }else if(file.size>2000000){
  try{const bitmap=await createImageBitmap(file);try{const scale=Math.min(1,2000/Math.max(bitmap.width,bitmap.height)),canvas=E('canvas');canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);const data=canvas.toDataURL('image/jpeg',.88).split(',')[1];if(data.length<2800000)result.page_images=[{mime:'image/jpeg',data}]}finally{bitmap.close()}}catch{/* original remains available */}
 }
 return result
}
async function scanReportFile(vid,file,progress,prepared=null){
 progress('Reading your report with the configured AI providers…');
 const prep=prepared||await prepareReportScan(file,progress);
 progress('Scanning document and checking extracted values…');
 const scan=await api('extract',{version_id:vid,mode:'fast',prefer:'gemini',...(prep.page_texts?{page_texts:prep.page_texts}:{}),...(prep.page_images?{page_images:prep.page_images}:{})});
 return {...scan,client_note:prep.note}
}
function reportChip(status){const label=demoMode&&status==='needs_review'?(uiLanguage==='bn'?'কাল্পনিক ফল · যাচাই বাকি':'Sample readings · review needed'):reportStatus[status]||status||'Unknown';const chip=E('span',label,'report-status-chip');chip.dataset.status=status||'';return chip}
function observationRow(o){const box=add(E('div',null,'report-result-row'),add(E('div',null,'report-result-main'),E('strong',o.test_name),E('p',[o.value_text,o.unit].filter(Boolean).join(' '),'report-result-value'),E('p',o.ref_text?'Printed reference: '+o.ref_text:(o.ref_low!=null||o.ref_high!=null)?'Printed reference: '+[o.ref_low,o.ref_high].map(x=>x??'—').join(' – '):'No printed reference recorded','dash-muted')),E('span',rangeText[o.range_status]||'Comparison unavailable','report-range-chip'));box.lastChild.dataset.range=o.range_status||'unknown';const bar=rangeBar(o);if(bar)box.append(bar);return box}
// Visual position of a confirmed value against the range printed on the same report. Drawn only after verification.
function rangeBar(o){const v=Number(o.value_numeric??o.value_text),lo=Number(o.ref_low),hi=Number(o.ref_high);if(!['within','below','above'].includes(o.range_status)||o.ref_low==null||o.ref_high==null||!Number.isFinite(v)||!Number.isFinite(lo)||!Number.isFinite(hi)||hi<=lo)return null;const span=hi-lo,min=Math.min(lo-span*.5,v),max=Math.max(hi+span*.5,v),pct=x=>((x-min)/(max-min)*100).toFixed(2)+'%';const track=E('div',null,'range-track'),band=E('span',null,'range-band'),dot=E('span',null,'range-dot');band.style.left=pct(lo);band.style.width=((hi-lo)/(max-min)*100).toFixed(2)+'%';dot.style.left=pct(v);dot.dataset.range=o.range_status;track.append(band,dot);const wrap=add(E('div',null,'range-bar'),track,(()=>{const l=E('div',null,'range-labels'),a=E('span',String(o.ref_low)),b=E('span',String(o.ref_high));a.style.left=pct(lo);b.style.left=pct(hi);l.append(a,b);return l})());wrap.setAttribute('role','img');wrap.setAttribute('aria-label',(uiLanguage==='bn'?'ফল ':'Result ')+[o.value_text,o.unit].filter(Boolean).join(' ')+(uiLanguage==='bn'?', ছাপা রেঞ্জ ':', printed range ')+lo+'–'+hi);return wrap}
function reportSteps(stage,onUnderstand=null){const root=E('div',null,'report-steps');root.setAttribute('aria-label','Report workflow');for(const [i,label] of ['Scan','Verify','Understand'].entries()){const item=add(E(i===2&&onUnderstand?'button':'div',null,'report-step'+(i===stage?' current':i<stage?' done':'')),E('span',i<stage?'✓':String(i+1)),E('strong',label));if(i===2&&onUnderstand){item.type='button';item.onclick=onUnderstand;item.setAttribute('aria-label',stage===2?'Understand report':'Understand report — verify first');}if(i===stage)item.setAttribute('aria-current','step');root.append(item)}return root}
async function reviewReport(report,scanResult=null){
 const uid=user.id,n=++epoch;section='reports';releaseReportPreview();
 const root=E('div',null,'report-workspace');host.replaceChildren(...(walkthroughMode?[walkthroughBar('reports'),root]:[root]));
 const back=button('← All medical reports',()=>open('reports'));back.className='secondary report-back';
 root.append(back,add(E('header',null,'report-heading'),add(E('div'),E('p',tr('MEDICAL REPORTS'),'dash-eyebrow'),E('h2',report.title||'Medical report')),reportChip(report.status)),reportSteps(report.status==='verified'?2:1,()=>root.querySelector(report.status==='verified'?'.report-understand-card':'.report-confirm-panel')?.scrollIntoView({block:'start',behavior:'smooth'})));
 try{
 const vid=report.current_version_id;
 if(!vid){root.append(card('Upload incomplete',E('p','No saved document is attached to this record. Upload the file again from Medical reports.','dash-muted')));return}
 const ver=checked(await db.from('report_versions').select('*').eq('id',vid).eq('user_id',uid).single());
 if(epoch!==n||user?.id!==uid)return;
 const original=card('Original document'),preview=E('div',null,'report-preview'),previewStatus=E('p',tr('Loading your private document…'),'dash-muted');original.append(previewStatus,preview);
 const downloadOriginal=async()=>{const b=checked(await db.storage.from('reports').download(ver.storage_path));return new File([b],'original.'+({'application/pdf':'pdf','image/jpeg':'jpg','image/png':'png','image/webp':'webp'}[ver.mime_type]||'file'),{type:ver.mime_type})};
 let originalFile=null;
 const loadOriginal=async()=>{try{originalFile=await downloadOriginal();if(epoch!==n||user?.id!==uid)return;documentPreview(preview,originalFile);previewStatus.textContent='Private copy · compare against the extracted results.'}catch(e){previewStatus.textContent='Original document unavailable: '+e.message;preview.append(button('Retry original',loadOriginal))}};
 const layout=E('div',null,'report-review-grid'),left=add(E('div',null,'report-column'),original),right=E('div',null,'report-column');layout.append(left,right);root.append(layout);
 void loadOriginal();
 if(scanResult){const scan=card('Reading complete',E('p',scanResult.value_count+' values found · '+scanResult.uncertain_count+' marked uncertain','report-scan-summary'),E('p','Reader: '+({'gemini':'Gemini','groq_vision':'Groq Vision','groq_text':'Groq Text'}[scanResult.method]||'AI reader'),'dash-muted'));for(const warning of (Array.isArray(scanResult.warnings)?scanResult.warnings:[]).slice(0,6))scan.append(E('p',String(warning),'dash-muted'));if(scanResult.client_note)scan.append(E('p',scanResult.client_note,'dash-muted'));right.append(scan)}
 if(report.status==='extracting'){right.append(card('Reading in progress',E('p','The scanner is still processing this report.','dash-muted'),button('Refresh report',async()=>{const fresh=checked(await db.from('reports').select('*').eq('id',report.id).eq('user_id',uid).single());await reviewReport(fresh)})));return}
 if(report.status==='verified'){
  const obs=checked(await db.from('observations').select('*').eq('user_id',uid).eq('report_version_id',vid));
  if(epoch!==n||user?.id!==uid)return;
  const counts=obs.reduce((a,o)=>(a[o.range_status]=(a[o.range_status]||0)+1,a),{});
  const results=card('Verified report results',E('p','You confirmed the transcription against your report. This is not a clinician’s verification.','dash-muted'),add(E('div',null,'report-counts'),...[[obs.length,'Confirmed'],[(counts.above||0)+(counts.below||0),'Outside printed range'],[counts.unknown||0,'No comparable range']].map(([v,l])=>add(E('div'),E('strong',String(v)),E('small',l)))));
  for(const o of obs)results.append(observationRow(o));
  const lang=select([['en','English'],['bn','বাংলা'],['banglish','Banglish']],uiLanguage),out=E('div',null,'report-explanation-output'),progress=E('p','','report-explain-progress');progress.setAttribute('role','status');
  const L=(en,bn)=>uiLanguage==='bn'?bn:en;
  const showBasic=()=>displayInterpretation(out,{generator:demoMode?'demo-sample':'local-reference',content:basicReportExplanation(obs,lang.value)},obs,lang.value);
  showBasic();
  lang.onchange=()=>{progress.textContent='';showBasic()};
  const analyze=button('Analyze report',async()=>{
    const language=lang.value;lang.disabled=true;
    progress.textContent=L('Preparing a more detailed explanation…','আরও বিস্তারিত ব্যাখ্যা তৈরি হচ্ছে…');
    try{
      if(!demoMode)await insert('consents',{consent_type:'ai_report_processing',granted:true});
      const r=await api('explain',{version_id:vid,language,consent:true});
      if(epoch!==n||user?.id!==uid)return;
      if(!r.interpretation?.content)throw Error('No explanation available.');
      displayInterpretation(out,r.interpretation,obs,language);
      progress.textContent=r.interpretation.generator==='ovacare-library'?L('AI unavailable or daily limit reached; basic reference explanation shown.','AI এখন পাওয়া যাচ্ছে না বা দৈনিক সীমা শেষ; মৌলিক ব্যাখ্যা দেখানো হয়েছে।'):L('Explanation ready.','ব্যাখ্যা প্রস্তুত।');
    }catch{if(epoch===n&&user?.id===uid){showBasic();progress.textContent=L('AI explanation is unavailable right now. Your confirmed results and local explanation are still here. Try again later.','AI ব্যাখ্যা এখন পাওয়া যাচ্ছে না। নিশ্চিত ফল ও স্থানীয় ব্যাখ্যা এখানে রয়েছে। পরে আবার চেষ্টা করুন।');}}
    finally{lang.disabled=false}
  });
  const explain=card('Understand your report',E('p',L('See what your confirmed results mean together, what they cannot tell you, and what to discuss at your next visit.','নিশ্চিত ফলগুলো একসঙ্গে কী বোঝায় এবং পরবর্তী ভিজিটে কী আলোচনা করবেন—নিচে দেখুন।'),'dash-muted'),field('Explanation language',lang),out,E('p',demoMode?L('Fictional demo; no AI provider is contacted.','কাল্পনিক ডেমো; কোনো AI provider-কে তথ্য পাঠানো হয় না।'):L('Optional AI explanation: choosing Analyze report sends confirmed result text and printed ranges to the configured AI providers with your consent. Free has limited basic AI explanations; Plus offers more detailed analysis.','ঐচ্ছিক AI ব্যাখ্যা: Analyze report চাপলে আপনার সম্মতিতে নিশ্চিত ফলের লেখা ও ছাপা সীমা AI provider-কে পাঠানো হবে। Free-তে সীমিত মৌলিক AI ব্যাখ্যা, Plus-এ বিস্তারিত বিশ্লেষণ।'),'dash-muted'),analyze,progress);
  explain.classList.add('report-understand-card');
  if(demoMode){
   const [history,allReports,verifications]=await Promise.all([own('observations'),own('reports'),own('verifications')]);if(epoch!==n||user?.id!==uid)return;
   const current=verifiedEvidence({reports:allReports,verifications,observations:history}).rows;
   const earlier=current.filter(o=>o.collection_date&&o.collection_date<report.collection_date);
   const pairs=demoLabComparisons([...earlier,...obs], '1900-01-01',report.collection_date).filter(c=>obs.some(o=>o.test_name===c.test&&o.unit===c.unit));
   if(pairs.length){const compare=card(L('Compare with earlier confirmed results','আগের নিশ্চিত ফলের সঙ্গে তুলনা'),E('p',L('Same recorded test and unit; changes do not establish improvement or a diagnosis.','একই পরীক্ষা ও ইউনিট; পরিবর্তন থেকে রোগনির্ণয় বা উন্নতি নিশ্চিত হয় না।'),'dash-muted'));for(const c of pairs)compare.append(add(E('div',null,'analytics-history-row'),E('strong',c.test),E('span',c.first+' → '+c.last+' '+c.unit),E('small',c.first_date+' → '+c.last_date)));explain.append(compare)}
  }
  right.append(explain,results,card('Next steps',E('p','Review the results with your healthcare professional. OvaCare will not diagnose or change medicines from these values.','dash-muted'),button('See verified health timeline',()=>open('timeline')),button(uiLanguage==='bn'?'চিকিৎসকের প্রশ্নগুলো দেখুন':'Review doctor questions',async()=>{await open('analytics');document.querySelector('.evidence-discuss')?.scrollIntoView({block:'start'})}),button('Plan clinician follow-up',()=>open('care'))));return
 }
 const values=checked(await db.from('extracted_values').select('*').eq('report_version_id',vid).eq('user_id',uid).order('sort_order'));
 if(epoch!==n||user?.id!==uid)return;
 const valid=values.filter(v=>v.user_status!=='rejected');
 const review=card('Extracted results',E('p',tr('Compare each reading with the original, then confirm the results to unlock the explanation.'),'dash-muted'));
 const uncertainCount=valid.filter(v=>(v.uncertain||v.evidence_found===false)&&!['corrected','added'].includes(v.user_status)).length;
 const checkedCount=valid.filter(v=>['confirmed','corrected','added'].includes(v.user_status)).length;
 const bn=uiLanguage==='bn';review.append(add(E('div',null,'report-review-progress'),add(E('div'),E('strong',String(valid.length)),E('small',bn?'ফল পাওয়া গেছে':'Readings found')),add(E('div'),E('strong',String(checkedCount)),E('small',bn?'নিশ্চিত / সম্পাদিত':'Confirmed or edited')),add(E('div',null,uncertainCount?'review-progress-warn':''),E('strong',String(uncertainCount)),E('small',bn?'অনিশ্চিত ফল':'Uncertain readings'))));
 if(uncertainCount)review.append(E('p',bn?'অনিশ্চিত ফলগুলো আগে মূল রিপোর্টের সঙ্গে মিলিয়ে সংশোধন বা বাদ দিন।':'Start with the highlighted uncertain readings; compare with the original before confirming.','report-review-hint'));

 if(valid.length){const jump=button(bn?'ফল নিশ্চিত করে ব্যাখ্যা দেখুন':'Review and unlock explanation',()=>root.querySelector('.report-confirm-panel')?.scrollIntoView({block:'start',behavior:'smooth'}));jump.className='secondary report-confirm-jump';review.append(jump);}
 right.append(review);
 const reload=async()=>{const fresh=checked(await db.from('reports').select('*').eq('id',report.id).eq('user_id',uid).single());if(epoch===n&&user?.id===uid)await reviewReport(fresh)};
 function boundsOf(ref){const m=String(ref||'').trim().match(/^([-+]?\d+(?:\.\d+)?)\s*(?:-|–|—|to)\s*([-+]?\d+(?:\.\d+)?)$/i);return m&&+m[1]<=+m[2]?{ref_low:+m[1],ref_high:+m[2]}:{ref_low:null,ref_high:null}}
 if(!valid.length){review.append(E('p',tr('No readable results yet. Try scanning again or add the printed values.'),'dash-muted'))}
 for(const v of valid){
   const row=observationRow({...v,range_status:v.kind==='finding'?'not_applicable':'pending_review'});row.classList.add('report-editable-row');
   if((v.uncertain||v.evidence_found===false)&&!['corrected','added'].includes(v.user_status)){row.classList.add('report-uncertain-row');row.append(E('p',tr('Uncertain reading · check this value against the original.'),'report-warning-text'));}
   if(v.source_page||v.source_text){const evidence=add(E('div',null,'report-value-evidence'),E('small',v.source_page?'Source page '+v.source_page:'Extracted source text'));if(v.source_text)evidence.append(E('p',String(v.source_text).slice(0,240)));const compare=button('Compare original',()=>{if(v.source_page&&originalFile?.type==='application/pdf'){const frame=preview.querySelector('iframe');if(frame&&activeReportPreviewUrl)frame.src=activeReportPreviewUrl+'#page='+Math.max(1,Number(v.source_page)||1)}original.scrollIntoView({block:'start',behavior:'smooth'})});compare.className='secondary';evidence.append(compare);row.append(evidence)}
   const edit=E('details',null,'report-manual'),name=input('text',v.test_name),value=E('textarea'),unit=input('text',v.unit||''),ref=input('text',v.ref_text||'');value.value=v.value_text;value.rows=2;name.maxLength=160;value.maxLength=2000;unit.maxLength=40;ref.maxLength=200;
   edit.append(E('summary',tr('Edit incorrect result')),field('Test name',name),field('Result',value),field('Unit',unit),field('Printed reference interval',ref),button('Save correction',async()=>{if(!name.value.trim()||!value.value.trim())throw Error('Enter the exact printed test name and result.');const num=value.value.trim();checked(await db.from('extracted_values').update({test_name:name.value.trim(),test_code:null,value_text:num,value_numeric:/^[-+]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(num)?Number(num):null,unit:v.kind==='lab'?unit.value.trim()||null:null,ref_text:v.kind==='lab'?ref.value.trim()||null:null,...boundsOf(v.kind==='lab'?ref.value:''),user_status:'corrected'}).eq('id',v.id).eq('user_id',uid));notice('Correction saved.');await reload()}),button('Remove incorrect result',async()=>{checked(await db.from('extracted_values').update({user_status:'rejected'}).eq('id',v.id).eq('user_id',uid));notice('Incorrect result removed.');await reload()}));
   row.append(edit);review.append(row);
 }
 const mn=input('text','','Test or finding name as printed'),mv=E('textarea'),mu=input('text','','Unit as printed'),mr=input('text','','Reference interval as printed'),kind=select([['lab','Lab value'],['finding','Written ultrasound / other finding']],'lab');mv.rows=2;mv.maxLength=2000;mn.maxLength=160;mu.maxLength=40;mr.maxLength=200;
 review.append(add(E('details',null,'report-manual'),E('summary','+ Add a missing result'),field('Result type',kind),field('Test name',mn),field('Result',mv),field('Unit (if printed)',mu),field('Reference interval (if printed)',mr),button('Save result',async()=>{if(!mn.value.trim()||!mv.value.trim())throw Error('Enter the exact printed name and result.');await insert('extracted_values',{report_version_id:vid,kind:kind.value,test_name:mn.value.trim(),value_text:mv.value.trim(),unit:kind.value==='lab'?mu.value.trim()||null:null,ref_text:kind.value==='lab'?mr.value.trim()||null:null,...boundsOf(kind.value==='lab'?mr.value:''),user_status:'added',sort_order:values.length});checked(await db.rpc('mark_report_needs_review',{p_version_id:vid}));await reload()})));
 if(valid.length){const date=input('date',report.collection_date||''),reportDate=input('date',report.report_date||'');date.max=reportDate.max=today();
 const optional=add(E('section',null,'report-confirm-panel'),E('h3',bn?'ফল নিশ্চিত করে ব্যাখ্যা দেখুন':'Confirm and understand'),E('p',tr('Check the results and dates against the original. Correct or remove uncertain entries before confirming.'),'dash-muted'),field('Collection date (if printed)',date),field('Report date (if printed)',reportDate),button(bn?'সব মিলেছে — নিশ্চিত করে ব্যাখ্যা দেখুন':'Confirm all & see explanation',async()=>{if(valid.some(v=>(v.uncertain||v.evidence_found===false)&&!['corrected','added'].includes(v.user_status)))throw Error('Correct or remove uncertain results before adding to the confirmed timeline.');if((date.value&&date.value>today())||(reportDate.value&&reportDate.value>today())||(date.value&&reportDate.value&&date.value>reportDate.value))throw Error('Check report dates.');checked(await db.from('reports').update({collection_date:date.value||null,report_date:reportDate.value||null}).eq('id',report.id).eq('user_id',uid));for(const v of valid)if(v.user_status==='pending')checked(await db.from('extracted_values').update({user_status:'confirmed'}).eq('id',v.id).eq('user_id',uid));checked(await db.rpc('verify_report_version',{p_version_id:vid}));notice('Confirmed results saved to timeline.');await reviewReport({...report,status:'verified'});root.isConnected||document.querySelector('.report-understand-card')?.scrollIntoView({block:'start',behavior:'smooth'})}));review.append(optional)}
 const retryStatus=E('p','','dash-muted');retryStatus.setAttribute('role','status');
 const retry=card('Document reader',E('p','Re-scan sends the original to Gemini or Groq. Your document remains saved if reading fails.','dash-muted'),button(values.length?'Re-scan document':'Scan document',async()=>{if(values.length&&!confirm('Replace previous AI readings? Manually entered results will be retained.'))return;try{const source=originalFile||await downloadOriginal();await insert('consents',{consent_type:'ai_report_processing',granted:true});const result=await scanReportFile(vid,source,t=>retryStatus.textContent=t);const fresh=checked(await db.from('reports').select('*').eq('id',report.id).eq('user_id',uid).single());await reviewReport(fresh,result)}catch(e){retryStatus.textContent=e.message;notice('Automatic reading failed. Your document is still saved.',true)}}),retryStatus);
 if(!demoMode)left.append(retry,localReadPanel(downloadOriginal));
 }catch(e){if(epoch===n)root.append(card('Could not open report',E('p',e.message),button('Return to reports',()=>open('reports'))))}
}
let reportFilterSelection=null;
pages.reports=async()=>{
 releaseReportPreview();const uid=user.id,reports=(await own('reports')).filter(r=>!r.is_demo),root=E('div',null,'report-workspace');const initialFilter=reportFilterSelection?.uid===uid?reportFilterSelection.status:'all';reportFilterSelection=null;
 const counts=add(E('div',null,'report-counts report-overview-counts'),...[[reports.length,'My reports'],[reports.filter(r=>r.status==='needs_review').length,'Need review'],[reports.filter(r=>r.status==='verified').length,'Confirmed']].map(([v,l])=>add(E('div'),E('strong',String(v)),E('small',l))));
 root.append(add(E('header',null,'report-heading'),add(E('div'),E('p',tr('YOUR MEDICAL RECORDS'),'dash-eyebrow'),E('h2',tr('Report scanner')),E('p',tr('Upload, check and understand your medical reports.'),'dash-muted')),visitSummaryButton()),reportSteps(0),counts);
 const file=input('file'),title=input('text','','Optional: e.g. CBC – December'),category=select(reportCategories,'other');file.accept=REPORT_TYPES.join(',');title.maxLength=120;
 const preview=E('div',null,'report-upload-preview'),info=E('p','PDF or photo · up to 9 MB','dash-muted'),progress=E('p','','report-scan-progress');progress.setAttribute('role','status');let selected=null,busy=false;
 const picker=add(E('label',null,'report-file-picker'),dashIcon('report'),E('strong',tr('Choose report or take a photo')),E('span','PDF, JPG, PNG or WebP','dash-muted'),file);file.setAttribute('aria-label','Document');
 const checks=E('div',null,'report-prechecks');checks.setAttribute('aria-live','polite');let checkToken=0;
 const camera=input('file');camera.accept='image/*';camera.setAttribute('capture','environment');camera.className='visually-hidden';camera.setAttribute('aria-label','Take a photo of your report');camera.onchange=()=>selectFile(camera.files[0]);
 const cameraBtn=button('Take a photo',()=>camera.click());cameraBtn.className='secondary report-camera-btn';
 async function preChecks(f,token){
  checks.replaceChildren();
  // 1. Duplicate: same file bytes already uploaded to this account.
  try{const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await f.arrayBuffer())),b=>b.toString(16).padStart(2,'0')).join('');
   const dup=checked(await db.from('report_versions').select('id,report_id,created_at').eq('user_id',uid).eq('sha256',hash).limit(1))[0];
   if(token!==checkToken)return;
   if(dup){const prior=checked(await db.from('reports').select('*').eq('id',dup.report_id).eq('user_id',uid).maybeSingle());if(token!==checkToken)return;if(prior){checks.append(add(E('div',null,'report-check report-check-dup'),E('strong','You have uploaded this exact file before'),E('p','“'+(prior.title||'Medical report')+'” · '+dashDate(String(prior.created_at||dup.created_at||'').slice(0,10)||today())+'. Uploading again creates a duplicate record.','dash-muted'),button('Open existing report',()=>reviewReport(prior))))}}}catch{/* duplicate check is best effort */}
  // 2. Photo quality (images only, on this device).
  if(!f.type.startsWith('image/'))return;
  try{const bmp=await createImageBitmap(f);try{const sc=Math.min(1,800/Math.max(bmp.width,bmp.height)),cv=E('canvas');cv.width=Math.max(1,Math.round(bmp.width*sc));cv.height=Math.max(1,Math.round(bmp.height*sc));const ctx=cv.getContext('2d',{willReadFrequently:true});ctx.drawImage(bmp,0,0,cv.width,cv.height);const px=ctx.getImageData(0,0,cv.width,cv.height).data,gray=new Uint8Array(cv.width*cv.height);for(let i=0,j=0;j<gray.length;i+=4,j++)gray[j]=(px[i]*299+px[i+1]*587+px[i+2]*114)/1000;
    const q=assessImageQuality({width:cv.width,height:cv.height,gray,originalWidth:bmp.width,originalHeight:bmp.height});if(token!==checkToken)return;
    if(q.ok)checks.append(add(E('div',null,'report-check report-check-ok'),E('strong','Photo check passed'),E('p','Looks clear enough to read. You will still check every value.','dash-muted')));
    else{const box=add(E('div',null,'report-check report-check-warn'),E('strong','This photo may be hard to read'));for(const i of q.issues)box.append(E('p','• '+i.message));const again=button('Retake or choose another',()=>(f.name&&/camera|image/i.test(f.name)?camera:file).click());again.className='secondary';box.append(E('p','You can still upload it. Uncertain values will be highlighted for you to correct.','dash-muted'),again);checks.append(box)}}
   finally{bmp.close()}}catch{/* preview-only check */}
 }
 function selectFile(f){if(busy)return;try{selected=validateReportFile(f);info.textContent=selected.name+' · '+(selected.size/1024/1024).toFixed(2)+' MB';documentPreview(preview,selected);void preChecks(selected,++checkToken)}catch(e){selected=null;releaseReportPreview();preview.replaceChildren();checks.replaceChildren();info.textContent=e.message}}
 file.onchange=()=>selectFile(file.files[0]);picker.ondragover=e=>{e.preventDefault();picker.classList.add('is-drag')};picker.ondragleave=()=>picker.classList.remove('is-drag');picker.ondrop=e=>{e.preventDefault();picker.classList.remove('is-drag');selectFile(e.dataTransfer.files[0])};
 let scanButton,manualButton;
 const upload=async scan=>{
  if(busy)return;const source=validateReportFile(selected);if(user?.id!==uid)throw Error('Please sign in again.');
  if(demoMode){progress.textContent='The guest demo never stores personal files. Open the sample report in your library to try verification, or sign in to scan your own report.';notice(progress.textContent);return}
  busy=true;for(const el of [scanButton,manualButton,file,title,category])el.disabled=true;let report=null,vid=null,storagePath=null,result=null;
  try{
   progress.textContent='Preparing your document…';const prep=scan?await prepareReportScan(source,t=>progress.textContent=t):{};
   if(user?.id!==uid)throw Error('Please sign in again.');
   if(scan)await insert('consents',{consent_type:'ai_report_processing',granted:true});
   const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await source.arrayBuffer())),b=>b.toString(16).padStart(2,'0')).join('');
   report=checked(await db.from('reports').insert({user_id:uid,title:(title.value.trim()||source.name).slice(0,120),category:category.value}).select().single());
   storagePath=uid+'/'+report.id+'/'+crypto.randomUUID()+'.'+({'application/pdf':'pdf','image/jpeg':'jpg','image/png':'png','image/webp':'webp'}[source.type]);
   progress.textContent='Saving your original document privately…';checked(await db.storage.from('reports').upload(storagePath,source,{contentType:source.type,upsert:false}));
   vid=checked(await db.rpc('create_report_version',{p_report_id:report.id,p_storage_path:storagePath,p_mime:source.type,p_size:source.size,p_sha256:hash,...(prep.page_count&&prep.page_count<=20?{p_pages:prep.page_count}:{})}));
   if(scan){try{result=await scanReportFile(vid,source,t=>progress.textContent=t,prep)}catch(e){notice('Document saved. Automatic reading failed: '+e.message,true)}}else checked(await db.rpc('mark_report_needs_review',{p_version_id:vid}));
   if(user?.id!==uid||section!=='reports'||!root.isConnected)return;
   const fresh=checked(await db.from('reports').select('*').eq('id',report.id).eq('user_id',uid).single());
   if(result)notice('Scan complete. Review the extracted results.');else if(!scan)notice('Report saved for manual transcription.');await reviewReport(fresh,result);
  }catch(e){progress.textContent='Could not complete upload: '+e.message;notice(progress.textContent,true);if(report&&vid&&user?.id===uid&&section==='reports'&&root.isConnected){const fresh=checked(await db.from('reports').select('*').eq('id',report.id).eq('user_id',uid).single());await reviewReport(fresh)}}
  finally{busy=false;for(const el of [scanButton,manualButton,file,title,category])el.disabled=false}
 };
 scanButton=button('Upload & Scan',()=>upload(true));manualButton=button('Upload for manual entry',()=>upload(false));manualButton.className='secondary';
 const uploadCard=card('Scan a new report',picker,add(E('div',null,'report-capture-row'),cameraBtn,camera),info,preview,checks,field('Report title',title),field('Report category',category),E('p','By choosing Upload & Scan, you allow Gemini or Groq to transcribe this document. An explanation is available after you confirm the results. Choose manual entry to save without AI processing.','dash-muted'),add(E('div',null,'report-upload-actions'),scanButton,manualButton),progress,E('p','Use fictional or de-identified documents when trying OvaCare. Written ultrasound reports are supported; raw sonograms are not interpreted.','dash-muted'));
 uploadCard.classList.add('report-upload-card');
 const search=input('search','','Search report title'),filter=select([['all','All statuses'],['needs_review','Needs review'],['verified','Confirmed'],['uploaded','Uploaded'],['failed','Scan unsuccessful'],['extracting','Reading']],initialFilter),records=E('div',null,'report-list');search.setAttribute('aria-label',tr('Search report title'));
 const filterSummary=E('p','','dash-muted report-filter-summary');filterSummary.setAttribute('role','status');const library=card('My report library',search,field('Filter reports',filter),filterSummary,records);library.id='report-library';
 function renderLibrary(){const query=search.value.trim().toLowerCase();const rows=reports.filter(r=>(filter.value==='all'||r.status===filter.value)&&(!query||String(r.title).toLowerCase().includes(query)));records.replaceChildren();filterSummary.textContent=uiLanguage==='bn'?rows.length+' / '+reports.length+'টি রিপোর্ট':rows.length+' of '+reports.length+' reports';if(!rows.length){records.append(E('p',reports.length?'No matching reports.':'No reports yet. Upload a document to get started.','dash-muted'));return}for(const r of rows){const openButton=button('Open report',()=>reviewReport(r));openButton.className='secondary';records.append(add(E('div',null,'report-library-row'),dashIcon('report'),add(E('div',null,'report-library-copy'),E('strong',r.title),E('p',[reportCategories.find(([k])=>k===r.category)?.[1],r.collection_date?dashDate(r.collection_date):r.report_date?dashDate(r.report_date):null].filter(Boolean).join(' · '),'dash-muted'),reportChip(r.status)),openButton))}}
 search.oninput=renderLibrary;filter.onchange=renderLibrary;renderLibrary();
 const pendingCount=reports.filter(r=>r.status==='needs_review').length;
 if(pendingCount){const bn=uiLanguage==='bn',review=button(bn?'যাচাই করা বাকি রিপোর্ট দেখুন':'Show reports needing review',()=>{filter.value='needs_review';search.value='';renderLibrary();library.scrollIntoView({block:'start'});filter.focus({preventScroll:true})});review.className='secondary';root.append(add(E('section',null,'report-review-queue'),add(E('div'),E('strong',bn?pendingCount+'টি রিপোর্ট যাচাই করা বাকি':pendingCount+(pendingCount===1?' report is awaiting your review':' reports are awaiting your review')),E('p',bn?'মূল রিপোর্টের সঙ্গে ফল মিলিয়ে নিন; তারপর ব্যাখ্যা ও টাইমলাইনে যোগ করা যাবে।':'Compare readings with the original before adding them to your verified timeline.','dash-muted')),review))}
 if(walkthroughMode){const sampleReport=reports.find(r=>r.id==='hormones-new');if(sampleReport){
  const preview=E('div',null,'report-upload-preview'),state=E('p','No personal file is uploaded. Open Sara’s synthetic document to demonstrate the scan-and-verify workflow.','dash-muted');state.setAttribute('role','status');
  const scan=button('Load sample readings (simulated scan)',()=>reviewReport(sampleReport));scan.hidden=true;
  const choose=button('Choose Sara’s sample report',async()=>{const v=checked(await db.from('report_versions').select('*').eq('id',sampleReport.current_version_id).single());const blob=checked(await db.storage.from('reports').download(v.storage_path));if(!root.isConnected)return;documentPreview(preview,new File([blob],'Sara-sample-hormone-panel.png',{type:v.mime_type}));state.textContent='Sample selected. The readings were prepared from this fictional document; live OCR/AI is not called.';scan.hidden=false;});
  root.append(card('Sara’s example medical report',state,choose,preview,scan));
 }}
 const sample=reports.find(r=>r.status==='needs_review')||reports[0];root.append(add(E('div',null,'report-review-grid'),demoMode?card('Try a sample report',E('p','Guest demo uses fictional results and local educational explanations. Personal file uploads and live AI processing are disabled.','dash-muted'),sample?button('Open sample report',()=>reviewReport(sample,null,true)):null,...[['hormones-new','Try hormone & glucose panel'],['cbc-old','Understand earlier CBC'],['xray-demo','Try written X-ray report']].map(([id,label])=>{const r=reports.find(x=>x.id===id);return r?button(uiLanguage==='bn'?({ 'hormones-new':'হরমোন ও গ্লুকোজ রিপোর্ট দেখুন','cbc-old':'আগের CBC ব্যাখ্যা দেখুন','xray-demo':'লিখিত এক্স-রে রিপোর্ট দেখুন'}[id]):label,()=>reviewReport(r)):null})):uploadCard,library));return root
};

const analyticsMean=values=>values.length?values.reduce((a,b)=>a+b,0)/values.length:null;
const analyticsNumber=(value,lo,hi)=>value!==null&&value!==undefined&&value!==''&&Number.isFinite(Number(value))&&Number(value)>=lo&&Number(value)<=hi;
function analyticsBars(rows,max){
 const wrap=E('div',null,'analytics-bars');for(const r of rows){const track=E('div',null,'analytics-bar-track'),fill=E('div',null,'analytics-bar-fill');fill.style.width=(max?100*r.value/max:0)+'%';track.append(fill);wrap.append(add(E('div',null,'analytics-bar-row'),E('span',r.label),track,E('strong',String(r.value))))}return wrap
}
function analyticsSeries(rows,label,unit,from,to){
 const box=E('div',null,'analytics-series');if(!rows.length){box.append(E('p','No measurements logged in this period.','dash-muted'));return box}
 const data=rows.slice().sort((a,b)=>a.date.localeCompare(b.date));const vals=data.map(r=>r.value);const low=Math.min(...vals),high=Math.max(...vals),pad=Math.max((high-low)*.15,.2);const lo=low-pad,hi=high+pad;
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 340 150');svg.setAttribute('role','img');svg.setAttribute('aria-label',label+' trend in '+unit);
 const el=(tag,attrs,text)=>{const n=document.createElementNS(svg.namespaceURI,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));if(text!=null)n.textContent=text;svg.append(n);return n};
 const x=d=>48+(dayNumber(d)-dayNumber(from))/Math.max(1,dayNumber(to)-dayNumber(from))*275,y=v=>112-(v-lo)/(hi-lo)*90;
 for(let i=0;i<4;i++){const value=lo+(hi-lo)*i/3;el('line',{x1:48,x2:323,y1:y(value),y2:y(value),stroke:'#e8dfee'});el('text',{x:40,y:y(value)+4,'text-anchor':'end','font-size':10,fill:'#65576e'},Number(value.toFixed(1)))}
 if(data.length>1)el('polyline',{points:data.map(r=>x(r.date)+','+y(r.value)).join(' '),fill:'none',stroke:'#9874bb','stroke-width':2.4,'stroke-dasharray':'4 2'});
 for(const r of data){const c=el('circle',{cx:x(r.date),cy:y(r.value),r:3.6,fill:'#74518a'});const t=document.createElementNS(svg.namespaceURI,'title');t.textContent=r.date+': '+r.value+' '+unit;c.append(t)}
 el('text',{x:48,y:136,'font-size':10,fill:'#65576e'},from.slice(5));el('text',{x:323,y:136,'text-anchor':'end','font-size':10,fill:'#65576e'},to.slice(5));
 box.append(svg,E('p','Latest logged: '+data.at(-1).value+' '+unit+' · '+data.length+' measurement(s). '+(data.length===1?'One point, not a trend.':'Dashed lines connect recorded values only.'),'dash-muted'));const details=E('details',null,'analytics-history');details.append(E('summary','View recorded values'));for(const r of data.slice().reverse())details.append(add(E('div',null,'analytics-history-row'),E('span',dashDate(r.date)),E('strong',r.value+' '+unit)));box.append(details);return box
}
function analyticsMedication(meds,checks,dates,now){
 const counts={taken:0,skipped:0,not_recorded:0};const lookup=new Map(checks.map(c=>[c.reminder_id+'|'+c.log_date,c.status]));
 const currentTime=new Date(Date.now()+21600000).toISOString().slice(11,16);
 for(const date of dates)for(const m of activeMeds(meds,date)){if(date===now&&String(m.reminder_time).slice(0,5)>currentTime)continue;const status=lookup.get(m.id+'|'+date);counts[status==='taken'?'taken':status==='skipped'?'skipped':'not_recorded']++}
 return counts
}
function forecastReliabilityPanel(data,profile,proof){
 const bn=uiLanguage==='bn',t=(en,b)=>bn?b:en,days=v=>v===null?'—':String(v)+t(' days',' দিন');
 const a=auditCycleEstimate(data.periods.rows,today()),episodes=recordedCycleEpisodes(data.logs.rows,data.periods.rows,today());
 const summary=realCycleSummary(data.logs.rows,data.periods.rows,today());
 const why=profile?.care_context==='pregnancy_possible'?t('Current care context: do not rely on cycle estimates.','বর্তমান যত্নের পরিস্থিতিতে মাসিকের অনুমানের ওপর নির্ভর করবেন না।'):
 episodes.some(e=>!e.explicit)?t('Some bleeding episodes have no confirmed start date.','কিছু রক্তপাতের শুরুর তারিখ নিশ্চিত করা হয়নি।'):
 a.currentReason==='insufficient'?t('At least four confirmed starts are needed.','অন্তত চারটি নিশ্চিত শুরুর তারিখ প্রয়োজন।'):
 a.currentReason==='variable'?t('Recorded intervals vary too much for the current estimate rule.','বর্তমান নিয়মে অনুমান দেখানোর জন্য লেখা চক্রগুলোর পার্থক্য বেশি।'):
 !summary.next?t('The previous estimate has passed.','আগের অনুমানের তারিখ পেরিয়ে গেছে।'):t('The recorded intervals meet the estimate rule.','লেখা চক্রগুলো অনুমানের নিয়ম পূরণ করে।');
 const metrics=add(E('div',null,'analytics-mini-metrics reliability-metrics'),...[
  [a.starts,t('Confirmed starts','নিশ্চিত শুরুর তারিখ')],
  [a.opportunities,t('Past intervals tested','পরীক্ষিত আগের চক্র')],
  [a.issued+' / '+a.opportunities,t('Estimates issued','দেখানো অনুমান')],
  [proof.rows.length,t('Current verified results','বর্তমান নিশ্চিত ফলাফল')]
 ].map(([n,l])=>add(E('div'),E('strong',String(n)),E('small',l))));
 const details=add(E('details',null,'evidence-why'),E('summary',t('How estimates are tested','অনুমান কীভাবে পরীক্ষা করা হয়')),
  E('p',t('For each past interval, the engine uses earlier intervals only, never the result it is predicting. It skips predictions when the earlier pattern is too variable.','প্রতিটি অতীত চক্রের জন্য ইঞ্জিন শুধু তার আগের চক্রগুলো ব্যবহার করে, যার অনুমান করা হচ্ছে সেটি নয়। আগের চক্রগুলো বেশি পরিবর্তনশীল হলে অনুমান বাদ দেয়।'),'dash-muted'));
 if(a.issued>=3){
   details.append(E('p',t('Average absolute error on the same '+a.issued+' issued estimates (lower is better):','একই '+a.issued+'টি অনুমানে গড় পরম ত্রুটি (কম হলে ভালো):'),'dash-muted'));
   for(const [label,v] of [[t('OvaCare rolling average','OvaCare চলমান গড়'),a.meanAbsoluteError],[t('Fixed 28-day reference','২৮ দিনের স্থির তুলনা'),a.fixed28Error],[t('Last interval reference','শেষ চক্রের তুলনা'),a.lastIntervalError]])details.append(add(E('div',null,'analytics-history-row'),E('span',label),E('strong',days(v))));
 }else details.append(E('p',t('Not enough issued historical estimates to compare errors (need at least 3). No accuracy score is claimed.','ত্রুটি তুলনা করার মতো অতীত অনুমান নেই (অন্তত ৩টি প্রয়োজন)। নির্ভুলতার কোনো স্কোর দাবি করা হচ্ছে না।'),'dash-muted'));
 details.append(E('p',t('Retrospective check against recorded dates only; not a guarantee of future dates, a fertility prediction, or clinical validation.','শুধু লেখা তারিখের ভিত্তিতে অতীতের পরীক্ষা; ভবিষ্যৎ তারিখের নিশ্চয়তা, উর্বরতার অনুমান বা ক্লিনিক্যাল যাচাই নয়।'),'dash-muted'));
 const card=dashCard(t('Evidence reliability','তথ্যের নির্ভরযোগ্যতা'),'chart',E('p',why,'analytics-lead'),metrics,
  E('p',proof.excluded?t('Excluded '+proof.excluded+' result(s) without matching current verification.','বর্তমান যাচাইয়ের সঙ্গে না মেলা '+proof.excluded+'টি ফল বাদ দেওয়া হয়েছে।'):t('Only results linked to a current verified report are used.','শুধু বর্তমান নিশ্চিত রিপোর্টের সঙ্গে যুক্ত ফল ব্যবহার করা হয়।'),'dash-muted'),details);
 card.classList.add('reliability-card');return card
}
/* PCOS Evidence Intelligence panel — deterministic, cited, explainable (core/cycle-intelligence.js). */
function evidencePanel(data,profile){
 const bn=uiLanguage==='bn',L=o=>o?(bn?o.bn:o.en):'';
 const ev=buildEvidenceProfile({periods:data.periods.rows,logs:data.logs.rows,observations:data.observations.rows,today:today(),
  profile:{pregnant:profile?.care_context==='pregnancy_possible',yearsSinceMenarche:null}});
 const levelName={discuss:bn?'চিকিৎসকের সঙ্গে আলোচনা':'Discuss with a clinician',attention:bn?'নজর রাখুন':'Keep an eye on',info:bn?'তথ্য':'For your information'};
 const conf={good:bn?'পর্যাপ্ত তথ্য':'Good data',limited:bn?'সীমিত তথ্য':'Limited data',insufficient:bn?'অপর্যাপ্ত তথ্য':'Not enough data yet'}[ev.confidence];
 const head=add(E('div',null,'evidence-head'),add(E('div'),E('p',bn?'PCOS (নতুন নাম PMOS) এভিডেন্স প্রোফাইল':'PCOS · PMOS EVIDENCE PROFILE','evidence-eyebrow'),E('h2',bn?'আপনার তথ্য কী বলছে':'What your records show')),E('span',conf,'evidence-conf evidence-conf-'+ev.confidence));
 const c=ev.cycle,metrics=add(E('div',null,'analytics-mini-metrics evidence-metrics'),...[[c.median??'—',bn?'মধ্যমা চক্র (দিন)':'Median cycle (days)'],[c.variation??'—',bn?'চক্রের পার্থক্য (দিন)':'Cycle variation (days)'],[c.cycles_per_year??'—',bn?'বছরে মাসিক (আনুমানিক)':'Periods per year (est.)'],[c.days_since_last??'—',bn?'শেষ মাসিকের পর দিন':'Days since last period']].map(([v,t])=>add(E('div'),E('strong',String(v)),E('small',t))));
 const chart=E('div',null,'evidence-chart');chart.setAttribute('role','img');
 if(c.intervals.length){const max=Math.max(45,...c.intervals.map(x=>x.days));chart.setAttribute('aria-label',(bn?'চক্রের দৈর্ঘ্য: ':'Cycle lengths: ')+c.intervals.map(x=>x.days).join(', ')+(bn?' দিন':' days'));
  const band=E('div',null,'evidence-band');band.style.bottom=(21/max*100)+'%';band.style.height=((35-21)/max*100)+'%';band.title=bn?'২১–৩৫ দিন':'21–35 days';chart.append(band);
  for(const x of c.intervals.slice(-12)){const bar=E('span',null,'evidence-bar'+(x.days<21||x.days>35?' out':''));bar.style.height=Math.min(100,x.days/max*100)+'%';bar.title=x.from+' → '+x.to+': '+x.days+(bn?' দিন':' days');add(bar,E('em',String(x.days)));chart.append(bar)}
 }else chart.append(E('p',bn?'চক্রের চার্ট দেখতে অন্তত ২টি মাসিকের শুরু লিখুন।':'Log at least two period start dates to see your cycle chart.','dash-muted'));
 const list=E('div',null,'evidence-items');
 for(const lvl of ['discuss','attention','info'])for(const it of ev.items.filter(i=>i.level===lvl)){
  const why=add(E('details',null,'evidence-why'),E('summary',bn?'কেন দেখছি?':'Why am I seeing this?'),E('p',(bn?'নিয়ম: ':'Rule: ')+it.why,'dash-muted'));
  for(const sid of it.sources){const src=ev.sources[sid];if(!src)continue;const a=E('a',src.title);a.href=src.url;a.target='_blank';a.rel='noopener';why.append(add(E('p',null,'evidence-src'),a))}
  list.append(add(E('article',null,'evidence-item evidence-lvl-'+lvl),E('span',levelName[lvl],'evidence-level'),E('h3',L(it.title)),E('p',L(it.detail)),why));
 }
 if(!ev.items.length)list.append(E('p',bn?'এখনো দেখানোর মতো পর্যবেক্ষণ নেই।':'No observations yet. Keep logging periods and daily check-ins.','dash-muted'));
 const discuss=ev.discuss.length?add(E('div',null,'evidence-discuss'),E('h3',bn?'পরের ভিজিটে যা জিজ্ঞেস করবেন':'Questions for your next visit'),add(E('ol'),...ev.discuss.map(d=>E('li',L(d.text)))),button(bn?'প্রশ্নগুলো কপি করুন':'Copy questions',async()=>{await navigator.clipboard?.writeText(ev.discuss.map((d,i)=>(i+1)+'. '+L(d.text)).join('\n'));notice(bn?'কপি হয়েছে।':'Copied.')})):null;
 const missingItems=ev.missing.map(m=>E('li',L(m.text))),missingMore=missingItems.length>3?add(E('details',null,'evidence-missing-more'),E('summary',bn?`আরও ${missingItems.length-3}টি দেখুন`:`Show ${missingItems.length-3} more`),add(E('ul'),...missingItems.slice(3))):null;
 const missing=ev.missing.length?add(E('div',null,'evidence-missing'),E('h3',bn?'যে তথ্য নেই':'Missing information'),add(E('ul'),...missingItems.slice(0,3)),missingMore):null;
 const nextSteps=E('div',null,'evidence-next');const step=(label,detail,icon,go)=>{const b=button(label,go);b.className='evidence-next-action';b.replaceChildren(dashIcon(icon),add(E('span',null,'dash-action-copy'),E('strong',label),E('small',detail)));return b};
 if(ev.discuss.length)nextSteps.append(step(bn?'ভিজিট সারাংশে যোগ করুন':'Add to a visit summary',bn?'প্রশ্নগুলো চিকিৎসকের কাছে নিয়ে যান':'Take these questions to your doctor','report',()=>open('visit')));
 if(ev.discuss.length)nextSteps.append(step(bn?'উপযুক্ত চিকিৎসক খুঁজুন':'Find the right clinician',bn?'গাইনোকোলজি বা এন্ডোক্রাইনোলজি':'Gynecology or endocrinology','profile',()=>open('doctors')));
 if(ev.missing.length)nextSteps.append(step(bn?'পরীক্ষার ফলো-আপ রাখুন':'Plan a lab-test follow-up',bn?'চিকিৎসক প্রয়োজন মনে করলে':'If your clinician recommends it','calendar',()=>open('care')));
 if(ev.confidence!=='good')nextSteps.append(step(bn?'আরও তথ্য লিখুন':'Improve accuracy',bn?'মাসিকের শুরুর তারিখ লিখুন':'Log period start dates','cycle',()=>open('cycle')));
 const next=nextSteps.childElementCount?add(E('div',null,'evidence-next-wrap'),E('h3',bn?'এরপর কী করবেন':'What you can do next'),nextSteps):null;
 const card=add(E('section',null,'card dash-card evidence-card'),head,metrics,chart,list);
 if(discuss)card.append(discuss);if(next)card.append(next);if(missing)card.append(missing);
 card.append(E('p',L(ev.disclaimer)+' · '+ev.version,'dash-muted evidence-disclaimer'));
 return card;
}
async function analyticsRecords(){
 const uid=user.id;
 const sources=[['logs',()=>cycleRows('daily_logs','log_date')],['periods',()=>cycleRows('cycle_periods','start_date')],['meds',()=>careReminderRows()],['medChecks',()=>cycleRows('medication_checkins','log_date')],['checks',()=>cycleRows('care_daily_checks','log_date')],['reports',()=>cycleRows('reports','created_at')],['observations',()=>cycleRows('observations','collection_date')],['verifications',()=>cycleRows('verifications','verified_at')]];
 const result=await Promise.all(sources.map(async([key,load])=>{try{return [key,{ok:true,rows:await load()}]}catch{return [key,{ok:false,rows:[]}]}}));if(user?.id!==uid)throw Error('Session changed.');return Object.fromEntries(result)
}
pages.analytics=async()=>{
 const [data,billing,profile]=await Promise.all([analyticsRecords(),getBilling().catch(()=>null),getProfile().catch(()=>null)]),now=today(),root=E('div',null,'analytics-root'),panel=E('div',null,'analytics-grid');let days=demoMode?90:30;
 const filter=E('div',null,'analytics-periods');filter.setAttribute('role','group');filter.setAttribute('aria-label','Analytics date range');
 const datesLabel=E('p','','dash-muted');
 for(const n of [7,30,90]){const b=button(n+' days',()=>{if(n===90&&!demoMode&&billing?.plan!=='plus'){notice('90-day insights are included in Plus.');open('subscription');return}days=n;render()});b.className='secondary';b.dataset.days=String(n);filter.append(b)}
 const section=(title,icon,...children)=>dashCard(title,icon,...children);
 const unavailable=(title,icon)=>section(title,icon,E('p','These records could not be loaded. No estimate is shown.','dash-muted'));
 function render(){
  const from=fromDay(dayNumber(now)-days+1),dates=Array.from({length:days},(_,i)=>fromDay(dayNumber(from)+i));const inRange=d=>d&&d>=from&&d<=now;
  datesLabel.textContent=dashDate(from)+' – '+dashDate(now);
  for(const b of filter.querySelectorAll('button'))b.setAttribute('aria-pressed',String(+b.dataset.days===days));
  panel.replaceChildren();
  if(data.logs.ok&&data.periods.ok&&data.observations.ok&&data.reports.ok&&data.verifications.ok){
   try{const proof=verifiedEvidence({reports:data.reports.rows,verifications:data.verifications.rows,observations:data.observations.rows});panel.append(evidencePanel({...data,observations:{ok:true,rows:proof.rows}},profile),forecastReliabilityPanel(data,profile,proof))}catch(e){console.error('evidence',e)}
  }else panel.append(unavailable('Evidence profile','chart'));
  const logs=data.logs.rows.filter(l=>inRange(l.log_date));
  if(data.logs.ok){
   const moods=moodOptions.map(([key,title,emoji])=>({label:emoji+' '+title,value:logs.filter(l=>l.mood===key).length}));const n=moods.reduce((a,b)=>a+b.value,0);
   const mood=section('Mood history','heart',E('p',n+' of '+days+' days with mood recorded.','analytics-lead'),n?analyticsBars(moods,n):E('p','No mood check-ins yet.','dash-muted'),E('p','Mood counts describe your check-ins, not a mental health diagnosis.','dash-muted'),button('Log your mood',()=>open('cycle')));panel.append(mood);
   const symptoms=new Map();for(const l of logs)for(const symptom of new Set(l.symptoms||[]))symptoms.set(symptom,(symptoms.get(symptom)||0)+1);
   const symptomRows=[...symptoms].sort((a,b)=>b[1]-a[1]).slice(0,10).map(([label,value])=>({label,value}));
   if(demoMode){const top=symptomRows[0],proof=verifiedEvidence({reports:data.reports.rows,verifications:data.verifications.rows,observations:data.observations.rows}),latest=[...new Map(proof.rows.filter(o=>inRange(o.collection_date)).sort((a,b)=>a.collection_date.localeCompare(b.collection_date)).map(o=>[(o.test_code||o.test_name)+'|'+o.unit,o])).values()],outliers=latest.filter(o=>['above','below'].includes(o.range_status)),comp=demoLabComparisons(proof.rows,from,now);
    panel.prepend(section(uiLanguage==='bn'?'এই সময়ের স্বাস্থ্যসারাংশ':'Your health at a glance','chart',E('p',uiLanguage==='bn'?'কাল্পনিক রেকর্ড থেকে হিসাব করা হয়েছে।':'Calculated from fictional records, not generated clinical findings.','dash-muted'),add(E('div',null,'analytics-mini-metrics'),...[[logs.length+' / '+days,'Recorded days'],[outliers.length,'Latest values outside printed range'],[comp.length,'Repeated lab measures']].map(([v,l])=>add(E('div'),E('strong',String(v)),E('small',tr(l))))),E('p',top?tr('Most frequently recorded symptom')+': '+top.label+' · '+top.value+' '+tr('recorded days')+'.':tr('No symptoms recorded.'),'analytics-lead'),E('p',outliers.length?tr('Discuss these recorded results with a clinician')+': '+outliers.map(o=>o.test_name+' '+o.value_text+' '+o.unit).join('; '):tr('No latest recorded values outside the printed ranges in this window.'),'dash-muted'),E('p',tr('Record coverage is not a health score. Missing days are unknown.'),'dash-muted'),button(uiLanguage==='bn'?'স্বাস্থ্য মূল্যায়ন করুন':'Open health assessment',()=>open('assessment')),button(uiLanguage==='bn'?'স্বাস্থ্যসারাংশ তৈরি করুন':'Open health summary',()=>root.querySelector('.demo-progress-card')?.scrollIntoView({behavior:'smooth',block:'start'}))));
   }
   panel.append(section('Symptoms recorded','report',symptomRows.length?analyticsBars(symptomRows,days):E('p','No symptoms recorded in this period.','dash-muted'),E('p','Counts are days with a symptom logged. Unlogged days are unknown.','dash-muted')));
   const stats=E('div',null,'analytics-mini-metrics');for(const [key,title,unit,lo,hi] of [['sleep_hours','Sleep','h',0,24],['water_glasses','Water','glasses',0,40],['activity_minutes','Movement','min',0,1440]]){const vals=logs.filter(l=>analyticsNumber(l[key],lo,hi)).map(l=>Number(l[key]));const avg=analyticsMean(vals);stats.append(add(E('div'),E('small',title),E('strong',avg===null?'—':Number(avg.toFixed(1))+' '+unit),E('small',vals.length+' recorded days')))}
   panel.append(section('Daily wellness','water',stats,E('p','Averages use only recorded values, including a logged zero.','dash-muted')));
   const weights=logs.filter(l=>analyticsNumber(l.weight_kg,20,300)).map(l=>({date:l.log_date,value:Number(l.weight_kg)}));
   panel.append(section('Weight history','chart',analyticsSeries(weights,'Weight','kg',from,now),E('p','Daily measurements only. Profile weight changes are not reconstructed. No weight-loss target is implied.','dash-muted'),button('Log a weight measurement',()=>open('cycle'))));
  }else for(const [name,icon] of [['Mood history','heart'],['Symptoms recorded','report'],['Daily wellness','water'],['Weight history','chart']])panel.append(unavailable(name,icon));
  if(data.logs.ok&&data.periods.ok){
   const episodes=recordedCycleEpisodes(data.logs.rows,data.periods.rows,now),visible=episodes.filter(e=>e.start_date<=now&&e.end_date>=from);
   const starts=episodes.filter(e=>e.explicit).map(e=>e.start_date).sort();const intervals=starts.slice(1).map((date,i)=>({date,value:dayNumber(date)-dayNumber(starts[i])})).filter(r=>inRange(r.date)&&r.value>0);
   const bleeding=dates.filter(d=>cycleLogState(d,logs,data.periods.rows).kind==='period').length;
   const spotting=logs.filter(l=>l.flow==='spotting').length;
   const body=section('Cycle insights','cycle',add(E('div',null,'analytics-mini-metrics'),...[[bleeding,'Recorded period days'],[spotting,'Spotting days'],[intervals.length?Number(analyticsMean(intervals.map(x=>x.value)).toFixed(1))+' days':'—','Average confirmed start interval']].map(([v,t])=>add(E('div'),E('strong',String(v)),E('small',t)))),E('p','Recorded period days may be incomplete. Intervals are calculated only between confirmed start dates.','dash-muted'));
   if(!visible.length)body.append(E('p','No bleeding episodes recorded in this period.','dash-muted'));else for(const e of visible.slice().reverse())body.append(add(E('div',null,'analytics-history-row'),E('span',dashDate(e.start_date)+' – '+dashDate(e.end_date)),E('strong',(dayNumber(e.end_date)-dayNumber(e.start_date)+1)+' recorded days')));
   body.append(button('Open cycle tracker',()=>open('cycle')));panel.append(body)
  }else panel.append(unavailable('Cycle insights','cycle'));
  if(data.meds.ok&&data.medChecks.ok){
   const c=analyticsMedication(data.meds.rows,data.medChecks.rows,dates,now),total=c.taken+c.skipped+c.not_recorded;
   panel.append(section('Medication check-ins','calendar',E('p',total+' scheduled doses due in this period','analytics-lead'),total?analyticsBars([{label:'Taken (self-reported)',value:c.taken},{label:'Skipped (self-reported)',value:c.skipped},{label:'Not recorded',value:c.not_recorded}],total):E('p','No scheduled doses due in the selected period.','dash-muted'),E('p','Not recorded does not mean a dose was missed. The counts use saved reminder schedules and do not establish adherence.','dash-muted'),button('Open medication reminders',()=>open('plan'))))
  }else panel.append(unavailable('Medication check-ins','calendar'));
  if(data.checks.ok){const checks=data.checks.rows.filter(c=>inRange(c.log_date)&&c.completed),n=new Set(checks.map(c=>c.log_date)).size;panel.append(section('Care plan activity','check',E('p',checks.length+' completed tasks across '+n+' days','analytics-lead'),E('p','Historical plans can change, so no completion percentage is inferred.','dash-muted'),button('Open daily care plan',()=>open('plan'))))}else panel.append(unavailable('Care plan activity','check'));
  if(data.reports.ok&&data.observations.ok&&data.verifications.ok){
   const versions=new Set(data.reports.rows.filter(r=>r.status==='verified'&&!r.is_demo).map(r=>r.current_version_id)),active=new Set(data.verifications.rows.filter(v=>!v.invalidated_at&&versions.has(v.report_version_id)).map(v=>v.id));
   const rows=data.observations.rows.filter(o=>versions.has(o.report_version_id)&&active.has(o.verification_id)&&inRange(o.collection_date));
   const lab=section('Confirmed lab trends','report',E('p','Only current, user-confirmed results with recorded dates are included. Values are grouped by test and unit.','dash-muted'));lab.classList.add('analytics-lab');if(rows.length)lab.append(trendChart(rows));else lab.append(E('p','No confirmed dated lab results in this period.','dash-muted'));lab.append(button('Open verified timeline',()=>open('timeline')));panel.append(lab)
  }else panel.append(unavailable('Confirmed lab trends','report'));
 }
 root.append(add(E('header',null,'report-heading'),add(E('div'),E('p',tr('YOUR HEALTH OVER TIME'),'dash-eyebrow'),E('h2',tr('Health analytics')),E('p',tr('Understand your own recorded patterns, without guessing missing data.'),'dash-muted'))),add(E('section',null,'card analytics-filter'),filter,datesLabel),panel,demoMode||billing?.plan==='plus'?premiumProgressCard():upgradePrompt('Long-term health insights','Plus adds 90-day trends, repeated lab comparisons and downloadable personal health progress reports.'));render();return root
};


/* Medicine & supplement checker. Identification and screening live in core/medicine-safety.js
   (deterministic, tested). Unknown or unconfirmed names are never assessed and never shown as safe. */
pages.supplements=async()=>{
 const root=E('div',null,'supp-safety-root med-root'),items=[],ctx={pregnant:false,kidney:false,liver:false};
 const listBox=E('div',null,'med-list'),results=E('div',null,'supp-results'),picker=E('div',null,'med-picker');results.setAttribute('aria-live','polite');picker.setAttribute('aria-live','polite');
 const q=input('search','','e.g. Napa, Comet XR 500, folic acid');q.maxLength=80;q.autocomplete='off';q.setAttribute('enterkeyhint','search');
 const pill=(t,cls)=>E('span',t,'med-pill '+cls);
 const srcLink=key=>{const s=MED_SOURCES[key];if(!s)return null;const a=E('a',s[0]);a.href=s[1];a.target='_blank';a.rel='noopener noreferrer';return a};
 const describe=c=>c.ingredients?c.ingredients.map(i=>INGREDIENTS[i.id].name+(i.strength?' '+i.strength:'')).join(' + '):'Several formulations — choose one';
 function addItem(entry){if(items.some(i=>i.label===entry.label&&i.strength===entry.strength))return notice(entry.label+' is already in your list.');items.push(entry);q.value='';picker.replaceChildren();renderList();runCheck()}
 function confirmCandidate(c){addItem({label:c.label,strength:c.variants?.length===1||c.kind==='generic'?c.strength:'',identified:!!c.ingredients,kind:c.kind,ingredients:c.ingredients,company:c.company,form:c.form,source:c.source,checkedOn:c.checkedOn,strengthNote:c.strengthNote||''})}
 function lookup(){
  const r=identifyMedicine(q.value);picker.replaceChildren();
  if(r.status==='empty')return add(picker,E('p','Type the name printed on the strip, box or bottle.','dash-muted'));
  if(r.status==='invalid')return add(picker,E('p','That does not look like a medicine name. Check the spelling on the pack.','supp-warning'));
  if(r.status==='identified'){const c=r.candidates[0];return add(picker,add(E('div',null,'med-candidate med-candidate-exact'),add(E('div'),pill(c.kind==='brand'?'Product identified':'Generic name','ok'),E('strong',c.label+(c.strength&&!/^Strengths/.test(c.strength)?' '+c.strength:'')),E('p',describe(c),'dash-muted'),c.kind==='brand'?E('small',[c.company,c.form,c.variants?.length>1?c.strength:''].filter(Boolean).join(' · '),'dash-muted'):null,c.strengthNote?E('p',c.strengthNote,'supp-warning'):null),button('Add to my list',()=>confirmCandidate(c))))}
  const head={choose:'Which one do you mean?',suggest:'Did you mean…? Check the pack before choosing.',not_found:'We could not identify this medicine.'}[r.status];
  picker.append(E('p',head,r.status==='not_found'?'supp-warning':'med-picker-head'));
  for(const c of r.candidates){const b=add(E('button',null,'med-candidate'),E('strong',c.label+(c.strength&&!/^Strengths/.test(c.strength)?' '+c.strength:'')),E('span',describe(c)+(c.company?' · '+c.company:''),'dash-muted'));b.type='button';b.onclick=()=>c.ingredients?confirmCandidate(c):(q.value=c.label,lookup());picker.append(b)}
  if(r.status==='not_found'){picker.append(E('p','It is not in OvaCare’s checked list of '+Object.keys(INGREDIENTS).length+' ingredients and '+BD_PRODUCTS.length+' Bangladeshi product listings. That says nothing about whether it is safe. Type the generic (active ingredient) name from the pack, or add it as an unidentified item so a pharmacist can check it.','dash-muted'),button('Add as unidentified item',()=>addItem({label:q.value.trim().slice(0,80),identified:false})))}
 }
 let timer;q.oninput=()=>{clearTimeout(timer);timer=setTimeout(()=>q.value.trim().length>=2?lookup():picker.replaceChildren(),220)};q.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();lookup()}};
 function renderList(){listBox.replaceChildren();if(!items.length){listBox.append(E('p','Nothing added yet. Add every medicine, vitamin and herbal product you take.','dash-muted'));return}
  items.forEach((it,i)=>{const row=add(E('div',null,'med-item'+(it.identified?'':' med-item-unknown')),add(E('div',null,'med-item-text'),add(E('div',null,'med-item-title'),E('strong',it.label+(it.strength?' '+it.strength:'')),it.identified?pill(it.kind==='brand'?'Identified · listing checked '+(it.checkedOn||BRAND_CHECKED_ON):'Generic name','ok'):pill('Not identified · not assessed','warn')),it.identified?E('p',describe(it),'dash-muted'):E('p','Ask a pharmacist to check this product’s ingredients.','dash-muted')));
   const rm=E('button','Remove','med-remove');rm.type='button';rm.setAttribute('aria-label','Remove '+it.label);rm.onclick=()=>{items.splice(i,1);renderList();runCheck()};row.append(rm);listBox.append(row)})}
 function runCheck(){results.replaceChildren();const a=assessMedicines(items,ctx);if(a.state==='empty')return;const st=STATE_TEXT[a.state];
  const head=add(E('section',null,'card dash-card med-verdict med-tone-'+st.tone),E('p','SCREENING RESULT','dash-eyebrow'),E('h2',st.label),E('p',st.text));
  if(a.unknown.length)head.append(E('p','Not assessed: '+a.unknown.join(', ')+'.','supp-warning'));
  head.append(E('p','Checked '+a.assessed.length+' identified item(s) against '+a.rulesChecked+' curated interaction rules from NHS, NIH and FDA pages. Not a complete interaction database or pharmacist review.','dash-muted med-coverage'));results.append(head);
  for(const f of a.findings){const lvl={interaction:['Potential interaction','warn'],review:['Professional review recommended','warn'],precaution:['Precaution','caution']}[f.level];results.append(add(E('section',null,'card dash-card supp-result med-finding med-'+f.level),pill(lvl[0],lvl[1]),E('h3',f.title),E('p',f.detail),E('strong','What to do'),E('p',f.action),srcLink(f.source)))}
  const known=items.filter(i=>i.identified);if(known.length){const about=add(E('details',null,'card dash-card med-about'),E('summary','About these medicines'));about.open=known.length===1;const seen=new Set();for(const it of known)for(const {id} of it.ingredients){if(seen.has(id))continue;seen.add(id);const ing=INGREDIENTS[id];about.append(add(E('div',null,'med-ing'),E('strong',ing.name+(ing.rx?' · prescription medicine':'')),E('p','Used for: '+ing.uses),E('p','Precaution: '+ing.caution,'dash-muted'),srcLink(ing.source)))}
   const brandSrc=[...new Set(known.filter(i=>i.kind==='brand').map(i=>i.source))];if(brandSrc.length)about.append(add(E('p',null,'dash-muted'),'Brand-to-ingredient details were checked by hand against: ',...brandSrc.flatMap((k,i)=>[i?', ':'',srcLink(k)])));results.append(about)}
 }
 const ctxBox=add(E('fieldset',null,'med-context'),E('legend','Anything that applies to you? (optional, stays on this device)'));
 for(const [k,label] of [['pregnant','Pregnant or trying to conceive'],['kidney','Kidney problems'],['liver','Liver problems']]){const cb=input('checkbox');cb.onchange=()=>{ctx[k]=cb.checked;runCheck()};ctxBox.append(add(E('label',null,'med-check'),cb,E('span',label)))}
 const knownNames=await careReminderRows().then(rows=>[...new Set(activeMeds(rows,today()).map(r=>r.medication_name))]).catch(()=>[]);
 const fromReminders=knownNames.length?add(E('div',null,'med-reminders'),E('p','From your medication reminders:','dash-muted'),...knownNames.map(n=>{const b=E('button','+ '+n,'med-chip');b.type='button';b.onclick=()=>{q.value=n;lookup();q.focus()};return b})):null;
 const form=dashCard('Check medicines & supplements','heart',E('p','Type each medicine, vitamin or herbal product — brand or generic. Nothing you type is sent to an AI provider.','dash-muted'),field('Medicine or supplement name',q),picker,fromReminders,E('h3','Your list','med-list-title'),listBox,ctxBox);
 renderList();
 root.append(add(E('header',null,'report-heading'),add(E('div'),E('p','MEDICATION & SUPPLEMENT SAFETY','dash-eyebrow'),E('h2',tr('Safety checker')),E('p','Identify what you take and screen for known interaction cautions.','dash-muted'))),form,results,add(E('p',null,'dash-muted med-footer'),'For severe bleeding, trouble breathing, fainting or suspected overdose, call 999 or go to emergency care now. Do not start, stop or change a prescribed medicine based on this tool.'));return root
};


/* Doctor consultations — booking, credits and appointment management. Rules are enforced by
   the server (Postgres functions) and mirrored in the guest demo by core/consult-rules.js. */
const SPECIALTY={gynecology:'Gynecology',endocrinology:'Endocrinology',general_medicine:'General medicine',nutrition:'Nutrition & diet'};
const bdTime=iso=>new Intl.DateTimeFormat(displayLocale(),{weekday:'short',day:'numeric',month:'short',hour:'numeric',minute:'2-digit',timeZone:'Asia/Dhaka'}).format(new Date(iso));
const bdDay=iso=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Dhaka'}).format(new Date(iso));
let consultTab='book';
pages.consult=async()=>{
 const uid=user.id,root=E('div',null,'consult-root');
 if(!demoMode){
   const a=E('a',tr('Open fictional consultation demo'),'secondary');a.href='./live.html?demo=1#consult';a.target='_blank';a.rel='noopener noreferrer';
   root.append(card(tr('Consultation preview'),E('p',tr('Real doctor booking is not active yet. Try the fictional demo without sharing health records or making a payment.')),a,button('Doctor Finder',()=>open('doctors'))));return root
 }

 let providers,mine;try{[providers,mine]=await Promise.all([api('consult',{action:'providers'}),api('consult',{action:'list'})])}catch(e){root.append(card('Consultations unavailable',E('p',(e.message||'Could not load consultations.')+' Your health records are not affected.','dash-muted'),button('Try again',()=>open('consult'))));return root}
 const billing=mine.billing||providers.billing||{},tier=billing.tier||(billing.plan==='plus'?'plus':'free'),credit=billing.consultation||{included:0,remaining:0};
 const docs=new Map(providers.clinicians.map(c=>[c.id,c])),anyDemo=providers.clinicians.some(c=>c.is_demo);
 const reports=(await own('reports').catch(()=>[])).filter(r=>r.status==='verified'&&!r.is_demo);
 root.append(add(E('header',null,'report-heading'),add(E('div'),E('p','DOCTOR CONSULTATIONS','dash-eyebrow'),E('h2','Talk to a doctor'),E('p','Book a video or audio consultation, share only what you choose, and keep notes in one place.','dash-muted'))));
 if(anyDemo)root.append(add(E('div',null,'consult-demo-banner'),E('strong','Demo providers'),E('p','The doctors listed here are fictional profiles for demonstration. Bookings are simulated and no real consultation takes place. A real clinician verification and booking service is planned but not active.')));
 // Entitlement strip
 const strip=E('section',null,'card consult-entitlement');
 if(tier==='care'){strip.append(E('p','OVACARE CARE','dash-eyebrow'),E('h2',credit.remaining?'1 included consultation available':'This month’s included consultation is used'),E('p',(credit.renews_at?'Renews '+dashDate(String(credit.renews_at).slice(0,10))+'. ':'Your plan ends before the next renewal. ')+'Extra visits are '+priceLabel(billing.pricing?.consult_fee||CONSULT_POLICY.payPerVisitBDT)+' each.','dash-muted'))}
 else{const see=button('See OvaCare Care',()=>open('subscription'));see.className='secondary';strip.append(E('p',tier==='plus'?'OVACARE PLUS':'OVACARE FREE','dash-eyebrow'),E('h2',priceLabel(billing.pricing?.consult_fee||CONSULT_POLICY.payPerVisitBDT)+' per consultation'),E('p','OvaCare Care ('+priceLabel(PLANS.care.monthly)+'/month) includes one consultation every billing month.','dash-muted'),see)}
 root.append(strip);
 const tabs=E('div',null,'cycle-tabs'),panelBook=E('div',null,'cycle-panel'),panelMine=E('div',null,'cycle-panel');tabs.setAttribute('role','tablist');
 const upcoming=mine.consultations.filter(c=>c.status==='booked'),past=mine.consultations.filter(c=>c.status!=='booked');
 const show=id=>{consultTab=id;panelBook.hidden=id!=='book';panelMine.hidden=id!=='mine';for(const t of tabs.children)t.setAttribute('aria-selected',String(t.dataset.tab===id))};
 for(const [id,label] of [['book','Book'],['mine','My appointments'+(upcoming.length?' ('+upcoming.length+')':'')]]){const t=E('button',label,'cycle-tab');t.type='button';t.dataset.tab=id;t.setAttribute('role','tab');t.onclick=()=>show(id);tabs.append(t)}
 root.append(tabs,panelBook,panelMine);
 // ---- Book
 let spec='all',doctor=null,day=null,slot=null;const step=E('div',null,'consult-step');
 const slotsFor=id=>providers.slots.filter(s=>s.clinician_id===id);
 function renderBook(){
  panelBook.replaceChildren();
  const chips=add(E('div',null,'consult-chips'),...[['all','All'],...Object.entries(SPECIALTY)].map(([k,l])=>{const b=E('button',l,'med-chip consult-chip');b.type='button';b.setAttribute('aria-pressed',String(spec===k));b.onclick=()=>{spec=k;doctor=null;renderBook()};return b}));
  const list=E('div',null,'consult-doctors');
  for(const c of providers.clinicians.filter(c=>spec==='all'||c.specialty===spec)){const next=slotsFor(c.id)[0];const pick=button(doctor?.id===c.id?'Selected':'Choose a time',()=>{doctor=c;day=null;slot=null;renderBook();requestAnimationFrame(()=>step.scrollIntoView({block:'start',behavior:'smooth'}))});pick.className=doctor?.id===c.id?'button cycle-primary':'secondary';
   list.append(add(E('article',null,'card consult-doctor'+(doctor?.id===c.id?' is-selected':'')),add(E('div',null,'consult-doctor-head'),E('strong',c.display_name),c.is_demo?E('span','DEMO','consult-demo-chip'):E('span','Verified','consult-verified-chip')),E('p',SPECIALTY[c.specialty]+' · '+c.qualifications,'dash-muted'),E('p',c.is_demo?'Registration: none — fictional demo profile':'BMDC registration '+c.registration_no+' · verified','dash-muted consult-reg'),E('p','Video or audio · Bangla, English · '+(next?'Next: '+bdTime(next.starts_at):'No open times'),'dash-muted'),pick))}
  panelBook.append(chips,list,step);renderStep()
 }
 function renderStep(){
  step.replaceChildren();if(!doctor)return;
  const days=[...new Set(slotsFor(doctor.id).map(s=>bdDay(s.starts_at)))].slice(0,14);if(!day)day=days[0];
  const dayRow=add(E('div',null,'consult-days'),...days.map(d=>{const b=E('button',new Intl.DateTimeFormat(displayLocale(),{weekday:'short',day:'numeric',month:'short',timeZone:'UTC'}).format(new Date(d+'T00:00:00Z')),'consult-day');b.type='button';b.setAttribute('aria-pressed',String(d===day));b.onclick=()=>{day=d;slot=null;renderStep()};return b}));
  const times=add(E('div',null,'consult-times'),...slotsFor(doctor.id).filter(s=>bdDay(s.starts_at)===day).map(s=>{const b=E('button',new Intl.DateTimeFormat(displayLocale(),{hour:'numeric',minute:'2-digit',timeZone:'Asia/Dhaka'}).format(new Date(s.starts_at)),'consult-time');b.type='button';b.setAttribute('aria-pressed',String(slot?.id===s.id));b.onclick=()=>{slot=s;renderStep()};return b}));
  step.append(add(E('section',null,'card'),E('h2','Choose a time'),E('p','Bangladesh time · 20-minute consultation','dash-muted'),dayRow,times));
  if(!slot)return;
  const mode=select([['video','Video call'],['audio','Audio call']],'video'),concern=E('textarea');concern.maxLength=500;concern.placeholder='Optional — e.g. irregular periods for 6 months';
  const shareBox=add(E('fieldset',null,'med-context'),E('legend','Share confirmed reports with the doctor (optional)'));const shared=new Set();
  if(!reports.length)shareBox.append(E('p','No confirmed reports yet. Nothing will be shared.','dash-muted'));else for(const r of reports.slice(0,10)){const cb=input('checkbox');cb.onchange=()=>cb.checked?shared.add(r.id):shared.delete(r.id);shareBox.append(add(E('label',null,'med-check'),cb,E('span',r.title||'Medical report')))}
  const pay=E('fieldset',null,'med-context');pay.append(E('legend','Payment'));let useCredit=tier==='care'&&credit.remaining>0;
  const opt=(val,label,on)=>{const r=input('radio');r.name='consult-pay';r.checked=on;r.onchange=()=>{useCredit=val;confirm.textContent=val?'Confirm booking':'Pay '+priceLabel(fee)+' & book (simulated)'};return add(E('label',null,'med-check'),r,E('span',label))};
  const fee=billing.pricing?.consult_fee||CONSULT_POLICY.payPerVisitBDT;
  if(tier==='care'&&credit.remaining>0)pay.append(opt(true,'Use my included Care consultation (1 left this month)',true));
  pay.append(opt(false,'Pay '+priceLabel(fee)+' via bKash / Nagad / card — simulated, no money moves',!useCredit));
  const err=E('p','','supp-warning');err.hidden=true;
  const confirm=button(useCredit?'Confirm booking':'Pay '+priceLabel(fee)+' & book (simulated)',async()=>{err.hidden=true;try{const r=await api('consult',{action:'book',slot_id:slot.id,mode:mode.value,use_credit:useCredit,concern:concern.value.trim()||null,share_report_ids:[...shared]});
    try{await insert('care_tasks',{kind:'appointment',title:('Consultation · '+doctor.display_name).slice(0,140),provider_name:doctor.display_name.slice(0,140),location:'OvaCare '+(mode.value==='video'?'video':'audio')+' consultation',due_at:r.result.starts_at,remind_before_minutes:60,status:'planned',source:'user'})}catch{/* reminder is best effort */}
    consultTab='mine';notice('Consultation booked for '+bdTime(r.result.starts_at)+'.');await open('consult')}catch(e){err.textContent=e.message;err.hidden=false;if(/no longer available/.test(e.message)){providers=await api('consult',{action:'providers'});slot=null;renderStep()}}});
  confirm.className='button cycle-primary consult-confirm';
  step.append(add(E('section',null,'card consult-review'),E('h2','Review & confirm'),add(E('div',null,'consult-summary'),E('strong',doctor.display_name),E('p',bdTime(slot.starts_at)+' (Bangladesh time)','dash-muted')),field('Consultation type',mode),field('What would you like to discuss?',concern),shareBox,pay,err,confirm,E('p','By booking you agree to share the items you selected with this clinician only. For emergencies call 999 — do not wait for an appointment. Cancel or reschedule free up to 12 hours before.','dash-muted')))
 }
 // ---- My appointments
 function renderMine(){
  panelMine.replaceChildren();
  if(!mine.consultations.length){const b=button('Book a consultation',()=>show('book'));b.className='secondary';panelMine.append(card('No consultations yet',E('p','Your upcoming and past consultations will appear here.','dash-muted'),b));return}
  const row=c=>{const d=docs.get(c.clinician_id),box=add(E('article',null,'card consult-appt consult-'+c.status),add(E('div',null,'consult-doctor-head'),E('strong',d?.display_name||'Clinician'),E('span',{booked:'Upcoming',completed:'Completed',cancelled:'Cancelled',cancelled_late:'Cancelled late',no_show:'Missed'}[c.status],'consult-status')),E('p',bdTime(c.starts_at)+' · '+(c.mode==='video'?'Video':'Audio'),'consult-when'),E('p',c.payment_type==='credit'?'Included Care consultation'+(c.status==='cancelled'?' · credit returned':c.status==='cancelled_late'?' · credit used (late cancellation)':''):'Pay per visit · '+priceLabel(c.fee_bdt)+(c.payment_status==='refund_due'?' · refund due':c.payment_status==='demo_paid'?' · simulated payment':''),'dash-muted'));
   if(c.concern)box.append(E('p','Concern: '+c.concern,'dash-muted'));if(c.shared_report_ids?.length)box.append(E('p','Shared: '+c.shared_report_ids.length+' confirmed report(s)','dash-muted'));
   if(c.visit_summary)box.append(add(E('div',null,'consult-visit-summary'),E('strong','Visit summary'),E('p',c.visit_summary)));
   const notes=E('textarea');notes.value=c.private_notes||'';notes.maxLength=2000;notes.placeholder='Only you can see these notes';
   const saveNotes=button('Save notes',async()=>{checked(await db.from('consultations').update({private_notes:notes.value.trim()||null}).eq('id',c.id).eq('user_id',uid));c.private_notes=notes.value;notice('Notes saved.')});saveNotes.className='secondary';
   box.append(add(E('details',null,'consult-notes'),E('summary','My private notes'),notes,saveNotes));
   if(c.status==='booked'){const acts=E('div',null,'consult-actions'),hours=(Date.parse(c.starts_at)-Date.now())/3600000;
    const res=button('Reschedule',()=>{const others=providers.slots.filter(s=>s.clinician_id===c.clinician_id).slice(0,40);const pick=select([['','Choose a new time'],...others.map(s=>[s.id,bdTime(s.starts_at)])],'');const go=button('Move appointment',async()=>{if(!pick.value)throw Error('Choose a new time.');await api('consult',{action:'reschedule',id:c.id,slot_id:pick.value});notice('Consultation moved.');consultTab='mine';await open('consult')});go.className='button cycle-primary';acts.replaceChildren(field('New time',pick),go)});res.className='secondary';res.disabled=hours<CONSULT_POLICY.freeCancelHours;
    const can=button('Cancel',async()=>{const early=hours>=CONSULT_POLICY.freeCancelHours;if(!confirm(early?(c.payment_type==='credit'?'Cancel this consultation? Your included consultation will be returned.':'Cancel this consultation? A refund will be due.'):'Less than 12 hours to go. Cancelling now '+(c.payment_type==='credit'?'uses your included consultation.':'is not refunded.')+' Cancel anyway?'))return;await api('consult',{action:'cancel',id:c.id});notice('Consultation cancelled.');consultTab='mine';await open('consult')});can.className='link-btn link-danger';
    acts.append(res,can);if(hours<CONSULT_POLICY.freeCancelHours)acts.append(E('p','Rescheduling closes 12 hours before the start.','dash-muted'));
    if(c.is_demo){const done=button('Simulate visit completed (demo)',async()=>{await api('consult',{action:'demo_complete',id:c.id});notice('Demo visit marked completed.');consultTab='mine';await open('consult')});done.className='link-btn';acts.append(done)}
    box.append(acts)}
   if(c.status==='completed'){const fu=button('Plan a follow-up',()=>open('care'));fu.className='secondary';box.append(fu)}
   return box};
  if(upcoming.length)panelMine.append(E('h3','Upcoming','consult-section-title'),...upcoming.sort((a,b)=>a.starts_at.localeCompare(b.starts_at)).map(row));
  if(past.length)panelMine.append(E('h3','History','consult-section-title'),...past.map(row));
 }
 renderBook();renderMine();show(consultTab);return root
};


const moneyBDT=n=>'৳'+Number(n).toLocaleString('en-US');
const billingDate=v=>v?new Intl.DateTimeFormat(displayLocale(),{day:'numeric',month:'short',year:'numeric',timeZone:'Asia/Dhaka'}).format(new Date(v)):'—';
async function getBilling(){return api('billing',{action:'state'})}
function upgradePrompt(title,description){const b=button('Explore OvaCare Plus',()=>open('subscription'));b.className='secondary';return add(E('div',null,'billing-upgrade'),E('strong',title),E('p',description,'dash-muted'),b)}
function subscriptionOverview(state){
 const box=dashCard('Your membership','check');box.classList.add('billing-overview');
 if(!state){box.append(E('p','Membership unavailable. Your health records remain accessible.','dash-muted'),button('View subscription',()=>open('subscription')));return box}
 const plus=state.plan==='plus',care=state.tier==='care',s=state.subscription,u=state.usage;
 box.append(add(E('div',null,'billing-inline'),E('strong',care?'OvaCare Care':plus?'OvaCare Plus':'OvaCare Free'),E('span',plus?'Demo membership':'Current plan','billing-plan-label')),E('p',u.chat_used+' / '+u.chat_limit+' AI Guide messages used today · resets at 6 AM Bangladesh time','dash-muted'));
 box.append(E('p',plus?(s.status==='cancelled'?'Access ends ':'Access valid until ')+billingDate(s.expires_at)+' · no automatic demo charge':'More personalized meals and health insights with Plus.','dash-muted'));
 const b=button(plus?'Manage subscription':'See plans',()=>open('subscription'));b.className='secondary';box.append(b);return box
}
const subscriptionFeatures=[
 ['Cycle, symptom and mood tracking',true,true,true],['PCOS screening and evidence profile',true,true,true],['Report scanning with your own verification',true,true,true],['Actionable reference explanations and next steps',true,true,true],['Basic AI report explanation (up to 3/day)',true,true,true],['Medicine & supplement checker',true,true,true],['Safety alerts, emergency guidance and all your records',true,true,true],['Doctor finder and visit preparation',true,true,true],['AI Guide messages per day','free','plus','care'],['Detailed AI report explanation',false,true,true],['Personalized AI meal plans',false,true,true],['90-day insights and lab comparisons',false,true,true],['Downloadable progress and doctor visit summaries',false,true,true],['Doctor consultations','pay','pay','included'],['Consultation credit and appointment management (demo)',false,false,true]
];
pages.subscription=async()=>{
 const uid=user.id,state=await getBilling(),root=E('div',null,'billing-root'),tier=state.tier||(state.plan==='plus'?'plus':'free'),paidTier=tier!=='free',sub=state.subscription;
 let cycle=sub.preferred_cycle||'monthly';const price={monthly:state.pricing?.monthly??PLANS.plus.monthly,yearly:state.pricing?.yearly??PLANS.plus.yearly,care_monthly:state.pricing?.care_monthly??PLANS.care.monthly,care_yearly:state.pricing?.care_yearly??PLANS.care.yearly,consult_fee:state.pricing?.consult_fee??CONSULT_POLICY.payPerVisitBDT};
 const priceOf=(kind,c)=>kind==='free'?0:kind==='care'?price[c==='yearly'?'care_yearly':'care_monthly']:price[c];
 const chatLimit=kind=>kind==='free'?state.usage.free_chat_limit:state.usage.plus_chat_limit;
 const cards=E('div',null,'billing-plans billing-plans-3'),checkout=E('section',null,'card billing-checkout');checkout.hidden=true;
 const switcher=E('div',null,'billing-cycle-switch');switcher.setAttribute('role','group');switcher.setAttribute('aria-label','Billing cycle');
 const status=E('p','','dash-muted');status.setAttribute('role','status');
 const reload=()=>user?.id===uid?open('subscription'):undefined;
 const management=dashCard('Manage subscription','calendar');
 const NAME={free:'OvaCare Free',plus:'OvaCare Plus',care:'OvaCare Care'};
 function planCard(kind){
  const active=tier===kind,box=E('section',null,'card billing-price-card billing-'+kind+(kind==='care'?' billing-featured':''));
  if(kind==='care')box.append(E('span','Includes a doctor','billing-ribbon'));
  box.append(add(E('div',null,'billing-inline'),E('h3',NAME[kind]),E('span',tr(active?'Current plan':kind==='plus'?'Personalized care':kind==='care'?'With consultations':'Essential care'),active?'billing-plan-label':'dash-muted')),E('p',PLANS[kind].tagline,'dash-muted'),add(E('div',null,'billing-price'),E('strong',moneyBDT(priceOf(kind,cycle))),E('span',kind!=='free'&&cycle==='yearly'?'/year':'/month')));
  if(kind!=='free'&&cycle==='yearly'){const saving=priceOf(kind,'monthly')*12-priceOf(kind,'yearly');box.append(E('p',saving>0?'Save '+moneyBDT(saving)+' (about '+Math.round(saving/(priceOf(kind,'monthly')*12)*100)+'%) vs paying monthly.':'Yearly billing.','billing-saving'))}
  if(kind==='care')box.append(E('p','A single private consultation often costs '+moneyBDT(price.consult_fee)+' or more; Care includes one every billing month.','dash-muted billing-value'));
  const list=E('ul',null,'billing-feature-list');for(const text of PLANS[kind].features.map(f=>/AI Guide messages a day/.test(f)?(uiLanguage==='bn'?chatLimit(kind)+'টি এআই গাইড বার্তা/দিন':chatLimit(kind)+' AI Guide messages a day'):f))list.append(E('li',tr(text)));box.append(list);
  if(active){const b=button(kind==='free'?'Current plan':'Manage current plan',()=>management.scrollIntoView({behavior:'smooth'}));b.className='secondary';if(kind==='free'){b.onclick=null;b.disabled=true}box.append(b)}
  else if(kind==='free')box.append(E('p','Free resumes when a paid plan ends; your records stay available.','dash-muted'));
  else if(kind==='plus'&&tier==='care')box.append(E('p','Included in your Care plan.','dash-muted'));
  else if(kind==='care'&&!demoMode){const demo=E('a',tr('Try Care in the fictional demo'),'secondary');demo.href='./live.html?demo=1#subscription';demo.target='_blank';demo.rel='noopener noreferrer';box.append(E('p',tr('Proposed plan · guest demo only. Real booking and payments are not live.'),'billing-sandbox'),demo)}
  else{const label=kind==='plus'?'Upgrade to Plus':tier==='free'?'Choose Care':'Upgrade to Care';const b=button(label,async()=>{if(user?.id!==uid)return;status.textContent='Preparing your order…';try{if(kind==='care'&&!demoMode)throw Error('Care checkout is available only in the fictional guest demo.');const order=(await api('billing',{action:'checkout',cycle,plan:kind})).result;renderCheckout(order,kind);status.textContent='Review your order below.'}catch(e){status.textContent=e.message;notice(e.message,true)}});if(kind==='care')b.className='button cycle-primary';b.disabled=!state.demo_enabled;box.append(b);if(tier==='plus'&&kind==='care')box.append(E('p','Upgrading starts a new Care billing period today (sandbox: no proration).','dash-muted'));if(!state.demo_enabled)box.append(E('p','Sandbox checkout is disabled here.','dash-muted'))}
  return box
 }
 function drawPlans(){cards.replaceChildren(planCard('free'),planCard('plus'),planCard('care'));for(const b of switcher.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.cycle===cycle))}
 function renderCheckout(order,kind){
  checkout.hidden=false;checkout.replaceChildren(E('h2',tr('Review demo order')),E('p','Demo payment · no real transaction','billing-sandbox'),add(E('div',null,'billing-inline'),E('strong',NAME[kind]+' · '+order.billing_cycle),E('strong',moneyBDT(order.amount_bdt))),E('p','Order total: '+moneyBDT(order.amount_bdt)+' · actual charge ৳0 · no hidden charges'+(kind==='care'?' · 1 consultation included each billing month':''),'dash-muted'));
  const method=select([['bkash','bKash (demo)'],['nagad','Nagad (demo)'],['card','Debit / credit card (demo)']],'bkash');const methods=E('div',null,'billing-methods');for(const [value,label] of [['bkash','bKash'],['nagad','Nagad'],['card','Card']]){const b=button(label,()=>{method.value=value;for(const x of methods.querySelectorAll('button'))x.setAttribute('aria-pressed',String(x.dataset.method===value))});b.className='secondary';b.dataset.method=value;b.setAttribute('aria-pressed',String(value==='bkash'));methods.append(b)}
  const pay=button('Simulate payment',async()=>{if(user?.id!==uid)return;try{const r=await api('billing',{action:'simulate',order_id:order.id,method:method.value});const got=r.result.tier||(r.result.plan==='plus'?'plus':'free');if(r.result.plan!=='plus'||(kind==='care'&&got!=='care'))throw Error('Activation not confirmed.');
    const next=[button('View active subscription',reload)];if(kind==='care'){const bk=button('Book my included consultation',()=>open('consult'));bk.className='button cycle-primary';next.unshift(bk)}else next.push(button('Explore premium care plan',()=>open('plan')));
    checkout.replaceChildren(E('h2',tr('Demo payment successful')),E('p',kind==='care'?'OvaCare Care is active. No funds transferred.':tr('OvaCare Plus is active. No funds transferred.'),'billing-sandbox'),E('p','Valid until '+billingDate(r.result.subscription.expires_at)),...next);status.textContent=NAME[kind]+' is active.';notice('Demo subscription activated.');for(const b of cards.querySelectorAll('button'))b.disabled=true}catch(e){status.textContent=e.message;notice(e.message,true)}});
  const close=button('Close order',()=>{checkout.hidden=true;checkout.replaceChildren();status.textContent='Order closed. No payment made.'});close.className='secondary';
  method.onchange=()=>{for(const x of methods.querySelectorAll('button'))x.setAttribute('aria-pressed',String(x.dataset.method===method.value))};checkout.append(E('p',tr('Simulated payment'),'billing-sandbox'),methods,field('Demo payment method',method),E('p','No actual card number, phone number, PIN or OTP is required.','dash-muted'),pay,close);checkout.scrollIntoView({behavior:'smooth',block:'start'})
 }
 for(const [id,label] of [['monthly',tr('Monthly')],['yearly',tr('Yearly')]]){const b=button(label,()=>{cycle=id;drawPlans();checkout.hidden=true;checkout.replaceChildren();status.textContent=''});b.className='secondary';b.dataset.cycle=id;switcher.append(b)}
 const cons=state.consultation||{};
 management.append(E('p',paidTier?(sub.status==='cancelled'?'Cancelled · access continues until expiry':'Active · no automatic demo renewal'):'You are on the Free plan.','dash-muted'),add(E('div',null,'billing-management-grid'),...[[NAME[tier],'Current plan'],[billingDate(sub.activated_at),'Activation date'],[billingDate(sub.expires_at),paidTier?'Access until':'Last paid access expiry'],[sub.payment_mode==='demo'?'Sandbox simulation':'None','Payment mode'],...(tier==='care'?[[cons.remaining+' of '+cons.included,'Consultations left this month'],[cons.renews_at?billingDate(cons.renews_at):'At plan end','Next consultation renews']]:[])].map(([v,l])=>add(E('div'),E('small',l),E('strong',v)))));
 if(tier==='care'){const bk=button('Book a consultation',()=>open('consult'));bk.className='secondary';management.append(bk)}
 const pref=select([['monthly',tr('Monthly')],['yearly',tr('Yearly')]],sub.preferred_cycle||'monthly');management.append(field('Preferred billing cycle for future orders',pref),button('Save billing preference',async()=>{await api('billing',{action:'preference',cycle:pref.value});notice('Billing preference saved.');await reload()}));
 if(paidTier&&sub.status!=='cancelled'){const cancel=button('Cancel subscription',async()=>{if(!confirm('Cancel '+NAME[tier]+'? Access continues until expiry. Booked consultations stay booked. Your health records will not be deleted.'))return;await api('billing',{action:'cancel'});notice('Cancelled. Access continues until expiry.');await reload()});cancel.className='secondary';management.append(cancel)}
 management.append(E('p','No automatic demo renewal. Free resumes at expiry. Downgrading from Care to Plus takes effect at renewal. Included consultations do not roll over. All personal records remain accessible.','dash-muted'));
 const historyCard=dashCard('Billing history','report',E('p','Simulated orders only. No money has been charged.','dash-muted'));
 if(!state.history?.length)historyCard.append(E('p','No completed orders yet.','dash-muted'));
 else for(const o of state.history)historyCard.append(add(E('div',null,'billing-history-row'),add(E('div'),E('strong',o.plan==='consult'?'Consultation':(o.plan==='care'?'Care ':'Plus ')+o.billing_cycle),E('small',billingDate(o.paid_at)+' · '+({bkash:'bKash',nagad:'Nagad',card:'Card'}[o.payment_method]||o.payment_method))),add(E('div'),E('strong',moneyBDT(o.amount_bdt)),E('small','Simulated · paid'))));
 const table=E('table',null,'billing-comparison'),headerRow=E('tr');for(const h of ['Feature','Free','Plus','Care']){const th=E('th',tr(h));th.scope='col';headerRow.append(th)}table.append(add(E('thead'),headerRow));const body=E('tbody');
 for(const [label,...vals] of subscriptionFeatures){const row=E('tr'),th=E('th',label);th.scope='row';row.append(th);for(const v of vals){const td=E('td',['free','plus','care'].includes(v)?String(chatLimit(v)):v==='pay'?moneyBDT(price.consult_fee):v==='included'?'1/mo':v?'✓':'—');if(v===true||v===false)td.setAttribute('aria-label',v?'Included':'Not included');if(v==='pay')td.setAttribute('aria-label',moneyBDT(price.consult_fee)+' per visit');if(v==='included')td.setAttribute('aria-label','One per month included');td.className='billing-cell';row.append(td)}body.append(row)}table.append(body);
 const faq=dashCard('Frequently asked questions','chat');for(const [q,a] of [['Will I be charged?','No. Payments are simulated. Real payments are not connected.'],['What does the Care consultation include?','One video or audio consultation (about 20 minutes) with an OvaCare partner clinician each billing month, booked in the app. Unused consultations do not roll over. Cancel at least 12 hours before to keep it.'],['Can I cancel?','Yes. Paid access continues until the end of your term. Free then resumes.'],['Do I lose my health records?','No. Personal records, essential safety guidance and record export are always available on every plan.'],['Does OvaCare replace my doctor?','No. It provides educational guidance and descriptive insights, not diagnosis or treatment. Consultations are with clinicians, not the AI.'],['Are there extra charges?','The displayed price is the total. No actual payment credentials are requested in the sandbox.']])faq.append(add(E('details',null,'billing-faq'),E('summary',q),E('p',a)));
 const partners=dashCard('For clinics, diagnostic centres and campuses','report',E('p','Proposed partnership programmes — not yet active. Shown to explain how OvaCare can be offered through organisations.','billing-sandbox'));
 for(const [t,d] of [['Diagnostic centres','Patients receive results in OvaCare with verification, plain-language explanation, trends and repeat-test reminders.'],['Clinics','Consented, read-only visit summaries with cycle statistics, confirmed labs, trends and the patient\'s questions.'],['Universities and employers','Sponsored Plus or Care seats with anonymised, aggregate engagement statistics only.'],['NGOs','Sponsored access for low-income users and a Bangla community-health-worker mode.']])partners.append(add(E('div',null,'billing-partner'),E('strong',t),E('p',d,'dash-muted')));
 root.append(add(E('header',null,'report-heading'),add(E('div'),E('p',tr('MEMBERSHIP'),'dash-eyebrow'),E('h2',tr('Care that grows with you')),E('p','Essential health tools are free. Choose more personalized support — or a monthly doctor consultation — when you need it.','dash-muted'))),E('p','Proposed pricing · simulated payments only','billing-sandbox'),switcher,cards,status,checkout,dashCard('Compare plans','check',add(E('div',null,'billing-table-scroll'),table)),management,historyCard,faq,partners);drawPlans();return root
};
function summaryText(d){const lines=['OvaCare AI — Personal health progress summary',d.from+' to '+d.to,'Self-reported records and confirmed transcriptions; not a diagnosis.','','Recorded days: '+d.logged_days,'Recorded period starts: '+d.period_starts,'Completed care tasks: '+d.completed_tasks,'Medication check-ins: '+d.medication.taken+' taken; '+d.medication.skipped+' skipped (self-reported)','Mood: '+(Object.entries(d.mood).map(([k,v])=>k+': '+v).join(', ')||'Not recorded'),'Wellness averages:'];for(const [k,v] of Object.entries(d.wellness))lines.push(k+': '+(v.average??'Not recorded')+' ('+v.days+' recorded days)');lines.push('','Repeated confirmed lab results (same unit):');for(const r of d.comparisons)lines.push(r.test+': '+r.first+' '+r.unit+' ('+r.first_date+') → '+r.last+' '+r.unit+' ('+r.last_date+')');if(!d.comparisons.length)lines.push('No repeated dated results.');lines.push('',d.limitations);return lines.join('\n')}
function premiumProgressCard(){
 const box=dashCard('Personal health progress report','chart',E('p',demoMode?'Full guest preview · calculated in this browser from fictional records. Paid access applies to private accounts.':'Server-generated insights and repeated lab comparisons from your saved records.','dash-muted')),range=select([['30','30 days'],['90','90 days']],'90'),out=E('div',null,'billing-progress-results');let saved=null;
 const download=button('Download health summary',()=>{if(!saved)return;const url=globalThis.URL.createObjectURL(new Blob([summaryText(saved)],{type:'text/plain;charset=utf-8'}));const a=E('a');a.href=url;a.download='OvaCare-health-summary-'+saved.to+'.txt';a.click();setTimeout(()=>globalThis.URL.revokeObjectURL(url),1000)});download.hidden=true;
 if(demoMode)box.classList.add('demo-progress-card');
 range.onchange=()=>{saved=null;download.hidden=true;out.replaceChildren()};
 box.append(field('Summary period',range),button('Generate progress report',async()=>{out.replaceChildren(E('p','Generating your summary…','dash-muted'));download.hidden=true;saved=null;try{saved=await api('health-summary',{days:Number(range.value)});out.replaceChildren(E('p',saved.logged_days+' recorded days · '+saved.completed_tasks+' completed tasks','analytics-lead'),E('p',saved.period_starts+' period starts · '+saved.medication.taken+' taken check-ins · '+saved.medication.skipped+' skipped check-ins','dash-muted'));if(demoMode)out.append(E('p','Recorded mood: '+(Object.entries(saved.mood).map(([k,v])=>k+' '+v+' days').join(' · ')||'Not recorded'),'dash-muted'));for(const [k,v] of Object.entries(saved.wellness))out.append(E('p',k+': '+(v.average??'Not recorded')+' ('+v.days+' recorded days)','dash-muted'));out.append(E('h3','Historical lab comparison'));if(!saved.comparisons.length)out.append(E('p','No repeated dated measurements with matching units.','dash-muted'));for(const r of saved.comparisons)out.append(add(E('div',null,'analytics-history-row'),E('strong',r.test),E('span',r.first+' '+r.unit+' → '+r.last+' '+r.unit),E('small',r.first_date+' – '+r.last_date+(demoMode&&Number.isFinite(r.change)?' · change '+(r.change>0?'+':'')+r.change+' '+r.unit:''))));out.append(E('p',saved.limitations,'dash-muted'));download.hidden=false}catch(e){out.replaceChildren(E('p',e.message,'dash-muted'))}}),out,download);return box
}


/* Visit summary: opt-in, compact and printable; raw labels/values remain as recorded. */
const visitQuestions=[
 ['What might explain my recorded symptoms and cycle pattern?','আমার উপসর্গ ও মাসিকের ধরন কী কারণে হতে পারে?'],
 ['Which findings or test results need further evaluation?','কোন উপসর্গ বা পরীক্ষার ফল আরও মূল্যায়ন করা দরকার?'],
 ['Should any existing medicines or supplements be reviewed?','বর্তমান ওষুধ বা সাপ্লিমেন্ট নিয়ে কি পর্যালোচনা দরকার?'],
 ['What changes or warning signs should I watch for?','কোন পরিবর্তন বা সতর্কতার লক্ষণ খেয়াল করব?'],
 ['When should I return for follow-up?','কখন আবার ফলো-আপে আসব?']
];
function visitSummaryButton(){const b=button('Doctor Visit Summary',()=>open('visit'));b.className='secondary visit-shortcut';return b}
function visitSheet(d){
 const t=(en,bn)=>d.language==='bn'?bn:d.language==='both'?en+' / '+bn:en;
 const unknown=t('Not recorded','নথিভুক্ত নেই');
 const sheet=E('article',null,'visit-sheet');sheet.id='visit-print-sheet';
 const heading=add(E('header'),E('p','OVACARE AI'),E('h2',t('Doctor Visit Summary','চিকিৎসকের জন্য স্বাস্থ্যসারাংশ')),E('small',t('Prepared','তৈরি')+': '+d.to+' · '+t('Patient-prepared, not a diagnosis','রোগীর প্রস্তুতকৃত তথ্য, রোগনির্ণয় নয়')));
 sheet.append(heading);
 if(d.fictional)sheet.append(E('p',t('FICTIONAL DEMONSTRATION — Sara · not a real patient record','কাল্পনিক ডেমো — সারা · বাস্তব রোগীর নথি নয়'),'dash-muted'));
 const part=(en,bn,...children)=>add(E('section',null,'visit-sheet-section'),E('h3',t(en,bn)),...children);
 if(d.selected.includes('cycles')){
  const periods=d.periods.map(p=>p.start+' – '+(p.end||unknown)).join('  |  ')||unknown;
  const intervals=d.intervals.length?d.intervals.join(', ')+' '+t('days','দিন'):unknown;
  sheet.append(part('Cycle history','মাসিকের ইতিহাস',E('p',t('Recent recorded periods','সাম্প্রতিক নথিভুক্ত মাসিক')+': '+periods),E('p',t('Last three recorded start-to-start intervals','শেষ তিনটি নথিভুক্ত চক্রের ব্যবধান')+': '+intervals)));
 }
 if(d.selected.includes('symptoms'))sheet.append(part('Symptoms','উপসর্গ',E('small',d.from+' – '+d.to+' · '+t('Days logged','লগ করা দিন')+': '+(d.loggedDays??0)),E('p',d.symptoms.length?d.symptoms.map(r=>r.name+' ('+r.count+' '+t('days','দিন')+')').join(' · '):unknown),d.omitted.symptoms?E('small',t('Additional symptoms not shown','আরও উপসর্গ এখানে দেখানো হয়নি')+': '+d.omitted.symptoms):null));
 if(d.selected.includes('labs')){
  const table=E('table',null,'visit-lab-table'),row=E('tr');
  for(const h of [t('Test','পরীক্ষা'),t('Result','ফল'),t('Printed range','ল্যাবের সীমা'),t('Date','তারিখ')])row.append(E('th',h));table.append(add(E('thead'),row));const body=E('tbody');
  for(const r of d.labs){const tr=E('tr');for(const v of [r.name,[r.value,r.unit].filter(Boolean).join(' '),r.range||unknown,r.date||unknown])tr.append(E('td',v));body.append(tr)}table.append(body);
  sheet.append(part('Latest confirmed lab transcriptions','সর্বশেষ নিশ্চিত করা ল্যাবের তথ্য',d.labs.length?table:E('p',unknown),E('small',t('User-confirmed transcription, not clinician verification. Bring original reports.','ব্যবহারকারীর নিশ্চিত করা অনুলিপি, চিকিৎসকের যাচাই নয়। মূল রিপোর্ট সঙ্গে আনুন।')),d.omitted.labs?E('small',t('Additional results not shown','আরও ফল এখানে দেখানো হয়নি')+': '+d.omitted.labs):null));
 }
 if(d.selected.includes('medications'))sheet.append(part('Current medication reminder names','বর্তমান ওষুধের রিমাইন্ডারে থাকা নাম',E('p',d.medications.join(' · ')||unknown),E('small',t('Self-entered list; confirm actual medicines with clinician.','নিজের লেখা তালিকা; চিকিৎসকের কাছে প্রকৃত ওষুধের তালিকা নিশ্চিত করুন।')),d.omitted.medications?E('small',t('Additional names not shown','আরও নাম এখানে দেখানো হয়নি')+': '+d.omitted.medications):null));
 if(d.selected.includes('evidence')&&d.evidence){
  const ev=d.evidence,L=o=>d.language==='bn'?o.bn:d.language==='both'?o.en+' / '+o.bn:o.en,box=E('div');
  const c=ev.cycle;box.append(E('p',t('Cycle statistics','চক্রের পরিসংখ্যান')+': '+(c.n?t('median','মধ্যমা')+' '+c.median+' '+t('days','দিন')+' · '+t('variation','পার্থক্য')+' '+(c.variation??'—')+' · '+t('recent lengths','সাম্প্রতিক দৈর্ঘ্য')+' '+c.intervals.join(', ')+(c.cycles_per_year!=null?' · ≈'+c.cycles_per_year+' '+t('periods/year','মাসিক/বছর'):''):unknown)));
  if(ev.items.length){const ul=E('ul',null,'visit-evidence-list');for(const it of ev.items.slice(0,5))ul.append(add(E('li',null,'visit-ev-'+it.level),E('strong',L(it.title)),E('span',' — '+t('Rule','নিয়ম')+': '+it.why+(it.sources.length?' · '+it.sources.map(x=>x.split('.')[0]).join('; '):''))));box.append(ul)}
  else box.append(E('p',t('No guideline-based observations from the recorded data.','নথিভুক্ত তথ্যে নির্দেশিকা-ভিত্তিক কোনো পর্যবেক্ষণ নেই।')));
  if(ev.trends.length){const tb=E('table',null,'visit-lab-table'),hr=E('tr');for(const h of [t('Test','পরীক্ষা'),t('Earlier','আগের'),t('Latest','সর্বশেষ'),t('Change','পরিবর্তন')])hr.append(E('th',h));tb.append(add(E('thead'),hr));const tbd=E('tbody');for(const r of ev.trends){const row=E('tr');for(const v of [r.test,r.from+' '+r.unit+' ('+(r.from_date||'?')+')',r.to+' '+r.unit+' ('+(r.to_date||'?')+')',(r.direction==='up'?'↑':r.direction==='down'?'↓':'=')+(r.crossed?' '+t('crossed printed range','ল্যাবের সীমা অতিক্রম'):'')])row.append(E('td',v));tbd.append(row)}tb.append(tbd);box.append(E('p',t('Confirmed lab trends','নিশ্চিত ল্যাব ফলের প্রবণতা'),'visit-subhead'),tb)}
  if(ev.missing.length)box.append(E('p',t('Not yet on record','এখনো রেকর্ডে নেই'),'visit-subhead'),add(E('ul',null,'visit-evidence-list'),...ev.missing.slice(0,4).map(m=>E('li',L(m)))));
  box.append(E('small',L(ev.disclaimer)+' · '+ev.version));
  sheet.append(part('Guideline-based observations (PCOS · PMOS)','নির্দেশিকা-ভিত্তিক পর্যবেক্ষণ (PCOS · PMOS)',box));
 }
 const questions=E('ol',null,'visit-questions');for(const q of d.questions){const item=E('li');if(d.language==='both')item.append(add(E('div',null,'visit-bilingual'),E('span',q[0]),E('span',q[1])));else item.textContent=q[d.language==='bn'?1:0];questions.append(item)}sheet.append(part(d.evidence?'Questions for your clinician (personalised first)':'Five questions for your clinician',d.evidence?'চিকিৎসকের কাছে প্রশ্ন (আপনার তথ্য অনুযায়ী আগে)':'চিকিৎসকের কাছে পাঁচটি প্রশ্ন',questions));
 sheet.append(E('footer',t('Missing data is unknown, not normal. Recorded labels and units are preserved. Review before sharing.','অনুপস্থিত তথ্য অজানা, স্বাভাবিক ধরে নেওয়া হয়নি। মূল নাম ও একক রাখা হয়েছে। শেয়ার করার আগে পর্যালোচনা করুন।')+(demoMode?' · FICTIONAL DEMO DATA':'')));
 return sheet
}
/* QR for the expiring share link (vendored MIT qrcode-generator; works offline and in the Android app). */
async function shareQr(url){
 const box=E('figure',null,'visit-share-qr');
 try{const m=await import('./vendor/qrcode.min.mjs');const q=(m.default||m.qrcode)(0,'M');q.addData(url);q.make();
  const wrap=E('div',null,'visit-qr-svg');wrap.innerHTML=q.createSvgTag({cellSize:5,margin:2,scalable:true});const svg=wrap.querySelector('svg');if(svg){svg.setAttribute('role','img');svg.setAttribute('aria-label','QR code for the private visit summary link')}
  box.append(wrap,E('figcaption',tr('Let your clinician scan this code. It opens the same private link and stops working when the link expires or you revoke it.')))
 }catch{box.append(E('figcaption',tr('QR code unavailable. Share the link instead.')))}
 return box
}
async function printVisit(sheet){if(!sheet?.isConnected)throw Error('Prepare your summary first.');if(nativeMode){if(!confirm(tr('Share this reviewed PDF? The selected app may retain a copy.')))return;await nativeBridge.shareVisitPdf(sheet);return}document.body.classList.add('visit-printing');try{window.print()}finally{document.body.classList.remove('visit-printing')}}
pages.visit=async()=>{
 const uid=user.id,root=E('div',null,'visit-root'),billing=await getBilling().catch(()=>null),output=E('div',null,'visit-output'),feedback=E('p','','dash-muted'),shareState=E('p','','dash-muted');
 feedback.setAttribute('role','status');root.append(add(E('header',null,'report-heading'),add(E('div'),E('p',tr('VISIT PREPARATION'),'dash-eyebrow'),E('h2',tr('Doctor Visit Summary')),E('p',tr('Bring the important details to your next consultation.'),'dash-muted'))));
 const revoke=button('Revoke existing share link',async()=>{await api('visit-summary',{action:'revoke'});shareState.textContent='Previous link revoked.';const oldLink=output.querySelector('.visit-share-url');if(oldLink){oldLink.value='';oldLink.hidden=true}const copyButton=output.querySelector('.visit-copy-button');if(copyButton)copyButton.hidden=true;output.querySelector('.visit-share-qr')?.remove();notice('Share link revoked.')});revoke.className='secondary';
 if(!demoMode){try{const st=await api('visit-summary',{action:'status'});shareState.textContent=st.expires_at?'A link is active until '+new Date(st.expires_at).toLocaleString()+'.':'No active visit-summary link.'}catch{shareState.textContent='Link status unavailable.'}root.append(add(E('div',null,'card visit-share-control'),shareState,revoke))}
 if(!walkthroughMode&&billing?.plan!=='plus'){root.append(upgradePrompt('A consultation-ready summary with Plus','Combine selected records into a printable doctor visit summary. Your own records, essential care and the basic visit note remain free.'),button('Open free visit preparation',()=>open('doctors')));return root}
 const checks=new Map(),options=[['cycles','Last four recorded period dates and up to three cycle lengths'],['symptoms','Logged symptoms'],['labs','Latest user-confirmed lab values, dates and printed ranges'],['medications','Active medication reminder names'],['evidence','Guideline-based observations, lab trends and missing tests (PCOS · PMOS evidence profile)']];
 const includeNotes=input('checkbox'),patientNotes=E('textarea');patientNotes.maxLength=1800;patientNotes.rows=3;
 const notesField=field('Your optional notes',patientNotes);notesField.hidden=true;
 const prefs=card('Choose what to include',E('p','Nothing is selected by default. Selected information is used only to prepare this summary. No AI provider is contacted.','dash-muted'));
 for(const [k,label] of options){const c=input('checkbox');c.setAttribute('aria-label',label);checks.set(k,c);prefs.append(add(E('label',null,'doctor-check'),c,E('span',label)))}
 const days=select([['30',tr('Last 30 days')],['90',tr('Last 90 days')]],'30'),lang=select([['en','English'],['bn','বাংলা'],['both','English + বাংলা']],uiLanguage),consent=input('checkbox');
 const print=button(nativeMode?'Share PDF':'Print / Save as PDF',()=>printVisit(output.querySelector('.visit-sheet'))),share=button('Create 24-hour share link',async()=>{
  if(!prepared||user?.id!==uid)return;
  const reviewed=prepared,shareRevision=revision;
  if(!confirm(tr('Anyone with this link can view the selected health information until it expires or you revoke it. Create the link? This replaces any previous link.')))return;
  try{const r=await api('visit-summary',{...reviewed.request,action:'share',hash:reviewed.hash,confirm_share:true});if(user?.id!==uid||shareRevision!==revision||!output.isConnected){if(user?.id===uid)await api('visit-summary',{action:'revoke'});return}const u=new globalThis.URL(nativeMode?mobileWebURL:location.origin+location.pathname);u.hash='visit-share='+r.token;const link=output.querySelector('.visit-share-url');if(!link)throw Error('Generate and review the summary again.');link.value=u.href;link.hidden=false;copy.hidden=false;output.querySelector('.visit-share-qr')?.remove();link.after(await shareQr(u.href));shareState.textContent=tr('Link active until')+' '+new Date(r.expires_at).toLocaleString(displayLocale())+'.';feedback.textContent=tr('Share only with your clinician. The preview deployment may require access permission.')}catch(e){feedback.textContent=e.message;notice(e.message,true)}
 });
 print.className='secondary';share.className='secondary';
 const copy=button(nativeMode?'Share link':'Copy share link',async()=>{const link=output.querySelector('.visit-share-url');if(!link?.value)throw Error('Create a link first.');if(nativeMode){await nativeBridge.share({title:'OvaCare private visit summary',url:link.value});return}if(navigator.clipboard)await navigator.clipboard.writeText(link.value);else{link.focus();link.select();throw Error('Copy the selected link manually.')}notice('Link copied. Share it privately.')});copy.className='secondary visit-copy-button';copy.hidden=true;
 let prepared=null,revision=0;
 function reset(){revision++;prepared=null;output.replaceChildren();feedback.textContent=tr('Select records and generate your summary.')}for(const c of checks.values())c.onchange=reset;days.onchange=lang.onchange=consent.onchange=reset;
 includeNotes.onchange=()=>{notesField.hidden=!includeNotes.checked;reset()};patientNotes.oninput=reset;
 const generate=button('Generate visit summary',async()=>{
  if(user?.id!==uid)return;
  const include=Object.fromEntries([...checks].map(([k,v])=>[k,v.checked]));if(!consent.checked||!Object.values(include).some(Boolean))throw Error('Select at least one category and confirm consent.');
  feedback.textContent=tr('Preparing your selected records…');output.replaceChildren();prepared=null;
  const generation=++revision,request={action:'preview',include,days:Number(days.value),language:lang.value,consent:true};
  try{const r=await api('visit-summary',request);if(user?.id!==uid||generation!==revision)return;prepared={request,hash:r.hash};const link=input('text');link.className='visit-share-url';link.readOnly=true;link.hidden=true;copy.hidden=true;const sheet=visitSheet(r.summary);
   if(includeNotes.checked&&patientNotes.value.trim()){
    const notesTitle=r.summary.language==='both'?'Patient notes / রোগীর নোট':r.summary.language==='bn'?'রোগীর নোট':'Patient notes';
    const notes=add(E('section',null,'visit-section'),E('h3',notesTitle),E('p',patientNotes.value.trim()));
    notes.querySelector('p').style.whiteSpace='pre-wrap';sheet.querySelector('footer').before(notes);
   }
   output.append(sheet,add(E('div',null,'visit-export-actions'),print,demoMode?null:share),link,demoMode?E('p',nativeMode?'Guest demo supports local summary sharing. Private expiring links require a signed-in Plus account.':'Guest demo supports local PDF preview. Private expiring links require a signed-in Plus account.','dash-muted'):copy);feedback.textContent=tr(nativeMode?'Review the summary before sharing. The PDF is generated on this device.':'Review before exporting. In the print dialog, choose Save as PDF.')}catch(e){feedback.textContent=e.message;notice(e.message,true)}
 });
 prefs.append(field('Symptom history period',days),field('Language',lang),
  add(E('label',null,'doctor-check'),includeNotes,E('span',tr('Include my notes in the local PDF'))),
  notesField,E('p',tr('Notes are included in the local PDF only.'),'dash-muted'),
  add(E('label',null,'doctor-check'),consent,E('span',tr('I consent to include only the categories selected above in this summary.'))),generate,feedback);
 if(walkthroughMode){const sample=button('Generate Sara’s fictional visit summary',()=>{for(const c of checks.values())c.checked=true;days.value='90';lang.value='en';consent.checked=true;reset();generate.click()});root.append(card('Full walkthrough preview',E('p','Preview the Plus visit-summary feature using fictional records only. No payment or sharing link is created. The PDF includes a fictional-data label.','dash-muted'),sample))}
 root.append(prefs,output);return root
};
async function renderSharedVisit(){
 document.body.classList.add('visit-shared-view');nav.hidden=true;$('.live-topbar')?.remove();$('.app-sidebar')?.remove();host.replaceChildren(card('Shared visit summary',E('p','Opening the shared summary…','dash-muted')));
 const token=new URLSearchParams(location.hash.slice(1)).get('visit-share');
 try{
  if(!token||!/^[a-f0-9]{64}$/.test(token))throw Error('This link is invalid, expired or revoked.');
  const res=await fetch(URL+'/functions/v1/api/visit-summary',{method:'POST',headers:{'Content-Type':'application/json',apikey:KEY},body:JSON.stringify({action:'read',token}),cache:'no-store',referrerPolicy:'no-referrer'});
  const r=await res.json();if(!res.ok||!r.summary)throw Error('This link is invalid, expired or revoked.');
  const sheet=visitSheet(r.summary),left=()=>{const m=Math.max(0,Math.round((Date.parse(r.expires_at)-Date.now())/60000));return m>=60?Math.floor(m/60)+' h '+(m%60)+' min':m+' min'};
  const timer=E('strong',left());const tick=setInterval(()=>{if(!timer.isConnected)return clearInterval(tick);timer.textContent=left()},30000);
  const guide=add(E('details',null,'clinician-guide'),E('summary','How to read this summary'),add(E('ul'),E('li','Prepared and reviewed by the patient in OvaCare AI. It is not a diagnosis and was not reviewed by a clinician.'),E('li','Lab values are the patient’s confirmed transcriptions of their reports, with the printed reference ranges. Please check the original reports.'),E('li','“Guideline-based observations” are computed by deterministic rules (2023 International PCOS Guideline, FIGO 2018, ADA 2026) from the patient’s own logs. Each shows the rule that produced it.'),E('li','Missing data means unknown, not normal.')));
  const bar=add(E('header',null,'clinician-bar'),add(E('div'),E('p','FOR THE CLINICIAN · OVACARE AI','dash-eyebrow'),E('h2','Patient-shared visit summary')),add(E('div',null,'clinician-meta'),E('span','Read-only · expires in '),timer,button('Print / Save as PDF',()=>printVisit(sheet))));
  host.replaceChildren(bar,guide,sheet);
  setTimeout(()=>{host.replaceChildren(card('Link expired',E('p','Ask the patient to create a new share link.')))},Math.max(0,Date.parse(r.expires_at)-Date.now()));
 }catch(e){host.replaceChildren(card('Summary unavailable',E('p',e.message||'The link could not be opened.')))}
}

pages.timeline=async()=>{const [rows,reports]=await Promise.all([own('observations','collection_date'),own('reports')]);const verified=new Map(reports.filter(r=>r.status==='verified').map(r=>[r.id,r.current_version_id]));const current=rows.filter(r=>verified.get(r.report_id)===r.report_version_id);return add(E('div',null,'live-grid'),trendChart(current),card('Verified report history',E('p','Only confirmed results from current verified reports are shown.','sub'),list(current,r=>add(E('div',null,'live-record'),E('strong',r.test_name),E('p',[r.collection_date,r.value_text,r.unit,r.ref_text,r.range_status].filter(Boolean).join(' · '))))))};
// The language control is available even when authentication or internet access is unavailable.
if(!sharedVisitMode){
 const top=document.querySelector('.live-topbar');
 const control=E('button',null,'secondary ui-language-toggle');control.type='button';
 function localizeShell(){
  document.documentElement.lang=uiLanguage;
  control.textContent=uiLanguage==='bn'?'English':'বাংলা';
  control.setAttribute('aria-label',uiLanguage==='bn'?'Switch interface to English':'ইন্টারফেস বাংলায় পরিবর্তন করুন');
  for(const [selector,label] of [['.brand-tag','Women’s health companion'],['.sidebar-foot','Care at every stage.'],['.skip-link','Skip to content']]){
   const el=document.querySelector(selector);if(el)el.textContent=tr(label);
  }
  const demoLabel=top?.querySelector('.live-qa-label');if(demoLabel){demoLabel.hidden=!demoMode;demoLabel.textContent=demoMode?tr('Demo · fictional data'):''}
  nav.setAttribute('aria-label',tr('Main navigation'));
  helpLaunch.querySelector('.help-launch-text').textContent=tr('Help');helpLaunch.setAttribute('aria-label',tr('Help & user guide'));
 }
 control.onclick=()=>{
  if(tourIsOpen())closeTour('skipped');
  const warning=uiLanguage==='bn'?'ভাষা পরিবর্তনে বর্তমান পৃষ্ঠা আবার দেখানো হবে। সেভ না করা ইনপুট হারাতে পারে। চালিয়ে যাবেন?':'Changing language refreshes the current screen. Unsaved edits may be lost. Continue?';
  if(!confirm(warning))return;
  const next=uiLanguage==='bn'?'en':'bn';
  try{localStorage.setItem('ovacare-ui-language',next)}catch{notice('Language preference could not be saved.',true);return}
  uiLanguage=next;localizeShell();if(user)void open(section);else if(recoveryMode)recoveryScreen();else login();
 };
 const helpLaunch=E('button',null,'secondary help-launch');helpLaunch.type='button';helpLaunch.append(helpIcon('help','help-launch-icon'),E('span','Help','help-launch-text'));
 helpLaunch.onclick=()=>{if(user&&!recoveryMode)void open('help');else openHelpDialog(helpOptions(false))};
 top?.append(helpLaunch,control);localizeShell();
}
if(nativeMode){
 if(!demoMode)void nativeBridge.onResume(()=>void syncNativeReminders().catch(()=>{}));
 document.body.classList.add('native-app');
 // Open public directory and source links using the native browser rather than replacing the app.
 document.addEventListener('click',event=>{const a=event.target.closest?.('a[href]');if(!a||a.target!=='_blank')return;let u;try{u=new globalThis.URL(a.href)}catch{return}if(u.protocol!=='https:'||u.origin===location.origin)return;event.preventDefault();void nativeBridge.openBrowser(u.href).catch(()=>notice('Could not open the external page.',true))});
 if(nativeBridge.platform()==='android')void nativeBridge.onBack(async()=>{
  const dialog=document.querySelector('dialog[open]');if(dialog){dialog.close();return}
  const menu=document.querySelector('.live-nav-mobile-more.is-open');if(menu){menu.classList.remove('is-open');menu.querySelector('.live-more-btn')?.setAttribute('aria-expanded','false');return}
  if(!user||recoveryMode){if(confirm(tr('Close OvaCare?')))await nativeBridge.exit();return}
  if(section==='reports'&&host.querySelector('.report-back')){nativeReturning=true;try{await open('reports')}finally{nativeReturning=false}return}
  const prev=nativeHistory.pop()||(section==='home'?null:'home');if(!prev){if(confirm(tr('Close OvaCare?')))await nativeBridge.exit();return}
  nativeReturning=true;try{await open(prev)}finally{nativeReturning=false}
 }).catch(()=>{});
}
if(sdkFailed){
 nav.hidden=true;
 host.replaceChildren(card('Connection unavailable',E('p','The sign-in service could not load. Your saved health records remain unchanged. Try again when connected, or explore the fictional guest demo.','dash-muted'),button('Retry connection',()=>location.reload()),button('Try Demo — no account needed',()=>{const u=new globalThis.URL(location.href);u.searchParams.set('demo','1');u.hash='home';location.assign(u.href)})));
}else if(sharedVisitMode){await renderSharedVisit()}else if(demoMode){
 user=demoWorkspace.user;document.body.classList.add('guest-demo');
 const top=$('.live-topbar');if(top){const label=top.querySelector('.live-qa-label');if(label)label.textContent=tr('Demo · fictional data');const exit=button('Exit',demoWorkspace.leave);exit.className='secondary guest-demo-exit';top.append(exit)}
 const brand=$('.brand');if(brand){const u=new globalThis.URL(location.href);u.hash='home';brand.href=u.href}
 window.addEventListener('hashchange',()=>open(route()));await open(route());
}else{
 db.auth.onAuthStateChange((event,session)=>{if(event==='PASSWORD_RECOVERY'){recoveryMode=true;user=session?.user||null;epoch++;setTimeout(recoveryScreen,0);return}const next=session?.user||null;if(next?.id===user?.id&&next)return;user=next;if(!user)void syncNativeReminders().catch(()=>{});epoch++;guideDraftState=null;conversation=null;moodGuideDraft=null;cycleSelection=null;planDateSelection=null;doctorSelection=null;host.replaceChildren();setTimeout(()=>user?open(route()):login(),0)});
window.addEventListener('hashchange',()=>{if(user)open(route())});
if(nativeMode&&nativeBridge.authRedirect)void nativeBridge.listenForAuth(async code=>{
 try{
  const {data,error}=await db.auth.exchangeCodeForSession(code);
  if(error)throw error;
  if(data.redirectType==='recovery'){recoveryMode=true;user=data.user;epoch++;recoveryScreen()}
  return true;
 }catch{
  notice('This sign-in link could not be opened. Request a new link on this device.',true);
  return false;
 }
}).catch(()=>{notice(tr('This sign-in link could not be opened. Request a new link on this device.'),true)});

const initial=await db.auth.getSession();if(initial.error){login();notice(initial.error.message,true)}else if(!initial.data.session)login();else if(!user){user=initial.data.session.user;await open(route())}

}
