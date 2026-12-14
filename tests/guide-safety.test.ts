import { detectUrgent, stripDosing } from '../supabase/functions/api/lib/safety.ts';
Deno.test('Bangla and Banglish urgent clues bypass provider decisions', () => {
  for (const text of ['আমার শ্বাসকষ্ট হচ্ছে', 'amar shash nite parchi na', 'I have severe pelvic pain', 'I am bleeding heavily', 'তলপেটে প্রচণ্ড ব্যথা']) {
    if (detectUrgent(text) !== 'urgent') throw Error('Urgent case missed: ' + text);
  }
  if (detectUrgent('I feel like ending it all') !== 'self_harm') throw Error('Crisis missed');
  if (detectUrgent('I have never fainted') !== null) throw Error('Negation ignored');
});
Deno.test('Bengali medication quantities are removed while a lab unit is preserved', () => {
  const filtered = stripDosing('৫০ মিলিগ্রাম খান। ফলাফল ১২ মিলিগ্রাম/ডেসিলিটার।');
  if (filtered.includes('৫০') || !filtered.includes('১২ মিলিগ্রাম/ডেসিলিটার')) throw Error('Unsafe or incorrect filtering');
});
