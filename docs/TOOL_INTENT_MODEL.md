# On-device multilingual ML tool finder

Competition build, 20 December 2026. This is a small **trained navigation model**, not a new clinical classifier, an external LLM, or a medical advice generator. The Help Center retains its original manual search: the new model recognizes a natural-language request, suggests an existing tool, and waits for the user to click. There is no automatic navigation. English, Bangla and transliterated Bangla are supported. Inference runs locally without credentials, network calls, telemetry or query persistence by this feature.

## Reproducible pipeline

* Data: 384 manually authored, artificial navigation prompts across 12 existing tools plus an "other" class. No health records or patient data. Source: [intent-examples.json](../ml/intent-examples.json).
* Train / validation / held-out test: 252 / 42 / 90. Exact normalized duplicates are rejected. All three splits were authored together; this is a small same-author synthetic benchmark, **not independent external validation**.
* Technique: Unicode normalization, word unigrams and bigrams, character 3- and 4-grams, training-only vocabulary (2,376 features) and inverse document frequency, L2-normalized sparse vectors, multinomial logistic regression, softmax cross-entropy gradient descent, fixed seed 20261220, 180 epochs. Integer weights at 1/1000 scale support local browser inference.
* Decision: score threshold 0.8, margin 0.05, at least four known features, other-class rejection. Threshold chosen on validation (29 correct suggestions and zero incorrect of 42 queries), not the test set. Existing safety core also suppresses suggestions for recognized emergencies or advisories; it is imperfect and does not screen all emergencies. Help is not a health advice channel.
* Reproduce: `node scripts/train-tool-intent.mjs`; check artifact determinism: `node scripts/train-tool-intent.mjs --check`; runtime tests: `node tests/tool-intent.test.mjs`.

## Held-out artificial test results

| Language | n | Correct top-1 ML (all classes) | Correct fixed keyword baseline | Correct / suggested after abstention |
|---|---:|---:|---:|---:|
| English | 30 | 29 | 20 | 17 / 17 |
| Bangla | 30 | 24 | 15 | 18 / 19 |
| Banglish | 30 | 29 | 20 | 20 / 21 |
| Overall | 90 | **82 (91.1%)** | **55 (61.1%)** | **55 / 57 (96.5%)** |

Macro F1 is 0.9266 for raw class predictions and 0.6434 for the fixed keyword baseline. The model suggests a link for 57/90 (63.3%) and abstains on 33/90. Two incorrect suggestions are school-report questions incorrectly mapped to health reports. This is not 91.1% clinical or emergency-detection accuracy. The fixed exact-token keyword baseline is a separate reproducible comparison, **not** the existing full-text Help Center search. Its simple vocabulary and the curated dataset limit the strength of the comparison. All predictions, including errors and abstentions, are published in [intent-evaluation.json](../ml/intent-evaluation.json).

## Limits and competition demo

The model does not train on real-world user data, learn from individual users, interpret lab values, screen PCOS, triage emergencies or prescribe. It may misroute unrelated questions or miss valid requests, especially in diverse Bangla spellings. The manual help search, safety information and explicit navigation remain available. More independent multilingual navigation examples and accessibility testing with real users are needed before claiming generalization. Supabase and its API are unchanged. Models and prompt data are not sent to the server by the tool finder.

To demo, enter Help from the guest dashboard and type “add a scanned lab report and check its values”, “রিপোর্ট থেকে পড়া মান ঠিক করতে চাই”, or “ultrasound report upload kothay”; the Reports tool is suggested. Try “what is the capital of Japan” to show abstention. This addresses the mentor’s observation that 12 features can overwhelm first-time users while preserving a simple manual experience.
