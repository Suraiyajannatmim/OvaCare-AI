-- Fair-use AI Guide limits sized to measured unit cost (docs/BUSINESS_MODEL.md, scripts/unit-economics.mjs).
-- Worst-case monthly AI cost: Free 8/day ≈ BDT 57, Plus 30/day ≈ BDT 215 (Bangla p90 replies, Groq Dec 2026 prices).
-- Safety screening runs before quota and is never limited.
update public.billing_config set free_chat_limit = 8, plus_chat_limit = 30 where id = 1;
