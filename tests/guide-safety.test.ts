import { detectUrgent, stripDosing } from '../supabase/functions/api/lib/safety.ts';
Deno.test('Bangla and Banglish urgent clues bypass provider decisions', () => {
  for (const text of ['আমার শ্বাসকষ্ট হচ্ছে', 'amar shash nite parchi na', 'I have severe pelvic pain']) {
    if (detectUrgent(text) !== 'urgent') throw Error('Urgent case missed: ' + text);
  }
});
Deno.test('Bengali medication quantities are removed while a lab unit is preserved', () => {
  const filtered = stripDosing('৫০ মিলিগ্রাম খান। ফলাফল ১২ মিলিগ্রাম/ডেসিলিটার।');
  if (filtered.includes('৫০') || !filtered.includes('১২ মিলিগ্রাম/ডেসিলিটার')) throw Error('Unsafe or incorrect filtering');
});
