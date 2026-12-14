// Thin TypeScript facade over the shared safety engine (core/safety-core.js), so the Edge Function,
// the browser app (guest and signed-in) and the Android bundle all run identical rules.
// 999 = Bangladesh National Emergency Service (police, fire, ambulance).
export {
  assessSafety, detectUrgent, urgentNotice, advisoryNote, stripDosing, isDosingSentence, sanitizeForPrompt, SAFETY_VERSION,
} from '../core/safety-core.js';
