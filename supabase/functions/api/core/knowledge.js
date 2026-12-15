// GENERATED from core/ by scripts/sync-core.mjs — edit core/, not this copy.
// OvaCare AI — curated knowledge base for grounded AI answers (retrieval-augmented generation).
// Each entry is a short plain-language summary written by the OvaCare team from the named source.
// Entries are retrieved deterministically (keyword scoring, EN/BN/Banglish synonyms) and given to
// the model as numbered references; the model cites them as [K1], [K2]. Nothing here is a
// diagnosis or dosing advice. Status: team-reviewed, awaiting clinician review (see docs).

export const KB_VERSION = 'kb-2026-12-14.1';

const S = {
  who_pcos: { title: 'WHO fact sheet: Polycystic ovary syndrome (2026)', url: 'https://www.who.int/news-room/fact-sheets/detail/polycystic-ovary-syndrome' },
  pcos2023: { title: '2023 International Evidence-based PCOS Guideline (Teede et al., Hum Reprod 2023)', url: 'https://doi.org/10.1093/humrep/dead156' },
  pcos_alg: { title: '2023 PCOS Guideline, Algorithm 1 (MCHRI)', url: 'https://mchri.org.au/wp-content/uploads/2023/10/Algorithm1-1.pdf' },
  mchri: { title: 'MCHRI International PCOS/PMOS Guideline', url: 'https://www.monash.edu/medicine/mchri/pcos/guideline' },
  figo: { title: 'FIGO normal and abnormal uterine bleeding systems, 2018 (Munro et al.)', url: 'https://doi.org/10.1002/ijgo.12666' },
  ada: { title: 'ADA Standards of Care in Diabetes—2026, Section 2', url: 'https://doi.org/10.2337/dc26-S002' },
  nhs_heavy: { title: 'NHS: Heavy periods', url: 'https://www.nhs.uk/conditions/heavy-periods/' },
  nhs_pain: { title: 'NHS: Period pain', url: 'https://www.nhs.uk/conditions/period-pain/' },
  nhs_irregular: { title: 'NHS: Irregular periods', url: 'https://www.nhs.uk/conditions/irregular-periods/' },
  nhs_thyroid: { title: 'NHS: Underactive thyroid', url: 'https://www.nhs.uk/conditions/underactive-thyroid-hypothyroidism/' },
  nhs_ectopic: { title: 'NHS: Ectopic pregnancy', url: 'https://www.nhs.uk/conditions/ectopic-pregnancy/' },
  nhs_preeclampsia: { title: 'NHS: Pre-eclampsia', url: 'https://www.nhs.uk/conditions/pre-eclampsia/' },
  nhs_vitd: { title: 'NHS: Vitamin D', url: 'https://www.nhs.uk/conditions/vitamins-and-minerals/vitamin-d/' },
  who_anaemia: { title: 'WHO fact sheet: Anaemia', url: 'https://www.who.int/news-room/fact-sheets/detail/anaemia' },
  who_activity: { title: 'WHO fact sheet: Physical activity', url: 'https://www.who.int/news-room/fact-sheets/detail/physical-activity' },
  lancet_pmos: { title: 'PCOS renamed PMOS — international consensus, The Lancet, 12 May 2026 (summary: AAFP)', url: 'https://www.aafp.org/afp/afp-community-blog/pcos-gets-a-new-name-polyendocrine-metabolic-ovarian-syndrome-pmos' },
};

export const KNOWLEDGE = [
  { id: 'pcos-what', src: 'who_pcos', k: 'pcos pmos polycystic what is cause causes symptoms common পিসিওএস pcos ki',
    text: 'PCOS is a common hormonal condition: WHO estimates it affects about 10–13% of women of reproductive age, and many are undiagnosed. Common features are irregular or absent periods, excess facial or body hair, acne or oily skin and difficulty conceiving. It is a long-term condition linked to insulin resistance, type 2 diabetes and weight gain. There is no cure, but symptoms can be managed.' },
  { id: 'pcos-name', src: 'lancet_pmos', k: 'pmos new name rename renamed polyendocrine metabolic ovarian syndrome pcos name',
    text: 'In May 2026 an international consensus published in The Lancet renamed PCOS to polyendocrine metabolic ovarian syndrome (PMOS). The condition and its care have not changed; the new name stresses that it involves several hormone systems and metabolism, not ovarian cysts. Both names will be used for some years.' },
  { id: 'pcos-diagnosis', src: 'pcos_alg', k: 'diagnosis diagnose criteria rotterdam test tests confirm how know pcos ultrasound amh testosterone nirnoy',
    text: 'Under the 2023 international guideline, adults are diagnosed when two of three features are present after other causes are excluded: irregular cycles, clinical or biochemical androgen excess (for example unwanted coarse hair or raised testosterone), and polycystic ovaries on ultrasound or a raised AMH. Clinicians usually check TSH, prolactin, 17-OH progesterone and FSH to rule out other causes. Ultrasound and AMH are not used for diagnosis within 8 years of the first period. Only a clinician can diagnose PCOS.' },
  { id: 'cycle-irregular', src: 'pcos_alg', k: 'irregular cycle late period long cycle short cycle regular normal cycle length days missed period মাসিক অনিয়মিত period late onimiyoto masik deri',
    text: 'For adults more than 3 years after their first period, the PCOS guideline describes cycles shorter than 21 days, longer than 35 days, or fewer than 8 periods a year as irregular. Any single cycle longer than 90 days is also irregular. In the first year after the first period, irregular cycles are a normal part of puberty. Irregular cycles have many causes, including stress, thyroid problems, high prolactin, weight change and pregnancy.' },
  { id: 'cycle-normal', src: 'figo', k: 'normal cycle variation regular period how long bleeding days duration frequency স্বাভাবিক মাসিক',
    text: 'FIGO describes normal cycles as 24–38 days apart, bleeding for up to 8 days, with the shortest and longest cycles usually differing by no more than about 7–9 days. Bleeding for longer than 8 days, or between periods, is worth discussing with a clinician.' },
  { id: 'heavy-periods', src: 'nhs_heavy', k: 'heavy period heavy bleeding clots flow pad soaking anemia অতিরিক্ত রক্তপাত beshi rokto heavy flow',
    text: 'See a doctor if heavy periods affect daily life, have lasted for some time, come with severe pain, or if you bleed between periods or after sex. Very heavy bleeding (for example soaking a pad every hour), large clots with dizziness, or fainting need urgent care.' },
  { id: 'period-pain', src: 'nhs_pain', k: 'period pain cramps cramp dysmenorrhea pelvic pain belly pain মাসিকের ব্যথা pet betha period betha',
    text: 'Period pain is common. Heat on the lower belly, gentle movement and rest can help. See a doctor if pain is severe, is getting worse, disrupts daily life, or comes with heavy bleeding, pain during sex or bleeding between periods. Sudden severe pain, or pain with a possible pregnancy, needs urgent care.' },
  { id: 'lifestyle-pcos', src: 'pcos2023', k: 'diet food exercise lifestyle weight lose weight eat khabar কী খাব workout activity pcos diet',
    text: 'The 2023 guideline recommends healthy eating and regular physical activity for everyone with PCOS, whatever their weight, and says no single diet is proven better than another. Benefits can come even without weight loss. It warns against extreme or restrictive diets and weight stigma.' },
  { id: 'activity', src: 'who_activity', k: 'exercise walking how much activity minutes week hata byayam ব্যায়াম',
    text: 'WHO recommends adults do at least 150–300 minutes of moderate activity a week (such as brisk walking), or 75–150 minutes of vigorous activity, plus muscle-strengthening on 2 or more days. Any movement is better than none.' },
  { id: 'bd-food', src: 'pcos2023', k: 'bangladesh food rice bhat dal fish vegetables affordable cheap budget meal plan breakfast khabar ভাত ডাল মাছ',
    text: 'Affordable Bangladeshi meals can fit PCOS guidance: smaller portions of rice with more dal, vegetables (shak, lau, potol), fish or eggs, and fruit such as guava or amra; whole-wheat ruti instead of extra rice; and fewer sweets, sugary tea and fried snacks. This follows the guideline’s general healthy-eating advice; it is not a special PCOS diet.' },
  { id: 'glucose', src: 'ada', k: 'blood sugar glucose hba1c diabetes prediabetes fasting sugar ডায়াবেটিস shugar test',
    text: 'ADA uses HbA1c 5.7–6.4% or fasting glucose 100–125 mg/dL (5.6–6.9 mmol/L) to describe prediabetes, and HbA1c 6.5% or higher, or fasting glucose 126 mg/dL (7.0 mmol/L) or higher, for diabetes, confirmed by repeat testing. People with PCOS are advised to have blood sugar checked at diagnosis and every 1–3 years.' },
  { id: 'thyroid', src: 'nhs_thyroid', k: 'thyroid tsh t4 hypothyroid underactive thyroid test থাইরয়েড',
    text: 'An underactive thyroid can cause tiredness, weight gain, feeling cold and changes to periods. It is checked with a TSH blood test, often with free T4. Reference ranges differ between laboratories, so results should be interpreted by a clinician.' },
  { id: 'anaemia', src: 'who_anaemia', k: 'anemia anaemia hemoglobin haemoglobin hb low blood iron tired weakness রক্তশূন্যতা roktoshunnota',
    text: 'Anaemia means a low level of haemoglobin, which carries oxygen in the blood. Heavy periods, low iron intake and pregnancy are common causes. It can cause tiredness, weakness, breathlessness and dizziness. A blood test confirms it; a clinician decides whether iron or other treatment is needed.' },
  { id: 'vitd', src: 'nhs_vitd', k: 'vitamin d sunlight deficiency low vitamin d bones ভিটামিন ডি',
    text: 'Vitamin D helps keep bones and muscles healthy. Sources include sunlight on the skin, oily fish and eggs. Taking too much vitamin D as a supplement can be harmful, so supplement amounts should be agreed with a doctor or pharmacist.' },
  { id: 'ectopic', src: 'nhs_ectopic', k: 'ectopic pregnancy one side missed shoulder bleeding early pregnancy',
    text: 'An ectopic pregnancy grows outside the womb. Warning signs include a missed period with one-sided lower belly pain, vaginal bleeding, pain in the tip of the shoulder, or feeling faint. It is a medical emergency: go to the nearest emergency department or call 999.' },
  { id: 'preeclampsia', src: 'nhs_preeclampsia', k: 'pregnancy headache vision swelling blood pressure pre-eclampsia preeclampsia',
    text: 'In the second half of pregnancy, a severe headache, vision problems, pain just below the ribs or sudden swelling of the face, hands or feet can be signs of pre-eclampsia, which needs urgent assessment.' },
  { id: 'mental-health', src: 'pcos2023', k: 'mood anxiety depression stress sad mental health worry মন খারাপ dushchinta tension',
    text: 'The 2023 guideline notes that anxiety, depression and body-image concerns are more common in PCOS and recommends that clinicians ask about them. Talking to someone you trust and a doctor helps. If you have thoughts of harming yourself, call 999 or go to an emergency department now.' },
  { id: 'medicines', src: 'pcos2023', k: 'metformin pill contraceptive medicine medication inositol treatment ওষুধ oshudh',
    text: 'Treatment for PCOS, such as hormonal contraceptive pills or metformin, is chosen by a clinician for each person. OvaCare cannot recommend, start, stop or change any medicine or dose; ask your doctor or pharmacist.' },
];

const STOP = new Set('the a an and or of to in is are am i my me for on with it this that what how why when do does can should be have has was were you your about ki ke er ar ami amar ta te na'.split(' '));
function tokens(s) {
  return String(s || '').toLowerCase().normalize('NFC').replace(/[^\p{L}\p{M}\p{N}\s-]/gu, ' ').split(/\s+/).filter((w) => w.length > 1 && !STOP.has(w))
    .map((w) => (/^[a-z]{4,}s$/.test(w) && !/(ss|us|is)$/.test(w) ? w.slice(0, -1) : w));
}
const DOCS = KNOWLEDGE.map((e) => ({ e, k: new Set(tokens(e.k)), t: new Set(tokens(e.text)) }));
const DF = new Map();
for (const d of DOCS) for (const w of new Set([...d.k, ...d.t])) DF.set(w, (DF.get(w) || 0) + 1);

/** Top-k entries for a question. Keyword hits weigh 3x body hits; rare terms weigh more. */
export function retrieve(question, k = 3, minScore = 2.5) {
  const q = tokens(question);
  const scored = DOCS.map((d) => {
    let s = 0;
    for (const w of q) {
      const idf = Math.log(1 + DOCS.length / (DF.get(w) || DOCS.length));
      if (d.k.has(w)) s += 3 * idf; else if (d.t.has(w)) s += idf;
    }
    return { e: d.e, s };
  }).filter((x) => x.s >= minScore).sort((a, b) => b.s - a.s).slice(0, k);
  return scored.map(({ e, s }, i) => ({ ref: 'K' + (i + 1), id: e.id, text: e.text, score: Math.round(s * 10) / 10, source: S[e.src] }));
}

export function referenceBlock(hits) {
  if (!hits.length) return '';
  return hits.map((h) => `[${h.ref}] ${h.text} (Source: ${h.source.title})`).join('\n');
}

/** Keep only citations the answer actually used; strip invented reference numbers. */
export function citationsFor(answer, hits) {
  // Models write references in several bracket styles (gpt-oss uses 【K1】); normalise to [K1].
  answer = String(answer).replace(/[【［〔(]\s*(K\d+)\s*[】］〕)]/g, '[$1]');
  const used = new Set((String(answer).match(/\[K\d+\]/g) || []).map((x) => x.slice(1, -1)));
  const valid = new Set(hits.map((h) => h.ref));
  const cleaned = String(answer).replace(/\[K(\d+)\]/g, (m, n) => (valid.has('K' + n) ? m : ''));
  return { text: cleaned, citations: hits.filter((h) => used.has(h.ref)).map((h) => ({ ref: h.ref, id: h.id, title: h.source.title, url: h.source.url })) };
}
