export const CATEGORIES = ['cbc', 'thyroid', 'hormonal', 'vitamin_d', 'vitamin_b12', 'hba1c', 'glucose', 'lipid', 'iron', 'urine', 'ultrasound', 'other'];

const T = [
  ['hemoglobin', 'cbc', ['hemoglobin', 'haemoglobin', 'hb', 'hgb', 'hb%'], 'Hemoglobin is the protein in red blood cells that carries oxygen around the body.', 'হিমোগ্লোবিন লোহিত রক্তকণিকার একটি প্রোটিন, যা শরীরে অক্সিজেন বহন করে।'],
  ['hematocrit', 'cbc', ['hematocrit', 'haematocrit', 'hct', 'pcv', 'packed cell volume'], 'Hematocrit (PCV) is the share of your blood volume made up of red blood cells.', 'হেমাটোক্রিট (PCV) হলো রক্তের মোট আয়তনের কত অংশ লোহিত রক্তকণিকা।'],
  ['rbc', 'cbc', ['rbc', 'rbc count', 'red blood cell', 'red blood cells', 'red cell count', 'total rbc', 'erythrocytes', 'r.b.c'], 'The red blood cell count is the number of oxygen-carrying cells in a sample of blood.', 'লোহিত রক্তকণিকার সংখ্যা (RBC) — রক্তে অক্সিজেন বহনকারী কোষ কতগুলো আছে।'],
  ['mcv', 'cbc', ['mcv', 'mean corpuscular volume', 'mean cell volume'], 'MCV is the average size of your red blood cells.', 'MCV হলো লোহিত রক্তকণিকার গড় আকার।'],
  ['mch', 'cbc', ['mch', 'mean corpuscular hemoglobin', 'mean corpuscular haemoglobin', 'mean cell hemoglobin'], 'MCH is the average amount of hemoglobin inside each red blood cell.', 'MCH হলো প্রতিটি লোহিত রক্তকণিকার ভেতরে গড়ে কতটা হিমোগ্লোবিন আছে।'],
  ['mchc', 'cbc', ['mchc', 'mean corpuscular hemoglobin concentration', 'mean corpuscular haemoglobin concentration'], 'MCHC is the average concentration of hemoglobin within red blood cells.', 'MCHC হলো লোহিত রক্তকণিকার ভেতরে হিমোগ্লোবিনের গড় ঘনত্ব।'],
  ['rdw', 'cbc', ['rdw', 'rdw-cv', 'rdw cv', 'red cell distribution width'], 'RDW shows how much your red blood cells vary in size.', 'RDW দেখায় লোহিত রক্তকণিকার আকারে কতটা পার্থক্য আছে।'],
  ['wbc', 'cbc', ['wbc', 'wbc count', 'total wbc', 'total wbc count', 'white blood cell', 'white blood cells', 'total leucocyte count', 'total leukocyte count', 'tlc', 'total count', 'w.b.c'], 'The white blood cell count measures the cells that help your body fight infection.', 'শ্বেত রক্তকণিকার সংখ্যা (WBC) — শরীরকে সংক্রমণ থেকে রক্ষা করে এমন কোষ কতগুলো আছে।'],
  ['neutrophils', 'cbc', ['neutrophils', 'neutrophil', 'neutrophil %', 'polymorphs', 'neutrophils %', 'segmented neutrophils'], 'Neutrophils are the most common type of white blood cell and respond quickly to infection.', 'নিউট্রোফিল সবচেয়ে বেশি সংখ্যায় থাকা শ্বেত রক্তকণিকা, যা দ্রুত সংক্রমণের বিরুদ্ধে কাজ করে।'],
  ['lymphocytes', 'cbc', ['lymphocytes', 'lymphocyte', 'lymphocytes %'], 'Lymphocytes are white blood cells involved in immune responses, including against viruses.', 'লিম্ফোসাইট এক ধরনের শ্বেত রক্তকণিকা, যা রোগপ্রতিরোধে (যেমন ভাইরাসের বিরুদ্ধে) কাজ করে।'],
  ['monocytes', 'cbc', ['monocytes', 'monocyte', 'monocytes %'], 'Monocytes are white blood cells that help clear germs and damaged cells.', 'মনোসাইট এক ধরনের শ্বেত রক্তকণিকা, যা জীবাণু ও ক্ষতিগ্রস্ত কোষ পরিষ্কারে সাহায্য করে।'],
  ['eosinophils', 'cbc', ['eosinophils', 'eosinophil', 'eosinophils %'], 'Eosinophils are white blood cells often involved in allergies and some infections.', 'ইওসিনোফিল এক ধরনের শ্বেত রক্তকণিকা, যা প্রায়ই অ্যালার্জি ও কিছু সংক্রমণে ভূমিকা রাখে।'],
  ['basophils', 'cbc', ['basophils', 'basophil', 'basophils %'], 'Basophils are a small group of white blood cells involved in allergic reactions.', 'বেসোফিল খুব কম সংখ্যায় থাকা শ্বেত রক্তকণিকা, যা অ্যালার্জিক প্রতিক্রিয়ায় জড়িত।'],
  ['platelets', 'cbc', ['platelets', 'platelet', 'platelet count', 'plt', 'thrombocytes', 'total platelet count'], 'Platelets are tiny cells that help your blood clot.', 'প্লাটিলেট রক্তের ছোট কণিকা, যা রক্ত জমাট বাঁধতে সাহায্য করে।'],
  ['esr', 'cbc', ['esr', 'erythrocyte sedimentation rate', 'e.s.r'], 'ESR is a general, non-specific marker that can rise with inflammation.', 'ESR একটি সাধারণ পরীক্ষা, যা শরীরে প্রদাহ থাকলে বাড়তে পারে; এটি নির্দিষ্ট কোনো রোগ বোঝায় না।'],
  ['tsh', 'thyroid', ['tsh', 'thyroid stimulating hormone', 's.tsh', 'serum tsh', 'tsh (ultrasensitive)', 'ultrasensitive tsh'], 'TSH is made by the pituitary gland and tells the thyroid how much hormone to produce.', 'TSH মস্তিষ্কের পিটুইটারি গ্রন্থি থেকে আসে এবং থাইরয়েডকে কতটা হরমোন তৈরি করতে হবে তা নির্দেশ করে।'],
  ['ft4', 'thyroid', ['ft4', 'free t4', 'free thyroxine', 'f t4', 's. ft4'], 'Free T4 is the unbound, active form of the main thyroid hormone.', 'Free T4 থাইরয়েডের প্রধান হরমোনের মুক্ত (সক্রিয়) অংশ।'],
  ['ft3', 'thyroid', ['ft3', 'free t3', 'free triiodothyronine'], 'Free T3 is the unbound form of the most active thyroid hormone.', 'Free T3 থাইরয়েডের সবচেয়ে সক্রিয় হরমোনের মুক্ত অংশ।'],
  ['t4', 'thyroid', ['t4', 'total t4', 'thyroxine', 'total thyroxine'], 'Total T4 measures all thyroxine in the blood, bound and unbound.', 'Total T4 রক্তে থাকা সব থাইরক্সিন (আবদ্ধ ও মুক্ত) মাপে।'],
  ['t3', 'thyroid', ['t3', 'total t3', 'triiodothyronine', 'total triiodothyronine'], 'Total T3 measures all triiodothyronine in the blood.', 'Total T3 রক্তে থাকা সব ট্রাইআয়োডোথাইরোনিন মাপে।'],
  ['lh', 'hormonal', ['lh', 'luteinizing hormone', 'luteinising hormone'], 'LH is a pituitary hormone that helps control ovulation and the menstrual cycle.', 'LH পিটুইটারি গ্রন্থির একটি হরমোন, যা ডিম্বস্ফোটন ও মাসিক চক্র নিয়ন্ত্রণে সাহায্য করে।'],
  ['fsh', 'hormonal', ['fsh', 'follicle stimulating hormone'], 'FSH is a pituitary hormone that helps eggs develop in the ovaries.', 'FSH পিটুইটারি গ্রন্থির একটি হরমোন, যা ডিম্বাশয়ে ডিম্বাণু বড় হতে সাহায্য করে।'],
  ['prolactin', 'hormonal', ['prolactin', 'prl', 's. prolactin', 'serum prolactin'], 'Prolactin is a hormone best known for milk production; it can also affect periods.', 'প্রোল্যাকটিন মূলত বুকের দুধ তৈরির হরমোন; এটি মাসিকের ওপরও প্রভাব ফেলতে পারে।'],
  ['testosterone_total', 'hormonal', ['testosterone', 'total testosterone', 'testosterone total', 's. testosterone'], 'Testosterone is an androgen hormone present in women in small amounts.', 'টেস্টোস্টেরন একটি অ্যান্ড্রোজেন হরমোন, যা নারীদের শরীরেও অল্প পরিমাণে থাকে।'],
  ['testosterone_free', 'hormonal', ['free testosterone'], 'Free testosterone is the portion of testosterone not bound to proteins.', 'Free টেস্টোস্টেরন হলো প্রোটিনের সাথে আবদ্ধ নয় এমন অংশ।'],
  ['estradiol', 'hormonal', ['estradiol', 'oestradiol', 'e2'], 'Estradiol is the main form of estrogen during the reproductive years.', 'ইস্ট্রাডিওল প্রজনন বয়সে ইস্ট্রোজেনের প্রধান রূপ।'],
  ['progesterone', 'hormonal', ['progesterone', 's. progesterone'], 'Progesterone rises after ovulation and helps prepare the lining of the uterus.', 'প্রোজেস্টেরন ডিম্বস্ফোটনের পরে বাড়ে এবং জরায়ুর আস্তরণ প্রস্তুত করতে সাহায্য করে।'],
  ['amh', 'hormonal', ['amh', 'anti mullerian hormone', 'anti-mullerian hormone', 'anti müllerian hormone'], 'AMH reflects the number of small follicles in the ovaries; it is not a fertility test on its own.', 'AMH ডিম্বাশয়ে ছোট ফলিকলের সংখ্যার একটি ইঙ্গিত দেয়; এটি একা কোনো উর্বরতা পরীক্ষা নয়।'],
  ['dheas', 'hormonal', ['dhea-s', 'dheas', 'dhea sulfate', 'dhea sulphate', 'dehydroepiandrosterone sulfate'], 'DHEA-S is an androgen mainly made by the adrenal glands.', 'DHEA-S মূলত অ্যাড্রিনাল গ্রন্থি থেকে তৈরি একটি অ্যান্ড্রোজেন।'],
  ['shbg', 'hormonal', ['shbg', 'sex hormone binding globulin'], 'SHBG is a protein that carries sex hormones in the blood.', 'SHBG একটি প্রোটিন, যা রক্তে যৌন হরমোন বহন করে।'],
  ['vitamin_d', 'vitamin_d', ['vitamin d', '25-oh vitamin d', '25 oh vitamin d', '25-hydroxy vitamin d', 'vit d', 'vitamin d3', '25(oh)d', 'vitamin d (25-oh)', 'total vitamin d'], 'This test measures 25-hydroxy vitamin D, the usual marker of vitamin D status.', 'এই পরীক্ষায় ২৫-হাইড্রক্সি ভিটামিন ডি মাপা হয়, যা শরীরে ভিটামিন ডি-এর অবস্থা বোঝার প্রচলিত উপায়।'],
  ['vitamin_b12', 'vitamin_b12', ['vitamin b12', 'vit b12', 'b12', 'cobalamin', 'cyanocobalamin', 'serum b12'], 'Vitamin B12 is needed to make red blood cells and keep nerves healthy.', 'ভিটামিন বি১২ লোহিত রক্তকণিকা তৈরি ও স্নায়ু সুস্থ রাখতে দরকার।'],
  ['folate', 'vitamin_b12', ['folate', 'folic acid', 'serum folate'], 'Folate is a B vitamin needed for making healthy cells.', 'ফোলেট একটি বি ভিটামিন, যা সুস্থ কোষ তৈরিতে দরকার।'],
  ['hba1c', 'hba1c', ['hba1c', 'hb a1c', 'glycated hemoglobin', 'glycated haemoglobin', 'glycosylated hemoglobin', 'a1c'], 'HbA1c reflects average blood sugar over roughly the past 2–3 months.', 'HbA1c গত প্রায় ২–৩ মাসের গড় রক্তে শর্করার মাত্রা প্রতিফলিত করে।'],
  ['glucose_fasting', 'glucose', ['fasting blood sugar', 'fbs', 'fasting glucose', 'fasting plasma glucose', 'fpg', 'blood glucose fasting', 'glucose fasting', 'plasma glucose (fasting)'], 'Fasting glucose is blood sugar measured after not eating for several hours.', 'খালি পেটে রক্তে শর্করা — কয়েক ঘণ্টা না খেয়ে থাকার পর মাপা হয়।'],
  ['glucose_random', 'glucose', ['random blood sugar', 'rbs', 'random glucose', 'random plasma glucose', 'blood glucose random'], 'Random glucose is blood sugar measured at any time of day.', 'র‍্যান্ডম ব্লাড সুগার — দিনের যেকোনো সময়ে মাপা রক্তে শর্করা।'],
  ['glucose_2h', 'glucose', ['2 hours after breakfast', '2habf', '2 hr abf', 'post prandial', 'postprandial', 'ppbs', '2h pg', '2 hours after 75g glucose', 'ogtt 2 hour', 'blood glucose 2 hours'], 'This is blood sugar measured about two hours after a meal or a glucose drink.', 'খাবার বা গ্লুকোজ পানীয় খাওয়ার প্রায় ২ ঘণ্টা পরে মাপা রক্তে শর্করা।'],
  ['insulin_fasting', 'glucose', ['fasting insulin', 'insulin fasting', 'serum insulin'], 'Fasting insulin measures the insulin level in blood after not eating.', 'ফাস্টিং ইনসুলিন — না খেয়ে থাকার পর রক্তে ইনসুলিনের মাত্রা।'],
  ['cholesterol_total', 'lipid', ['total cholesterol', 'cholesterol', 's. cholesterol', 'serum cholesterol', 'cholesterol total'], 'Total cholesterol is the overall amount of cholesterol carried in the blood.', 'মোট কোলেস্টেরল — রক্তে থাকা কোলেস্টেরলের সামগ্রিক পরিমাণ।'],
  ['ldl', 'lipid', ['ldl', 'ldl cholesterol', 'ldl-c', 'low density lipoprotein'], 'LDL cholesterol can build up in artery walls over time.', 'LDL কোলেস্টেরল সময়ের সাথে রক্তনালীর দেয়ালে জমতে পারে।'],
  ['hdl', 'lipid', ['hdl', 'hdl cholesterol', 'hdl-c', 'high density lipoprotein'], 'HDL cholesterol helps carry cholesterol away from the arteries.', 'HDL কোলেস্টেরল রক্তনালী থেকে কোলেস্টেরল সরিয়ে নিতে সাহায্য করে।'],
  ['triglycerides', 'lipid', ['triglycerides', 'triglyceride', 'tg', 's. triglyceride'], 'Triglycerides are a type of fat in the blood that is affected by recent meals.', 'ট্রাইগ্লিসারাইড রক্তের এক ধরনের চর্বি; সাম্প্রতিক খাবার এর মাত্রাকে প্রভাবিত করে।'],
  ['vldl', 'lipid', ['vldl', 'vldl cholesterol'], 'VLDL is a lipoprotein that mostly carries triglycerides.', 'VLDL একটি লাইপোপ্রোটিন, যা মূলত ট্রাইগ্লিসারাইড বহন করে।'],
  ['iron', 'iron', ['serum iron', 'iron', 's. iron'], 'Serum iron is the amount of iron circulating in the blood at the time of the test.', 'সিরাম আয়রন — পরীক্ষার সময় রক্তে কতটা আয়রন আছে।'],
  ['ferritin', 'iron', ['ferritin', 'serum ferritin', 's. ferritin'], 'Ferritin reflects the body\'s iron stores; it can also rise with inflammation.', 'ফেরিটিন শরীরের জমানো আয়রনের ইঙ্গিত দেয়; প্রদাহ থাকলেও এটি বাড়তে পারে।'],
  ['tibc', 'iron', ['tibc', 'total iron binding capacity'], 'TIBC shows how much iron the blood could carry.', 'TIBC দেখায় রক্ত কতটা আয়রন বহন করতে সক্ষম।'],
  ['transferrin_saturation', 'iron', ['transferrin saturation', 'tsat', 'iron saturation', '% saturation'], 'Transferrin saturation is the percentage of iron-carrying capacity in use.', 'ট্রান্সফেরিন স্যাচুরেশন — আয়রন বহন ক্ষমতার কত শতাংশ ব্যবহৃত হচ্ছে।'],
  ['creatinine', 'other', ['creatinine', 's. creatinine', 'serum creatinine'], 'Creatinine is a waste product cleared by the kidneys.', 'ক্রিয়েটিনিন একটি বর্জ্য পদার্থ, যা কিডনি শরীর থেকে বের করে দেয়।'],
  ['urea', 'other', ['urea', 'blood urea', 'bun', 'blood urea nitrogen'], 'Urea is a waste product from protein breakdown, cleared by the kidneys.', 'ইউরিয়া প্রোটিন ভাঙার বর্জ্য, যা কিডনি দিয়ে বের হয়।'],
  ['alt', 'other', ['alt', 'sgpt', 'alanine aminotransferase', 'alt (sgpt)', 's.g.p.t'], 'ALT (SGPT) is a liver enzyme.', 'ALT (SGPT) যকৃতের একটি এনজাইম।'],
  ['ast', 'other', ['ast', 'sgot', 'aspartate aminotransferase', 'ast (sgot)'], 'AST (SGOT) is an enzyme found in the liver and muscles.', 'AST (SGOT) যকৃত ও পেশিতে থাকা একটি এনজাইম।'],
  ['crp', 'other', ['crp', 'c-reactive protein', 'c reactive protein', 'hs-crp', 'hscrp'], 'CRP is a general marker that rises with inflammation or infection.', 'CRP একটি সাধারণ মার্কার, যা প্রদাহ বা সংক্রমণে বাড়ে।'],
  ['calcium', 'other', ['calcium', 'serum calcium', 's. calcium'], 'Calcium in blood is important for bones, nerves and muscles.', 'রক্তের ক্যালসিয়াম হাড়, স্নায়ু ও পেশির জন্য গুরুত্বপূর্ণ।'],
  ['sodium', 'other', ['sodium', 'na', 'na+', 's. sodium'], 'Sodium is an electrolyte that helps balance fluids in the body.', 'সোডিয়াম একটি ইলেক্ট্রোলাইট, যা শরীরে পানির ভারসাম্য রাখে।'],
  ['potassium', 'other', ['potassium', 'k', 'k+', 's. potassium'], 'Potassium is an electrolyte important for heart and muscle function.', 'পটাশিয়াম একটি ইলেক্ট্রোলাইট, যা হৃদযন্ত্র ও পেশির কাজে গুরুত্বপূর্ণ।'],
  ['urine_ph', 'urine', ['ph', 'reaction (ph)', 'urine ph', 'reaction'], 'Urine pH shows how acidic or alkaline the urine is.', 'প্রস্রাবের pH দেখায় প্রস্রাব কতটা অম্লীয় বা ক্ষারীয়।'],
  ['urine_specific_gravity', 'urine', ['specific gravity', 'sp. gravity', 'sp gravity', 'sg'], 'Specific gravity reflects how concentrated the urine is.', 'স্পেসিফিক গ্র্যাভিটি দেখায় প্রস্রাব কতটা ঘন।'],
  ['urine_protein', 'urine', ['protein', 'albumin', 'urine protein', 'urine albumin'], 'This checks for protein in the urine.', 'প্রস্রাবে প্রোটিন আছে কিনা তা দেখা হয়।'],
  ['urine_glucose', 'urine', ['sugar', 'glucose (urine)', 'urine sugar', 'urine glucose'], 'This checks for sugar in the urine.', 'প্রস্রাবে শর্করা আছে কিনা তা দেখা হয়।'],
  ['urine_pus_cells', 'urine', ['pus cells', 'pus cell', 'wbc (urine)', 'leucocytes', 'leukocytes'], 'Pus cells are white blood cells seen in urine under a microscope.', 'পাস সেল হলো অণুবীক্ষণে প্রস্রাবে দেখা শ্বেত রক্তকণিকা।'],
  ['urine_rbc', 'urine', ['rbc (urine)', 'red blood cells (urine)', 'urine rbc', 'r.b.c (urine)'], 'This counts red blood cells seen in urine under a microscope.', 'অণুবীক্ষণে প্রস্রাবে দেখা লোহিত রক্তকণিকার সংখ্যা।'],
  ['urine_epithelial', 'urine', ['epithelial cells', 'epithelial cell', 'epith. cells'], 'Epithelial cells are cells from the lining of the urinary tract or skin.', 'এপিথেলিয়াল সেল মূত্রনালী বা ত্বকের আস্তরণ থেকে আসা কোষ।'],
  ['urine_ketones', 'urine', ['ketones', 'ketone bodies', 'acetone'], 'Ketones can appear in urine when the body burns fat for energy.', 'শরীর শক্তির জন্য চর্বি ভাঙলে প্রস্রাবে কিটোন দেখা দিতে পারে।'],
  ['urine_nitrite', 'urine', ['nitrite', 'nitrites'], 'Nitrite in urine can be produced by some bacteria.', 'কিছু ব্যাকটেরিয়া প্রস্রাবে নাইট্রাইট তৈরি করতে পারে।'],
  ['urine_bilirubin', 'urine', ['bilirubin (urine)', 'urine bilirubin'], 'This checks for bilirubin, a breakdown product of red blood cells, in urine.', 'প্রস্রাবে বিলিরুবিন (লোহিত কণিকা ভাঙার উপজাত) আছে কিনা দেখা হয়।'],
];

export const LAB_TESTS = T.map(([code, category, aliases, en, bn]) => ({ code, category, aliases, en, bn }));
const BY_CODE = new Map(LAB_TESTS.map((t) => [t.code, t]));

export function normalizeName(s) {
  return String(s || '')
    .toLowerCase()
    .replace(/[–—]/g, '-')
    .replace(/[^a-z0-9%+\-\s().]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const ALIAS_INDEX = (() => {
  const exact = new Map();
  const phrases = [];
  for (const t of LAB_TESTS) {
    for (const a of t.aliases) {
      const n = normalizeName(a);
      if (!exact.has(n)) exact.set(n, t.code);
      if (n.length >= 4) phrases.push([n, t.code]);
    }
  }
  phrases.sort((x, y) => y[0].length - x[0].length);
  return { exact, phrases };
})();

export function matchTestCode(name, categoryHint) {
  const n = normalizeName(name).replace(/^(s|serum|blood|plasma)\.?\s+/, '').trim();
  if (!n) return null;
  if (ALIAS_INDEX.exact.has(n)) return disambiguate(ALIAS_INDEX.exact.get(n), categoryHint);
  const stripped = n.replace(/\(.*?\)/g, '').trim();
  if (ALIAS_INDEX.exact.has(stripped)) return disambiguate(ALIAS_INDEX.exact.get(stripped), categoryHint);
  for (const [phrase, code] of ALIAS_INDEX.phrases) {
    if (n === phrase || n.startsWith(phrase + ' ') || n.startsWith(phrase + '(')) return disambiguate(code, categoryHint);
  }
  return null;
}

function disambiguate(code, hint) {
  if (hint === 'urine') {
    if (code === 'glucose_random' || code === 'glucose_fasting') return 'urine_glucose';
    if (code === 'rbc') return 'urine_rbc';
    if (code === 'wbc') return 'urine_pus_cells';
  } else if (code && code.startsWith('urine_') && !['urine_specific_gravity', 'urine_pus_cells', 'urine_epithelial', 'urine_ketones', 'urine_nitrite'].includes(code) && hint && hint !== 'urine' && hint !== 'other') {
    return null;
  }
  return code;
}

export function testInfo(code) { return BY_CODE.get(code) || null; }

export function describe(code, lang) {
  const t = BY_CODE.get(code);
  if (!t) return null;
  return lang === 'bn' ? t.bn : t.en;
}

const UNIT_SYNONYMS = [
  [/^(g\/dl|gm\/dl|gm%|g%|gms\/dl|gm \/dl)$/i, 'g/dL'],
  [/^(mg\/dl|mg %|mg%)$/i, 'mg/dL'],
  [/^(ng\/ml)$/i, 'ng/mL'],
  [/^(pg\/ml)$/i, 'pg/mL'],
  [/^(nmol\/l)$/i, 'nmol/L'],
  [/^(pmol\/l)$/i, 'pmol/L'],
  [/^(mmol\/l)$/i, 'mmol/L'],
  [/^(µg\/dl|ug\/dl|mcg\/dl)$/i, 'µg/dL'],
  [/^(µiu\/ml|uiu\/ml|μiu\/ml|miu\/l|µu\/ml|uu\/ml|μu\/ml)$/i, 'mIU/L'],
  [/^(miu\/ml)$/i, 'mIU/mL'],
  [/^(iu\/l|u\/l)$/i, 'U/L'],
  [/^(fl|cu\.?\s?micron|µm3|cubic microns)$/i, 'fL'],
  [/^(pg)$/i, 'pg'],
  [/^(%|percent)$/i, '%'],
  [/^(mm\/hr|mm\/1st hr|mm\/1st hour|mm in 1st hr|mm\/h|mm in 1st hour)$/i, 'mm/hr'],
  [/^(10\^3\/µl|10\^3\/ul|x10\^3\/ul|×10³\/µl|10³\/µl|k\/µl|k\/ul|thou\/µl|thou\/ul|10\^9\/l|x10\^9\/l|×10⁹\/l|10⁹\/l|\/cumm \(x1000\)|10\*3\/ul)$/i, '10^3/µL'],
  [/^(10\^6\/µl|10\^6\/ul|x10\^6\/ul|×10⁶\/µl|10⁶\/µl|m\/µl|m\/ul|mill\/cumm|million\/cumm|10\^12\/l|x10\^12\/l|×10¹²\/l|10¹²\/l|10\*6\/ul)$/i, '10^6/µL'],
  [/^(\/cumm|\/cu mm|cells\/cumm|\/µl|\/ul|cells\/µl)$/i, '/µL'],
  [/^(\/hpf|per hpf|\/h\.p\.f)$/i, '/HPF'],
];

export function normalizeUnit(u) {
  if (u == null) return null;
  const s = String(u).trim().replace(/\s+/g, ' ');
  if (!s) return null;
  for (const [re, canon] of UNIT_SYNONYMS) if (re.test(s)) return canon;
  return s;
}

const CONVERSIONS = {
  glucose_fasting: { 'mmol/L': { 'mg/dL': 18.016 } },
  glucose_random: { 'mmol/L': { 'mg/dL': 18.016 } },
  glucose_2h: { 'mmol/L': { 'mg/dL': 18.016 } },
  vitamin_d: { 'nmol/L': { 'ng/mL': 1 / 2.496 } },
  hemoglobin: { 'g/L': { 'g/dL': 0.1 } },
  platelets: { '/µL': { '10^3/µL': 0.001 } },
  wbc: { '/µL': { '10^3/µL': 0.001 } },
};

export function convertForChart(code, value, unit, targetUnit) {
  const u = normalizeUnit(unit);
  const t = normalizeUnit(targetUnit);
  if (value == null || !isFinite(value)) return null;
  if (u === t) return { value, converted: false };
  const f = CONVERSIONS[code]?.[u]?.[t];
  if (f) return { value: Math.round(value * f * 1000) / 1000, converted: true };
  return null;
}

export function parseRefRange(text) {
  if (text == null) return { low: null, high: null };
  const s = String(text).replace(/[,]/g, '').replace(/[–—‒]/g, '-').replace(/\s+/g, ' ').trim();
  if (!s) return { low: null, high: null };
  const num = '(-?\\d+(?:\\.\\d+)?)';
  let m;
  if ((m = s.match(new RegExp(`^${num}\\s*(?:-|to)\\s*${num}\\b`, 'i')))) {
    const a = parseFloat(m[1]); const b = parseFloat(m[2]);
    if (a <= b) return { low: a, high: b };
    return { low: null, high: null };
  }
  if ((m = s.match(new RegExp(`^(?:<|≤|<=|less than|up to|upto|below)\\s*${num}\\b`, 'i')))) return { low: null, high: parseFloat(m[1]) };
  if ((m = s.match(new RegExp(`^(?:>|≥|>=|more than|greater than|above)\\s*${num}\\b`, 'i')))) return { low: parseFloat(m[1]), high: null };
  return { low: null, high: null };
}

export function parseStrictNumber(text) {
  if (text == null) return null;
  const s = String(text).trim();
  return /^[-+]?(\d+(\.\d+)?|\.\d+)$/.test(s) ? parseFloat(s) : null;
}

export function rangeStatus(value, low, high) {
  if (value == null || !isFinite(value)) return 'unknown';
  if (low == null && high == null) return 'unknown';
  if (low != null && value < low) return 'below';
  if (high != null && value > high) return 'above';
  return 'within';
}

export const PROMPT_REVIEW_RULES = [
  { code: 'hemoglobin', unit: 'g/dL', below: 7 },
  { code: 'platelets', unit: '10^3/µL', below: 50 },
  { code: 'glucose_fasting', unit: 'mg/dL', below: 54, above: 300 },
  { code: 'glucose_random', unit: 'mg/dL', below: 54, above: 300 },
  { code: 'glucose_2h', unit: 'mg/dL', below: 54, above: 300 },
  { code: 'glucose_fasting', unit: 'mmol/L', below: 3.0, above: 16.7 },
  { code: 'glucose_random', unit: 'mmol/L', below: 3.0, above: 16.7 },
  { code: 'potassium', unit: 'mmol/L', below: 3.0, above: 6.0 },
  { code: 'sodium', unit: 'mmol/L', below: 125, above: 155 },
];

export function needsPromptReview(code, value, unit) {
  const u = normalizeUnit(unit);
  for (const r of PROMPT_REVIEW_RULES) {
    if (r.code !== code || r.unit !== u || value == null) continue;
    if ((r.below != null && value < r.below) || (r.above != null && value > r.above)) return true;
  }
  return false;
}
