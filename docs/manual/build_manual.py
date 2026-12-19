"""Build the OvaCare AI user manuals (English and Bangla) as A4 PDFs.

Usage: python3 build_manual.py <capture_dir_en> <capture_dir_bn> <help-content.json> <out_dir>
Figures are real app screenshots (guest demo / mocked sign-up, fictional data) annotated here.
"""
import json, os, sys, math, base64, html, io
import numpy as np
from PIL import Image
import cairocffi as cairo
import qrcode

PLUM = (117 / 255, 65 / 255, 95 / 255)
URL = 'https://ovacare-ai-bd.vercel.app/live.html'
DEMO = 'https://ovacare-ai-bd.vercel.app/live.html?demo=1'
REPO = 'https://github.com/Suraiyajannatmim/OvaCare-AI'
FONTS = {'inter': '/usr/share/fonts/opentype/inter/Inter-{w}.otf', 'bn': os.path.expanduser('~/.fonts/NotoSansBengali-{w}.ttf')}

# ------------------------------------------------------------------ text (manual-specific; feature steps come from the app)
T = {
 'en': dict(
  lang='en', title='User Manual', subtitle='Your connected women’s health companion — a step-by-step guide',
  edition='Edition 1.0 · 19 December 2026 · For the web app, desktop and mobile', team='Team PandaBloom · Aethermind 2026 National Innovation Challenge',
  cover_note='Educational support, not a diagnosis. All people and health records in this manual are fictional.',
  scan='Scan to open OvaCare', contents='Contents', page='Page',
  s_intro='Welcome to OvaCare AI', s_start='Getting started', s_features='The 12 features', s_journeys='Example journeys', s_faq='Frequently asked questions', s_trouble='Troubleshooting', s_safety='Safety and medical limitations', s_links='Links and support',
  intro_p=['OvaCare AI helps women in Bangladesh understand their menstrual and hormonal health, make sense of lab reports, and prepare for better conversations with clinicians — in English, বাংলা and Banglish.',
           'It brings tracking, report understanding, guidance and care planning into one place, so everyday records turn into clear, sourced information you can take to your doctor.'],
  is_title='OvaCare is', is_items=['A private tracker for periods, symptoms, mood and wellness', 'A verify-first reader for your lab reports', 'A guide that cites its sources and puts safety first', 'A way to prepare a clear summary for your doctor'],
  isnt_title='OvaCare is not', isnt_items=['A diagnosis or a risk score', 'A prescription or treatment advice', 'An emergency service — for emergencies call 999', 'A replacement for a qualified clinician'],
  overview='The 12 features at a glance', free='Free', plus='Some parts with Plus',
  g_open='Open OvaCare', g_open_p='Open OvaCare in any modern browser on your phone or computer, or scan the QR code on the cover.',
  g_install='On a phone, use your browser’s “Add to Home screen” or “Install app” option to open OvaCare like an app.',
  g_demo='Try the demo first', g_demo_p='Press “Try Demo — no account needed” on the sign-in screen. The demo uses a fictional profile and sample reports that stay in your browser. Nothing is sent to the server, and AI answers in the demo are prewritten examples.',
  g_signin='The sign-in screen', g_account='Create an account', g_account_steps=['Press “Create account”.', 'Enter your email address and a password of at least 8 characters, then enter it again.', 'Fill in your short health profile: name, date of birth, height and weight. You can update it later in Account.', 'Press “Register account”, then open the confirmation link sent to your email in the same browser.', 'Sign in. Your dashboard is personalised from your profile.'],
  g_account_note='Use fictional details when evaluating the competition preview. Never share your password with anyone.',
  g_tour='The guided tour', g_tour_p='The first time you open your dashboard, a one-minute tour highlights where to start. Use Next and Back to move, Skip to close it, and Finish on the last step. It appears automatically only once on each device; you can replay it any time from Help.',
  g_nav='Finding your way', g_nav_p='Home, Cycle, Reports and the AI Guide are always in the main navigation. Everything else is grouped under Track, Reports, Care and Account — in the sidebar on a computer, or under “More” on a phone.',
  g_lang='Changing the language', g_lang_p='Tap বাংলা (or English) at the top of any screen. Save any form before switching, because the current screen is refreshed. Medical values and your own notes are never translated.',
  g_help='Help & user guide', g_help_p='The Help Center is available from the Help button at the top of every screen, the home page and Account. It contains this manual, the walkthrough video, the guided tour and searchable answers.',
  fig='Figure', how='How to use it', good='Good to know', where='Where to find it',
  sub_title='Free and Plus', sub_p='Core tracking, safety guidance, the evidence profile and the doctor finder are free. OvaCare Plus (proposed at ৳199 a month or ৳1,999 a year) adds more AI Guide messages, detailed report interpretation, personalised AI meals, 90-day insights and the full Doctor Visit Summary. In this competition preview, checkout is simulated and no money is charged.',
  journeys=[
   ('Irregular periods → a better doctor visit', ['Log your periods and daily check-ins in Cycle for a few weeks.', 'Answer the PCOS screening in Health assessment.', 'Open Health Analytics and read your evidence profile, including “Why am I seeing this?”.', 'Use “What you can do next” to find a gynecologist or endocrinologist in Doctor Finder.', 'Save the appointment in Follow-up and generate a Doctor Visit Summary before you go.']),
   ('A new blood report', ['Open Reports and upload a clear PDF or photo of the report.', 'Compare every extracted value with the original and correct any mistakes.', 'Confirm the values to unlock the plain-language explanation.', 'See how the results changed over time in Verified timeline.', 'Add the confirmed results to your Doctor Visit Summary.']),
   ('Feeling unwell', ['If you have severe pain, very heavy bleeding, fainting or trouble breathing, call 999 or go to the nearest emergency department immediately.', 'For non-urgent questions, ask the AI Guide in English, বাংলা or Banglish and check the sources under the answer.', 'Record what you feel in today’s check-in so it appears in your weekly summary.', 'If symptoms continue, find a suitable clinician in Doctor Finder and plan a follow-up.'])],
  safety_extra=['OvaCare follows published guidelines and shows its sources, but it has not been clinically validated.', 'Reference ranges differ between laboratories. Always compare results with the range printed on your own report.', 'Your signed-in records are private to your account. Share a visit summary only with people you trust, and revoke links you no longer need.'],
  links=[('Open OvaCare', URL), ('Try the demo (no account)', DEMO), ('Source code', REPO)],
  emergency='Emergency? Call 999 or go to the nearest emergency department now. Do not wait for an app reply.',
  footer='OvaCare AI · User Manual', annotated='Numbered callouts match the list below each figure.',
 ),
 'bn': dict(
  lang='bn', title='ব্যবহার নির্দেশিকা', subtitle='নারীর স্বাস্থ্যের সংযুক্ত সঙ্গী — ধাপে ধাপে নির্দেশনা',
  edition='সংস্করণ ১.০ · ১৯ ডিসেম্বর ২০২৬ · ওয়েব অ্যাপ, কম্পিউটার ও মোবাইলের জন্য', team='টিম PandaBloom · Aethermind 2026 ন্যাশনাল ইনোভেশন চ্যালেঞ্জ',
  cover_note='শিক্ষামূলক সহায়তা, রোগনির্ণয় নয়। এই নির্দেশিকার সব ব্যক্তি ও স্বাস্থ্য তথ্য কাল্পনিক।',
  scan='OvaCare খুলতে স্ক্যান করুন', contents='সূচিপত্র', page='পৃষ্ঠা',
  s_intro='OvaCare AI-তে স্বাগতম', s_start='শুরু করা', s_features='১২টি ফিচার', s_journeys='উদাহরণ: ব্যবহারকারীর যাত্রা', s_faq='সাধারণ প্রশ্নোত্তর', s_trouble='সমস্যা ও সমাধান', s_safety='নিরাপত্তা ও চিকিৎসাগত সীমাবদ্ধতা', s_links='লিংক ও সহায়তা',
  intro_p=['OvaCare AI বাংলাদেশের নারীদের মাসিক ও হরমোনজনিত স্বাস্থ্য বুঝতে, ল্যাব রিপোর্টের অর্থ জানতে এবং চিকিৎসকের সঙ্গে আরও ভালোভাবে কথা বলার প্রস্তুতি নিতে সাহায্য করে — বাংলা, ইংরেজি ও বাংলিশে।',
           'ট্র্যাকিং, রিপোর্ট বোঝা, নির্দেশনা ও যত্ন পরিকল্পনা এক জায়গায় থাকে, তাই প্রতিদিনের তথ্য পরিষ্কার, উৎসসহ তথ্যে পরিণত হয় — যা আপনি চিকিৎসকের কাছে নিয়ে যেতে পারেন।'],
  is_title='OvaCare যা', is_items=['মাসিক, উপসর্গ, মেজাজ ও সুস্থতার ব্যক্তিগত ট্র্যাকার', 'ল্যাব রিপোর্টের “আগে যাচাই” ভিত্তিক পাঠক', 'উৎস দেখায় এবং নিরাপত্তাকে প্রথমে রাখে এমন গাইড', 'চিকিৎসকের জন্য পরিষ্কার সারাংশ তৈরির উপায়'],
  isnt_title='OvaCare যা নয়', isnt_items=['রোগনির্ণয় বা ঝুঁকির স্কোর', 'প্রেসক্রিপশন বা চিকিৎসার পরামর্শ', 'জরুরি সেবা — জরুরি অবস্থায় ৯৯৯-এ কল করুন', 'যোগ্য চিকিৎসকের বিকল্প'],
  overview='এক নজরে ১২টি ফিচার', free='বিনামূল্যে', plus='কিছু অংশ Plus-এ',
  g_open='OvaCare খুলুন', g_open_p='ফোন বা কম্পিউটারের যেকোনো আধুনিক ব্রাউজারে OvaCare খুলুন, অথবা প্রচ্ছদের QR কোড স্ক্যান করুন।',
  g_install='ফোনে ব্রাউজারের “Add to Home screen” বা “Install app” ব্যবহার করলে OvaCare অ্যাপের মতো খোলা যায়।',
  g_demo='প্রথমে ডেমো দেখুন', g_demo_p='সাইন-ইন পাতায় “ডেমো দেখুন — অ্যাকাউন্ট লাগবে না” চাপুন। ডেমোতে একটি কাল্পনিক প্রোফাইল ও নমুনা রিপোর্ট থাকে, যা শুধু আপনার ব্রাউজারে থাকে। কিছুই সার্ভারে পাঠানো হয় না, এবং ডেমোর এআই উত্তর আগে থেকে লেখা উদাহরণ।',
  g_signin='সাইন-ইন পাতা', g_account='অ্যাকাউন্ট তৈরি করুন', g_account_steps=['“অ্যাকাউন্ট তৈরি করুন” চাপুন।', 'ইমেইল ঠিকানা দিন এবং অন্তত ৮ অক্ষরের পাসওয়ার্ড দুবার লিখুন।', 'ছোট স্বাস্থ্য প্রোফাইল পূরণ করুন: নাম, জন্মতারিখ, উচ্চতা ও ওজন। পরে “অ্যাকাউন্ট” থেকে বদলানো যায়।', '“অ্যাকাউন্ট নিবন্ধন” চাপুন, তারপর একই ব্রাউজারে ইমেইলে পাঠানো নিশ্চিতকরণ লিংক খুলুন।', 'সাইন-ইন করুন। আপনার প্রোফাইল অনুযায়ী ড্যাশবোর্ড সাজানো হবে।'],
  g_account_note='প্রতিযোগিতার প্রিভিউ যাচাইয়ের সময় কাল্পনিক তথ্য ব্যবহার করুন। পাসওয়ার্ড কারো সঙ্গে শেয়ার করবেন না।',
  g_tour='গাইডেড ট্যুর', g_tour_p='প্রথমবার ড্যাশবোর্ড খুললে এক মিনিটের একটি ট্যুর দেখায় কোথা থেকে শুরু করবেন। “পরের ধাপ” ও “আগের ধাপ” দিয়ে এগোন-পিছোন, “ট্যুর বাদ দিন” দিয়ে বন্ধ করুন, আর শেষ ধাপে “শেষ করুন” চাপুন। প্রতিটি ডিভাইসে এটি নিজে থেকে একবারই আসে; “সহায়তা” থেকে যেকোনো সময় আবার দেখা যায়।',
  g_nav='কোথায় কী আছে', g_nav_p='হোম, মাসিক, রিপোর্ট ও এআই সহায়তা সবসময় মূল মেনুতে থাকে। বাকি সব ট্র্যাকিং, রিপোর্ট, যত্ন ও অ্যাকাউন্ট অনুযায়ী সাজানো — কম্পিউটারে পাশের মেনুতে, ফোনে “আরও”-তে।',
  g_lang='ভাষা বদলানো', g_lang_p='যেকোনো পাতার ওপরে “বাংলা” (বা English) ট্যাপ করুন। বদলানোর আগে ফর্ম সেভ করুন, কারণ বর্তমান পাতা আবার লোড হয়। মেডিকেল মান ও আপনার নিজের নোট কখনো অনুবাদ হয় না।',
  g_help='সহায়তা ও ব্যবহার নির্দেশিকা', g_help_p='প্রতিটি পাতার ওপরের “সহায়তা” বোতাম, হোম পাতা ও অ্যাকাউন্ট থেকে সহায়তা কেন্দ্রে যাওয়া যায়। সেখানে এই নির্দেশিকা, ভিডিও গাইড, গাইডেড ট্যুর ও খোঁজার সুবিধাসহ উত্তর আছে।',
  fig='চিত্র', how='কীভাবে ব্যবহার করবেন', good='জেনে রাখুন', where='কোথায় পাবেন',
  sub_title='Free ও Plus', sub_p='মূল ট্র্যাকিং, নিরাপত্তা নির্দেশনা, এভিডেন্স প্রোফাইল ও চিকিৎসক খোঁজা বিনামূল্যে। OvaCare Plus (প্রস্তাবিত মাসে ৳১৯৯ বা বছরে ৳১,৯৯৯)-এ বেশি এআই বার্তা, বিস্তারিত রিপোর্ট ব্যাখ্যা, ব্যক্তিগত এআই খাবার পরিকল্পনা, ৯০ দিনের বিশ্লেষণ ও পূর্ণ ভিজিট সারাংশ যোগ হয়। এই প্রতিযোগিতা প্রিভিউতে পেমেন্ট সিমুলেটেড; কোনো টাকা কাটা হয় না।',
  journeys=[
   ('অনিয়মিত মাসিক → চিকিৎসকের সঙ্গে আরও ভালো সাক্ষাৎ', ['কয়েক সপ্তাহ “মাসিক” অংশে মাসিক ও দৈনিক চেক-ইন লিখুন।', '“স্বাস্থ্য মূল্যায়ন”-এ PCOS স্ক্রিনিংয়ের উত্তর দিন।', '“স্বাস্থ্য বিশ্লেষণ” খুলে এভিডেন্স প্রোফাইল পড়ুন, “কেন দেখছি?” সহ।', '“এরপর কী করবেন” থেকে “চিকিৎসক খুঁজুন”-এ গাইনোকোলজিস্ট বা এন্ডোক্রাইনোলজিস্ট খুঁজুন।', 'অ্যাপয়েন্টমেন্টটি “ফলো-আপ”-এ সেভ করুন এবং যাওয়ার আগে চিকিৎসকের জন্য স্বাস্থ্যসারাংশ তৈরি করুন।']),
   ('নতুন রক্ত পরীক্ষার রিপোর্ট', ['“রিপোর্ট” খুলে রিপোর্টের পরিষ্কার PDF বা ছবি আপলোড করুন।', 'পড়া প্রতিটি মান আসল রিপোর্টের সঙ্গে মিলিয়ে দেখুন এবং ভুল ঠিক করুন।', 'সহজ ভাষার ব্যাখ্যা দেখতে মানগুলো নিশ্চিত করুন।', '“নিশ্চিত রিপোর্টের ইতিহাস”-এ সময়ের সঙ্গে ফল কীভাবে বদলেছে দেখুন।', 'নিশ্চিত ফলগুলো চিকিৎসকের জন্য স্বাস্থ্যসারাংশে যোগ করুন।']),
   ('অসুস্থ বোধ করলে', ['তীব্র ব্যথা, অতিরিক্ত রক্তপাত, অজ্ঞান হওয়া বা শ্বাসকষ্ট হলে সঙ্গে সঙ্গে ৯৯৯-এ কল করুন বা নিকটস্থ জরুরি বিভাগে যান।', 'জরুরি নয় এমন প্রশ্ন বাংলা, ইংরেজি বা বাংলিশে এআই সহায়তাকে করুন এবং উত্তরের নিচের উৎস দেখুন।', 'কেমন লাগছে তা আজকের চেক-ইনে লিখুন, যাতে সাপ্তাহিক সারাংশে আসে।', 'উপসর্গ চলতে থাকলে “চিকিৎসক খুঁজুন”-এ উপযুক্ত চিকিৎসক খুঁজে ফলো-আপ পরিকল্পনা করুন।'])],
  safety_extra=['OvaCare প্রকাশিত গাইডলাইন অনুসরণ করে এবং উৎস দেখায়, তবে এটি এখনো ক্লিনিক্যালি যাচাই করা হয়নি।', 'রেফারেন্স রেঞ্জ ল্যাবভেদে আলাদা হয়। সবসময় আপনার রিপোর্টে ছাপা রেঞ্জের সঙ্গে তুলনা করুন।', 'সাইন-ইন করা রেকর্ড শুধু আপনার অ্যাকাউন্টের জন্য। ভিজিট সারাংশ শুধু বিশ্বস্ত মানুষের সঙ্গে শেয়ার করুন এবং দরকার না থাকলে লিংক বাতিল করুন।'],
  links=[('OvaCare খুলুন', URL), ('ডেমো দেখুন (অ্যাকাউন্ট ছাড়া)', DEMO), ('সোর্স কোড', REPO)],
  emergency='জরুরি অবস্থা? এখনই ৯৯৯-এ কল করুন বা নিকটস্থ জরুরি বিভাগে যান। অ্যাপের উত্তরের জন্য অপেক্ষা করবেন না।',
  footer='OvaCare AI · ব্যবহার নির্দেশিকা', annotated='সংখ্যাযুক্ত চিহ্নগুলো প্রতিটি চিত্রের নিচের তালিকার সঙ্গে মেলে।',
 )}

# figure annotations: (capture, [(box, en label, bn label), ...])
A = lambda *x: list(x)
FIGS = {
 'signin': ('signin', A(('create', 'Create a new account', 'নতুন অ্যাকাউন্ট তৈরি'), ('demo', 'Try the demo without an account', 'অ্যাকাউন্ট ছাড়া ডেমো'), ('howto', 'Video and user guide', 'ভিডিও ও নির্দেশিকা'), ('help', 'Help, on every screen', 'প্রতিটি পাতায় সহায়তা'), ('lang', 'Switch language', 'ভাষা বদলান'))),
 'signup': ('signup', A(('email', 'Your email address', 'আপনার ইমেইল'), ('password', 'Password (8+ characters)', 'পাসওয়ার্ড (৮+ অক্ষর)'))),
 'tour': ('tour', A(('pop', 'Welcome step of the tour', 'ট্যুরের স্বাগত ধাপ'), ('start', 'Start the tour', 'ট্যুর শুরু'), ('later', 'Not now', 'এখন নয়'))),
 'tour2': ('tour2', A(('spot', 'The highlighted area', 'চিহ্নিত অংশ'), ('next', 'Next step', 'পরের ধাপ'), ('skip', 'Skip the tour', 'ট্যুর বাদ দিন'))),
 'nav': ('nav', A(('primary', 'Everyday areas', 'প্রতিদিনের অংশ'), ('extra', 'Grouped tools', 'সাজানো টুল'))),
 'm-more': ('m-more', A(('more', 'More menu on phones', 'ফোনে “আরও” মেনু'), ('panel', 'All tools, grouped', 'সব টুল, গুছিয়ে'))),
 'help': ('help', A(('search', 'Search the guide', 'নির্দেশিকায় খুঁজুন'), ('quick', 'Video, tour and manuals', 'ভিডিও, ট্যুর ও নির্দেশিকা'))),
 'home': ('home', A(('checkin', 'Daily check-in', 'দৈনিক চেক-ইন'), ('cycle', 'Cycle day and averages', 'মাসিকের দিন ও গড়'), ('evidence', 'Evidence profile summary', 'এভিডেন্স প্রোফাইলের সারাংশ'), ('next', 'Next care task', 'পরবর্তী সেবা'), ('help', 'Help & user guide', 'সহায়তা ও নির্দেশিকা'))),
 'home-tools': ('home-tools', A(('tools', 'Tools grouped by goal', 'লক্ষ্য অনুযায়ী সাজানো টুল'), ('visit', 'Doctor Visit Summary shortcut', 'স্বাস্থ্যসারাংশের শর্টকাট'))),
 'cycle': ('cycle', A(('overview', 'Cycle day and recorded averages', 'মাসিকের দিন ও গড়'), ('calendar', 'Tap a date to log', 'তারিখ ট্যাপ করে লিখুন'), ('editor', 'Flow, symptoms and mood for that day', 'সেই দিনের রক্তপাত, উপসর্গ ও মেজাজ'))),
 'checkin': ('checkin', A(('dialog', '30-second daily check-in', '৩০ সেকেন্ডের দৈনিক চেক-ইন'), ('save', 'Save your check-in', 'চেক-ইন সেভ করুন'))),
 'evidence': ('evidence', A(('metrics', 'Your cycle statistics', 'মাসিকের পরিসংখ্যান'), ('chart', 'Cycle lengths vs the 21–35 day band', '২১–৩৫ দিনের তুলনায় চক্রের দৈর্ঘ্য'), ('item', 'An observation to discuss', 'আলোচনার মতো পর্যবেক্ষণ'), ('why', 'The rule and its source', 'নিয়ম ও তার উৎস'))),
 'evidence-next': ('evidence-next', A(('discuss', 'Questions for your doctor', 'চিকিৎসকের জন্য প্রশ্ন'), ('next', 'What you can do next', 'এরপর কী করবেন'), ('missing', 'Information still missing', 'যে তথ্য এখনো নেই'))),
 'assessment': ('assessment', A(('first', 'Answer each question; “Not sure” is allowed', 'প্রতিটি প্রশ্নের উত্তর দিন; “নিশ্চিত নই” বেছে নেওয়া যায়'), ('review', 'Review your answers', 'উত্তর পর্যালোচনা'))),
 'assessment-result': ('assessment-result', A(('result', 'Educational summary — not a diagnosis', 'শিক্ষামূলক সারাংশ — রোগনির্ণয় নয়'),)),
 'reports': ('reports', A(('steps', 'Scan → Verify → Understand', 'স্ক্যান → যাচাই → বোঝা'), ('sample', 'Sample report (demo)', 'নমুনা রিপোর্ট (ডেমো)'), ('library', 'Open a report', 'রিপোর্ট খুলুন'))),
 'report-review': ('report-review', A(('row', 'A value read by AI', 'এআইয়ের পড়া মান'), ('edit', 'Correct it if it is wrong', 'ভুল হলে ঠিক করুন'))),
 'report-confirm': ('report-confirm', A(('button', 'Confirm and save to your timeline', 'নিশ্চিত করে ইতিহাসে সেভ করুন'),)),
 'report-verified': ('report-verified', A(('counts', 'Summary of confirmed results', 'নিশ্চিত ফলের সারাংশ'), ('bar', 'Value vs the printed range', 'ছাপা রেঞ্জের তুলনায় মান'))),
 'timeline': ('timeline', A(('select', 'Choose a test', 'পরীক্ষা বেছে নিন'), ('chart', 'Change over time', 'সময়ের সঙ্গে পরিবর্তন'), ('table', 'Each lab’s printed interval', 'প্রতিটি ল্যাবের ছাপা রেঞ্জ'))),
 'guide': ('guide', A(('lang', 'Answer language', 'উত্তরের ভাষা'), ('shared', 'Choose what data is shared', 'কোন তথ্য শেয়ার হবে'), ('starters', 'Suggested questions', 'প্রস্তাবিত প্রশ্ন'), ('box', 'Type your question', 'প্রশ্ন লিখুন'), ('send', 'Send', 'পাঠান'))),
 'guide-answer': ('guide-answer', A(('answer', 'Answer (demo: labelled example)', 'উত্তর (ডেমো: চিহ্নিত উদাহরণ)'), ('sources', 'Sources for this answer', 'এই উত্তরের উৎস'))),
 'urgent': ('urgent', A(('dialog', 'Emergency guidance appears immediately', 'জরুরি নির্দেশনা সঙ্গে সঙ্গে দেখায়'),)),
 'plan': ('plan', A(('priorities', 'Your care priorities', 'আপনার যত্নের অগ্রাধিকার'), ('tasks', 'Today’s tasks', 'আজকের কাজ'))),
 'plan-week': ('plan-week', A(('week', 'Weekly progress and how the plan adapts', 'সাপ্তাহিক অগ্রগতি ও পরিকল্পনার পরিবর্তন'),)),
 'doctors': ('doctors', A(('division', 'Division', 'বিভাগ'), ('district', 'District', 'জেলা'), ('area', 'Area / upazila', 'এলাকা / উপজেলা'), ('concern', 'Health concern', 'স্বাস্থ্য সমস্যা'))),
 'doctors-results': ('doctors-results', A(('result', 'A listed clinician, with directions and visit preparation', 'তালিকাভুক্ত চিকিৎসক, দিকনির্দেশ ও ভিজিট প্রস্তুতিসহ'),)),
 'followup': ('followup', A(('form', 'Plan a follow-up', 'ফলো-আপ পরিকল্পনা'), ('schedule', 'Your schedule', 'আপনার সময়সূচি'))),
 'supplements': ('supplements', A(('search', 'Find an ingredient', 'উপাদান খুঁজুন'), ('chips', 'Select each active ingredient', 'প্রতিটি সক্রিয় উপাদান বেছে নিন'), ('check', 'Run the check', 'যাচাই চালান'))),
 'supplements-result': ('supplements-result', A(('result', 'A known caution and what to do', 'পরিচিত সতর্কতা ও করণীয়'),)),
 'visit': ('visit', A(('choices', 'Choose exactly what to include', 'ঠিক কী থাকবে বেছে নিন'), ('generate', 'Generate the summary', 'সারাংশ তৈরি করুন'))),
 'visit-sheet': ('visit-sheet', A(('sheet', 'One-page, bilingual summary', 'এক পাতার দ্বিভাষিক সারাংশ'), ('export', 'Print or save as PDF', 'প্রিন্ট বা PDF সেভ'))),
 'plans': ('plans', A(('free', 'OvaCare Free', 'OvaCare Free'), ('plus', 'OvaCare Plus (simulated checkout)', 'OvaCare Plus (সিমুলেটেড পেমেন্ট)'))),
 'account': ('account', A(('profile', 'Your health profile', 'আপনার স্বাস্থ্য প্রোফাইল'), ('help', 'Help and restart the tour', 'সহায়তা ও ট্যুর আবার শুরু'))),
}
FEATURE_FIGS = {'home': ['home', 'home-tools'], 'cycle': ['cycle', 'checkin'], 'analytics': ['evidence', 'evidence-next'], 'assessment': ['assessment', 'assessment-result'],
                'reports': ['reports', 'report-review', 'report-confirm', 'report-verified'], 'timeline': ['timeline'], 'guide': ['guide', 'guide-answer', 'urgent'],
                'plan': ['plan', 'plan-week'], 'doctors': ['doctors', 'doctors-results'], 'care': ['followup'], 'supplements': ['supplements', 'supplements-result'], 'visit': ['visit', 'visit-sheet']}

def bn_digits(n): return str(n).translate(str.maketrans('0123456789', '০১২৩৪৫৬৭৮৯'))

# ------------------------------------------------------------------ figures
def annotate(cap, fig_key, lang, out_dir, maxw=2200):
    capname, annos = FIGS[fig_key]
    meta = json.load(open(os.path.join(cap, 'manifest.json')))[capname]
    img = Image.open(os.path.join(cap, capname + '.png')).convert('RGB')
    W, H = img.size
    boxes = [(i + 1, meta['boxes'][k], en, bn) for i, (k, en, bn) in enumerate([a for a in annos if a[0] in meta['boxes']])]
    if not boxes:
        return None, []
    pad = 70
    x0 = max(0, min(b[0] for _, b, *_ in boxes) - pad); y0 = max(0, min(b[1] for _, b, *_ in boxes) - pad)
    x1 = min(W, max(b[0] + b[2] for _, b, *_ in boxes) + pad); y1 = min(H, max(b[1] + b[3] for _, b, *_ in boxes) + pad)
    # keep a readable minimum size and sensible aspect
    minw, minh = min(W, 1100), min(H, 520)
    if x1 - x0 < minw: cx = (x0 + x1) / 2; x0 = max(0, min(W - minw, cx - minw / 2)); x1 = x0 + minw
    if y1 - y0 < minh: cy = (y0 + y1) / 2; y0 = max(0, min(H - minh, cy - minh / 2)); y1 = y0 + minh
    if (y1 - y0) > (x1 - x0) * 1.25 and meta['viewport']['width'] > 600:  # cap very tall crops
        y1 = y0 + (x1 - x0) * 1.25
    crop = img.crop((int(x0), int(y0), int(x1), int(y1)))
    cw, ch = crop.size
    surf = cairo.ImageSurface(cairo.FORMAT_ARGB32, cw, ch)
    ctx = cairo.Context(surf)
    buf = io.BytesIO(); crop.save(buf, 'PNG'); buf.seek(0)
    base = cairo.ImageSurface.create_from_png(buf)
    ctx.set_source_surface(base, 0, 0); ctx.paint()
    # dim slightly outside highlighted boxes for focus
    ctx.set_source_rgba(0.18, 0.1, 0.16, 0.10); ctx.rectangle(0, 0, cw, ch)
    for _, b, *_ in boxes:
        ctx.rectangle(b[0] - x0 - 8, b[1] - y0 - 8, b[2] + 16, b[3] + 16)
    ctx.set_fill_rule(cairo.FILL_RULE_EVEN_ODD); ctx.fill(); ctx.set_fill_rule(cairo.FILL_RULE_WINDING)
    used = []
    for n, b, en, bn in boxes:
        bx, by, bw, bh = b[0] - x0, b[1] - y0, b[2], b[3]
        rx, ry, rw, rh = max(3, bx - 8), max(3, by - 8), min(cw - 6, bw + 16), min(ch - 6, bh + 16)
        def rr(x, y, w, h, r=14):
            ctx.new_sub_path(); ctx.arc(x + w - r, y + r, r, -math.pi / 2, 0); ctx.arc(x + w - r, y + h - r, r, 0, math.pi / 2); ctx.arc(x + r, y + h - r, r, math.pi / 2, math.pi); ctx.arc(x + r, y + r, r, math.pi, 1.5 * math.pi); ctx.close_path()
        rr(rx, ry, rw, rh); ctx.set_source_rgba(0.72, 0.49, 0.62, 0.35); ctx.set_line_width(12); ctx.stroke()
        rr(rx, ry, rw, rh); ctx.set_source_rgb(*PLUM); ctx.set_line_width(5); ctx.stroke()
        # badge placement: outside top-left if possible, avoid collisions
        r = 26
        cands = [(rx - 34, ry - 34), (rx + rw + 34, ry - 34), (rx - 34, ry + rh + 34), (rx + rw + 34, ry + rh + 34), (rx + 34, ry + 34)]
        best = None
        for (cx, cy) in cands:
            cx2, cy2 = min(cw - r - 4, max(r + 4, cx)), min(ch - r - 4, max(r + 4, cy))
            if all((cx2 - ux) ** 2 + (cy2 - uy) ** 2 > (2.4 * r) ** 2 for ux, uy in used):
                best = (cx2, cy2, cx, cy); break
        if best is None: best = (min(cw - r - 4, max(r + 4, rx + 30)), min(ch - r - 4, max(r + 4, ry + 30)), rx, ry)
        cx, cy = best[0], best[1]; used.append((cx, cy))
        # arrow from badge to the nearest corner of the box
        tx = min(max(cx, rx), rx + rw); ty = min(max(cy, ry), ry + rh)
        d = math.hypot(tx - cx, ty - cy)
        if d > r + 10:
            ux, uy = (tx - cx) / d, (ty - cy) / d
            sx, sy = cx + ux * r, cy + uy * r
            ex, ey = tx - ux * 4, ty - uy * 4
            ctx.move_to(sx, sy); ctx.line_to(ex, ey); ctx.set_source_rgb(*PLUM); ctx.set_line_width(5); ctx.stroke()
            ang = math.atan2(uy, ux)
            ctx.move_to(ex, ey); ctx.line_to(ex - 18 * math.cos(ang - 0.45), ey - 18 * math.sin(ang - 0.45)); ctx.line_to(ex - 18 * math.cos(ang + 0.45), ey - 18 * math.sin(ang + 0.45)); ctx.close_path(); ctx.fill()
        ctx.arc(cx, cy, r + 4, 0, 2 * math.pi); ctx.set_source_rgb(1, 1, 1); ctx.fill()
        ctx.arc(cx, cy, r, 0, 2 * math.pi); ctx.set_source_rgb(*PLUM); ctx.fill()
        ctx.select_font_face('Inter', cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD); ctx.set_font_size(30)
        label = str(n); xb, yb, ew, eh, _, _ = ctx.text_extents(label)
        ctx.move_to(cx - ew / 2 - xb, cy - eh / 2 - yb); ctx.set_source_rgb(1, 1, 1); ctx.show_text(label)
    surf.flush()
    out = os.path.join(out_dir, f'{lang}-{fig_key}.png')
    arr = np.ndarray((ch, cw, 4), np.uint8, buffer=surf.get_data())[..., [2, 1, 0]].copy()
    im = Image.fromarray(arr)
    if cw > maxw: im = im.resize((maxw, int(ch * maxw / cw)), Image.LANCZOS)
    im.save(out, 'PNG')
    return out, [(n, en if lang == 'en' else bn) for n, b, en, bn in boxes]

def qr_png(url, path):
    q = qrcode.QRCode(border=1, box_size=12, error_correction=qrcode.constants.ERROR_CORRECT_M); q.add_data(url); q.make()
    q.make_image(fill_color=(86, 48, 71), back_color='white').save(path)
    return path

def data_uri(path, jpeg=True):
    if not jpeg or path.endswith('qr.png'):
        return 'data:image/png;base64,' + base64.b64encode(open(path, 'rb').read()).decode()
    im = Image.open(path).convert('RGB'); buf = io.BytesIO()
    if im.width > 1600: im = im.resize((1600, int(im.height * 1600 / im.width)), Image.LANCZOS)
    im.save(buf, 'JPEG', quality=84, optimize=True, subsampling=0)  # screenshots: sharp text, small files
    return 'data:image/jpeg;base64,' + base64.b64encode(buf.getvalue()).decode()

# ------------------------------------------------------------------ HTML
CSS = r"""
@font-face{font-family:Inter;src:url('file://%(inter400)s');font-weight:400}
@font-face{font-family:Inter;src:url('file://%(inter500)s');font-weight:500}
@font-face{font-family:Inter;src:url('file://%(inter600)s');font-weight:600}
@font-face{font-family:Inter;src:url('file://%(inter700)s');font-weight:700}
@font-face{font-family:Inter;src:url('file://%(inter800)s');font-weight:800}
@font-face{font-family:'Noto Sans Bengali';src:url('file://%(bn400)s');font-weight:400}
@font-face{font-family:'Noto Sans Bengali';src:url('file://%(bn500)s');font-weight:500}
@font-face{font-family:'Noto Sans Bengali';src:url('file://%(bn600)s');font-weight:600}
@font-face{font-family:'Noto Sans Bengali';src:url('file://%(bn700)s');font-weight:700}
@page{size:A4;margin:18mm 16mm 20mm}
@page:first{margin:0}
*{box-sizing:border-box}
html{font-family:Inter,'Noto Sans Bengali',sans-serif;color:#302831;font-size:10.6pt;line-height:1.55;-webkit-print-color-adjust:exact;print-color-adjust:exact}
html[lang=bn]{font-family:'Noto Sans Bengali',Inter,sans-serif;font-size:10.8pt;line-height:1.7}
body{margin:0}
a{color:#75415f}
h1,h2,h3,h4{color:#302831;line-height:1.25;margin:0}
.cover{height:296mm;width:210mm;position:relative;overflow:hidden;background:linear-gradient(150deg,#fff 0%,#fbf2f7 48%,#efe4f3 100%);page-break-after:always;padding:30mm 22mm}
.cover .blob{position:absolute;border-radius:50%;filter:blur(2px)}
.cover .mark{width:22mm;height:22mm}
.cover .brand{font-size:40pt;font-weight:800;margin:7mm 0 0;letter-spacing:-.02em}
.cover .title{font-size:24pt;font-weight:700;color:#75415f;margin:2mm 0 6mm}
.cover .subtitle{font-size:14pt;color:#665e68;max-width:150mm}
.cover .shot{position:absolute;left:62mm;bottom:72mm;width:168mm;border-radius:5mm;box-shadow:0 8mm 20mm #4a2a4030;border:1px solid #eadde6}
.cover .phone{position:absolute;left:22mm;bottom:60mm;width:40mm;border-radius:7mm;border:3mm solid #2b2230;box-shadow:0 8mm 18mm #4a2a4040}
.cover .foot{position:absolute;left:22mm;right:22mm;bottom:20mm;display:flex;gap:8mm;align-items:flex-end}
.cover .foot .qr{width:30mm;border-radius:3mm;background:#fff;padding:2mm;border:1px solid #eadde6}
.cover .meta{font-size:9.5pt;color:#665e68}
.cover .meta strong{display:block;color:#302831;font-size:10.5pt;margin-bottom:1mm}
.cover .note{margin-top:2mm;font-size:8.5pt}
.toc{page-break-after:always}
.toc h2{font-size:22pt;margin-bottom:5mm}
.toc ol{list-style:none;padding:0;margin:0;counter-reset:t}
.toc li{display:flex;align-items:baseline;gap:3mm;padding:1.5mm 0;border-bottom:1px solid #eee5ea;font-size:11pt}
.toc li.sub{padding-left:8mm;font-size:9.6pt;border-bottom-style:dashed;padding:1mm 0 1mm 8mm}
.toc a{text-decoration:none;color:#302831;flex:1}
.toc .num{color:#a2708e;font-weight:700;min-width:8mm}
section.chapter{page-break-before:always}
.eyebrow{font-size:8.5pt;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:#a2708e;margin:0 0 1.5mm}
html[lang=bn] .eyebrow{letter-spacing:0}
h2.chapter-title{font-size:22pt;margin:0 0 5mm;letter-spacing:-.01em}
h3{font-size:14pt;margin:7mm 0 2.5mm}
h4{font-size:11pt;margin:4mm 0 1.5mm;color:#75415f}
p{margin:0 0 2.5mm}
.lede{font-size:12pt;color:#4a3f4b}
.cols{display:grid;grid-template-columns:1fr 1fr;gap:5mm;margin:5mm 0}
.box{border:1px solid #eadde6;border-radius:4mm;padding:4mm 5mm;background:#fff;break-inside:avoid}
.box.is{background:#f7f0f5}.box.isnt{background:#fff8ef;border-color:#f0dcc0}
.box h4{margin-top:0}
.box ul{margin:0;padding-left:5mm}
.overview{width:100%;border-collapse:collapse;margin:3mm 0;font-size:9.6pt}
.overview th{text-align:left;background:#f3e7ef;color:#75415f;padding:1.6mm 3mm;font-weight:700;font-size:9pt;letter-spacing:.04em}
.overview td{padding:2mm 3mm;border-bottom:1px solid #eee5ea;vertical-align:top}
.overview td:last-child{text-align:right;width:32mm}
.overview .cat{color:#a2708e;font-weight:700;white-space:nowrap}
.tag{display:inline-block;font-size:7.8pt;font-weight:700;border-radius:99px;padding:.4mm 2.4mm;background:#f7ecdc;color:#6a4a2a;white-space:nowrap}
.tag.free{background:#e6f0e8;color:#376348}
.feature{page-break-before:always}
.feature-head{display:flex;align-items:center;gap:4mm;margin-bottom:3mm}
.feature-num{width:13mm;height:13mm;border-radius:3.5mm;background:#75415f;color:#fff;font-weight:800;font-size:16pt;display:flex;align-items:center;justify-content:center;flex-shrink:0}
.feature-head h2{font-size:19pt}
.feature-meta{font-size:9pt;color:#665e68;margin-top:1mm}
.steps{counter-reset:s;list-style:none;padding:0;margin:2mm 0 3mm}
.steps li{counter-increment:s;position:relative;padding:1.4mm 0 1.4mm 10mm;break-inside:avoid}
.steps li::before{content:counter(s);position:absolute;left:0;top:1.2mm;width:6.5mm;height:6.5mm;border-radius:50%;background:#f3e7ef;color:#75415f;font-weight:700;font-size:9pt;display:flex;align-items:center;justify-content:center}
html[lang=bn] .steps li::before{content:counter(s,bengali)}
.note{background:#f7f2f6;border-left:3px solid #a2708e;border-radius:2mm;padding:2.5mm 4mm;margin:3mm 0;font-size:9.8pt;break-inside:avoid}
.note strong{color:#75415f}
figure{margin:4mm 0 5mm;break-inside:avoid}
figure img{display:block;width:100%;border-radius:3mm;border:1px solid #e6dbe2;box-shadow:0 1.5mm 5mm #4a2a400d}
figure.narrow img{width:62%;margin:0 auto}
figure.mid img{width:82%;margin:0 auto}
figcaption{margin-top:2mm;font-size:9pt;color:#4a3f4b}
figcaption .fignum{font-weight:700;color:#75415f;margin-right:2mm}
.legend{display:flex;flex-wrap:wrap;gap:1.5mm 5mm;margin-top:1.5mm;padding:0;list-style:none}
.legend li{display:flex;align-items:center;gap:1.8mm;font-size:9pt}
.legend b{width:5mm;height:5mm;border-radius:50%;background:#75415f;color:#fff;font-size:7.5pt;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0}
.emergency{background:#7a2e1e;color:#fff;border-radius:3mm;padding:3.5mm 5mm;font-weight:600;margin:4mm 0;break-inside:avoid}
.journey{border:1px solid #eadde6;border-radius:4mm;padding:4mm 5mm;margin:4mm 0;break-inside:avoid;background:#fff}
.journey h3{margin:0 0 2mm;font-size:12.5pt;color:#75415f}
.qa{border-bottom:1px solid #eee5ea;padding:3mm 0;break-inside:avoid}
.qa h4{margin:0 0 1mm;color:#302831;font-size:11pt}
.qa p{margin:0;color:#4a3f4b}
.safety li{margin:2mm 0}
.links{display:grid;grid-template-columns:1fr auto;gap:6mm;align-items:center;margin-top:5mm}
.links ul{list-style:none;padding:0;margin:0}
.links li{padding:2.5mm 0;border-bottom:1px solid #eee5ea}
.links li a{font-weight:600}
.links img{width:38mm}
.small{font-size:8.6pt;color:#665e68}
"""

def esc(s): return html.escape(str(s))

def build(lang, cap, content, out_dir, workdir):
    t = T[lang]; H = content['UI'][lang]
    num = (lambda n: bn_digits(n)) if lang == 'bn' else str
    figdir = os.path.join(workdir, 'figs'); os.makedirs(figdir, exist_ok=True)
    fig_counter = [0]
    def figure(key, cls=''):
        path, legend = annotate(cap, key, lang, figdir)
        if not path: return ''
        fig_counter[0] += 1
        items = ''.join(f'<li><b>{n}</b>{esc(l)}</li>' for n, l in legend)
        return (f'<figure class="{cls}"><img src="{data_uri(path)}" alt="{esc(legend[0][1] if legend else key)}">'
                f'<figcaption><span class="fignum">{t["fig"]} {num(fig_counter[0])}</span><ul class="legend">{items}</ul></figcaption></figure>')
    qr = qr_png(URL, os.path.join(workdir, 'qr.png'))
    meta_en = json.load(open(os.path.join(cap, 'manifest.json')))
    cover_shot = data_uri(os.path.join(cap, 'home.png'))
    phone_shot = data_uri(os.path.join(cap, 'm-home.png'))
    logo_svg = ('<svg class="mark" viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg"><rect width="32" height="32" rx="9" fill="#f3e7ef"/><g transform="translate(4 4)" fill="none" stroke="#75415f" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="2.4"/>'
                '<path d="M12 9.5C5 8 6 1 11 4c1 .7 1 2 1 3 1-5 8-4 7 1-.2 1-1.5 2-4.5 4 6-1 7 6 2 7-2 .5-3-1-4.5-4.5-1 6-7 7-8 2-.5-2 1-3 4.5-4.5-5 1-7-5-2-6"/></g></svg>')
    feats = content['FEATURES']
    cats = H['categories']
    parts = []
    # cover
    parts.append(f'''<div class="cover">
<div class="blob" style="width:120mm;height:120mm;left:-40mm;top:-30mm;background:#f8e3ee"></div>
<div class="blob" style="width:140mm;height:140mm;right:-50mm;top:40mm;background:#efe3f7"></div>
<div style="position:relative">{logo_svg}<h1 class="brand">OvaCare AI</h1><p class="title">{esc(t["title"])}</p><p class="subtitle">{esc(t["subtitle"])}</p></div>
<img class="shot" src="{cover_shot}" alt=""><img class="phone" src="{phone_shot}" alt="">
<div class="foot"><img class="qr" src="{data_uri(qr)}" alt="QR"><div class="meta"><strong>{esc(t["scan"])}</strong><a href="{URL}">ovacare-ai-bd.vercel.app</a><br>{esc(t["edition"])}<br>{esc(t["team"])}<div class="note">{esc(t["cover_note"])}</div></div></div>
</div>''')
    # TOC
    toc = [('intro', t['s_intro'], []), ('start', t['s_start'], []), ('features', t['s_features'], [(f'f-{f["id"]}', f[lang]['name']) for f in feats]),
           ('journeys', t['s_journeys'], []), ('faq', t['s_faq'], []), ('trouble', t['s_trouble'], []), ('safety', t['s_safety'], []), ('links', t['s_links'], [])]
    li = []
    for i, (aid, title, subs) in enumerate(toc, 1):
        li.append(f'<li><span class="num">{num(i)}</span><a href="#{aid}">{esc(title)}</a></li>')
        for j, (sid, st) in enumerate(subs, 1):
            li.append(f'<li class="sub"><span class="num">{num(i)}.{num(j)}</span><a href="#{sid}">{esc(st)}</a></li>')
    parts.append(f'<div class="toc"><p class="eyebrow">OvaCare AI</p><h2>{esc(t["contents"])}</h2><ol>{"".join(li)}</ol><div class="emergency">{esc(t["emergency"])}</div></div>')
    # 1 intro
    rows = ''
    for c_key, c_label in cats.items():
        rows += f'<tr><th colspan="2">{esc(c_label)}</th></tr>'
        for f in [x for x in feats if x['category'] == c_key]:
            n = feats.index(f) + 1
            rows += f'<tr><td><a href="#f-{f["id"]}"><b>{num(n)}. {esc(f[lang]["name"])}</b></a><br><span class="small">{esc(f[lang]["summary"])}</span></td><td>{"<span class=tag>" + esc(t["plus"]) + "</span>" if f.get("plus") else "<span class=\'tag free\'>" + esc(t["free"]) + "</span>"}</td></tr>'
    parts.append(f'''<section class="chapter" id="intro"><p class="eyebrow">{num(1)}</p><h2 class="chapter-title">{esc(t["s_intro"])}</h2>
{''.join(f'<p class="lede">{esc(p)}</p>' if i == 0 else f'<p>{esc(p)}</p>' for i, p in enumerate(t["intro_p"]))}
<div class="cols"><div class="box is"><h4>{esc(t["is_title"])}</h4><ul>{''.join(f'<li>{esc(x)}</li>' for x in t["is_items"])}</ul></div>
<div class="box isnt"><h4>{esc(t["isnt_title"])}</h4><ul>{''.join(f'<li>{esc(x)}</li>' for x in t["isnt_items"])}</ul></div></div>
<h3>{esc(t["overview"])}</h3><table class="overview"><tbody>{rows}</tbody></table></section>''')
    # 2 getting started
    parts.append(f'''<section class="chapter" id="start"><p class="eyebrow">{num(2)}</p><h2 class="chapter-title">{esc(t["s_start"])}</h2>
<h3>{esc(t["g_open"])}</h3><p>{esc(t["g_open_p"])} <a href="{URL}">{URL}</a></p><p>{esc(t["g_install"])}</p>
<h3>{esc(t["g_signin"])}</h3>{figure('signin')}
<h3>{esc(t["g_demo"])}</h3><p>{esc(t["g_demo_p"])} <a href="{DEMO}">{DEMO}</a></p>
<h3>{esc(t["g_account"])}</h3><ol class="steps">{''.join(f'<li>{esc(s)}</li>' for s in t["g_account_steps"])}</ol>{figure('signup', 'mid')}<div class="note">{esc(t["g_account_note"])}</div>
<h3>{esc(t["g_tour"])}</h3><p>{esc(t["g_tour_p"])}</p>{figure('tour', 'mid')}{figure('tour2', 'mid')}
<h3>{esc(t["g_nav"])}</h3><p>{esc(t["g_nav_p"])}</p>{figure('nav', 'narrow')}{figure('m-more', 'narrow')}
<h3>{esc(t["g_lang"])}</h3><p>{esc(t["g_lang_p"])}</p>
<h3>{esc(t["g_help"])}</h3><p>{esc(t["g_help_p"])}</p>{figure('help')}{figure('account')}</section>''')
    # 3 features
    parts.append(f'<section class="chapter" id="features"><p class="eyebrow">{num(3)}</p><h2 class="chapter-title">{esc(t["s_features"])}</h2><p class="lede">{esc(H["featuresSub"])}</p><p class="small">{esc(t["annotated"])}</p>')
    for c_key, c_label in cats.items():
        parts.append(f'<div class="box" style="margin:3mm 0"><h4 style="margin:0 0 1mm">{esc(c_label)}</h4><p class="small" style="margin:0">' + ' · '.join(esc(f[lang]['name']) for f in feats if f['category'] == c_key) + '</p></div>')
    parts.append('</section>')
    for i, f in enumerate(feats, 1):
        c = f[lang]
        figs = ''.join(figure(k, 'mid' if k in ('checkin', 'urgent', 'report-confirm', 'assessment-result', 'supplements-result', 'doctors-results', 'plan-week') else '') for k in FEATURE_FIGS[f['id']])
        plan_tag = f'<span class="tag">{esc(t["plus"])}</span>' if f.get('plus') else f'<span class="tag free">{esc(t["free"])}</span>'
        extra = ''
        if f['id'] == 'visit':
            extra = f'<h3>{esc(t["sub_title"])}</h3><p>{esc(t["sub_p"])}</p>' + figure('plans')
        parts.append(f'''<section class="feature" id="f-{f["id"]}"><p class="eyebrow">{esc(cats[f["category"]])}</p>
<div class="feature-head"><div class="feature-num">{num(i)}</div><div><h2>{esc(c["name"])}</h2><div class="feature-meta">{esc(t["where"])}: {esc(c["short"])} · {plan_tag}</div></div></div>
<p class="lede">{esc(c["summary"])}</p><h4>{esc(t["how"])}</h4><ol class="steps">{''.join(f'<li>{esc(s)}</li>' for s in c["steps"])}</ol>
<div class="note"><strong>{esc(t["good"])}:</strong> {esc(c["note"])}</div>{figs}{extra}</section>''')
    # 4 journeys
    js = ''.join(f'<div class="journey"><h3>{esc(title)}</h3><ol class="steps">{"".join(f"<li>{esc(s)}</li>" for s in steps)}</ol></div>' for title, steps in t['journeys'])
    parts.append(f'<section class="chapter" id="journeys"><p class="eyebrow">{num(4)}</p><h2 class="chapter-title">{esc(t["s_journeys"])}</h2>{js}</section>')
    # 5 FAQ, 6 troubleshooting
    qa = lambda rows: ''.join(f'<div class="qa"><h4>{esc(q)}</h4><p>{esc(a)}</p></div>' for q, a in rows)
    parts.append(f'<section class="chapter" id="faq"><p class="eyebrow">{num(5)}</p><h2 class="chapter-title">{esc(t["s_faq"])}</h2>{qa(content["FAQ"][lang])}</section>')
    parts.append(f'<section class="chapter" id="trouble"><p class="eyebrow">{num(6)}</p><h2 class="chapter-title">{esc(t["s_trouble"])}</h2>{qa(content["TROUBLE"][lang])}</section>')
    # 7 safety
    parts.append(f'''<section class="chapter" id="safety"><p class="eyebrow">{num(7)}</p><h2 class="chapter-title">{esc(t["s_safety"])}</h2>
<div class="emergency">{esc(t["emergency"])}</div>{figure('urgent', 'mid')}<ul class="safety">{''.join(f'<li>{esc(s)}</li>' for s in H["safety"][1:] + t["safety_extra"])}</ul></section>''')
    # 8 links
    parts.append(f'''<section class="chapter" id="links"><p class="eyebrow">{num(8)}</p><h2 class="chapter-title">{esc(t["s_links"])}</h2>
<div class="links"><ul>{''.join(f'<li>{esc(n)}<br><a href="{u}">{esc(u)}</a></li>' for n, u in t["links"])}</ul><img src="{data_uri(qr)}" alt="QR"></div>
<p class="small" style="margin-top:8mm">{esc(t["team"])}. {esc(t["cover_note"])}</p><p class="small">{esc(H["updated"])}</p></section>''')
    subs = {**{f'inter{w}': FONTS['inter'].format(w={400: 'Regular', 500: 'Medium', 600: 'SemiBold', 700: 'Bold', 800: 'ExtraBold'}[w]) for w in (400, 500, 600, 700, 800)},
                 **{f'bn{w}': FONTS['bn'].format(w=w) for w in (400, 500, 600, 700)}}
    css = CSS
    for k, v in subs.items(): css = css.replace('%(' + k + ')s', v)
    doc = f'<!DOCTYPE html><html lang="{lang}"><head><meta charset="utf-8"><title>OvaCare AI — {esc(t["title"])}</title><style>{css}</style></head><body>{"".join(parts)}</body></html>'
    html_path = os.path.join(workdir, f'manual-{lang}.html')
    open(html_path, 'w', encoding='utf-8').write(doc)
    pdf_path = os.path.join(out_dir, f'OvaCare-User-Manual-{lang.upper()}.pdf')
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        b = p.chromium.launch(); pg = b.new_page()
        pg.goto('file://' + html_path); pg.wait_for_timeout(800)
        foot = (f'<div style="width:100%;font-size:7.5pt;color:#8a7f8b;padding:0 16mm;display:flex;justify-content:space-between;font-family:Inter,\'Noto Sans Bengali\'">'
                f'<span>{esc(t["footer"])}</span><span>{esc(t["page"])} <span class="pageNumber"></span> / <span class="totalPages"></span></span></div>')
        pg.pdf(path=pdf_path, print_background=True, display_header_footer=True, header_template='<div></div>', footer_template=foot,
               prefer_css_page_size=True, tagged=True, outline=True)
        b.close()
    print('wrote', pdf_path)
    return pdf_path

if __name__ == '__main__':
    cap_en, cap_bn, content_path, out = sys.argv[1:5]
    content = json.load(open(content_path, encoding='utf-8'))
    work = os.path.join(out, '_build'); os.makedirs(work, exist_ok=True)
    targets = sys.argv[5:] or ['en', 'bn']
    for lang in targets:
        build(lang, cap_en if lang == 'en' else cap_bn, content, out, os.path.join(work, lang))
