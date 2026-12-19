// Local tool finder only. It is not a medical or emergency classifier.
import {MODEL} from './intent-model.js';
import {infer, words} from './intent-features.js';
import {assessSafety} from '../core/safety-core.js';
const vocabulary=new Map(MODEL.features.map((f,i)=>[f,i]));
export function suggestTool(input) {
  const text=String(input ?? '').trim();
  // Bound work and don't suggest links on a recognized safety warning.
  if(!text || text.length>400 || words(text).length<2) return null;
  const safety=assessSafety(text);
  if(safety.kind || safety.advisory) return null;
  const out=infer(text,MODEL,vocabulary);
  if(out.label==='other'||out.matched<MODEL.minMatched||out.score<MODEL.threshold||out.margin<MODEL.margin) return null;
  return out.label;
}
