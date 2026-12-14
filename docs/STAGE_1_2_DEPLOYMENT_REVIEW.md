# Stage 1–2 deployment review — 14 December 2026

This is a review of the Claude handoff, not a claim that the new code has been deployed. The separate review branch keeps live-integration available for a fast-forward import of the original Git bundle.

## Handoff

- Base: `d1b578b87a170c08235789c56253a8f0b90b458c`.
- Bundle head: `eb9bb01299a519de98fb2ec2a5294fce63c5f10b` (`live-integration`).
- Supabase project was independently confirmed ACTIVE_HEALTHY before this review. The latest function and frontend have not been independently verified as deployed.

## Reported results and limitations

Claude's first-run synthetic emergency screening results were 53.7% recall on 150 cases, and 70.5% recall, 92.5% precision and 93.1% specificity on a separate 160-case set. These are different test sets, not a controlled before/after comparison. Subsequent 100% results were tuned regression results, not generalization evidence. Medication filter: 17/17 synthetic cases. Provider failover: simulated outages only. The existing live backend reportedly passed 16/16 isolation checks and extracted 8/8 values on one synthetic report, but still exhibited known emergency screening failures. None of these figures constitute clinical validation.

## Import the original commits safely

From a clean local repository with the updated bundle in its root:

```sh
git checkout live-integration
git status --short
git fetch origin live-integration
git merge --ff-only origin/live-integration
git fetch ./ovacare-live-integration.bundle live-integration
git merge --ff-only FETCH_HEAD
git push origin live-integration
```

Stop if any command fails or the worktree is dirty. Do not force push. Confirm the remote head matches the bundle before deploying the corresponding Edge Function and frontend.

## Deployment acceptance gates

- Verify guest and signed-in English, Bangla and Banglish safety behaviour, including known missed emergencies and negated symptoms. Measure the combined safety layers on fresh unseen synthetic cases and record misses honestly.
- Test medication output handling, actual AI provider responses and forced failover without changing production secrets.
- Verify report extraction, mandatory patient confirmation, deterministic reference ranges and cross-user isolation with synthetic accounts only.
- Verify evidence profile, Doctor Visit Summary, PDF export, expiring/revocable sharing and native Android notifications on the actual demo device.
- Review Supabase security findings, leaked-password protection and isolation of QA tooling; rotate any exposed credentials and remove temporary QA access safely.
- Keep payment demonstration-only. Do not collect payment credentials or represent simulated subscriptions as real transactions.
- Keep a rollback reference for both frontend and function; record test environment, commit and deployment IDs. Do not present the system as a clinically validated emergency triage or diagnostic service.
