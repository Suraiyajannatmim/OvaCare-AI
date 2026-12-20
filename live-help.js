// OvaCare Help Center and first-run guided tour.
// Self-contained: no network calls, no health data. The only stored value is a
// non-sensitive device flag recording that the tour was finished or skipped.

import { suggestTool } from './navigation/tool-intent.js';

export const TOUR_KEY = 'ovacare-tour-v1';
const HELP_VERSION = '2026-12-19';

/* ------------------------------------------------------------------ */
/* Small DOM helpers                                                   */
/* ------------------------------------------------------------------ */
function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs || {})) {
    if (value == null || value === false) continue;
    if (key === 'class') node.className = value;
    else if (key === 'text') node.textContent = value;
    else if (key.startsWith('on') && typeof value === 'function') node.addEventListener(key.slice(2), value);
    else node.setAttribute(key, value === true ? '' : String(value));
  }
  for (const child of children.flat()) if (child != null && child !== false) node.append(child);
  return node;
}
const ICONS = {
  home: 'M4 11 12 4l8 7v9h-5v-6H9v6H4z',
  cycle: 'M12 3a9 9 0 1 0 9 9M12 3v4M12 3h4M12 8c-1 2-3 4-3 6a3 3 0 0 0 6 0c0-2-2-4-3-6Z',
  chart: 'M4 4v16h16M7 15l4-5 4 3 5-6',
  check: 'M4 12l5 5L20 6',
  report: 'M6 3h8l4 4v14H6zM14 3v5h4M9 12h6M9 16h6',
  timeline: 'M4 18h16M6 15l4-4 3 3 5-6',
  chat: 'M21 11.5a9 9 0 0 1-9 9 10 10 0 0 1-4-.8L3 21l1.3-5A9 9 0 1 1 21 11.5Z',
  heart: 'M12 20 4.5 12.5a5 5 0 0 1 7.5-6 5 5 0 0 1 7.5 6Z',
  doctor: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4 21v-2a8 8 0 0 1 16 0v2',
  calendar: 'M4 6h16v15H4zM8 3v6M16 3v6M4 11h16',
  shield: 'M12 3 5 6v6c0 4 3 7.5 7 9 4-1.5 7-5 7-9V6z M9 12l2 2 4-4',
  visit: 'M7 3h10v18H7zM10 7h4M10 11h4M10 15h2',
  play: 'M8 5v14l11-7z',
  book: 'M4 5a2 2 0 0 1 2-2h14v16H6a2 2 0 0 0-2 2zM4 5v16',
  compass: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM15.5 8.5l-2 5-5 2 2-5z',
  help: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .8-1 1.5v.7M12 17h.01',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14ZM20 20l-4-4',
  download: 'M12 4v11M7 10l5 5 5-5M5 20h14',
};
export function helpIcon(name, cls = 'help-icon') {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  for (const [k, v] of Object.entries({ fill: 'none', stroke: 'currentColor', 'stroke-width': '1.8', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })) svg.setAttribute(k, v);
  const path = document.createElementNS(svg.namespaceURI, 'path');
  path.setAttribute('d', ICONS[name] || ICONS.help);
  svg.append(path);
  return el('span', { class: cls }, svg);
}

/* ------------------------------------------------------------------ */
/* Content (English and Bangla)                                        */
/* ------------------------------------------------------------------ */
const UI = {
  en: {
    title: 'Help & user guide',
    eyebrow: 'Help Center',
    lede: 'Everything you need to get started with OvaCare, in one place. Search, watch the walkthrough or take the short guided tour.',
    search: 'Search help',
    searchPlaceholder: 'Search, e.g. “report”, “period” or “Bangla”',
    toolHint: 'Describe what you want to do in English, বাংলা or Banglish. Suggestions run on this device, not medical advice.',
    toolSuggestion: 'Suggested tool · local trained model',
    results: n => (n === 1 ? '1 result' : n + ' results'),
    noResults: 'No matching help topics. Try “report”, “period”, “doctor” or “Bangla”.',
    watch: 'Watch the walkthrough',
    watchSub: 'A 3-minute video tour of a fictional patient journey.',
    tour: 'Take the guided tour',
    tourSub: 'One minute. Shows where to start and how to find everything.',
    tourButton: 'Start tour',
    manual: 'Download the user manual',
    manualSub: 'Illustrated step-by-step guide (PDF). The AI Guide screenshot shows the earlier demo.',
    manualEn: 'English PDF',
    manualBn: 'বাংলা PDF',
    videoTitle: 'Product walkthrough',
    videoNote: 'English narration with captions. All people and health records shown are fictional. The AI Guide scene shows the earlier demo; guest answers now use matching knowledge-base summaries.',
    videoFallback: 'Your browser cannot play this video. Download it instead.',
    downloadVideo: 'Download video (MP4)',
    startTitle: 'Your first day with OvaCare',
    start: [
      ['Check in', 'Use the 30-second daily check-in at the top of Home: mood, flow, symptoms and sleep.'],
      ['Add your period dates', 'In Cycle, log or confirm your last periods. More history gives better statistics.'],
      ['See what it means', 'Open your evidence profile and add the suggested questions to a Doctor Visit Summary.'],
    ],
    featuresTitle: 'The 12 OvaCare features',
    featuresSub: 'Grouped by what you want to do. Open any topic for step-by-step instructions.',
    how: 'How to use it',
    good: 'Good to know',
    openFeature: name => 'Open ' + name,
    plus: 'Some parts with Plus',
    faqTitle: 'Frequently asked questions',
    troubleTitle: 'Troubleshooting',
    safetyTitle: 'Safety and medical limitations',
    safety: [
      'Emergency? For sudden severe pelvic pain, very heavy bleeding, fainting, trouble breathing, or pain or bleeding in pregnancy, call 999 or go to the nearest emergency department now. Do not wait for an app reply.',
      'OvaCare provides health education and care navigation. It does not diagnose, prescribe or replace a qualified clinician.',
      'Safety screening can miss emergencies. If something feels seriously wrong, trust that feeling and seek care.',
      'Never start, stop or change a prescribed medicine because of anything in this app.',
    ],
    close: 'Close help',
    links: 'Website',
    updated: 'Guide updated 19 December 2026',
    categories: { track: 'Track every day', understand: 'Understand your health', care: 'Get care and stay well', prepare: 'Prepare for your doctor' },
    demoNote: 'You are in the guest demo. Everything shown is fictional and stays in this browser.',
  },
  bn: {
    title: 'সহায়তা ও ব্যবহার নির্দেশিকা',
    eyebrow: 'সহায়তা কেন্দ্র',
    lede: 'OvaCare শুরু করতে যা দরকার, সব এক জায়গায়। খুঁজুন, ভিডিও দেখুন অথবা ছোট গাইডেড ট্যুরটি নিন।',
    search: 'সহায়তা খুঁজুন',
    searchPlaceholder: 'খুঁজুন, যেমন “রিপোর্ট”, “মাসিক” বা “ডাক্তার”',
    toolHint: 'ইংরেজি, বাংলা বা Banglish-এ কী করতে চান লিখুন। পরামর্শটি এই ডিভাইসেই তৈরি হয়; এটি চিকিৎসা পরামর্শ নয়।',
    toolSuggestion: 'প্রস্তাবিত টুল · স্থানীয় প্রশিক্ষিত মডেল',
    results: n => n + 'টি ফল',
    noResults: 'মিলে এমন কোনো বিষয় পাওয়া যায়নি। “রিপোর্ট”, “মাসিক”, “ডাক্তার” বা “ভাষা” লিখে দেখুন।',
    watch: 'ভিডিও গাইড দেখুন',
    watchSub: 'একজন কাল্পনিক ব্যবহারকারীর যাত্রা নিয়ে ৩ মিনিটের ভিডিও।',
    tour: 'গাইডেড ট্যুর নিন',
    tourSub: 'এক মিনিট। কোথা থেকে শুরু করবেন আর কোথায় কী আছে দেখায়।',
    tourButton: 'ট্যুর শুরু করুন',
    manual: 'ব্যবহার নির্দেশিকা ডাউনলোড করুন',
    manualSub: 'ছবিসহ ধাপে ধাপে নির্দেশিকা (PDF)। এআই গাইডের ছবিটি আগের ডেমোর।',
    manualEn: 'English PDF',
    manualBn: 'বাংলা PDF',
    videoTitle: 'প্রোডাক্ট ওয়াকথ্রু',
    videoNote: 'ইংরেজি বর্ণনা ও সাবটাইটেল। দেখানো সব ব্যক্তি ও স্বাস্থ্য তথ্য কাল্পনিক। এআই গাইডের দৃশ্যটি আগের ডেমোর; এখন গেস্ট উত্তর জ্ঞানভান্ডারের মিল থাকা সারাংশ থেকে আসে।',
    videoFallback: 'আপনার ব্রাউজারে ভিডিওটি চলছে না। ডাউনলোড করে দেখুন।',
    downloadVideo: 'ভিডিও ডাউনলোড (MP4)',
    startTitle: 'OvaCare-এ আপনার প্রথম দিন',
    start: [
      ['চেক-ইন করুন', 'হোমের ওপরে ৩০ সেকেন্ডের দৈনিক চেক-ইন দিন: মেজাজ, রক্তপাত, উপসর্গ ও ঘুম।'],
      ['মাসিকের তারিখ যোগ করুন', '“মাসিক” অংশে আগের মাসিকগুলো লিখুন বা নিশ্চিত করুন। যত বেশি ইতিহাস, তত ভালো পরিসংখ্যান।'],
      ['এর অর্থ বুঝুন', 'এভিডেন্স প্রোফাইল খুলুন এবং প্রস্তাবিত প্রশ্নগুলো চিকিৎসকের স্বাস্থ্যসারাংশে যোগ করুন।'],
    ],
    featuresTitle: 'OvaCare-এর ১২টি ফিচার',
    featuresSub: 'আপনি কী করতে চান সেই অনুযায়ী সাজানো। ধাপে ধাপে নির্দেশনার জন্য যেকোনো বিষয় খুলুন।',
    how: 'কীভাবে ব্যবহার করবেন',
    good: 'জেনে রাখুন',
    openFeature: name => name + ' খুলুন',
    plus: 'কিছু অংশ Plus-এ',
    faqTitle: 'সাধারণ প্রশ্নোত্তর',
    troubleTitle: 'সমস্যা ও সমাধান',
    safetyTitle: 'নিরাপত্তা ও চিকিৎসাগত সীমাবদ্ধতা',
    safety: [
      'জরুরি অবস্থা? হঠাৎ তীব্র তলপেটে ব্যথা, অতিরিক্ত রক্তপাত, অজ্ঞান হওয়া, শ্বাসকষ্ট, অথবা গর্ভাবস্থায় ব্যথা বা রক্তপাত হলে এখনই ৯৯৯-এ কল করুন বা নিকটস্থ জরুরি বিভাগে যান। অ্যাপের উত্তরের জন্য অপেক্ষা করবেন না।',
      'OvaCare স্বাস্থ্য শিক্ষা ও সঠিক সেবা খুঁজে পেতে সহায়তা করে। এটি রোগনির্ণয় করে না, ওষুধ দেয় না এবং চিকিৎসকের বিকল্প নয়।',
      'নিরাপত্তা যাচাই সব জরুরি অবস্থা ধরতে নাও পারে। গুরুতর কিছু মনে হলে দেরি না করে চিকিৎসা নিন।',
      'এই অ্যাপের কোনো তথ্যের ভিত্তিতে নির্ধারিত ওষুধ শুরু, বন্ধ বা পরিবর্তন করবেন না।',
    ],
    close: 'সহায়তা বন্ধ করুন',
    links: 'ওয়েবসাইট',
    updated: 'নির্দেশিকা হালনাগাদ: ১৯ ডিসেম্বর ২০২৬',
    categories: { track: 'প্রতিদিনের ট্র্যাকিং', understand: 'নিজের স্বাস্থ্য বুঝুন', care: 'সেবা নিন ও সুস্থ থাকুন', prepare: 'চিকিৎসকের জন্য প্রস্তুতি' },
    demoNote: 'আপনি গেস্ট ডেমোতে আছেন। দেখানো সব তথ্য কাল্পনিক এবং শুধু এই ব্রাউজারে থাকে।',
  },
};

export const FEATURES = [
  {
    id: 'home', section: 'home', category: 'track', icon: 'home',
    en: { name: 'Personalized dashboard', short: 'Home', summary: 'Your daily starting point: today’s check-in, cycle day, evidence profile and next care task in one view.',
      steps: ['Open Home from the main navigation.', 'Start with the check-in bar at the top. It takes about 30 seconds.', 'Use the three cards to jump to your cycle, your evidence profile or your next appointment.', 'Open “More health details” for body metrics, wellness, upcoming care and reports.'],
      note: 'A dash means nothing was logged. Missing data is never shown as zero.', keywords: 'home dashboard overview start check-in streak' },
    bn: { name: 'ব্যক্তিগত ড্যাশবোর্ড', short: 'হোম', summary: 'প্রতিদিনের শুরু এখান থেকে: আজকের চেক-ইন, মাসিকের দিন, এভিডেন্স প্রোফাইল আর পরবর্তী সেবা, সব এক নজরে।',
      steps: ['মূল মেনু থেকে “হোম” খুলুন।', 'ওপরের চেক-ইন অংশ দিয়ে শুরু করুন। প্রায় ৩০ সেকেন্ড লাগে।', 'তিনটি কার্ড থেকে মাসিক, এভিডেন্স প্রোফাইল বা পরবর্তী অ্যাপয়েন্টমেন্টে যান।', 'শরীরের মাপ, সুস্থতা, আসন্ন সেবা ও রিপোর্ট দেখতে “আরও স্বাস্থ্য তথ্য” খুলুন।'],
      note: 'ড্যাশ (—) মানে কিছু লেখা হয়নি। না-লেখা তথ্য কখনো শূন্য হিসেবে দেখানো হয় না।', keywords: 'হোম ড্যাশবোর্ড চেক-ইন শুরু' },
  },
  {
    id: 'cycle', section: 'cycle', category: 'track', icon: 'cycle',
    en: { name: 'Cycle tracking & daily check-in', short: 'Cycle', summary: 'Log flow, symptoms, mood, sleep and water on a calendar. OvaCare calculates your cycle day and averages.',
      steps: ['Open Cycle.', 'Tap a date on the calendar, then choose flow, symptoms or mood. Each choice saves automatically.', 'Use the Quick log buttons to record today’s flow in one tap.', 'Confirm the first and last day of each period under “Confirm period dates” for more accurate statistics.'],
      note: 'A next-period estimate appears only when your history is consistent enough. Seek urgent care for sudden severe pelvic pain or very heavy bleeding with dizziness.', keywords: 'period menstrual cycle calendar flow bleeding symptoms mood sleep water log check-in' },
    bn: { name: 'মাসিক ট্র্যাকিং ও দৈনিক চেক-ইন', short: 'মাসিক', summary: 'ক্যালেন্ডারে রক্তপাত, উপসর্গ, মেজাজ, ঘুম ও পানি লিখুন। OvaCare আপনার মাসিকের দিন ও গড় হিসাব করে।',
      steps: ['“মাসিক” খুলুন।', 'ক্যালেন্ডারে একটি তারিখ ট্যাপ করে রক্তপাত, উপসর্গ বা মেজাজ বেছে নিন। প্রতিটি পছন্দ নিজে থেকেই সেভ হয়।', 'এক ট্যাপে আজকের রক্তপাত লিখতে Quick log বোতাম ব্যবহার করুন।', 'আরও নির্ভুল পরিসংখ্যানের জন্য “মাসিকের তারিখ নিশ্চিত করুন” অংশে প্রতিটি মাসিকের প্রথম ও শেষ দিন নিশ্চিত করুন।'],
      note: 'পর্যাপ্ত ও নিয়মিত ইতিহাস থাকলেই পরবর্তী মাসিকের অনুমান দেখা যায়। হঠাৎ তীব্র তলপেটে ব্যথা বা মাথা ঘোরার সঙ্গে অতিরিক্ত রক্তপাত হলে জরুরি চিকিৎসা নিন।', keywords: 'মাসিক পিরিয়ড ক্যালেন্ডার রক্তপাত উপসর্গ মেজাজ ঘুম পানি' },
  },
  {
    id: 'analytics', section: 'analytics', category: 'track', icon: 'chart', plus: true,
    en: { name: 'Health analytics', short: 'Health Analytics', summary: 'See your own recorded patterns over 7 or 30 days, together with the PCOS · PMOS evidence profile.',
      steps: ['Open Health Analytics (under Track).', 'Choose a period: 7 or 30 days. Longer 90-day insights are included with Plus.', 'Read each observation and tap “Why am I seeing this?” to see the guideline source.', 'Use “Copy questions” to take the suggested questions to your doctor.'],
      note: 'Observations compare your own records with the 2023 international PCOS guideline. They are not a diagnosis or a risk score.', keywords: 'analytics trends charts evidence profile pcos pmos guideline statistics median cycle' },
    bn: { name: 'স্বাস্থ্য বিশ্লেষণ', short: 'স্বাস্থ্য বিশ্লেষণ', summary: '৭ বা ৩০ দিনের নিজের লেখা তথ্যের ধরন দেখুন, সঙ্গে PCOS · PMOS এভিডেন্স প্রোফাইল।',
      steps: ['“স্বাস্থ্য বিশ্লেষণ” খুলুন (ট্র্যাকিং অংশে)।', 'সময়কাল বেছে নিন: ৭ বা ৩০ দিন। ৯০ দিনের বিশ্লেষণ Plus-এ পাওয়া যায়।', 'প্রতিটি পর্যবেক্ষণ পড়ুন এবং গাইডলাইনের উৎস দেখতে “কেন দেখছি?” ট্যাপ করুন।', 'প্রস্তাবিত প্রশ্নগুলো চিকিৎসকের কাছে নিতে “Copy questions” ব্যবহার করুন।'],
      note: 'পর্যবেক্ষণগুলো আপনার তথ্যকে ২০২৩ সালের আন্তর্জাতিক PCOS গাইডলাইনের সঙ্গে তুলনা করে। এগুলো রোগনির্ণয় বা ঝুঁকির স্কোর নয়।', keywords: 'বিশ্লেষণ চার্ট প্রবণতা এভিডেন্স প্রোফাইল গাইডলাইন' },
  },
  {
    id: 'assessment', section: 'assessment', category: 'understand', icon: 'check',
    en: { name: 'PCOS screening & evidence profile', short: 'Health assessment', summary: 'Answer nine guideline-informed questions to find topics worth discussing with a clinician.',
      steps: ['Open Health assessment (under Track), or tap PCOS screening on Home.', 'Answer the safety questions first. If you have emergency symptoms, call 999 instead of continuing.', 'Answer the cycle and symptom questions. “Not sure” is always allowed.', 'Press “Review my answers” to read your educational summary, and save it if you wish.'],
      note: 'No diagnosis or probability score is produced. Answers stay on your device unless you choose to save them.', keywords: 'pcos pmos screening assessment questionnaire hair acne irregular periods guideline' },
    bn: { name: 'PCOS স্ক্রিনিং ও এভিডেন্স প্রোফাইল', short: 'স্বাস্থ্য মূল্যায়ন', summary: 'গাইডলাইন-ভিত্তিক নয়টি প্রশ্নের উত্তর দিয়ে জানুন কোন বিষয়গুলো চিকিৎসকের সঙ্গে আলোচনা করা উচিত।',
      steps: ['“স্বাস্থ্য মূল্যায়ন” খুলুন (ট্র্যাকিং অংশে), অথবা হোমে “PCOS মূল্যায়ন” ট্যাপ করুন।', 'প্রথমে নিরাপত্তা প্রশ্নের উত্তর দিন। জরুরি উপসর্গ থাকলে ফর্ম চালিয়ে না গিয়ে ৯৯৯-এ কল করুন।', 'মাসিক ও উপসর্গ বিষয়ক প্রশ্নের উত্তর দিন। “নিশ্চিত নই” সবসময় বেছে নেওয়া যায়।', 'শিক্ষামূলক সারাংশ দেখতে “উত্তর পর্যালোচনা করুন” চাপুন, চাইলে সেভ করুন।'],
      note: 'কোনো রোগনির্ণয় বা সম্ভাবনার স্কোর দেওয়া হয় না। আপনি সেভ না করলে উত্তরগুলো আপনার ডিভাইসেই থাকে।', keywords: 'পিসিওএস স্ক্রিনিং মূল্যায়ন প্রশ্ন লোম ব্রণ অনিয়মিত' },
  },
  {
    id: 'reports', section: 'reports', category: 'understand', icon: 'report', plus: true,
    en: { name: 'Medical report scanner', short: 'Reports', summary: 'Upload a lab report. AI reads the values, you verify each one, and only confirmed values are explained and charted.',
      steps: ['Open Reports and upload a PDF, JPG, PNG or WEBP file up to 9 MB. In the guest demo, open the sample report.', 'Compare each extracted value with your original report and correct anything that is wrong.', 'Confirm the values. Each status is calculated from the reference range printed on your report.', 'Read the plain-language explanation. Detailed AI interpretation is included with Plus.'],
      note: 'Nothing enters your record until you confirm it. Reference ranges differ between laboratories.', keywords: 'report upload scan lab blood test cbc ocr extract verify confirm explanation pdf photo' },
    bn: { name: 'মেডিকেল রিপোর্ট স্ক্যানার', short: 'রিপোর্ট', summary: 'ল্যাব রিপোর্ট আপলোড করুন। এআই মানগুলো পড়ে, আপনি প্রতিটি যাচাই করেন, আর শুধু নিশ্চিত করা মানগুলোরই ব্যাখ্যা ও চার্ট হয়।',
      steps: ['“রিপোর্ট” খুলে ৯ MB পর্যন্ত PDF, JPG, PNG বা WEBP ফাইল আপলোড করুন। গেস্ট ডেমোতে নমুনা রিপোর্ট খুলুন।', 'প্রতিটি পড়া মান আসল রিপোর্টের সঙ্গে মিলিয়ে দেখুন এবং ভুল থাকলে ঠিক করুন।', 'মানগুলো নিশ্চিত করুন। রিপোর্টে ছাপা রেফারেন্স রেঞ্জ থেকে প্রতিটির অবস্থা হিসাব হয়।', 'সহজ ভাষার ব্যাখ্যা পড়ুন। বিস্তারিত এআই ব্যাখ্যা Plus-এ পাওয়া যায়।'],
      note: 'আপনি নিশ্চিত না করা পর্যন্ত কিছুই আপনার রেকর্ডে যোগ হয় না। রেফারেন্স রেঞ্জ ল্যাবভেদে আলাদা হয়।', keywords: 'রিপোর্ট আপলোড স্ক্যান ল্যাব রক্ত পরীক্ষা যাচাই নিশ্চিত ব্যাখ্যা' },
  },
  {
    id: 'timeline', section: 'timeline', category: 'understand', icon: 'timeline',
    en: { name: 'Verified timeline', short: 'Verified timeline', summary: 'Charts how your confirmed lab results change from one report to the next.',
      steps: ['Open Verified timeline (under Reports).', 'Choose a test and unit, for example Hemoglobin (g/dL).', 'Read the chart and the table, which shows each laboratory’s printed interval.'],
      note: 'Only confirmed values from current verified reports appear. Trends are descriptive and are not a diagnosis.', keywords: 'timeline history trend chart lab results hemoglobin compare over time' },
    bn: { name: 'নিশ্চিত রিপোর্টের ইতিহাস', short: 'নিশ্চিত রিপোর্টের ইতিহাস', summary: 'এক রিপোর্ট থেকে পরের রিপোর্টে আপনার নিশ্চিত ল্যাব ফল কীভাবে বদলায়, চার্টে দেখায়।',
      steps: ['“নিশ্চিত রিপোর্টের ইতিহাস” খুলুন (রিপোর্ট অংশে)।', 'একটি পরীক্ষা ও একক বেছে নিন, যেমন Hemoglobin (g/dL)।', 'চার্ট ও টেবিল পড়ুন; টেবিলে প্রতিটি ল্যাবের ছাপা রেঞ্জ দেখানো থাকে।'],
      note: 'শুধু বর্তমান যাচাই করা রিপোর্টের নিশ্চিত মান দেখানো হয়। প্রবণতা বর্ণনামূলক, রোগনির্ণয় নয়।', keywords: 'ইতিহাস টাইমলাইন চার্ট ল্যাব ফল হিমোগ্লোবিন তুলনা' },
  },
  {
    id: 'guide', section: 'guide', category: 'understand', icon: 'chat', plus: true,
    en: { name: 'AI Guide', short: 'AI Guide', summary: 'Ask health questions in English, বাংলা or Banglish and get answers grounded in reviewed sources, with citations.',
      steps: ['Open AI Guide.', 'Choose a language and type your question, or tap a suggested question.', 'Open “Data shared” to control which of your records the Guide may use.', 'Check the source links under each answer.'],
      note: 'Every message is safety-screened first. Emergency messages, such as severe pain or heavy bleeding, show 999 guidance immediately. Free includes 8 messages a day and Plus includes 30. In the guest demo, answers are matching summaries from OvaCare’s curated knowledge base with their sources, not live AI.', keywords: 'ai guide chat ask question bangla banglish english citation source safety emergency 999 messages' },
    bn: { name: 'এআই গাইড', short: 'এআই সহায়তা', summary: 'ইংরেজি, বাংলা বা বাংলিশে স্বাস্থ্য বিষয়ক প্রশ্ন করুন; যাচাই করা উৎসভিত্তিক উত্তর পাবেন, সঙ্গে সূত্র।',
      steps: ['“এআই সহায়তা” খুলুন।', 'ভাষা বেছে নিয়ে প্রশ্ন লিখুন, অথবা প্রস্তাবিত কোনো প্রশ্ন ট্যাপ করুন।', 'গাইড আপনার কোন রেকর্ড ব্যবহার করতে পারবে তা ঠিক করতে “শেয়ার করা তথ্য” খুলুন।', 'প্রতিটি উত্তরের নিচে উৎসের লিংক দেখে নিন।'],
      note: 'প্রতিটি বার্তা আগে নিরাপত্তা যাচাই হয়। তীব্র ব্যথা বা অতিরিক্ত রক্তপাতের মতো জরুরি বার্তায় সঙ্গে সঙ্গে ৯৯৯-এর নির্দেশনা দেখায়। Free-তে দিনে ৮টি এবং Plus-এ ৩০টি বার্তা। গেস্ট ডেমোর উত্তরগুলো OvaCare-এর জ্ঞানভান্ডারের মিল থাকা সারাংশ ও তার উৎস, লাইভ এআই নয়।', keywords: 'এআই গাইড চ্যাট প্রশ্ন বাংলা বাংলিশ উৎস নিরাপত্তা জরুরি ৯৯৯' },
  },
  {
    id: 'plan', section: 'plan', category: 'care', icon: 'heart', plus: true,
    en: { name: 'Care plan & wellness', short: 'Care plan', summary: 'Daily tasks, meal ideas, movement and medication reminders, adapted to your profile and last week’s check-ins.',
      steps: ['Open Care plan (under Care).', 'Tick off today’s tasks. The plan adapts each week and explains why.', 'Choose a food preference for affordable Bangladeshi meal ideas. Personalized AI meals are included with Plus.', 'Add medication reminders only for medicines already prescribed to you.'],
      note: 'Suggestions are general wellbeing steps. OvaCare never recommends medicines or doses.', keywords: 'care plan wellness tasks meals diet food exercise movement medication reminder weekly progress' },
    bn: { name: 'যত্ন পরিকল্পনা ও সুস্থতা', short: 'যত্ন পরিকল্পনা', summary: 'আপনার প্রোফাইল ও গত সপ্তাহের চেক-ইন অনুযায়ী দৈনিক কাজ, খাবারের ধারণা, ব্যায়াম ও ওষুধের রিমাইন্ডার।',
      steps: ['“যত্ন পরিকল্পনা” খুলুন (যত্ন অংশে)।', 'আজকের কাজগুলো টিক দিন। পরিকল্পনা প্রতি সপ্তাহে বদলায় এবং কারণ জানায়।', 'সাশ্রয়ী বাংলাদেশি খাবারের ধারণা পেতে খাবারের পছন্দ বেছে নিন। ব্যক্তিগত এআই খাবার পরিকল্পনা Plus-এ।', 'শুধু চিকিৎসকের দেওয়া ওষুধের জন্যই রিমাইন্ডার যোগ করুন।'],
      note: 'পরামর্শগুলো সাধারণ সুস্থতার জন্য। OvaCare কখনো ওষুধ বা ডোজ সুপারিশ করে না।', keywords: 'যত্ন পরিকল্পনা সুস্থতা খাবার ব্যায়াম ওষুধ রিমাইন্ডার সাপ্তাহিক' },
  },
  {
    id: 'doctors', section: 'doctors', category: 'care', icon: 'doctor',
    en: { name: 'Doctor Finder', short: 'Doctor Finder', summary: 'Find gynecologists, endocrinologists and other specialists by division, district and area across Bangladesh.',
      steps: ['Open Doctor Finder (under Care).', 'Choose a division and district, and optionally an area or upazila.', 'Pick your health concern to see suitable specialties. You can filter for explicitly documented female doctors.', 'Prepare a visit note, then save an appointment reminder after you confirm the time with the clinic.'],
      note: 'OvaCare does not book appointments. Directory coverage is incomplete, so confirm details with the clinic.', keywords: 'doctor finder gynecologist endocrinologist specialist clinic district upazila division female doctor appointment' },
    bn: { name: 'চিকিৎসক খুঁজুন', short: 'চিকিৎসক খুঁজুন', summary: 'বিভাগ, জেলা ও এলাকা অনুযায়ী সারা বাংলাদেশে গাইনোকোলজিস্ট, এন্ডোক্রাইনোলজিস্টসহ বিশেষজ্ঞ খুঁজুন।',
      steps: ['“চিকিৎসক খুঁজুন” খুলুন (যত্ন অংশে)।', 'বিভাগ ও জেলা বেছে নিন, চাইলে এলাকা বা উপজেলাও।', 'উপযুক্ত বিশেষজ্ঞ দেখতে আপনার স্বাস্থ্য সমস্যা বেছে নিন। চাইলে নথিভুক্ত নারী চিকিৎসক ফিল্টার করুন।', 'ভিজিট নোট তৈরি করুন, আর ক্লিনিকে সময় নিশ্চিত করার পর অ্যাপয়েন্টমেন্ট রিমাইন্ডার সেভ করুন।'],
      note: 'OvaCare অ্যাপয়েন্টমেন্ট বুক করে না। তালিকা সম্পূর্ণ নয়, তাই ক্লিনিকে তথ্য নিশ্চিত করুন।', keywords: 'ডাক্তার চিকিৎসক গাইনি বিশেষজ্ঞ ক্লিনিক জেলা উপজেলা নারী চিকিৎসক' },
  },
  {
    id: 'care', section: 'care', category: 'care', icon: 'calendar',
    en: { name: 'Follow-up reminders', short: 'Follow-up', summary: 'Plan lab tests, appointments and check-ups with reminders in Bangladesh time.',
      steps: ['Open Follow-up (under Care).', 'Enter a title, type, date and time.', 'Choose when to be reminded: on time, 1 day before or 1 week before.', 'Mark it completed after the visit.'],
      note: 'Phone reminders are optional and can be switched on in Account. Delivery is best effort, so keep your own record of important appointments.', keywords: 'follow-up reminder appointment lab test checkup schedule notification calendar' },
    bn: { name: 'ফলো-আপ রিমাইন্ডার', short: 'ফলো-আপ', summary: 'বাংলাদেশ সময় অনুযায়ী রিমাইন্ডারসহ ল্যাব টেস্ট, অ্যাপয়েন্টমেন্ট ও চেকআপের পরিকল্পনা করুন।',
      steps: ['“ফলো-আপ” খুলুন (যত্ন অংশে)।', 'শিরোনাম, ধরন, তারিখ ও সময় লিখুন।', 'কখন মনে করিয়ে দেবে বেছে নিন: ঠিক সময়ে, ১ দিন আগে বা ১ সপ্তাহ আগে।', 'ভিজিটের পর “সম্পন্ন হিসেবে চিহ্নিত করুন” চাপুন।'],
      note: 'ফোনে রিমাইন্ডার ঐচ্ছিক; “অ্যাকাউন্ট” থেকে চালু করা যায়। রিমাইন্ডার পৌঁছানোর নিশ্চয়তা নেই, তাই গুরুত্বপূর্ণ অ্যাপয়েন্টমেন্ট নিজেও লিখে রাখুন।', keywords: 'ফলো-আপ রিমাইন্ডার অ্যাপয়েন্টমেন্ট পরীক্ষা চেকআপ নোটিফিকেশন' },
  },
  {
    id: 'supplements', section: 'supplements', category: 'care', icon: 'shield',
    en: { name: 'Medicine check', short: 'Medicine check', summary: 'Identify a medicine or supplement by brand or generic name and screen your list for known interaction cautions.',
      steps: ['Open Medicine check (under Care).', 'Type the name on the strip or bottle, e.g. “Napa” or “Comet XR 500”. Choose the right match if asked.', 'Add everything you take. The result appears automatically: interaction, precaution, professional review or insufficient information.'],
      note: 'An unknown name is never marked safe and is not assessed. The check runs on your device and is not sent to an AI provider. Do not start, stop or change a prescribed medicine because of this tool.', keywords: 'medicine supplement brand generic napa interaction safety iron metformin thyroid vitamin pharmacist duplicate paracetamol' },
    bn: { name: 'ওষুধ যাচাই', short: 'ওষুধ যাচাই', summary: 'ব্র্যান্ড বা জেনেরিক নাম দিয়ে ওষুধ বা সাপ্লিমেন্ট শনাক্ত করুন এবং পরিচিত পারস্পরিক ক্রিয়ার সতর্কতা দেখুন।',
      steps: ['“ওষুধ যাচাই” খুলুন (যত্ন অংশে)।', 'স্ট্রিপ বা বোতলের নাম লিখুন, যেমন “Napa”। প্রয়োজনে সঠিক মিলটি বেছে নিন।', 'আপনি যা খান সব যোগ করুন। ফল স্বয়ংক্রিয়ভাবে দেখাবে।'],
      note: 'অজানা নাম কখনো নিরাপদ বলা হয় না এবং যাচাই হয় না। যাচাই আপনার ডিভাইসেই হয়। এই টুলের ভিত্তিতে নির্ধারিত ওষুধ শুরু, বন্ধ বা পরিবর্তন করবেন না।', keywords: 'ওষুধ সাপ্লিমেন্ট ব্র্যান্ড নাপা পারস্পরিক ক্রিয়া নিরাপত্তা' },
  },
  {
    id: 'visit', section: 'visit', category: 'prepare', icon: 'visit', plus: true,
    en: { name: 'Doctor Visit Summary', short: 'Visit Summary', summary: 'A one-page, consultation-ready summary of the records you choose, with your own questions first.',
      steps: ['Open Visit Summary (under Reports), or tap the green Doctor Visit Summary card on Home.', 'Choose what to include, such as cycle statistics, confirmed labs and guideline-based observations.', 'Generate the summary and download it as a PDF in English or বাংলা.', 'Signed-in Plus members can share it through an expiring, revocable link or QR code.'],
      note: 'The basic visit note is free. The full summary with its evidence section is included with Plus. Review it before sharing with anyone.', keywords: 'visit summary doctor pdf share qr link consultation export appointment questions' },
    bn: { name: 'চিকিৎসকের জন্য স্বাস্থ্যসারাংশ', short: 'ভিজিট সারাংশ', summary: 'আপনার বেছে নেওয়া তথ্য নিয়ে চিকিৎসকের সঙ্গে দেখা করার জন্য এক পাতার সারাংশ, শুরুতেই আপনার প্রশ্ন।',
      steps: ['“ভিজিট সারাংশ” খুলুন (রিপোর্ট অংশে), অথবা হোমের সবুজ “চিকিৎসকের জন্য স্বাস্থ্যসারাংশ” কার্ড ট্যাপ করুন।', 'কী কী থাকবে বেছে নিন, যেমন মাসিকের পরিসংখ্যান, নিশ্চিত ল্যাব ফল ও গাইডলাইন-ভিত্তিক পর্যবেক্ষণ।', 'সারাংশ তৈরি করে ইংরেজি বা বাংলায় PDF ডাউনলোড করুন।', 'সাইন-ইন করা Plus সদস্যরা মেয়াদসহ ও বাতিলযোগ্য লিংক বা QR কোডে শেয়ার করতে পারেন।'],
      note: 'সাধারণ ভিজিট নোট বিনামূল্যে। এভিডেন্স অংশসহ পূর্ণ সারাংশ Plus-এ। কারো সঙ্গে শেয়ার করার আগে দেখে নিন।', keywords: 'ভিজিট সারাংশ চিকিৎসক পিডিএফ শেয়ার কিউআর লিংক' },
  },
];

const FAQ = {
  en: [
    ['Is OvaCare a diagnosis tool?', 'No. OvaCare supports health education and care navigation. Observations are based on published guidelines and always show their source, but only a qualified clinician can diagnose or prescribe.'],
    ['What should I do in an emergency?', 'Call 999 or go to the nearest emergency department immediately. Do not wait for an app or chat reply. OvaCare also shows urgent-care guidance when it detects emergency words in English, বাংলা or Banglish.'],
    ['Is my health information private?', 'Signed-in records are protected by owner-only access rules. The AI Guide uses only the record categories you allow in “Data shared”, and shared visit-summary links expire and can be revoked. Use fictional details when evaluating the competition preview.'],
    ['What is the difference between Free and Plus?', 'Free includes tracking, the evidence profile, the doctor finder, safety alerts and 8 AI Guide messages a day. Plus (proposed at ৳199 a month or ৳1,999 a year) adds 30 messages a day, detailed report interpretation, personalized AI meals, 90-day insights and the downloadable Doctor Visit Summary. Checkout in this preview is simulated, and no money is charged.'],
    ['Can I use OvaCare in Bangla?', 'Yes. Tap বাংলা at the top of any screen. The AI Guide also understands Bangla and Banglish. Some screens are still being translated, and medical values and your own notes are never translated.'],
    ['What is the guest demo?', 'Try Demo opens a fictional profile with sample cycles and reports, without an account. Demo records stay in your browser and are never sent to the server, and AI Guide answers in the demo are knowledge-base summaries with sources, not live AI.'],
    ['Can I install OvaCare on my phone?', 'Yes. Open OvaCare in your phone’s browser and choose “Add to Home screen” or “Install app”. An Android app is also in development.'],
    ['How do I see the guided tour again?', 'Open Help & user guide and press “Start tour”. The tour appears automatically only once on each device.'],
  ],
  bn: [
    ['OvaCare কি রোগনির্ণয় করে?', 'না। OvaCare স্বাস্থ্য শিক্ষা ও সঠিক সেবা খুঁজে পেতে সহায়তা করে। পর্যবেক্ষণগুলো প্রকাশিত গাইডলাইনভিত্তিক এবং সবসময় উৎস দেখায়, কিন্তু রোগনির্ণয় বা ওষুধ দিতে পারেন কেবল একজন যোগ্য চিকিৎসক।'],
    ['জরুরি অবস্থায় কী করব?', 'সঙ্গে সঙ্গে ৯৯৯-এ কল করুন বা নিকটস্থ জরুরি বিভাগে যান। অ্যাপ বা চ্যাটের উত্তরের জন্য অপেক্ষা করবেন না। ইংরেজি, বাংলা বা বাংলিশে জরুরি শব্দ পেলে OvaCare-ও জরুরি সেবার নির্দেশনা দেখায়।'],
    ['আমার স্বাস্থ্য তথ্য কি গোপন থাকে?', 'সাইন-ইন করা রেকর্ড শুধু মালিকই দেখতে পারেন, এমন নিয়মে সুরক্ষিত। এআই গাইড শুধু “শেয়ার করা তথ্য”-এ আপনার অনুমতি দেওয়া অংশ ব্যবহার করে, আর শেয়ার করা ভিজিট সারাংশের লিংকের মেয়াদ শেষ হয় ও বাতিল করা যায়। প্রতিযোগিতার প্রিভিউতে কাল্পনিক তথ্য ব্যবহার করুন।'],
    ['Free আর Plus-এর পার্থক্য কী?', 'Free-তে ট্র্যাকিং, এভিডেন্স প্রোফাইল, চিকিৎসক খোঁজা, নিরাপত্তা সতর্কতা এবং দিনে ৮টি এআই বার্তা আছে। Plus (প্রস্তাবিত মাসে ৳১৯৯ বা বছরে ৳১,৯৯৯)-এ দিনে ৩০টি বার্তা, বিস্তারিত রিপোর্ট ব্যাখ্যা, ব্যক্তিগত এআই খাবার পরিকল্পনা, ৯০ দিনের বিশ্লেষণ ও ডাউনলোডযোগ্য স্বাস্থ্যসারাংশ যোগ হয়। এই প্রিভিউতে পেমেন্ট সিমুলেটেড; কোনো টাকা কাটা হয় না।'],
    ['OvaCare কি বাংলায় ব্যবহার করা যায়?', 'হ্যাঁ। যেকোনো পাতার ওপরে “বাংলা” ট্যাপ করুন। এআই গাইড বাংলা ও বাংলিশও বোঝে। কিছু পাতার অনুবাদ এখনো চলছে, আর মেডিকেল মান ও আপনার নিজের নোট কখনো অনুবাদ হয় না।'],
    ['গেস্ট ডেমো কী?', '“ডেমো দেখুন” অ্যাকাউন্ট ছাড়াই নমুনা মাসিক ও রিপোর্টসহ একটি কাল্পনিক প্রোফাইল খোলে। ডেমোর তথ্য শুধু আপনার ব্রাউজারে থাকে, সার্ভারে পাঠানো হয় না, এবং ডেমোর এআই সহায়তার উত্তর জ্ঞানভান্ডারের সারাংশ ও উৎস, লাইভ এআই নয়।'],
    ['ফোনে কি OvaCare ইনস্টল করা যায়?', 'হ্যাঁ। ফোনের ব্রাউজারে OvaCare খুলে “Add to Home screen” বা “Install app” বেছে নিন। একটি অ্যান্ড্রয়েড অ্যাপও তৈরি হচ্ছে।'],
    ['গাইডেড ট্যুর আবার দেখব কীভাবে?', '“সহায়তা ও ব্যবহার নির্দেশিকা” খুলে “ট্যুর শুরু করুন” চাপুন। প্রতিটি ডিভাইসে ট্যুর নিজে থেকে মাত্র একবার দেখায়।'],
  ],
};

const TROUBLE = {
  en: [
    ['“Connection unavailable” on the sign-in screen', 'Check your internet connection and press “Retry connection”. Your saved records are not affected. You can still explore the guest demo meanwhile.'],
    ['I did not receive the confirmation email', 'Check your spam or promotions folder, then use “Resend confirmation email” on the sign-in screen. Open the link in the same browser you registered with.'],
    ['My report will not upload or read correctly', 'Use a PDF, JPG, PNG or WEBP file up to 9 MB. Photograph the report flat, in good light, with all text visible. Reading text can take up to a minute on slower phones.'],
    ['An extracted value is wrong', 'Correct it on the verification screen before you confirm. Only values you confirm are used for explanations, charts and visit summaries.'],
    ['“Next period” says “Not available”', 'OvaCare shows an estimate only when your recorded cycles are consistent enough. Log or confirm a few more periods. Irregular cycles may never allow a reliable estimate, and that pattern is worth discussing with a clinician.'],
    ['Switching language cleared what I was typing', 'Changing language refreshes the current screen. Save forms before switching. Your saved records are unchanged.'],
    ['Reminders are not arriving', 'Allow notifications in Account and in your browser or phone settings. Reminders use Bangladesh time and delivery is best effort.'],
    ['The AI Guide says my daily limit is reached', 'Free includes 8 messages a day, reset at 6 AM Bangladesh time. Safety guidance and your records remain available at all times.'],
  ],
  bn: [
    ['সাইন-ইন পাতায় “সংযোগ পাওয়া যাচ্ছে না”', 'ইন্টারনেট সংযোগ দেখে “সংযোগ আবার চেষ্টা করুন” চাপুন। আপনার সেভ করা রেকর্ডে কোনো প্রভাব পড়ে না। এর মধ্যে গেস্ট ডেমো দেখতে পারেন।'],
    ['কনফার্মেশন ইমেইল পাইনি', 'স্প্যাম বা প্রমোশনস ফোল্ডার দেখুন, তারপর সাইন-ইন পাতায় “নিশ্চিতকরণ ইমেইল আবার পাঠান” ব্যবহার করুন। যে ব্রাউজারে নিবন্ধন করেছেন সেখানেই লিংক খুলুন।'],
    ['রিপোর্ট আপলোড হচ্ছে না বা ঠিকমতো পড়ছে না', '৯ MB পর্যন্ত PDF, JPG, PNG বা WEBP ফাইল দিন। রিপোর্টটি সমান করে, ভালো আলোয়, সব লেখা দেখা যায় এমনভাবে ছবি তুলুন। ধীর ফোনে লেখা পড়তে এক মিনিট পর্যন্ত লাগতে পারে।'],
    ['পড়া একটি মান ভুল', 'নিশ্চিত করার আগে যাচাই পাতাতেই ঠিক করে নিন। শুধু আপনার নিশ্চিত করা মানই ব্যাখ্যা, চার্ট ও ভিজিট সারাংশে ব্যবহৃত হয়।'],
    ['“পরবর্তী মাসিক” অংশে “পাওয়া যায়নি” লেখা', 'লেখা মাসিকগুলো যথেষ্ট নিয়মিত হলেই OvaCare অনুমান দেখায়। আরও কয়েকটি মাসিক লিখুন বা নিশ্চিত করুন। অনিয়মিত মাসিকে নির্ভরযোগ্য অনুমান সম্ভব নাও হতে পারে; এটি চিকিৎসকের সঙ্গে আলোচনার বিষয়।'],
    ['ভাষা বদলাতেই লেখা মুছে গেল', 'ভাষা বদলালে বর্তমান পাতা আবার লোড হয়। বদলানোর আগে ফর্ম সেভ করুন। আপনার সেভ করা রেকর্ড অপরিবর্তিত থাকে।'],
    ['রিমাইন্ডার আসছে না', '“অ্যাকাউন্ট” এবং ব্রাউজার বা ফোনের সেটিংসে নোটিফিকেশন চালু করুন। রিমাইন্ডার বাংলাদেশ সময়ে চলে এবং পৌঁছানোর নিশ্চয়তা নেই।'],
    ['এআই গাইড বলছে দৈনিক সীমা শেষ', 'Free-তে দিনে ৮টি বার্তা, যা বাংলাদেশ সময় সকাল ৬টায় নতুন হয়। নিরাপত্তা নির্দেশনা ও আপনার রেকর্ড সবসময় পাওয়া যায়।'],
  ],
};

/* ------------------------------------------------------------------ */
/* Tour persistence                                                    */
/* ------------------------------------------------------------------ */
export const tourStore = {
  get() { try { return localStorage.getItem(TOUR_KEY); } catch { return 'unavailable'; } },
  set(value) { try { localStorage.setItem(TOUR_KEY, value); } catch { /* private mode: the tour simply may appear again */ } },
  clear() { try { localStorage.removeItem(TOUR_KEY); } catch {} },
};
export const shouldAutoStartTour = () => tourStore.get() === null;

/* ------------------------------------------------------------------ */
/* Guided tour                                                         */
/* ------------------------------------------------------------------ */
const TOUR_TEXT = {
  en: {
    region: 'Guided tour', of: (i, n) => `Step ${i} of ${n}`, next: 'Next', back: 'Back', skip: 'Skip tour', finish: 'Finish', start: 'Start the tour', later: 'Not now',
    steps: {
      welcome: ['Welcome to OvaCare', 'Your private companion for cycle, hormonal and report health. This one-minute tour shows where to start. You can skip it at any time.'],
      checkin: ['Start here every day', 'A 30-second check-in records mood, flow, symptoms and sleep. Each check-in makes your weekly summary more reliable.'],
      overview: ['Your health at a glance', 'Your cycle day, your guideline-based evidence profile and your next care task. Tap any card to go deeper.'],
      primary: ['Four everyday areas', 'Home, Cycle, Reports and the AI Guide are always one tap away.'],
      more: ['Everything else, grouped', 'Analytics, screening, your visit summary, the doctor finder, care plan and reminders are grouped by Track, Reports, Care and Account.'],
      language: ['বাংলা or English', 'Switch the interface language here at any time. The AI Guide also understands Banglish.'],
      help: ['Help is always here', 'Open Help to replay this tour, watch the walkthrough video or download the illustrated user manual.'],
    },
  },
  bn: {
    region: 'গাইডেড ট্যুর', of: (i, n) => `ধাপ ${toBnDigits(i)} / ${toBnDigits(n)}`, next: 'পরের ধাপ', back: 'আগের ধাপ', skip: 'ট্যুর বাদ দিন', finish: 'শেষ করুন', start: 'ট্যুর শুরু করুন', later: 'এখন নয়',
    steps: {
      welcome: ['OvaCare-এ স্বাগতম', 'মাসিক, হরমোন ও রিপোর্ট বোঝার জন্য আপনার ব্যক্তিগত সঙ্গী। এক মিনিটের এই ট্যুর দেখাবে কোথা থেকে শুরু করবেন। যেকোনো সময় বাদ দিতে পারেন।'],
      checkin: ['প্রতিদিন এখান থেকে শুরু', '৩০ সেকেন্ডের চেক-ইনে মেজাজ, রক্তপাত, উপসর্গ ও ঘুম লেখা হয়। প্রতিটি চেক-ইন সাপ্তাহিক সারাংশকে আরও নির্ভরযোগ্য করে।'],
      overview: ['এক নজরে আপনার স্বাস্থ্য', 'মাসিকের দিন, গাইডলাইন-ভিত্তিক এভিডেন্স প্রোফাইল আর পরবর্তী সেবা। বিস্তারিত দেখতে যেকোনো কার্ড ট্যাপ করুন।'],
      primary: ['প্রতিদিনের চারটি অংশ', 'হোম, মাসিক, রিপোর্ট ও এআই সহায়তা সবসময় এক ট্যাপ দূরে।'],
      more: ['বাকি সব, গুছিয়ে রাখা', 'বিশ্লেষণ, স্ক্রিনিং, ভিজিট সারাংশ, চিকিৎসক খোঁজা, যত্ন পরিকল্পনা ও রিমাইন্ডার: ট্র্যাকিং, রিপোর্ট, যত্ন ও অ্যাকাউন্ট অনুযায়ী সাজানো।'],
      language: ['বাংলা বা English', 'যেকোনো সময় এখান থেকে ভাষা বদলান। এআই সহায়তা বাংলিশও বোঝে।'],
      help: ['সহায়তা সবসময় এখানে', 'ট্যুর আবার দেখতে, ভিডিও গাইড দেখতে বা ছবিসহ ব্যবহার নির্দেশিকা ডাউনলোড করতে “সহায়তা” খুলুন।'],
    },
  },
};
function toBnDigits(n) { return String(n).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]); }

const visible = node => {
  if (!node) return false;
  const r = node.getBoundingClientRect();
  const style = getComputedStyle(node);
  return r.width > 0 && r.height > 0 && style.visibility !== 'hidden' && style.display !== 'none';
};
const firstVisible = selectors => {
  for (const s of selectors) {
    for (const node of document.querySelectorAll(s)) if (visible(node)) return node;
  }
  return null;
};

const TOUR_STEPS = [
  { key: 'welcome' },
  { key: 'checkin', targets: ['.checkin-bar'] },
  { key: 'overview', targets: ['.home-priority'] },
  { key: 'primary', targets: ['.live-nav-primary'] },
  { key: 'more', targets: ['.live-nav-extra', '.live-more-btn'] },
  { key: 'language', targets: ['.ui-language-toggle'] },
  { key: 'help', targets: ['.help-launch'] },
];

let activeTour = null;
export function closeTour(state) { activeTour?.close(state); }
export const tourIsOpen = () => Boolean(activeTour);

export function startTour({ lang = 'en', onClose } = {}) {
  closeTour();
  const text = TOUR_TEXT[lang] || TOUR_TEXT.en;
  const steps = TOUR_STEPS.filter(step => !step.targets || firstVisible(step.targets));
  const previouslyFocused = document.activeElement;
  let index = 0;

  const layer = el('div', { class: 'tour-layer', 'data-tour': 'open' });
  const spot = el('div', { class: 'tour-spotlight', 'aria-hidden': 'true' });
  const shade = el('div', { class: 'tour-shade', 'aria-hidden': 'true' });
  const heading = el('h2', { id: 'tour-title', tabindex: '-1' });
  const body = el('p', { id: 'tour-body' });
  const progress = el('p', { class: 'tour-progress' });
  const dots = el('div', { class: 'tour-dots', 'aria-hidden': 'true' });
  const back = el('button', { type: 'button', class: 'secondary tour-back' });
  const next = el('button', { type: 'button', class: 'button tour-next' });
  const skip = el('button', { type: 'button', class: 'link-button tour-skip' });
  const pop = el('div', { class: 'tour-pop', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'tour-title', 'aria-describedby': 'tour-body' },
    el('div', { class: 'tour-pop-head' }, progress, skip),
    heading, body,
    el('div', { class: 'tour-actions' }, dots, el('div', { class: 'tour-buttons' }, back, next)));
  layer.append(shade, spot, pop);

  function place() {
    const step = steps[index];
    const target = step.targets ? firstVisible(step.targets) : null;
    layer.classList.toggle('tour-centered', !target);
    if (!target) { spot.hidden = true; pop.style.cssText = ''; return; }
    spot.hidden = false;
    const r = target.getBoundingClientRect(), pad = 6;
    const box = { left: Math.max(4, r.left - pad), top: Math.max(4, r.top - pad), right: Math.min(innerWidth - 4, r.right + pad), bottom: Math.min(innerHeight - 4, r.bottom + pad) };
    Object.assign(spot.style, { left: box.left + 'px', top: box.top + 'px', width: box.right - box.left + 'px', height: box.bottom - box.top + 'px' });
    const narrow = innerWidth < 640;
    const pw = narrow ? innerWidth - 24 : Math.min(360, innerWidth - 32);
    pop.style.width = pw + 'px';
    const ph = pop.offsetHeight;
    let left, top;
    if (narrow) {
      left = 12;
      top = (r.top + r.bottom) / 2 > innerHeight / 2 ? Math.max(12, box.top - ph - 12) : Math.min(innerHeight - ph - 12, box.bottom + 12);
    } else if (innerWidth - box.right > pw + 24 && r.height > innerHeight * 0.45) {
      left = box.right + 16; top = Math.min(Math.max(12, box.top), innerHeight - ph - 12);
    } else {
      left = Math.min(Math.max(16, box.left), innerWidth - pw - 16);
      top = box.bottom + 14 + ph < innerHeight ? box.bottom + 14 : Math.max(12, box.top - ph - 14);
    }
    pop.style.left = left + 'px';
    pop.style.top = top + 'px';
  }

  function render() {
    const step = steps[index];
    const [title, copy] = text.steps[step.key];
    const target = step.targets ? firstVisible(step.targets) : null;
    if (target) target.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
    heading.textContent = title;
    body.textContent = copy;
    progress.textContent = text.of(index + 1, steps.length);
    dots.replaceChildren(...steps.map((_, i) => el('span', { class: i === index ? 'is-active' : '' })));
    const first = index === 0, last = index === steps.length - 1;
    back.textContent = first ? text.later : text.back;
    next.textContent = first ? text.start : last ? text.finish : text.next;
    skip.textContent = text.skip;
    skip.hidden = first || last;
    place();
    requestAnimationFrame(place);
    heading.focus({ preventScroll: true });
  }

  const onKey = event => {
    if (event.key === 'Escape') { event.preventDefault(); api.close('skipped'); return; }
    if (event.key === 'ArrowRight' && document.activeElement?.tagName !== 'BUTTON') next.click();
    if (event.key === 'Tab') {
      const focusables = [...pop.querySelectorAll('button:not([hidden]),[tabindex="-1"]')].filter(n => !n.hidden);
      const buttons = focusables.filter(n => n.tagName === 'BUTTON');
      if (!buttons.length) return;
      const firstB = buttons[0], lastB = buttons[buttons.length - 1];
      if (event.shiftKey && (document.activeElement === firstB || document.activeElement === heading)) { event.preventDefault(); lastB.focus(); }
      else if (!event.shiftKey && document.activeElement === lastB) { event.preventDefault(); firstB.focus(); }
    }
  };
  const onResize = () => place();

  const api = {
    close(state = 'skipped') {
      if (activeTour !== api) return;
      activeTour = null;
      tourStore.set(state);
      document.removeEventListener('keydown', onKey, true);
      removeEventListener('resize', onResize);
      removeEventListener('scroll', onResize, true);
      layer.remove();
      document.body.classList.remove('tour-active');
      if (previouslyFocused?.isConnected) previouslyFocused.focus?.({ preventScroll: true });
      onClose?.(state);
    },
  };
  next.onclick = () => { if (index === steps.length - 1) api.close('done'); else { index++; render(); } };
  back.onclick = () => { if (index === 0) api.close('skipped'); else { index--; render(); } };
  skip.onclick = () => api.close('skipped');
  shade.onclick = event => event.stopPropagation();

  activeTour = api;
  document.body.append(layer);
  document.body.classList.add('tour-active');
  document.addEventListener('keydown', onKey, true);
  addEventListener('resize', onResize);
  addEventListener('scroll', onResize, true);
  render();
  return api;
}

/* ------------------------------------------------------------------ */
/* Help Center                                                         */
/* ------------------------------------------------------------------ */
export function helpAssets(base = '') {
  const b = base.replace(/\/?$/, base ? '/' : '');
  return {
    video: b + 'help/ovacare-walkthrough.mp4',
    poster: b + 'help/ovacare-walkthrough-poster.jpg',
    captions: b + 'help/ovacare-walkthrough.en.vtt',
    manualEn: b + 'help/OvaCare-User-Manual-EN.pdf',
    manualBn: b + 'help/OvaCare-User-Manual-BN.pdf',
  };
}

const normalise = s => String(s).toLowerCase().normalize('NFC');

export function helpCenter({ lang = 'en', open, onStartTour, assetBase = '', signedIn = false, demo = false, inDialog = false } = {}) {
  const t = UI[lang] || UI.en;
  const assets = helpAssets(assetBase);
  const root = el('div', { class: 'help-root' + (inDialog ? ' help-in-dialog' : '') });
  root.dataset.helpVersion = HELP_VERSION;

  // Header and search
  const searchInput = el('input', { type: 'search', id: 'help-search', placeholder: t.searchPlaceholder, autocomplete: 'off', 'aria-describedby': 'help-search-status' });
  const status = el('p', { id: 'help-search-status', class: 'help-search-status', role: 'status', 'aria-live': 'polite' });
  const canSuggest = Boolean(signedIn && open);
  const suggestion = el('div', { class: 'help-ml-suggestion', hidden: true, 'aria-live': 'polite' });
  root.append(el('header', { class: 'help-hero' },
    el('p', { class: 'help-eyebrow', text: t.eyebrow }),
    el(inDialog ? 'h2' : 'h2', { class: 'help-title', text: t.title }),
    el('p', { class: 'help-lede', text: t.lede }),
    el('label', { class: 'help-search', for: 'help-search' }, helpIcon('search'), el('span', { class: 'visually-hidden', text: t.search }), searchInput),
    canSuggest ? el('p', { class: 'help-ml-hint', text: t.toolHint }) : null,
    suggestion, status));
  if (demo) root.append(el('p', { class: 'help-demo-note', text: t.demoNote }));

  // Quick start cards
  const tourBtn = el('button', { type: 'button', class: 'button help-tour-button', text: t.tourButton });
  tourBtn.onclick = () => onStartTour?.();
  const videoLink = el('a', { class: 'secondary help-link-button', href: '#help-video', text: t.watch });
  videoLink.onclick = event => { event.preventDefault(); const v = root.querySelector('#help-video'); v?.scrollIntoView({ block: 'start', behavior: 'smooth' }); v?.querySelector('video')?.focus({ preventScroll: true }); };
  const quick = el('div', { class: 'help-quick' },
    el('section', { class: 'help-quick-card' }, helpIcon('play', 'help-quick-icon'), el('h3', { text: t.watch }), el('p', { text: t.watchSub }), videoLink),
    onStartTour ? el('section', { class: 'help-quick-card' }, helpIcon('compass', 'help-quick-icon'), el('h3', { text: t.tour }), el('p', { text: t.tourSub }), tourBtn) : null,
    el('section', { class: 'help-quick-card' }, helpIcon('book', 'help-quick-icon'), el('h3', { text: t.manual }), el('p', { text: t.manualSub }),
      el('div', { class: 'help-manual-links' },
        el('a', { class: 'secondary help-link-button', href: assets.manualEn, download: 'OvaCare-User-Manual-EN.pdf', target: '_blank', rel: 'noopener' }, helpIcon('download', 'help-inline-icon'), t.manualEn),
        el('a', { class: 'secondary help-link-button', href: assets.manualBn, download: 'OvaCare-User-Manual-BN.pdf', target: '_blank', rel: 'noopener', lang: 'bn' }, helpIcon('download', 'help-inline-icon'), t.manualBn))));
  root.append(quick);

  // Video
  const video = el('video', { controls: true, preload: 'none', playsinline: true, poster: assets.poster, 'aria-label': t.videoTitle },
    el('source', { src: assets.video, type: 'video/mp4' }),
    el('track', { kind: 'captions', src: assets.captions, srclang: 'en', label: 'English', default: true }),
    el('p', {}, t.videoFallback + ' ', el('a', { href: assets.video, download: 'OvaCare-walkthrough.mp4', text: t.downloadVideo })));
  root.append(el('section', { class: 'help-section help-video', id: 'help-video' },
    el('h3', { text: t.videoTitle }), el('div', { class: 'help-video-frame' }, video),
    el('p', { class: 'help-muted' }, t.videoNote + ' ', el('a', { href: assets.video, download: 'OvaCare-walkthrough.mp4', text: t.downloadVideo }))));

  // First day
  root.append(el('section', { class: 'help-section help-start' },
    el('h3', { text: t.startTitle }),
    el('ol', { class: 'help-start-steps' }, ...t.start.map(([title, copy]) => el('li', {}, el('strong', { text: title }), el('span', { text: copy }))))));

  // Features by category
  const searchable = [];
  const features = el('section', { class: 'help-section help-features', 'aria-labelledby': 'help-features-title' },
    el('h3', { id: 'help-features-title', text: t.featuresTitle }), el('p', { class: 'help-muted', text: t.featuresSub }));
  let number = 0;
  for (const [category, label] of Object.entries(t.categories)) {
    const items = FEATURES.filter(f => f.category === category);
    const group = el('div', { class: 'help-category', 'data-category': category }, el('h4', { class: 'help-category-title', text: label }));
    for (const feature of items) {
      number++;
      const c = feature[lang] || feature.en;
      const openBtn = signedIn && open ? el('button', { type: 'button', class: 'secondary help-open-feature', text: t.openFeature(c.short) }) : null;
      if (openBtn) openBtn.onclick = () => open(feature.section);
      const details = el('details', { class: 'help-item help-feature', 'data-feature': feature.id },
        el('summary', {}, helpIcon(feature.icon, 'help-feature-icon'),
          el('span', { class: 'help-summary-copy' }, el('strong', {}, el('span', { class: 'help-number', text: (lang === 'bn' ? toBnDigits(number) : number) + '. ' }), c.name), el('small', { text: c.summary })),
          feature.plus ? el('span', { class: 'help-plus', text: t.plus }) : null),
        el('div', { class: 'help-item-body' },
          el('p', { class: 'help-label', text: t.how }),
          el('ol', {}, ...c.steps.map(s => el('li', { text: s }))),
          el('p', { class: 'help-note' }, el('strong', { text: t.good + ': ' }), c.note),
          openBtn));
      searchable.push({ node: details, group, text: normalise([c.name, c.summary, ...c.steps, c.note, c.keywords, feature.en.name, feature.en.keywords].join(' ')) });
      group.append(details);
    }
    features.append(group);
  }
  root.append(features);

  // FAQ and troubleshooting
  const qa = (title, rows, cls) => {
    const section = el('section', { class: 'help-section ' + cls }, el('h3', { text: title }));
    for (const [q, a] of rows) {
      const d = el('details', { class: 'help-item help-qa' }, el('summary', {}, el('strong', { text: q })), el('div', { class: 'help-item-body' }, el('p', { text: a })));
      searchable.push({ node: d, group: section, text: normalise(q + ' ' + a) });
      section.append(d);
    }
    return section;
  };
  const faq = qa(t.faqTitle, FAQ[lang] || FAQ.en, 'help-faq');
  const trouble = qa(t.troubleTitle, TROUBLE[lang] || TROUBLE.en, 'help-trouble');
  root.append(faq, trouble);

  // Safety
  root.append(el('section', { class: 'help-section help-safety', role: 'note' },
    el('h3', { text: t.safetyTitle }), el('ul', {}, ...t.safety.map(s => el('li', { text: s })))));
  root.append(el('p', { class: 'help-footer' }, t.updated + ' · ' + t.links + ': ', el('a', { href: 'https://ovacare-ai-bd.vercel.app/live.html', target: '_blank', rel: 'noopener', text: 'ovacare-ai-bd.vercel.app' })));

  // Search behaviour
  const staticSections = [quick, root.querySelector('.help-video'), root.querySelector('.help-start')];
  const empty = el('p', { class: 'help-empty', hidden: true, text: t.noResults });
  features.after(empty);
  searchInput.addEventListener('input', () => {
    const q = normalise(searchInput.value.trim());
    const terms = q.split(/\s+/).filter(Boolean);
    for (const s of staticSections) if (s) s.hidden = Boolean(q);
    let count = 0;
    const groupsWithHits = new Set();
    for (const item of searchable) {
      const hit = !terms.length || terms.every(term => item.text.includes(term));
      item.node.hidden = !hit;
      if (terms.length && hit) { count++; groupsWithHits.add(item.group); item.node.open = count <= 3; }
      if (!terms.length) item.node.open = false;
    }
    for (const g of root.querySelectorAll('.help-category')) g.hidden = Boolean(q) && !groupsWithHits.has(g);
    for (const s of [faq, trouble]) s.hidden = Boolean(q) && !groupsWithHits.has(s);
    features.querySelector('.help-muted').hidden = Boolean(q);
    const route = canSuggest ? suggestTool(q) : null;
    const feature = FEATURES.find(f => f.id === route);
    suggestion.hidden = !feature;
    suggestion.replaceChildren();
    if (feature) {
      const c = feature[lang] || feature.en;
      const link = el('button', { type: 'button', class: 'secondary', 'data-tool-route': feature.section, text: t.openFeature(c.short) });
      link.onclick = () => open(feature.section);
      suggestion.append(helpIcon(feature.icon, 'help-feature-icon'), el('div', { class: 'help-ml-copy' }, el('small', { text: t.toolSuggestion }), el('strong', { text: c.name })), link);
    }
    empty.hidden = !q || count > 0 || Boolean(feature);
    status.textContent = q && (!feature || count > 0) ? t.results(count) : '';
  });
  return root;
}

/* A modal version of the Help Center for screens without the app shell, such as sign-in. */
export function openHelpDialog(options = {}) {
  const t = UI[options.lang] || UI.en;
  document.querySelector('dialog.help-dialog')?.remove();
  const closeBtn = el('button', { type: 'button', class: 'secondary help-dialog-close', text: t.close });
  const dialog = el('dialog', { class: 'help-dialog', 'aria-label': t.title }, el('div', { class: 'help-dialog-bar' }, closeBtn), helpCenter({ ...options, inDialog: true }));
  closeBtn.onclick = () => dialog.close();
  dialog.addEventListener('close', () => dialog.remove());
  document.body.append(dialog);
  dialog.showModal();
  closeBtn.focus();
  return dialog;
}

export const helpText = lang => UI[lang] || UI.en;
export const helpContent = { UI, FEATURES, FAQ, TROUBLE, TOUR_TEXT };
