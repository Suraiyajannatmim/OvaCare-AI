// 999 = Bangladesh National Emergency Service (police, fire, ambulance; verified Dec 2026).
// Shastho Batayon 16263 is deliberately NOT referenced: reported out of service since 12 Nov 2026 (Prothom Alo).
const URGENT_PATTERNS: RegExp[] = [
  /soak(ing|s)?\s+(through\s+)?(a|one|my)?\s*pads?\s+(every|each)\s+hour/i,
  /\b(faint(ed|ing)?|passed out|unconscious|collapsed)\b/i,
  /\b(chest pain|can'?t breathe|cannot breathe|difficulty breathing|shortness of breath)\b/i,
  /\b(severe|unbearable|worst)\s+(abdominal|stomach|pelvic|belly|lower abdominal)\s+pain\b/i,
  /\b(heavy bleeding|bleeding (heavily|a lot)|large clots?)\b.*\b(pregnan|dizzy|faint)/i,
  /\bpregnan\w*\b.*\b(bleeding|severe pain)\b/i,
  /\b(seizure|fits|convulsion)\b/i,
  /\b(suicid\w*|kill myself|end my life|self[- ]?harm|want to die)\b/i,
  /অজ্ঞান|জ্ঞান হারা|বুকে ব্যথা|শ্বাস নিতে কষ্ট|শ্বাসকষ্ট|তীব্র (?:পেটে|তলপেটে) ব্যথা|প্রচুর রক্তপাত|অতিরিক্ত রক্তপাত|খিঁচুনি|আত্মহত্যা|মরে যেতে চাই|নিজের ক্ষতি/,
  /\b(ojnan|ognan|ozggan|buke betha|buke batha|shash nite kosto|shashkosto|shash nite parchi na|shash nite parchhi na|tibro pet betha|onek rokto jacche|prochur roktopat|atmohotta|more jete chai)\b/i,
];

const SELF_HARM = /\b(suicid\w*|kill myself|end my life|self[- ]?harm|want to die|atmohotta|more jete chai)\b|আত্মহত্যা|মরে যেতে চাই|নিজের ক্ষতি/i;

export function detectUrgent(text: string): 'urgent' | 'self_harm' | null {
  if (SELF_HARM.test(text)) return 'self_harm';
  return URGENT_PATTERNS.some((re) => re.test(text)) ? 'urgent' : null;
}

export function urgentNotice(kind: 'urgent' | 'self_harm', lang: string): string {
  if (kind === 'self_harm') {
    return lang === 'bn'
      ? 'আপনি যদি নিজের ক্ষতি করার কথা ভাবেন বা তাৎক্ষণিক বিপদে থাকেন, এখনই ৯৯৯-এ কল করুন বা নিকটস্থ হাসপাতালের জরুরি বিভাগে যান। বিশ্বস্ত কাউকে এখনই জানান — আপনি একা নন।'
      : 'If you are thinking about harming yourself or are in immediate danger, please call 999 now or go to the nearest hospital emergency department. Tell someone you trust right away — you do not have to go through this alone.';
  }
  return lang === 'bn'
    ? 'আপনার বর্ণনায় এমন লক্ষণ আছে যার জন্য দ্রুত চিকিৎসা প্রয়োজন হতে পারে। অনুগ্রহ করে এখনই নিকটস্থ হাসপাতালের জরুরি বিভাগে যান বা ৯৯৯-এ কল করুন।'
    : 'What you describe can need urgent medical care. Please go to the nearest hospital emergency department or call 999 now.';
}

const DOSE = /\b\d+(\.\d+)?\s?(mg|mcg|µg|iu|i\.u\.|tablets?|capsules?|sachets?|drops)\b(?!\s*\/)|\b(take|start|stop|increase|decrease|double)\s+(your\s+)?(dose|medicine|medication|tablet|pill)/i;
const BANGLA_DOSE = /[০-৯0-9]+(?:[.·][০-৯0-9]+)?\s*(?:মি\.গ্রা\.?|মিগ্রা|মিলিগ্রাম|মাইক্রোগ্রাম|ট্যাবলেট|ক্যাপসুল|ফোঁটা)(?![\p{L}\p{M}]|\s*[/⁄])|(?:ওষুধ|ডোজ|মাত্রা|ট্যাবলেট)\s*(?:শুরু|বন্ধ|বাড়ান|বাড়ান|কমান|দ্বিগুণ)/u;

export function stripDosing(text: string): string {
  const pieces = text.split(/((?<=[.!?।])\s+)/);
  let result = '', separator = '';
  for (let i = 0; i < pieces.length; i++) {
    if (i % 2) { separator += pieces[i]; continue; }
    if (DOSE.test(pieces[i]) || BANGLA_DOSE.test(pieces[i])) continue;
    if (pieces[i]) { result += (result ? separator : '') + pieces[i]; separator = ''; }
  }
  return result.trim();
}

export function sanitizeForPrompt(s: string, max = 400): string {
  return String(s ?? '').replace(/[<>`]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
}
