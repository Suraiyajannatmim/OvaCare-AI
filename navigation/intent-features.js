// The same Unicode feature extraction is used by training and inference.
export function words(text) {
  return String(text ?? '').normalize('NFC').toLowerCase()
    .replace(/[\u200b-\u200d\ufeff]/g, '').match(/[\p{L}\p{M}\p{N}]+/gu) || [];
}

export function extractFeatures(text) {
  const tokens = words(text).slice(0, 48);
  const out = new Set();
  for (let i = 0; i < tokens.length; i++) {
    const word = tokens[i];
    out.add('w:' + word);
    if (i) out.add('b:' + tokens[i-1] + ' ' + word);
    const chars = Array.from('^' + word + '$');
    for (const n of [3, 4]) for (let j = 0; j <= chars.length - n; j++)
      out.add('c:' + chars.slice(j,j+n).join(''));
  }
  return out;
}
export function vectorize(text, vocabulary, idf) {
  const all = extractFeatures(text);
  const hits = [];
  let norm = 0;
  for (const f of all) {
    const i = vocabulary.get(f);
    if (i === undefined) continue;
    const v = idf[i];
    hits.push([i,v]); norm += v*v;
  }
  norm = Math.sqrt(norm) || 1;
  return { entries: hits.map(([i,v]) => [i,v/norm]), matched: hits.length, total: all.size };
}
export function probabilities(scores) {
  const max = Math.max(...scores);
  const exp = scores.map(s => Math.exp(s-max));
  const sum = exp.reduce((a,b) => a+b,0);
  return exp.map(x => x/sum);
}
// Integer weights are stored at a fixed scale to keep the browser artifact small.
export function infer(text, model, vocabulary) {
  const vector = vectorize(text, vocabulary, model.idf);
  const scores = model.biases.map(x => x/model.scale);
  for (const [i,v] of vector.entries)
    for (let c=0;c<scores.length;c++) scores[c] += v*model.weights[i][c]/model.scale;
  const ranked = probabilities(scores).map((score,i)=>({label:model.labels[i],score})).sort((a,b)=>b.score-a.score);
  return { ...ranked[0], margin:ranked[0].score-ranked[1].score, matched:vector.matched };
}
