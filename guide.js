"use strict";
/* OvaCare AI Guide — predetermined sample conversations.
   Presentation only: no network requests, no free-text processing, no storage.
   Answers are fixed text written for illustration and reviewed for cautious wording. */

const LINKS = {
  cycle:      { href: 'cycle.html',                  en: 'Open cycle tracker',       bn: 'সাইকেল ট্র্যাকার দেখুন',     mix: 'Cycle tracker dekhun' },
  gyn:        { href: 'doctor.html#cycle',           en: 'Find a gynecologist',      bn: 'গাইনোকোলজিস্ট খুঁজুন',        mix: 'Gynecologist khujun' },
  doctor:     { href: 'doctor.html',                 en: 'Find a doctor',            bn: 'ডাক্তার খুঁজুন',               mix: 'Doctor khujun' },
  endo:       { href: 'doctor.html#thyroid',         en: 'Find an endocrinologist',  bn: 'এন্ডোক্রাইনোলজিস্ট খুঁজুন',    mix: 'Endocrinologist khujun' },
  gp:         { href: 'doctor.html#blood',           en: 'Talk to a doctor about results', bn: 'ফলাফল নিয়ে ডাক্তারের সঙ্গে কথা বলুন', mix: 'Result niye doctor-er sathe kotha bolun' },
  pcos:       { href: 'pcos.html',                   en: 'Open PCOS assessment',     bn: 'পিসিওএস মূল্যায়ন দেখুন',      mix: 'PCOS assessment dekhun' },
  reports:    { href: 'reports.html',                en: 'Open medical reports',     bn: 'মেডিকেল রিপোর্ট দেখুন',       mix: 'Medical report dekhun' },
  history:    { href: 'timeline.html',               en: 'View report history',      bn: 'রিপোর্টের ইতিহাস দেখুন',       mix: 'Report history dekhun' },
  nutrition:  { href: 'supplements.html',            en: 'Nutrition & supplements',  bn: 'পুষ্টি ও সাপ্লিমেন্ট',          mix: 'Nutrition & supplements' },
  assessment: { href: 'assessment.html',             en: 'Check symptoms',           bn: 'লক্ষণ যাচাই করুন',             mix: 'Symptom check korun' },
};

const UI = {
  en:  { greet: 'Hi, I’m OvaCare. I can explain periods, PCOS, thyroid health, lab reports and nutrition in simple words. Choose a question below to see a sample conversation.',
         sample: 'Sample answer', typing: 'OvaCare is typing', placeholder: 'Choose a suggested question',
         hint: 'Typing isn’t available here — choose a suggested question to see a sample answer.',
         shared: 'Uses shared data', using: 'Using', report: 'your CBC report', cycle: 'your cycle history', and: ' and ',
         topics: { periods: 'Periods', pcos: 'PCOS', thyroid: 'Thyroid', reports: 'Reports', nutrition: 'Nutrition', general: 'General' } },
  bn:  { greet: 'হ্যালো, আমি OvaCare। মাসিক, পিসিওএস, থাইরয়েড, ল্যাব রিপোর্ট আর পুষ্টি নিয়ে সহজ ভাষায় বুঝিয়ে বলতে পারি। নমুনা কথোপকথন দেখতে নিচ থেকে একটি প্রশ্ন বেছে নিন।',
         sample: 'নমুনা উত্তর', typing: 'OvaCare লিখছে', placeholder: 'একটি প্রশ্ন বেছে নিন',
         hint: 'এখানে টাইপ করা যায় না — নমুনা উত্তর দেখতে একটি প্রস্তাবিত প্রশ্ন বেছে নিন।',
         shared: 'শেয়ার করা তথ্য লাগে', using: 'ব্যবহার করা হচ্ছে', report: 'আপনার CBC রিপোর্ট', cycle: 'আপনার চক্রের তথ্য', and: ' ও ',
         topics: { periods: 'মাসিক', pcos: 'পিসিওএস', thyroid: 'থাইরয়েড', reports: 'রিপোর্ট', nutrition: 'পুষ্টি', general: 'সাধারণ' } },
  mix: { greet: 'Hi, ami OvaCare. Period, PCOS, thyroid, lab report ar nutrition niye shohoj bhashay bujhiye bolte pari. Sample conversation dekhte nicher ekta question choose korun.',
         sample: 'Sample answer', typing: 'OvaCare likhche', placeholder: 'Ekta question choose korun',
         hint: 'Ekhane type kora jay na — sample answer dekhte ekta suggested question choose korun.',
         shared: 'Shared data lage', using: 'Use kora hocche', report: 'apnar CBC report', cycle: 'apnar cycle history', and: ' ar ',
         topics: { periods: 'Period', pcos: 'PCOS', thyroid: 'Thyroid', reports: 'Report', nutrition: 'Nutrition', general: 'General' } },
};

const TOPICS = [
  { id: 'periods',   qs: ['irregular', 'cramps'] },
  { id: 'pcos',      qs: ['pcos', 'pcosdx'] },
  { id: 'thyroid',   qs: ['thyroid', 'tsh'] },
  { id: 'reports',   qs: ['myreport', 'hb', 'ranges'] },
  { id: 'nutrition', qs: ['iron', 'supplements'] },
  { id: 'general',   qs: ['whendoctor', 'tired'] },
];

/* Each answer: q (question), a (blocks: string = paragraph, array = bullet list), links */
const QA = {
  irregular: {
    links: ['cycle', 'gyn'],
    en:  { q: 'Why are my periods irregular?',
           a: ['It’s normal for cycles to vary a little each month — for adults, anywhere from about 21 to 35 days is common. Periods can become irregular because of stress, big changes in weight or exercise, pregnancy, breastfeeding, thyroid problems or PCOS.',
               'If your cycles are often shorter than 21 days or longer than 35, or you’ve missed 3 periods in a row, it’s worth seeing a gynecologist. Tracking your dates in the Cycle tab makes that visit more useful.'] },
    bn:  { q: 'আমার মাসিক অনিয়মিত কেন হয়?',
           a: ['প্রতি মাসে চক্র একটু আগে-পিছে হওয়া স্বাভাবিক — প্রাপ্তবয়স্কদের ক্ষেত্রে সাধারণত ২১ থেকে ৩৫ দিনের মধ্যে। মানসিক চাপ, ওজন বা ব্যায়ামে বড় পরিবর্তন, গর্ভাবস্থা, বুকের দুধ খাওয়ানো, থাইরয়েডের সমস্যা বা পিসিওএসের কারণে মাসিক অনিয়মিত হতে পারে।',
               'চক্র প্রায়ই ২১ দিনের কম বা ৩৫ দিনের বেশি হলে, অথবা টানা ৩ মাস মাসিক না হলে একজন গাইনোকোলজিস্ট দেখানো ভালো। সাইকেল ট্যাবে তারিখগুলো লিখে রাখলে ডাক্তারের সঙ্গে কথা বলা সহজ হবে।'] },
    mix: { q: 'Amar period irregular keno hoy?',
           a: ['Protiti mashe cycle ektu age-pore hoyai normal — adult-der khetre shadharonoto 21 theke 35 din. Stress, weight ba exercise-e boro change, pregnancy, breastfeeding, thyroid problem ba PCOS-er karone period irregular hote pare.',
               'Cycle prayi 21 diner kom ba 35 diner beshi hole, ba tana 3 mash period na hole ekjon gynecologist dekhano bhalo. Cycle tab-e date gula track korle doctor-er sathe kotha bola shohoj hobe.'] },
  },
  cramps: {
    links: ['doctor'],
    en:  { q: 'What helps with period cramps?',
           a: ['Period cramps are very common, especially on the first day or two. Things that often help:',
               ['A warm compress or hot water bag on your lower belly', 'Gentle walking or stretching', 'Rest and plenty of water'],
               'Some pain relievers can help too — ask a pharmacist or doctor which is suitable for you. See a doctor if the pain stops your daily activities, gets worse over time, or comes with heavy bleeding or fever.'] },
    bn:  { q: 'মাসিকের ব্যথা কমাতে কী করা যায়?',
           a: ['মাসিকের ব্যথা খুবই সাধারণ, বিশেষ করে প্রথম এক-দুই দিনে। যা সাধারণত সাহায্য করে:',
               ['তলপেটে গরম সেঁক বা গরম পানির ব্যাগ', 'হালকা হাঁটা বা স্ট্রেচিং', 'বিশ্রাম ও পর্যাপ্ত পানি পান'],
               'কিছু ব্যথানাশক ওষুধও কাজে আসতে পারে — কোনটি আপনার জন্য উপযুক্ত তা ফার্মাসিস্ট বা ডাক্তারের কাছ থেকে জেনে নিন। ব্যথার কারণে দৈনন্দিন কাজ বন্ধ হয়ে গেলে, ব্যথা দিন দিন বাড়লে, বা সঙ্গে অতিরিক্ত রক্তপাত বা জ্বর থাকলে ডাক্তার দেখান।'] },
    mix: { q: 'Period-er betha komate ki kora jay?',
           a: ['Period-er betha khubi common, especially prothom 1–2 dine. Ja usually help kore:',
               ['Tolpete gorom shek ba hot water bag', 'Halka hata ba stretching', 'Rest ar beshi kore pani khawa'],
               'Kichu painkiller-o kaje ashte pare — kon ta apnar jonno thik, pharmacist ba doctor-er kach theke jene nin. Bethar jonno daily kaj bondho hoye gele, betha din din barle, ba sathe beshi bleeding ba jor thakle doctor dekhan.'] },
  },
  pcos: {
    links: ['pcos'],
    en:  { q: 'What is PCOS?',
           a: ['PCOS (polycystic ovary syndrome) is a common hormonal condition. It can cause irregular or missed periods, acne, extra hair growth on the face or body, hair thinning and difficulty managing weight.',
               'Not everyone has every symptom, and having one doesn’t mean you have PCOS. It’s a long-term condition, but it can be managed well with lifestyle support and, when needed, treatment from a doctor.'] },
    bn:  { q: 'পিসিওএস কী?',
           a: ['পিসিওএস (পলিসিস্টিক ওভারি সিনড্রোম) একটি সাধারণ হরমোনজনিত অবস্থা। এতে অনিয়মিত বা বন্ধ মাসিক, ব্রণ, মুখে বা শরীরে বাড়তি লোম, চুল পাতলা হওয়া এবং ওজন নিয়ন্ত্রণে সমস্যা হতে পারে।',
               'সবার সব লক্ষণ থাকে না, আর একটি লক্ষণ থাকলেই পিসিওএস হয়েছে এমন নয়। এটি দীর্ঘমেয়াদি অবস্থা, তবে জীবনযাপনের পরিবর্তন এবং প্রয়োজনে ডাক্তারের চিকিৎসায় ভালোভাবে নিয়ন্ত্রণ করা যায়।'] },
    mix: { q: 'PCOS ki?',
           a: ['PCOS (polycystic ovary syndrome) ekta common hormonal condition. Er fole irregular ba missed period, acne, mukhe ba shorire barti lom, chul patla hoye jawa ar weight control-e problem hote pare.',
               'Shobar shob symptom thake na, ar ekta symptom thaklei PCOS hoyeche emon na. Eta long-term condition, tobe lifestyle change ar dorkar hole doctor-er treatment diye bhalovabe manage kora jay.'] },
  },
  pcosdx: {
    links: ['pcos', 'gyn'],
    en:  { q: 'How is PCOS diagnosed?',
           a: ['There’s no single test for PCOS. A doctor usually looks at three things:',
               ['Irregular or absent ovulation — often shown by irregular periods', 'Signs of higher androgen hormones — on a blood test, or symptoms like acne and extra hair growth', 'How the ovaries look on an ultrasound'],
               'They’ll also rule out other causes, such as thyroid problems or high prolactin. A questionnaire can help you prepare, but only a doctor can confirm or rule out PCOS.'] },
    bn:  { q: 'পিসিওএস কীভাবে নির্ণয় করা হয়?',
           a: ['পিসিওএস নির্ণয়ের জন্য একক কোনো পরীক্ষা নেই। ডাক্তার সাধারণত তিনটি বিষয় দেখেন:',
               ['অনিয়মিত বা অনুপস্থিত ডিম্বস্ফোটন — প্রায়ই অনিয়মিত মাসিক থেকে বোঝা যায়', 'অ্যান্ড্রোজেন হরমোন বেশি থাকার লক্ষণ — রক্ত পরীক্ষায়, অথবা ব্রণ ও বাড়তি লোমের মতো লক্ষণে', 'আল্ট্রাসাউন্ডে ডিম্বাশয় দেখতে কেমন'],
               'থাইরয়েড বা প্রোল্যাকটিনের মতো অন্য কারণও বাদ দেওয়া হয়। প্রশ্নোত্তর আপনাকে প্রস্তুতি নিতে সাহায্য করে, কিন্তু পিসিওএস নিশ্চিত বা বাদ দিতে পারেন শুধু ডাক্তার।'] },
    mix: { q: 'PCOS kivabe diagnose kora hoy?',
           a: ['PCOS-er jonno ekta single test nei. Doctor usually tinta jinish dekhen:',
               ['Irregular ba absent ovulation — prayi irregular period theke bojha jay', 'Androgen hormone beshi thakar lokkhon — blood test-e, ba acne ar barti lomer moto symptom-e', 'Ultrasound-e ovary dekhte kemon'],
               'Thyroid ba prolactin-er moto onno karon-o bad deya hoy. Questionnaire apnake prepare hote help kore, kintu PCOS confirm ba rule out korte paren shudhu doctor.'] },
  },
  thyroid: {
    links: ['endo'],
    en:  { q: 'Can thyroid problems affect periods?',
           a: ['Yes. The thyroid helps regulate many body processes, including your menstrual cycle. An underactive thyroid can be linked with heavier or more frequent periods, while an overactive thyroid can make periods lighter or less frequent.',
               'Other signs can include tiredness, weight changes, feeling unusually cold or hot, and hair changes. If a doctor thinks it’s needed, a simple blood test can check your thyroid.'] },
    bn:  { q: 'থাইরয়েডের সমস্যা কি মাসিকে প্রভাব ফেলে?',
           a: ['হ্যাঁ। থাইরয়েড গ্রন্থি শরীরের অনেক কাজ নিয়ন্ত্রণ করে, মাসিক চক্রও এর মধ্যে আছে। থাইরয়েড কম কাজ করলে মাসিক বেশি বা ঘন ঘন হতে পারে, আর বেশি কাজ করলে মাসিক কম বা দেরিতে হতে পারে।',
               'অন্য লক্ষণের মধ্যে ক্লান্তি, ওজনের পরিবর্তন, অস্বাভাবিক শীত বা গরম লাগা এবং চুলের পরিবর্তন থাকতে পারে। প্রয়োজন মনে করলে ডাক্তার একটি সহজ রক্ত পরীক্ষায় থাইরয়েড দেখে নিতে পারেন।'] },
    mix: { q: 'Thyroid problem ki period-e effect kore?',
           a: ['Haan. Thyroid shorirer onek kaj control kore, period cycle-o tar moddhe ache. Thyroid kom kaj korle period beshi ba ghon ghon hote pare, ar beshi kaj korle period kom ba deri te hote pare.',
               'Onno lokkhon-er moddhe tiredness, weight change, ojanto thanda ba gorom laga ar chul-er change thakte pare. Doctor dorkar mone korle ekta simple blood test-e thyroid check kore nite paren.'] },
  },
  tsh: {
    links: ['reports', 'endo'],
    en:  { q: 'What is a TSH test?',
           a: ['TSH stands for thyroid-stimulating hormone. It’s made by the pituitary gland and tells your thyroid how hard to work, so it’s usually the first test used to check thyroid function.',
               'A high TSH can suggest an underactive thyroid and a low TSH an overactive one — but results need to be read alongside other tests, like free T4, and your symptoms. Ranges differ between labs, so always compare with the range printed on your report.'] },
    bn:  { q: 'TSH পরীক্ষা কী?',
           a: ['TSH মানে থাইরয়েড-স্টিমুলেটিং হরমোন। এটি পিটুইটারি গ্রন্থি থেকে তৈরি হয় এবং থাইরয়েডকে কতটা কাজ করতে হবে তা জানায়, তাই থাইরয়েড পরীক্ষায় সাধারণত এটিই প্রথমে দেখা হয়।',
               'TSH বেশি হলে থাইরয়েড কম কাজ করার ইঙ্গিত হতে পারে, আর কম হলে বেশি কাজ করার — তবে free T4-এর মতো অন্য পরীক্ষা ও লক্ষণের সঙ্গে মিলিয়ে দেখতে হয়। ল্যাবভেদে রেঞ্জ আলাদা, তাই সবসময় রিপোর্টে ছাপা রেঞ্জের সঙ্গে তুলনা করুন।'] },
    mix: { q: 'TSH test ki?',
           a: ['TSH mane thyroid-stimulating hormone. Eta pituitary gland theke toiri hoy ar thyroid-ke koto kaj korte hobe ta bole dey, tai thyroid check-e usually eta-i prothome dekha hoy.',
               'TSH beshi hole thyroid kom kaj korar ingit hote pare, ar kom hole beshi kaj korar — tobe free T4-er moto onno test ar symptom-er sathe miliye dekhte hoy. Lab bhede range alada, tai shobshomoy report-e chapa range-er sathe compare korun.'] },
  },
  hb: {
    links: ['reports', 'gp'],
    en:  { q: 'What does low hemoglobin mean?',
           a: ['Hemoglobin is the protein in red blood cells that carries oxygen around your body. A value below your lab’s reference range can mean anemia.',
               'In women, common causes include low iron, heavy periods and pregnancy, though there are others. You might feel tired, short of breath or dizzy — or have no symptoms at all. A doctor can find the cause, often with a few more tests, before suggesting treatment.'] },
    bn:  { q: 'হিমোগ্লোবিন কম মানে কী?',
           a: ['হিমোগ্লোবিন লোহিত রক্তকণিকার একটি প্রোটিন, যা শরীরে অক্সিজেন বহন করে। ল্যাবের রেফারেন্স রেঞ্জের চেয়ে কম হলে তা রক্তস্বল্পতা (অ্যানিমিয়া) নির্দেশ করতে পারে।',
               'নারীদের ক্ষেত্রে আয়রনের ঘাটতি, অতিরিক্ত মাসিক ও গর্ভাবস্থা সাধারণ কারণ, তবে অন্য কারণও থাকতে পারে। ক্লান্তি, শ্বাসকষ্ট বা মাথা ঘোরা লাগতে পারে — আবার কোনো লক্ষণ নাও থাকতে পারে। চিকিৎসার আগে ডাক্তার আরও কয়েকটি পরীক্ষা করে কারণ খুঁজে বের করতে পারেন।'] },
    mix: { q: 'Hemoglobin kom mane ki?',
           a: ['Hemoglobin holo red blood cell-er ekta protein, ja shorire oxygen bohon kore. Lab-er reference range-er cheye kom hole seta anemia (roktoshwolpota) bojhate pare.',
               'Meyeder khetre iron-er ghatti, beshi period ar pregnancy common karon, tobe onno karon-o thakte pare. Tired, shash-koshto ba matha ghora lagte pare — abar kono symptom na-o thakte pare. Treatment-er age doctor aro kichu test kore karon khuje ber korte paren.'] },
  },
  ranges: {
    links: ['reports'],
    en:  { q: 'Why do reference ranges differ between labs?',
           a: ['Each laboratory sets its reference ranges based on its own equipment, methods and the people it tests. That’s why the “normal” range for the same test can look slightly different on two reports.',
               'Always compare your result with the range printed on that report, and take care when comparing numbers from different labs. A result just outside the range isn’t always a problem — your doctor will look at the full picture.'] },
    bn:  { q: 'বিভিন্ন ল্যাবের রেফারেন্স রেঞ্জ আলাদা কেন?',
           a: ['প্রতিটি ল্যাব নিজেদের যন্ত্র, পদ্ধতি এবং যাদের পরীক্ষা করে তাদের ভিত্তিতে রেফারেন্স রেঞ্জ ঠিক করে। তাই একই পরীক্ষার “স্বাভাবিক” সীমা দুটি রিপোর্টে একটু আলাদা হতে পারে।',
               'সবসময় সেই রিপোর্টে ছাপা রেঞ্জের সঙ্গে নিজের ফল মিলিয়ে দেখুন, আর ভিন্ন ল্যাবের সংখ্যা তুলনা করার সময় সতর্ক থাকুন। রেঞ্জের সামান্য বাইরে থাকলেই যে সমস্যা, তা নয় — ডাক্তার পুরো অবস্থা দেখে বুঝবেন।'] },
    mix: { q: 'Different lab-e reference range alada keno?',
           a: ['Protiti lab nijeder machine, method ar jader test kore tader upor base kore reference range thik kore. Tai ekoi test-er “normal” range duita report-e ektu alada dekhate pare.',
               'Shobshomoy oi report-e chapa range-er sathe nijer result miliye dekhun, ar different lab-er number compare korar shomoy careful thakun. Range-er ektu baire thaklei je problem, ta na — doctor puro obostha dekhe bujhben.'] },
  },
  iron: {
    links: ['nutrition'],
    en:  { q: 'Which local foods are rich in iron?',
           a: ['Plenty of everyday Bangladeshi foods contain iron:',
               ['Red lentils (masoor dal) and chickpeas', 'Leafy greens such as spinach (palong shak) and red amaranth (lal shak)', 'Eggs, small fish, chicken and liver'],
               'Iron from plant foods is absorbed better with vitamin C — try lemon, guava, amla or tomato with your meal. Tea and coffee can reduce absorption, so have them between meals rather than with them.'] },
    bn:  { q: 'কোন দেশি খাবারে আয়রন বেশি?',
           a: ['প্রতিদিনের অনেক দেশি খাবারেই আয়রন আছে:',
               ['মসুর ডাল ও ছোলা', 'পালং শাক, লাল শাকের মতো সবুজ শাক', 'ডিম, ছোট মাছ, মুরগি ও কলিজা'],
               'লেবু, পেয়ারা, আমলকী বা টমেটোর মতো ভিটামিন সি-যুক্ত খাবারের সঙ্গে খেলে উদ্ভিজ্জ আয়রন ভালোভাবে শোষিত হয়। খাবারের সঙ্গে চা বা কফি আয়রন শোষণ কমাতে পারে, তাই এগুলো দুই বেলার খাবারের মাঝে খান।'] },
    mix: { q: 'Kon deshi khabare iron beshi?',
           a: ['Protidin-er onek deshi khabarei iron ache:',
               ['Masoor dal ar chola', 'Palong shak, lal shak-er moto shobuj shak', 'Dim, choto mach, murgi ar kolija'],
               'Lebu, peyara, amloki ba tomato-r moto vitamin C-wala khabarer sathe khele plant-er iron bhalovabe absorb hoy. Khabarer sathe cha ba coffee iron absorption komate pare, tai egulo dui belar khabarer majhe khan.'] },
  },
  supplements: {
    links: ['nutrition', 'doctor'],
    en:  { q: 'Is it safe to take supplements without a test?',
           a: ['It’s best to check first. Symptoms like tiredness or hair fall can have many causes, so a blood test helps show whether you actually need a supplement.',
               'Too much of some nutrients, such as iron or vitamin D, can cause side effects. Speak to a doctor or pharmacist before starting — especially if you’re pregnant, breastfeeding or taking other medicines.'] },
    bn:  { q: 'পরীক্ষা ছাড়া সাপ্লিমেন্ট খাওয়া কি নিরাপদ?',
           a: ['আগে পরীক্ষা করে নেওয়াই ভালো। ক্লান্তি বা চুল পড়ার মতো লক্ষণের অনেক কারণ থাকতে পারে, তাই রক্ত পরীক্ষায় বোঝা যায় আসলেই সাপ্লিমেন্ট দরকার কি না।',
               'আয়রন বা ভিটামিন ডি-এর মতো কিছু উপাদান বেশি খেলে পার্শ্বপ্রতিক্রিয়া হতে পারে। শুরু করার আগে ডাক্তার বা ফার্মাসিস্টের সঙ্গে কথা বলুন — বিশেষ করে গর্ভাবস্থায়, বুকের দুধ খাওয়ানোর সময় বা অন্য ওষুধ খেলে।'] },
    mix: { q: 'Test chara supplement khawa ki safe?',
           a: ['Age test kore neyai bhalo. Tiredness ba chul porar moto symptom-er onek karon thakte pare, tai blood test-e bojha jay ashole supplement dorkar ki na.',
               'Iron ba vitamin D-er moto kichu jinish beshi khele side effect hote pare. Shuru korar age doctor ba pharmacist-er sathe kotha bolun — especially pregnancy, breastfeeding ba onno oshudh khawar shomoy.'] },
  },
  whendoctor: {
    links: ['cycle', 'gyn'],
    en:  { q: 'When should I see a doctor about my period?',
           a: ['It’s a good idea to see a doctor if:',
               ['Your periods often come less than 21 or more than 35 days apart', 'You’ve missed 3 periods in a row and aren’t pregnant', 'Bleeding lasts more than 7 days, or you soak a pad every hour or two', 'You bleed between periods or after sex', 'Pain stops you from doing everyday things'],
               'Get urgent care for very heavy bleeding with dizziness or fainting, or sudden severe pain in your lower belly.'] },
    bn:  { q: 'মাসিক নিয়ে কখন ডাক্তার দেখানো উচিত?',
           a: ['এসব ক্ষেত্রে ডাক্তার দেখানো ভালো:',
               ['মাসিক প্রায়ই ২১ দিনের আগে বা ৩৫ দিনের পরে হয়', 'টানা ৩ মাস মাসিক হয়নি এবং আপনি গর্ভবতী নন', 'রক্তপাত ৭ দিনের বেশি চলে, বা এক-দুই ঘণ্টায় প্যাড ভিজে যায়', 'দুই মাসিকের মাঝে বা সহবাসের পর রক্তপাত হয়', 'ব্যথার কারণে দৈনন্দিন কাজ করা যায় না'],
               'অতিরিক্ত রক্তপাতের সঙ্গে মাথা ঘোরা বা অজ্ঞান হয়ে যাওয়া, অথবা তলপেটে হঠাৎ তীব্র ব্যথা হলে দ্রুত জরুরি চিকিৎসা নিন।'] },
    mix: { q: 'Period niye kokhon doctor dekhano uchit?',
           a: ['Ei shob khetre doctor dekhano bhalo:',
               ['Period prayi 21 diner age ba 35 diner pore hoy', 'Tana 3 mash period hoyni ar apni pregnant non', 'Bleeding 7 diner beshi chole, ba 1–2 ghontay pad bhije jay', 'Dui period-er majhe ba sex-er pore bleeding hoy', 'Bethar jonno daily kaj kora jay na'],
               'Beshi bleeding-er sathe matha ghora ba ogyan hoye jawa, ba tolpete hotat tibro betha hole druto emergency treatment nin.'] },
  },
  tired: {
    links: ['assessment', 'doctor'],
    en:  { q: 'I feel tired all the time. What could cause it?',
           a: ['Tiredness can have many causes — poor sleep, stress, low iron or anemia, thyroid problems, low vitamin D or B12, or simply a very busy routine.',
               'If it lasts more than a few weeks or affects your daily life, see a doctor. They may suggest simple blood tests, such as a CBC, a thyroid test or vitamin levels, to look for a cause.'] },
    bn:  { q: 'সবসময় ক্লান্ত লাগে, কারণ কী হতে পারে?',
           a: ['ক্লান্তির অনেক কারণ থাকতে পারে — ঘুম কম হওয়া, মানসিক চাপ, আয়রনের ঘাটতি বা রক্তস্বল্পতা, থাইরয়েডের সমস্যা, ভিটামিন ডি বা বি১২-এর ঘাটতি, কিংবা খুব ব্যস্ত দিনযাপন।',
               'কয়েক সপ্তাহের বেশি ক্লান্তি থাকলে বা দৈনন্দিন কাজে প্রভাব ফেললে ডাক্তার দেখান। কারণ খুঁজতে তিনি CBC, থাইরয়েড বা ভিটামিনের মতো সহজ রক্ত পরীক্ষা করতে বলতে পারেন।'] },
    mix: { q: 'Shobshomoy tired lage, karon ki hote pare?',
           a: ['Tired lagar onek karon thakte pare — ghum kom howa, stress, iron-er ghatti ba anemia, thyroid problem, vitamin D ba B12-er ghatti, ba khub busy routine.',
               'Kichu shoptaher beshi tired lagle ba daily kaj-e effect porle doctor dekhan. Karon khujte tini CBC, thyroid ba vitamin-er moto simple blood test korte bolte paren.'] },
  },
  /* Consent-dependent example: the answer shown depends on the sharing switches. */
  myreport: {
    en:  { q: 'What does my latest report mean?' },
    bn:  { q: 'আমার সর্বশেষ রিপোর্টের মানে কী?' },
    mix: { q: 'Amar latest report-er mane ki?' },
  },
};

const MY_REPORT = {
  none: {
    links: ['reports'],
    en:  ['I can only use your reports or cycle history if you choose to share them. Turn on “Latest CBC report” under Shared with OvaCare and ask again — or open the report reader to go through it yourself.'],
    bn:  ['আপনি নিজে শেয়ার করলে তবেই আমি আপনার রিপোর্ট বা চক্রের তথ্য ব্যবহার করতে পারি। “Shared with OvaCare” অংশে “Latest CBC report” চালু করে আবার জিজ্ঞেস করুন — অথবা রিপোর্ট রিডারে নিজেই দেখে নিন।'],
    mix: ['Apni nije share korle tobei ami apnar report ba cycle-er tottho use korte pari. “Shared with OvaCare” ongshe “Latest CBC report” on kore abar jiggesh korun — ba report reader-e nijei dekhe nin.'],
  },
  cycleOnly: {
    links: ['reports'],
    en:  ['You’ve shared your cycle history, but not a report, so I can’t read any lab results yet. Turn on “Latest CBC report” and ask again.'],
    bn:  ['আপনি চক্রের তথ্য শেয়ার করেছেন, কিন্তু কোনো রিপোর্ট নয় — তাই এখনো কোনো ল্যাব ফলাফল দেখতে পারছি না। “Latest CBC report” চালু করে আবার জিজ্ঞেস করুন।'],
    mix: ['Apni cycle history share korechen, kintu kono report na — tai ekhono kono lab result dekhte parchi na. “Latest CBC report” on kore abar jiggesh korun.'],
  },
  report: {
    links: ['history', 'gp'],
    en:  ['From your shared CBC report (30 Nov):',
          ['Hemoglobin 11.5 g/dL — slightly below this lab’s range of 12–16', 'White blood cells 7.2 ×10³/µL — within range', 'Platelets 250 ×10³/µL — within range'],
          'Across your last four reports, hemoglobin has moved from 10.5 to 11.5. A trend alone can’t show whether a treatment is working — your doctor can explain what these results mean for you.'],
    bn:  ['আপনার শেয়ার করা CBC রিপোর্ট (৩০ নভেম্বর) অনুযায়ী:',
          ['হিমোগ্লোবিন ১১.৫ g/dL — এই ল্যাবের রেঞ্জ ১২–১৬-এর সামান্য নিচে', 'শ্বেত রক্তকণিকা ৭.২ ×10³/µL — রেঞ্জের মধ্যে', 'প্লেটলেট ২৫০ ×10³/µL — রেঞ্জের মধ্যে'],
          'গত চারটি রিপোর্টে হিমোগ্লোবিন ১০.৫ থেকে ১১.৫ হয়েছে। শুধু এই প্রবণতা দেখে চিকিৎসা কাজ করছে কি না বলা যায় না — এই ফলাফলের মানে আপনার জন্য কী, তা ডাক্তার ব্যাখ্যা করতে পারবেন।'],
    mix: ['Apnar share kora CBC report (30 Nov) onujayi:',
          ['Hemoglobin 11.5 g/dL — ei lab-er range 12–16-er ektu niche', 'White blood cell 7.2 ×10³/µL — range-er moddhe', 'Platelet 250 ×10³/µL — range-er moddhe'],
          'Last char ta report-e hemoglobin 10.5 theke 11.5 hoyeche. Shudhu ei trend dekhe treatment kaj korche ki na bola jay na — ei result-er mane apnar jonno ki, ta doctor bujhiye bolte parben.'],
  },
  cycleAdd: {
    en:  'Your shared cycle history also shows heavy flow on day 2 of recent periods. Heavy periods are one common reason for low iron, so it’s worth mentioning both to your doctor.',
    bn:  'আপনার শেয়ার করা চক্রের তথ্যে সাম্প্রতিক মাসিকের দ্বিতীয় দিনে বেশি রক্তপাত দেখা যাচ্ছে। অতিরিক্ত মাসিক আয়রন কমে যাওয়ার একটি সাধারণ কারণ, তাই ডাক্তারকে দুটো বিষয়ই জানান।',
    mix: 'Apnar share kora cycle history-te recent period-er 2nd dine beshi bleeding dekha jacche. Beshi period iron kome jawar ekta common karon, tai doctor-ke duto bishoy-i janan.',
  },
};

/* ------------------------------------------------------------------ UI */
(() => {
  const log = document.getElementById('chat-log');
  if (!log) return;
  const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const state = { lang: 'en', topic: 'periods', busy: false, ctx: { report: false, cycle: false } };
  const avatar = () => { const t = document.querySelector('.ova-avatar').cloneNode(true); t.classList.add('sm'); return t; };
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  const setLang = (node, lang) => { if (lang === 'bn') node.setAttribute('lang', 'bn'); else node.removeAttribute('lang'); };

  function renderBlocks(bubble, blocks, lang) {
    blocks.forEach((b) => {
      if (Array.isArray(b)) { const ul = el('ul'); b.forEach((li) => ul.append(el('li', '', li))); bubble.append(ul); }
      else bubble.append(el('p', '', b));
    });
    setLang(bubble, lang);
  }
  function assistantMsg(blocks, links, lang, ctxNote) {
    const row = el('div', 'msg msg-bot');
    row.append(avatar());
    const col = el('div', 'msg-col');
    const bubble = el('div', 'bubble-bot');
    if (ctxNote) { const c = el('span', 'ctx-chip'); c.textContent = ctxNote; bubble.append(c); }
    renderBlocks(bubble, blocks, lang);
    col.append(bubble);
    if (links && links.length) {
      const nav = el('div', 'msg-links');
      links.forEach((k) => { const a = el('a', 'link-chip', LINKS[k][lang]); a.href = LINKS[k].href; setLang(a, lang); nav.append(a); });
      col.append(nav);
    }
    col.append(el('span', 'msg-meta', UI[lang].sample));
    row.append(col);
    return row;
  }
  function userMsg(text, lang) { const row = el('div', 'msg msg-user'); const b = el('div', 'bubble-user', text); setLang(b, lang); row.append(b); return row; }
  // Keep the newest question in view; long answers then read from their start.
  function scrollToEnd(node) {
    const inner = getComputedStyle(log).overflowY !== 'visible' && log.scrollHeight > log.clientHeight + 4;
    if (inner) log.scrollTo({ top: Math.max(0, node.offsetTop - log.offsetTop - 12), behavior: reduce ? 'auto' : 'smooth' });
    else node.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
  }

  const STARTERS = [['periods', 'irregular'], ['pcos', 'pcos'], ['reports', 'hb'], ['nutrition', 'iron']];
  function greet() {
    log.replaceChildren(assistantMsg([UI[state.lang].greet], [], state.lang));
    log.firstChild.querySelector('.msg-meta').remove();
    const grid = el('div', 'starters'); grid.setAttribute('role', 'group'); grid.setAttribute('aria-label', 'Popular questions');
    STARTERS.forEach(([topic, id]) => {
      const b = el('button', 'starter'); b.type = 'button';
      const t = el('small', '', UI[state.lang].topics[topic]); const q = el('span', '', QA[id][state.lang].q);
      setLang(t, state.lang); setLang(q, state.lang); b.append(t, q);
      b.addEventListener('click', () => { state.topic = topic; renderTopics(); renderSuggestions(); ask(id); });
      grid.append(b);
    });
    log.append(grid);
  }

  function contextLabel(lang) {
    const u = UI[lang], parts = [];
    if (state.ctx.report) parts.push(u.report);
    if (state.ctx.cycle) parts.push(u.cycle);
    return parts.length ? u.using + ': ' + parts.join(u.and) : '';
  }

  function answerFor(id, lang) {
    if (id !== 'myreport') return { blocks: QA[id][lang].a, links: QA[id].links };
    if (!state.ctx.report) {
      const v = state.ctx.cycle ? MY_REPORT.cycleOnly : MY_REPORT.none;
      return { blocks: v[lang], links: v.links, note: state.ctx.cycle ? contextLabel(lang) : '' };
    }
    const blocks = [...MY_REPORT.report[lang]];
    if (state.ctx.cycle) blocks.push(MY_REPORT.cycleAdd[lang]);
    return { blocks, links: MY_REPORT.report.links, note: contextLabel(lang) };
  }

  function ask(id) {
    if (state.busy) return;
    const lang = state.lang;
    const starters = log.querySelector('.starters'); if (starters) starters.remove();
    const u = userMsg(QA[id][lang].q, lang);
    log.append(u); scrollToEnd(u);
    const { blocks, links, note } = answerFor(id, lang);
    const finish = () => { const a = assistantMsg(blocks, links, lang, note); log.append(a); scrollToEnd(u); state.busy = false; setBusy(false); };
    if (reduce) { finish(); return; }
    state.busy = true; setBusy(true);
    const typing = el('div', 'msg msg-bot typing'); typing.append(avatar());
    const dots = el('div', 'bubble-bot dots'); dots.setAttribute('aria-label', UI[lang].typing);
    dots.append(el('span'), el('span'), el('span')); typing.append(dots); log.append(typing); scrollToEnd(typing);
    setTimeout(() => { typing.remove(); finish(); }, 750);
  }
  // While a reply is being "typed", lock everything that could change its language or context,
  // so the answer, its context label and the context strip always agree.
  function setBusy(b) {
    $$('#suggest-list button, #ctx-try, .starter, [data-lang], [data-ctx], #new-chat').forEach((x) => { x.disabled = b; });
    $('.chat-card').setAttribute('aria-busy', String(b));
  }

  function renderTopics() {
    const box = $('#topic-tabs'); box.replaceChildren();
    TOPICS.forEach((t) => {
      const b = el('button', 'topic-tab', UI[state.lang].topics[t.id]); b.type = 'button';
      b.setAttribute('aria-pressed', String(t.id === state.topic)); setLang(b, state.lang);
      b.addEventListener('click', () => { state.topic = t.id; renderTopics(); renderSuggestions(); });
      box.append(b);
    });
  }
  function renderSuggestions() {
    const box = $('#suggest-list'); box.replaceChildren();
    TOPICS.find((t) => t.id === state.topic).qs.forEach((id) => {
      const b = el('button', 'suggest-btn'); b.type = 'button';
      const t = el('span', '', QA[id][state.lang].q); setLang(t, state.lang);
      b.append(t);
      if (id === 'myreport') { const s = el('span', 'suggest-tag', UI[state.lang].shared); setLang(s, state.lang); b.append(s); }
      b.addEventListener('click', () => ask(id));
      box.append(b);
    });
  }
  function renderContextStrip() {
    const label = contextLabel(state.lang), strip = $('#context-strip');
    strip.hidden = !label; $('#context-text').textContent = label; setLang($('#context-text'), state.lang);
  }
  function setLanguage(lang) {
    const onlyGreeting = !log.querySelector('.msg-user');
    state.lang = lang;
    $$('[data-lang]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));
    $('#composer-input').placeholder = UI[lang].placeholder;
    if (onlyGreeting) greet();
    renderTopics(); renderSuggestions(); renderContextStrip();
  }

  $$('[data-lang]').forEach((b) => b.addEventListener('click', () => { if (!state.busy) setLanguage(b.dataset.lang); }));
  $('#new-chat').addEventListener('click', () => { if (!state.busy) { greet(); $('#composer-hint').textContent = 'Sample answers for illustration. OvaCare doesn’t replace a doctor.'; } });
  $$('[data-ctx]').forEach((sw) => sw.addEventListener('click', () => {
    if (state.busy) return;
    const on = sw.getAttribute('aria-checked') !== 'true';
    sw.setAttribute('aria-checked', String(on)); state.ctx[sw.dataset.ctx] = on; renderContextStrip();
  }));
  $('#ctx-try').addEventListener('click', () => { if (state.busy) return; state.topic = 'reports'; renderTopics(); renderSuggestions(); ask('myreport'); if (window.matchMedia('(max-width: 1100px)').matches) $('.chat-card').scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' }); });
  const hint = () => { $('#composer-hint').textContent = UI[state.lang].hint; setLang($('#composer-hint'), state.lang); };
  $('#composer-input').addEventListener('focus', hint);
  $('#composer-input').addEventListener('click', hint);

  const wanted = new URLSearchParams(location.search).get('topic');
  if (TOPICS.some((t) => t.id === wanted)) state.topic = wanted;
  greet(); renderTopics(); renderSuggestions();
})();
