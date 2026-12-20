// GENERATED from core/ by scripts/sync-core.mjs — edit core/, not this copy.
// OvaCare AI — medicine & supplement identification and interaction screening.
// Pure ES module, deterministic, no network and no AI. Shared by the browser and the tests.
//
// Safety contract (tested in tests/medicine-safety.test.mjs):
//  * Identification and safety are separate. A name is "identified" only by an exact match to a
//    curated generic name/alias or to a brand listing with a recorded public source.
//  * A misspelling or partial name never auto-identifies: it produces suggestions the user confirms.
//  * Unknown products are NOT assessed. Any unassessed item makes the overall result
//    "insufficient information"; it can never become "no known interaction".
//  * "No known interaction found" is only shown when every item is identified, there are at least
//    two items, and no curated rule fires. It is labelled as limited to the checked rules.
//  * Nothing here gives dosing, clearance, or advice to start, stop or change a prescription.
//  * Brand listings are a small, manually checked sample. They are not an official DGDA register.

export const MED_SAFETY_VERSION = 'med-safety-2026-12-21.1';
export const BRAND_CHECKED_ON = '2026-12-20';

export const MED_SOURCES = Object.freeze({
  paracetamol: ['NHS · Paracetamol for adults', 'https://www.nhs.uk/medicines/paracetamol-for-adults/'],
  nsaid: ['NHS · Ibuprofen for adults', 'https://www.nhs.uk/medicines/ibuprofen-for-adults/'],
  thyroid: ['NHS · Levothyroxine', 'https://www.nhs.uk/medicines/levothyroxine/'],
  iron: ['NHS · Ferrous sulfate and other medicines', 'https://www.nhs.uk/medicines/ferrous-sulfate/taking-ferrous-sulfate-with-other-medicines-and-herbal-supplements/'],
  warfarin: ['NHS · Warfarin', 'https://www.nhs.uk/medicines/warfarin/'],
  vitd: ['NIH ODS · Vitamin D', 'https://ods.od.nih.gov/factsheets/VitaminD-HealthProfessional/'],
  pill: ['NHS · Combined pill', 'https://www.nhs.uk/contraception/methods-of-contraception/combined-pill/how-to-take-it/'],
  pop: ['NHS · Progestogen-only pill', 'https://www.nhs.uk/contraception/methods-of-contraception/progestogen-only-pill/how-to-take-it/'],
  biotin: ['FDA · Biotin interference with lab tests', 'https://www.fda.gov/medical-devices/in-vitro-diagnostics/biotin-interference-troponin-lab-tests-assays-subject-biotin-interference'],
  metformin: ['NHS · Metformin', 'https://www.nhs.uk/medicines/metformin/'],
  txa: ['NHS · Tranexamic acid', 'https://www.nhs.uk/medicines/tranexamic-acid/'],
  spiro: ['NHS · Spironolactone', 'https://www.nhs.uk/medicines/spironolactone/'],
  medexLetrozole: ['MedEx · Femara (letrozole) listing', 'https://medex.com.bd/brands/15174/femara-25-mg-tablet'],
  medexNapa: ['MedEx · Beximco brand listing (Napa range)', 'https://medex.com.bd/companies/14/beximco-pharmaceuticals-ltd/brands/n'],
  drugInternationalOramet: ['Drug International · Oramet product information', 'https://www.drug-international.com/en/products/914'],
  medexOrametSR: ['MedEx · Oramet-SR product information', 'https://medex.com.bd/brands/5465/oramet-sr-500-mg-sr-tablet'],
  medexMetformin: ['MedEx · Metformin brand listing', 'https://medex.com.bd/generics/734/metformin-hydrochloride/brand-names'],
  medexCalcium: ['MedEx · Calcium + vitamin D3 brand listing', 'https://medex.com.bd/generics/169/conventional-calcium-vitamin-d3/brand-names'],
  medexFeofol: ['MedEx · Ferrous sulfate + folic acid brand listing', 'https://medex.com.bd/generics/466/ferrous-sulfate-folic-acid/brand-names'],
  medexFeofolCl: ['MedEx · Feofol-CL listing', 'https://medex.com.bd/brands/13216/feofol-cl-50-mg-capsule'],
  medexFerofolZ: ['MedEx · Ferofol-Z listing', 'https://medex.com.bd/brands/13293/ferofol-z-150-mg-capsule'],
  medexThyroxine: ['MedEx · T4 (levothyroxine) listing', 'https://medex.com.bd/brands/21673/t4-50-mcg-tablet'],
  medexThyrotab: ['MedEx · Thyrotab listing', 'https://medex.com.bd/brands/16717/thyrotab-50-mcg-tablet'],
  thyroxListing: ['ePharma · Thyrox (Renata) listing', 'https://epharma.com.bd/en/medicines/hormonal-therapy/thyrox-50mcg-tablet-30pcs-4953'],
  letrozoleBrands: ['MedEasy · Letrozole brands in Bangladesh', 'https://medeasy.health/generic/Letrozole?page=2'],
});

// Ingredient knowledge. `cls` groups medicines that share risks. Text is short, factual and
// educational. `rx` marks prescription-only medicines that should never be self-started.
export const INGREDIENTS = Object.freeze({
  paracetamol: { name: 'Paracetamol', bn: 'প্যারাসিটামল', aliases: ['acetaminophen', 'paracetamol', 'paracetamole', 'প্যারাসিটামল'], cls: 'analgesic', uses: 'Pain and fever relief.', caution: 'Taking more than one paracetamol-containing product at once can lead to an overdose that harms the liver. Ask first if you have liver disease or drink alcohol heavily.', source: 'paracetamol' },
  ibuprofen: { name: 'Ibuprofen', bn: 'আইবুপ্রোফেন', aliases: ['ibuprofen', 'ibuprofene'], cls: 'nsaid', uses: 'Pain, inflammation and period pain (an NSAID).', caution: 'Ask first if you have a stomach ulcer, kidney disease, asthma worsened by painkillers, or are pregnant.', source: 'nsaid' },
  mefenamic_acid: { name: 'Mefenamic acid', bn: 'মেফেনামিক অ্যাসিড', aliases: ['mefenamic acid', 'mefenamic'], cls: 'nsaid', uses: 'Period pain and heavy periods (an NSAID).', caution: 'Shares the stomach, kidney and bleeding risks of other NSAIDs. Usually prescribed.', source: 'nsaid', rx: true },
  naproxen: { name: 'Naproxen', bn: 'ন্যাপ্রোক্সেন', aliases: ['naproxen'], cls: 'nsaid', uses: 'Pain and inflammation (an NSAID).', caution: 'Shares the stomach, kidney and bleeding risks of other NSAIDs.', source: 'nsaid' },
  aspirin: { name: 'Aspirin', bn: 'অ্যাসপিরিন', aliases: ['aspirin', 'acetylsalicylic acid'], cls: 'nsaid', uses: 'Low dose: prescribed to prevent clots. Higher dose: pain relief.', caution: 'Increases bleeding risk. Do not stop prescribed low-dose aspirin yourself.', source: 'nsaid' },
  caffeine: { name: 'Caffeine', bn: 'ক্যাফেইন', aliases: ['caffeine'], cls: 'stimulant', uses: 'Added to some combination painkillers.', caution: 'Count caffeine from tea, coffee and soft drinks too.', source: 'paracetamol' },
  tramadol: { name: 'Tramadol', bn: 'ট্রামাডল', aliases: ['tramadol', 'tramadol hydrochloride'], cls: 'opioid', uses: 'Prescription opioid painkiller.', caution: 'Prescription only. Can cause drowsiness and dependence; do not combine with alcohol or sleeping medicines without advice.', source: 'paracetamol', rx: true },
  metformin: { name: 'Metformin', bn: 'মেটফরমিন', aliases: ['metformin', 'metformin hydrochloride', 'metformin hcl', 'মেটফরমিন'], cls: 'antidiabetic', uses: 'Type 2 diabetes. Clinicians also prescribe it for insulin resistance in some women with PCOS.', caution: 'Prescription medicine. Ask about kidney problems. Long-term use can lower vitamin B12.', source: 'metformin', rx: true },
  levothyroxine: { name: 'Levothyroxine', bn: 'লেভোথাইরক্সিন', aliases: ['levothyroxine', 'levothyroxine sodium', 'thyroxine', 'l-thyroxine', 'eltroxin'], cls: 'thyroid', uses: 'Replaces thyroid hormone in an underactive thyroid (hypothyroidism).', caution: 'Usually taken on an empty stomach. Iron and calcium can reduce how much is absorbed.', source: 'thyroid', rx: true },
  letrozole: { name: 'Letrozole', bn: 'লেট্রোজোল', aliases: ['letrozole'], cls: 'aromatase_inhibitor', uses: 'Breast cancer treatment. Specialists also use it to induce ovulation in some women with PCOS.', caution: 'Prescription only and specialist-supervised. Can harm a developing baby, so it is not taken once pregnant.', source: 'medexLetrozole', rx: true, pregnancy: 'avoid' },
  clomiphene: { name: 'Clomiphene', bn: 'ক্লোমিফেন', aliases: ['clomiphene', 'clomifene', 'clomiphene citrate'], cls: 'ovulation', uses: 'Prescription medicine to induce ovulation.', caution: 'Specialist-supervised. Not for self-use.', source: 'medexLetrozole', rx: true, pregnancy: 'avoid' },
  ethinylestradiol: { name: 'Ethinylestradiol (oestrogen in the combined pill)', bn: 'ইথিনাইলএস্ট্রাডিওল', aliases: ['ethinylestradiol', 'ethinyl estradiol', 'combined pill', 'combined oral contraceptive', 'coc'], cls: 'oestrogen', uses: 'Hormonal contraception; clinicians also use the combined pill to regulate cycles in PCOS.', caution: 'Not suitable for everyone (for example, history of blood clots or migraine with aura). A clinician should check.', source: 'pill', rx: true },
  progestogen_only: { name: 'Progestogen-only pill', bn: 'প্রোজেস্টোজেন-শুধু পিল', aliases: ['progestogen only pill', 'mini pill', 'desogestrel', 'pop'], cls: 'progestogen', uses: 'Hormonal contraception.', caution: 'Missed-pill rules are strict; check the leaflet.', source: 'pop', rx: true },
  spironolactone: { name: 'Spironolactone', bn: 'স্পাইরোনোল্যাকটোন', aliases: ['spironolactone'], cls: 'antiandrogen', uses: 'Prescribed for some heart and fluid conditions; dermatologists also use it for unwanted hair and acne.', caution: 'Not usually recommended in pregnancy. Can raise potassium.', source: 'spiro', rx: true, pregnancy: 'avoid' },
  tranexamic_acid: { name: 'Tranexamic acid', bn: 'ট্রানেক্সামিক অ্যাসিড', aliases: ['tranexamic acid', 'tranexamic', 'txa'], cls: 'antifibrinolytic', uses: 'Reduces heavy menstrual bleeding.', caution: 'May not suit people with a history of blood clots.', source: 'txa', rx: true },
  warfarin: { name: 'Warfarin', bn: 'ওয়ারফারিন', aliases: ['warfarin'], cls: 'anticoagulant', uses: 'Prescription blood thinner.', caution: 'Many medicines, supplements and foods change its effect. Always check before adding anything.', source: 'warfarin', rx: true, pregnancy: 'avoid' },
  hydrochlorothiazide: { name: 'Thiazide diuretic (e.g. hydrochlorothiazide)', bn: 'থায়াজাইড ডাইইউরেটিক', aliases: ['hydrochlorothiazide', 'thiazide', 'bendroflumethiazide', 'indapamide'], cls: 'thiazide', uses: 'Blood pressure and fluid retention.', caution: 'Can raise blood calcium together with calcium/vitamin D supplements.', source: 'vitd', rx: true },
  iron: { name: 'Iron (ferrous sulfate / fumarate / carbonyl iron)', bn: 'আয়রন', aliases: ['iron', 'ferrous sulfate', 'ferrous sulphate', 'ferrous fumarate', 'carbonyl iron', 'ferrous', 'আয়রন'], cls: 'mineral', uses: 'Treats or prevents iron deficiency and anaemia.', caution: 'Tea, coffee and calcium reduce absorption. Keep away from children — iron overdose is dangerous.', source: 'iron' },
  folic_acid: { name: 'Folic acid', bn: 'ফলিক অ্যাসিড', aliases: ['folic acid', 'folate', 'ফলিক অ্যাসিড'], cls: 'vitamin', uses: 'Prevents folate deficiency; recommended before and in early pregnancy.', caution: 'Ask about dose if you take epilepsy medicines.', source: 'iron' },
  zinc: { name: 'Zinc', bn: 'জিংক', aliases: ['zinc', 'zinc sulfate', 'zinc sulphate'], cls: 'mineral', uses: 'Zinc deficiency.', caution: 'Iron and zinc can reduce each other’s absorption.', source: 'iron' },
  calcium: { name: 'Calcium', bn: 'ক্যালসিয়াম', aliases: ['calcium', 'calcium carbonate', 'coral calcium', 'calcium lactate gluconate', 'ক্যালসিয়াম'], cls: 'mineral', uses: 'Calcium deficiency and bone health.', caution: 'Reduces absorption of iron and levothyroxine if taken together.', source: 'thyroid' },
  vitamin_d: { name: 'Vitamin D3 (cholecalciferol)', bn: 'ভিটামিন ডি', aliases: ['vitamin d', 'vitamin d3', 'cholecalciferol', 'colecalciferol', 'ভিটামিন ডি'], cls: 'vitamin', uses: 'Vitamin D deficiency and bone health.', caution: 'More is not better — high doses can raise calcium. Use the dose your clinician advises.', source: 'vitd' },
  vitamin_b12: { name: 'Vitamin B12', bn: 'ভিটামিন বি১২', aliases: ['vitamin b12', 'b12', 'cyanocobalamin', 'methylcobalamin', 'mecobalamin'], cls: 'vitamin', uses: 'Vitamin B12 deficiency.', caution: 'Check the cause of a low B12 with a clinician.', source: 'metformin' },
  vitamin_k: { name: 'Vitamin K', bn: 'ভিটামিন কে', aliases: ['vitamin k', 'phytomenadione', 'phytonadione'], cls: 'vitamin', uses: 'Blood clotting.', caution: 'Changes the effect of warfarin.', source: 'warfarin' },
  biotin: { name: 'Biotin', bn: 'বায়োটিন', aliases: ['biotin', 'vitamin b7', 'vitamin h'], cls: 'vitamin', uses: 'Often sold for hair and nails.', caution: 'High doses can distort some blood test results (including thyroid tests).', source: 'biotin' },
  myo_inositol: { name: 'Myo-inositol', bn: 'মায়ো-ইনোসিটল', aliases: ['myo-inositol', 'myo inositol', 'inositol', 'd-chiro-inositol'], cls: 'supplement', uses: 'Supplement sometimes used in PCOS; evidence is limited.', caution: 'No interaction is listed in OvaCare’s sources; that does not prove safety. Tell your clinician you take it.', source: 'metformin', limited: true },
  st_johns_wort: { name: 'St John’s wort', bn: 'সেন্ট জনস ওয়ার্ট', aliases: ["st john's wort", 'st johns wort', 'st john wort', 'hypericum'], cls: 'herbal', uses: 'Herbal product sold for low mood.', caution: 'Interacts with many medicines, including hormonal contraception and warfarin.', source: 'pill' },
  potassium: { name: 'Potassium supplement', bn: 'পটাশিয়াম', aliases: ['potassium', 'potassium chloride', 'potassium citrate'], cls: 'mineral', uses: 'Low potassium.', caution: 'Only take if advised — too much potassium is dangerous.', source: 'spiro' },
});

// Bangladeshi brand listings checked by hand on BRAND_CHECKED_ON against the cited public pages.
// Each entry: [brand, form, strength text, [[ingredientId, strength]...], company or '', source].
const P = (brand, form, strength, ingredients, company, source, checkedOn = BRAND_CHECKED_ON, aliases = []) => ({ brand, form, strength, ingredients: ingredients.map(([id, s]) => ({ id, strength: s })), company, source, checkedOn, aliases });
export const BD_PRODUCTS = Object.freeze([
  P('Napa', 'Tablet', '500 mg', [['paracetamol', '500 mg']], 'Beximco Pharmaceuticals', 'medexNapa'),
  P('Napa One', 'Tablet', '1000 mg', [['paracetamol', '1000 mg']], 'Beximco Pharmaceuticals', 'medexNapa'),
  P('Napa Extend', 'Extended-release tablet', '665 mg', [['paracetamol', '665 mg']], 'Beximco Pharmaceuticals', 'medexNapa'),
  P('Napa Rapid', 'Tablet', '500 mg', [['paracetamol', '500 mg']], 'Beximco Pharmaceuticals', 'medexNapa'),
  P('Napa Extra', 'Tablet', '500 mg + 65 mg', [['paracetamol', '500 mg'], ['caffeine', '65 mg']], 'Beximco Pharmaceuticals', 'medexNapa'),
  P('N-MAX', 'Tablet', '200 mg + 500 mg', [['ibuprofen', '200 mg'], ['paracetamol', '500 mg']], 'Beximco Pharmaceuticals', 'medexNapa'),
  P('NapaDol', 'Tablet', '325 mg + 37.5 mg', [['paracetamol', '325 mg'], ['tramadol', '37.5 mg']], 'Beximco Pharmaceuticals', 'medexNapa'),
  P('Comet', 'Tablet', '500 mg', [['metformin', '500 mg']], 'Square Pharmaceuticals', 'medexMetformin'),
  P('Comet', 'Tablet', '850 mg', [['metformin', '850 mg']], 'Square Pharmaceuticals', 'medexMetformin'),
  P('Comet XR', 'Extended-release tablet', '500 mg', [['metformin', '500 mg']], 'Square Pharmaceuticals', 'medexMetformin'),
  P('Comet XR', 'Extended-release tablet', '1000 mg', [['metformin', '1000 mg']], 'Square Pharmaceuticals', 'medexMetformin'),
  P('Oramet', 'Tablet', '500 mg', [['metformin', '500 mg']], 'Drug International Ltd.', 'drugInternationalOramet', '2026-12-21', ['ওরামেট', 'অরামেট']),
  P('Oramet', 'Tablet', '850 mg', [['metformin', '850 mg']], 'Drug International Ltd.', 'drugInternationalOramet', '2026-12-21', ['ওরামেট', 'অরামেট']),
  P('Oramet-SR', 'Sustained-release tablet', '500 mg', [['metformin', '500 mg']], 'Drug International Ltd.', 'medexOrametSR', '2026-12-21', ['ওরামেট এসআর', 'অরামেট এসআর']),
  P('Oramet-SR', 'Sustained-release tablet', '1000 mg', [['metformin', '1000 mg']], 'Drug International Ltd.', 'medexOrametSR', '2026-12-21', ['ওরামেট এসআর', 'অরামেট এসআর']),
  P('Thyrox', 'Tablet', '12.5 mcg', [['levothyroxine', '12.5 mcg']], 'Renata', 'thyroxListing'),
  P('Thyrox', 'Tablet', '25 mcg', [['levothyroxine', '25 mcg']], 'Renata', 'thyroxListing'),
  P('Thyrox', 'Tablet', '50 mcg', [['levothyroxine', '50 mcg']], 'Renata', 'thyroxListing'),
  P('T4', 'Tablet', '50 mcg', [['levothyroxine', '50 mcg']], '', 'medexThyroxine'),
  P('Thyrotab', 'Tablet', '50 mcg', [['levothyroxine', '50 mcg']], '', 'medexThyrotab'),
  P('Calbo-D', 'Tablet', '500 mg + 200 IU', [['calcium', '500 mg'], ['vitamin_d', '200 IU']], 'Square Pharmaceuticals', 'medexCalcium'),
  P('Calbo-D Vita', 'Effervescent tablet', '600 mg calcium + 400 IU', [['calcium', '600 mg'], ['vitamin_d', '400 IU']], 'Square Pharmaceuticals', 'medexCalcium'),
  P('Femara', 'Tablet', '2.5 mg', [['letrozole', '2.5 mg']], 'Novartis (Bangladesh)', 'letrozoleBrands'),
  P('Femzole', 'Tablet', '2.5 mg', [['letrozole', '2.5 mg']], 'Beximco Pharmaceuticals', 'letrozoleBrands'),
  P('Letrogen', 'Tablet', '2.5 mg', [['letrozole', '2.5 mg']], 'Ibn Sina Pharmaceuticals', 'letrozoleBrands'),
  P('Loreta', 'Tablet', '2.5 mg', [['letrozole', '2.5 mg']], 'Popular Pharmaceuticals', 'letrozoleBrands'),
  P('Feofol', 'Timed-release capsule', '150 mg + 0.5 mg', [['iron', 'ferrous sulfate 150 mg'], ['folic_acid', '0.5 mg']], 'Eskayef Pharmaceuticals', 'medexFeofol'),
  P('Feofol-CL', 'Capsule', '50 mg + 0.5 mg', [['iron', 'carbonyl iron 50 mg'], ['folic_acid', '0.5 mg']], '', 'medexFeofolCl'),
  P('Ferofol-Z', 'Timed-release capsule', '150 mg + 0.5 mg + 61.8 mg', [['iron', 'ferrous sulfate 150 mg'], ['folic_acid', '0.5 mg'], ['zinc', 'zinc sulfate 61.8 mg']], '', 'medexFerofolZ'),
]);

// Curated rules. level: 'interaction' (potential interaction detected) or 'precaution'.
const R = (ids, level, title, detail, action, source) => ({ ids, level, title, detail, action, source });
export const MED_RULES = Object.freeze([
  R(['levothyroxine', 'iron'], 'interaction', 'Levothyroxine + iron', 'Iron can reduce how much levothyroxine your body absorbs.', 'Ask a pharmacist how far apart to take them. Do not change your thyroid dose yourself.', 'thyroid'),
  R(['levothyroxine', 'calcium'], 'interaction', 'Levothyroxine + calcium', 'Calcium can reduce levothyroxine absorption.', 'Ask a pharmacist about timing before taking them together.', 'thyroid'),
  R(['levothyroxine', 'st_johns_wort'], 'interaction', 'Levothyroxine + St John’s wort', 'This herbal product may affect thyroid treatment.', 'Discuss with your pharmacist before starting it.', 'thyroid'),
  R(['levothyroxine', 'biotin'], 'precaution', 'Biotin and thyroid blood tests', 'Biotin can make some thyroid test results look wrong.', 'Tell the laboratory and your clinician you take biotin before a blood test.', 'biotin'),
  ...['ibuprofen', 'mefenamic_acid', 'naproxen', 'aspirin'].map((id) => R(['warfarin', id], 'interaction', 'Warfarin + ' + INGREDIENTS[id].name, 'This combination can increase bleeding risk.', 'Get pharmacist or prescriber advice before taking this painkiller. Do not stop warfarin yourself.', 'warfarin')),
  R(['warfarin', 'paracetamol'], 'precaution', 'Warfarin + paracetamol', 'Regular paracetamol can change warfarin’s effect for some people.', 'Occasional use is common, but tell your anticoagulation clinic if you take it regularly.', 'paracetamol'),
  R(['warfarin', 'vitamin_k'], 'interaction', 'Warfarin + vitamin K', 'Vitamin K supplements change how warfarin works.', 'Speak to your anticoagulation clinic before starting or stopping it.', 'warfarin'),
  R(['warfarin', 'st_johns_wort'], 'interaction', 'Warfarin + St John’s wort', 'St John’s wort can interfere with warfarin.', 'Contact your pharmacist or anticoagulation clinic first.', 'warfarin'),
  R(['ethinylestradiol', 'st_johns_wort'], 'interaction', 'Combined pill + St John’s wort', 'St John’s wort can make hormonal contraception less effective.', 'Ask a pharmacist or contraception clinician promptly about extra protection.', 'pill'),
  R(['progestogen_only', 'st_johns_wort'], 'interaction', 'Progestogen-only pill + St John’s wort', 'St John’s wort can interfere with hormonal contraception.', 'Ask a pharmacist or contraception clinician promptly.', 'pop'),
  R(['ethinylestradiol', 'tranexamic_acid'], 'interaction', 'Combined pill + tranexamic acid', 'Both can raise the risk of blood clots; NHS lists oestrogen medicines as not mixing well with tranexamic acid.', 'Check with the prescriber before using them together.', 'txa'),
  R(['spironolactone', 'potassium'], 'interaction', 'Spironolactone + potassium', 'Together they can raise potassium to a dangerous level.', 'Only take potassium if your prescriber has advised it.', 'spiro'),
  R(['hydrochlorothiazide', 'calcium'], 'precaution', 'Thiazide diuretic + calcium', 'The combination can raise blood calcium in some people.', 'Ask whether the supplement and monitoring are right for you.', 'vitd'),
  R(['hydrochlorothiazide', 'vitamin_d'], 'precaution', 'Thiazide diuretic + vitamin D', 'The combination may raise blood calcium, particularly in susceptible people.', 'Ask whether the supplement and monitoring are right for you.', 'vitd'),
  R(['iron', 'calcium'], 'precaution', 'Iron + calcium', 'Calcium reduces iron absorption when taken at the same time.', 'Ask a pharmacist whether to take them at different times of day.', 'iron'),
  R(['iron', 'zinc'], 'precaution', 'Iron + zinc', 'Iron and zinc can reduce each other’s absorption.', 'Combination products are designed for this; if taking separately, ask about timing.', 'iron'),
  R(['metformin', 'vitamin_b12'], 'precaution', 'Metformin and vitamin B12', 'Long-term metformin can lower vitamin B12. This is not a warning against taking B12.', 'Ask whether B12 monitoring is right for you.', 'metformin'),
]);

const NSAIDS = ['ibuprofen', 'mefenamic_acid', 'naproxen', 'aspirin'];

// ---------------------------------------------------------------- text helpers
const BN_DIGITS = { '০': '0', '১': '1', '২': '2', '৩': '3', '৪': '4', '৫': '5', '৬': '6', '৭': '7', '৮': '8', '৯': '9' };
const FORM_WORDS = /\b(tablets?|tabs?|capsules?|caps?|syrup|suspension|susp|injection|inj|drops?|strip|pcs|pot|box|film coated)\b/g;
export function normalizeName(text) {
  return String(text ?? '').normalize('NFC').toLowerCase()
    .replace(/[০-৯]/g, (d) => BN_DIGITS[d])
    .replace(/[’‘`´]/g, "'")
    .replace(/(?<!\d)\.|\.(?!\d)/g, ' ').replace(/[_,;:()\[\]{}"/\\|+]+/g, ' ')
    .replace(/(\d)\s*(mg|mcg|µg|iu|gm|g|ml)\b/g, '$1 ')
    .replace(FORM_WORDS, ' ')
    .replace(/\s+/g, ' ').trim();
}
function splitStrength(norm) {
  const standalone = /(?<![a-z\u0980-\u09ff\d.])\d+(?:\.\d+)?(?![a-z\u0980-\u09ff\d])/g; // keep "b12", "d3"
  const nums = (norm.match(standalone) || []).map(Number);
  const name = norm.replace(standalone, ' ').replace(/\s+/g, ' ').trim();
  return { name, nums };
}
const key = (s) => s.replace(/[\s'-]/g, '');

export function editDistance(a, b, max = 3) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 0; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const c = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + c);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  }
  return d[a.length][b.length];
}

// Search index: one entry per brand name (grouping strengths) and per generic alias.
const INDEX = (() => {
  const out = [];
  const brands = new Map();
  for (const p of BD_PRODUCTS) { const k = key(normalizeName(p.brand)); if (!brands.has(k)) brands.set(k, []); brands.get(k).push(p); }
  for (const [k, variants] of brands) { for (const alias of new Set([k,...variants.flatMap(p=>p.aliases.map(a=>key(normalizeName(a))))])) out.push({ k:alias, kind:'brand', label:variants[0].brand, variants }); }
  for (const [id, ing] of Object.entries(INGREDIENTS)) {
    for (const a of new Set([ing.name, ...ing.aliases])) out.push({ k: key(splitStrength(normalizeName(a)).name), kind: 'generic', label: ing.name, id });
  }
  return out.filter((e) => e.k);
})();

function genericCandidate(id) {
  const ing = INGREDIENTS[id];
  return { kind: 'generic', label: ing.name, ingredients: [{ id, strength: '' }], source: ing.source, company: '', form: '', strength: '' };
}
function brandCandidate(entry, nums) {
  let v = entry.variants;
  let strengthNote = '';
  if (nums.length) {
    const hit = v.filter((p) => nums.every((n) => (p.strength.match(/\d+(?:\.\d+)?/g) || []).map(Number).includes(n)));
    if (hit.length) v = hit; else strengthNote = 'The strength you typed is not in OvaCare’s checked listing for this brand. Check the pack.';
  }
  const p = v[0];
  const sameIngredients = v.every((x) => x.ingredients.map((i) => i.id).join() === p.ingredients.map((i) => i.id).join());
  return {
    kind: 'brand', label: p.brand, company: p.company, form: v.length === 1 ? p.form : v.map((x) => x.form).filter((f, i, a) => a.indexOf(f) === i).join(' / '),
    strength: v.length === 1 ? p.strength : 'Strengths listed: ' + v.map((x) => x.strength).join(', '),
    ingredients: sameIngredients ? p.ingredients.map((i) => ({ id: i.id, strength: v.length === 1 ? i.strength : '' })) : null,
    variants: v, source: p.source, strengthNote, checkedOn: p.checkedOn || BRAND_CHECKED_ON,
  };
}

/**
 * Identify one typed medicine name.
 * status: 'empty' | 'invalid' | 'identified' | 'choose' (several exact/partial names — user picks)
 *         | 'suggest' (possible misspelling — user must confirm) | 'not_found'
 */
export function identifyMedicine(query) {
  const raw = String(query ?? '');
  if (!raw.trim()) return { status: 'empty', query: raw, candidates: [] };
  if (raw.length > 80 || !/[a-z\u0980-\u09ff]{2,}/i.test(raw)) return { status: 'invalid', query: raw, candidates: [] };
  const { name, nums } = splitStrength(normalizeName(raw));
  const k = key(name);
  if (k.length < 2) return { status: 'invalid', query: raw, candidates: [] };
  const toCand = (e) => (e.kind === 'brand' ? brandCandidate(e, nums) : genericCandidate(e.id));
  const dedupe = (list) => { const seen = new Set(); return list.filter((c) => { const s = c.kind + c.label + (c.strength || ''); if (seen.has(s)) return false; seen.add(s); return true; }); };

  const exact = dedupe(INDEX.filter((e) => e.k === k).map(toCand));
  if (exact.length === 1 && exact[0].strengthNote) return { status: 'not_found', query: raw, reason: 'strength_mismatch', candidates: [] };
  if (exact.length === 1 && exact[0].ingredients) return { status: 'identified', query: raw, confidence: 'exact', candidates: exact };
  if (exact.length === 1) return { status: 'choose', query: raw, reason: 'strength', candidates: exact[0].variants.map((p) => brandCandidate({ variants: [p] }, [])) };
  if (exact.length > 1) return { status: 'choose', query: raw, reason: 'multiple', candidates: exact };

  if (k.length >= 3) {
    const partial = dedupe(INDEX.filter((e) => e.k.startsWith(k) || (k.length >= 5 && e.k.includes(k))).map(toCand)).slice(0, 6);
    if (partial.length) return { status: 'choose', query: raw, reason: 'partial', candidates: partial };
  }
  const limit = k.length >= 7 ? 2 : k.length >= 4 ? 1 : 0;
  if (limit) {
    const scored = INDEX.map((e) => ({ e, d: editDistance(k, e.k, limit) })).filter((x) => x.d <= limit).sort((a, b) => a.d - b.d);
    const near = dedupe(scored.map((x) => toCand(x.e))).slice(0, 4);
    if (near.length) return { status: 'suggest', query: raw, candidates: near };
  }
  return { status: 'not_found', query: raw, candidates: [] };
}

/**
 * Screen a list of items. Each item: { label, identified: boolean, ingredients?: [{id}] }.
 * context: { pregnant?: boolean, kidney?: boolean, liver?: boolean } — only what the user ticked.
 */
export function assessMedicines(items, context = {}) {
  const list = (items || []).filter(Boolean);
  const known = list.filter((i) => i.identified && i.ingredients?.length);
  const unknown = list.filter((i) => !(i.identified && i.ingredients?.length));
  const owners = new Map();
  for (const item of known) for (const { id } of item.ingredients) { if (!owners.has(id)) owners.set(id, []); if (!owners.get(id).includes(item.label)) owners.get(id).push(item.label); }
  const present = new Set(owners.keys());
  const findings = [];

  for (const [id, labels] of owners) if (labels.length > 1) {
    findings.push({ level: 'interaction', kind: 'duplicate', title: 'Same ingredient in more than one product: ' + INGREDIENTS[id].name, detail: labels.join(' and ') + ' both contain ' + INGREDIENTS[id].name.toLowerCase() + '. Taking them together can mean taking too much.', action: 'Do not combine them unless a pharmacist or doctor has told you to. Check the total daily amount on each label.', source: INGREDIENTS[id].source, items: labels });
  }
  const nsaids = NSAIDS.filter((id) => present.has(id));
  if (nsaids.length > 1 && !nsaids.includes('aspirin')) findings.push({ level: 'interaction', kind: 'class', title: 'More than one anti-inflammatory painkiller (NSAID)', detail: nsaids.map((id) => INGREDIENTS[id].name).join(' and ') + ' are both NSAIDs. Together they raise the risk of stomach bleeding and kidney problems.', action: 'Ask a pharmacist before taking more than one.', source: 'nsaid' });
  if (nsaids.includes('aspirin') && nsaids.length > 1) findings.push({ level: 'interaction', kind: 'class', title: 'Aspirin with another NSAID', detail: 'Combining aspirin with another anti-inflammatory raises bleeding risk and may reduce the protective effect of low-dose aspirin.', action: 'Ask a pharmacist before combining. Do not stop prescribed aspirin yourself.', source: 'nsaid' });
  for (const r of MED_RULES) if (r.ids.every((id) => present.has(id))) findings.push({ ...r, kind: 'rule' });

  if (context.pregnant) for (const id of present) if (INGREDIENTS[id].pregnancy === 'avoid' || INGREDIENTS[id].cls === 'nsaid') findings.push({ level: 'review', kind: 'context', title: INGREDIENTS[id].name + ' and pregnancy', detail: INGREDIENTS[id].cls === 'nsaid' ? 'Anti-inflammatory painkillers are generally avoided in pregnancy unless a doctor advises them.' : 'Sources advise against this medicine in pregnancy.', action: 'Talk to the prescriber or a pharmacist before your next dose. Do not stop a prescribed medicine without advice.', source: INGREDIENTS[id].source });
  if (context.kidney) for (const id of present) if (id === 'metformin' || INGREDIENTS[id].cls === 'nsaid' || id === 'spironolactone' || id === 'potassium') findings.push({ level: 'review', kind: 'context', title: INGREDIENTS[id].name + ' and kidney problems', detail: 'This medicine may need a different dose or may not be suitable with reduced kidney function.', action: 'Ask the prescriber or pharmacist to review it.', source: INGREDIENTS[id].source });
  if (context.liver && present.has('paracetamol')) findings.push({ level: 'review', kind: 'context', title: 'Paracetamol and liver disease', detail: 'People with liver problems may need a lower paracetamol dose.', action: 'Ask a doctor or pharmacist what is safe for you.', source: 'paracetamol' });

  const has = (lvl) => findings.some((f) => f.level === lvl);
  let state;
  if (!list.length) state = 'empty';
  else if (has('interaction')) state = 'interaction';
  else if (has('review')) state = 'review';
  else if (unknown.length) state = 'insufficient';
  else if (has('precaution')) state = 'precaution';
  else if (known.length < 2) state = 'single';
  else state = 'none_found';

  const order = { interaction: 0, review: 1, precaution: 2 };
  findings.sort((a, b) => order[a.level] - order[b.level]);
  return { state, findings, unknown: unknown.map((i) => i.label), assessed: known.map((i) => i.label), rulesChecked: MED_RULES.length + 3, version: MED_SAFETY_VERSION };
}

export const STATE_TEXT = Object.freeze({
  empty: { label: 'Add a medicine', tone: 'neutral', text: 'Type the name on the strip or bottle — brand or generic.' },
  single: { label: 'Product identified', tone: 'neutral', text: 'Add every other medicine or supplement you take to check for interactions.' },
  none_found: { label: 'No known interaction found in checked sources', tone: 'neutral', text: 'OvaCare checks a limited set of interaction rules. This is not a safety clearance — a pharmacist can do a full check.' },
  precaution: { label: 'Precaution required', tone: 'caution', text: 'Nothing here means stop. Read each precaution and ask a pharmacist about timing or monitoring.' },
  insufficient: { label: 'Insufficient information', tone: 'caution', text: 'At least one item could not be identified, so it was not checked. The result is incomplete.' },
  review: { label: 'Professional review recommended', tone: 'warning', text: 'Something in your selection needs a doctor or pharmacist to look at it.' },
  interaction: { label: 'Potential interaction detected', tone: 'warning', text: 'Ask a pharmacist or your prescriber before taking these together. Do not stop a prescribed medicine on your own.' },
});
