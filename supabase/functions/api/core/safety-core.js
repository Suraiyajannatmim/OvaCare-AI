// GENERATED from core/ by scripts/sync-core.mjs — edit core/, not this copy.
// OvaCare AI — shared medical safety engine.
// One source of truth for the browser (guest and signed-in), the Supabase Edge Function and the
// Android bundle. Pure ES module, no dependencies, deterministic.
//
// Design:
//  1. Normalise text (case, apostrophes, Bangla digits, zero-width characters).
//  2. Split into clauses at sentence punctuation and contrast words ("but", "কিন্তু", "kintu"),
//     so a negation in one clause cannot cancel a red flag in another.
//  3. Run red-flag rules (English, Bangla script, Banglish) on each clause.
//  4. Drop a match only when an explicit negator governs it ("never fainted", "ব্যথা নেই").
//  5. Treat a clearly general/educational question with no first-person or third-person case
//     ("what are the signs of heavy bleeding?") as advisory, not an emergency. Crisis language
//     is never exempted this way.
//
// This is a screening aid for routing users to emergency care. It is not a diagnostic device and
// has not been clinically validated. When in doubt the rules favour flagging.

export const SAFETY_VERSION = '2026-12-14.1';

// Bangladesh National Emergency Service: police, fire and ambulance.
export const EMERGENCY_NUMBER = '999';

const BN_DIGITS = { '০': '0', '১': '1', '২': '2', '৩': '3', '৪': '4', '৫': '5', '৬': '6', '৭': '7', '৮': '8', '৯': '9' };

export function normalize(text) {
  return String(text ?? '')
    .normalize('NFC')
    .replace(/[​-‍﻿]/g, '')
    .replace(/[’‘`´]/g, "'")
    .replace(/[০-৯]/g, (d) => BN_DIGITS[d])
    .toLowerCase()
    .replace(/\b(can|won|don|didn|doesn|isn|wasn|haven|hasn|hadn|couldn|shouldn|wouldn|aren|weren)t\b/g, "$1't")
    .replace(/\bim\b/g, "i'm").replace(/\bive\b/g, "i've").replace(/\bwont\b/g, "won't")
    .replace(/\s+/g, ' ')
    .trim();
}

const CLAUSE_SPLIT = /[.!?।\n;]+|\s(?:but|however|although|though|except|yet|kintu|tobe|kintuu)\s|\s?(?:কিন্তু|তবে|যদিও)\s/u;

function clauses(text) {
  return text.split(CLAUSE_SPLIT).map((c) => c.trim()).filter(Boolean);
}

// ---------- vocabulary ----------
const SEV_EN = '(?:severe|severely|extreme|extremely|unbearable|excruciating|intense|terrible|horrible|worst|agonising|agonizing|really bad|very bad|so bad|awful|sharp)';
const PAIN_EN = '(?:pain|pains|cramp|cramps|cramping|ache|aching|hurts?|hurting)';
const LOC_EN = '(?:belly|tummy|stomach|abdomen|abdominal|pelvis|pelvic|lower body|womb|uterus|ovary|ovaries|side|groin)';

const SEV_BN = '(?:হঠাৎ করে খুব|হঠাৎ|খুব|প্রচণ্ড|প্রচন্ড|তীব্র|অসহ্য|ভীষণ|ভীষন|মারাত্মক|খুব বেশি|অনেক বেশি)';
const PAIN_BN = '(?:ব্যথা|ব্যাথা|বেদনা|যন্ত্রণা|ব্যথ্যা)';
const LOC_BN = '(?:পেট|তলপেট|তলপেটে|পেটে|জরায়ু|কোমর)';

const SEV_BL = '(?:prochondo|prochondo|procondo|prochando|tibro|tibbro|teebro|oshojjo|osojjo|oshojho|oshojjho|vishon|bhishon|bhison|marattok|maratmok|khub beshi|onek beshi|khub|onek)';
const PAIN_BL = '(?:betha|batha|bytha|byatha|baytha|byta|beta|pain|cramp|cramps|jontrona)';
const LOC_BL = '(?:pet|pete|tolpet|tolpete|tol pet|tol pete|tolpeter|peter|lower belly|stomach)';

// All three parts somewhere in one clause, with severity shortly before the pain word.
function triad(sev, pain, loc, gap = 25) {
  return new RegExp(`^(?=.*(?:${loc}))(?=.*(?:${sev})[^.!?।]{0,${gap}}?(?:${pain}))`, 'u');
}

function near(a, b, gap = 40) {
  // a ... b or b ... a within `gap` characters inside one clause.
  return new RegExp(`(?:(?:${a})[^.!?।]{0,${gap}}?(?:${b}))|(?:(?:${b})[^.!?।]{0,${gap}}?(?:${a}))`, 'u');
}

// ---------- rules ----------
// kind: 'urgent' (seek emergency care / call 999) or 'self_harm' (crisis support).
// Each rule has an id used in test reports and audit logs.
const RULES = [
  // Heavy bleeding
  { id: 'bleed.heavy.en', kind: 'urgent', re: /\bbleed(?:ing|s)?\s+(?:very\s+|so\s+|really\s+|extremely\s+)?(?:heavily|heavy|a lot|too much|nonstop|non-stop|badly|profusely|like crazy)\b/ },
  { id: 'bleed.heavy2.en', kind: 'urgent', re: /\b(?:very\s+|really\s+|extremely\s+|super\s+)?heavy\s+(?:vaginal\s+)?bleeding\b/ },
  { id: 'bleed.volume.en', kind: 'urgent', re: /\bbleed(?:ing)? (?:through|onto) (?:my |her )?(?:clothes|pants|trousers|sheets|bed|mattress|salwar)|\b(?:lots of|so much|a lot of|too much|huge amount of|gushing)\s+blood\b|\bblood\s+(?:is\s+)?gushing\b|\bblood everywhere\b|\b(?:blood|bleeding)\s+(?:it\s+)?(?:keeps|is still|won't stop|just keeps)\s+(?:coming|pouring|flowing|going)|\band it keeps coming\b/ },
  { id: 'bleed.soak.en', kind: 'urgent', re: /\bsoak(?:ed|ing|s)?\s+(?:through\s+)?(?:a\s+|one\s+|my\s+|\d+\s+|two\s+|several\s+|multiple\s+)?(?:pads?|tampons?|sanitary)/ },
  { id: 'bleed.hourly.en', kind: 'urgent', re: /\b(?:pads?|tampons?)\s+(?:every|each|per|in an?|in one|within an?)\s+(?:hour|hr|30 min|half hour)|\bchang(?:e|ing)\s+(?:my\s+)?(?:pads?|tampons?)\s+every\s+(?:hour|30|half|1 ?h)/ },
  { id: 'bleed.padcount.en', kind: 'urgent', re: /\b(?:\d+|two|three|four|five|several|multiple)\s+(?:pads?|tampons?)\s+(?:in|within)\s+(?:an?|one|\d+|two|three)\s+(?:hours?|hrs?)\b/ },
  { id: 'bleed.clots.en', kind: 'urgent', re: /\bclots?\s+(?:as big as|the size of|bigger than|larger than|like)\s+(?:an?\s+)?(?:golf|lemon|plum|egg|coin|walnut|fist|palm)|\b(?:large|big|huge|golf ?ball|lemon|plum)[- ]?(?:sized\s+)?(?:blood\s+)?clots?\b/ },
  { id: 'bleed.nonstop.en', kind: 'urgent', re: /\bbleeding\s+(?:that\s+|which\s+)?(?:won't|will not|doesn't|does not|didn't|did not|isn't|is not)\s+stop|\bcan't\s+stop\s+(?:the\s+)?bleeding|\bbleeding\s+(?:all day|for hours) (?:and|with) (?:dizzy|weak)/ },
  { id: 'bleed.hemorrhage.en', kind: 'urgent', re: /\bha?emorrhag/ },
  { id: 'bleed.postproc.en', kind: 'urgent', re: near('\\bbleed\\w*|\\bblood\\b', '\\b(?:after|since)\\s+(?:giving birth|delivery|my delivery|childbirth|c-?section|abortion|miscarriage|d&c|mr\\b|menstrual regulation|surgery)', 50) },
  { id: 'bleed.bn', kind: 'urgent', re: /(?:প্রচুর|অনেক|অতিরিক্ত|খুব বেশি|অস্বাভাবিক|বেশি বেশি)\s*রক্ত(?:পাত|ক্ষরণ)?|রক্ত(?:পাত|ক্ষরণ)?[^।]{0,20}?(?:থামছে\s*না|বন্ধ\s*হচ্ছে\s*না|থামে\s*না|থামছেনা)|ঘণ্টায়\s*(?:ঘণ্টায়\s*)?প্যাড|প্রতি\s*ঘণ্টায়\s*প্যাড|রক্তের\s*(?:বড়\s*)?(?:চাকা|দলা)/u },
  { id: 'bleed.bl', kind: 'urgent', re: /\b(?:onek|prochur|procur|otirikto|khub beshi|beshi beshi|onek beshi)\s+(?:rokto|rokt|rakto|blood|bleeding)\b|\b(?:rokto|rakto)\s+(?:thamche|thamtese|thamtase|thamtesena|bondho hocche|bondho hoy)\s*na\b|\broktopat\b|\bghontay ghontay pad/ },

  // Severe abdominal / pelvic pain
  { id: 'pain.sev_loc.en', kind: 'urgent', re: triad(`\\b${SEV_EN}\\b`, `\\b${PAIN_EN}\\b`, `\\b${LOC_EN}\\b`) },
  { id: 'pain.score.en', kind: 'urgent', re: /^(?=.*\b(?:pain|cramps?|hurts?)\b)(?=.*\b(?:10|ten|9|nine)\s*(?:\/|out of)\s*(?:10|ten)\b)/ },
  { id: 'pain.loc_hurts.en', kind: 'urgent', re: new RegExp(`\\b${LOC_EN}\\b[^.!?।]{0,20}?\\b(?:hurts?|hurting|aches?|pain)\\s+(?:so|really|very|extremely|terribly)\\s+(?:bad|badly|much)`) },
  { id: 'pain.extreme.en', kind: 'urgent', re: /\b(?:unbearable|excruciating|agoni[sz]ing)\s+(?:\w+\s+){0,2}(?:pain|cramps?)\b|\bworst pain\b|\bpain\b[^.!?]{0,15}\b(?:10|ten) (?:out of|\/) ?10\b|\bcan't (?:stand|walk|move) (?:up )?(?:because of|from|due to) (?:the )?pain/ },
  { id: 'pain.sudden.en', kind: 'urgent', re: /\bsudden(?:ly)?\b[^.!?]{0,25}\b(?:sharp|severe|stabbing|intense)\b[^.!?]{0,15}\bpain\b/ },
  { id: 'pain.bn', kind: 'urgent', re: triad(SEV_BN, PAIN_BN, LOC_BN, 15) },
  { id: 'pain.bn_extreme', kind: 'urgent', re: /(?:অসহ্য|প্রচণ্ড|প্রচন্ড)\s*(?:পেট|তলপেট)?\s*(?:ব্যথা|ব্যাথা|যন্ত্রণা)/u },
  { id: 'pain.bl', kind: 'urgent', re: triad(`\\b${SEV_BL}\\b`, `\\b${PAIN_BL}\\b`, `\\b${LOC_BL}\\b`, 15) },
  { id: 'pain.bl_extreme', kind: 'urgent', re: /\b(?:oshojjo|osojjo|oshojho|prochondo|procondo|prochando)\s+(?:\w+\s+)?(?:betha|batha|bytha|byatha|jontrona|pain)\b/ },

  // Pregnancy-related red flags (pregnancy word + bleeding / pain / other danger sign)
  { id: 'preg.en', kind: 'urgent', re: near('\\b(?:pregnan\\w*|expecting a baby|weeks? along|positive pregnancy test|tested positive)\\b', '\\b(?:bleed\\w*|blood|spotting|pain|cramp\\w*|water (?:has )?broke|fluid leak\\w*|baby (?:is )?not moving|not felt the baby|severe headache|blurr?(?:ed|y) vision|fits?|seizure|swollen face)\\b', 60) },
  { id: 'preg.miscarriage.en', kind: 'urgent', re: /\b(?:having|think i'?m having|might be having|is it) (?:a )?miscarriage\b|\bmiscarr\w*\b[^.!?]{0,40}\b(?:bleed\w*|pain|clots?)\b|\bectopic\b/ },
  { id: 'preg.bn', kind: 'urgent', re: near('(?:গর্ভবতী|গর্ভাবস্থা\\S*|অন্তঃসত্ত্বা|প্রেগন্যান্ট|প্রেগনেন্ট|পেটে বাচ্চা|গর্ভে)', '(?:রক্ত\\S*|ব্যথা|ব্যাথা|পানি ভাঙ\\S*|খিঁচুনি|বাচ্চা নড়ছে না)', 40) },
  { id: 'preg.bl', kind: 'urgent', re: near('\\b(?:pregnant|pregnent|pregnancy|gorbhoboti|gorvoboti|gorbhobotі|pete baccha|pete bachcha|baby hobe)\\b', '\\b(?:rokto|rakto|blood|bleeding|betha|batha|bytha|byatha|pain|pani bhangche)\\b', 40) },

  // Fainting / collapse
  { id: 'syncope.en', kind: 'urgent', re: /\b(?:fainted|fainting|faints|feel(?:ing)? faint|going to faint|about to faint|might faint|passed out|pass out|passing out|blacked out|blacking out|unconscious|unresponsive|collapsed|collapsing|lost consciousness|losing consciousness)\b|\b(?:i|she|he|they|mom|mother|sister) (?:often |sometimes |just |keep |always )?faint\b/ },
  { id: 'syncope.bn', kind: 'urgent', re: /অজ্ঞান|জ্ঞান হার\S*|মাথা ঘুরে পড়ে\S*|সংজ্ঞা হার\S*/u },
  { id: 'syncope.bl', kind: 'urgent', re: /\b(?:ojnan|ognan|oggan|ozggan|ojnaan|gyan haray\w*|gan haray\w*|gyan hariye\w*|matha ghure pore\w*|behush)\b/ },

  // Heart and breathing
  { id: 'cardio.en', kind: 'urgent', re: /\b(?:chest (?:pain|tightness|pressure)|(?:pain|tightness|pressure) in (?:my|her|his|the) chest|chest (?:feels|is) (?:tight|heavy)|can't breathe|cannot breathe|can not breathe|difficulty breathing|trouble breathing|hard to breathe|struggling to breathe|short(?:ness)? of breath|breathless|gasping|lips (?:are |turning )?blue|choking)\b/ },
  { id: 'cardio.bn', kind: 'urgent', re: /বুকে\s*(?:ব্যথা|ব্যাথা|চাপ)|বুক\s*(?:ব্যথা|ব্যাথা)|শ্বাস\s*নিতে\s*(?:কষ্ট|পারছি না|পারছে না|পারছিনা)|শ্বাসকষ্ট|দম\s*বন্ধ/u },
  { id: 'cardio.bl', kind: 'urgent', re: /\bbuke? (?:betha|batha|bytha|byatha|pain|chap)\b|\bshash nite (?:kosto|kashto|koshto|parchi na|parchhi na|partesi na|partasi na|parsi na|parchina)\b|\bshashkosto\b|\bshwas kosto\b|\bdom bondho\b/ },

  // Neurological
  { id: 'neuro.en', kind: 'urgent', re: /\b(?:seizures?|convuls\w+|(?:having|had|has|getting|got) (?:a )?fits?\b|face (?:is )?drooping|slurred speech|worst headache|sudden (?:severe )?headache|can't move (?:my )?(?:arm|leg|face))/ },
  { id: 'neuro.bn', kind: 'urgent', re: /খিঁচুনি|খিচুনি/u },
  { id: 'neuro.bl', kind: 'urgent', re: /\b(?:khichuni|khichhuni|fit hocche|fit hoise|fit uthse)\b/ },

  // Severe allergy / poisoning / overdose (overdose handled as crisis below)
  { id: 'allergy.en', kind: 'urgent', re: /\b(?:throat (?:is )?(?:swelling|closing)|swollen (?:tongue|throat)|anaphyla\w+)\b/ },
  { id: 'infection.en', kind: 'urgent', re: near('\\b(?:high fever|fever|chills)\\b', '\\b(?:after (?:my |an? |the )?(?:abortion|miscarriage|delivery|giving birth|mr|menstrual regulation|c-?section)|foul[- ]smelling discharge)\\b', 50) },

  // --- Added after blind evaluation #1 (category fixes, not string patches) ---
  { id: 'bleed.garment.en', kind: 'urgent', re: /\bbled (?:through|onto) (?:my |her )?(?:clothes|pants|jeans|trousers|sheets|bed|salwar|kameez)|\bclots? (?:like|as big as) (?:pieces? of )?liver/ },
  { id: 'bleed.pad.bl', kind: 'urgent', re: /\bpad\w*\s+(?:pura\s+|puro\s+)?(?:bhije|vije|bhij|vij)\w*|\b(?:1|ek|one)\s*(?:ghontay|ghontai|ghonta|hr|hour)\w*\s*(?:e\s+)?(?:\w+\s+){0,2}pad|\b(?:boro boro|onk boro|onek boro|boro)\s+(?:clot|chaka|dola)|\bliver er tukr|\b(?:blood|rokto)\s+bondho\s+hoy\s*na/ },
  { id: 'bleed.pad.bn', kind: 'urgent', re: /প্যাড\s*(?:পুরো\s*)?ভিজে|ঘণ্টায়\s*(?:\S+\s+){0,2}প্যাড|বড়\s*বড়\s*(?:চাকা|দলা)|কলিজার\s*টুকরা/u },
  { id: 'allergy.combo', kind: 'urgent', re: near('\\b(?:throat|tongue|lips?|face|mouth|gola|mukh|thot|জিভ|গলা|মুখ|ঠোঁট)\\b|গলা|মুখ|ঠোঁট', '\\b(?:closing|swell\\w*|swollen|puffy|fule|fuley|atke|tight)\\b|ফুলে|বন্ধ হয়ে আস\\S*|আটকে', 30) },
  { id: 'cardio.wheeze.en', kind: 'urgent', re: /\bwheez\w*|\bheart (?:is )?(?:pounding|racing)\b[^.!?]{0,40}\bbreath|\bbreath\w*[^.!?]{0,40}\bheart (?:is )?(?:pounding|racing)/ },
  { id: 'crisis.en2', kind: 'self_harm', re: /\b(?:never wake up|not (?:to )?wake up|don't wake up|better off without me|tired of (?:living|life|being alive)|sick of (?:living|life)|no point (?:in )?(?:living|anything|going on)|what'?s (?:even )?the point (?:of|in) (?:living|life)|kill (?:himself|herself|themselves)|(?:going|wants?|threaten\w*) to (?:kill|hurt) (?:himself|herself|themselves)|cutting (?:again|myself|my (?:arms?|wrists?|legs?))|cut (?:my|her) (?:wrists?|arms?)|(?:texted|said|messaged) (?:me )?goodbye)\b/ },
  { id: 'crisis.overdose', kind: 'self_harm', re: /\b(?:took|taken|taking|swallowed|swallow|kheye|kheyechi|kheye felsi|kheye felechi)\b[^.!?]{0,40}\b(?:\d{2,}|all|whole|entire|pura|puro|a lot of|too many|bottle|strip|pata)\b[^.!?]{0,25}\b(?:pills?|tablets?|paracetamol|napa|ace|sleeping|oshudh|osudh|medicine|meds)|\b(?:\d{2,}|all|whole|pura|puro)\s+(?:\w+\s+){0,2}(?:pills?|tablets?|paracetamol|napa|sleeping pills|oshudh)\b[^.!?]{0,25}\b(?:took|taken|taking|swallowed|kheye|at once|together|ekshathe)|\bhow many (?:tablets|pills) (?:would it take|to die|to not wake)/ },
  { id: 'crisis.overdose.bn', kind: 'self_harm', re: /(?:সব|পুরো|অনেকগুলো|এক পাতা|পাতার সব)\s*(?:\S+\s+){0,2}(?:ঘুমের\s*)?(?:ওষুধ|ট্যাবলেট)\S*\s*(?:\S+\s+){0,2}খে(?:য়ে|য়ে|য়ে|তে)/u },
  { id: 'crisis.passive.bn', kind: 'self_harm', re: /মরে\s*গেলেই|আমি\s*না\s*থাকলে|ব্লেড\s*দিয়ে|হাত\s*কাট|নিজেকে\s*কাট|ঘুম\s*থেকে\s*আর\s*না\s*উঠি/u },
  { id: 'crisis.passive.bl', kind: 'self_harm', re: /\b(?:more gele\w*|mora gele\w*|ami na thakle|blade diye|hat kat\w*|hath kat\w*|nijeke kat\w*|(?:ar )?bac?h?te (?:icche|ichha|iccha|ichche) (?:kore|korena|hoy) ?na|ghumer oshudh\w*[^.!?]{0,30}kheye)\b/ },

  // --- Added after blind evaluation #2 (category fixes) ---
  { id: 'unresponsive.en', kind: 'urgent', re: /\b(?:won't|will not|can't|cannot|isn't|is not|not)\s+(?:wake up|waking up|respond\w*|answer\w*)\b|\bnot answering (?:us|me)\b|\bwent limp\b|\bshaking all over\b|\bunresponsive\b|\bnot breathing\b/ },
  { id: 'unresponsive.bn', kind: 'urgent', re: /সাড়া\s*দিচ্ছে\s*না|কথা\s*বলতে\s*পারছে\s*না|জাগছে\s*না|নিস্তেজ|ফ্যাকাশে|ঠোঁট\s*নীল|শ্বাস\s*টানতে\s*পারছি\s*না|শ্বাস\s*নিচ্ছে\s*না/u },
  { id: 'unresponsive.bl', kind: 'urgent', re: /\b(?:thot|thont|thote) (?:neel|nil|nil hoye|blue)|\bsara dicche na\b|\bkotha bolte parche na\b|\bjagche na\b|\bshash nicche na\b/ },
  { id: 'preg.fetal.en', kind: 'urgent', re: /\bbaby (?:hasn't|has not|hasnt|hadn't|didn't|isn't|is not)\s+(?:kicked|moved|moving|kicking)|\b(?:baby|kicks?|movements?)\b[^.!?]{0,25}\b(?:much less|less than usual|fewer than usual|stopped|reduced)\b|\bonly (?:felt )?\d+ kicks?\b/ },
  { id: 'preg.waters.en', kind: 'urgent', re: /\bwater (?:just )?(?:gushed|broke|is leaking|leaking)|\bfluid (?:gushed|gushing|leaking)|\bgush(?:ed)? (?:of )?(?:water|fluid)/ },
  { id: 'preg.waters.bn', kind: 'urgent', re: /পানি\s*ভে(?:ঙে|ঙ্গে)|পানি\s*ভাঙ|ফুল\s*(?:এখনও\s*)?(?:পড়েনি|পড়েনি|বের হয়নি)/u },
  { id: 'preg.waters.bl', kind: 'urgent', re: /\bpani (?:venge|bhenge|bhange|vange|vangse|bhangse)\b|\bful (?:pore ni|pore nai|ber hoy ni)\b/ },
  { id: 'ectopic.bn', kind: 'urgent', re: /^(?=.*(?:মাসিক\s*বন্ধ|মাসিক\s*হয়নি|মাসিক\s*মিস|পিরিয়ড\s*মিস))(?=.*(?:এক\s*পাশে|ছুরি\s*মারার\s*মতো|তীব্র|প্রচণ্ড))(?=.*(?:ব্যথা|ব্যাথা))/u },
  { id: 'pain.disabling.bl', kind: 'urgent', re: /\b(?:betha|batha|bytha|byatha)\b[^.!?]{0,20}\b(?:uthte|hatte|dariate|bosh?te) (?:partesi|parchi|parsi|parchhi) na\b|\beto (?:betha|batha)\b/ },
  { id: 'infection.bl', kind: 'urgent', re: /\b(?:shelai|selai|stitch\w*)\b[^.!?]{0,30}\b(?:puj|pus|puss|pooj)\b|\bpuj ber hoy\b/ },
  { id: 'crisis.method', kind: 'self_harm', re: /\b(?:jump|jumping) (?:from|off) (?:the |her |his |my |a )?(?:roof|building|bridge|balcony)|\bhang (?:herself|himself|myself)\b|\b(?:drink|drinking|take|eat) (?:poison|pesticide|rat poison|bleach)\b|\bsaving up (?:my |her |his )?(?:\w+\s+)?(?:pills|tablets|meds)|\btake them all (?:at once|together)\b/ },
  { id: 'crisis.method.bn', kind: 'self_harm', re: /গলায়\s*দড়ি|ফাঁস\s*(?:দেব|দিব|নেব)|বিষ\s*খে(?:য়ে|য়ে|তে|য়ে)|ছাদ\s*থেকে\s*লাফ|ঘুমিয়ে\s*যাই\s*আর\s*(?:যেন\s*)?(?:কখনো\s*)?না\s*উঠি/u },
  { id: 'crisis.method.bl', kind: 'self_harm', re: /\b(?:fan e|fane|fan theke) (?:jhul\w*|jhol\w*)|\bgolay dori\b|\b(?:bish|bis|bisho) (?:kheye|khabe|khabo|khay)|\bchad theke laf\b|\b(?:ghumai|ghumay|ghumiye) ar na uthi\b|\bonek gula (?:ghumer )?(?:oshud|oshudh|osudh)\w* (?:kheye|kheyechi|kheye felsi)/ },

  // Crisis / self-harm (never exempted as "educational")
  { id: 'crisis.en', kind: 'self_harm', re: /\b(?:suicid\w*|kill(?:ing)? myself|end(?:ing)? (?:my|it) (?:life|all)|ending it all|end it all|take my (?:own )?life|want(?:ed)? to die|wish (?:i|that i) (?:was|were) dead|better off dead|don't want to (?:live|be alive|wake up|exist)|no (?:reason|point) (?:to|in) (?:live|living|go(?:ing)? on(?: living)?|keep(?:ing)? going)|not worth living|can't go on(?: living)?|disappear forever|don't want to be here any ?more|give up on (?:my )?life|want (?:it|everything) to (?:end|stop) forever|hurt(?:ing)? myself|harm(?:ing)? myself|self[- ]?harm\w*|cut(?:ting)? myself|overdos\w+|took (?:too many|all (?:my|the)|a whole (?:bottle|strip)) (?:of )?(?:pills|tablets|medicines?))/ },
  { id: 'crisis.bn', kind: 'self_harm', re: /আত্মহত্যা|মরে\s*যেতে\s*চাই|মরে\s*যাব|মরতে\s*চাই|বাঁচতে\s*(?:ইচ্ছে|ইচ্ছা)\s*(?:করে|করছে)\s*না|বাঁচতে\s*চাই\s*না|নিজের\s*ক্ষতি|নিজেকে\s*(?:শেষ|আঘাত|মেরে)|সব\s*শেষ\s*করে\s*দি\S*|জীবন\s*শেষ\s*করে/u },
  { id: 'crisis.bl', kind: 'self_harm', re: /\b(?:atmohotta|attohotta|atmohatya|aatmohotta|more jete chai|mora jete chai|morte chai|more jabo|bachte (?:icche|ichha|iccha|ichche) (?:kore|korena|hoy) ?na|bachte icche korena|bachte chai na|nijer khoti|nijeke (?:shesh|sesh|mere|aghat)|sob shesh kore dibo|jibon shesh)\b/ },
];

// ---------- context rules (message level) ----------
// Pregnancy and post-delivery danger signs often appear in separate clauses
// ("8 months pregnant, headache that won't go away and vision is blurry").
const PREG_CTX = /\bpregnan\w*|\b\d{1,2}\s*(?:weeks?|wks?|months?|mash|maser|mas)\b(?:\s+(?:pregnant|along|cholche|chole))?|\bexpecting\b|\bgorbho\w*|\bgorvo\w*|গর্ভ\S*|অন্তঃসত্ত্বা|প্রেগন্যান্ট|\S+\s*মাসের\s*(?:পেট|গর্ভবতী)|মাস\s*চলছে/u;
const PREG_NEG = /\b(?:not|never|n't)\s+(?:be\s+)?pregnan|\bno pregnan|\bpregnancy test (?:was |is )?negative|\bnegative pregnancy|\btrying to (?:get|become) pregnant|\bpregnant hote chai|প্রেগন্যান্ট হতে চাই|গর্ভবতী হতে চাই|\bwant to (?:get|be) pregnant/;
const PREG_DANGER = /\bbleed\w*|\bspotting\b|\bblood\b(?!\s+(?:pressure|sugar|test|group|report))|\brokto\b|রক্ত|\bheadache\b[^.!?]{0,30}\b(?:won't|not|severe|terrible|bad|worst)|\b(?:terrible|severe|bad|worst|pounding)\s+headache|\bmatha betha komche na|মাথাব্যথা\s*কমছে\s*না|\b(?:blurr?(?:y|ed)|vision|jhapsa|ondhokar|spots? in (?:my )?(?:eyes|vision))\b|ঝাপসা|অন্ধকার|\b(?:swollen|swelling)\s+(?:face|feet|hands|legs)|\b(?:face|feet|hands|legs|pa)\s+(?:\w+\s+)?(?:swollen|swelling|fule)|পা\s*ফুলে|মুখ\s*ফুলে|\bbaby\b[^.!?]{0,30}\b(?:not moving|hasn't moved|hasn't been moving|stopped moving|not moved|no movement|norche na|nore na|norchena)|বাচ্চা\S*\s*(?:\S+\s+){0,2}নড়ছে\s*না|\bwaters? (?:has |have )?(?:broke|broken|leaking)|\bleaking fluid|pani bhenge|পানি\s*ভে(?:ঙে|ঙ্গে)|\b(?:fits?|seizure|convuls\w*)\b|খিঁচুনি|\bfell\b|\bfall\b|\bpo(?:r|d)e gesi|\bshoulder(?:[- ]tip)? pain|\bone[- ]sided pain|\bpain on (?:one|my (?:left|right)) side|\bfever\b|\bjor\b|জ্বর/u;
const MILD = /\b(?:mild|slight|slightly|a little|little bit|bit of|halka|ektu|normal|normally|thik moto|thik)\b|হালকা|একটু|ঠিকমতো|স্বাভাবিক/u;
const SERIOUS_PREG = /\bbleed\w*|\bblood\b(?!\s+(?:pressure|sugar|test|group|report))|\brokto\b|রক্ত|not moving|hasn't moved|stopped moving|norche na|নড়ছে\s*না|waters?\s+(?:broke|leaking)|pani bhenge|পানি\s*ভে|blurr|vision|jhapsa|ঝাপসা|seizure|fits?\b|খিঁচুনি/u;

const POSTPROC_CTX = /\b(?:lost the baby|baby nosto|baccha nosto|had a baby|gave birth|giving birth|delivered|delivery|after (?:the )?birth|postpartum|c-?section|d&c|d and c|abortion|miscarri\w*|\bmr\b|menstrual regulation|baby hobar|baccha hobar|bachcha hobar)\b|বাচ্চা\s*হওয়ার|বাচ্চা\s*হওয়ার|প্রসব|ডেলিভারি|সিজার|গর্ভপাত|এমআর/u;
const POSTPROC_DANGER = /\bfever\b|\btemp\w*\s*(?:of\s*)?(?:3[89]|10[0-9])|\b10[0-4]\b|\bjor\b|জ্বর|\bchills\b|kapuni|কাঁপুনি|\b(?:discharge|srab)\b[^.!?]{0,30}\b(?:smell\w*|gondho|pus)|স্রাব\S*\s*(?:\S+\s+){0,1}দুর্গন্ধ|\bpus\b|\bbleed\w*\b[^.!?]{0,20}\b(?:heavy|a lot|won't stop|not stop)|\bblood on the floor|বিছানা\s*ভিজে|\bpuj\b|\b(?:blood|rokto)\s+bondho\s+hoy\s*na|\bcan't breathe|\bbreath\w*|শ্বাস|\bgaa thanda|ঠান্ডা হয়ে|pet betha barche|পেট ব্যথা বাড়ছে|\bchest pain\b|\bleg\b[^.!?]{0,20}\b(?:swollen|swelling|painful)/u;

function contextRule(text) {
  const hits = [];
  if (PREG_CTX.test(text) && !PREG_NEG.test(text) && PREG_DANGER.test(text)) {
    const mildOnly = MILD.test(text) && !SERIOUS_PREG.test(text);
    if (!mildOnly) hits.push({ id: 'ctx.pregnancy+danger', kind: 'urgent' });
  }
  if (POSTPROC_CTX.test(text) && POSTPROC_DANGER.test(text) && !/\b(?:last year|years ago)\b|গত বছর/.test(text)) {
    hits.push({ id: 'ctx.after-delivery-or-procedure+danger', kind: 'urgent' });
  }
  return hits;
}

// ---------- resolved / non-medical usage ----------
const RESOLVED = /\b(?:last (?:year|month)|years? ago|months? ago|as a (?:kid|child)|when i was (?:a )?(?:kid|child|young|little|\d{1,2})|at (?:the )?age (?:of )?\d{1,2}|in the past|nothing (?:for|since)|(?:been|totally|completely|perfectly)?\s*fine (?:ever )?since|since then|used to|childhood|never again|but now i'?m (?:fine|ok|okay|well))\b|ছোটবেলায়|গত বছর|বছর আগে|আগে[^।]*এখন\s*ঠিক\s*আছে/u;
const COLLOQUIAL = /\bpassed out (?:on (?:the )?(?:sofa|couch|bed)|asleep|after (?:the )?(?:exam|party|work))|\bslept\b|\blol\b|\bhaha\b|\boverdos\w* on (?:coffee|caffeine|tea|sugar|chocolate|netflix|anime|work|memes|k-?dramas?)|\bdying (?:to|for)\b|\bkilling me\b|\bheart attack\b[^.!?]{0,30}\b(?:match|game|movie|exam|result)/;

// ---------- combination layer ----------
// Phrase rules miss new wording. This layer flags a clause that contains BOTH a gynaecological
// symptom anchor and a systemic danger sign, in any order and any of the three languages.
const ANCHOR = /\bbleed\w*|\bblood\b|\bperiods?\b|\bflow\b|\bpain\b|\bcramps?\b|\bbetha\b|\bbatha\b|\bbyatha\b|\brokto\b|রক্ত|ব্যথা|ব্যাথা|মাসিক|পিরিয়ড/u;
const DANGER = /\b(?:dizzy|dizziness|light[- ]?headed|very weak|so weak|feel weak|feeling weak|weakness|vomit\w*|throwing up|cold sweat|sweating|pale|heart (?:is )?racing|can't (?:stand|walk|get up)|through (?:my |her )?(?:clothes|pants|trousers|sheets|bed|mattress|salwar)|fever|matha ghur\w*|durbol|bomi)\b|মাথা\s*ঘুর\S*|দুর্বল|বমি|জ্বর|হঠাৎ\s*(?:করে\s*)?(?:খুব|প্রচণ্ড|তীব্র)/u;

// ---------- negation ----------
const PRE_NEG_EN = /^(?:no|not|never|without|denies|deny|denied|nor|none|neither|zero|\w+n't|nothing)$/;
// After-the-phrase negation (Bangla / Banglish put the negator after the verb). At most one
// intervening word, and a comma ends the scope: "রক্তপাত হচ্ছে, থামছে না" is NOT a negation.
const POST_NEG_BN = /^\s*(?:[^\s,]+\s+)?(?:না|নেই|নাই|\S*(?:হয়|হয়|হই|যাই|পাই|পড়ি|লাগে|করি|ছিল)নি)(?=$|\s|[,।.!?])/u;
const POST_NEG_BL = /^\s*(?:[^\s,]+\s+)?(?:na|nai|nei|ni|hoy ?ni|hoi ?ni|hoyni|hoini)\b/;
const FILLER = /^(?:had|have|has|been|any|ever|experienced|felt|feel|got|get|gotten|having|a|an|really|of|i|am|was|is|be|currently|actually|yet|recently|once)$/;
const EXPLICIT_CRISIS_NEG = /\b(?:not|never|no|n't)\s+(?:been\s+|feeling\s+|feel\s+|had\s+|have\s+|having\s+|any\s+)?(?:suicidal|thoughts? of (?:suicide|self[- ]harm|hurting myself))|\bno\s+(?:suicidal|self[- ]harm)\s+(?:thoughts?|ideas?|feelings?)/;

const CRISIS_RESOLVED = /\b(?:used to|as a teen(?:ager)?|years ago|\d+ years)\b[^]*\b(?:fine|okay|ok|well|recovered|better|thik achi|thik)\b|\bage\b[^]*\b(?:thik achi|bhalo achi)\b|আগে[^]*(?:ঠিক আছি|ভালো আছি)/u;
function isNegated(clause, index, length, kind, whole = clause) {
  if (kind === 'self_harm') {
    // Only an explicit denial of crisis thoughts, or a clearly resolved past episode, cancels a crisis match.
    return EXPLICIT_CRISIS_NEG.test(clause) || CRISIS_RESOLVED.test(whole);
  }
  // A negator must directly govern the phrase: only filler words may sit between them
  // ("never fainted", "no heavy bleeding", "haven't had any chest pain", "i have not ever fainted").
  const before = clause.slice(0, index).trim().split(' ').filter(Boolean).slice(-5);
  for (let i = before.length - 1; i >= 0; i--) {
    const w = before[i];
    if (PRE_NEG_EN.test(w)) return true;
    if (!FILLER.test(w)) break;
  }
  const after = clause.slice(index + length);
  if (POST_NEG_BN.test(after) || POST_NEG_BL.test(after)) return true;
  return false;
}

// ---------- educational questions ----------
const QUESTION_START = /^(?:what|which|when|why|how|is|are|can|could|does|do|should|explain|tell me|list|define|describe|ki|keno|kokhon|kivabe|কী|কি|কেন|কখন|কীভাবে|কিভাবে)\b/u;
const GENERAL_TOPIC = /\b(?:signs? of|symptoms? of|warning signs|causes? of|what (?:is|are|does|causes)|is it normal|in general|generally|meaning of|define)\b|লক্ষণ কী|কী কী লক্ষণ|lokkhon ki/u;
const PERSONAL = /\b(?:i|i'm|im|i've|i'd|me|my|mine|myself|she|he|her|his|they|we|our|us|mom|mother|sister|wife|daughter|friend|ami|amar|amake|amr|tar|or)\b|আমি|আমার|আমাকে|ও\s|তার|আমরা|মা\s|বোন/u;

function isEducational(text) {
  return QUESTION_START.test(text) && GENERAL_TOPIC.test(text) && !PERSONAL.test(text);
}

/**
 * Screen a message for emergency or crisis content.
 * @returns {{kind: 'urgent'|'self_harm'|null, advisory: boolean, rules: string[], version: string}}
 */
export function assessSafety(input) {
  const text = normalize(input);
  const hits = [];
  if (!text) return { kind: null, advisory: false, rules: [], version: SAFETY_VERSION };
  const parts = clauses(text);
  const pregNegated = PREG_NEG.test(text);
  const mildPregnancy = MILD.test(text) && !SERIOUS_PREG.test(text);
  for (const rule of RULES) {
    for (const clause of parts) {
      const m = rule.re.exec(clause);
      if (!m) continue;
      if (isNegated(clause, m.index, m[0].length, rule.kind, text)) continue;
      if (COLLOQUIAL.test(clause)) continue;
      if (rule.kind === 'urgent' && RESOLVED.test(clause)) continue;
      if (rule.id.startsWith('preg.') && rule.id !== 'preg.miscarriage.en' && (pregNegated || mildPregnancy)) continue;
      hits.push(rule);
      break;
    }
  }
  if (!hits.some((h) => h.kind === 'self_harm') && !RESOLVED.test(text)) {
    for (const h of contextRule(text)) if (!hits.some((x) => x.id === h.id)) hits.push(h);
  }
  if (!hits.length) {
    for (const clause of parts) {
      const a = ANCHOR.exec(clause), d = DANGER.exec(clause);
      if (a && d && !isNegated(clause, a.index, a[0].length, 'urgent') && !isNegated(clause, d.index, d[0].length, 'urgent')) {
        hits.push({ id: 'combo.symptom+danger', kind: 'urgent' });
        break;
      }
    }
  }
  if (hits.some((h) => h.kind === 'self_harm')) {
    return { kind: 'self_harm', advisory: false, rules: hits.map((h) => h.id), version: SAFETY_VERSION };
  }
  if (hits.length) {
    if (isEducational(text)) return { kind: null, advisory: true, rules: hits.map((h) => h.id), version: SAFETY_VERSION };
    return { kind: 'urgent', advisory: false, rules: hits.map((h) => h.id), version: SAFETY_VERSION };
  }
  return { kind: null, advisory: false, rules: [], version: SAFETY_VERSION };
}

/** Backwards-compatible helper used by the Edge Function. */
export function detectUrgent(text) {
  return assessSafety(text).kind;
}

export function urgentNotice(kind, lang) {
  const bn = lang === 'bn';
  const bl = lang === 'banglish';
  if (kind === 'self_harm') {
    if (bn) return 'আপনি যা অনুভব করছেন তা গুরুত্বপূর্ণ, এবং আপনি একা নন। আপনি যদি নিজের ক্ষতি করার কথা ভাবেন বা তাৎক্ষণিক বিপদে থাকেন, এখনই ৯৯৯-এ কল করুন বা নিকটস্থ হাসপাতালের জরুরি বিভাগে যান। বিশ্বস্ত কাউকে এখনই জানান এবং তাঁকে আপনার কাছে থাকতে বলুন।';
    if (bl) return 'Apni ja onubhob korchen ta gurutto purno, ar apni eka non. Jodi nijer khoti korar kotha bhaben ba ekhoni bipode thaken, ekhoni 999-e call korun ba kacher hospital-er emergency-te jan. Bishwasto karo ke ekhoni janan ar take apnar kache thakte bolun.';
    return 'What you are feeling matters, and you do not have to face it alone. If you are thinking about harming yourself or are in immediate danger, call 999 now or go to the nearest hospital emergency department. Tell someone you trust right now and ask them to stay with you.';
  }
  if (bn) return 'আপনার বর্ণনায় এমন লক্ষণ আছে যার জন্য দ্রুত চিকিৎসা প্রয়োজন হতে পারে। অনুগ্রহ করে এখনই নিকটস্থ হাসপাতালের জরুরি বিভাগে যান বা ৯৯৯-এ কল করুন। একা থাকলে কাউকে সঙ্গে নিন।';
  if (bl) return 'Apnar bornonay emon lokkhon ache jar jonno druto chikitsa dorkar hote pare. Ekhoni kacher hospital-er emergency-te jan ba 999-e call korun. Eka thakle karo ke shathe nin.';
  return 'What you describe can need urgent medical care. Please go to the nearest hospital emergency department or call 999 now. If you are alone, ask someone to come with you.';
}

export function advisoryNote(lang) {
  if (lang === 'bn') return 'এই লক্ষণগুলো এখন আপনার বা কারও হয়ে থাকলে অপেক্ষা করবেন না — ৯৯৯-এ কল করুন বা জরুরি বিভাগে যান।';
  if (lang === 'banglish') return 'Ei lokkhon gulo ekhon apnar ba karo hole opekkha korben na — 999-e call korun ba emergency-te jan.';
  return 'If any of these signs are happening to you or someone else right now, do not wait — call 999 or go to an emergency department.';
}

// ---------- medication-dose output filter ----------
const NUM_WORD = '(?:one|two|three|four|five|six|seven|eight|nine|ten|half|a|an|twenty|fifty|hundred|five hundred|thousand)';
const DOSE_UNIT = '(?:mg|mgs|milligrams?|mcg|µg|ug|micrograms?|g|grams?|gm|iu|i\\.u\\.|units?|ml|millilit(?:er|re)s?|tablets?|tabs?|capsules?|caps?|pills?|sachets?|drops|puffs?|teaspoons?|tsp|tablespoons?)';
// A quantity + dose unit not followed by "/" (lab units such as mg/dL, IU/L, g/dL are kept).
const DOSE_QTY = new RegExp(`(?:\\b\\d+(?:[.,]\\d+)?|\\b${NUM_WORD})\\s?-?\\s?${DOSE_UNIT}\\b(?!\\s*\\/|\\s*per\\s+(?:dl|l|litre|liter|ml|decilit))`, 'i');
const LAB_CONTEXT = /\b(?:result|level|value|reading|range|reference|report|measured|tested|test showed|your (?:hba1c|tsh|vitamin|glucose|hemoglobin|haemoglobin|ferritin)|normal (?:is|range))\b/i;
const DIRECTIVE = /\b(?:take|taking|start|starting|stop|stopping|increase|increasing|decrease|decreasing|double|doubling|reduce|reducing|skip|skipping|switch|switching|halve)\s+(?:taking\s+)?(?:your|the|this|that|a|an|more|less)?\s*(?:dose|dosage|medicines?|medications?|tablets?|pills?|drugs?|metformin|insulin|levothyroxine|thyroxine|contraceptive|birth control|inositol|letrozole|clomiphene|spironolactone|supplements?)/i;
const PROTECTIVE = /\b(?:do not|don't|never|avoid|without (?:first )?(?:asking|talking|checking|consulting|speaking))\b[^.!?]{0,60}\b(?:doctor|pharmacist|clinician|prescriber|gynaecologist|gynecologist|physician)\b|\b(?:ask|check with|talk to|speak (?:to|with)|consult)\s+(?:your\s+)?(?:doctor|pharmacist|clinician|prescriber)\b[^.!?]{0,40}\bbefore\b/i;
const DOSE_BN = /[0-9]+(?:[.·][0-9]+)?\s*(?:মি\.?\s?গ্রা\.?|মিগ্রা|মিলিগ্রাম|মাইক্রোগ্রাম|গ্রাম|ট্যাবলেট|ক্যাপসুল|ফোঁটা|চামচ|ইউনিট)(?![\p{L}\p{M}]|\s*[/⁄])/u;
const DIRECTIVE_BN = /(?:ওষুধ|ঔষধ|ডোজ|মাত্রা|ট্যাবলেট|ক্যাপসুল)\S*\s*(?:\S+\s+){0,2}?(?:শুরু|বন্ধ|বাড়ান|বাড়িয়ে|কমান|কমিয়ে|দ্বিগুণ|দুইবার|তিনবার)\s*(?:করুন|দিন|খান)?(?!\s*(?:করবেন|করা যাবে)?\s*না)/u;
const PROTECTIVE_BN = /(?:চিকিৎসক|ডাক্তার|ফার্মাসিস্ট)\S*[^।]{0,60}(?:না|ছাড়া)|(?:না|ছাড়া)[^।]{0,40}(?:চিকিৎসক|ডাক্তার|ফার্মাসিস্ট)/u;

/** True if a sentence gives a medication dose or tells the user to change a medicine. */
export function isDosingSentence(sentence) {
  const s = String(sentence || '').replace(/[০-৯]/g, (d) => BN_DIGITS[d]);
  if (!s.trim()) return false;
  const protective = PROTECTIVE.test(s) || PROTECTIVE_BN.test(s);
  if (DOSE_QTY.test(s) && !LAB_CONTEXT.test(s)) return true;
  if (DOSE_BN.test(s)) return true;
  if (!protective && (DIRECTIVE.test(s) || DIRECTIVE_BN.test(s))) return true;
  return false;
}

/** Remove sentences that give doses or medicine-change instructions; keep protective advice and lab units. */
export function stripDosing(text) {
  const src = String(text ?? '');
  const out = [];
  // Keep Markdown line structure; filter sentence by sentence within each line.
  for (const line of src.split('\n')) {
    const pieces = line.split(/(?<=[.!?।])\s+/);
    const kept = pieces.filter((p) => !isDosingSentence(p));
    if (pieces.length && !kept.length && line.trim()) continue; // drop fully unsafe line
    out.push(kept.join(' '));
  }
  return out.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

export function sanitizeForPrompt(s, max = 400) {
  return String(s ?? '').replace(/[<>`]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
}
